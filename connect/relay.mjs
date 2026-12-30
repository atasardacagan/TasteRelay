import {randomBytes,createHash} from 'node:crypto';

const sp = 'https://api.spotify.com/v1/';
const yt = 'https://youtube.googleapis.com/youtube/v3/';
const nonce = ()=>randomBytes(32).toString('base64url');
const fail = code=>{ throw new Error(code); };
const url = (base,params)=>base+'?'+new URLSearchParams(params);
const decode = s=>String(s||'').replace(/&(?:amp|quot|lt|gt|#39|#x27);/g,x=>({
  '&amp;':'&','&quot;':'"','&lt;':'<','&gt;':'>','&#39;':"'",'&#x27;':"'"
})[x]);
const norm = s=>String(s||'').toLowerCase().normalize('NFKD').replace(/\p{M}/gu,'')
  .replace(/ı/g,'i').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const contains = (s,q)=>!!q && (' '+s+' ').includes(' '+q+' ');
const variants = ['live','remix','cover','karaoke','instrumental','acoustic','sped up','slowed','nightcore','edit','extended','remaster','remastered','akustik','canli','reaction'];

export function candidates(song,items) {
  const artist=norm(song.artist), track=norm(song.name);
  return items.flatMap(item=>{
    const id=item.id?.videoId, title=decode(item.snippet?.title), channel=decode(item.snippet?.channelTitle);
    if (!/^[\w-]{11}$/.test(id) || !title) return [];
    const name=norm(title), owner=norm(channel).replace(/ (topic|official)$/,'').replace(/vevo$/,'');
    const exactChannel=!!artist && owner===artist;
    const clean=name.replace(/ (official (music )?(audio|video)|lyrics|audio|video|hd|4k)$/,'');
    const exact=clean===track || clean===artist+' '+track || clean===track+' '+artist;
    const version=variants.some(v=>contains(name,v)!==contains(track+' '+artist,v));
    const trusted=!!track && !!artist && !version && exact && exactChannel;
    const rank=(trusted?100:0)+(exact?30:0)+(contains(name,track)?15:0)+
      (exactChannel?25:contains(name,artist)?10:0)-(version?45:0);
    return [{id,title,channel,trusted,rank}];
  }).sort((a,b)=>b.rank-a.rank);
}

export function createRelay(origin,request=fetch) {
  let accounts={}, waiting=new Map(), playlists=new Map(), plan, busy=false, revision=0;
  const redirect=provider=>origin+'/'+provider;
  async function json(uri,options={}) {
    let response;
    try {
      response=await request(uri,{...options,signal:AbortSignal.timeout(20000),redirect:'error'});
    } catch { fail('network'); }
    const data=await response.json().catch(()=>({}));
    if (!response.ok) {
      const reason=data.error?.errors?.[0]?.reason;
      if (response.status===429 || ['quotaExceeded','dailyLimitExceeded','rateLimitExceeded'].includes(reason)) fail('quota');
      fail(response.status===401?'expired':response.status===403?'denied':'service');
    }
    return data;
  }
  function account(provider) {
    const entry=accounts[provider];
    if (!entry || entry.expires<=Date.now()) fail('expired');
    return entry;
  }
  function api(path,params={},body) {
    const google=path.startsWith(yt);
    const token=account(google?'google':'spotify').token;
    const headers={Authorization:'Bearer '+token};
    if (body) headers['Content-Type']='application/json';
    return json(url(path,params),{headers,method:body?'POST':'GET',body:body?JSON.stringify(body):undefined});
  }
  function login({provider,id,secret}) {
    const google=provider==='google';
    if (!(google || provider==='spotify') ||
        !(google?/^[\w-]+\.apps\.googleusercontent\.com$/:/^[a-zA-Z0-9]{32}$/).test(id) ||
        (google && (!secret || typeof secret!=='string'))) fail('config');
    const state=nonce(),verifier=nonce();
    waiting.set(provider,{state,verifier,id,secret,expires:Date.now()+600000});
    const params={client_id:id,response_type:'code',redirect_uri:redirect(provider),state,
      code_challenge_method:'S256',code_challenge:createHash('sha256').update(verifier).digest('base64url'),
      scope:google?'https://www.googleapis.com/auth/youtube.force-ssl':'user-top-read user-library-read playlist-read-private user-read-private'};
    if (google) params.prompt='select_account';
    return {url:url(google?'https://accounts.google.com/o/oauth2/v2/auth':'https://accounts.spotify.com/authorize',params)};
  }
  async function callback(provider,params) {
    const item=waiting.get(provider);
    if (!item || params.get('state')!==item.state || item.expires<Date.now() || busy) fail('state');
    waiting.delete(provider);
    if (!params.get('code')) fail('denied');
    const google=provider==='google';
    const body=new URLSearchParams({grant_type:'authorization_code',code:params.get('code'),
      client_id:item.id,redirect_uri:redirect(provider),code_verifier:item.verifier});
    if (google) body.set('client_secret',item.secret);
    const session=revision;
    busy=true;
    try {
      const data=await json(google?'https://oauth2.googleapis.com/token':'https://accounts.spotify.com/api/token',{method:'POST',body});
      if (!data.access_token || !(Number(data.expires_in)>0)) fail('config');
      const info=await json(google?url(yt+'channels',{part:'snippet',mine:'true'}):sp+'me',
        {headers:{Authorization:'Bearer '+data.access_token}});
      const profile=google?info.items?.[0]:info;
      if (!profile?.id || revision!==session) fail('profile');
      accounts[provider]={token:data.access_token,expires:Date.now()+1000*data.expires_in,
        id:profile.id,name:google?profile.snippet.title:profile.display_name || profile.id};
      playlists.clear();
      plan=null;
    } finally { busy=false; }
  }
  async function list() {
    const me=account('spotify');
    const owned=new Map();
    for (let offset=0;offset<1000;offset+=50) {
      const page=await api(sp+'me/playlists',{limit:50,offset});
      for (const row of page.items||[]) {
        if (row?.owner?.id===me.id && /^[A-Za-z0-9]+$/.test(row.id)) owned.set(row.id,row.name);
      }
      if (!page.next) break;
    }
    playlists=owned;
    return {items:[...owned]};
  }
  async function songs({source,offset=0,limit=20,queue}) {
    if (![10,20,30,50].includes(limit) || !Number.isSafeInteger(offset) || offset<0 || offset>100000) fail('input');
    if (source==='local') {
      if (!Array.isArray(queue) || queue.length>500) fail('input');
      return {items:queue.slice(offset,offset+limit).map(s=>{
        if (typeof s.name!=='string' || typeof s.artist!=='string' || !s.artist || !s.name) fail('input');
        return {name:s.name.slice(0,300),artist:s.artist.slice(0,300)};
      }),more:queue.length>offset+limit};
    }
    let path, params={limit,offset};
    if (source==='saved') path='me/tracks';
    else if (['short_term','medium_term','long_term'].includes(source)) {
      path='me/top/tracks';
      params.time_range=source;
    } else if (playlists.has(source)) {
      path='playlists/'+source+'/items';
      const playlist=await api(sp+'playlists/'+source,{fields:'owner(id)'});
      if (playlist.owner?.id!==account('spotify').id) fail('denied');
    } else fail('input');
    const data=await api(sp+path,params);
    const items=(data.items||[]).flatMap(row=>{
      const s=row?.track || row?.item || row;
      if (!s?.name || !s.artists?.[0]?.name || s.is_local || s.type!=='track') return [];
      return [{name:s.name,artist:s.artists[0].name,spotify:s.id}];
    });
    return {items,more:!!data.next};
  }

  async function run(data) {
    const {action}=data;
    if (action==='status') return Object.fromEntries(Object.entries(accounts)
      .filter(([,v])=>v.expires>Date.now()).map(([k,v])=>[k,v.name]));
    if (busy) fail('busy');
    busy=true;
    try {
      if (action==='reset') {
        accounts={}; waiting.clear(); playlists.clear(); plan=null; revision++;
        return {};
      }
      if (action==='login') return login(data);
      if (action==='lists') return await list();
      if (action==='start') {
        account('google');
        const result=await songs(data);
        plan={id:nonce(),rows:result.items.map(song=>({song})),done:new Set()};
        return {id:plan.id,...result};
      }
      if (!plan || plan.id!==data.plan || plan.locked) fail('stale');
      if (action==='match') {
        const row=plan.rows[data.index];
        if (!Number.isInteger(data.index) || !row || plan.target) fail('input');
        if (!row.options) {
          const result=await api(yt+'search',{part:'snippet',type:'video',videoCategoryId:'10',
            maxResults:5,q:row.song.artist+' '+row.song.name});
          row.options=candidates(row.song,result.items||[]);
        }
        return {options:row.options};
      }
      if (action!=='publish' || data.approve!==true || !Array.isArray(data.ids) ||
          data.ids.length!==plan.rows.length || typeof data.title!=='string' ||
          !data.title.trim() || data.title.length>100 || /[<>]/.test(data.title)) fail('approval');
      const ids=new Set();
      for (const [index,id] of data.ids.entries()) {
        if (id===null) continue;
        if (!plan.rows[index].options?.some(v=>v.id===id) || ids.has(id)) fail('approval');
        ids.add(id);
      }
      if (!ids.size) fail('approval');
      const signature=JSON.stringify([data.title,data.ids]);
      if (plan.approval && plan.approval!==signature) fail('stale');
      if (!plan.target) {
        account('google');
        plan.locked=true;
        const result=await api(yt+'playlists',{part:'snippet,status'},
          {snippet:{title:data.title.trim()},status:{privacyStatus:'private'}});
        if (!result.id || result.status?.privacyStatus!=='private') fail('uncertain');
        plan.approval=signature;
        plan.target=result.id;
        plan.locked=false;
      } else {
        // A timed-out insert may already have succeeded. Reconcile before resuming.
        const current=await api(yt+'playlistItems',{part:'snippet',maxResults:50,playlistId:plan.target});
        if (current.nextPageToken || !Array.isArray(current.items)) fail('uncertain');
        const seen=current.items.map(r=>r.snippet.resourceId.videoId);
        if (seen.some((v,i)=>v!==[...ids][i])) fail('uncertain');
        plan.done=new Set(seen);
      }
      for (const videoId of ids) {
        if (plan.done.has(videoId)) continue;
        try {
          await api(yt+'playlistItems',{part:'snippet'},{snippet:{playlistId:plan.target,
            resourceId:{kind:'youtube#video',videoId}}});
          plan.done.add(videoId);
        } catch (error) {
          return {playlist:plan.target,count:plan.done.size,error:error.message};
        }
      }
      plan.locked=true;
      return {playlist:plan.target,count:plan.done.size};
    } finally { busy=false; }
  }
  return {run,callback};
}
