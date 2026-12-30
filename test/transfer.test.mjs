import test from 'node:test';
import assert from 'node:assert/strict';
import {playlist,csv} from '../src/core.mjs';
import {compareList,planFile,readPlan} from '../src/transfer.mjs';

const queue = [
  {artist:'İki, Ada',name:'Yol "A"',album:'Kumsal',count:15,done:false},
  {artist:'Kıyı',name:'Dönüş',album:'Güneş',done:false},
  {artist:'Kıyı',name:'Dönüş (Live)',album:'Güneş',done:false},
  {artist:'Işık',name:'Şehir',album:'',done:true}
];

test('playlist and artist files contain only transfer metadata',()=>{
  const text=playlist(queue);
  assert.match(text,/^﻿"title","artist","album"\r\n"Yol ""A""","İki, Ada","Kumsal"/);
  assert.doesNotMatch(text,/15|done|count|Plays/);
  assert.equal(playlist(queue,'artists'),'﻿"name"\r\n"İki, Ada"\r\n"Kıyı"\r\n"Işık"');
  assert.equal(playlist(queue,'txt').split('\r\n')[0],'İki, Ada - Yol "A"');
  assert.equal(compareList(queue,text).matches.length,3);
});
test('report and all CSV fields escape spreadsheet formulas',()=>{
  for (const value of ['=9','\t@evil','\u200b+7',' \u202e－2','\r-9']) {
    for (const format of [playlist,csv]) {
      const out=format([{name:value,artist:value,album:value,count:1}]);
      assert.ok(out.includes('"\''));
      assert.equal(out.split('\r\n').length,2);
    }
  }
});
test('matching handles quoted delimiters, Unicode and differing albums, and never checks off automatically',()=>{
  const before=structuredClone(queue);
  const result = compareList(queue,'artist;title;album\r\n"iki,  ada";"Yol ""A""";Kumsal\r\nKıyı;DÖNÜŞ;Başka\r\nIşık;Şehir;');
  assert.deepEqual(result.matches,[queue[0]]);
  assert.deepEqual(result.conflicts,[queue[1]]);
  assert.deepEqual(result.missing,[queue[2]]);
  assert.deepEqual(queue,before);
});
test('keeps live versions and similarly named artists separate',()=>{
  const {matches}=compareList(queue,'Track Name\tArtist Name\nDönüş\tKıyı\nDönüş (Live)\tKıyı Orkestrası');
  assert.deepEqual(matches,[queue[1]]);
});
test('malformed comparison sheets fail closed',()=>{
  for (const text of ['title\nX','artist,title\n,','artist,title\nx,"unterminated','x'.repeat(2_000_001)]) {
    assert.throws(()=>compareList(queue,text),/tableError/);
  }
});
test('resume files preserve ordered selections and states, without raw history',()=>{
  const text=planFile(queue,true,2,'Yaz');
  assert.doesNotMatch(text,/count|plays|dates|days/);
  const r=readPlan(text);
  assert.deepEqual(r.songs,queue.map(({count,...rest})=>rest));
  assert.deepEqual([r.demo,r.edition,r.title],[true,2,'Yaz']);
});
test('invalid or duplicate progress data cannot be interpreted as selections',()=>{
  for (const data of [[],[null],[queue[0],queue[0]],[{name:'bad'}],Array(501).fill(queue[0])]) {
    assert.throws(()=>readPlan(JSON.stringify({format:'TasteRelay/1',demo:false,songs:data,title:''})));
  }
  assert.throws(()=>readPlan('[{}]'),/planError/);
});
