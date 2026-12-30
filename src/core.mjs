// The worker retains only the music fields needed for local aggregation.
const day = 86_400_000;
const clean = value => typeof value === 'string' ? value.trim().normalize('NFC') : '';
const key = (artist, title) => JSON.stringify([artist, title]).toLowerCase();
const monthKey = t => new Date(t).toISOString().slice(0,7);
const acceptedPlay = e => !e.skipped && (e.done || e.ms >= 30_000);
const byScore = (a,b) => b.score - a.score || b.count - a.count ||
  a.name.localeCompare(b.name,'en') || (a.artist || '').localeCompare(b.artist || '','en');

function timestamp(r) {
  const s = clean(r.ts) || clean(r.endTime);
  const match = /^(\d{4}-\d\d-\d\d)[T ]\d\d:\d\d(?::\d\d(?:\.\d+)?)?(Z|[+-]\d\d:\d\d)?$/.exec(s);
  if (!match || s < '1970' || s >= '9999') return NaN;
  const midnight = Date.parse(match[1] + 'T00:00Z');
  if (!Number.isFinite(midnight) || new Date(midnight).toISOString().slice(0,10) !== match[1]) return NaN;
  return Date.parse(s.replace(' ','T') + (match[2] ? '' : 'Z'));
}

export function collection() {
  const liked = new Set(), events = new Map();
  let extended = false, hasLibrary = false, duplicates = 0, last = 0, first = Infinity;
  let timeline = null;

  function ingest(data) {
    if (Array.isArray(data?.tracks)) {
      hasLibrary = true;
      for (const r of data.tracks) {
        if (clean(r?.artist) && clean(r.track)) liked.add(key(clean(r.artist),clean(r.track)));
      }
    }
    if (!Array.isArray(data)) return;
    timeline = null;
    for (const r of data) {
      if (!r || r.episode_name || r.audiobook_title || r.spotify_episode_uri ||
          r.audiobook_chapter_uri || r.episodeName || r.podcastName) continue;
      const ext = r.ms_played != null;
      if (extended && !ext) continue;
      const name = clean(r.master_metadata_track_name ?? r.trackName);
      const artist = clean(r.master_metadata_album_artist_name ?? r.artistName);
      const ms = r.ms_played ?? r.msPlayed;
      const t = timestamp(r);
      if (!artist || !name || !Number.isFinite(t) || !Number.isFinite(ms) || ms <= 0 || ms > day) continue;
      // A standard export has no private-session flag. Never let it reintroduce
      // private or skipped plays from an overlapping extended archive.
      if (ext && !extended) {
        events.clear();
        first = Infinity;
        last = duplicates = 0;
        extended = true;
      }
      if (r.incognito_mode || r.incognitoMode) continue;
      const skipped = r.skipped === true || ['fwdbtn','backbtn'].includes(r.reason_end);
      const done = !skipped && r.reason_end === 'trackdone';
      const index = JSON.stringify([artist,name,t,ms]);
      if (events.has(index)) {
        duplicates++;
        if (skipped) events.get(index).skipped = true;
        continue;
      }
      const album = clean(r.master_metadata_album_album_name ?? r.albumName);
      events.set(index,{artist,name,album,t,ms,skipped,done});
      last = Math.max(last,t);
      first = Math.min(first,t);
    }
  }

  function months() {
    if (timeline) return timeline;
    const all = new Map();
    for (const e of events.values()) {
      if (!acceptedPlay(e)) continue;
      const date = monthKey(e.t);
      all.set(date,(all.get(date) || 0) + 1);
    }
    timeline = [...all].sort(([a],[b]) => a.localeCompare(b));
    return timeline;
  }

  function profile(days=90, month='') {
    const end = new Date(last);
    let until = (Math.floor(last / day) + 1) * day;
    let from = days ? until - days * day : Math.floor(first / day) * day;
    if (month) {
      const d = new Date(month+'-01T00:00:00Z');
      from = d.getTime();
      until = Math.min(until,d.setUTCMonth(d.getUTCMonth()+1));
    }
    const previousFrom = from - (until - from);
    const tracks = new Map(), artists = new Map(), previous = new Map(), previousArtists = new Map();
    let count = 0, ms = 0, excluded = 0, priorPlays = 0;
    const active = new Set();
    for (const e of events.values()) {
      if (e.t >= until || e.t < previousFrom) continue;
      if (!acceptedPlay(e)) {
        if (e.t >= from) excluded++;
        continue;
      }
      const id = key(e.artist,e.name);
      if (e.t < from) {
        const who = e.artist.toLowerCase();
        previous.set(id,(previous.get(id) || 0) + 1);
        previousArtists.set(who,(previousArtists.get(who) || 0) + 1);
        priorPlays++;
        continue;
      }
      const s = tracks.get(id) || {
        artist:e.artist, name:e.name, album:e.album, score:0, count:0, completed:0,
        days:new Set(), like:liked.has(id), last:0, recent:0
      };
      if (e.t >= s.last && e.album) s.album = e.album;
      s.last = Math.max(s.last,e.t);
      const bucket = Math.floor(e.t/day);
      s.days.add(bucket);
      active.add(bucket);
      s.count++;
      if (e.done) s.completed++;
      if (e.t >= until - 30*day) s.recent++;
      s.score += Math.min(4,e.ms/60_000) * (e.done ? 1.25 : 1);
      count++;
      ms += e.ms;
      tracks.set(id,s);
    }
    for (const [id,s] of tracks) {
      s.days = s.days.size;
      s.score = (s.score + 2 * s.days) * (s.like ? 1.15 : 1);
      s.before = previous.get(id) || 0;
      const who = s.artist.toLowerCase();
      const a = artists.get(who) || {
        name:s.artist, count:0, score:0, distinct:0, top:0, before:previousArtists.get(who) || 0
      };
      a.count += s.count;
      a.score += s.score;
      a.distinct++;
      if (s.score > a.top || (s.score === a.top && s.name < a.best)) {
        a.top = s.score;
        a.best = s.name;
      }
      artists.set(who,a);
    }
    return {
      songs:[...tracks.values()].sort(byScore), people:[...artists.values()].sort(byScore),
      count, ms, excluded, duplicates, active:active.size, hasLibrary, extended,
      priorPlays, comparable:!!priorPlays && first < from && Math.floor(first/day)*day <= previousFrom,
      first:events.size ? Math.max(from,Math.floor(first/day)*day) : 0,
      last:Math.min(end.getTime(),until-1), size:events.size, months:months()
    };
  }

  // Preserve the small v0.1 API for callers that only need a ranking.
  function rank(days=180,mode='artist') {
    const {songs,people,...rest} = profile(days);
    const rows = mode === 'artist' ? people : mode === 'mix' ? curate(songs) : songs;
    return {...rest, rows, artists:people.length, tracks:songs.length};
  }
  return {ingest, rank, profile};
}

export function curate(songs, {focus='balance',cap=2,limit=30}={}) {
  let candidates = songs;
  if (focus === 'now') {
    candidates = songs.filter(s=>s.recent).sort((a,b)=>b.recent-a.recent || byScore(a,b));
  } else if (focus === 'gems') {
    candidates = songs.filter(s=>!s.like && s.days >= 2);
  } else if (focus === 'rising') {
    candidates = songs.filter(s=>s.count > s.before && s.days >= 2)
      .sort((a,b)=>(b.count-b.before)-(a.count-a.before) || byScore(a,b));
  }
  const counts = new Map(), rows = [];
  for (const s of candidates) {
    const id = s.artist.toLowerCase(), n = counts.get(id) || 0;
    if (n >= cap) continue;
    counts.set(id,n+1);
    rows.push(s);
    if (rows.length === limit) break;
  }
  return rows;
}

export function searchURL(row) {
  const query = [row.artist,row.name].filter(Boolean).join(' ');
  return 'https://music.youtube.com/search?q=' + encodeURIComponent(query.toWellFormed());
}

function encodeCSV(table) {
  function quote(value) {
    let text = String(value).replace(/[\x00-\x1F\x7F]/g,' ');
    if (/^[\s\p{Cf}]*[=+@\-＝＋＠－]/u.test(text)) text = "'" + text;
    return '"' + text.replaceAll('"','""') + '"';
  }
  return '\uFEFF' + table.map(row=>row.map(quote).join(',')).join('\r\n');
}

export function csv(rows) {
  return encodeCSV([['Rank','Artist','Track','Plays'],
    ...rows.map((r,i)=>[i+1,r.artist || r.name,r.artist ? r.name : r.best,r.count])]);
}

export function playlist(rows, format='csv') {
  if (format === 'artists') {
    const artists = new Map(rows.map(s=>[s.artist.toLowerCase(),s.artist]));
    return encodeCSV([['name'],...[...artists.values()].map(name=>[name])]);
  }
  if (format === 'txt') {
    return rows.map(s=>(s.artist+' - '+s.name).replace(/[\x00-\x1F\u2028\u2029]/g,' ')).join('\r\n');
  }
  return encodeCSV([['title','artist','album'],...rows.map(s=>[s.name,s.artist,s.album || ''])]);
}
