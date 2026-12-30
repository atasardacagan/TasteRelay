import {readFileSync, writeFileSync} from 'node:fs';
const read = file => readFileSync(new URL('./src/' + file, import.meta.url), 'utf8').trim();
const scripts = ['core.mjs','import.mjs','ui.js'].map(name =>
  read(name).replace(/^export function /gm,'function ').replace(/^export async function /gm,'async function ')
);
const html = read('page.html').replace('/* CSS */', () => read('style.css'))
  .replace('/* JS */', () => scripts.join('\n\n'));
writeFileSync(new URL('TasteRelay.html', import.meta.url), html + '\n');
