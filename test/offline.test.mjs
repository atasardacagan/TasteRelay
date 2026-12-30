import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext, Script} from 'node:vm';
import {build} from '../build.mjs';

const html = readFileSync(new URL('../TasteRelay.html',import.meta.url),'utf8').replaceAll('\r\n','\n');
const scripts = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const [core,worker,app] = scripts;

test('shipped standalone HTML is current, parses and restricts connections',()=>{
  assert.equal(html===build(),true,'run node build.mjs');
  assert.equal(scripts.length,3);
  for (const script of scripts) new Script(script);
  assert.match(html,/default-src 'none'/);
  assert.match(html,/worker-src blob:/);
  assert.doesNotMatch(html,/fetch\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|indexedDB|<script src|\.innerHTML|eval\(/i);
  for (const link of html.match(/<a [^>]+>/g)) assert.match(link,/rel="noopener noreferrer"/);
});
test('translations and element IDs are complete in the shipped page',()=>{
  const markup=html.replace(/(<script[^>]*>)[\s\S]*?<\/script>/g,'$1</script>');
  const ids = [...markup.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(ids.length,new Set(ids).size);
  for (const [,id] of app.matchAll(/\$\('([^']+)'\)/g)) assert.ok(ids.includes(id),id);
  const copy = runInNewContext(app.split('const $ =')[0]+'\ncopy');
  for (const [,id] of html.matchAll(/(?:data-t=|data-txt=|data-label=|(?<!\w)t\()["'](\w+)["']/g)) {
    assert.equal(copy[id]?.length,2,id);
    assert.ok(copy[id].every(value=>value.trim()),id);
  }
});
function engine() {
  const answers = [];
  const self = {postMessage:reply=>answers.push(reply)};
  runInNewContext(core+'\n'+worker,{self,TextDecoder,Blob,DecompressionStream});
  return async data => {
    await self.onmessage({data});
    return answers.at(-1);
  };
}
test('shipped worker makes a synthetic profile and reuses it for other dates',async()=>{
  const analyze=engine();
  const {result} = await analyze({demo:true,days:90});
  assert.ok(result.count>500);
  assert.ok(result.hasLibrary && result.comparable);
  assert.equal(result.songs.length,60);
  assert.equal((await analyze({days:0})).result.count,result.months.reduce((n,[,count])=>n+count,0));
  const [month,n] = result.months[2];
  assert.equal((await analyze({month})).result.count,n);
});
test('shipped worker reports missing and malformed history separately and accepts valid JSON',async()=>{
  const analyze=engine();
  const inspect = text => analyze({files:[new File([text],'StreamingHistory_music_0.json')]});
  assert.equal((await inspect('[]')).error,'missing');
  assert.equal((await inspect('{')).error,'archive');
  const {result} = await inspect(JSON.stringify([{endTime:'2025-09-12 22:45',
    trackName:'Bahar',artistName:'Ada',msPlayed:123000,ip_addr:'should not escape'}]));
  assert.equal(result.count,1);
  assert.doesNotMatch(JSON.stringify(result),/should not escape/);
});
