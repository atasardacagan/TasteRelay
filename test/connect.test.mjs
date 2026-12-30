import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRelay,candidates} from '../connect/relay.mjs';

const video=(id,title)=>({id:{videoId:id},snippet:{title,channelTitle:'Ada - Topic'}});
const song={artist:'Ada',name:'Kıyı'};
test('exact recordings outrank versions and wrong artists',()=>{
  const items=[video('00000000001','Kıyı (Live)'),video('00000000002','Kıyı')];
  const choices=candidates(song,items);
  assert.equal(choices[0].trusted,true);
  assert.equal(choices[1].trusted,false);
  assert.ok(candidates({...song,artist:'Other'},items).every(v=>!v.trusted));
});
test('OAuth state, explicit approval, immutable choices and safe retries',async()=>{
  const writes=[], stored=[];
  let interrupted=false;
  const relay=createRelay('http://127.0.0.1:43827',async(uri,config)=>{
    const target=new URL(uri);
    let data;
    if(uri.endsWith('/token')) {
      assert.ok(config.body.get('code_verifier'));
      data={access_token:'fixture',expires_in:3600};
    } else if(target.pathname.endsWith('/channels')) data={items:[{id:'channel',snippet:{title:'Test'}}]};
    else if(target.pathname.endsWith('/search')) {
      const a=target.searchParams.get('q').endsWith('Kıyı');
      data={items:[video(a?'00000000001':'00000000002',a?'Kıyı':'Ay')]};
    } else if(config.method==='POST'){
      const body=JSON.parse(config.body);
      writes.push(body);
      if(body.status)data={id:'playlist',status:body.status};
      else {
        stored.push(body.snippet.resourceId.videoId);
        if(!interrupted){interrupted=true;throw Error('response lost')}
        data={id:'ok'};
      }
    } else data={items:stored.map(videoId=>({snippet:{resourceId:{videoId}}}))};
    return Response.json(data);
  });
  const login=await relay.run({action:'login',provider:'google',id:'test.apps.googleusercontent.com',secret:'test'});
  const params=new URL(login.url).searchParams;
  assert.ok(params.get('code_challenge'));
  await assert.rejects(relay.callback('google',new URLSearchParams('state=wrong')),/state/);
  params.set('code','test');
  await relay.callback('google',params);
  await assert.rejects(relay.callback('google',params),/state/);
  const {id:plan}=await relay.run({action:'start',source:'local',queue:[song,{...song,name:'Ay'}]});
  for(const index of [0,1]) await relay.run({action:'match',index,plan});
  const proposal={action:'publish',plan,title:'Mix',ids:['00000000001','00000000002']};
  await assert.rejects(relay.run(proposal),/approval/);
  proposal.approve=true;
  await assert.rejects(relay.run({...proposal,ids:proposal.ids.slice().reverse()}),/approval/);
  assert.equal(writes.length,0);
  assert.equal((await relay.run(proposal)).error,'network');
  assert.equal(writes[0].status.privacyStatus,'private');
  await assert.rejects(relay.run({...proposal,title:'Different'}),/stale/);
  assert.equal((await relay.run(proposal)).count,2);
  assert.deepEqual(stored,proposal.ids);
  await assert.rejects(relay.run(proposal),/stale/);
  await relay.run({action:'reset'});
  assert.deepEqual(await relay.run({action:'status'}),{});
});
