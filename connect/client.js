(()=>{
const text=(en,trText)=>tr?trText:en;
const labels={
 intro:['Search music, review recordings and approve a private playlist.','Müzik ara, doğru kayıtları kontrol et ve özel listeyi onayla.'],
 setup:['Session setup','Oturum ayarları'],link:['Connect','Bağlan'],
 spotify:['Register this redirect and enter the Web API Client ID','Bu dönüş adresini kaydet ve Web API Client ID gir'],
 google:['Enable YouTube Data API v3, create a Desktop OAuth client, add your test account and choose the client JSON.','YouTube Data API v3’ü aç, Masaüstü OAuth istemcisi oluştur, test hesabını ekle ve istemci JSON’unu seç.'],
 private:['In-memory session. Use of YouTube implies acceptance of its terms.','Oturum bellekte kalır. YouTube kullanımı hizmet şartlarına tabidir.'],
 source:['Source','Kaynak'],batch:['Batch size','Grup boyutu'],name:['Playlist name','Liste adı'],
 short:['Top · recent','Favoriler · yakın dönem'],medium:['Top · medium term','Favoriler · orta dönem'],long:['Top · long term','Favoriler · uzun dönem'],
 saved:['Liked songs','Beğenilen şarkılar'],local:['My TasteRelay list','TasteRelay seçkim'],lists:['Load my playlists','Listelerimi getir'],
 terms:['Matching sends titles and artists to YouTube. Only recognized music appears in YouTube Music.','Eşleştirme sanatçı ve parça adlarını YouTube’a gönderir. YouTube Music yalnızca müzik olarak tanınan kayıtları gösterir.'],
 match:['Auto-match','Otomatik eşleştir'],next:['Next batch','Sonraki grup'],stop:['Stop','Durdur'],unlink:['Disconnect','Bağlantıyı kes'],
 verify:['Review the matches. Uncertain versions are skipped unless selected.','Eşleşmeleri incele. Belirsiz sürümler sen seçmedikçe atlanır.'],
 verifyTitle:['Verify private playlist','Özel listeyi doğrula'],cancel:['Cancel','Vazgeç'],approve:['Approve and transfer','Onayla ve aktar'],
 config:['Enter Spotify Client ID or choose a Google Desktop OAuth file.','Spotify Client ID gir veya Google Masaüstü OAuth dosyanı seç.'],
 expired:['Reconnect your accounts.','Hesaplarını tekrar bağla.'],quota:['API limit reached. Try later.','API sınırına ulaşıldı. Sonra tekrar dene.'],
 failed:['Check connection, app permissions and API settings.','Bağlantıyı, izinleri ve API ayarlarını kontrol et.'],
 duplicate:['Select each recording once.','Aynı kaydı yalnızca bir kez seç.'],
 uncertain:['Check your YouTube library before restarting.','Yeniden başlamadan önce YouTube kitaplığını kontrol et.']
};
const w=k=>text(...(labels[k]||labels.failed));
const token=location.hash.slice(1);
history.replaceState(null,'','/');
let status={},plan,rows=[],offset=0,stop=false,locked=false,partial=false,complete=false;
const info=s=>$('relayStatus').textContent=s;
const local=()=>$('originList').value==='local';
async function call(action,params={}) {
  const res=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json','X-Relay':token},
    body:JSON.stringify({action,...params})});
  const data=await res.json();
  if(!res.ok) throw Error(data.error);
  return data;
}
function count(){
  const n=rows.filter(r=>r.select?.value).length;
  $('submitList').textContent=(partial?text('Resume','Sürdür'):text('Review','İncele'))+' · '+n;
  $('submitList').disabled=locked||complete||!n;
}
function update(){
  for(const el of $('relay').querySelectorAll('input,select,button')) el.disabled=locked;
  $('stopMatch').disabled=false;
  $('getLists').disabled=locked||!status.spotify;
  $('loginSp').disabled=locked||!!status.spotify;
  $('loginYt').disabled=locked||!!status.google;
  $('matchSongs').disabled=locked||!status.google||!(local()?queue.length&&!demo:status.spotify);
  $('nextSongs').disabled=$('matchSongs').disabled;
  if(partial||complete) {
    $('listName').disabled=true;
    for(const r of rows) if(r.select) r.select.disabled=true;
  }
  $('spState').textContent=status.spotify||'—';
  $('ytState').textContent=status.google||'—';
  count();
}
async function task(fn){
  if(locked) return;
  locked=true;stop=false;update();info('…');
  try{await fn()}catch(e){info(w(e.message))}
  finally{locked=false;$('stopMatch').hidden=true;update()}
}
function clear(){
  rows=[];plan=null;partial=complete=false;
  for(const id of ['pairs','approved','sent','scope']) $(id).replaceChildren();
  $('reviewSongs').hidden=$('nextSongs').hidden=true;
  info('');
}
function login(provider){
  task(async()=>{
    const popup=window.open('about:blank','_blank');
    if(!popup) throw Error('failed');
    popup.opener=null;
    try{
      let id=$('spId').value.trim(),secret;
      if(provider==='google'){
        const file=$('ytClient').files[0];
        if(!file||file.size>50000) throw Error('config');
        const client=await file.text().then(JSON.parse).catch(()=>null);
        id=client?.installed?.client_id;
        secret=client?.installed?.client_secret;
      }
      const response=await call('login',{provider,id,secret});
      popup.location.href=response.url;
      info(text('Sign in on the new tab.','Yeni sekmede oturumu aç.'));
      $('stopMatch').hidden=false;
      for(let i=0;i<600&&!stop;i++){
        await new Promise(resolve=>setTimeout(resolve,1000));
        status=await call('status');
        if(status[provider]){
          clear();$('owned').replaceChildren();
          $('setup').open=!(status.google&&(local()||status.spotify));
          return;
        }
      }
      throw Error('failed');
    }finally{popup.close()}
  });
}
function pair(row,options){
  row.options=options;
  const select=element('select');
  select.disabled=true;
  select.setAttribute('aria-label',row.song.name);
  select.append(new Option(options.length?text('Skip','Atla'):text('No results','Sonuç yok'),''));
  for(const v of options) select.append(new Option(v.title+' — '+v.channel,v.id));
  const top=options[0];
  if(top?.trusted&&!options[1]?.trusted&&!rows.some(r=>r.select?.value===top.id))select.value=top.id;
  row.select=select;
  const source=element('div'), title=element(row.song.spotify?'a':'strong',row.song.name);
  if(row.song.spotify){
    title.href='https://open.spotify.com/track/'+encodeURIComponent(row.song.spotify);
    title.rel='noopener noreferrer';title.target='_blank';
  }
  source.append(title,element('span',row.song.artist));
  const box=element('div'),caption=element('span'),link=element('a','YouTube ↗');
  link.target='_blank';link.rel='noopener noreferrer';
  box.append(select,caption);
  select.onchange=()=>{
    const v=options.find(o=>o.id===select.value);
    link.hidden=!v;
    if(v)link.href='https://www.youtube.com/watch?v='+v.id;
    caption.textContent=v?v.title+' · '+v.channel:'';
    count();
  };
  select.onchange();
  const line=element('div',null,'pair');
  line.append(source,box,link);
  $('pairs').append(line);
}
function match(next){
  task(async()=>{
    clear();
    const limit=Number($('batchSize').value);
    offset=next?offset+limit:0;
    const data=await call('start',{source:$('originList').value,offset,limit,
      queue:local()?queue.filter(s=>!s.done).map(({artist,name})=>({artist,name})):undefined});
    rows=data.items.map(song=>({song}));plan=data.id;
    $('nextSongs').hidden=!data.more;
    $('stopMatch').hidden=false;
    $('reviewSongs').hidden=!rows.length;
    $('setup').open=false;
    for(let i=0;i<rows.length&&!stop;i++){
      info((offset+i+1)+' / '+(offset+rows.length)+' · '+rows[i].song.name);
      const result=await call('match',{plan,index:i});
      pair(rows[i],result.options);
    }
    info(rows.length?'':text('No tracks in this batch.','Bu grupta parça yok.'));
  });
}
function review(){
  const ids=rows.map(r=>r.select?.value||null), chosen=ids.filter(Boolean);
  const title=$('listName').value.trim();
  if(!title||/[<>]/.test(title)){ $('listName').focus();return; }
  if(new Set(chosen).size!==chosen.length){info(w('duplicate'));return}
  $('scope').textContent=[status.google,title,chosen.length+' '+t('songs'),
    partial?text('Resume existing playlist','Var olan listeyi sürdür'):text('New private playlist','Yeni özel liste')].join(' · ');
  $('approved').replaceChildren();
  rows.forEach((r,i)=>{
    if(!ids[i])return;
    const v=r.options.find(o=>o.id===ids[i]);
    $('approved').append(element('p',v.title+' — '+v.channel));
  });
  $('approve').onclick=()=>{
    $('consent').close();
    task(async()=>{
      let data;
      try { data=await call('publish',{plan,ids,title,approve:true}); }
      catch(err){complete=true;throw Error('uncertain')}
      partial=!!data.error;complete=!partial;
      const a=element('a',text('Open YouTube Music ↗','YouTube Music’te aç ↗'));
      a.href='https://music.youtube.com/playlist?list='+encodeURIComponent(data.playlist);
      a.rel='noopener noreferrer';a.target='_blank';
      $('sent').replaceChildren(data.count+' / '+chosen.length+' · ',a);
      info(data.error?w(data.error)+' '+w('uncertain'):text('Transfer complete','Aktarım tamamlandı'));
      $('sent').scrollIntoView({block:'nearest'});
    });
  };
  $('consent').showModal();
}
const open=element('button',null,'primary');
const fromList=element('button',null,'primary');
$('start').querySelector('.pitch .actions').prepend(open);
$('tray').querySelector('.exports').prepend(fromList);
function translateRelay(){
  for(const el of all('[data-r]')) el.textContent=w(el.dataset.r);
  for(const el of all('[data-a]')) el.setAttribute('aria-label',w(el.dataset.a));
  open.textContent=text('Connect accounts','Hesapları bağla');
  fromList.textContent=text('Transfer directly','Doğrudan aktar');
}
function showRelay(useQueue){
  translateRelay();
  $('localChoice').disabled=!useQueue;
  if(local()||useQueue){clear();$('originList').value=useQueue?'local':'short_term'}
  $('relay').showModal();
  task(async()=>{
    if(!token){info(text('Reopen with launcher','Başlatıcıyla yeniden aç'));return}
    status=await call('status');
    $('setup').open=!(status.google&&(local()||status.spotify));
    info('');
  });
}
$('lang').addEventListener('click',translateRelay);
$('review').addEventListener('click',()=>fromList.hidden=demo);
$('reviewMobile').addEventListener('click',()=>fromList.hidden=demo);
$('tray').addEventListener('focusin',()=>fromList.hidden=demo||!queue.some(s=>!s.done));
open.onclick=()=>showRelay(false);
fromList.onclick=()=>showRelay(true);
$('loginSp').onclick=()=>login('spotify');
$('loginYt').onclick=()=>login('google');
$('getLists').onclick=()=>task(async()=>{
  const data=await call('lists');
  $('owned').replaceChildren(...data.items.map(([id,name])=>new Option(name,id)));
  if(data.items.length){clear();$('originList').value=data.items[0][0]}
  info('Spotify · '+data.items.length);
});
$('matchSongs').onclick=()=>match(false);
$('nextSongs').onclick=()=>match(true);
$('originList').onchange=$('batchSize').onchange=()=>{clear();update()};
$('stopMatch').onclick=()=>stop=true;
$('submitList').onclick=review;
$('decline').onclick=()=>$('consent').close();
$('hideRelay').onclick=()=>$('relay').close();
$('relay').oncancel=e=>{if(locked)e.preventDefault()};
$('unlink').onclick=()=>task(async()=>{
  await call('reset');clear();status={};$('owned').replaceChildren();
  $('ytClient').value=$('spId').value='';$('setup').open=true;
  $('originList').value='short_term';$('listName').value='TasteRelay';
  info(text('Disconnected','Bağlantı kesildi'));
});
translateRelay();
$('offlineHint').hidden=true;
copy.policy=['This online session uses Spotify and Google OAuth. Searches send the artist and title to YouTube. Only a confirmed selection creates a private playlist. Disconnect or close the server to clear tokens.',
 'Çevrimiçi oturum Spotify ve Google OAuth kullanır. Aramada sanatçı ve parça adı YouTube’a gider. Özel liste yalnızca onaylanan seçimle oluşturulur. Erişim bilgilerini silmek için bağlantıyı kes veya sunucuyu kapat.'];
translate();
showRelay(false);
})();
