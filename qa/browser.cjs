// Optional file:// integration test. The app and node --test need no packages.
// Run with Playwright available to Node and a local Chromium installation.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {readFile} = require('node:fs/promises');
const {pathToFileURL} = require('node:url');
const {resolve} = require('node:path');

async function check(browser) {
  const context = await browser.newContext({locale:'tr-TR',offline:true,viewport:{width:1366,height:900}});
  const page = await context.newPage();
  const failures = [];
  page.setDefaultTimeout(9000);
  page.on('pageerror',error=>failures.push(error.message));
  page.on('console',m=>{ if (m.type()==='error') failures.push(m.text()); });
  context.on('request',r=>{ if (r.url().startsWith('http')) failures.push('network request'); });
  const locate = selector=>page.locator(selector);
  const text = selector=>locate(selector).innerText();
  const click = selector=>locate(selector).click();
  const choose = (selector,value)=>locate(selector).selectOption(value);
  async function download(selector) {
    const [download] = await Promise.all([page.waitForEvent('download'),click(selector)]);
    return readFile(await download.path());
  }
  async function layout(width,selector='body') {
    await page.setViewportSize({width,height:850});
    const overflow = await locate(selector).evaluate(el=>el.scrollWidth-el.clientWidth);
    assert.ok(overflow<=1,selector+' overflows by '+overflow+' at '+width);
  }
  const fixture = (name,body,mimeType='application/json')=>({
    name,buffer:Buffer.isBuffer(body)?body:Buffer.from(body),mimeType
  });
  await page.goto(pathToFileURL(resolve(__dirname,'../TasteRelay.html')).href);
  assert.match(await text('.pitch h1'),/Müzik zevkini/);
  for (const width of [320,390,740,800,901,1366]) await layout(width);
  await click('#lang');
  assert.match(await text('.pitch h1'),/Take your taste/);
  await click('#demo');
  await locate('#results').waitFor();
  assert.equal(await text('#size'),'30');
  assert.equal(await locate('#list .yt').count(),0);
  await click('#more');
  assert.equal(await locate('.item').count(),30);
  await click('[data-view="artist"]');
  await locate('#q').fill('kiyi');
  assert.equal(await locate('.item').count(),1);
  await click('.item button');
  assert.equal(await locate('.item').count(),3);
  await click('[data-view="mix"]');
  await choose('#focus','gems');
  assert.equal(await locate('.item .tag').count(),0);
  await choose('#focus','rising');
  await choose('#cap','1');
  await choose('#limit','10');
  assert.equal(await text('#size'),'10');
  await click('.item:first-child .add');
  assert.equal(await text('#size'),'9');
  const before=await text('#dates');
  // Cancel synchronously, even if the demo runs faster than the browser driver.
  await page.evaluate(()=>{
    const select = document.getElementById('period');
    select.value = '365';
    select.dispatchEvent(new Event('change'));
    document.getElementById('cancel').click();
  });
  assert.equal(await locate('#period').inputValue(),'90');
  assert.equal(await text('#size'),'9');
  await click('#bars button:first-child');
  await locate('#results').waitFor();
  assert.notEqual(await text('#dates'),before);
  assert.equal(await text('#size'),'9');
  await click('#useMix');
  await click('#accept');
  await choose('#focus','balance');
  await click('#lang');
  assert.equal(await text('#size'),'10');
  await click('#design');
  await locate('#albumTitle').fill('Akşam');
  await click('#shuffle');
  const png=await download('#png');
  assert.equal(png.readUInt32BE(16),1600);
  assert.equal(png.readUInt32BE(20),1600);
  await click('#reverse');
  const back=await download('#png');
  assert.equal(back.readUInt32BE(16),1600);
  assert.ok(!png.equals(back));
  await page.keyboard.press('Escape');
  for (const width of [320,375,610,768,851,950,1280]) await layout(width);
  await click('#review');
  for (const width of [320,390,780]) await layout(width,'#tray');
  const first=await text('#queue .entry:first-child b');
  await click('#queue .entry:first-child .order button:last-child');
  assert.equal(await text('#queue .entry:nth-child(2) b'),first);
  const list=await download('#download');
  assert.equal(list.toString().split('\r\n').length,11);
  assert.ok(list.toString().split('\r\n')[2].includes(first));
  assert.doesNotMatch(list.toString(),/Plays/);
  await choose('#format','txt');
  assert.match((await download('#download')).toString(),/ - /);
  await choose('#format','artists');
  assert.match((await download('#download')).toString(),/name/);
  await click('#queue .entry:first-child input');
  const plan=await download('#session');
  assert.equal(JSON.parse(plan).songs[0].done,true);
  assert.doesNotMatch(plan.toString(),/recent|msPlayed|completed|score|count/);
  await locate('#destination').setInputFiles(fixture('test.csv',list,'text/csv'));
  await locate('#comparison').waitFor();
  assert.equal(await locate('#matched input').count(),9);
  await click('#matched .entry:first-child input');
  await click('#apply');
  assert.equal(await locate('#queue input:checked').count(),9);
  assert.equal(await locate('#pending').isChecked(),true);
  await choose('#format','csv');
  assert.equal((await download('#download')).toString().split('\r\n').length,2);
  await click('#back');
  await click('#clear');
  await click('#accept');
  await locate('#start').waitFor();
  assert.equal(await locate('.item').count(),0);
  await locate('#resumeFile').setInputFiles(fixture('progress.json',plan));
  await locate('#tray').waitFor();
  assert.equal(await locate('#queue input:checked').count(),1);
  await click('#closeTray');
  await click('#accept');
  await locate('#tray').waitFor({state:'hidden'});
  await locate('#files').setInputFiles(fixture('endsong.json','bad'));
  await locate('#msg:not(:empty)').waitFor();
  assert.match(await text('#msg'),/Arşiv/);
  const name='<img src=x onerror=fail()> & müzik';
  const artist='Işık';
  const events = [{trackName:name,artistName:artist,msPlayed:150000,endTime:'2026-01-01 12:00'}];
  await locate('#files').setInputFiles(fixture('StreamingHistory_music_0.json',JSON.stringify(events)));
  await locate('#results').waitFor();
  assert.equal(await locate('#list img').count(),0);
  assert.equal(await text('#list .trackInfo b'),name);
  assert.equal(await locate('#gems').isDisabled(),true);
  assert.equal(await locate('#rising').isDisabled(),true);
  const url = new URL(await locate('#list .yt').getAttribute('href'));
  assert.equal(url.origin,'https://music.youtube.com');
  assert.equal(url.searchParams.get('q'),artist+' '+name);
  await layout(320);
  await click('#reviewMobile');
  await layout(320,'#tray');
  await click('#back');
  await click('#clear');
  await click('#accept');
  assert.equal(await locate('#list').textContent(),'');
  assert.deepEqual(failures,[]);
  await context.close();
  console.log('Offline browser checks passed: demo, two languages, dates, curation, layouts, PNG, CSV, TXT, compare, resume, import, privacy.');
}

(async()=>{
  const browser = await chromium.launch(process.env.BROWSER_CHANNEL ? {channel:process.env.BROWSER_CHANNEL}:{});
  try { await check(browser); } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
