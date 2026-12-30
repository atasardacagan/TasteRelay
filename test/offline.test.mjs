import test from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';

const html = readFileSync(new URL('../TasteRelay.html',import.meta.url),'utf8');
test('offline page loads, switches languages, filters a demo and clears results', async () => {
  const el = () => ({
    style:{}, children:[], value:'', dataset:{},
    append(...args){ this.children.push(...args); },
    replaceChildren(){ this.children=[]; }, setAttribute(){}
  });
  const elements = Object.fromEntries([...html.matchAll(/ id="(\w+)"/g)].map(m=>[m[1],el()]));
  const title = el();
  title.dataset.copy = 'title';
  const document = {
    documentElement:{}, getElementById:id=>elements[id], createElement:el, querySelectorAll:()=>[title]
  };
  runInNewContext(html.split('<script>')[1].split('</script>')[0],
    {document, navigator:{language:'tr-TR'}, setTimeout});
  assert.equal(title.textContent,'Hâlâ ne dinliyorsun?');
  elements.demo.onclick();
  assert.equal(elements.list.children.length,12);
  elements.lang.onclick();
  assert.equal(title.textContent,'What’s still on repeat?');
  elements.type.value='artist';
  elements.type.onchange();
  assert.equal(elements.list.children.length,6);
  elements.q.value='Atlas';
  elements.q.oninput();
  assert.equal(elements.list.children.length,1);
  elements.clear.onclick();
  assert.equal(elements.list.children.length,0);
  await elements.files.onchange({target:{files:[new File(['[]'],'endsong_0.json')]}});
  await new Promise(resolve=>setTimeout(resolve,10));
  assert.match(elements.msg.textContent,/No music/);
  assert.match(html,/default-src 'none'/);
  assert.doesNotMatch(html,/fetch\(|XMLHttpRequest|sendBeacon|localStorage|<script src/i);
});
