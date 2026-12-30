// No browser state or network access. Keep only music fields from the export.
const day = 86400000;
const clean = x => typeof x === 'string' ? x.trim().normalize('NFC') : '';
const key = (artist, title) => JSON.stringify([artist, title]).toLowerCase();

export function collection() {
  const liked = new Set();
  let extended = false;
  const events = new Map();

  function ingest(data) {
    if (Array.isArray(data?.tracks)) {
      for (const r of data.tracks) {
        if (clean(r?.artist) && clean(r.track)) liked.add(key(clean(r.artist), clean(r.track)));
      }
    }
    if (!Array.isArray(data)) return;
    for (const r of data) {
      if (!r || r.incognito_mode || r.episode_name || r.audiobook_title) continue;
      const ext = r.ms_played != null;
      if (extended && !ext) continue;
      const title = clean(r.master_metadata_track_name ?? r.trackName);
      const artist = clean(r.master_metadata_album_artist_name ?? r.artistName);
      const ms = r.ms_played ?? r.msPlayed;
      const stamp = r.ts || (r.endTime && clean(r.endTime).replace(' ', 'T') + 'Z');
      const t = Date.parse(stamp);
      if (!artist || !title || !stamp || !Number.isFinite(t) ||
          !Number.isFinite(ms) || ms <= 0 || ms > day) continue;
      // Account exports overlap extended history and use less precise timestamps.
      if (ext && !extended) {
        events.clear();
        extended = true;
      }
      const skipped = r.skipped === true || ['fwdbtn', 'backbtn'].includes(r.reason_end);
      const done = !skipped && r.reason_end === 'trackdone';
      events.set(JSON.stringify([artist, title, t, ms]), {artist, title, t, ms, skipped, done});
    }
  }

  function rank(days = 180, mode = 'artist') {
    let last = 0;
    for (const e of events.values()) last = Math.max(last, e.t);
    const from = days ? (Math.floor(last / day) - days + 1) * day : -Infinity;
    const tracks = new Map(), artists = new Map();
    let first = last, count = 0;
    for (const e of events.values()) {
      if (e.t < from || e.skipped || (e.ms < 30000 && !e.done)) continue;
      const id = key(e.artist, e.title);
      const s = tracks.get(id) || {
        name: e.title, artist: e.artist, score: 0, count: 0, days: new Set(), like: liked.has(id)
      };
      s.days.add(Math.floor(e.t / day));
      s.count++;
      count++;
      first = Math.min(first, e.t);
      s.score += Math.min(4, e.ms / 60000) * (e.done ? 1.25 : 1);
      tracks.set(id, s);
    }
    for (const s of tracks.values()) {
      s.score = (s.score + 2 * s.days.size) * (s.like ? 1.15 : 1);
      const id = s.artist.toLowerCase();
      const a = artists.get(id) || {name:s.artist, count:0, score:0, distinct:0, top:0};
      a.count += s.count;
      a.score += s.score;
      a.distinct++;
      if (s.score > a.top) {
        a.top = s.score;
        a.best = s.name;
      }
      artists.set(id, a);
    }
    let rows = Array.from((mode === 'artist' ? artists : tracks).values());
    rows.sort((a,b) => b.score - a.score || b.count - a.count || a.name.localeCompare(b.name));
    if (mode === 'mix') {
      // Include quieter corners of the library even when one artist dominates.
      const counts = new Map();
      rows = rows.filter(s => {
        const id = s.artist.toLowerCase();
        counts.set(id, (counts.get(id) || 0) + 1);
        return counts.get(id) <= 2;
      }).slice(0, 30);
    }
    return {rows, count, extended, first, last, artists:artists.size, tracks:tracks.size, size:events.size};
  }
  return {ingest, rank};
}

export function searchURL(row) {
  const query = [row.artist, row.name].filter(Boolean).join(' ');
  return 'https://music.youtube.com/search?q=' + encodeURIComponent(query.toWellFormed());
}

export function csv(rows) {
  function quote(value) {
    let text = String(value).replace(/[\x00-\x1F]/g, ' ');
    if (/^[\s\u200b]*[=+@\-＝＋＠－]/u.test(text)) text = "'" + text;
    return '"' + text.replaceAll('"','""') + '"';
  }
  const data = rows.map((r,i) => [i + 1, r.artist || r.name, r.artist ? r.name : r.best, r.count]);
  return '\uFEFF' + [['Rank','Artist','Track','Plays'], ...data]
    .map(row => row.map(quote).join(',')).join('\r\n');
}
