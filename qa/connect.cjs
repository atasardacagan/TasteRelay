// Only local test doubles. Network access outside loopback is intercepted.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const writes=[], errors=[];
  const {start}=await import('../connect.mjs');
  const {server,link}=start(async(uri,init)=>{
    const path=new URL(uri).pathname;
    let result;
    if(path.endsWith('/token')) result={access_token:'test',expires_in:3600};
    else if(path.endsWith('/me')) result={id:'me',display_name:'Test Listener'};
    else if(path.endsWith('/channels')) result={items:[{id:'channel',snippet:{title:'Test Channel'}}]};
    else if(path.endsWith('/top/tracks')) result={items:['Sun','Moon'].map(name=>({type:'track',name,artists:[{name:'Ada'}]}))};
    else if(path.endsWith('/search')){
      const sun=uri.includes('Sun');
      result={items:[{id:{videoId:sun?'00000000001':'00000000002'},snippet:{
        title:sun?'Sun':'Moon (Live)',channelTitle:'Ada - Topic'}}]};
    } else if(init.method==='POST'){
      writes.push(JSON.parse(init.body));
      result={id:'fake',status:{privacyStatus:'private'}};
    } else throw Error('unexpected request');
    return Response.json(result);
  });
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL});
  try{
    await new Promise((ok,fail)=>server.once('error',fail).listen(43827,'127.0.0.1',ok));
    const ctx=await browser.newContext({locale:'tr-TR'});
    await ctx.route('**/*',async route=>{
      const u=new URL(route.request().url());
      if(u.origin==='http://127.0.0.1:43827') return route.continue();
      if(['accounts.google.com','accounts.spotify.com'].includes(u.hostname)){
        const location=u.searchParams.get('redirect_uri')+'?code=test&state='+u.searchParams.get('state');
        return route.fulfill({status:302,headers:{location}});
      }
      return route.abort();
    });
    const page=await ctx.newPage();
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(6000);
    await page.goto(link);
    const click=s=>page.click(s);
    try {
      await page.fill('#spId','a'.repeat(32));
      await click('#loginSp');
      await page.waitForSelector('#spState:text("Test Listener")');
      await page.setInputFiles('#ytClient',{name:'demo.json',mimeType:'application/json',
        buffer:Buffer.from(JSON.stringify({installed:{client_id:'test.apps.googleusercontent.com',client_secret:'test'}}))});
      await click('#loginYt');
      await click('#matchSongs');
      await page.waitForSelector('.pair:nth-child(2)');
      assert.equal(await page.inputValue('.pair:first-child select'),'00000000001');
      assert.equal(await page.inputValue('.pair:nth-child(2) select'),'');
      await click('#submitList');
      await click('#decline');
      assert.equal(writes.length,0);
      await click('#submitList');
      await click('#approve');
      await page.waitForSelector('#sent a');
      assert.equal(writes.length,2);
      assert.equal(writes[0].status.privacyStatus,'private');
      assert.equal(writes[1].snippet.resourceId.videoId,'00000000001');
      await click('#unlink');
      await page.waitForSelector('#matchSongs:disabled');
      assert.deepEqual(errors,[]);
      console.log('PASS: both OAuth redirects, automatic selection, manual review, cancellation, private playlist and disconnect');
    }catch(e){console.log(errors,await page.innerText('#relayStatus'));throw e}
  }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
