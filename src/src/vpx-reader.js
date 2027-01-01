// VisualPinballJS background converter: reads a Visual Pinball table and turns it into the game's table data.
// (Made by GigaJunky with Claude (Anthropic); the same code as Pinball-Tool.)
const TOOL_VERSION='1.9.108',R=0.0135,clamp=(v,a,b)=>v<a?a:v>b?b:v;let HELPERS=new Map();
const V3={
  sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],
  mul:(a,s)=>[a[0]*s,a[1]*s,a[2]*s], dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
  cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
  norm:a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return [a[0]/l,a[1]/l,a[2]/l]}
};
const M4={
  I(){return new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1])},
  mul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o},
  tr(x,y,z){const m=M4.I();m[12]=x;m[13]=y;m[14]=z;return m},
  sc(x,y,z){const m=M4.I();m[0]=x;m[5]=y===undefined?x:y;m[10]=z===undefined?x:z;return m},
  rz(a){const c=Math.cos(a),s=Math.sin(a),m=M4.I();m[0]=c;m[1]=s;m[4]=-s;m[5]=c;return m},
  ry(a){const c=Math.cos(a),s=Math.sin(a),m=M4.I();m[0]=c;m[2]=-s;m[8]=s;m[10]=c;return m},
  rx(a){const c=Math.cos(a),s=Math.sin(a),m=M4.I();m[5]=c;m[6]=s;m[9]=-s;m[10]=c;return m},
  persp(f,a,n,fa){const t=1/Math.tan(f/2);return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(fa+n)/(n-fa),-1,0,0,2*fa*n/(n-fa),0])},
  look(e,t,u){const z=V3.norm(V3.sub(e,t)),x=V3.norm(V3.cross(u,z)),y=V3.cross(z,x);
    return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-V3.dot(x,e),-V3.dot(y,e),-V3.dot(z,e),1])},
  pt(m,p){return [m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]]},
  dir(m,p){return [m[0]*p[0]+m[4]*p[1]+m[8]*p[2],m[1]*p[0]+m[5]*p[1]+m[9]*p[2],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]]},
  inv(m){const a=m,o=new Float32Array(16);
    const a00=a[0],a01=a[1],a02=a[2],a03=a[3],a10=a[4],a11=a[5],a12=a[6],a13=a[7],a20=a[8],a21=a[9],a22=a[10],a23=a[11],a30=a[12],a31=a[13],a32=a[14],a33=a[15];
    const b00=a00*a11-a01*a10,b01=a00*a12-a02*a10,b02=a00*a13-a03*a10,b03=a01*a12-a02*a11,b04=a01*a13-a03*a11,b05=a02*a13-a03*a12,
      b06=a20*a31-a21*a30,b07=a20*a32-a22*a30,b08=a20*a33-a23*a30,b09=a21*a32-a22*a31,b10=a21*a33-a23*a31,b11=a22*a33-a23*a32;
    let d=b00*b11-b01*b10+b02*b09+b03*b08-b04*b07+b05*b06;if(!d)return M4.I();d=1/d;
    o[0]=(a11*b11-a12*b10+a13*b09)*d;o[1]=(a02*b10-a01*b11-a03*b09)*d;o[2]=(a31*b05-a32*b04+a33*b03)*d;o[3]=(a22*b04-a21*b05-a23*b03)*d;
    o[4]=(a12*b08-a10*b11-a13*b07)*d;o[5]=(a00*b11-a02*b08+a03*b07)*d;o[6]=(a32*b02-a30*b05-a33*b01)*d;o[7]=(a20*b05-a22*b02+a23*b01)*d;
    o[8]=(a10*b10-a11*b08+a13*b06)*d;o[9]=(a01*b08-a00*b10-a03*b06)*d;o[10]=(a30*b04-a31*b02+a33*b00)*d;o[11]=(a21*b02-a20*b04-a23*b00)*d;
    o[12]=(a11*b07-a10*b09-a12*b06)*d;o[13]=(a00*b09-a01*b07+a02*b06)*d;o[14]=(a31*b01-a30*b03-a32*b00)*d;o[15]=(a20*b03-a21*b01+a22*b00)*d;return o}
};
const MAT={chrome:[0.95,1],plastic:[0.62,0],rubber:[0.12,0],wood:[0.35,0],paint:[0.5,0],dark:[0.55,0.7],gloss:[0.8,0]};
class Geo{
  /* the numbers lie in one block of 4 bytes each that grows (a list took 8 and more: Cyber Race's models needed over 1.5 GB) */
  constructor(){this.f=new Float32Array(224);this.n=0;this.vw=null;this.ix=[]}
  get v(){return this.vw&&this.vw.length===this.n&&this.vw.buffer===this.f.buffer?this.vw:(this.vw=this.f.subarray(0,this.n))}
  V(p,n,c,uv,m,lid){let f=this.f,o=this.n;if(o+14>f.length){const g=new Float32Array(Math.ceil(f.length*1.6/14)*14);g.set(f);f=this.f=g}
    f[o]=p[0];f[o+1]=p[1];f[o+2]=p[2];f[o+3]=n[0];f[o+4]=n[1];f[o+5]=n[2];f[o+6]=c[0];f[o+7]=c[1];f[o+8]=c[2];f[o+9]=uv?uv[0]:0;f[o+10]=uv?uv[1]:0;f[o+11]=m[0];f[o+12]=m[1];f[o+13]=lid===undefined?-1:lid;this.n=o+14;return o/14}
  T(a,b,c){this.ix.push(a,b,c)}
  get mark(){return this.n/14}
  quad(p0,p1,p2,p3,c,m,uv,lid){const n=V3.norm(V3.cross(V3.sub(p1,p0),V3.sub(p2,p0))),u=uv||[[0,0],[1,0],[1,1],[0,1]];
    const a=this.V(p0,n,c,u[0],m,lid),b=this.V(p1,n,c,u[1],m,lid),d=this.V(p2,n,c,u[2],m,lid),e=this.V(p3,n,c,u[3],m,lid);this.T(a,b,d);this.T(a,d,e)}
  box(x0,y0,z0,x1,y1,z1,c,m,lid,noBottom){const Q=(a,b,d,e)=>this.quad(a,b,d,e,c,m,null,lid);
    Q([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]);if(!noBottom)Q([x0,y1,z0],[x1,y1,z0],[x1,y0,z0],[x0,y0,z0]);
    Q([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]);Q([x1,y1,z0],[x0,y1,z0],[x0,y1,z1],[x1,y1,z1]);
    Q([x0,y1,z0],[x0,y0,z0],[x0,y0,z1],[x0,y1,z1]);Q([x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1])}
  prism(pts,z0,z1,cs,m,ct,mt,smooth,lid,lidTop){
    const n=pts.length,en=[];
    for(let i=0;i<n;i++){const p=pts[i],q=pts[(i+1)%n];en.push(V3.norm([q[1]-p[1],-(q[0]-p[0]),0]))}
    for(let i=0;i<n;i++){const p=pts[i],q=pts[(i+1)%n];
      if(smooth){const n0=V3.norm(V3.add(en[(i+n-1)%n],en[i])),n1=V3.norm(V3.add(en[i],en[(i+1)%n]));
        const a=this.V([p[0],p[1],z0],n0,cs,null,m,lid),b=this.V([q[0],q[1],z0],n1,cs,null,m,lid),c=this.V([q[0],q[1],z1],n1,cs,null,m,lid),d=this.V([p[0],p[1],z1],n0,cs,null,m,lid);this.T(a,b,c);this.T(a,c,d)}
      else this.quad([p[0],p[1],z0],[q[0],q[1],z0],[q[0],q[1],z1],[p[0],p[1],z1],cs,m,null,lid)}
    const s=this.mark;for(const p of pts)this.V([p[0],p[1],z1],[0,0,1],ct||cs,null,mt||m,lidTop===undefined?lid:lidTop);
    for(let i=1;i<n-1;i++)this.T(s,s+i,s+i+1);
  }
  wall(ax,ay,bx,by,t,z0,z1,c,m,ct){const dx=bx-ax,dy=by-ay,l=Math.hypot(dx,dy),ux=dx/l,uy=dy/l,nx=-uy*t/2,ny=ux*t/2;
    this.prism([[ax+nx,ay+ny],[ax-nx,ay-ny],[bx-nx,by-ny],[bx+nx,by+ny]].reverse(),z0,z1,c,m,ct)}
  cyl(cx,cy,z0,z1,r,seg,c,m,top,ct,mt,lid,lidTop){const pts=[];for(let i=0;i<seg;i++){const a=i/seg*Math.PI*2;pts.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r])}
    if(top)this.prism(pts,z0,z1,c,m,ct,mt,true,lid,lidTop);
    else{const n=seg;for(let i=0;i<n;i++){const p=pts[i],q=pts[(i+1)%n],n0=V3.norm([p[0]-cx,p[1]-cy,0]),n1=V3.norm([q[0]-cx,q[1]-cy,0]);
      const a=this.V([p[0],p[1],z0],n0,c,null,m,lid),b=this.V([q[0],q[1],z0],n1,c,null,m,lid),d=this.V([q[0],q[1],z1],n1,c,null,m,lid),e=this.V([p[0],p[1],z1],n0,c,null,m,lid);this.T(a,b,d);this.T(a,d,e)}}}
  // a bumper in the shape and sizes of Visual Pinball's: a skirt disc, a stem, a metal ring and a wide cut cap. r its radius, H its height, o its colors (left out: that part isn't shown), lid its lamp
  jet(x,y,z,r,H,o,lid){const g=this,at=(q,a,h)=>[x+Math.cos(a)*q*r,y+Math.sin(a)*q*r,z+h*H],T=Math.PI*2,tri=(a,b,c,C,m)=>{let n=V3.norm(V3.cross(V3.sub(b,a),V3.sub(c,a)));const s=[a,b,c].map(p=>g.V(p,n,C,null,m,lid));g.T(s[0],s[1],s[2])};
    if(o.skirt){g.cyl(x,y,z,z+0.075*H,r*1.16,32,o.skirt,MAT.plastic,true);g.cyl(x,y,z+0.075*H,z+0.11*H,r*0.86,28,o.skirt,MAT.plastic,true)}
    if(o.base){g.cyl(x,y,z,z+0.012*H,r*1.24,32,o.base,MAT.plastic,true);g.cyl(x,y,z+0.02*H,z+0.72*H,r*0.36,20,o.base,MAT.plastic,true);for(let i=0;i<6;i++){const a=(i+0.5)/6*T;g.cyl(x+Math.cos(a)*r*0.6,y+Math.sin(a)*r*0.6,z+0.02*H,z+0.72*H,r*0.085,8,o.base,MAT.plastic,false)}}
    if(o.ring){g.cyl(x,y,z+0.54*H,z+0.6*H,r*1.22,32,o.ring,MAT.chrome,false);g.ring(x,y,z+0.6*H,r*0.8,r*1.22,32,o.ring,MAT.chrome)}
    if(o.cap){const c=o.cap,n=32,m=MAT.gloss;for(let i=0;i<n;i++){const a=i/n*T,b=(i+1)/n*T;g.quad(at(1.6,a,0.68),at(1.6,b,0.68),at(1.61,b,0.735),at(1.61,a,0.735),c,m,null,lid)}
      for(let i=0;i<16;i++){const a=i/16*T,b=(i+1)/16*T,w=(a+b)/2,f=k=>k%2?[1.2,0.915]:[1.12,0.895],p=at(f(i)[0],a,f(i)[1]),q=at(f(i+1)[0],b,f(i+1)[1]),A=at(1.61,a,0.735),B=at(1.61,b,0.735),M=at(1.61,w,0.735);tri(A,M,p,c,m);tri(M,B,q,c,m);tri(M,q,p,c,m);
        const s=at(0.96,a,0.957),t=at(0.96,b,0.957);tri(p,q,t,c,m);tri(p,t,s,c,m);tri(s,t,at(0.92,b,1),c,m);tri(s,at(0.92,b,1),at(0.92,a,1),c,m);const C=c.map(v=>Math.min(1,v*0.82+0.06));tri(at(0.92,a,1),at(0.92,b,1),at(0,0,1.015),i%2?C:c,m)}}}
  ring(cx,cy,z,r0,r1,seg,c,m){for(let i=0;i<seg;i++){const a=i/seg*Math.PI*2,b=(i+1)/seg*Math.PI*2;
    this.quad([cx+Math.cos(a)*r0,cy+Math.sin(a)*r0,z],[cx+Math.cos(a)*r1,cy+Math.sin(a)*r1,z],[cx+Math.cos(b)*r1,cy+Math.sin(b)*r1,z],[cx+Math.cos(b)*r0,cy+Math.sin(b)*r0,z],c,m)}}
  sphere(r,seg,c,m){const s=this.mark;for(let j=0;j<=seg;j++){const v=j/seg*Math.PI;for(let i=0;i<=seg*2;i++){const u=i/(seg*2)*Math.PI*2;
      const n=[Math.sin(v)*Math.cos(u),Math.sin(v)*Math.sin(u),Math.cos(v)];this.V(V3.mul(n,r),n,c,[i/(seg*2),j/seg],m)}}
    const w=seg*2+1;for(let j=0;j<seg;j++)for(let i=0;i<seg*2;i++){const a=s+j*w+i;this.T(a,a+w,a+1);this.T(a+1,a+w,a+w+1)}}
  xf(start,M){const N=M;for(let i=start;i<this.mark;i++){const o=i*14,p=M4.pt(M,[this.v[o],this.v[o+1],this.v[o+2]]),n=V3.norm(M4.dir(N,[this.v[o+3],this.v[o+4],this.v[o+5]]));
    this.v[o]=p[0];this.v[o+1]=p[1];this.v[o+2]=p[2];this.v[o+3]=n[0];this.v[o+4]=n[1];this.v[o+5]=n[2]}}
  upload(dynamic){
    const vao=gl.createVertexArray();gl.bindVertexArray(vao);
    const vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(this.v),dynamic?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);
    const st=56;[[0,3,0],[1,3,12],[2,3,24],[3,2,36],[4,3,44]].forEach(([l,n,o])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,st,o)});
    let ib=null,count=this.v.length/14;
    if(this.ix.length){ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(this.ix),gl.STATIC_DRAW);count=this.ix.length}
    gl.bindVertexArray(null);return {vao,vb,ib,count};
  }
}
function hullOf(pts){pts=pts.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
  const lo=[],up=[];for(const p of pts){while(lo.length>=2&&cr(lo[lo.length-2],lo[lo.length-1],p)<=0)lo.pop();lo.push(p)}
  for(let i=pts.length-1;i>=0;i--){const p=pts[i];while(up.length>=2&&cr(up[up.length-2],up[up.length-1],p)<=0)up.pop();up.push(p)}
  up.pop();lo.pop();return lo.concat(up)}
function flipOutline(r1,r2,len,n){const p=[];for(let i=0;i<n;i++){const a=i/n*Math.PI*2;p.push([Math.cos(a)*r1,Math.sin(a)*r1]);p.push([len+Math.cos(a)*r2,Math.sin(a)*r2])}return hullOf(p)}
function offsetTri(t,d){const c=[(t[0][0]+t[1][0]+t[2][0])/3,(t[0][1]+t[1][1]+t[2][1])/3];return t.map(p=>{const v=[p[0]-c[0],p[1]-c[1]],l=Math.hypot(v[0],v[1]);return [p[0]+v[0]/l*d,p[1]+v[1]/l*d]})}
function ccw(p){let a=0;for(let i=0;i<p.length;i++){const q=p[i],r=p[(i+1)%p.length];a+=q[0]*r[1]-r[0]*q[1]}return a>0?p:p.slice().reverse()}

// VisualPinballJS – reader for Visual Pinball table files (.vpx / .vpt), written from the published
// description of the file layout (compound file + tagged records). Own code; loads the user's own files.
const VPX=(()=>{
  // ---------------------------------------------------------------- compound file (OLE / CFB)
  function cfb(buf){
    const u8=new Uint8Array(buf),dv=new DataView(buf);
    if(dv.getUint32(0,true)!==0xE011CFD0)throw new Error('Not a Visual Pinball table (not a compound file)');
    const ss=1<<dv.getUint16(30,true),mss=1<<dv.getUint16(32,true),nFat=dv.getUint32(44,true),dir0=dv.getUint32(48,true),
      cutoff=dv.getUint32(56,true),mf0=dv.getUint32(60,true),nMf=dv.getUint32(64,true),dif0=dv.getUint32(68,true),nDif=dv.getUint32(72,true);
    const off=s=>(s+1)*ss;
    const difat=[];for(let i=0;i<109;i++)difat.push(dv.getUint32(76+i*4,true));
    let d=dif0;for(let k=0;k<nDif&&d<0xFFFFFFFA;k++){const o=off(d);for(let i=0;i<ss/4-1;i++)difat.push(dv.getUint32(o+i*4,true));d=dv.getUint32(o+ss-4,true)}
    const fat=new Uint32Array(nFat*ss/4);let fi=0;
    for(let i=0;i<nFat;i++){const o=off(difat[i]);for(let j=0;j<ss/4;j++)fat[fi++]=dv.getUint32(o+j*4,true)}
    const chain=(s,tab)=>{const out=[];let g=0;while(s<0xFFFFFFFA&&g++<1e7){out.push(s);s=tab[s]}return out};
    const readChain=(s,size)=>{const c=chain(s,fat),o=new Uint8Array(c.length*ss);c.forEach((x,i)=>o.set(u8.subarray(off(x),off(x)+ss),i*ss));return size===undefined?o:o.subarray(0,size)};
    const dirb=readChain(dir0),dd=new DataView(dirb.buffer,dirb.byteOffset,dirb.byteLength),ents=[];
    for(let o=0;o+128<=dirb.length;o+=128){const nl=dd.getUint16(o+64,true);let name='';for(let i=0;i<nl/2-1;i++)name+=String.fromCharCode(dd.getUint16(o+i*2,true));
      ents.push({name,type:dirb[o+66],l:dd.getUint32(o+68,true),r:dd.getUint32(o+72,true),c:dd.getUint32(o+76,true),start:dd.getUint32(o+116,true),size:dd.getUint32(o+120,true)})}
    const root=ents[0],ministream=readChain(root.start,root.size);
    const mfb=nMf?readChain(mf0):new Uint8Array(0),mfd=new DataView(mfb.buffer,mfb.byteOffset,mfb.byteLength),minifat=new Uint32Array(mfb.length/4);
    for(let i=0;i<minifat.length;i++)minifat[i]=mfd.getUint32(i*4,true);
    const readStream=e=>{if(e.size<cutoff){const c=chain(e.start,minifat),o=new Uint8Array(c.length*mss);c.forEach((x,i)=>o.set(ministream.subarray(x*mss,x*mss+mss),i*mss));return o.subarray(0,e.size)}return readChain(e.start,e.size)};
    // paths
    const files={};
    const walk=(i,path,seen)=>{if(i>=ents.length||i===0xFFFFFFFF||seen.has(i))return;seen.add(i);const e=ents[i];
      walk(e.l,path,seen);walk(e.r,path,seen);const p=path?path+'/'+e.name:e.name;
      if(e.type===2)files[p]=e;else if(e.type===1)walk(e.c,p,seen)};
    walk(root.c,'',new Set());
    return {files,read:p=>{const e=files[p];return e?readStream(e):null}};
  }
  // ---------------------------------------------------------------- tagged records ("BIFF")
  const td=new TextDecoder('latin1'),tdw=new TextDecoder('utf-16le');
  function records(u8,pos,end,nested){
    // returns [{tag,data(Uint8Array),pos}] ; stops at ENDB
    const dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength),out=[];
    end=end===undefined?u8.length:end;
    while(pos+8<=end){
      const len=dv.getInt32(pos,true),tag=td.decode(u8.subarray(pos+4,pos+8));
      if(tag==='ENDB'){out.end=pos+8;return out}
      let ds=pos+8,de=pos+4+len;
      if(tag==='CODE'&&len===4){const n=dv.getInt32(ds,true);out.push({tag,data:u8.subarray(ds+4,ds+4+n)});pos=ds+4+n;continue}
      if(len<4||de>end){out.end=pos;return out}
      /* a font (of a text label or a text box): a block of its own right behind the record: version, character set, style, weight, size in 1/10000 points, name */
      if(tag==='FONT'&&len===4&&ds+11<=end&&u8[ds]===1&&u8[ds+10]>0&&u8[ds+10]<64&&ds+11+u8[ds+10]<=end){const n=u8[ds+10];out.push({tag,data:u8.subarray(ds,ds+11+n)});pos=ds+11+n;continue}
      if((tag==='DPNT'||tag==='JPEG'||tag==='LINK')&&len===4){const sub=records(u8,de,end,true);out.push({tag,sub});pos=sub.end;continue}
      out.push({tag,data:u8.subarray(ds,de)});pos=de;
    }
    out.end=pos;return out;
  }
  const rd={
    i:d=>new DataView(d.buffer,d.byteOffset,d.byteLength).getInt32(0,true),
    u:d=>new DataView(d.buffer,d.byteOffset,d.byteLength).getUint32(0,true),
    f:d=>new DataView(d.buffer,d.byteOffset,d.byteLength).getFloat32(0,true),
    b:d=>new DataView(d.buffer,d.byteOffset,d.byteLength).getInt32(0,true)!==0,
    fv:(d,n)=>{const v=new DataView(d.buffer,d.byteOffset,d.byteLength),o=[];for(let i=0;i<n;i++)o.push(v.getFloat32(i*4,true));return o},
    s:d=>{const n=new DataView(d.buffer,d.byteOffset,d.byteLength).getInt32(0,true);return td.decode(d.subarray(4,4+n)).replace(/\0.*$/,'')},
    w:d=>{const n=new DataView(d.buffer,d.byteOffset,d.byteLength).getInt32(0,true);return tdw.decode(d.subarray(4,4+n)).replace(/\0.*$/,'')},
    col:d=>{const v=rd.u(d);return [(v&255)/255,((v>>8)&255)/255,((v>>16)&255)/255]},
  };
  const TYPES=['Wall','Flipper','Timer','Plunger','Textbox','Bumper','Trigger','Light','Kicker','Decal','Gate','Spinner','Ramp','Table','LightCenter','DragPoint','Collection','DispReel','LightSeq','Primitive','Flasher','Rubber','HitTarget'];
  function dragPoints(recs){const pts=[];for(const r of recs)if(r.tag==='DPNT'&&r.sub){const p={x:0,y:0,z:0,smooth:false};
      for(const q of r.sub){if(q.tag==='VCEN'){const v=rd.fv(q.data,2);p.x=v[0];p.y=v[1]}else if(q.tag==='POSZ')p.z=rd.f(q.data);else if(q.tag==='SMTH')p.smooth=rd.b(q.data);else if(q.tag==='SLNG')p.sling=rd.b(q.data);else if(q.tag==='ATEX')p.at=rd.b(q.data);else if(q.tag==='TEXC')p.tc=rd.f(q.data)}if(p.at!==false||!isFinite(p.tc))delete p.tc;delete p.at;pts.push(p)}return pts}
  // field readers per tag: f=float, i=int, b=bool, s=string, w=wide string, v2/v3=vectors, c=colour
  const F={HPSL:'f',SPDF:'f',WLHL:'f',WLHR:'f',VCEN:'v2',VPOS:'v3',VSIZ:'v3',HTTP:'f',HTBT:'f',HGHT:'f',HIGH:'f',RADI:'f',BASR:'f',ENDR:'f',FLPR:'f',ANGS:'f',ANGE:'f',ROTA:'f',ROTZ:'f',
    WDTH:'f',LGTH:'f',THCK:'f',WDBT:'f',WDTP:'f',HTBT_:'f',HTTP_:'f',ALGN:'i',HTHI:'f',ROTX:'f',ROTY:'f',SVBL:'b',IMAG:'s',SIMG:'s',MATR:'s',TOMA:'s',SIMA:'s',SLMA:'s',NAME:'w',COLC:'w',CTRX:'f',CTRY:'f',UPTM:'i',TYPE:'i',TRTY:'i',
    VSBL:'b',RVIS:'b',ISBS:'b',DTOP:'b',DSID:'b',COLR:'c',COL2:'c',FCOL:'c',CLDR:'b',CLDW:'b',HTEV:'b',CAVI:'b',BSVS:'b',RADX:'f',RADY:'f',RIVS:'b',SKVS:'b',SCLR:'c',TCLR:'c',INCL:'f',BGLS:'b',TVIS:'b',OVRH:'f',WVHL:'f',WVHR:'f',RTV0:'f',RTV1:'f',RTV2:'f',RTV3:'f',RTV4:'f',RTV5:'f',RTV6:'f',RTV7:'f',RTV8:'f',
    LMAP:'s',FLDB:'f',SURF:'s',ELAS:'f',ELFO:'f',FRIC:'f',SCAT:'f',STRG:'f',FORC:'f',THRS:'f',STAT:'i',SHAP:'i',KSHP:'i',GATY:'i',TWWA:'b',MSPD:'f',MXST:'f',SPRK:'f',
    M3VN:'i',M3FN:'i',M3CY:'i',M3CJ:'i',M3CX:'raw',M3DX:'raw',M3DI:'raw',M3CI:'raw',U3DM:'b',SIDS:'i',ISTO:'b',BMSK:'b',EBFC:'b',
    OFFI:'s',IMG1:'s',IMG2:'s',BULT:'b',BHHI:'f',IMGF:'s',SPRG:'f',LEFT:'f',TOPX:'f',RGHT:'f',BOTM:'f',GLAS:'f',PLMA:'s',BIMG:'s',BLIM:'s',SLOP:'f',SLPX:'f',GAVT:'f',TDFT:'f',GLES:'f',BLST:'f',ENES:'f',LZDI:'c',LIES:'f',SVOL:'f',
    STAN:'f',PIDN:'f',HSCT:'f',RBRH:'f',RBRW:'f',RUMA:'s',FSTR:'f',SWAG:'b',WRLD:'s',MATE:'raw',PHMA:'raw',CODE:'raw',DTEX:'s',ENVI:'s',BGIB:'s',
    TOPD:'b',SDRW:'b',ORIG:'i',GVTY:'f',FRCT:'f',RTRN:'f',DISP:'b',SHOW:'b',LCOL:'c',CAPM:'s',BASM:'s',SKMA:'s',RIMA:'s',RTHK:'f',RHGT:'f',RWDT:'f',ZOFF:'f',
    SIDE:'b',TLGT:'f',WLGT:'f',LTLT:'f',RTLT:'f',BWDH:'f',BHGT:'f',MTRL:'s',RMAT:'s',FHGT:'f',FALL:'f',LSTR:'f',EBNC:'f',RBNC:'f',ACEN:'f',IMGA:'s',IMGB:'s',
    FLDB:'f',DILT:'f',ALPH:'i',INNR:'f',FLDH:'f',OPAC:'i',ADDB:'b',DSPT:'b',FLIM:'s',RAMP:'i',WRLC:'i',PLAY:'i',LANS:'f',WIRE:'f',WRDI:'f',PPLM:'b',TMON:'b',SLGF:'f',FATH:'b',EBLD:'b',TMIN:'i',BPAT:'s',BINT:'i',TEXT:'s',FALP:'i',FHEI:'f',FLAX:'f',FLAY:'f',FROX:'f',FROY:'f',FROZ:'f',IMAB:'s',MOVA:'f',FVIS:'b',FILT:'i',FIAM:'i',AFRC:'f',SMAX:'f',SMIN:'f',SELA:'f',SVIS:'b',SSUP:'b',FALL:'f',BWTH:'f',INTN:'f',TRNS:'f',IDMD:'b',SHAD:'i'};
  function item(u8){
    const dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength),type=dv.getInt32(0,true),recs=records(u8,4),o={type:TYPES[type]||('T'+type),t:type,pts:dragPoints(recs),raw:{}};
    for(const r of recs){if(!r.data)continue;const k=F[r.tag];o.raw[r.tag]=r.data;
      try{if(k==='f')o[r.tag]=rd.f(r.data);else if(k==='i')o[r.tag]=rd.i(r.data);else if(k==='b')o[r.tag]=rd.b(r.data);else if(k==='s')o[r.tag]=rd.s(r.data);
        else if(k==='w')o[r.tag]=rd.w(r.data);else if(k==='v2')o[r.tag]=rd.fv(r.data,2);else if(k==='v3')o[r.tag]=rd.fv(r.data,3);else if(k==='c')o[r.tag]=rd.col(r.data)}catch(_){}}
    return o;
  }
  // a sound: its name, the file it came from, (its name again in lower case), then either a WAV's format block and its
  // samples, or the bytes of an MP3/OGG file as they were. The game gets a playable file either way.
  function sound(u8){const dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength),l1=new TextDecoder('latin1');let p=0;
    const str=()=>{const n=dv.getInt32(p,true);if(n<0||n>8192||p+4+n>u8.length)throw new Error('bad text');const t=l1.decode(u8.subarray(p+4,p+4+n));p+=4+n;return t};
    const name=str(),path=str();
    {const n=p+4<=u8.length?dv.getInt32(p,true):-1;if(n>0&&n<8192&&p+4+n<=u8.length&&l1.decode(u8.subarray(p+4,p+4+n)).toLowerCase()===name.toLowerCase())p+=4+n;else if(n===1&&u8[p+4]===0)p+=5}  /* the newest Visual Pinball (10.8.1) writes one blank byte there */
    const ext=((path.match(/\.(\w+)$/)||[])[1]||'wav').toLowerCase();
    if(ext==='wav'){const fmt=u8.subarray(p,p+16);p+=18;const n=dv.getInt32(p,true);p+=4;if(n<0||p+n>u8.length)throw new Error('bad sound data');
      const out=new Uint8Array(44+n),o=new DataView(out.buffer),tag=(at,t)=>{for(let i=0;i<4;i++)out[at+i]=t.charCodeAt(i)};
      tag(0,'RIFF');o.setUint32(4,36+n,true);tag(8,'WAVE');tag(12,'fmt ');o.setUint32(16,16,true);out.set(fmt,20);tag(36,'data');o.setUint32(40,n,true);out.set(u8.subarray(p,p+n),44);
      return {name,ext:'wav',data:out}}
    const n=dv.getInt32(p,true);p+=4;if(n<0||p+n>u8.length)throw new Error('bad sound data');return {name,ext,data:u8.slice(p,p+n)}}
  function lzwBits(d,pos,need){const out=new Uint8Array(need);let n=0,cs=9,nxt=258,buf=0,bits=0,avail=0,prev=null;
    const pre=new Int32Array(4096),suf=new Uint8Array(4096),len=new Int32Array(4096);for(let i=0;i<256;i++){pre[i]=-1;suf[i]=i;len[i]=1}
    const getb=()=>{if(avail===0){if(pos>=d.length)return -1;avail=d[pos++];if(avail===0)return -1}if(pos>=d.length)return -1;avail--;return d[pos++]};
    const first=c=>{while(pre[c]>=0)c=pre[c];return suf[c]};
    const emit=c=>{const L=len[c];let k=n+L-1;if(n+L>need){let cc=c,kk=k;while(cc>=0){if(kk<need)out[kk]=suf[cc];kk--;cc=pre[cc]}n=need;return}for(let cc=c;cc>=0;cc=pre[cc])out[k--]=suf[cc];n+=L};
    while(n<need){while(bits<cs){const b=getb();if(b<0)return n?out:null;buf|=b<<bits;bits+=8}
      const code=buf&((1<<cs)-1);buf>>>=cs;bits-=cs;
      if(code===256){cs=9;nxt=258;prev=null;continue}if(code===257)break;
      if(prev===null){emit(code);prev=code;continue}
      let ent;if(code<nxt){emit(code);ent=first(code)}else{ent=first(prev);if(nxt<4096){pre[nxt]=prev;suf[nxt]=ent;len[nxt]=len[prev]+1}emit(nxt);nxt++;if(nxt>=(1<<cs)&&cs<12)cs++;prev=code;continue}
      if(nxt<4096){pre[nxt]=prev;suf[nxt]=ent;len[nxt]=len[prev]+1;nxt++;if(nxt>=(1<<cs)&&cs<12)cs++}
      prev=code}
    return out}
  // pixels (BGRA, top row first) as a 32-bit .bmp file
  function bmp32(px,w,h){const sz=54+w*h*4,b=new Uint8Array(sz),v=new DataView(b.buffer);b[0]=66;b[1]=77;v.setUint32(2,sz,true);v.setUint32(10,54,true);v.setUint32(14,40,true);
    v.setInt32(18,w,true);v.setInt32(22,-h,true);v.setUint16(26,1,true);v.setUint16(28,32,true);v.setUint32(34,w*h*4,true);b.set(px.subarray(0,w*h*4),54);return b}
  // shot: reads the table's screenshot; a picture that is only a LINK is kept there (Young Frankenstein's playfield)
  function image(u8,shot){
    const recs=records(u8,0),o={};
    for(const r of recs){if(r.tag==='NAME')o.name=rd.s(r.data);else if(r.tag==='WDTH')o.w=rd.i(r.data);else if(r.tag==='HGHT')o.h=rd.i(r.data);else if(r.tag==='PATH')o.path=rd.s(r.data);
      else if(r.tag==='JPEG'&&r.sub){for(const q of r.sub)if(q.tag==='DATA')o.data=q.data;}
      else if(r.tag==='LINK'&&!o.data&&shot)o.data=shot()||undefined;
      else if(r.tag==='BITS')o.bits=true;else if(r.tag==='TRNS')o.trns=rd.i(r.data)}
    // an old-style picture (BITS): raw BGRA pixels packed with GIF-style LZW right after the tag; unpack it and keep it as a .bmp
    if(o.bits&&!o.data&&o.w>0&&o.h>0){let at=-1;for(let i=8;i+4<=u8.length;i++)if(u8[i]===66&&u8[i+1]===73&&u8[i+2]===84&&u8[i+3]===83){at=i+4;break}
      if(at>0){const px=lzwBits(u8,at,o.w*o.h*4);if(px){o.data=bmp32(px,o.w,o.h);o.mime='image/bmp'}}}
    if(o.data){const b=o.data;o.mime=b[0]===0x89&&b[1]===0x50?'image/png':b[0]===0xFF&&b[1]===0xD8?'image/jpeg':b[0]===0x42&&b[1]===0x4D?'image/bmp':b[0]===0x47?'image/gif':(b[0]===0x52&&b[8]===0x57)?'image/webp':(o.path||'').toLowerCase().endsWith('.exr')?'image/exr':(o.path||'').toLowerCase().endsWith('.hdr')?'image/hdr':'application/octet-stream'}
    return o;
  }
  // materials: array of fixed-size structs (name[32], base, glossy, clearcoat colours, wrap, metal, roughness, glossy lerp, edge, thickness, opacity, opacity active)
  function materials(d){
    const dv=new DataView(d.buffer,d.byteOffset,d.byteLength),out={};const SZ=76;
    for(let o=0;o+SZ<=d.length;o+=SZ){const name=td.decode(d.subarray(o,o+32)).replace(/\0.*$/,'');if(!name)continue;
      const c=v=>[(v&255)/255,((v>>8)&255)/255,((v>>16)&255)/255];
      out[name.toLowerCase()]={name,base:c(dv.getUint32(o+32,true)),glossy:c(dv.getUint32(o+36,true)),clearcoat:c(dv.getUint32(o+40,true)),wrap:dv.getFloat32(o+44,true),
        metal:dv.getUint8(o+48)!==0,rough:dv.getFloat32(o+52,true),edge:dv.getFloat32(o+60,true),opacity:dv.getFloat32(o+68,true),opActive:(dv.getUint8(o+72)&1)!==0}}
    return out;
  }
  async function inflate(u8,size){
    // zlib (deflate with header) via the browser / node decompressor
    if(typeof DecompressionStream!=='undefined'){const s=new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate'));return new Uint8Array(await new Response(s).arrayBuffer())}
    return new Uint8Array(require('zlib').inflateSync(Buffer.from(u8)));
  }
  async function mesh(it){
    const nv=it.M3VN,nf=it.M3FN;if(!nv||!nf)return null;
    let v=it.raw.M3DX,ix=it.raw.M3DI;
    try{if(!v&&it.raw.M3CX)v=await inflate(it.raw.M3CX);if(!ix&&it.raw.M3CI)ix=await inflate(it.raw.M3CI)}catch(e){return null}
    if(!v||!ix)return null;
    const vf=new Float32Array(v.slice(0,nv*32).buffer);
    const idx=nv>65535?new Uint32Array(ix.slice(0,nf*4).buffer):new Uint32Array(new Uint16Array(ix.slice(0,nf*2).buffer));
    return it.ADDB===true?weld(vf,idx):{v:vf,i:idx};
  }
  // the glow of a lamp on a part needs only places and picture positions: corners that differ in nothing else become one (Cyber Race: 12 million to 2.2 million)
  function weld(v,ix){const N=v.length/8;if(N<8)return {v,i:ix};const u=new Uint32Array(v.buffer,v.byteOffset,v.length);let S=16;while(S<N*1.5)S*=2;const H=new Int32Array(S).fill(-1),to=new Uint32Array(N);let k=0;
    for(let q=0;q<N;q++){const o=q*8;let h=Math.imul(u[o],0x9E3779B1);h^=h>>>15;h=Math.imul(h^u[o+1],0x9E3779B1);h^=h>>>15;h=Math.imul(h^u[o+2],0x9E3779B1);h^=h>>>15;h=Math.imul(h^u[o+6],0x9E3779B1);h^=h>>>15;h=Math.imul(h^u[o+7],0x9E3779B1);h=((h^h>>>15)>>>0)&(S-1);
      for(;;){const p=H[h];if(p<0){H[h]=k;to[q]=k;const z=k*8;if(z!==o)for(let j=0;j<8;j++)u[z+j]=u[o+j];k++;break}const z=p*8;if(u[z]===u[o]&&u[z+1]===u[o+1]&&u[z+2]===u[o+2]&&u[z+6]===u[o+6]&&u[z+7]===u[o+7]){to[q]=p;break}h=(h+1)&(S-1)}}
    if(k===N)return {v,i:ix};for(let q=0;q<ix.length;q++)ix[q]=to[ix[q]];return {v:v.slice(0,k*8),i:ix}}
  async function read(buf,log){
    log=log||(()=>{});
    const c=cfb(buf),T={items:[],images:{},info:{},mats:{}};
    const gd=c.read('GameStg/GameData');if(!gd)throw new Error('No GameData in this file');
    const g=records(gd,0);T.game={};T.cam=camera(g);
    for(const r of g){if(!r.data)continue;const k=F[r.tag];
      if(k==='f')T.game[r.tag]=rd.f(r.data);else if(k==='s')T.game[r.tag]=rd.s(r.data);else if(k==='i')T.game[r.tag]=rd.i(r.data);else if(k==='b')T.game[r.tag]=rd.b(r.data);else if(k==='c'&&r.data&&r.data.length>=4)T.game[r.tag]=rd.col(r.data);
      if(r.tag==='MATE')T.mats=materials(r.data);if(r.tag==='CODE')T.script=td.decode(r.data);
      if(r.tag==='SEDT')T.nItems=rd.i(r.data);if(r.tag==='SIMG')T.nImages=rd.i(r.data)}
    {const nm=g.find(r=>r.tag==='NAME'&&r.data);if(nm)try{T.name=rd.w(nm.data)}catch(_){}}
    const ver=c.read('GameStg/Version');T.version=ver?new DataView(ver.buffer,ver.byteOffset).getInt32(0,true):0;
    for(const k of ['TableName','AuthorName','AuthorEmail','AuthorWebSite','TableVersion','ReleaseDate','TableSaveDate','TableSaveRev','TableBlurb','TableDescription','TableRules']){const s=c.read('TableInfo/'+k);if(s)T.info[k]=tdw.decode(s).replace(/\0+$/,'')}
    for(let i=0;;i++){const s=c.read('GameStg/GameItem'+i);if(!s)break;try{const it=item(s);if(it.t===19){it.mesh=await mesh(it);for(const k in it.raw)if(/^M3[CD]/.test(k))delete it.raw[k];else if(it.raw[k]&&it.raw[k].buffer)it.raw[k]=it.raw[k].slice()/* so that the packed model behind it can go */}T.items.push(it)}catch(e){log('item '+i+': '+e.message)}}
    camFit(T.cam,T.items,T.game.BOTM||2000);
    T.collections=[];for(let i=0;;i++){const s=c.read('GameStg/Collection'+i);if(!s)break;try{const rs=records(s,0),col={name:'',items:[],events:true};
      for(const r of rs){if(!r.data)continue;if(r.tag==='NAME')col.name=rd.w(r.data);else if(r.tag==='ITEM')col.items.push(rd.w(r.data));else if(r.tag==='EVNT')col.events=rd.b(r.data)}T.collections.push(col)}catch(e){log('collection '+i+': '+e.message)}}
    for(let i=0;;i++){const s=c.read('GameStg/Image'+i);if(!s)break;try{const im=image(s,()=>{const p=c.read('TableInfo/Screenshot');return p&&p.length>100?p:null});if(im.name)T.images[im.name.toLowerCase()]=im}catch(e){log('image '+i+': '+e.message)}}
    T.sounds=[];for(let i=0;;i++){const s=c.read('GameStg/Sound'+i);if(!s)break;try{const sd=sound(s);if(sd.name&&sd.data.length)T.sounds.push(sd)}catch(e){log('sound '+i+': '+e.message)}}
    return T;
  }
  // the author's desktop camera. mode 1 (10.8 on): the player's eyes, measured from the bottom edge; 0: the older kind, the table fitted in the picture and then moved
  function camera(g){const o={},N={VSM0:1,ROTA:0,INCL:0,LAYB:0,FOVX:0,XLTX:0,XLTY:0,XLTZ:0,SCLX:0,SCLY:0,GLAS:0};for(const r of g)if(r.data&&r.data.length===4&&r.tag in N){const d=new DataView(r.data.buffer,r.data.byteOffset,4);o[r.tag]=N[r.tag]?d.getInt32(0,true):Math.round(d.getFloat32(0,true)*1e3)/1e3}
    return {m:o.VSM0||0,inc:o.INCL===undefined?43:o.INCL,fov:o.FOVX>1?o.FOVX:45,x:o.XLTX||0,y:o.XLTY||0,z:o.XLTZ||0,sx:o.SCLX>0?o.SCLX:1,sy:o.SCLY>0?o.SCLY:1,gl:o.GLAS>0?o.GLAS:210}}
  // the older camera stands back until every part is in the picture, those beside the playfield too: how far they reach above (m1) and below (m2) the middle, seen at its angle (measured on four authors' screenshots)
  function camFit(cm,items,B){if(cm.m===1)return cm;const D=Math.PI/180,s=Math.sin(cm.inc*D),c=Math.cos(cm.inc*D),t=Math.tan(cm.fov*D/2);let m1=-1e9,m2=-1e9;const add=(y,h)=>{const a=(B-y)*s-h*c,b=(B-y)*c+h*s;m1=Math.max(m1,b-t*a);m2=Math.max(m2,-b-t*a)};
    for(const y of [0,B])for(const h of [0,cm.gl])add(y,h);
    for(const it of items)if((it.type==='Wall'||it.type==='Ramp')&&it.pts&&it.VSBL!==false)for(const p of it.pts)if(p.y>-600&&p.y<B+600)for(const h of [it.HTBT||0,it.HTTP||0])if(h<900)add(p.y,h);
    cm.m1=Math.round(m1);cm.m2=Math.round(m2);return cm}
  function cameraOf(buf){const c=cfb(buf),g=records(c.read('GameStg/GameData'),0),L=[];let B=2000;for(const r of g)if(r.tag==='BOTM'&&r.data)B=rd.f(r.data);for(let i=0;;i++){const s=c.read('GameStg/GameItem'+i);if(!s)break;try{L.push(item(s))}catch(_){}}return camFit(camera(g),L,B)}
  // only what tells one version of a table from another: its author's notes, its script and the names of its parts
  function notes(buf){const c=cfb(buf),gd=c.read('GameStg/GameData');if(!gd)throw new Error('No GameData in this file');const o={info:{},script:'',parts:[]};
    for(const r of records(gd,0))if(r.tag==='CODE'&&r.data)o.script=td.decode(r.data);
    for(const k of ['TableVersion','ReleaseDate','TableDescription','TableRules']){const s=c.read('TableInfo/'+k);if(s)o.info[k]=tdw.decode(s).replace(/\0+$/,'')}
    for(let i=0;;i++){const s=c.read('GameStg/GameItem'+i);if(!s)break;try{o.parts.push(String(item(s).NAME||''))}catch(_){}}return o}
  return {read,notes,cameraOf,cfb,records,TYPES,F};
})();
