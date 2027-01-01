// ---------------------------------------------------------------- writes real Visual Pinball tables (.vpx)
// The layout of the file is described by Visual Pinball's own source, used here as a description only; the code is our own. A compound file holds the game's data,
// its parts, pictures and sounds as streams of tagged records, and a checksum (MD2) over some of them: without the right one Visual Pinball calls the table damaged.
// mod(): someone's table with the changes put in. Every stream that did not change is taken over byte for byte. fresh(): a table made here, from nothing.
const VPXW=(()=>{
  const enc16=s=>{const b=new Uint8Array(s.length*2),d=new DataView(b.buffer);for(let i=0;i<s.length;i++)d.setUint16(i*2,s.charCodeAt(i),true);return b};
  const hi='€\u0081‚ƒ„…†‡ˆ‰Š‹Œ\u008dŽ\u008f\u0090‘’“”•–—˜™š›œ\u009džŸ',enc8=s=>{const b=new Uint8Array(s.length);for(let i=0;i<s.length;i++){const c=s.charCodeAt(i),h=hi.indexOf(s[i]);b[i]=h>=0?128+h:c<256?c:63}return b};
  const cat=L=>{let n=0;for(const a of L)n+=a.length;const o=new Uint8Array(n);n=0;for(const a of L){o.set(a,n);n+=a.length}return o},i32=v=>{const b=new Uint8Array(4);new DataView(b.buffer).setInt32(0,v,true);return b},f32=(...v)=>{const b=new Uint8Array(v.length*4),d=new DataView(b.buffer);v.forEach((x,i)=>d.setFloat32(i*4,x,true));return b};
  // ---- one record: its size, its four letters, its value
  const rec=(tag,data)=>{const n=tag.length<4?4:tag.length;/* a tag of three letters ends with a zero */const t=new Uint8Array(4);for(let i=0;i<Math.min(4,n);i++)t[i]=tag.charCodeAt(i)||0;return cat([i32(4+data.length),t,data])},END=rec('ENDB',new Uint8Array(0));
  const str=s=>{const b=enc8(String(s));return cat([i32(b.length),b])},wstr=s=>{const b=enc16(String(s));return cat([i32(b.length),b])},col=c=>i32(Math.round(c[0]*255)|Math.round(c[1]*255)<<8|Math.round(c[2]*255)<<16);
  // how a field is written: as the reader knows it, and what is special to one kind of part
  const X={IDMD:'b',STRE:'b',DROP:'b',FLIP:'b',SLTH:'f',OVPH:'b',REEN:'b',FAEO:'f',FRTN:'f',ENBL:'b',HISC:'f',BVIS:'b',HAHE:'b',FAPO:'f',TRMS:'f',SHBM:'b',STBM:'b',BMSC:'f',BMVA:'f',SHDW:'i',FADE:'i',KSCT:'f',KHAC:'f',KHHI:'f',KORI:'f',LEMO:'b',THOT:'f',WITI:'f',GCOL:'b',GVSB:'b',GAMA:'f',GAMI:'f',GFRC:'f',GGFC:'f',IMGW:'b',RADB:'f',ISDR:'b',DRSP:'f',RADE:'i',MEST:'f',MPRK:'f',MECH:'b',APLG:'b',VERT:'b',SIZE:'i',NRMA:'s',CLRB:'i',CLRF:'i',INSC:'f',VER1:'v2',VER2:'v2',DILB:'f',MAPH:'s',RFCT:'f',RSCT:'f'},
    OWN={Wall:{INNR:'b'},Flipper:{RTHK:'i',RHGT:'i',RWDT:'i'},Rubber:{WDTP:'i'},Primitive:{FALP:'f'},Textbox:{TRNS:'b'}};
  // names this game gives to a few fields, and what Visual Pinball calls them. '' has no place there
  const SAME={Bumper:{CAPM:'MATR',BASM:'BAMA',BSVS:'BSVS'},Flipper:{HGHT:'FHGT'},Gate:{HGHT:'HGTH',VSBL:'GVSB'},HitTarget:{VSBL:'TVIS'},Ramp:{VSBL:'RVIS'},Rubber:{VSBL:'RVIS',WDTH:'WDTP',THCK:''},Primitive:{VSBL:'TVIS'}},real=(type,k)=>{const q=(SAME[type]||{})[k];return q===undefined?k:q};
  const kind=(type,k)=>(OWN[type]||{})[k]||X[k]||VPX.F[k];
  function val(type,k,v){const t=kind(type,k);if(v===undefined||v===null)return null;switch(t){case 'f':return f32(+v||0);case 'i':return i32(Math.round(+v||0));case 'b':return i32(v?1:0);case 's':return str(v);case 'w':return wstr(v);case 'c':return col(v);case 'v2':return f32(v[0],v[1]);case 'v3':return (type==='Primitive'||type==='HitTarget')?f32(v[0],v[1],v[2],0):f32(v[0],v[1],v[2])}return null}
  // the corners of a shape
  // Closed shapes go round one way in Visual Pinball: its walls are solid, and drawn, from one side only. The other way round the ball falls through them
  function round(P,type){if(type==='Ramp'||!P||P.length<3)return P;const n=P.length;let a=0;for(let i=0;i<n;i++){const p=P[i],q=P[(i+1)%n];a+=p.x*q.y-q.x*p.y}return a<=0?P:P.map((_,j)=>({...P[n-1-j],sling:P[(2*n-2-j)%n].sling}))/* an edge belongs to the corner it starts at */}
  const points=(P,type)=>cat((round(P,type)||[]).map(p=>cat([rec('DPNT',new Uint8Array(0)),rec('VCEN',f32(p.x,p.y)),rec('POSZ',f32(p.z||0)),rec('SMTH',i32(p.smooth?1:0)),rec('SLNG',i32(p.sling?1:0)),rec('ATEX',i32(p.tc===undefined?1:0)),rec('TEXC',f32(p.tc||0)),END])));
  // cuts a stream into its records, each with the bytes it was made of
  function cut(u8,pos){const dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength),out=[],T=p=>String.fromCharCode(u8[p],u8[p+1],u8[p+2],u8[p+3]).replace(/\0+$/,'');let depth=0,open=-1;
    while(pos+8<=u8.length){const n=dv.getInt32(pos,true),tag=T(pos+4);let e=pos+4+n;if(n<4||e>u8.length)throw new Error('a part of this table could not be read');
      if(tag==='CODE'&&n===4)e+=4+dv.getInt32(e,true);if(tag==='FONT'&&n===4&&e+11<=u8.length&&u8[e]===1)e+=11+u8[e+10];
      if(tag==='BITS')throw new Error('bits');
      if(tag==='ENDB'){if(depth){depth--;if(!depth){out[open].raw=u8.subarray(out[open].at,e)}pos=e;continue}return out}
      if((tag==='DPNT'||tag==='JPEG')&&n===4){if(!depth){open=out.length;out.push({tag,at:pos,raw:null})}depth++;pos=e;continue}
      if(!depth)out.push({tag,at:pos,raw:u8.subarray(pos,e)});pos=e}
    return out}
  // ---- MD2, as Visual Pinball asks Windows for it
  const S=Uint8Array.from(atob('KS5DyaLYfAE9NlSh7PAGE2KnBfPAx3OMmJMr2bxMgsoem1c8/dTgFmdCbxiKF+USvk7E1tqe3kmg+/WOuy/ueqloeZEVsgc/lMIQiQsiXyGAf12aWpAyJzU+zOe/95cD/xkws0iltdHXXpIqrFaqxk+4ONKWpH22dvxr4px0BPFFnXBZZHGHIIZbz2XmLagCG2Alra6wufYcRmFpNEB+D1VHoyPdUa86w1z5zrrF6iYsUw1uhSiECdPfzfRBgU1Satw3yGzBq/ok4XsIDL2xSniIlYvjY+ht6cvV/jsAHTny77cOZljQ5KZ3cvjrdUsKMURQtI/tHxrbmY0znxGDFA=='),c=>c.charCodeAt(0));
  function md2(L){const X=new Uint8Array(48),C=new Uint8Array(16),B=new Uint8Array(16);let n=0,l=0;const block=b=>{for(let j=0;j<16;j++)l=C[j]^=S[b[j]^l];mix(b)},mix=b=>{for(let j=0;j<16;j++){X[16+j]=b[j];X[32+j]=b[j]^X[j]}let t=0;for(let j=0;j<18;j++){for(let k=0;k<48;k++)t=X[k]^=S[t];t=t+j&255}};
    for(const a of L)for(let i=0;i<a.length;i++){B[n++]=a[i];if(n===16){block(B);n=0}}const p=16-n;for(let i=n;i<16;i++)B[i]=p;block(B);mix(C.slice());return X.slice(0,16)}
  // the checksum: the version, the notes about the table, its own data and its groups of parts. The sizes of the records are left out
  const INFO=['TableName','AuthorName','TableVersion','ReleaseDate','AuthorEmail','AuthorWebSite','TableBlurb','TableDescription','TableRules','Screenshot'];
  function hashed(u8){const dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength),o=[];let p=0;while(p+8<=u8.length){const n=dv.getInt32(p,true),t=String.fromCharCode(...u8.subarray(p+4,p+8));if(n<4||p+4+n>u8.length)break;o.push(u8.subarray(p+4,p+4+n));p+=4+n;if(t==='CODE'&&n===4){const l=dv.getInt32(p,true);o.push(u8.subarray(p+4,p+4+l));p+=4+l}if(t==='ENDB')break}return o}
  function mac(F){const L=[enc8('Visual Pinball')],get=k=>F.get(k);L.push(get('GameStg/Version'));for(const k of INFO){const s=get('TableInfo/'+k);if(s)L.push(s)}
    const ct=get('GameStg/CustomInfoTags');if(ct){L.push(...hashed(ct));for(const r of cut(ct,0))if(r.tag==='CUST'){const n=new TextDecoder('latin1').decode(r.raw.subarray(12)),s=get('TableInfo/'+n);if(s)L.push(s)}}
    L.push(...hashed(get('GameStg/GameData')));for(let i=0;get('GameStg/Collection'+i);i++)L.push(...hashed(get('GameStg/Collection'+i)));return md2(L)}
  // ---- the compound file: F is a map from path to bytes. Gives a list of pieces, for a Blob
  function pack(F){const SS=512,MS=64,E=[{name:'Root Entry',type:5,kids:[]}],dirs=new Map([['',0]]),dir=p=>{if(dirs.has(p))return dirs.get(p);const i=p.lastIndexOf('/'),up=dir(i<0?'':p.slice(0,i)),k=E.length;E.push({name:p.slice(i+1),type:1,kids:[]});E[up].kids.push(k);dirs.set(p,k);return k};
    for(const [p,d] of F){const i=p.lastIndexOf('/'),up=dir(i<0?'':p.slice(0,i));E[up].kids.push(E.length);E.push({name:p.slice(i+1),type:2,data:d,size:d.length})}
    // the names of a folder stand in a tree: shorter names first, then by letter
    const cmp=(a,b)=>{const x=E[a].name,y=E[b].name;if(x.length!==y.length)return x.length-y.length;const u=x.toUpperCase(),v=y.toUpperCase();return u<v?-1:u>v?1:0},NO=0xFFFFFFFF;
    const tree=(L,lo,hi)=>{if(lo>hi)return NO;const m=lo+hi>>1,e=E[L[m]];e.l=tree(L,lo,m-1);e.r=tree(L,m+1,hi);return L[m]};for(const e of E)if(e.kids){e.kids.sort(cmp);e.c=tree(e.kids,0,e.kids.length-1)}
    const mini=E.filter(e=>e.type===2&&e.size>0&&e.size<4096),big=E.filter(e=>e.type===2&&e.size>=4096);let mn=0;for(const e of mini){e.start=mn;mn+=Math.ceil(e.size/MS)}
    const sec=n=>Math.ceil(n/SS),nMF=sec(mn*4),nMS=sec(mn*MS),nD=sec(E.length*128);let nB=0;for(const e of big)nB+=sec(e.size);
    let nF=0,nX=0;for(;;){const t=nMF+nMS+nD+nB+nF+nX,f=Math.ceil(t/128),x=f>109?Math.ceil((f-109)/127):0;if(f===nF&&x===nX)break;nF=f;nX=x}
    const total=nMF+nMS+nD+nB+nF+nX,fat=new Uint32Array(nF*128).fill(NO),run=(s,n)=>{for(let i=0;i<n;i++)fat[s+i]=i<n-1?s+i+1:0xFFFFFFFE};let at=0;const sF=at;for(let i=0;i<nF;i++)fat[at++]=0xFFFFFFFD;const sX=at;for(let i=0;i<nX;i++)fat[at++]=0xFFFFFFFC;
    const sD=at;run(at,nD);at+=nD;const sMF=at;run(at,nMF);at+=nMF;const sMS=at;run(at,nMS);at+=nMS;for(const e of big){e.start=at;const n=sec(e.size);run(at,n);at+=n}
    if(total*SS>2e9)throw new Error('This table is too big to be written');
    const out=[],H=new Uint8Array(SS),h=new DataView(H.buffer);H.set([0xD0,0xCF,0x11,0xE0,0xA1,0xB1,0x1A,0xE1]);h.setUint16(24,0x3E,true);h.setUint16(26,3,true);h.setUint16(28,0xFFFE,true);h.setUint16(30,9,true);h.setUint16(32,6,true);h.setUint32(44,nF,true);h.setUint32(48,sD,true);h.setUint32(56,4096,true);h.setUint32(60,nMF?sMF:0xFFFFFFFE,true);h.setUint32(64,nMF,true);h.setUint32(68,nX?sX:0xFFFFFFFE,true);h.setUint32(72,nX,true);for(let i=0;i<109;i++)h.setUint32(76+i*4,i<nF?sF+i:NO,true);out.push(H);
    out.push(new Uint8Array(fat.buffer));if(nX){const x=new Uint32Array(nX*128).fill(NO);for(let i=109;i<nF;i++){const k=i-109;x[Math.floor(k/127)*128+k%127]=sF+i}for(let i=0;i<nX;i++)x[i*128+127]=i<nX-1?sX+i+1:0xFFFFFFFE;out.push(new Uint8Array(x.buffer))}
    const D=new Uint8Array(nD*SS),d=new DataView(D.buffer);for(let i=0;i<nD*4;i++){const o=i*128,e=E[i];d.setUint32(o+68,e&&e.l!==undefined?e.l:NO,true);d.setUint32(o+72,e&&e.r!==undefined?e.r:NO,true);d.setUint32(o+76,e&&e.c!==undefined?e.c:NO,true);if(!e)continue;if(e.name.length>31)throw new Error('a name inside the table is too long');D.set(enc16(e.name),o);d.setUint16(o+64,(e.name.length+1)*2,true);D[o+66]=e.type;D[o+67]=1;d.setUint32(o+116,e.type===5?(nMS?sMS:0xFFFFFFFE):e.type===2?(e.size?e.start:0xFFFFFFFE):0,true);d.setUint32(o+120,e.type===5?mn*MS:e.type===2?e.size:0,true)}out.push(D);
    const mf=new Uint32Array(nMF*128).fill(NO),ms=new Uint8Array(nMS*SS);for(const e of mini){const n=Math.ceil(e.size/MS);for(let i=0;i<n;i++)mf[e.start+i]=i<n-1?e.start+i+1:0xFFFFFFFE;ms.set(e.data,e.start*MS)}out.push(new Uint8Array(mf.buffer),ms);
    for(const e of big){out.push(e.data);const r=-e.size&SS-1;if(r)out.push(new Uint8Array(r))}return out}
  // ---- parts
  const isTag=k=>/^[A-Z][A-Z0-9]{2,3}$/.test(k);
  async function deflate(u8){const s=new Blob([u8]).stream().pipeThrough(new CompressionStream('deflate'));return new Uint8Array(await new Response(s).arrayBuffer())}
  async function meshRecs(m){const nv=m.v.length/8,v=new Uint8Array(m.v.buffer,m.v.byteOffset,m.v.byteLength),ix=nv>65535?Uint32Array.from(m.i):Uint16Array.from(m.i),i=new Uint8Array(ix.buffer),cv=await deflate(v),ci=await deflate(i);return [rec('U3DM',i32(1)),rec('M3VN',i32(nv)),rec('M3CY',i32(cv.length)),rec('M3CX',cv),rec('M3FN',i32(m.i.length)),rec('M3CJ',i32(ci.length)),rec('M3CI',ci)]}
  // a part that is not in the file yet
  async function part(it){const t=VPX.TYPES.indexOf(it.type);if(t<0)throw new Error('a part of an unknown kind: '+it.type);const L=[i32(t)],raw=it.raw||{},done=new Set();
    for(const k in it){if(!isTag(k)||it.mesh&&/^(M3|U3DM)/.test(k))continue;const q=real(it.type,k);if(!q||q!==k&&(it[q]!==undefined||raw[q]))continue;const o=raw[q],d=o&&k!=='NAME'?o:val(it.type,q,it[k]);if(d){L.push(rec(q,d));done.add(q)}}
    for(const k in raw)if(!done.has(k)&&isTag(k)&&k!=='NAME'&&!/^(M3|PIID$)/.test(k)&&!(it.mesh&&k==='U3DM')){if(k==='FONT')L.push(cat([i32(4),enc8('FONT'),raw[k]]));else L.push(rec(k,raw[k]))}
    if(it.mesh)L.push(...await meshRecs(it.mesh));if((it.pts||[]).length)L.push(points(it.pts,it.type));L.push(END);return cat(L)}
  // a part of the table that was changed: the records that differ are swapped, the rest stays as it was
  function patched(u8,a,b){const R=cut(u8,4),set=new Map(),off=new Set(),skip=/^(NAME|PIID)$/;for(const k in b){if(!isTag(k)||VMOD.eq(a[k],b[k]))continue;const q=real(b.type,k);if(!q||q!==k&&!VMOD.eq(a[q],b[q]))continue;const o=(b.raw||{})[q],d=o&&!VMOD.eq(o,(a.raw||{})[q])?o:val(b.type,q,b[k]);if(d)set.set(q,rec(q,d))}
    for(const k in a)if(isTag(k)&&b[k]===undefined&&a[k]!==undefined)off.add(k);const L=[u8.subarray(0,4)],pts=!VMOD.eq(a.pts,b.pts);
    for(const r of R){if(off.has(r.tag)||pts&&r.tag==='DPNT')continue;if(set.has(r.tag)){L.push(set.get(r.tag));set.delete(r.tag)}else L.push(r.raw)}
    for(const d of set.values())L.push(d);if(pts)L.push(points(b.pts,b.type));L.push(END);return cat(L)}
  // ---- pictures and sounds
  const picture=im=>{const ext={'image/png':'png','image/jpeg':'jpg','image/webp':'webp','image/bmp':'bmp','image/gif':'gif'}[im.mime]||'png',p=im.path||im.name+'.'+ext;
    return cat([rec('NAME',str(im.name)),rec('PATH',str(p)),rec('WDTH',i32(im.w||0)),rec('HGHT',i32(im.h||0)),rec('JPEG',new Uint8Array(0)),rec('NAME',str(im.name)),rec('PATH',str(p)),rec('SIZE',i32(im.data.length)),rec('DATA',im.data),END,rec('ALTV',f32(1)),END])};
  function sound(s){const path=enc8(s.name+'.'+s.ext),name=enc8(s.name),L=[i32(name.length),name,i32(path.length),path,i32(1),new Uint8Array(1)];
    if(s.ext==='wav'){const u=s.data,d=new DataView(u.buffer,u.byteOffset,u.byteLength);let fmt=null,dat=null;for(let p=12;p+8<=u.length;){const t=String.fromCharCode(...u.subarray(p,p+4)),n=Math.min(d.getUint32(p+4,true),u.length-p-8);if(t==='fmt ')fmt=u.subarray(p+8,p+8+16);else if(t==='data')dat=u.subarray(p+8,p+8+n);p+=8+n+(n&1)}if(!fmt||!dat)throw new Error('The sound '+s.name+' could not be read');L.push(fmt,new Uint8Array(2),i32(dat.length),dat)}
    else L.push(i32(s.data.length),s.data);
    L.push(new Uint8Array(1)/* on the table's own speakers */,i32(0),i32(0),i32(0),i32(0));return cat(L)}
  // ---- materials: the old block that every version reads, and the records of 10.8
  const cref=c=>Math.round(clamp(c[0],0,1)*255)|Math.round(clamp(c[1],0,1)*255)<<8|Math.round(clamp(c[2],0,1)*255)<<16;
  function matOld(M){const b=new Uint8Array(76*M.length),d=new DataView(b.buffer);M.forEach((m,i)=>{const o=i*76;b.set(enc8(m.name).subarray(0,31),o);d.setUint32(o+32,cref(m.base),true);d.setUint32(o+36,cref(m.glossy||[0,0,0]),true);d.setUint32(o+40,cref(m.clearcoat||[0,0,0]),true);d.setFloat32(o+44,m.wrap||0,true);b[o+48]=m.metal?1:0;d.setFloat32(o+52,m.rough||0,true);b[o+56]=0;d.setFloat32(o+60,m.edge===undefined?1:m.edge,true);b[o+64]=13;d.setFloat32(o+68,m.opacity===undefined?1:m.opacity,true);b[o+72]=m.opActive?1:0});return b}
  function matPhys(M){const b=new Uint8Array(48*M.length),d=new DataView(b.buffer);M.forEach((m,i)=>{const o=i*48;b.set(enc8(m.name).subarray(0,31),o);d.setFloat32(o+32,0.3,true);d.setFloat32(o+40,0.3,true)});return b}
  const matNew=m=>cat([rec('TYPE',i32(m.metal?1:0)),rec('NAME',str(m.name)),rec('WLIG',f32(m.wrap||0)),rec('ROUG',f32(m.rough||0)),rec('GIML',f32(1)),rec('THCK',f32(0.05)),rec('EDGE',f32(m.edge===undefined?1:m.edge)),rec('EALP',f32(0)),rec('OPAC',f32(m.opacity===undefined?1:m.opacity)),rec('BASE',i32(cref(m.base))),rec('GLOS',i32(cref(m.glossy||[0,0,0]))),rec('COAT',i32(cref(m.clearcoat||[0,0,0]))),rec('RTNT',i32(0xffffff)),rec('EOPA',i32(m.opActive?1:0)),rec('ELAS',f32(0.3)),rec('ELFO',f32(0)),rec('FRIC',f32(0.3)),rec('SCAT',f32(0)),END]);
  const code=s=>{const b=enc8(s.replace(/\r\n|\r|\n/g,'\r\n'));return cat([i32(4),enc8('CODE'),i32(b.length),b])};
  const infoSet=(F,k,v)=>{const p='TableInfo/'+k;if(v)F.set(p,enc16(v));else F.delete(p)};
  // T0: the table as read, T: with all changes and the finished script. buf: the original file
  async function mod(buf,T0,T,prog){if((T0.version||0)<1000)throw new Error('This table is from Visual Pinball 9 or older. Only tables for Visual Pinball X can be saved as .vpx. Press Save instead');
    const c=VPX.cfb(buf),F=new Map();for(const p in c.files)F.set(p,c.read(p));const own=mac(F),old=F.get('GameStg/MAC');if(!old||!VMOD.eq(own,old.slice(0,16)))throw new Error('This table’s own checksum is not one the editor can make again, so it can’t be saved as .vpx');
    // parts, in their old places; what was deleted closes up, what is new comes last
    const it=[];for(let i=0;F.has('GameStg/GameItem'+i);i++){it.push(F.get('GameStg/GameItem'+i));F.delete('GameStg/GameItem'+i)}if(it.length!==T0.items.length)throw new Error('Not every part of this table could be read, so it can’t be saved as .vpx');
    const P=[];for(const q of T.items){if(q.$i===undefined)P.push(await part(q));else{const a=T0.items[q.$i];P.push(a===q?it[q.$i]:patched(it[q.$i],a,q))}}P.forEach((d,i)=>F.set('GameStg/GameItem'+i,d));
    // pictures
    const im=[];for(let i=0;F.has('GameStg/Image'+i);i++){im.push(F.get('GameStg/Image'+i));F.delete('GameStg/Image'+i)}const nameOf=u=>{const n=new DataView(u.buffer,u.byteOffset).getInt32(8,true);return new TextDecoder('latin1').decode(u.subarray(12,12+n)).toLowerCase()},at=new Map();im.forEach((u,i)=>at.set(nameOf(u),i));
    for(const k in T.images){const q=T.images[k];if(q===T0.images[k]||!q.data)continue;const i=at.get(k);if(i===undefined)im.push(picture(q));else im[i]=picture(q)}im.forEach((d,i)=>F.set('GameStg/Image'+i,d));
    // sounds
    const sn=[];for(let i=0;F.has('GameStg/Sound'+i);i++){sn.push(F.get('GameStg/Sound'+i));F.delete('GameStg/Sound'+i)}const S0=new Set(T0.sounds||[]),sat=new Map();sn.forEach((u,i)=>{const n=new DataView(u.buffer,u.byteOffset).getInt32(0,true);sat.set(new TextDecoder('latin1').decode(u.subarray(4,4+n)).toLowerCase(),i)});
    for(const s of T.sounds||[])if(!S0.has(s)){const i=sat.get(s.name.toLowerCase());if(i===undefined)sn.push(sound(s));else sn[i]=sound(s)}sn.forEach((d,i)=>F.set('GameStg/Sound'+i,d));
    // the table's own data
    const R=cut(F.get('GameStg/GameData'),0),set=new Map([['SEDT',rec('SEDT',i32(P.length))],['SIMG',rec('SIMG',i32(im.length))],['SSND',rec('SSND',i32(sn.length))]]),fresh=Object.keys(T.mats).filter(k=>!T0.mats[k]).map(k=>({...T.mats[k],name:T.mats[k].name||k}));
    if(T.script!==T0.script)set.set('CODE',code(T.script));for(const k in T.game)if(isTag(k)&&!/^(MATE|PHMA|MATR|SIMG|CODE)$/.test(k)&&!VMOD.eq(T.game[k],T0.game[k])){const d=val('game',k,T.game[k]);if(d)set.set(k,rec(k,d))}
    const L=[],ten8=R.some(r=>r.tag==='MATR');let matAt=-1;for(const r of R){if(fresh.length){if(r.tag==='MASI'){L.push(rec('MASI',i32(new DataView(r.raw.buffer,r.raw.byteOffset).getInt32(8,true)+fresh.length)));continue}if(r.tag==='MATE'){L.push(rec('MATE',cat([r.raw.subarray(8),matOld(fresh)])));continue}if(r.tag==='PHMA'){L.push(rec('PHMA',cat([r.raw.subarray(8),matPhys(fresh)])));continue}}
      if(set.has(r.tag)){L.push(set.get(r.tag));set.delete(r.tag)}else L.push(r.raw);if(r.tag==='MATR')matAt=L.length}
    if(fresh.length){if(ten8)L.splice(matAt,0,...fresh.map(m=>rec('MATR',matNew(m))));if(!R.some(r=>r.tag==='MASI'))L.push(rec('MASI',i32(fresh.length)),rec('MATE',matOld(fresh)),rec('PHMA',matPhys(fresh)))}
    for(const d of set.values())L.push(d);L.push(END);F.set('GameStg/GameData',cat(L));
    const I=T.modInfo||{};if(I.TableName)infoSet(F,'TableName',I.TableName);if(I.AuthorName)infoSet(F,'AuthorName',(T0.info||{}).AuthorName?T0.info.AuthorName+' (mod by '+I.AuthorName+')':'Mod by '+I.AuthorName);
    F.set('GameStg/MAC',mac(F));return pack(F)}
  // a table made here. It is written as version 10.72, which 10.7.2 and everything newer opens
  async function fresh(T){const F=new Map(),g=T.game,M=Object.keys(T.mats).map(k=>({...T.mats[k],name:T.mats[k].name||k})),I=T.info||{};
    F.set('GameStg/Version',i32(1072));for(const k of ['TableName','AuthorName','TableVersion','TableDescription','TableRules'])infoSet(F,k,I[k]);infoSet(F,'TableSaveRev','1');F.set('GameStg/CustomInfoTags',END);
    let n=0;for(const it of T.items)F.set('GameStg/GameItem'+n++,await part(it));let m=0;for(const k in T.images)if(T.images[k].data)F.set('GameStg/Image'+m++,picture(T.images[k]));let s=0;for(const q of T.sounds||[])F.set('GameStg/Sound'+s++,sound(q));
    const f=(k,v)=>rec(k,f32(v)),i=(k,v)=>rec(k,i32(v)),t=(k,v)=>rec(k,str(v)),view=(q,rot,inc,lay,fov,x,y,z,sx,sy)=>[f(q[0],rot),f(q[1],inc),f(q[2],lay),f(q[3],fov),f(q[4],x),f(q[5],y),f(q[6],z),f(q[7],sx),f(q[8],sy),f(q[9],1)];
    F.set('GameStg/GameData',cat([f('LEFT',g.LEFT||0),f('TOPX',g.TOPX||0),f('RGHT',g.RGHT),f('BOTM',g.BOTM),...view(['ROTA','INCL','LAYB','FOVX','XLTX','XLTY','XLTZ','SCLX','SCLY','SCLZ'],0,43,0,45,0,0,0,1,1),...view(['ROTF','INCF','LAYF','FOVF','XLFX','XLFY','XLFZ','SCFX','SCFY','SCFZ'],270,0,70,25,110,-86,400,1.3,1.41),
      i('ORRP',0),i('ORPF',0),f('GAVT',1.76299),f('FRCT',0.075),f('ELAS',0.25),f('ELFA',0),f('PFSC',0),f('SCAT',0),f('NDGT',5),i('MPGC',100),i('MPDF',0),i('PHML',0),i('DECL',1),i('REEL',1),f('OFFX',(g.RGHT||952)/2),f('OFFY',(g.BOTM||2162)/2),f('ZOOM',0.5),f('SLPX',g.SLPX||g.SLOP||6),f('SLOP',g.SLOP||6),
      t('IMAG',g.IMAG||'playfield'),t('BIMG',g.BIMG||''),t('BIMF',''),t('BLIM',''),t('EIMG',''),i('FBCK',1),f('GLAS',400),t('PLMA','EdPlayfield'),i('BCLR',0x040202),f('TDFT',0.2),i('LZAM',0x000000),i('LZDI',0xf0ffff),f('LZHI',5000),f('LZRA',4000000),f('LIES',4000000),f('ENES',2),f('GLES',1.6),f('AOSC',1.75),f('SSSC',1),f('SVOL',1),f('MVOL',1),i('PLST',30),i('BDMO',0),f('BPRS',1),f('DBIS',1),i('GDAC',1),i('UAOC',-1),i('USSR',-1),f('BLST',0.6),
      i('MASI',M.length+1),rec('MATE',matOld([{name:'EdPlayfield',base:[1,1,1],glossy:[0.03,0.03,0.03],rough:0.4},...M])),rec('PHMA',matPhys([{name:'EdPlayfield'},...M])),
      i('SEDT',n),i('SSND',s),i('SIMG',m),i('SFNT',0),i('SCOL',0),rec('NAME',wstr(T.name||'Table1')),rec('CCUS',new Uint8Array(64)),code(T.script||''),END]));
    F.set('GameStg/MAC',mac(F));return pack(F)}
  return {mod,fresh,mac,pack,cut,part,sound,val,real,round}})();
