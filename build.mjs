import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';

const read = name => readFileSync(new URL('./src/'+name,import.meta.url),'utf8')
  .replaceAll('\r\n','\n').trim();
const bundle = names => names.map(name => read(name)
  .replace(/^export (?=(?:async )?function )/gm,'')).join('\n\n');

export function build() {
  return read('page.html')
    .replace('/* CSS */',()=>read('style.css'))
    .replace('/* CORE */',()=>bundle(['core.mjs']))
    .replace('/* WORKER */',()=>bundle(['import.mjs','worker.js']))
    .replace('/* APP */',()=>bundle(['transfer.mjs','copy.js','art.js','ui.js'])) + '\n';
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  writeFileSync(new URL('TasteRelay.html',import.meta.url),build());
}
