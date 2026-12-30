// Only read allowlisted JSON entries into memory. No paths are written to disk.
const accepted = path => /^(Streaming[_ ]?History(?!.*(?:podcast|video)).*|endsong.*|Your_?Library)\.json$/i
  .test(path.split(/[\\/]/).pop());
const maxFile = 100_000_000;
const invalid = () => { throw new Error('archive'); };

async function* entries(file, budget) {
  function reserve(bytes) {
    budget.remaining -= bytes;
    if (bytes > maxFile || budget.remaining < 0) throw new Error('limit');
  }
  if (!/\.zip$/i.test(file.name)) {
    if (accepted(file.name)) {
      reserve(file.size);
      yield file;
    }
    return;
  }
  // The end of central directory record can be followed by up to 65535 comment bytes.
  const tail = new DataView(await file.slice(Math.max(0, file.size - 65557)).arrayBuffer());
  let k = tail.byteLength - 22;
  while (k >= 0 && tail.getUint32(k,true) !== 0x06054b50) k--;
  if (k < 0) invalid();
  const pos = tail.getUint32(k+16,true), count = tail.getUint16(k+10,true);
  const size = tail.getUint32(k+12,true);
  if (count > 5000 || size > 8e6 || pos + size > file.size) invalid();
  const cd = new DataView(await file.slice(pos,pos+size).arrayBuffer());
  const u16 = i => cd.getUint16(i,true), u32 = i => cd.getUint32(i,true);
  let p = 0;
  for (let i = 0; i < count; i++) {
    if (u32(p) !== 0x02014b50) invalid();
    const len = u16(p+28), name = new TextDecoder().decode(new Uint8Array(cd.buffer,p+46,len));
    const method = u16(p+10), start = u32(p+42), packed = u32(p+20);
    const raw = u32(p+24), flags = u16(p+8);
    p += 46 + len + u16(p+30) + u16(p+32);
    if (!accepted(name) || name.startsWith('__MACOSX/')) continue;
    reserve(raw);
    if ((flags & 1) || ![0,8].includes(method) || packed > maxFile + 1000000) invalid();
    const local = new DataView(await file.slice(start,start+30).arrayBuffer());
    if (local.getUint32(0,true) !== 0x04034b50) invalid();
    const offset = start + 30 + local.getUint16(26,true) + local.getUint16(28,true);
    if (offset + packed > pos) invalid();
    let blob = file.slice(offset, offset+packed);
    if (method === 8) {
      const reader = blob.stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
      const parts = [];
      let total = 0;
      while (true) {
        const {done,value} = await reader.read();
        if (done) break;
        total += value.length;
        if (total > raw) { await reader.cancel(); invalid(); }
        parts.push(value);
      }
      blob = new Blob(parts);
    }
    if (blob.size !== raw) invalid();
    yield blob;
  }
}

export async function readExports(files, ingest) {
  const budget = {remaining: 400_000_000};
  for (const file of files) {
    for await (const part of entries(file,budget)) {
      ingest(JSON.parse(await part.text()));
      await new Promise(resolve => setTimeout(resolve,0));
    }
  }
}
