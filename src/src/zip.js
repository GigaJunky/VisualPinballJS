// ---------------------------------------------------------------- table packs (.pinball.zip, made by Pinball-Tool.html from your own .vpx tables)
// Zip files: a writer that streams entries out one by one (stored, or deflated with the browser's CompressionStream),
// and a reader that lists a zip's entries and hands back each one as a slice of the original Blob (nothing is held in memory).
(() => {
  const CRC = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CRC[n] = c >>> 0; }
  const crc32 = (b, c = 0) => { c = ~c >>> 0; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8); return ~c >>> 0; };
  const enc = new TextEncoder();
  const DOSDATE = ((2026 - 1980) << 9) | (1 << 5) | 1;
  async function deflate(b) {
    if (typeof CompressionStream === 'undefined') return null;
    const cs = new CompressionStream('deflate-raw'), w = cs.writable.getWriter(); w.write(b); w.close();
    return new Uint8Array(await new Response(cs.readable).arrayBuffer());
  }
  class Writer {
    // sink(Uint8Array) writes bytes out in order (a file stream, or collecting Blob parts)
    constructor(sink) { this.sink = sink; this.pos = 0; this.dir = []; }
    async write(b) { await this.sink(b); this.pos += b.length; }
    // add a file; compress: try deflate and keep it if it saves space
    async add(name, data, compress = false) {
      if (!(data instanceof Uint8Array)) data = new Uint8Array(data);
      const crc = crc32(data); let method = 0, body = data;
      if (compress && data.length > 64) { const d = await deflate(data); if (d && d.length < data.length * 0.95) { method = 8; body = d; } }
      const nm = enc.encode(name.replace(/\\/g, '/')), h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, method, true);
      h.setUint32(14, crc, true); h.setUint32(18, body.length, true); h.setUint32(22, data.length, true); h.setUint16(12, DOSDATE, true); h.setUint16(26, nm.length, true);
      const offset = this.pos;
      await this.write(new Uint8Array(h.buffer)); await this.write(nm); await this.write(body);
      this.dir.push({ nm, crc, csize: body.length, size: data.length, method, offset });
    }
    // a big file already on disk (a Blob): stored as it is, copied through in pieces
    async addBlob(name, blob, onProgress) {
      const CH = 8 << 20; let crc = 0;
      for (let p = 0; p < blob.size; p += CH) crc = crc32(new Uint8Array(await blob.slice(p, p + CH).arrayBuffer()), crc);
      const nm = enc.encode(name.replace(/\\/g, '/')), h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true);
      h.setUint32(14, crc, true); h.setUint32(18, blob.size, true); h.setUint32(22, blob.size, true); h.setUint16(12, DOSDATE, true); h.setUint16(26, nm.length, true);
      const offset = this.pos; await this.write(new Uint8Array(h.buffer)); await this.write(nm);
      for (let p = 0; p < blob.size; p += CH) { await this.write(new Uint8Array(await blob.slice(p, p + CH).arrayBuffer())); if (onProgress) onProgress(p / blob.size); }
      this.dir.push({ nm, crc, csize: blob.size, size: blob.size, method: 0, offset });
    }
    async finish() {
      const start = this.pos;
      for (const e of this.dir) {
        const h = new DataView(new ArrayBuffer(46)); h.setUint32(0, 0x02014b50, true); h.setUint16(4, 20, true); h.setUint16(6, 20, true); h.setUint16(8, 0x0800, true); h.setUint16(10, e.method, true); h.setUint16(14, DOSDATE, true);
        h.setUint32(16, e.crc, true); h.setUint32(20, e.csize, true); h.setUint32(24, e.size, true); h.setUint16(28, e.nm.length, true); h.setUint32(42, e.offset, true);
        await this.write(new Uint8Array(h.buffer)); await this.write(e.nm);
      }
      const end = new DataView(new ArrayBuffer(22)); end.setUint32(0, 0x06054b50, true); end.setUint16(8, this.dir.length, true); end.setUint16(10, this.dir.length, true);
      end.setUint32(12, this.pos - start, true); end.setUint32(16, start, true); await this.write(new Uint8Array(end.buffer));
    }
  }
  // reading: the central directory, then each entry on demand
  async function open(blob) {
    const tail = Math.min(blob.size, 65536 + 22), t = new Uint8Array(await blob.slice(blob.size - tail).arrayBuffer()), dv = new DataView(t.buffer);
    let e = -1; for (let i = t.length - 22; i >= 0; i--) if (dv.getUint32(i, true) === 0x06054b50) { e = i; break; }
    if (e < 0) throw new Error('not a zip file');
    const n = dv.getUint16(e + 10, true), dsize = dv.getUint32(e + 12, true), dpos = dv.getUint32(e + 16, true);
    const d = new Uint8Array(await blob.slice(dpos, dpos + dsize).arrayBuffer()), dd = new DataView(d.buffer), dec = new TextDecoder();
    const entries = new Map(); let o = 0;
    for (let i = 0; i < n; i++) {
      const method = dd.getUint16(o + 10, true), csize = dd.getUint32(o + 20, true), size = dd.getUint32(o + 24, true), nl = dd.getUint16(o + 28, true), xl = dd.getUint16(o + 30, true), cl = dd.getUint16(o + 32, true), off = dd.getUint32(o + 42, true);
      const name = dec.decode(d.subarray(o + 46, o + 46 + nl)); const dt = dd.getUint16(o + 14, true), date = dt >> 9 && (dt >> 5 & 15) && (dt & 31) ? 1980 + (dt >> 9) + '-' + String(dt >> 5 & 15).padStart(2, '0') + '-' + String(dt & 31).padStart(2, '0') : ''; entries.set(name.toLowerCase(), { name, method, csize, size, off, date }); o += 46 + nl + xl + cl;
    }
    const dataStart = async ent => { const h = new DataView(await blob.slice(ent.off, ent.off + 30).arrayBuffer()); return ent.off + 30 + h.getUint16(26, true) + h.getUint16(28, true); };
    // a very large file: handed over to the browser in pieces of 16 MB, so it is never in the page's own memory as a whole (a headset or phone has little)
    const unpackBlob = async (ent, s, type) => {
      const ds = new DecompressionStream('deflate-raw'), w = ds.writable.getWriter(), rd = ds.readable.getReader(), C = 16777216, parts = []; let buf = new Uint8Array(C), n = 0;
      const feed = (async () => { for (let i = s, e = s + ent.csize; i < e; i += 8388608) { const u = new Uint8Array(await blob.slice(i, Math.min(e, i + 8388608)).arrayBuffer()); for (let k = 0; k < u.length; k += 1048576) await w.write(u.subarray(k, k + 1048576)); } await w.close(); })(); feed.catch(() => {});
      for (;;) { const { done, value } = await rd.read(); if (done) break; let o = 0; while (o < value.length) { const k = Math.min(C - n, value.length - o); buf.set(value.subarray(o, o + k), n); n += k; o += k; if (n === C) { parts.push(new Blob([buf])); n = 0; } } }
      await feed; if (n) parts.push(new Blob([buf.subarray(0, n)])); return new Blob(parts, { type });
    };
    // straight into memory of the right size, fed in large pieces: four times faster than through a Response
    const unpack = async (ent, s) => {
      const ds = new DecompressionStream('deflate-raw'), w = ds.writable.getWriter(), rd = ds.readable.getReader(); let out = new Uint8Array(ent.size), n = 0;
      const feed = (async () => { for (let i = s, e = s + ent.csize; i < e; i += 8388608) { const u = new Uint8Array(await blob.slice(i, Math.min(e, i + 8388608)).arrayBuffer()); for (let k = 0; k < u.length; k += 1048576) await w.write(u.subarray(k, k + 1048576)); } await w.close(); })(); feed.catch(() => {});
      for (;;) { const { done, value } = await rd.read(); if (done) break; if (n + value.length > out.length) { const q = new Uint8Array(Math.max(out.length * 2, n + value.length)); q.set(out.subarray(0, n)); out = q; } out.set(value, n); n += value.length; }
      await feed; return n === out.length ? out : out.slice(0, n);
    };
    return {
      blob, entries, names: () => [...entries.values()].map(x => x.name),
      has: name => entries.has(name.toLowerCase()),
      // a stored entry as a Blob slice (no copying); a deflated one is inflated
      async blobOf(name, type = '') {
        const ent = entries.get(name.toLowerCase()); if (!ent) return null; const s = await dataStart(ent);
        if (ent.method === 0) return blob.slice(s, s + ent.csize, type);
        return ent.size > 6e7 ? unpackBlob(ent, s, type) : new Blob([await unpack(ent, s)], { type });
      },
      async bytes(name) { const ent = entries.get(name.toLowerCase()); if (!ent) return null; const s = await dataStart(ent); return ent.method === 0 ? new Uint8Array(await blob.slice(s, s + ent.csize).arrayBuffer()) : unpack(ent, s); },
    };
  }
  const api = { Writer, open, crc32 };
  if (typeof module !== 'undefined') module.exports = api; else window.ZIP = api;
})();
