import test from 'node:test';
import assert from 'node:assert/strict';
import {collection,curate} from '../src/core.mjs';
import {coverage} from '../src/transfer.mjs';

const play = (stamp,name='Dönüş',artist='Kıyı')=>({
  ts:stamp+'T00:00:00Z',master_metadata_track_name:name,master_metadata_album_artist_name:artist,
  ms_played:180_000,reason_end:'trackdone'
});
const make = events => { const c=collection(); c.ingest(events); return c; };
const events = [
  play('2024-01-01'),play('2024-02-28'),play('2024-02-29','Önce'),
  play('2024-03-01'),play('2024-03-02'),play('2024-03-03'),play('2024-03-03','Bahar')
];

test('month browsing uses UTC calendar boundaries including leap day',()=>{
  const c=make(events);
  assert.equal(c.profile(0,'2024-02').count,2);
  assert.deepEqual(c.profile().months,[['2024-01',1],['2024-02',2],['2024-03',4]]);
  assert.equal(c.profile(0,'2024-03').count,4);
  assert.equal(c.profile(0,'2024-03').people[0].before,2);
});
test('only full adjacent windows allow the rising filter',()=>{
  const c=make(events);
  assert.equal(c.profile(0).comparable,false);
  const r=c.profile(3);
  assert.equal(r.comparable,true);
  assert.equal(r.songs[0].before,1);
  assert.deepEqual(curate(r.songs,{focus:'rising'}).map(s=>s.name),['Dönüş']);
  assert.equal(make(events.slice(2)).profile(3).comparable,false);
});
test('all time still identifies current and hidden favorites',()=>{
  const c=make(events);
  c.ingest({tracks:[{track:'Bahar',artist:'Kıyı'}]});
  const p=c.profile(0);
  assert.equal(p.hasLibrary,true);
  assert.equal(curate(p.songs,{focus:'now'})[0].recent,4);
  assert.deepEqual(curate(p.songs,{focus:'gems'}).map(s=>s.name),['Dönüş']);
});
test('coverage ignores stale counts from another period and duplicate picks',()=>{
  const c=make(events);
  const prior=c.profile(0,'2024-02');
  assert.equal(coverage(c.profile(3).songs,[...prior.songs,...prior.songs]),0.75);
  assert.equal(coverage([],prior.songs),0);
});
test('extended private sessions cannot be restored by an overlapping standard export',()=>{
  const basic={endTime:'2024-03-01 00:00',artistName:'Kıyı',trackName:'Dönüş',msPlayed:180000};
  const hidden={...play('2024-03-01'),incognito_mode:true};
  for (const pair of [[basic,hidden],[hidden,basic]]) assert.equal(make(pair).rank().size,0);
});
test('malformed dates do not invalidate the time window and private metadata stays out',()=>{
  const p=make([play('2026-02-30'),play('XXXX'),{...play('2024-02-01'),username:'hidden',ip_addr:'private'},
    {...play('2024-02-01'),ts:'2024-02-01T01:00:00+01:00'}]).profile(1);
  assert.equal(p.count,1);
  assert.equal(p.duplicates,1);
  assert.doesNotMatch(JSON.stringify(p),/hidden|private/);
});
test('conflicting skip flags are conservative in either order',()=>{
  const a=play('2024-05-01'), b={...a,skipped:true};
  for (const pair of [[a,b],[b,a]]) {
    const p=make(pair).profile();
    assert.equal(p.count,0);
    assert.equal(p.excluded,1);
  }
});
test('curation honors custom limits while raw scores remain unchanged',()=>{
  const p=make(events).profile();
  const original=structuredClone(p);
  assert.equal(curate(p.songs,{limit:1}).length,1);
  assert.equal(curate(p.songs,{cap:1}).length,1);
  assert.equal(curate(p.songs,{cap:3}).length,3);
  assert.deepEqual(p,original);
});
