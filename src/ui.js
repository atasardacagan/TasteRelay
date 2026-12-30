const $ = id => document.getElementById(id);
const all = selector => document.querySelectorAll(selector);
let tr = navigator.language.toLowerCase().startsWith('tr');
const t = id => copy[id][Number(tr)];
const locale = () => tr ? 'tr-TR' : 'en-GB';
const num = n => n.toLocaleString(locale());
const date = n => new Date(n).toLocaleDateString(locale(),{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'});
const monthName = month => new Date(month+'-01T00:00Z').toLocaleDateString(locale(),{timeZone:'UTC',month:'short',year:'numeric'});
const normalizedSearch = s => normalized(s).normalize('NFD').replace(/\p{M}/gu,'').replaceAll('ı','i');

let worker, result, demo, mode, matches, shown, picks, queue, manual, restored, edition, loading, message;
let toastTimer, objectURL, reading = 0, ticket = 0, lastPeriod = '90';
const labels = new Map();

function element(tag,value,style) {
  const el = document.createElement(tag);
  if (value != null) el.textContent = value;
  if (style) el.className = style;
  return el;
}
function glyph(id) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('class','glyph');
  svg.setAttribute('aria-hidden','true');
  const use = document.createElementNS(svg.namespaceURI,'use');
  use.setAttribute('href','#i-'+id);
  svg.append(use);
  return svg;
}
function label(el,text) {
  el.setAttribute('aria-label',text);
  el.title = text;
  return el;
}
function action(icon,title,handler,cls='') {
  const button = label(element('button',null,'icon '+cls),title);
  button.append(glyph(icon));
  button.onclick = handler;
  return button;
}
function openSearch(song) {
  const a = label(element('a',null,'icon yt'),t('search')+' · '+song.name);
  a.href = searchURL(song);
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.append(glyph('yt'));
  return a;
}
function translate() {
  document.documentElement.lang = tr ? 'tr' : 'en';
  for (const el of all('[data-t]')) el.textContent = t(el.dataset.t);
  for (const el of all('[data-label]')) label(el,t(el.dataset.label));
  for (const [el,span] of labels) span.textContent = t(el.dataset.txt);
  $('lang').querySelector('span').textContent = tr ? 'EN' : 'TR';
  label($('lang'),tr ? 'English' : 'Türkçe');
  $('q').placeholder = t('filter');
  $('msg').textContent = message ? t(message) : '';
  $('stage').textContent = t('loading');
  if (result) renderProfile();
}
function toast(text) {
  clearTimeout(toastTimer);
  $('notice').textContent = text;
  toastTimer = setTimeout(()=>$('notice').textContent = '',2100);
}

function ask(key,fn) {
  $('question').textContent = t(key);
  $('accept').onclick = () => { $('confirm').close(); fn(); };
  $('confirm').showModal();
}
function stopWorker() {
  worker?.terminate();
  worker = null;
  if (objectURL) URL.revokeObjectURL(objectURL);
  objectURL = null;
}
function busy(value) {
  loading = value;
  $('loading').hidden = !value;
  $('start').hidden = !!result || value;
  $('results').hidden = !result || value;
  $('stage').textContent = t('loading');
}
function clearSession(error='') {
  ++reading;
  ++ticket;
  stopWorker();
  result = null;
  demo = manual = restored = false;
  matches = [];
  picks = [];
  queue = [];
  mode = 'mix';
  edition = shown = 0;
  message = error;
  for (const id of ['files','resumeFile','destination','q','albumTitle']) $(id).value = '';
  for (const id of ['list','stats','axis','dates','total','source','insight','bars','months','queue','matched',
    'matchInfo','trayMeta','description','size','monthLabel','alert','notice','coverage']) $(id).replaceChildren();
  $('print').width = 1600;
  $('cover').width = 560;
  $('msg').textContent = message ? t(message) : '';
  $('period').value = lastPeriod = '90';
  $('focus').value = 'balance';
  $('limit').value = '30';
  $('cap').value = '2';
  $('pending').checked = $('tips').open = false;
  $('format').value = 'csv';
  $('apply').onclick = $('accept').onclick = null;
  $('progress').value = 0;
  busy(false);
}

function analyze(extra={}) {
  const value = $('period').value;
  busy(true);
  if (!worker) {
    try {
      objectURL = URL.createObjectURL(new Blob([$('core').textContent,'\n',$('worker').textContent],
        {type:'text/javascript'}));
      worker = new Worker(objectURL);
    } catch { clearSession('archive'); return; }
    worker.onerror = () => clearSession('archive');
    worker.onmessage = ({data})=>{
      if (data.ticket !== ticket) return;
      if (data.progress) {
        $('stage').textContent = t('loading')+' '+data.progress+' '+t('files');
        return;
      }
      if (data.error) { clearSession(data.error === 'limit' ? 'tooBig' : data.error); return; }
      if (result) $('q').value = '';
      result = data.result;
      lastPeriod = $('period').value;
      busy(false);
      renderProfile();
      $('heading').focus({preventScroll:true});
      window.scrollTo(0,0);
    };
  }
  const month = value.includes('-') ? value : '';
  worker.postMessage({...extra, days:month ? 0 : Number(value), month, ticket:++ticket});
}
function start(files) {
  if (loading) return;
  clearSession();
  demo = !files;
  analyze(files ? {files} : {demo:true});
}
function renderProfile() {
  const r = result;
  $('source').textContent = t(demo ? 'sample' : r.extended ? 'ext' : 'basic').toLocaleUpperCase(locale());
  $('dates').textContent = date(r.first)+' – '+date(r.last)+'  ·  UTC';
  $('stats').replaceChildren();
  for (const [n,k] of [[r.count,'plays'],[r.songs.length,'songs'],[r.people.length,'artists'],[Math.round(r.ms/60000),'minutes']]) {
    const box = element('div');
    box.append(element('b',num(n)),t(k));
    $('stats').append(box);
  }
  const top = r.songs[0];
  const gain = r.comparable && r.people.reduce((best,s)=>
    s.count-s.before > (best ? best.count-best.before : 0) ? s : best,null);
  const insight = $('insight');
  insight.replaceChildren();
  if (gain) insight.append(t('lift')+' · ',element('strong',gain.name),'  (+'+num(gain.count-gain.before)+' '+t('plays')+')');
  else if (top) insight.append(t('repeat')+' · ',element('strong',top.name),' — '+top.artist);
  else insight.textContent = t('empty');
  const period = $('period').value;
  $('months').label = t('jump');
  $('months').replaceChildren();
  for (const [month] of [...r.months].reverse()) $('months').append(new Option(monthName(month),month));
  $('period').value = period;
  chart(period);
  $('rising').disabled = !r.comparable;
  $('gems').disabled = !r.hasLibrary;
  $('rising').textContent = t('rising')+(r.comparable?'':' · '+t('historyNeeded'));
  $('gems').textContent = t('gems')+(r.hasLibrary?'':' · '+t('libraryNeeded'));
  if ($('focus').selectedOptions[0]?.disabled) $('focus').value = 'balance';
  refreshMix();
}

function chart(period) {
  const bars = $('bars');
  bars.replaceChildren();
  $('axis').replaceChildren();
  $('monthLabel').textContent = t('jump');
  if (!result.months.length) return;
  const at = result.months.findIndex(([month])=>month === period);
  const end = at < 0 ? result.months.length : Math.min(result.months.length,Math.max(12,at+6));
  const range = result.months.slice(Math.max(0,end-12),end);
  const max = Math.max(...range.map(([,n])=>n));
  for (const [month,n] of range) {
    const desc = monthName(month)+' · '+num(n)+' '+t('plays');
    const b = label(element('button'),desc);
    b.setAttribute('aria-pressed',String(month === period));
    b.onmouseenter = b.onfocus = ()=>$('monthLabel').textContent = desc;
    b.onmouseleave = b.onblur = ()=>$('monthLabel').textContent = t('jump');
    b.onclick = () => { $('period').value = month; changePeriod(); };
    const bar = element('i');
    bar.style.height = 100*n/max+'%';
    b.append(bar);
    bars.append(b);
  }
  $('axis').append(element('span',monthName(range[0][0])));
  if (range.length>1) $('axis').append(element('span',monthName(range.at(-1)[0])));
}

function changePeriod() {
  analyze();
}
function refreshMix() {
  picks = curate(result.songs,{focus:$('focus').value,cap:Number($('cap').value),limit:Number($('limit').value)});
  if (!manual) queue = picks.map(s=>({...s,done:false}));
  renderList();
  renderCard();
}
function renderCard() {
  const size = queue.length;
  $('description').textContent = t(!size?'none':manual?'custom':'synced');
  $('size').textContent = num(size);
  const share = coverage(result.songs,queue);
  const percent = share.toLocaleString(locale(),{style:'percent',maximumFractionDigits:1});
  $('coverage').replaceChildren(element('b',percent),t('share'));
  $('coverage').hidden = !size || !result.count;
  $('reviewMobile').querySelector('span').textContent = t('review')+' · '+size;
  $('reviewMobile').disabled = $('review').disabled = $('design').disabled = size===0;
  $('useMix').hidden = !manual || !picks.length;
  drawCover($('cover'),queue,edition,$('albumTitle').value);
}
function selectView(view) {
  mode = view;
  $('q').value = '';
  renderList();
}
function renderList(keep=0) {
  $('controls').hidden = mode !== 'mix';
  for (const btn of all('[data-view]')) btn.setAttribute('aria-pressed',String(btn.dataset.view === mode));
  const rows = mode==='mix' ? picks : mode==='track' ? result.songs : result.people;
  const q = normalizedSearch($('q').value);
  matches = !q ? rows : rows.filter(s=>normalizedSearch([s.name,s.artist,s.best,s.album].join(' ')).includes(q));
  const detail = mode==='mix' ? $('focus').value+'Note' : mode==='track' ? 'balanceNote' : 'artistNote';
  $('hint').textContent = t(detail);
  $('save').disabled = !matches.length;
  $('list').replaceChildren();
  if (!matches.length) $('list').textContent = t('empty');
  $('total').textContent = num(matches.length)+' '+t(mode === 'artist'?'artists':'songs')+' · '+
    num(result.excluded)+' '+t('exclude')+(result.duplicates?' · '+num(result.duplicates)+' '+t('duplicate'):'');
  shown = 0;
  appendRows(Math.max(20,keep));
}

function trackInfo(s) {
  const box = element('div',null,'trackInfo');
  const caption = element('small',s.artist || s.best);
  if (s.like) caption.append(element('span',t('saved'),'tag'));
  box.append(element('b',s.name),caption);
  return box;
}
function tile(s) {
  const seed = signature((s.artist || '')+s.name);
  const art = element('div',null,'tile');
  const palette = inks[(seed>>>9)%4];
  art.style.setProperty('--a',palette[seed%3]);
  art.style.setProperty('--b',palette[3+((seed>>>4)%3)]);
  art.style.setProperty('--x',(seed%100)+'%');
  art.style.setProperty('--angle',seed%360+'deg');
  return art;
}
function toggle(song,button) {
  const i = queue.findIndex(s=>songId(s)===songId(song));
  if (i < 0 && queue.length>=500) { toast(t('full')); return; }
  if (i<0) queue.push({...song,done:false});
  else queue.splice(i,1);
  manual = true;
  mark(button,song,i<0);
  renderCard();
  toast(t(i<0 ? 'added' : 'removed')+' · '+song.name);
}
function mark(button,s,selected) {
  label(button,t(selected?'remove':'add')+' · '+s.name);
  button.setAttribute('aria-pressed',String(selected));
  button.replaceChildren(glyph(selected?'tick':'plus'));
}
function appendRows(amount=20) {
  const top = matches.reduce((n,s)=>Math.max(n,s.score),1);
  const selected = new Set(queue.map(songId));
  const end = Math.min(matches.length,shown+amount);
  const batch = document.createDocumentFragment();
  for (;shown<end;shown++) {
    const s = matches[shown], row = element('div',null,'item'), info = trackInfo(s);
    const score = element('div',null,'score');
    const bar = element('i');
    bar.style.width = 100*s.score/top+'%';
    const count = element('span',num(s.count)+' '+t('plays'));
    score.append(count,element('small',s.artist ? s.days+' '+t('days') : s.distinct+' '+t('songs')),bar);
    if (s.artist) {
      const reason = element('details',null,'reason');
      const facts = [t('score')+' '+s.score.toFixed(1),s.completed+' '+t('completed'),t('recent')+' '+s.recent];
      if (result.comparable) facts.push(t('previous')+' '+s.before);
      if (s.album) facts.push(s.album);
      reason.append(element('summary',t('detail')),element('p',facts.join(' · ')));
      info.append(reason);
    }
    row.append(element('span',shown+1,'numcol'),tile(s),info,score);
    if (!demo) row.append(openSearch(s));
    if (s.artist) {
      const button = action('plus','',()=>toggle(s,button),'add');
      mark(button,s,selected.has(songId(s)));
      row.append(button);
    } else {
      row.append(action('list',t('allBy')+' · '+s.name,()=>{
        mode = 'track';
        $('q').value = s.name;
        renderList();
        $('q').focus();
        $('views').scrollIntoView({block:'start'});
      }));
    }
    batch.append(row);
  }
  $('list').append(batch);
  $('more').hidden = shown>=matches.length;
}
function download(blob,name) {
  const a = element('a');
  const url = URL.createObjectURL(blob);
  a.href = url;
  a.download = (demo?'demo-':'')+'TasteRelay-'+name;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(url),3000);
}
function fileOf(text,type='text/csv') {
  return new Blob([text],{type:type+';charset=utf-8'});
}
function currentExport() {
  return $('pending').checked ? queue.filter(s=>!s.done) : queue;
}
function exportList() {
  const format = $('format').value;
  const rows = currentExport();
  if (!rows.length) return;
  const txt = format==='txt';
  const blob = fileOf(playlist(rows,format),txt?'text/plain':'text/csv');
  if (!txt && blob.size>2_000_000) { $('alert').textContent = t('csvLimit'); return; }
  download(blob,format==='artists'?'artists.csv':txt?'playlist.txt':'playlist.csv');
}
function progress() {
  const done = queue.filter(s=>s.done).length;
  $('progress').max = queue.length || 1;
  $('progress').value = done;
  $('trayMeta').textContent = (demo?t('demoNote')+' · ':'')+done+' / '+queue.length+' '+t('status');
  $('download').disabled = !currentExport().length;
  $('compare').disabled = done===queue.length;
  $('session').disabled = $('designTray').disabled = $('empty').disabled = !queue.length;
  $('empty').hidden = restored;
  $('back').textContent = t(restored?'exit':'back');
}
function openTray() {
  $('alert').textContent = '';
  $('pending').checked = false;
  $('tips').open = false;
  renderQueue();
  $('queue').scrollTop = 0;
  $('tray').showModal();
  $('tray').scrollTop = 0;
}
function renderQueue() {
  $('queue').replaceChildren();
  progress();
  if (!queue.length) $('queue').textContent = t('none');
  queue.forEach((song,index)=>{
    const row = element('div',null,'entry');
    const check = label(element('input'),t('done')+' · '+song.name);
    check.type = 'checkbox';
    check.checked = song.done;
    check.onchange = () => { song.done=check.checked; manual=true; progress(); };
    const field = element('label');
    field.append(check,element('span',t('done')));
    const order = element('div',null,'order');
    for (const [key,delta] of [['up',-1],['down',1]]) {
      const next = index + delta;
      const move = action(key,t(key)+' · '+song.name,()=>{
        [queue[index],queue[next]] = [queue[next],queue[index]];
        manual = true;
        renderQueue();
        const target = $('queue').children[next];
        const dir = (next===0 || next===queue.length-1) ? -delta : delta;
        target.querySelectorAll('.order button')[dir===-1 ? 0 : 1].focus();
      });
      move.disabled = next < 0 || next >= queue.length;
      order.append(move);
    }
    if (queue.length>1) row.append(order);
    row.append(element('span',index+1,'numcol'),trackInfo(song));
    if (!demo) row.append(openSearch(song));
    row.append(field);
    if (!restored) row.append(action('x',t('remove')+' · '+song.name,()=>{
      queue.splice(index,1);
      manual = true;
      renderQueue();
      $('queue').children[Math.min(index,queue.length-1)]?.querySelector('input')?.focus();
    }));
    $('queue').append(row);
  });
}

async function compare(file) {
  const token = ++reading;
  $('alert').textContent = '';
  try {
    if (file.size>2_000_000) throw new Error();
    const text = await file.text();
    if (token!==reading || !$('tray').open) return;
    const {matches:found,conflicts,missing} = compareList(queue,text);
    $('matchInfo').textContent = [found.length+' '+t('matches'),conflicts.length+' '+t('conflicts'),
      missing.length+' '+t('missingSongs')].join(' · ');
    $('matched').replaceChildren();
    const chosen = new Set(found);
    $('apply').disabled = !found.length;
    for (const song of found) {
      const row = element('label',null,'entry');
      const box = element('input');
      box.type = 'checkbox';
      box.checked = true;
      box.onchange = ()=>{
        if (box.checked) chosen.add(song); else chosen.delete(song);
        $('apply').disabled = !chosen.size;
      };
      row.append(box,trackInfo(song));
      $('matched').append(row);
    }
    for (const song of conflicts) {
      const row = element('div',null,'entry');
      row.append(trackInfo(song),element('small',t('conflict')));
      $('matched').append(row);
    }
    $('apply').onclick = () => {
      for (const song of chosen) song.done = true;
      manual = true;
      $('pending').checked = true;
      $('comparison').close();
      renderQueue();
    };
    $('comparison').showModal();
  } catch { if (token===reading) $('alert').textContent = t('tableError'); }
}
async function resume(file) {
  clearSession();
  const token = reading;
  busy(true);
  try {
    if (file.size>8_000_000) throw new Error();
    const data = readPlan(await file.text());
    if (token!==reading) return;
    demo = data.demo;
    edition = data.edition;
    $('albumTitle').value = data.title;
    queue = data.songs;
    restored = manual = true;
    busy(false);
    openTray();
  } catch { if (token===reading) clearSession('planError'); }
}
function exitTray() {
  if (restored) ask('reset',()=>$('tray').close());
  else $('tray').close();
}
let reverse = false;
function renderPrint() {
  if (queue.length) drawCover($('print'),queue,edition,$('albumTitle').value,reverse);
}
function side(b) {
  reverse=b;
  $('front').setAttribute('aria-pressed',String(!b));
  $('reverse').setAttribute('aria-pressed',String(b));
  $('artHint').textContent=t(b?'backHint':'artHelp');
  renderPrint();
}
function studio() {
  side(false);
  $('studio').showModal();
}
for (const el of all('[data-i]')) el.prepend(glyph(el.dataset.i));
for (const el of all('[data-txt]')) {
  const span = element('span');
  // Keep the glyph when translating the label.
  span.className = 'caption';
  labels.set(el,span);
  el.append(span);
}
for (const button of all('[data-close]')) button.onclick = ()=>button.closest('dialog').close();
for (const btn of all('[data-view]')) btn.onclick = ()=>selectView(btn.dataset.view);
for (const id of ['focus','limit','cap']) $(id).onchange = refreshMix;
$('period').onchange = changePeriod;
$('q').oninput = ()=>renderList();
$('more').onclick = ()=>appendRows();
$('lang').onclick = ()=>{ tr = !tr; translate(); };
$('help').onclick = $('privacy').onclick = ()=>{ $('guide').showModal(); $('guide').scrollTop = 0; };
$('choose').onclick = ()=>$('files').click();
$('files').onchange = e=>{ const files=Array.from(e.target.files); if (files.length) start(files); };
$('demo').onclick = ()=>start();
$('resume').onclick = ()=>$('resumeFile').click();
$('resumeFile').onchange = e=>{ if (e.target.files.length) resume(e.target.files[0]); };
$('cancel').onclick = ()=>{
  if (!result) { clearSession(); return; }
  // Cancelling a date change must not discard a manually edited queue.
  ++ticket;
  $('period').value = lastPeriod;
  busy(false);
  $('period').focus();
};
$('clear').onclick = ()=>ask('reset',()=>{
  clearSession();
  $('choose').focus();
  window.scrollTo(0,0);
});
$('save').onclick = ()=>download(fileOf(csv(matches)),'report-'+mode+'.csv');
$('review').onclick = $('reviewMobile').onclick = openTray;
$('useMix').onclick = ()=>ask('replace',()=>{
  manual=false;
  refreshMix();
});
$('design').onclick = $('designTray').onclick = studio;
$('front').onclick = ()=>side(false);
$('reverse').onclick = ()=>side(true);
$('shuffle').onclick = ()=>{ edition=(edition+1)%inks.length; renderPrint(); };
let frame;
$('albumTitle').oninput = ()=>{
  cancelAnimationFrame(frame);
  frame=requestAnimationFrame(renderPrint);
};
$('studio').onclose = ()=>{ cancelAnimationFrame(frame); if (result) renderCard(); };
$('png').onclick = ()=>{
  cancelAnimationFrame(frame);
  renderPrint();
  const name=reverse?'tracklist.png':'cover.png';
  $('print').toBlob(blob=>{ if (blob) download(blob,name); },'image/png');
};
$('compare').onclick = ()=>$('destination').click();
$('destination').onchange = e=>{
  if (e.target.files.length) compare(e.target.files[0]);
  e.target.value = '';
};
$('comparison').onclose = ()=>{
  $('matched').replaceChildren();
  $('apply').onclick = null;
};
$('pending').onchange = progress;
$('download').onclick = exportList;
$('session').onclick = ()=>download(fileOf(planFile(queue,demo,edition,$('albumTitle').value),'application/json'),'progress.json');
$('empty').onclick = ()=>ask('emptyQuestion',()=>{ manual=true; queue=[]; $('tray').close(); });
$('back').onclick = $('closeTray').onclick = exitTray;
$('tray').oncancel = e=>{ e.preventDefault(); exitTray(); };
$('tray').onclose = ()=>{
  reading++;
  $('queue').replaceChildren();
  if (restored) clearSession();
  else if (result) { renderCard(); renderList(shown); }
};
function canDrop() {
  return !result && !loading && !document.querySelector('dialog[open]');
}
window.addEventListener('dragover',e=>{
  e.preventDefault();
  if (canDrop() && e.dataTransfer.types.includes('Files')) $('drop').hidden=false;
});
window.addEventListener('dragleave',e=>{ if (!e.relatedTarget) $('drop').hidden=true; });
window.addEventListener('drop',e=>{
  e.preventDefault();
  $('drop').hidden=true;
  const files = Array.from(e.dataTransfer.files);
  if (files.length && canDrop()) {
    if (files.length===1 && /TasteRelay-progress.*\.json$/i.test(files[0].name)) resume(files[0]);
    else start(files);
  }
});
clearSession();
translate();
drawCover($('sleeve'));
