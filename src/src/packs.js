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


// glTF binary (.glb) -> interleaved vertices in the table frame (glTF y up -> table z up)
// a see-through part keeps its triangles (positions only) and its box, to find out if it stands between the eye and a ball
function seeTris(d,v,ix){const n=v.length/14,p=new Float32Array(n*3),bb=[1e9,1e9,1e9,-1e9,-1e9,-1e9];
  for(let i=0;i<n;i++)for(let k=0;k<3;k++){const x=v[i*14+k];p[i*3+k]=x;if(x<bb[k])bb[k]=x;if(x>bb[k+3])bb[k+3]=x}d.tp=p;d.ti=ix;d.bb=bb}
function segBox(o,e,bb){let t0=0,t1=1;for(let k=0;k<3;k++){const dd=e[k]-o[k];if(Math.abs(dd)<1e-9){if(o[k]<bb[k]||o[k]>bb[k+3])return false;continue}
  let a=(bb[k]-o[k])/dd,b=(bb[k+3]-o[k])/dd;if(a>b)[a,b]=[b,a];t0=Math.max(t0,a);t1=Math.min(t1,b);if(t0>t1)return false}return true}
function segHits(d,o,e){const p=d.tp,ix=d.ti,dx=e[0]-o[0],dy=e[1]-o[1],dz=e[2]-o[2];
  for(let i=0;i<ix.length;i+=3){const a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3;
    const e1x=p[b]-p[a],e1y=p[b+1]-p[a+1],e1z=p[b+2]-p[a+2],e2x=p[c]-p[a],e2y=p[c+1]-p[a+1],e2z=p[c+2]-p[a+2];
    const hx=dy*e2z-dz*e2y,hy=dz*e2x-dx*e2z,hz=dx*e2y-dy*e2x,det=e1x*hx+e1y*hy+e1z*hz;if(Math.abs(det)<1e-12)continue;
    const f=1/det,sx=o[0]-p[a],sy=o[1]-p[a+1],sz=o[2]-p[a+2],u=f*(sx*hx+sy*hy+sz*hz);if(u<0||u>1)continue;
    const qx=sy*e1z-sz*e1y,qy=sz*e1x-sx*e1z,qz=sx*e1y-sy*e1x,w=f*(dx*qx+dy*qy+dz*qz);if(w<0||u+w>1)continue;
    const t=f*(e2x*qx+e2y*qy+e2z*qz);if(t>0.001&&t<1)return true}return false}
// Ramps: auto: only the see-through parts that stand between the eye and a ball are cleared (faded in and out)
let seeLast=0;function seeUpdate(eye,bz){const now=performance.now(),dt=Math.min(0.1,(now-(seeLast||now))/1000);seeLast=now;
  const bl=balls.filter(b=>b.live&&!b.cap);
  for(const d of TABLE.draws){if(!d.see)continue;let hit=false;
    if(OPT.clear==='auto')for(const b of bl){const z=bz(b)+R;
      // the middle of the ball and a point a little above it (a ball half hidden under an edge counts too)
      for(const c of [[b.x,b.y,z],[b.x,b.y,z+R*0.7]]){const e=[eye[0]+(c[0]-eye[0])*0.985,eye[1]+(c[1]-eye[1])*0.985,eye[2]+(c[2]-eye[2])*0.985];if(segBox(eye,e,d.bb)&&segHits(d,eye,e)){hit=true;break}}if(hit)break}
    d.seeK=hit?Math.min(1,d.seeK+dt*5):Math.max(0,d.seeK-dt*2)}}
// Art panels along the sides that are the same height from front to back (made for a cabinet of that height) stuck out above our cabinet's sides, which slope with the glass (The Walking Dead): what is above the glass is cut off
const sideCut={l:[],add(d,a){const v=a.v;let x0=9,x1=-9,y0=9,y1=-9,z1=-9;for(let i=0;i<v.length;i+=14){x0=Math.min(x0,v[i]);x1=Math.max(x1,v[i]);y0=Math.min(y0,v[i+1]);y1=Math.max(y1,v[i+1]);z1=Math.max(z1,v[i+2])}
    if(x1-x0<0.012&&(x1<0.012||x0>W-0.012)&&y1-y0>L*0.5&&z1>0.1)sideCut.l.push([d,a])},
  done(own,gLb){let n=0;const lim=y=>0.096+(TABLE.glassB-0.098)*Math.max(0,y+0.11)/(gLb+0.13);for(const [d,a] of sideCut.l){const V=[],X=[],over=o=>a.v[o+2]-lim(a.v[o+1]);let cut=false;
      for(let i=0;i<a.ix.length;i+=3){const T=[0,1,2].map(k=>{const o=a.ix[i+k]*14;return {v:a.v.subarray(o,o+14),h:over(o)}}),P=[];
        for(let k=0;k<3;k++){const p=T[k],q=T[(k+1)%3];if(p.h<=0)P.push(p.v);else cut=true;if((p.h<=0)!==(q.h<=0)){const t=p.h/(p.h-q.h);P.push(p.v.map((c,j)=>c+(q.v[j]-c)*t))}}
        const b=V.length/14;for(const p of P)V.push(...p);for(let k=2;k<P.length;k++)X.push(b,b+k-1,b+k)}
      if(!cut||!X.length)continue;n++;const m=uploadArrays(new Float32Array(V),new Uint32Array(X)),k=own.indexOf(d.mesh);if(k>=0)own[k]=m;else own.push(m);gpuFree(d.mesh);d.mesh=m;if(d.$j)d.$j={v:new Float32Array(V),ix:new Uint32Array(X)}}
    sideCut.l=[];return n}};
// Many small parts that have no name (so no script can touch them) and never move are drawn as one, up to 60 together (The Beatles has 1500 of them, and a headset or phone pays for each one it is told to draw).
// While one of them is being cleared to show a ball, its group is drawn part by part again (renderView).
function joinParts(own){const G=new Map();let n=0,k=0;for(const d of TABLE.draws){const a=d.$j;if(!a)continue;if(d.lay){d.$j=null;continue}let M=G.get(d.tex);if(!M)G.set(d.tex,M=new Map());const q=(d.dl||0)+(d.see?'s':'');let l=M.get(q);if(!l)M.set(q,l=[]);l.push(d)}
  for(const M of G.values())for(const l of M.values())for(let i=0;i<l.length;i+=60){const s=l.slice(i,i+60);if(s.length<3)continue;let nv=0,ni=0;for(const d of s){nv+=d.$j.v.length;ni+=d.$j.ix.length}
    const v=new Float32Array(nv),ix=new Uint32Array(ni);let o=0,p=0;for(const d of s){const a=d.$j,b=o/14;v.set(a.v,o);for(let j=0;j<a.ix.length;j++)ix[p+j]=a.ix[j]+b;o+=a.v.length;p+=a.ix.length}
    const g={mesh:uploadArrays(v,ix),all:s,see:s[0].see,on:false};own.push(g.mesh);for(const d of s)d.grp=g;n+=s.length;k++}
  for(const d of TABLE.draws)d.$j=null;return n?[n,k]:null}
function readGLB(u8){
  const dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength);if(dv.getUint32(0,true)!==0x46546C67)throw new Error('not a .glb file');
  const jl=dv.getUint32(12,true),J=JSON.parse(new TextDecoder().decode(u8.subarray(20,20+jl))),binOff=20+jl+8,prim=J.meshes[0].primitives[0];
  const get=(i,T,n)=>{const a=J.accessors[i],v=J.bufferViews[a.bufferView];return new T(u8.buffer.slice(u8.byteOffset+binOff+(v.byteOffset||0)+(a.byteOffset||0),u8.byteOffset+binOff+(v.byteOffset||0)+(a.byteOffset||0)+a.count*n*T.BYTES_PER_ELEMENT))};
  const at=prim.attributes,nv=J.accessors[at.POSITION].count,pos=get(at.POSITION,Float32Array,3),nor=at.NORMAL!==undefined?get(at.NORMAL,Float32Array,3):null,
    col=at.COLOR_0!==undefined?get(at.COLOR_0,Float32Array,3):null,uv=at.TEXCOORD_0!==undefined?get(at.TEXCOORD_0,Float32Array,2):null,mat=at._PJS_MATERIAL!==undefined?get(at._PJS_MATERIAL,Float32Array,3):null;
  const ia=J.accessors[prim.indices],idx=ia.componentType===5125?get(prim.indices,Uint32Array,1):ia.componentType===5123?Uint32Array.from(get(prim.indices,Uint16Array,1)):Uint32Array.from(get(prim.indices,Uint8Array,1));
  const v=new Float32Array(nv*14);
  for(let i=0;i<nv;i++){const o=i*14;v[o]=pos[i*3];v[o+1]=-pos[i*3+2];v[o+2]=pos[i*3+1];
    if(nor){v[o+3]=nor[i*3];v[o+4]=-nor[i*3+2];v[o+5]=nor[i*3+1]}else v[o+5]=1;
    if(col){v[o+6]=col[i*3];v[o+7]=col[i*3+1];v[o+8]=col[i*3+2]}else v[o+6]=v[o+7]=v[o+8]=1;
    if(uv){v[o+9]=uv[i*2];v[o+10]=1-uv[i*2+1]}
    if(mat){v[o+11]=mat[i*3];v[o+12]=mat[i*3+1];v[o+13]=mat[i*3+2]}else{v[o+11]=0.5;v[o+13]=-1}}
  return {v,ix:idx};
}
function gpuFree(q){if(!q)return;if(q.vao!==undefined){if(q.vao)gl.deleteVertexArray(q.vao);if(q.vb)gl.deleteBuffer(q.vb);if(q.ib)gl.deleteBuffer(q.ib)}else gl.deleteTexture(q)}
// Two parts with a surface in exactly the same place flicker as the eye moves (Star Trek TNG's Borg ship: a metal ball guide inside its wall). Each part's bigger faces are noted by the plane they
// lie in; where two parts share a stretch of one, the smaller part gets a place on top (d.lay), a few thousandths of a millimeter
function layers(){const M=new Map(),info=[],H=[];
  const put=(id,k,b)=>{let q=M.get(k);if(!q)M.set(k,q=new Map());const o=q.get(id);if(!o)q.set(id,b.slice());else for(let i=0;i<3;i++){o[i]=Math.min(o[i],b[i]);o[i+3]=Math.max(o[i+3],b[i+3])}};
  return {add(d,v,ix){const id=info.length;info.push({d,n:ix.length});const b=[0,0,0,0,0,0];
      for(let i=0;i<ix.length;i+=3){const p=ix[i]*14,q=ix[i+1]*14,r=ix[i+2]*14,ax=v[q]-v[p],ay=v[q+1]-v[p+1],az=v[q+2]-v[p+2],bx=v[r]-v[p],by=v[r+1]-v[p+1],bz=v[r+2]-v[p+2];let nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;const l2=nx*nx+ny*ny+nz*nz;if(l2<3.6e-11)continue;  /* smaller than 3 square mm */
        const l=Math.sqrt(l2),s=(Math.abs(nx)>l*0.01?nx:Math.abs(ny)>l*0.01?ny:nz)<0?-1/l:1/l;nx*=s;ny*=s;nz*=s;const dd=(nx*v[p]+ny*v[p+1]+nz*v[p+2])*8000;
        for(let k=0;k<3;k++){b[k]=Math.min(v[p+k],v[q+k],v[r+k]);b[k+3]=Math.max(v[p+k],v[q+k],v[r+k])}
        if(nz>0.9999){let h=H.find(h=>h.id===id&&Math.abs(h.z-v[p+2])<2e-5);if(!h&&H.length<4000)H.push(h={id,z:v[p+2],b:b.slice()});if(h)for(let k=0;k<2;k++){h.b[k]=Math.min(h.b[k],b[k]);h.b[k+3]=Math.max(h.b[k+3],b[k+3])}}
        const kn=((Math.round(nx*100)+100)*201+Math.round(ny*100)+100)*201+Math.round(nz*100)+100,f=Math.floor(dd)+50000;put(id,kn*100003+f,b);if(dd-Math.floor(dd)>0.5)put(id,kn*100003+f+1,b);else put(id,kn*100003+f-1,b)}},
    done(){const E=new Map();let n=0;
      for(const [k,q] of M){if(q.size<2)continue;const L2=[...q];if(L2.length>60)continue;for(let i=0;i<L2.length;i++)for(let j=i+1;j<L2.length;j++){const a=L2[i][1],b=L2[j][1];let big=0,ok=true;for(let c=0;c<3;c++){const o=Math.min(a[c+3],b[c+3])-Math.max(a[c],b[c]);if(o<-1e-4){ok=false;break}if(o>0.0012)big++}if(!ok||big<2)continue;const x=L2[i][0],y=L2[j][0];(E.get(x)||E.set(x,new Set()).get(x)).add(y);(E.get(y)||E.set(y,new Set()).get(y)).add(x)}}
      const ord=[...E.keys()].sort((a,b)=>info[b].n-info[a].n||a-b);for(const i of ord){let l=0;for(const j of E.get(i))if(info[j].d.lay!==undefined)l=Math.max(l,info[j].d.lay+1);info[i].d.lay=Math.min(l,8);if(l)n++}
      /* a flat piece that lies a hair above such a part (Star Wars' cards on the apron) must not be passed by it: at least the same place on top */
      H.sort((a,b)=>a.z-b.z);for(let i=0;i<H.length;i++){const a=H[i],la=info[a.id].d.lay;if(!la)continue;for(let j=i+1;j<H.length&&H[j].z-a.z<7e-4;j++){const b=H[j],q=info[b.id].d;if(b.id===a.id||b.z-a.z<4e-5||(q.lay||0)>=la)continue;if(Math.min(a.b[3],b.b[3])-Math.max(a.b[0],b.b[0])>0.0012&&Math.min(a.b[4],b.b[4])-Math.max(a.b[1],b.b[1])>0.0012)q.lay=la}}
      M.clear();return n}}}
// a lamp glow needs only its places and picture places (5 numbers a corner, not 14): kept until all of a table's glows go into one buffer (glowJoin)
function texRep(t){if(!t||t.$rep)return;t.$rep=true;gl.bindTexture(gl.TEXTURE_2D,t);ST.tex=null;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT)}
// Models finer than a headset can show (Super Mario World: a skeleton of 3 cm made of 125,000 triangles, drawn for each eye): corners within about a millimeter of each other become one, and triangles left without an area go.
// Every corner of a cell moves to the same place, so no gaps open; corners with another picture place or facing another way stay apart, so pictures and edges keep their look
function thinOut(a,L0){const v=a.v,ix=a.ix,nt=ix.length/3,n=v.length/14;if(nt<2000)return null;
  let y=0;for(let i=1;i<v.length;i+=14)y+=v[i];y/=n;const g=0.0006+0.0005*Math.max(0,Math.min(1,y/L0));  /* the back of the table is further away */
  /* only where a good part of the triangles is smaller than that */let ar=0;for(let i=0;i<ix.length;i+=3){const p=ix[i]*14,q=ix[i+1]*14,r=ix[i+2]*14,ax=v[q]-v[p],ay=v[q+1]-v[p+1],az=v[q+2]-v[p+2],bx=v[r]-v[p],by=v[r+1]-v[p+1],bz=v[r+2]-v[p+2];if(Math.hypot(ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx)<g*g*2)ar++}if(ar<nt*0.3)return null;
  const cells=new Map(),cx=new Float64Array(n*4),keys=new Map(),to=new Uint32Array(n),out=[];let nc=0;
  const cell=new Uint32Array(n);for(let i=0;i<n;i++){const o=i*14,k=(Math.round(v[o]/g)+4096)*67108864+(Math.round(v[o+1]/g)+4096)*8192+Math.round(v[o+2]/g)+4096;let c=cells.get(k);if(c===undefined){c=nc++;cells.set(k,c)}cell[i]=c;cx[c*4]+=v[o];cx[c*4+1]+=v[o+1];cx[c*4+2]+=v[o+2];cx[c*4+3]++}
  const s=x=>x>0.4?2:x<-0.4?0:1;for(let i=0;i<n;i++){const o=i*14,k=cell[i]+'|'+Math.round(v[o+9]*48)+'|'+Math.round(v[o+10]*48)+'|'+(s(v[o+3])*9+s(v[o+4])*3+s(v[o+5]))+'|'+v[o+6]+v[o+7]+v[o+8]+v[o+13];let t=keys.get(k);if(t===undefined){t=out.length;keys.set(k,t);out.push(i)}to[i]=t}
  const J=[],seen=new Set();for(let i=0;i<ix.length;i+=3){const p=ix[i],q=ix[i+1],r=ix[i+2],a1=cell[p],b1=cell[q],c1=cell[r];if(a1===b1||b1===c1||a1===c1)continue;let A=to[p],B=to[q],C=to[r];if(B<A&&B<C)[A,B,C]=[B,C,A];else if(C<A&&C<B)[A,B,C]=[C,A,B];const k=A*4503599+B+'|'+C;if(seen.has(k))continue;seen.add(k);J.push(A,B,C)}
  if(J.length>ix.length*0.8||J.length<900)return null;const w=new Float32Array(out.length*14);for(let t=0;t<out.length;t++){const i=out[t],c=cell[i]*4;w.set(v.subarray(i*14,i*14+14),t*14);for(let k=0;k<3;k++)w[t*14+k]=cx[c+k]/cx[c+3]}
  return {v:w,ix:Uint32Array.from(J)}}
const glowPack=a=>{const n=a.v.length/14,c=new Float32Array(n*5);for(let i=0;i<n;i++){const o=i*14,q=i*5;c[q]=a.v[o];c[q+1]=a.v[o+1];c[q+2]=a.v[o+2];c[q+3]=a.v[o+9];c[q+4]=a.v[o+10]}return {vao:null,vb:null,ib:null,count:a.ix.length,c,ix:a.ix}};
function uploadArrays(v,ix){
  const vao=gl.createVertexArray();gl.bindVertexArray(vao);const vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,v,gl.STATIC_DRAW);
  [[0,3,0],[1,3,12],[2,3,24],[3,2,36],[4,3,44]].forEach(([l,n,o])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,56,o)});
  const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ix,gl.STATIC_DRAW);gl.bindVertexArray(null);return {vao,vb,ib,count:ix.length};
}
// old Visual Pinball draws a table's own ball picture flat, always facing the player. For a shiny ball ours is better, but a picture that isn't round is something else: Hockey Pinball's puck
async function puckTex(file,z,own){if(/ball|shin[ey]|chrome|metal|steel|silver/i.test(file))return null;const bm=await createImageBitmap(await z.blobOf(file)),w=bm.width,h=bm.height,[c,g]=mk(w,h);g.drawImage(bm,0,0);const im=g.getImageData(0,0,w,h),d=im.data,at=(x,y)=>(y*w+x)*4,c0=[0,1,2].map(i=>d[at(0,0)+i]),
    clear=d[3]<20,far=p=>d[p+3]<20?0:clear?255:Math.max(Math.abs(d[p]-c0[0]),Math.abs(d[p+1]-c0[1]),Math.abs(d[p+2]-c0[2]));if([[w-1,0],[0,h-1],[w-1,h-1]].some(q=>far(at(...q))>24))return null;
  let x0=w,x1=-1,y0=h,y1=-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const f=far(at(x,y));if(f>60){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}}
  const r=(y1-y0+1)/(x1-x0+1);if(!(x1>x0)||r>0.93&&r<1.08||r<0.3||r>3)return null;
  /* the plain colour round it is see-through; the edge pixels take their colour from inside */const e=im.data.slice();for(let y=0;y<h;y++)for(let x=0;x<w;x++){const p=at(x,y),f=far(p);if(f>90)continue;d[p+3]=0;let n=0,s=[0,0,0];for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){const X=x+i,Y=y+j;if(X<0||Y<0||X>=w||Y>=h)continue;const q=at(X,Y);if(clear?e[q+3]>200:Math.max(Math.abs(e[q]-c0[0]),Math.abs(e[q+1]-c0[1]),Math.abs(e[q+2]-c0[2]))>90){n++;for(let k=0;k<3;k++)s[k]+=e[q+k]}}if(n)for(let k=0;k<3;k++)d[p+k]=s[k]/n}
  /* a puck is built in 3D, in the colours of its picture: top, the spot in its middle, side. Its height as the picture shows it, half its radius */
  if(/puck/i.test(file)){const col=(u,v)=>{const p=at(Math.round(x0+(x1-x0)*u),Math.round(y0+(y1-y0)*v));return [0,1,2].map(i=>Math.min(1,Math.pow(im.data[p+i]/255,2.2)*3.2))},m=puckMesh(col(0.5,0.08),col(0.5,0.42),col(0.5,0.96));own.push(m);console.log('the ball is a puck: '+file);return {m}}
  g.putImageData(im,0,0);const [c2,g2]=mk(w*4,h*4);g2.imageSmoothingQuality='high';g2.drawImage(c,0,0,w*4,h*4);console.log('the ball is a picture of its own: '+file);return tex(c2)}
// a .directb2s file (the usual Visual Pinball backglass): its picture, without the grill strip at the bottom
// the picture's text is many MB long: found by plain search (a pattern took 4 s on Dark Chaos' backglass)
function b2sVal(t,tag){for(let p=t.indexOf('<'+tag);p>=0;p=t.indexOf('<'+tag,p+1)){if(t.charCodeAt(p+tag.length+1)>32)continue;const e=t.indexOf('>',p),v=t.indexOf('Value="',p);if(v<0||e>=0&&v>e)continue;const z=t.indexOf('"',v+7);if(z>v+7)return t.slice(v+7,z)}return null}
function b64Bytes(s){if(s.includes('&'))s=s.replace(/&#x?[0-9a-f]+;/gi,'');if(Uint8Array.fromBase64)try{return Uint8Array.fromBase64(s)}catch(_){}const b=atob(s.replace(/\s+/g,'')),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u}
async function b2sPicture(text){const m=b2sVal(text,'BackglassImage')||b2sVal(text,'BackglassOnImage')||b2sVal(text,'BackglassOffImage');if(!m)return null;
  const u=b64Bytes(m),blob=new Blob([u],{type:u[0]===0x89?'image/png':'image/jpeg'});
  const gh=parseInt(b2sVal(text,'GrillHeight'))||0;if(gh>0){const bm=await createImageBitmap(blob);if(gh<bm.height*0.6){const [c,g]=mk(bm.width,bm.height-gh);g.drawImage(bm,0,0);return await new Promise(r=>c.toBlob(r,'image/webp',0.96))/* as PNG this took 5 s on a noisy picture */}}
  return blob}
// Visual Pinball's way: a .directb2s with the table's name next to it (in the server's Tables folder) is its backglass, before one in the zip
const b2sKey=n=>n.split('/').pop().replace(/\.(directb2s|vpx|vpt|zip)$/i,'').toLowerCase().replace(/[\s_]+/g,' ').trim();
// names that differ a little are the same machine too: its title, and the year if both have one ("PinBot (Williams 1986) v2", "Pin-Bot (Williams 1986)"). A name without a year counts only when it is the bare title: Batman (Romicco) is not Data East's
const B2TT=new Map();
function b2sTitle(n){let q=B2TT.get(n);if(q)return q;const s=n.split('/').pop().replace(/\.(directb2s|vpx|vpt|zip)$/i,'').replace(/\.(vpx|vpt)$/i,'').toLowerCase().replace(/^\d{5,}_+/,'').replace(/_/g,' '),mk='williams|bally|stern|gottlieb|data ?east|sega|premier|midway|original',y=(/\([^)]*?((?:19|20)\d\d)/.exec(s)||new RegExp('(?:'+mk+')\\s*((?:19|20)\\d\\d)').exec(s)||[])[1]||'';
  const t=s.split(/[([]/)[0].replace(new RegExp('(\\S.*?)\\b(?:'+mk+')\\b.*$'),'$1').replace(/(\S.*?)(?:\sv\.?\s?\d|[\s-]v?\d+\.\d).*$/,'$1').replace(/\b(the|and)\b/g,'').replace(/[^a-z0-9]+/g,'');q={t,y,bare:!/[([]/.test(s)};B2TT.set(n,q);return q}
const b2sSame=(a,b)=>{const p=b2sTitle(a),q=b2sTitle(b);return !!p.t&&p.t===q.t&&(p.y===q.y||!p.y&&p.bare||!q.y&&q.bare)};
// every separate backglass that fits a table, the best first; and the one it uses: the first, or what was clicked in the table list ('' = the one in the table's own zip)
const B2PK='vpjs-b2spick',B2P=(()=>{try{return JSON.parse(localStorage.getItem(B2PK)||'{}')||{}}catch(_){return {}}})();
const b2sLoose=()=>[...(TLIST.b2s||[])].map(([k,u])=>({n:k+'.directb2s',u,k}));
function b2sAll(...names){names=names.filter(Boolean);const out=[],put=z=>{if(!out.some(q=>q.u===z.u))out.push(z)};const L=b2sLoose();for(const n of names)for(const z of L)if(z.k===b2sKey(n))put(z);
  /* only alike: by the name of the download, which says more than the file in it (a "BATMAN 66.vpx" can be anyone's) */
  for(const n of names.slice(-1)){for(const z of L)if(b2sSame(z.k,n))put(z);(TLIST.bz||[]).filter(z=>b2sSame(z.n,n)).sort((a,b)=>(b2sKey(b.n)===b2sKey(n))-(b2sKey(a.n)===b2sKey(n))||b.date-a.date).forEach(put)}return out}
function b2sFor(...names){const L=b2sAll(...names);for(const n of names){const p=n&&B2P[n];if(p==='')return null;const z=p&&L.find(z=>z.n===p);if(z)return z.u}return L.length?L[0].u:null}
// a click on a backglass in the table list: its table opens with it; a click on the one in use goes back to the table's own
function b2sPick(z){const T=(tlAll()||[]).filter(t=>b2sAll(t.n).some(q=>q.u===z.u));if(!T.length){toast('There is no table with the name of this backglass yet: '+z.n+'. Put its table in the same folder',7000);return}
  const cur=menuFile(),t=T.find(t=>t.n===cur)||T[0],off=b2sFor(t.n)===z.u;askThen(()=>{for(const q of T)B2P[q.n]=off?'':z.n;try{localStorage.setItem(B2PK,JSON.stringify(B2P))}catch(_){}Promise.resolve(openListed(t)).then(()=>toast(off?"Backglass: the table's own":'Backglass: '+z.n,5000))})}
async function sideBackglass(J){try{await TLIST.ready;const F=J.from||{};if(TLIST.items)await bzLook(t=>[F.file,F.download].some(n=>n&&t.n!==n&&b2sSame(t.n,n)));const u=b2sFor(F.file,F.download);if(!u)return null;let tx;
  if(/\.zip$/i.test(u)){const z=await ZIP.open(await lazyFile(u)),n=z.names().find(n=>/\.directb2s$/i.test(n)&&!/(^|\/)__MACOSX\//.test(n));if(!n)return null;tx=new TextDecoder().decode(await z.bytes(n))}else{const r=await fetch(u);if(!r.ok)return null;tx=await r.text()}
  const b=await b2sPicture(tx);if(b)J.$b2t=b2sTrim(tx);if(b)console.log('backglass: '+decodeURIComponent(u.split('/').pop()));return b}catch(e){console.log('backglass next to the table: '+e.message);return null}}
// an old table's see-through color. In a .jpg it isn't exact any more: what is nearly that color is cut out where there is enough of it, and its blurred edge up to three pixels round that; single pixels that happen to be like it stay (they made specks and holes in the art)
function keyOut(px,w,h,key,jpg){const N=w*h,D=new Uint16Array(N);for(let i=0,o=0;i<N;i++,o+=4)D[i]=Math.abs(px[o]-key[0])+Math.abs(px[o+1]-key[1])+Math.abs(px[o+2]-key[2]);if(!jpg){for(let i=0;i<N;i++)if(D[i]<8)px[i*4+3]=0;return}
  const S=new Uint8Array(N),Q=new Int32Array(N),big=Math.max(24,N/20000);for(let s=0;s<N;s++){if(S[s]||D[s]>=30)continue;let a=0,b=0,ex=0;Q[b++]=s;S[s]=1;while(a<b){const i=Q[a++],x=i%w;if(D[i]<5)ex++;if(x&&!S[i-1]&&D[i-1]<30){S[i-1]=1;Q[b++]=i-1}if(x<w-1&&!S[i+1]&&D[i+1]<30){S[i+1]=1;Q[b++]=i+1}if(i>=w&&!S[i-w]&&D[i-w]<30){S[i-w]=1;Q[b++]=i-w}if(i<N-w&&!S[i+w]&&D[i+w]<30){S[i+w]=1;Q[b++]=i+w}}if(b<big||ex<b*0.2/* a photo that is only somewhat like that color there (the Sasquatch) keeps it */)for(let k=0;k<b;k++)S[Q[k]]=2}
  let F=[];for(let i=0;i<N;i++)if(S[i]===1)F.push(i);for(const i of F)px[i*4+3]=0;for(let r=0;r<3;r++){const G=[];for(const i of F){const x=i%w;for(const j of [x?i-1:-1,x<w-1?i+1:-1,i-w,i+w])if(j>=0&&j<N&&S[j]!==1&&D[j]<90){S[j]=1;px[j*4+3]=0;G.push(j)}}F=G}}
// an author who started from Visual Pinball's example table often left its name in ("Visual Pinball Demo Table": Alien): the file's name says more
function tblName(J,label){const n=String(J.name||label||'').trim();if(!/^(visual pinball )?(demo|example|default|blank|new) table\b|^table ?1$/i.test(n))return n;const f=J.from||{},c=s=>String(s||'').replace(/\.(zip|vp[xt])$/i,'').replace(/\s*[([][^)\]]*[)\]]/g,'').replace(/_/g,' ').trim();return c(f.download)||c(f.file)||c(label)||n}
// a toy that moves (Monster Bash's Dracula) is often a long row of hidden walls, one for each place it can be, and the script raises one at a time. On a machine opened only to look at no script does, so only the first stays: all of them at once caught the ball
function oneOfMany(J,P){const G=new Map(),off=new Set();(J.objects||[]).forEach((o,i)=>{const m=o.type==='Wall'&&o.droppable&&o.vis===false&&/^(.*?\D)(\d+)$/.exec(o.name||'');if(m){const k=m[1].toLowerCase();(G.get(k)||G.set(k,[]).get(k)).push([+m[2],i])}});
  for(const L of G.values())if(L.length>=12){L.sort((a,b)=>a[0]-b[0]);for(const q of L.slice(1))off.add(q[1])}
  if(!off.size)return;P.segments=(P.segments||[]).filter(q=>!off.has(q[10]));P.solids=(P.solids||[]).filter(s=>!off.has(s.obj));console.log(off.size+' hidden walls of moving toys left out')}
async function loadPack(blob,label){
  toast('Opening '+label+' …');
  const z=blob&&typeof blob.bytes==='function'&&typeof blob.has==='function'?blob:await ZIP.open(blob);if(!z.has('table.json'))throw new Error('this is not a VisualPinballJS table pack (no table.json)');
  const J=JSON.parse(new TextDecoder().decode(await z.bytes('table.json')));if(J.format!=='pinballjs-table')throw new Error('unknown pack format');loadChk();
  const P=J.physics;W=J.W;L=J.L;setTL();if(z.has('look.txt'))oneOfMany(J,P);
  tableSoundsStop();pupReset();tsndDrop(true);
  balls.forEach(b=>{b.live=false;b.lostWhy='left over from the table before'});
  /* the table before gives its pictures and models back to the graphics card first: a phone can't hold two */const wasPf=TX.pf,wasBg=TABLE.vpx?TX.bg:null,wasGpu=TABLE.gpu||[];for(const q of wasGpu)if(q!==wasPf)gpuFree(q);if(TABLE.lit){for(const x of TABLE.lit.sheets){for(const l of x.L||[])gl.deleteFramebuffer(l.f);if(x.db)gl.deleteRenderbuffer(x.db)}TABLE.lit=null}
  loadPack.n=(loadPack.n||0)+1;TABLE={nth:loadPack.n,vpx:true,pack:true,z,gen:J.gen||null,ownSnd:!!(J.sounds&&Object.keys(J.sounds).length>=5),name:tblName(J,label),kickers:(P.kickers||[]).map(k=>({...k})),bumpers:P.bumpers||[],draws:[],notes:J.notes||[],J};
  /* the table before is really stopped now: its script, its machine and its music */
  OVER.on=OVER.was=false;tableSoundsStop();if(SCR.vpm)SCR.vpm.stop();SCR.on=false;SCR.P=null;
  const own=TABLE.gpu=[],phone=/Quest|OculusBrowser|Mobile|Android/i.test(navigator.userAgent);let picMem=0;  /* a phone or headset: after 300 MB of pictures (Star Trek TNG has 600) the rest are kept smaller */
  // pictures are unpacked a few at a time ahead of their use (the browser does it on other threads)
  const want=[],soon=new Map(),unpack=async n=>{const b=await z.blobOf(n);return b?createImageBitmap(b):null};
  const pump=()=>{while(want.length&&soon.size<(phone?3:6)){const n=want.shift();if(n in texCache||soon.has(n))continue;const p=unpack(n);p.catch(()=>{});soon.set(n,p)}};
  const picture=n=>{const p=soon.get(n);soon.delete(n);const r=p||unpack(n);pump();return r};
  for(const o of [...(P.spinners||[]),...(P.billboards||[]),...(P.flashers||[])])if(o.img)want.push(o.img);for(const m of J.meshes||[])if(m.image)want.push(m.image);{const E=Object.values(J.swaps||{});if(E.length<=80)want.push(...E)}if(J.playfield)want.push(J.playfield);for(const l of J.lights||[])if(l.im)want.push(...l.im.filter(Boolean));
  const baked=new Set((J.meshes||[]).filter(m=>m.unlit&&m.image).map(m=>m.image)),sheet=new Set((J.meshes||[]).filter(m=>m.glow&&m.image).map(m=>m.image));  /* baked tables (Twilight Zone) keep all their art on one or two very large sheets: those stay large, or the text on the playfield turns blocky */
  const pfm=(J.meshes||[]).find(m=>m.unlit&&m.image&&/playfield/i.test(m.obj||'')),bakedMax=n=>phone&&baked.size>3&&n!==(pfm&&pfm.image)?2896:4096;  /* many such sheets (Cyber Race: six) are too much for a headset's memory: only the playfield's stays that large */
  const texCache={},getTex=async name=>{if(!name)return null;if(name in texCache)return texCache[name];texCache[name]=null;
    try{const bmp=await picture(name);if(!bmp)return null;const sc=Math.min(1,(baked.has(name)&&sheet.size?bakedMax(name):sheet.has(name)?(phone?2048:4096):name===J.playfield?(phone?2048:4096):phone&&picMem>3e8?1024:2048)/Math.max(bmp.width,bmp.height));  /* the playfield keeps its full detail on a PC (fine art like Bowie's bumper rings) */
      const [c,gg]=mk(Math.max(1,Math.round(bmp.width*sc)),Math.max(1,Math.round(bmp.height*sc)));gg.drawImage(bmp,0,0,c.width,c.height);
      const key=J.keys&&J.keys[name];if(key&&!(key[0]===123&&key[1]===123&&key[2]===123)/* old Visual Pinball's way to say there is none */){const id=gg.getImageData(0,0,c.width,c.height);keyOut(id.data,c.width,c.height,key,/\.jpe?g$/i.test(name));gg.putImageData(id,0,0)}  /* an old table's picture: its 'transparent colour' (white, black or green) is see-through */
      texCache[name]=tex(c);texCache[name].$w=c.width;texCache[name].$h=c.height;texCache[name].$full=/\.jpe?g$/i.test(name)&&!(key&&!(key[0]===123&&key[1]===123&&key[2]===123));/* no holes in it */own.push(texCache[name]);
      if(baked.has(name)&&sheet.size){  /* where a baked picture is partly see-through (the text over the playfield's lights): one mark for every 8 by 8 pixels, if a good part of them is (not just the soft edge of a piece) */
        const w8=Math.ceil(c.width/8),h8=Math.ceil(c.height/8),M=new Uint8Array(w8*h8),N=new Uint8Array(w8),Q=new Uint8Array(w8);for(let y0=0;y0<c.height;y0+=8){const h=Math.min(8,c.height-y0),px=gg.getImageData(0,y0,c.width,h).data;N.fill(0);Q.fill(0);for(let y=0;y<h;y++)for(let x=0,o=y*c.width*4+3;x<c.width;x++,o+=4){const a=px[o];if(a>12&&a<230)N[x>>3]++;else if(a<=12)Q[x>>3]++}for(let x=0;x<w8;x++)if(N[x]>24)M[(y0>>3)*w8+x]=1;else if(Q[x]>55)M[(y0>>3)*w8+x]=2}texCache[name].$am={w:w8,h:h8,M}}picMem+=c.width*c.height*5.33;bmp.close();
      try{const [c2,g2]=mk(16,16);g2.drawImage(c,0,0,16,16);const px=g2.getImageData(0,0,16,16).data;let n=0;for(let i=3;i<px.length;i+=4)if(px[i]>20&&px[i]<235)n++;texCache[name].$semi=n/256;let hi=0,m=0;for(let i=0;i<px.length;i+=4)if(px[i+3]>50){m++;hi=Math.max(hi,px[i],px[i+1],px[i+2])}texCache[name].$shade=m>2&&hi<36}catch(_){}c.width=c.height=1;  /* how much of the picture is see-through (dome and bulb covers) */
    }catch(e){console.log('pack picture '+name+': '+e.message)}
    return texCache[name]};
  COL.length=0;DYNCOL.length=0;SENS.length=0;
  // Visual Pinball keeps the ball inside the cabinet: invisible walls along the left, right and top edges
  FLOORS.length=0;for(const f of P.floors||[]){const p=f.pts;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(let i=0;i<p.length;i+=2){x0=Math.min(x0,p[i]);x1=Math.max(x1,p[i]);y0=Math.min(y0,p[i+1]);y1=Math.max(y1,p[i+1])}FLOORS.push({p,x0,y0,x1,y1,top:f.top,float:!!f.float,name:f.n})}TABLE.floors0=TABLE.ramps0=null;
  m3Build(P.m3);TABLE.vturns=P.vturns||null;TABLE.outer=P.outer?P.outer.pts:null;TABLE.outerN=0;
  SOLIDS.length=0;for(const s of P.solids||[]){const p=s.pts;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(let i=0;i<p.length;i+=2){x0=Math.min(x0,p[i]);x1=Math.max(x1,p[i]);y0=Math.min(y0,p[i+1]);y1=Math.max(y1,p[i+1])}
    // only real blocks (a slingshot, an island) count: a thin rail drawn as a long outline would trap balls
    let area=0,per=0;for(let i=0,j=p.length/2-1;i<p.length/2;j=i++){area+=p[j*2]*p[i*2+1]-p[i*2]*p[j*2+1];per+=Math.hypot(p[i*2]-p[j*2],p[i*2+1]-p[j*2+1])}area=Math.abs(area)/2;
    if(per<=0||2*area/per<R*1.2)continue;
    const ob=s.obj>=0&&J.objects?J.objects[s.obj]:null;SOLIDS.push({p,x0,y0,x1,y1,obj:ob?ob.name.toLowerCase():null})}
  for(const s of [[0,0,0,L],[0,L,W,L],[W,L,W,0]])COL.push({ax:s[0],ay:s[1],bx:s[2],by:s[3],r:0,kind:'wood',e:0.3,f:0.15,ow:null,id:-1,last:-9,obj:null,objHit:false});
  for(const s of P.segments){const ob=s[10]!==undefined&&s[10]>=0&&J.objects?J.objects[s[10]]:null;COL.push({ax:s[0],ay:s[1],bx:s[2],by:s[3],r:s[4],kind:s[5],e:s[6],f:0.15,ow:(s[7]||s[8])?[s[7],s[8]]:null,id:s[9],last:-9,obj:ob?ob.name:null,objHit:ob?!!ob.hitEvent:false,top:s[11]??null,bot:s[12]??null})}
  /* a gate on the playfield is as tall as a ball: one on a raised deck above it passes over (Snow White's top right corner, where two of them held a ball for good) */
  {const G0=new Set((P.gates||[]).filter(g=>(g.z||0)<0.01).map(g=>g.n));for(const c of COL)if(c.kind==='gate'&&c.top===null&&c.bot===null&&G0.has(c.obj))c.top=0.03}
  /* the ball meets a bumper at its full radius, as in Visual Pinball. It was 62 % of it (the stem) until 0.9.240: balls sank into the skirt and lay in pockets that the real table doesn't have (Serious Sam II) */
  if(!J.gen)for(const c of COL)if(c.kind==='bumper'){const q=(P.bumpers||[])[c.id];if(q&&q.r>0.004&&q.r<0.08)c.r=q.r}
  /* lo: small parts that stand on the playfield (posts, rubbers, targets); only what begins below a ball's height there is made solid */
  {const M=new Map();for(const c of COL)if(c.obj&&c.top===null&&c.bot===null){let m=M.get(c.obj);if(!m)M.set(c.obj,m=[9,-9,9,-9]);m[0]=Math.min(m[0],c.ax,c.bx);m[1]=Math.max(m[1],c.ax,c.bx);m[2]=Math.min(m[2],c.ay,c.by);m[3]=Math.max(m[3],c.ay,c.by)}
    for(const c of COL)if(c.obj&&c.top===null&&c.bot===null){const m=M.get(c.obj);c.lo=c.kind==='rubber'||c.kind==='target'||c.kind==='bumper'&&!!J.upV||(c.kind==='wood'||c.kind==='metal')&&m[1]-m[0]<0.022&&m[3]-m[2]<0.022}}
  const gates=new Set((J.objects||[]).filter(o=>o.droppable).map(o=>(o.name||'').toLowerCase()));TABLE.under=P.under?{ramps:P.under.ramps,polys:P.under.polys.map(q=>({z:q[0],p:q[1]})),segs:P.under.segs.map(q=>({ax:q[0],ay:q[1],bx:q[2],by:q[3],bot:q[4],top:q[5],n:q[6]?q[6].toLowerCase():null,gate:!!q[6]&&gates.has(q[6].toLowerCase())}))}:null;
  TABLE.gates=(P.gates||[]).map(g=>({n:(g.n||'').toLowerCase(),ax:g.l[0],ay:g.l[1],bx:g.l[2],by:g.l[3],ow:g.ow,z:g.z||0,a:0,t:-9}));
  TABLE.win=(J.objects||[]).some(o=>o.type==='Wall'&&o.vis!==false&&o.img&&o.h&&o.h[1]<=-50&&/pf|playfield|field/i.test(o.name||''));
  TABLE.pit=P.pit&&TABLE.under?P.pit:null;TABLE.holes=P.holes&&TABLE.under?P.holes:null;
  /* an unseen ramp called a roof is a ceiling: it keeps a ball down on the ramp under it, nothing rides on it (Theatre of Magic's ShooterRoof over the plunger lane) */
  const roof=new Set((J.objects||[]).filter(o=>o.type==='Ramp'&&o.vis===false&&/roof|ceiling/i.test(o.name||'')).map(o=>o.name));TABLE.roofs=(P.ramps||[]).filter(r=>roof.has(r.name)).map(r=>({n:r.name.toLowerCase(),pts:r.pts}));
  TABLE.ramps=(P.ramps||[]).filter(Rp=>!roof.has(Rp.name)&&Rp.pts.some(p=>p[3]>=0.005)/* a single bent wire (a stop, a brace) is no track: a ball can't ride on it */).map(Rp=>{const len=[0];for(let i=1;i<Rp.pts.length;i++)len.push(len[i-1]+Math.hypot(Rp.pts[i][0]-Rp.pts[i-1][0],Rp.pts[i][1]-Rp.pts[i-1][1],Rp.pts[i][2]-Rp.pts[i-1][2]));
    const o={...Rp,len,total:len[len.length-1]||0.01,ends:[]};
    for(const [s,i,j] of [[0,0,1],[1,Rp.pts.length-1,Rp.pts.length-2]]){const A=Rp.pts[i],B=Rp.pts[j];const dx=B[0]-A[0],dy=B[1]-A[1],l=Math.hypot(dx,dy)||1;
      if(A[2]>0.012){/* a ramp that starts on a raised platform (the Jetsons' lane changer): a ball rolling on that platform can enter it */const bk=R*0.9,px=A[0]-dx/l*bk,py=A[1]-dy/l*bk;if(FLOORS.some(f=>f.float&&Math.abs(f.top-A[2])<0.008&&px>f.x0&&px<f.x1&&py>f.y0&&py<f.y1&&inPoly(f.p,px,py)))o.ends.push({s:s?o.total:0,x:px,y:py,dx:dx/l,dy:dy/l,hw:Math.max(A[3],R*0.9),z:A[2]});continue}o.ends.push({s:s?o.total:0,x:A[0],y:A[1],dx:dx/l,dy:dy/l,hw:Math.max(A[3],R*0.9)})}
    return o});
  /* converted before 0.9.319: stars and buttons at their real center */
  for(const s of P.sensors||[]){const o=!s.poly&&!J.gen&&(J.objects||[])[s.obj];if(o&&o.type==='Trigger'&&typeof o.x==='number'){const x=o.x*0.00054,y=J.L-o.y*0.00054;if(Math.hypot(x-s.x,y-s.y)>0.004&&x>0&&x<J.W&&y>0&&y<J.L){s.x=x;s.y=y;s.r=Math.min(s.r,0.0145)}}}
  (P.sensors||[]).forEach((s,i)=>SENS.push({x:s.x,y:s.y,r:s.r,kind:'trigger',id:i,name:s.name,poly:s.poly||null,h:s.h||null,hole:!!s.hole&&(!TABLE.under||(underFloor(s.x,s.y,0)||{z:0}).z<-0.008)}));  /* a slot cut for a rollover's wire is no hole: there is no tunnel below it (Batman's top lanes) */
  for(const k of TABLE.kickers)if(k.open&&SENS.some(s=>s.hole&&Math.hypot(s.x-k.x,s.y-k.y)<0.025))k.open=0;  /* its own trigger takes the ball in (Twilight Zone's gumball machine) */
  TABLE.spinners=[];for(const sp of (P.spinners||[])){const ra=sp.rot*Math.PI/180,ph=Math.max(0.006,Math.min(sp.len*0.55,sp.h-0.004)),hl=sp.len/2;
    let g=new Geo();const pc=sp.img?[1,1,1]:sp.col;g.quad([-hl,-0.0012,-ph],[hl,-0.0012,-ph],[hl,-0.0012,0.002],[-hl,-0.0012,0.002],pc,MAT.plastic,[[0.16,0.5],[0.82,0.5],[0.82,1],[0.16,1]]);g.quad([hl,0.0012,-ph],[-hl,0.0012,-ph],[-hl,0.0012,0.002],[hl,0.0012,0.002],pc,MAT.plastic,[[0.82,0.5],[0.16,0.5],[0.16,0],[0.82,0]]);  /* the faces fill the middle of the picture (u 0.16-0.82); its left strip is the plate's metal edge */  /* a spinner's picture holds both faces, one above the other: the upper half on the front, facing the player, the lower one (stored upside down) on the back. High Speed's freeway signs show which way round they go */
    g.box(-hl,-0.0012,-ph,hl,0.0012,-ph+0.0015,sp.col,MAT.chrome);g.cyl(0,0,-0.0018,0.0018,0.0019,8,[0.8,0.8,0.85],MAT.chrome);const plate=g.upload();
    g=new Geo();if(sp.sup)for(const sx of [-hl-0.002,hl+0.002])g.box(sx-0.0012,-0.0012,-sp.h,sx+0.0012,0.0012,0.004,[0.75,0.76,0.8],MAT.chrome);const sup=g.upload();
    TABLE.spinners.push({...sp,ra,ph,ax:[Math.cos(ra),-Math.sin(ra)],n:[Math.sin(ra),Math.cos(ra)],a:0,w:0,plate,sup,tex:await getTex(sp.img),key:(sp.name||'').toLowerCase()})}
  TABLE.billboards=[];for(const bb of (P.billboards||[])){const g=new Geo();g.quad([-bb.w/2,0,0],[bb.w/2,0,0],[bb.w/2,0,bb.h],[-bb.w/2,0,bb.h],[1,1,1],MAT.plastic,[[0,0],[1,0],[1,1],[0,1]]);TABLE.billboards.push({...bb,mesh:g.upload(),tex:await getTex(bb.img)})}
  TABLE.flashers=[];for(const f of (P.flashers||[])){const g=new Geo();{let lo=1e9,hi=-1e9;for(let i=2;i<f.v.length;i+=5){lo=Math.min(lo,f.v[i]);hi=Math.max(hi,f.v[i])}if(lo>-0.0003&&hi<0.0012)for(let i=2;i<f.v.length;i+=5)f.v[i]=0.0012}  /* a picture lying on the playfield (insert labels) would be hidden by it */
    for(let i=0;i<f.v.length;i+=5)g.V([f.v[i],f.v[i+1],f.v[i+2]],[0,0,1],[1,1,1],[f.v[i+3],f.v[i+4]],MAT.plastic);for(let i=0;i<f.t.length;i+=3)g.T(f.t[i],f.t[i+1],f.t[i+2]);
    {const fm=g.upload();own.push(fm);TABLE.flashers.push({...f,mesh:fm,tex:await getTex(f.img),key:(f.name||'').toLowerCase()})}}
  {// a score screen made of flashers, hung in the air beside the table for Visual Pinball's desktop view (JP Salas): it goes on the cabinet's own screen instead
    TABLE.board=null;const ext=f=>{let e=[1e9,-1e9,1e9,-1e9,1e9,-1e9];for(let i=0;i<f.v.length;i+=5)for(let k=0;k<3;k++){e[k*2]=Math.min(e[k*2],f.v[i+k]);e[k*2+1]=Math.max(e[k*2+1],f.v[i+k])}return e},A=TABLE.flashers.filter(f=>!/shadow|glowball/i.test(f.name||'')/* spare ball shadows and glows parked beside the table (Super Mario) */).map(f=>[f,ext(f)]);
    for(const S of [A.filter(q=>q[1][1]<-0.03),A.filter(q=>q[1][0]>J.W+0.03)]){if(S.length<20)continue;
      const ar=e=>(e[1]-e[0])*Math.hypot(e[3]-e[2],e[5]-e[4]),B=S.reduce((a,b)=>ar(b[1])>ar(a[1])?b:a),e=B[1],v=B[0].v;let lo=0,hi=0;for(let i=0;i<v.length;i+=5){if(v[i+1]>v[hi+1])hi=i;if(v[i+1]<v[lo+1])lo=i}
      let dy=v[hi+1]-v[lo+1],dz=v[hi+2]-v[lo+2];const h=Math.hypot(dy,dz);if(!(h>0.005))continue;dy/=h;dz/=h;const cx=(e[0]+e[1])/2,cs=((e[2]+e[3])*dy+(e[4]+e[5])*dz)/2;
      TABLE.board={cx,cs,dy,dz,w:e[1]-e[0],h,items:S.map(q=>q[0]).sort((a,b)=>(b.db||0)-(a.db||0)||ar(ext(b))-ar(ext(a)))};for(const f of TABLE.board.items)f.board=true;break}}
  SCR.lights=(J.lights||[]).map(L=>({...L,int:L.int===undefined?1:L.int,cur:0,blink:L.blink||'10',blinkInterval:L.blinkInterval||125,t0:performance.now()}));
  /* a light with pictures that covers a good part of the table: a whole playfield for lights on and one for lights off, no glow of its own */
  for(const L of SCR.lights)if(L.im&&J.from&&J.from.vpxVersion<800){let x0=9,x1=-9,y0=9,y1=-9;for(const p of L.pts){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1])}L.key=[x0,x1,y0,y1].map(v=>v.toFixed(3)).join();L.big=(x1-x0)*(y1-y0)>0.03}
  buildLightMesh();
  /* an old (VP5-7) table draws its lights as coloured shapes over holes in the playfield picture: dim when off, bright when on */
  /* the shape of an old light, its edge moved in by the width of its border */
  const insMesh=(g,Lt,z,wh,ins)=>{const s0=g.mark;if(Lt.pts&&Lt.tris&&Lt.tris.length){const P=Lt.pts,n=P.length;let ar=0;for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n];ar+=a[0]*b[1]-b[0]*a[1]}const sg=ar>0?1:-1;
        for(let i=0;i<n;i++){let [x,y]=P[i];if(ins){let a,b,j=1;do{a=P[(i-j+n)%n];j++}while(Math.hypot(a[0]-x,a[1]-y)<1e-5&&j<n);j=1;do{b=P[(i+j)%n];j++}while(Math.hypot(b[0]-x,b[1]-y)<1e-5&&j<n);const l1=Math.hypot(x-a[0],y-a[1])||1,l2=Math.hypot(b[0]-x,b[1]-y)||1,n1=[-(y-a[1])/l1*sg,(x-a[0])/l1*sg],n2=[-(b[1]-y)/l2*sg,(b[0]-x)/l2*sg],d=1+n1[0]*n2[0]+n1[1]*n2[1],m=ins/Math.max(0.4,d);x+=(n1[0]+n2[0])*m;y+=(n1[1]+n2[1])*m}g.V([x,y,z],[0,0,1],[1,1,1],[x/wh[0],y/wh[1]],MAT.gloss)}
        for(let k=0;k<Lt.tris.length;k+=3)g.T(s0+Lt.tris[k],s0+Lt.tris[k+1],s0+Lt.tris[k+2])}
      else{const r=Math.max(0.0005,Math.min(Lt.r,0.05)-ins);g.V([Lt.x,Lt.y,z],[0,0,1],[1,1,1],[0,0],MAT.gloss);for(let k=0;k<=24;k++){const a=k/24*2*Math.PI;g.V([Lt.x+Math.cos(a)*r,Lt.y+Math.sin(a)*r,z],[0,0,1],[1,1,1],[0,0],MAT.gloss)}for(let k=0;k<24;k++)g.T(s0,s0+1+k,s0+2+k)}};
  /* an old table steeper than the usual 6.5 degrees rolls as steep as its author set it (Hockey Pinball 7, Star Wars 9.6) */
  GY=((J.from&&J.from.vpxVersion)||1000)<800&&J.slope>6.5?9.81*Math.sin(Math.min(10,J.slope)*Math.PI/180):GY0;SPD=spdOf();TABLE.puck=null;if(J.ballImg)try{TABLE.puck=await puckTex(J.ballImg,z,own)}catch(e){console.log('ball picture: '+e.message)}if(TABLE.puck&&!TABLE.puck.m)own.push(TABLE.puck);
  TABLE.oldIns=null;TABLE.old=((J.from&&J.from.vpxVersion)||1000)<800;if(TABLE.old){TABLE.oldIns=SCR.lights.map(Lt=>{if(Lt.bg)return null;const g=new Geo(),z=(Lt.sz||0)+(Lt.big?0.0004:0.0008),wh=[J.W||W,J.L||L];
      if(Lt.bc&&!Lt.big){const b=new Geo();insMesh(b,Lt,z,wh,0);Lt.rim=b.ix.length?b.upload():null;insMesh(g,Lt,z+0.0002,wh,Lt.bw);return g.ix.length?g.upload():null}
      if(Lt.pts&&Lt.tris&&Lt.tris.length){const s0=g.mark;for(const p of Lt.pts)g.V([p[0],p[1],z],[0,0,1],[1,1,1],[p[0]/wh[0],p[1]/wh[1]],MAT.gloss);for(let k=0;k<Lt.tris.length;k+=3)g.T(s0+Lt.tris[k],s0+Lt.tris[k+1],s0+Lt.tris[k+2])}
      else{const r=Math.min(Lt.r,0.05),s0=g.mark;g.V([Lt.x,Lt.y,z],[0,0,1],[1,1,1],[0,0],MAT.gloss);for(let k=0;k<=24;k++){const a=k/24*2*Math.PI;g.V([Lt.x+Math.cos(a)*r,Lt.y+Math.sin(a)*r,z],[0,0,1],[1,1,1],[0,0],MAT.gloss)}for(let k=0;k<24;k++)g.T(s0,s0+1+k,s0+2+k)}
      return g.ix.length?g.upload():null});
    for(const Lt of SCR.lights)if(Lt.im)Lt.tx=[await getTex(Lt.im[0]),await getTex(Lt.im[1])]}
  flips.length=0;
  for(const f of P.flippers||[]){const g=new Geo();
    if(f.rub&&!(f.rub[0]>=0&&f.rub[0]<f.r2&&f.rub[1]>=0&&f.rub[1]<=f.h&&f.rub[2]>0&&f.rub[2]<=f.h*1.5))f.rub=[f.rub[0]>=0&&f.rub[0]<f.r2?f.rub[0]:0.00162,0.01026,0.01296];  /* some old tables hold leftover memory instead of the rubber's size (Wallace and Gromit: 441 units tall on a 50 unit flipper): use the usual size */
    const rt=f.rub?f.rub[0]:0.0018,s0=g.mark;g.prism(flipOutline(f.r1-rt,f.r2-rt,f.len,18),0.001,f.h,f.color,MAT.plastic,f.color,MAT.plastic,true);const s1=g.mark;
    const rz0=f.rub?Math.max(0.001,f.rub[1]-f.rub[2]/2):f.h*0.3,rz1=f.rub?Math.min(f.h,f.rub[1]+f.rub[2]/2):f.h*0.75;
    if(rt>0)g.prism(flipOutline(f.r1,f.r2,f.len,18),rz0,rz1,f.rubber,MAT.rubber,null,null,true);  /* the rubber band, as thick, high and wide as the table says */
    /* a flipper's picture is laid out like Visual Pinball's own flipper: its top is the second strip, the wide end on the right (Alien's Williams logo); the rubber takes the dark ring below it */
    if(f.img)for(let v=s0;v<g.mark;v++){const o=v*14,x=g.v[o],y=g.v[o+1],L=f.len+f.r1+f.r2;if(v<s1){g.v[o+6]=g.v[o+7]=g.v[o+8]=1;const s=0.94;g.v[o+9]=0.3215+(0.5-(x+f.r1)/L)*0.597*s;g.v[o+10]=1-(0.2325+y/(2*f.r1)*0.127*s)}else{g.v[o+9]=0.3;g.v[o+10]=1-0.352}}  /* the flipper's picture (12 Days: candy-cane stripes) laid along its length */
    
    g.cyl(0,0,f.h,f.h+0.0025,0.0045,12,C.chrome,MAT.chrome,true);
    flips.push({name:f.name,am:f.am,z:f.z||0,px:f.x,py:f.y,rest:f.rest,up:f.up,a:f.rest,w:0,on:false,sgn:Math.sign(f.up-f.rest),i:f.side==='left'?0:1,len:f.len,r1:f.r1,r2:f.r2,mesh:f.visible?g.upload():{vao:null,count:0},img:f.img})}
  /* two plungers for one button (FunHouse): the main one is the one on the right */
  if(P.plunger&&P.plunger.x<W*0.5&&P.plungers2){const i=P.plungers2.findIndex(q=>q.x>W*0.75&&!/kick/i.test(q.name||''));if(i>=0&&!/kick/i.test(P.plunger.name||'')){const q=P.plungers2[i];P.plungers2[i]=P.plunger;P.plunger=q}}
  for(const q of P.plungers2||[])COL.push({ax:q.x-q.hw,ay:q.rest,bx:q.x+q.hw,by:q.rest,r:0,e:0.2,f:0,kind:'plunger',id:-1,last:-9});
  const pl=P.plunger;Object.assign(PL,{x:pl.x,hw:pl.hw,rest:pl.rest,travel:pl.travel,pull:0,spd:(pl.spd?clamp(pl.spd/80,0.6,1.4):1)*(((J.from&&J.from.vpxVersion)||1000)<800?0.5:1)});  /* old (VP5-7) tables' plungers are weaker: the Jetsons' shot only just makes its first ramp in Visual Pinball 9 */  /* the table's plunger strength (Fire Speed, 80 as usual) */
  /* no plunger of its own (the machine fires the ball): where the lane's walls end in a V, the ball rests in it, in line with the ramp's narrow mouth, and our plunger's face stays just below (The Shadow: the ball lay 1 cm to the side, hit the edge of the ramp and came back) */
  PL.btn=pl.obj===undefined&&!J.gen;  /* no plunger of its own: the machine has a launch button, so in free play a tap launches at full strength (Attack from Mars) */
  PL.seat=null;if(pl.obj===undefined&&!J.gen){let best=null;for(const c of COL){if(!c.obj||c.kind==='gate')continue;for(const [vx,vy,ex,ey] of [[c.ax,c.ay,c.bx,c.by],[c.bx,c.by,c.ax,c.ay]]){if(ex-vx<0.008||ey-vy<(ex-vx)*0.3||ey-vy>(ex-vx)*2||Math.abs(vx-pl.x)>0.03||vy<0.02||vy>pl.rest+0.01)continue;
      const l=COL.find(o=>o.obj===c.obj&&o!==c&&[[o.ax,o.ay,o.bx,o.by],[o.bx,o.by,o.ax,o.ay]].some(q=>Math.hypot(q[0]-vx,q[1]-vy)<0.0005&&vx-q[2]>=0.008&&q[3]-vy>=(vx-q[2])*0.3&&q[3]-vy<=(vx-q[2])*2));if(l&&(!best||vy>best.y)){const a1=Math.atan2(ey-vy,ex-vx),q=Math.hypot(l.ax-vx,l.ay-vy)<0.0005?[l.bx,l.by]:[l.ax,l.ay],a2=Math.atan2(q[1]-vy,q[0]-vx),m=(a1+a2)/2,d=R/Math.sin((a2-a1)/2);best={x:vx+Math.cos(m)*d,y:vy+Math.sin(m)*d}}}}
    if(best&&best.y<pl.rest+R+0.006){PL.seat=best;PL.x=best.x;PL.rest=best.y-R-0.0015}}
  PL.col.ax=PL.x-PL.hw;PL.col.bx=PL.x+PL.hw;PL.col.ay=PL.col.by=PL.rest;
  {const T=new Set((J.objects||[]).filter(o=>o.type==='Primitive'||o.type==='Rubber').map(o=>o.name));for(const c of COL)if(c.obj&&T.has(c.obj))c.tol=0.0015;else if(c.obj&&c.kind!=='gate')c.tol=0.001}  /* walls too, by 1 mm: a channel made exactly one ball wide (The Exorcist's lane-top arc) must not stop the ball dead */  /* outlines cut from models and rubbers are a little fuller than Visual Pinball's mesh contact: lanes made exactly one ball wide (Bowie's top lanes) let the ball through */
  buildGrid();
  TABLE.glassB=0.098;const gLb=J.L+((J.overhang||[])[2]>0.004?J.overhang[2]+0.01:0);
  const insAt=[];sideCut.l=[];const lay=layers();let mi=0,mt=0;const thin=[0,0];for(const m of J.meshes||[]){loadChk();{mi++;const now=performance.now();if(now-mt>150){mt=now;toast('Setting up the table: '+Math.round(mi/J.meshes.length*100)+'%')}}try{let a=readGLB(await z.bytes(m.file));if(phone&&!m.glow&&!m.unlit&&!J.gen){const t=thinOut(a,J.L);if(t){thin[0]++;thin[1]+=(a.ix.length-t.ix.length)/3;a=t}}
    if(!m.hidden)for(let i=0;i<a.v.length;i+=14){const y=a.v[i+1],zz=a.v[i+2];if(y>J.L*0.25&&y<gLb+0.05&&zz>0.09){const need=0.098+(zz+0.008-0.098)*(gLb+0.13)/(y+0.11);if(need>TABLE.glassB)TABLE.glassB=Math.min(0.32,need)}}  /* the glass rises toward the back so nothing pokes through it */const d={mesh:m.glow&&m.image?glowPack(a):uploadArrays(a.v,a.ix),tex:await getTex(m.image),obj:m.obj?m.obj.toLowerCase():null,hidden:!!m.hidden,move:m.move||null,alpha:m.alpha||0,dl:m.dl||0,unlit:!!m.unlit,glow:m.glow||null,ins:m.ins||0,see:!!m.see,seeName:typeof m.see==='string'?m.see:'',seeK:0};if(m.soft){d.trans=d.soft=true;d.see=false}if(d.see)seeTris(d,a.v,a.ix);
      /* a part whose picture is laid out beyond its edge has it repeated there, as in Visual Pinball (Super Mario's eyes) */if(m.image){let u=0;for(let i=9;i<a.v.length&&!u;i+=14)if(a.v[i]<-0.02||a.v[i]>1.02||a.v[i+1]<-0.02||a.v[i+1]>1.02)u=1;if(u){d.rep=true;texRep(d.tex)}}if(d.unlit&&d.tex&&sheet.size)d.$b=a;if(d.obj&&d.tex&&/dome|bulb|cover/i.test(d.obj)&&(d.tex.$semi||0)>0.12)d.trans=true;if(d.tex&&!d.unlit&&!d.glow&&(d.tex.$shade||/shadow/i.test(m.image))&&(d.tex.$semi||0)>0.12){d.trans=true;d.see=false;d.shade=d.alpha||1;d.alpha=0}/* a painted shadow is soft, not a black patch (The Walking Dead's well walker) */if(d.see&&d.tex&&(d.tex.$semi||0)>0.12&&/plastic|clear/i.test(d.seeName)){d.trans=true;d.see=false}/* a clear plastic ramp is as see-through as its picture says (Indiana Jones) */if(!d.move&&!d.glow&&!d.unlit&&!d.hidden)sideCut.add(d,a);own.push(d.mesh);TABLE.draws.push(d);if(!d.obj&&!d.move&&!d.unlit&&!d.alpha&&!d.trans&&!d.glow&&!d.hidden&&a.v.length<14*3000)d.$j=a;if(d.ins>0){let x=0,y=0,n=0;for(let i=0;i<a.v.length;i+=14){x+=a.v[i];y+=a.v[i+1];n++}insAt.push([x/n/J.W,1-y/n/J.L])}if(!d.glow&&!d.trans&&!d.ins)lay.add(d,a.v,a.ix)}catch(e){console.log('pack part '+m.file+': '+e.message)}}
  if(thin[0])console.log(thin[0]+' models finer than this screen can show: '+Math.round(thin[1]/1000)+'k triangles left out');
  {const t=performance.now(),n=lay.done();if(n)console.log(n+' parts lie in the same place as another: given a fixed order ('+Math.round(performance.now()-t)+' ms)')}
  {const n=sideCut.done(own,gLb);if(n)console.log(n+' side walls cut off at the glass')}
  {const n=joinParts(own);if(n)console.log(n[0]+' small parts joined into '+n[1])}
  TABLE.lit=null;TABLE.litV=true;if(sheet.size){const t=performance.now(),r=lightBuild(TABLE.draws);for(const d of TABLE.draws)d.$b=null;console.log('light sheets: '+r+' ('+Math.round(performance.now()-t)+' ms)')}
  // pictures the script may swap onto parts (keyed by the picture's name in the table)
  TABLE.swapTex={};{const E=Object.entries(J.swaps||{}),lazy=E.length>80,Tb=TABLE;  /* long picture series (a spinning skull in 270 frames) are only unpacked when they are shown */
    for(const [n,f] of E)if(!lazy)TABLE.swapTex[n]=await getTex(f);else{let t=null,busy=false;Object.defineProperty(TABLE.swapTex,n,{enumerable:true,configurable:true,get(){if(!t&&!busy){busy=true;getTex(f).then(x=>{if(TABLE===Tb)t=x})}return t}})}}
  for(const fl of flips)if(fl.img)fl.tex=await getTex(fl.img);
  /* plastic inserts lie in holes of the playfield's picture; where it has none, they are laid on top of it */
  TABLE.insUp=0;if(insAt.length&&J.playfield){try{const b=await createImageBitmap(new Blob([await z.bytes(J.playfield)])),[c,g]=mk(512,1024);g.drawImage(b,0,0,512,1024);b.close();const q=g.getImageData(0,0,512,1024).data,n=insAt.filter(([u,v])=>{const x=Math.round(u*511),y=Math.round(v*1023);return x>=0&&y>=0&&x<512&&y<1024&&q[(y*512+x)*4+3]<100}).length;if(n*2>=insAt.length)TABLE.win=true;else TABLE.insUp=0.0021;/* the lit part just above the picture, its cover stays hidden below */console.log(insAt.length+' plastic inserts, '+n+' in holes of the playfield')}catch(e){console.log('inserts: '+e.message);TABLE.insUp=0.0021}}
  TX.pf=(await getTex(J.playfield))||TX.pfPlain||(TX.pfPlain=(()=>{const [c,gg]=mk(64,128);gg.fillStyle='#9a7b52';gg.fillRect(0,0,64,128);return tex(c)})());
  gl.bindFramebuffer(gl.FRAMEBUFFER,lampFB);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  await pupLoad(J);b2sReset();J.$b2t=null;let prev=null,side=false;TABLE.bgA=PUP.on?16/9:1.25;{const b=await sideBackglass(J);if(b)try{prev=await createImageBitmap(b);side=true}catch(e){console.log('backglass next to the table: '+e.message)}}
  const rl=side||z.has('backglass.xml')||PUP.on?null:await reelsLoad(J,z).catch(e=>{console.log('score wheels: '+e.message);return null});TABLE.reels=!!rl&&!rl.row;
  if(rl&&!rl.row){TABLE.bgA=clamp(rl.ar,1,1.8);const cw=1400,ch=Math.round(cw/TABLE.bgA),[c,gg]=mk(cw,ch);gg.fillStyle='#05040c';gg.fillRect(0,0,cw,ch);const sc=Math.min((cw-24)/rl.ar,ch-24),h=sc,w=sc*rl.ar,x=cw/2-w/2,y=ch/2-h/2,[a,b,c2,d]=rl.B;gg.imageSmoothingQuality='high';if(rl.bd)gg.drawImage(rl.bd,a/1000*rl.bd.width,b/750*rl.bd.height,(c2-a)/1000*rl.bd.width,(d-b)/750*rl.bd.height,x,y,w,h);TX.bg=tex(c);reelsOn(rl,c,x,y,w,h)}
  else{if(!prev&&J.preview)try{prev=await createImageBitmap(await z.blobOf(J.preview))}catch(_){}
  if(prev){if(!PUP.on)TABLE.bgA=clamp(prev.width/prev.height,1.25,1.8);const cw=1400,ch=Math.round(cw/TABLE.bgA),[c,gg]=mk(cw,ch);gg.fillStyle='#05040c';gg.fillRect(0,0,cw,ch);
    const iw=cw-24,ih=ch-24,sc=Math[(side?J.$b2t:z.has('backglass.xml'))||prev.width/prev.height>1.8?'min':'max'](iw/prev.width,ih/prev.height)/* a live one is shown whole, and a very wide one (Hockey) */,w=prev.width*sc,h=prev.height*sc;gg.save();gg.beginPath();gg.rect(12,12,iw,ih);gg.clip();gg.imageSmoothingQuality='high';gg.drawImage(prev,cw/2-w/2,ch/2-h/2,w,h);gg.restore();
    gg.strokeStyle='#ffb347';gg.lineWidth=8;gg.strokeRect(14,14,cw-28,ch-28);TX.bg=tex(c);if(rl)reelsOn(rl,c);
    try{const tx=side?J.$b2t:z.has('backglass.xml')?new TextDecoder().decode(await z.bytes('backglass.xml')):null;if(tx)await b2sLoad(tx,c,{x:cw/2-w/2,y:ch/2-h/2,s:side?sc:w/(+(/<!--width (\d+)-->$/.exec(tx)||[0,prev.width])[1])})}catch(e){console.log('live backglass: '+e.message)}J.$b2t=null}
  else{const [c,gg]=mk(1024,820);const gr=gg.createLinearGradient(0,0,0,820);gr.addColorStop(0,'#141026');gr.addColorStop(1,'#05040c');gg.fillStyle=gr;gg.fillRect(0,0,1024,820);
   gg.textAlign='center';gg.fillStyle='#ffcf8a';gg.font='900 92px Arial,sans-serif';const words=TABLE.name.split(/\s+/);let line='';const lines=[];
   for(const w of words){if(gg.measureText(line+' '+w).width>900&&line){lines.push(line);line=w}else line=(line?line+' ':'')+w}lines.push(line);
   lines.slice(0,4).forEach((l,i)=>gg.fillText(l,512,330+i*104-(lines.length-1)*52));gg.font='600 34px Arial,sans-serif';gg.fillStyle='#9fb6ff';gg.fillText('Visual Pinball table · played in VisualPinballJS',512,740);
   gg.strokeStyle='#ffb347';gg.lineWidth=8;gg.strokeRect(14,14,996,792);TX.bg=tex(c);if(rl)reelsOn(rl,c)}}
  if(wasPf!==TX.pf&&wasGpu.includes(wasPf))gpuFree(wasPf);if(wasBg&&wasBg!==TX.bg)gpuFree(wasBg);
  /* the cabinet's sides: the author's own art if the table has it, else its backglass picture, dimmed, with its name */
  TABLE.skin=null;TABLE.sideTex=null;if(J.cab){const t={};for(const k in J.cab)t[J.cab[k].img]=await getTex(J.cab[k].img);if((J.cab.l&&t[J.cab.l.img])||(J.cab.r&&t[J.cab.r.img]))TABLE.skin={...J.cab,tex:t}}
  if(!TABLE.skin){TABLE.sideTex=tex(makeSideFor(TABLE.name,prev));own.push(TABLE.sideTex)}
  buildCabinet();
  Object.assign(G,{mode:'attract',timers:[],msg:null});balls.forEach(b=>b.live=false);
  camCur=null;if(XR.session&&!XR.ar)XR.placed=false;
  msg(dmdName(),'PRESS START',4);
  $('bTable').textContent='Table: '+TABLE.name.slice(0,22);
  {const tv=(J.from&&J.from.toolVersion)||'1.0.0',older=(a,b)=>{const x=a.split('.').map(Number),y=b.split('.').map(Number);for(let i=0;i<3;i++){if((x[i]||0)!==(y[i]||0))return (x[i]||0)<(y[i]||0)}return false};
   if(older(tv,PACK_TOOL))setTimeout(()=>toast('This pack was made with an older Pinball-Tool ('+tv+') – click "Update all packs" in Pinball-Tool to refresh it'),3000)}
  loadChk();toast('Starting the table …');TABLE.script=await startScript(z,J);
  if(TABLE.script)G.mode='script';
  want.length=0;for(const p of soon.values())p.then(b=>b&&b.close(),()=>{});soon.clear();
  TABLE.ready=true;loadEnd();
  try{localStorage.removeItem('vpjs-opening')}catch(_){}
  document.title='VisualPinballJS – '+TABLE.name;hideErr();
  try{statLoaded()}catch(_){}
  console.log('pack loaded',TABLE.name,'parts',TABLE.draws.length,'colliders',COL.length,'flippers',flips.length);
  toast('Loaded '+TABLE.name+(TABLE.script?' – running its script (converted to JavaScript)':TABLE.look?' to look at, with free play: '+TABLE.look:' – no script, free play'),TABLE.look?12000:undefined);
  return TABLE;
}

