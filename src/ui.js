const strings = {
  title:['What’s still on repeat?', 'Hâlâ ne dinliyorsun?'],
  intro:['Find the songs you return to on Spotify and start exploring them on YouTube Music.', 'Spotify’da tekrar açtığın parçaları keşfet ve YouTube Music’te nereden başlayacağını seç.'],
  choose:['Open ZIP or JSON', 'ZIP veya JSON seç'],
  demo:['Try a demo', 'Örnekle dene'],
  start:['Your history stays on this device', 'Dinleme geçmişin bu cihazda kalır'],
  help:['Open your Spotify Extended Streaming History ZIP. You can select Account Data alongside it to give saved songs extra weight. No installation, account connection or upload required.', 'Spotify geniş kapsamlı dinleme geçmişi ZIP’ini aç. Kayıtlı şarkılara ek ağırlık vermek için hesap verilerini de aynı anda seçebilirsin. Kurulum, hesap bağlantısı veya sunucuya yükleme gerekmez.'],
  request:['Request your data from Spotify ↗','Spotify’dan verilerini iste ↗'],
  reset:['Clear data','Verileri temizle'],
  guide:['Search for an artist or song, check the recording and like your favorites in YouTube Music. You can also pick artists if offered.', 'Şarkı veya sanatçıyı ara, doğru kaydı kontrol et ve sevdiklerini YouTube Music’te beğen. Sunulan sanatçılar arasından da seçim yapabilirsin.'],
  taste:['Choose artists ↗','Sanatçı seç ↗'],
  mix:['Starter mix','Başlangıç seçkisi'],
  artist:['Artists','Sanatçılar'],
  track:['Songs','Şarkılar'],
  half:['180 days','180 gün'], quarter:['90 days','90 gün'], year:['365 days','365 gün'], ever:['All time','Tüm geçmiş'],
  save:['Export CSV','CSV indir'], more:['Show more','Devamını göster'],
  why:['How does ranking work?', 'Sıralama nasıl çalışıyor?'],
  method:['The period ends on the last recorded day (UTC). Skips and plays under 30 seconds are excluded, except completed short songs. Each minute earns one point up to four per play. Completed plays earn 25% more. Each distinct day adds two points per track. Saved tracks get a 15% bonus. Artist scores sum their tracks.', 'Dönem son kaydın olduğu gün biter (UTC). Atlanan parçalar ve tamamlanmadan kesilen 30 saniyeden kısa dinlemeler dışarıda kalır. Her dakika bir puan getirir, dinleme başına üst sınır dört puandır. Tamamlanan kayıtlar %25 ek puan alır. Her farklı gün şarkıya iki puan ekler. Kitaplıktaki şarkıların puanı %15 artar. Sanatçı puanı şarkıların toplamıdır.'],
  limits:['Extended history takes priority. Standard history can lack skip and completion data. Identifiable podcasts, audiobooks and private plays are excluded. This estimate cannot recreate a recommendation algorithm or import past plays.', 'Geniş kapsamlı geçmişe öncelik verilir. Standart geçmişte atlama ve bitirme bilgisi eksik olabilir. Tanınabilen podcast, sesli kitap ve gizli oturumlar çıkarılır. Bu tahmin, öneri algoritmasını kopyalayamaz ve geçmiş dinlemeleri aktaramaz.'],
  privacy:['Analysis runs offline. Opening a search sends that query to YouTube Music. No account changes are made. Clearing the page does not delete downloaded CSV files.', 'Analiz çevrimdışı çalışır. Bir arama açtığında sorgu YouTube Music’e gider. Hesabında otomatik işlem yapılmaz. Sayfayı temizlemek indirdiğin CSV dosyalarını silmez.'],
  loading:['Reading history…','Geçmiş okunuyor…'],
  missing:['No music history found. Select the ZIP with Streaming_History_Audio or StreamingHistory_music files.', 'Müzik geçmişi bulunamadı. Streaming_History_Audio veya StreamingHistory_music dosyalarını içeren ZIP’i seç.'],
  limit:['Select fewer files. Limits are 100 MB per JSON and 400 MB in total.', 'Daha az dosya seç. Sınır JSON başına 100 MB, toplam 400 MB.'],
  archive:['Unable to open the export. Extract the ZIP and select the history JSON files in a recent browser.', 'Arşiv açılamadı. ZIP’i çıkarıp geçmiş JSON dosyalarını güncel bir tarayıcıda seç.'],
  sample:['Demo · Fictional artists','Örnek · Kurgusal sanatçılar'],
  results:['Your listening profile','Dinleme profilin'],
  ext:['Extended history','Geniş kapsamlı geçmiş'], basic:['Standard history','Standart geçmiş'],
  empty:['No matches. Try another period or clear your filter.', 'Sonuç yok. Dönemi değiştir veya filtreyi temizle.'],
  days:['days','gün'], plays:['plays','dinleme'], songs:['songs','şarkı'], artists:['artists','sanatçı'],
  saved:['Saved','Kitaplıkta'], view:['View','Görünüm'], period:['Period','Dönem'],
  filter:['Filter results','Listede ara'], search:['Search YouTube Music','YouTube Music’te ara'],
  mixHint:['Up to 30 songs, at most two per artist.','En fazla 30 şarkı, sanatçı başına en çok iki parça.'],
  hint:['The bar compares each score with the top result.', 'Çubuklar puanları ilk sıradaki sonuçla karşılaştırır.']
};

const $ = id => document.getElementById(id);
let tr = navigator.language.toLowerCase().startsWith('tr');
const t = id => strings[id][Number(tr)];
const date = n => new Date(n).toLocaleDateString(tr ? 'tr-TR' : 'en-GB', {timeZone:'UTC'});
let library, result, matches, shown, demo, message;

function translate() {
  document.documentElement.lang = tr ? 'tr' : 'en';
  $('lang').textContent = tr ? 'English' : 'Türkçe';
  for (const el of document.querySelectorAll('[data-copy]')) el.textContent = t(el.dataset.copy);
  for (const [id, label] of [['type','view'],['period','period'],['q','filter']]) {
    $(id).setAttribute('aria-label',t(label));
  }
  $('q').placeholder = t('filter');
  $('msg').textContent = message ? t(message) : '';
  if (result) render();
}

function reset() {
  library = collection();
  result = null;
  matches = [];
  message = '';
  demo = false;
  $('files').value = $('q').value = $('msg').textContent = '';
  $('type').value = 'mix';
  $('period').value = '180';
  $('list').replaceChildren();
  $('meta').textContent = '';
  $('start').hidden = false;
  $('results').hidden = true;
}

async function load(files) {
  reset();
  $('choose').disabled = $('demo').disabled = true;
  message = 'loading';
  $('msg').textContent = t(message);
  try {
    await readExports(files, library.ingest);
    message = $('msg').textContent = '';
    update();
    if (!result.size) throw new Error('missing');
  } catch (error) {
    reset();
    message = ['missing','limit'].includes(error.message) ? error.message : 'archive';
    $('msg').textContent = t(message);
  } finally {
    $('choose').disabled = $('demo').disabled = false;
  }
}

function update() {
  result = library.rank(Number($('period').value), $('type').value);
  if (!result.size) return;
  $('start').hidden = true;
  $('results').hidden = false;
  render();
}

function render() {
  const r = result;
  $('heading').textContent = t(demo ? 'sample' : 'results');
  $('meta').textContent = [t(r.extended ? 'ext' : 'basic'), date(r.first)+' – '+date(r.last),
    r.count+' '+t('plays'),r.artists+' '+t('artists'),r.tracks+' '+t('songs')].join('  •  ');
  $('hint').textContent = t($('type').value === 'mix' ? 'mixHint' : 'hint');
  const lower = s => s.toLocaleLowerCase(tr ? 'tr' : 'en');
  const q = lower($('q').value.trim());
  matches = r.rows.filter(s => lower([s.name,s.artist,s.best].join(' ')).includes(q));
  $('save').disabled = !matches.length;
  $('list').replaceChildren();
  if (!matches.length) $('list').textContent = t('empty');
  shown = 0;
  appendRows();
}

function element(tag, value) {
  const el = document.createElement(tag);
  if (value != null) el.textContent = value;
  return el;
}

function appendRows() {
  const end = Math.min(matches.length, shown + 20);
  while (shown < end) {
    const s = matches[shown++];
    const item = element('div'), box = element('div'), bar = element('div');
    item.className = 'item';
    bar.className = 'bar';
    bar.style.width = Math.max(1, 100 * s.score / matches[0].score) + '%';
    const sub = s.artist ? [s.artist, s.days.size+' '+t('days')] : [s.distinct+' '+t('songs'),s.best];
    if (s.like) sub.push(t('saved'));
    sub.push(s.count+' '+t('plays'));
    box.append(element('b',s.name), element('small',sub.join(' · ')), bar);
    item.append(element('small',shown), box);
    if (!demo) {
      const link = element('a','YT Music ↗');
      link.href = searchURL(s);
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.setAttribute('aria-label',t('search')+' · '+s.name);
      item.append(link);
    }
    $('list').append(item);
  }
  $('more').hidden = shown >= matches.length;
}

$('demo').onclick = () => {
  reset();
  demo = true;
  const now = Date.UTC(2026,11,1);
  const artists = ['Kıyı Atlası','Mor Dönemeç','Gece Hattı','Gölge Orkestrası','Yaz Saati','Turna Yolu'];
  artists.forEach((artist,i) => {
    const title = ['Kumsal','Son Çıkış','Dönüş','Gün Işığı','Başka Bir Yer','Uzak'][i];
    library.ingest(Array.from({length:24-i*3}, (_,j) => ({
      master_metadata_track_name:title + (j%3 ? '' : ' (Live)'),
      master_metadata_album_artist_name:artist, ms_played:183000,
      reason_end:'trackdone', skipped:j%7===3, ts:new Date(now-(j*6+i*16)*86400000).toISOString()
    })));
  });
  update();
};
$('save').onclick = () => {
  const link = element('a');
  const url = URL.createObjectURL(new Blob([csv(matches)],{type:'text/csv;charset=utf-8'}));
  link.href = url;
  link.download = (demo ? 'demo-' : '') + 'TasteRelay-' + $('type').value + '.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
};
$('lang').onclick = () => { tr = !tr; translate(); };
$('type').onchange = $('period').onchange = update;
$('q').oninput = render;
$('more').onclick = appendRows;
$('choose').onclick = () => $('files').click();
$('files').onchange = e => {
  const files = Array.from(e.target.files);
  if (files.length) load(files);
};
$('clear').onclick = reset;
reset();
translate();
