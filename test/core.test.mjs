import test from 'node:test';
import assert from 'node:assert/strict';
import {deflateRawSync, crc32} from 'node:zlib';
import {readExports} from '../src/import.mjs';
import {collection, csv, searchURL} from '../src/core.mjs';

const sample = {
  ts:'2026-12-01T00:00:00Z', ms_played:180000,
  master_metadata_track_name:'Parça', master_metadata_album_artist_name:'Kıyı',
  reason_end:'trackdone'
};
const basic = {endTime:'2026-12-01 00:00', artistName:'Kıyı', trackName:'Parça', msPlayed:180000};
const history = 'Spotify/Streaming_History_Audio_2026_0.json';
function ranked(items, days, mode) {
  const lib = collection();
  lib.ingest(items);
  return lib.rank(days,mode);
}

// Small synthetic single-entry ZIP. Never use an actual listening history as a fixture.
function zip(name, value, deflate=true) {
  const raw = Buffer.from(JSON.stringify(value)), path = Buffer.from(name);
  const data = deflate ? deflateRawSync(raw) : raw;
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50);
  local.writeUInt16LE(20,4);
  local.writeUInt16LE(deflate ? 8 : 0,8);
  local.writeUInt32LE(crc32(raw),14);
  local.writeUInt32LE(data.length,18);
  local.writeUInt32LE(raw.length,22);
  local.writeUInt16LE(path.length,26);
  const central = Buffer.alloc(46);
  central.writeUInt32LE(0x02014b50);
  local.copy(central,6,4,30);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50);
  end.writeUInt16LE(1,8);
  end.writeUInt16LE(1,10);
  end.writeUInt32LE(central.length + path.length,12);
  end.writeUInt32LE(local.length + path.length + data.length,16);
  return new File([local,path,data,central,path,end],'test.zip');
}

test('extended takes priority in both input orders', () => {
  for (const records of [[sample,basic],[basic,sample]]) {
    const r = ranked(records);
    assert.equal(r.count,1);
    assert.equal(r.extended,true);
  }
});
test('overlapping exports are deduplicated', () => assert.equal(ranked([sample,sample]).count,1));
test('exclude skips even after 30 seconds', () => {
  assert.equal(ranked([{...sample,skipped:true},{...sample,reason_end:'fwdbtn'}]).count,0);
});
test('exclude private plays, non-music, malformed entries', () => {
  const invalid = [{incognito_mode:true},{episode_name:'Episode'},{audiobook_title:'Book'},
    {ts:'invalid'},{ms_played:-5},{ms_played:null}];
  for (const patch of invalid) assert.equal(ranked([{...sample,...patch}]).size,0);
});
test('keep completed short songs but ignore brief interruptions', () => {
  assert.equal(ranked([{...sample,ms_played:21000}]).count,1);
  assert.equal(ranked([{...basic,msPlayed:21000}]).count,0);
});
test('anchor windows to last export day, including the start day', () => {
  const plays = [sample,{...sample,ts:'2026-11-30T00:00:00Z'}];
  assert.equal(ranked(plays,1).count,1);
  assert.equal(ranked(plays,2).count,2);
  assert.equal(ranked(plays,0).count,2);
});
test('different days and completion add weight', () => {
  const a = ranked([sample,{...sample,ts:'2026-11-30T00:00:00Z'}]);
  assert.equal(a.rows[0].score,11.5);
  assert.equal(ranked([basic]).rows[0].score,5);
});
test('mix caps each artist at two songs and the total at thirty', () => {
  const r = ranked(Array.from({length:100},(_,i)=>({...sample,
    master_metadata_track_name:String(i),master_metadata_album_artist_name:'Artist '+(i%20)})),0,'mix');
  assert.equal(r.rows.length,30);
  for (const row of r.rows) assert.ok(r.rows.filter(v=>v.artist===row.artist).length<=2);
});
test('read deflated and stored ZIPs, apply saved-track bonus, ignore other files', async () => {
  const lib = collection();
  await readExports([zip(history,[sample]),zip('YourLibrary.json',{tracks:[{artist:'Kıyı',track:'Parça'}]},false),
    zip('Userdata.json',[{...sample,ts:'2026-12-02T00:00:00Z'}])],lib.ingest);
  const r = lib.rank(0,'track');
  assert.equal(r.count,1);
  assert.equal(r.rows[0].score,5.75*1.15);
});
test('plain JSON, old export names and standard history', async () => {
  for (const name of ['endsong_0.json','StreamingHistory_music_0.json','StreamingHistory0.json']) {
    const lib = collection();
    await readExports([new File([JSON.stringify([basic])],name)],lib.ingest);
    assert.equal(lib.rank().count,1);
  }
});
test('reject truncated ZIP and wrong JSON', async () => {
  await assert.rejects(readExports([new File(['bad'],'bad.zip')],()=>{}));
  await assert.rejects(readExports([new File(['bad'],'endsong.json')],()=>{}));
});
test('oversize files rejected before reading', async () => {
  await assert.rejects(readExports([{name:'endsong.json',size:100000001}],()=>{}),/limit/);
});
test('search links stay on YouTube Music and encode both fields', () => {
  const url = new URL(searchURL({artist:'A & B',name:'Şarkı?#'}));
  assert.equal(url.origin,'https://music.youtube.com');
  assert.equal(url.searchParams.get('q'),'A & B Şarkı?#');
});
test('CSV quotes cells and guards against formulas', () => {
  const text = csv([{artist:'=1+2',name:'A "B", C',count:1}]);
  assert.ok(text.includes("'=1+2"));
  assert.ok(text.includes('"A ""B"", C"'));
});

test('a changed file with intact JSON is caught by its ZIP checksum',async()=>{
  const f=zip(history,[sample],false);
  const raw=Buffer.from(await f.arrayBuffer());
  const idx=raw.indexOf(Buffer.from('180000'));
  assert.ok(idx>0);
  raw[idx]=0x32;
  await assert.rejects(readExports([new File([raw],'changed.zip')],()=>{}),/archive/);
});
test('accept UTF-8 byte order marks and ignore unrelated account files',async()=>{
  const lib=collection();
  await readExports([new File(['\ufeff'+JSON.stringify([basic])],'StreamingHistory_music_0.json'),
    new File(['{bad'],'Payments.json'),new File(['{bad'],'StreamingHistory_podcast_1.json')],lib.ingest);
  assert.equal(lib.rank().count,1);
});
