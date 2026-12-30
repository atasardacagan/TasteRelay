// No remote lookups. Compare user-supplied destination lists by track AND artist.
const normalized = value => value.normalize('NFKC').toLowerCase()
  .replace(/i\u0307/g,'i').replace(/[\u2018\u2019]/g,"'").replace(/\s+/g,' ').trim();

export function songId(song) {
  return JSON.stringify([song.artist,song.name]).toLowerCase();
}

// The queue may include picks from other periods. Only the current window's
// counts belong in either side of this fraction.
export function coverage(songs,queue) {
  const selected = new Set(queue.map(songId));
  let total = 0, included = 0;
  for (const s of songs) {
    total += s.count;
    if (selected.has(songId(s))) included += s.count;
  }
  return total ? included/total : 0;
}

export function planFile(queue, demo=false, edition=0, title='') {
  const songs = queue.map(({artist,name,album,done}) => ({artist,name,album:album || '',done:!!done}));
  return JSON.stringify({format:'TasteRelay/1',demo,edition,title,songs}, null, 2);
}

export function readPlan(text) {
  const data = JSON.parse(text.replace(/^\uFEFF/,''));
  const fail = () => { throw new Error('planError'); };
  if (data?.format !== 'TasteRelay/1' || !Array.isArray(data.songs) ||
      !data.songs.length || data.songs.length > 500 || typeof data.demo !== 'boolean') fail();
  function field(s,max=1000) {
    if (typeof s !== 'string' || s.length > max) fail();
    return s.trim().normalize('NFC');
  }
  const seen = new Set(), songs = [];
  for (const row of data.songs) {
    const artist = field(row?.artist), name = field(row.name), album = field(row.album);
    const id = songId({artist,name});
    if (!artist || !name || seen.has(id) || typeof row.done !== 'boolean') fail();
    seen.add(id);
    songs.push({artist,name,album,done:row.done});
  }
  return {songs, demo:data.demo, title:field(data.title,60),
    edition:[0,1,2,3].includes(data.edition) ? data.edition : 0};
}

function parseTable(text) {
  const error = () => { throw new Error('tableError'); };
  if (text.length > 2_000_000 || text.includes('\0')) error();
  text = text.replace(/^\uFEFF/,'').trim();
  const delimiter = text.split(/[\r\n]/,1)[0].match(/[,;\t|]/)?.[0];
  if (!delimiter) error();
  const table = [];
  let row = [], value = '', quoted = false, closed = false;
  for (let i=0;i<=text.length;i++) {
    const c = text[i] ?? '\n';
    if (quoted) {
      if (c !== '"') value += c;
      else if (text[i+1] === '"') { value += '"'; i++; }
      else { quoted = false; closed = true; }
    } else if (c === delimiter || c === '\r' || c === '\n') {
      row.push(value.trim());
      if (row.length > 256) error();
      value = '';
      closed = false;
      if (c !== delimiter) {
        if (row.some(Boolean)) table.push(row);
        row = [];
        if (c === '\r' && text[i+1] === '\n') i++;
      }
    } else if (c === '"') {
      if (closed || value.trim()) error();
      quoted = true;
    } else {
      if (closed && !/\s/.test(c)) error();
      value += c;
    }
  }
  if (quoted || table.length < 2) error();
  return table;
}

export function compareList(queue,text) {
  const [head,...rows] = parseTable(text);
  const header = head.map(h=>normalized(h).replace(/[_-]/g,' '));
  const field = (...aliases) => header.findIndex(h=>aliases.includes(h));
  const a = field('artist','artist name','artists','artist(s)','sanatçı');
  const n = field('title','track','track name','song','track title','name','şarkı','parça');
  const b = field('album','album name','albüm');
  if (a < 0 || n < 0) throw new Error('tableError');
  const index = new Map();
  const lookup = (artist,title) => JSON.stringify([normalized(artist),normalized(title)]);
  for (const row of rows) {
    if (!row[a] || !row[n]) continue;
    const id = lookup(row[a],row[n]);
    if (!index.has(id)) index.set(id,new Set());
    index.get(id).add(normalized(row[b] || ''));
  }
  if (!index.size) throw new Error('tableError');
  const matches = [], conflicts = [], missing = [];
  for (const s of queue) {
    if (s.done) continue;
    const albums = index.get(lookup(s.artist,s.name));
    if (!albums) missing.push(s);
    else if (s.album && !albums.has('') && !albums.has(normalized(s.album))) conflicts.push(s);
    else matches.push(s);
  }
  return {matches,conflicts,missing};
}
