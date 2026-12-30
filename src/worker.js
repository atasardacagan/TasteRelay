// Built into the same file as the UI. No network or storage.
let source;
self.onmessage = async ({data}) => {
  const send = payload => self.postMessage({...payload,ticket:data.ticket});
  try {
    if (data.files || data.demo) {
      source = collection();
      if (data.demo) generateExample(source.ingest);
      else await readExports(data.files,source.ingest,n=>send({progress:n}));
    }
    const result = source.profile(data.days,data.month);
    if (!result.size) throw new Error('missing');
    send({result});
  } catch (error) {
    const message = ['missing','limit'].includes(error.message) ? error.message : 'archive';
    send({error:message});
  }
};

// A deterministic, fictional history with changing habits and gaps.
function generateExample(ingest) {
  const artists = ['Kıyı Atlası','Mor Dönemeç','Gece Hattı','Gölge Orkestrası','Yaz Saati','Turna Yolu',
    'Nehir & Ada','Kadife Bant','İki Uydu','Pera Postası','Vega Koyu','Piksel Bahçe','Luna 42',
    'Kayıp Frekans','Minör Martı','Orman Radyosu','Kum Saati','Akşam Ekspresi','Uyku İstasyonu','Fener 35'];
  const tracks = ['Kumsal','Son Çıkış','Dönüş','Gün Işığı','Başka Bir Yer','Uzak','Eylül Yağmuru',
    'Pencere','Yörünge','Gece Vapuru','İz','Papatya','Dünden Sonra','Plakçı','Ege','Islak Asfalt',
    'Aynı Masada','Mimoza','Kuzey','Yol Boyunca'];
  let seed = 73;
  const rnd = ()=>(seed = seed*16807 % 2147483647)/2147483647;
  const songs = artists.flatMap((artist,i)=>['',' II',' (Live)'].map(suffix=>({
    artist,track:tracks[i]+suffix
  })));
  ingest({tracks:songs.filter((_,i)=>i%5===0 || i%7===3)});
  const plays = [];
  for (let d=0;d<760;d++) {
    const n = Math.floor((0.8+Math.cos(d/16)*0.34)*rnd()*23);
    for (let j=0;j<n;j++) {
      const a = (Math.floor(rnd()**2 * artists.length)+Math.floor(d/64)*4)%artists.length;
      const {artist,track} = songs[a*3+Math.floor(rnd()**2*3)];
      const skip = rnd()<0.12;
      plays.push({
        master_metadata_track_name:track, master_metadata_album_artist_name:artist,
        master_metadata_album_album_name:tracks[a]+' EP',
        ts:new Date(Date.UTC(2026,11,30,13,j*6)-d*day).toISOString(),
        ms_played:skip?9000:150_000+a*5300, skipped:skip, reason_end:skip?'fwdbtn':'trackdone'
      });
    }
  }
  ingest(plays);
}
