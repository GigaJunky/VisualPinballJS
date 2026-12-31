// ---------------------------------------------------------------- shapes
const VPXK=0.00054;                       // metres per Visual Pinball unit (ball radius 25 units)
function earcut(P){
  const n=P.length;if(n<3)return [];let idx=[...Array(n).keys()],ar=0;
  for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n];ar+=a[0]*b[1]-b[0]*a[1]}if(ar<0)idx.reverse();
  const cr=(a,b,c)=>(P[b][0]-P[a][0])*(P[c][1]-P[a][1])-(P[b][1]-P[a][1])*(P[c][0]-P[a][0]);
  const out=[];let guard=0;
  while(idx.length>3&&guard++<20000){let found=false;
    for(let i=0;i<idx.length;i++){const a=idx[(i+idx.length-1)%idx.length],b=idx[i],c=idx[(i+1)%idx.length];
      if(cr(a,b,c)<=1e-14)continue;let ok=true;
      for(const j of idx){if(j===a||j===b||j===c)continue;if(cr(a,b,j)>=0&&cr(b,c,j)>=0&&cr(c,a,j)>=0){ok=false;break}}
      if(ok){out.push([a,b,c]);idx.splice(i,1);found=true;break}}
    if(!found){  /* an outline that touches or crosses itself (Star Wars' apron, with a slot cut into it along its own edge): leave out corners that make no area, then cut the ear with the fewest points really inside it */
      const m=idx.length,ep=Math.abs(ar)*1e-5;let best=-1,bn=1e9,ba=0,fl=-1;for(let i=0;i<m;i++){const a=idx[(i+m-1)%m],b=idx[i],c=idx[(i+1)%m],s=cr(a,b,c);if(Math.abs(s)<=1e-14){fl=i;break}if(s<0)continue;let k=0;for(const j of idx)if(j!==a&&j!==b&&j!==c&&cr(a,b,j)>ep&&cr(b,c,j)>ep&&cr(c,a,j)>ep)k++;if(k<bn||k===bn&&s<ba){bn=k;ba=s;best=i}}
      if(fl>=0){idx.splice(fl,1);continue}if(best<0)break;out.push([idx[(best+m-1)%m],idx[best],idx[(best+1)%m]]);idx.splice(best,1)}}
  if(idx.length===3)out.push(idx);return out;
}
function vpSpline(pts,closed){
  // Visual Pinball's curve: a centripetal (non-uniform) Catmull-Rom through the points; a point that is not smooth is a sharp corner, so it does not bend its neighbours' curves
  const n=pts.length,out=[];if(n<2)return pts.map(p=>[p.x,p.y,p.z]);
  const P=i=>pts[closed?((i%n)+n)%n:clamp(i,0,n-1)],segs=closed?n:n-1;
  const coef=(x0,x1,x2,x3,d0,d1,d2)=>{const t1=((x1-x0)/d0-(x2-x0)/(d0+d1)+(x2-x1)/d1)*d1,t2=((x2-x1)/d1-(x3-x1)/(d1+d2)+(x3-x2)/d2)*d1;return [x1,t1,-3*x1+3*x2-2*t1-t2,2*x1-2*x2+t1+t2]};
  const ev=(c,t)=>c[0]+t*(c[1]+t*(c[2]+t*c[3]));
  for(let i=0;i<segs;i++){const p1=P(i),p2=P(i+1);let p0=P(i-1),p3=P(i+2);
    if(!closed&&i===0)p0=p1;if(!closed&&i===segs-1)p3=p2;
    if(!p1.smooth)p0=p1;if(!p2.smooth)p3=p2;
    const sm=p1.smooth||p2.smooth;
    const steps=sm?Math.max(2,Math.min(24,Math.ceil(Math.hypot(p2.x-p1.x,p2.y-p1.y)/10))):1;
    if(!sm){out.push([p1.x,p1.y,p1.z]);continue}
    const L=(a,b)=>Math.sqrt(Math.hypot(b.x-a.x,b.y-a.y,(b.z||0)-(a.z||0)));
    let d1=L(p1,p2);if(d1<1e-4)d1=1;let d0=L(p0,p1);if(d0<1e-4)d0=d1;let d2=L(p2,p3);if(d2<1e-4)d2=d1;
    const cx=coef(p0.x,p1.x,p2.x,p3.x,d0,d1,d2),cy=coef(p0.y,p1.y,p2.y,p3.y,d0,d1,d2),cz=coef(p0.z||0,p1.z||0,p2.z||0,p3.z||0,d0,d1,d2);
    for(let k=0;k<steps;k++){const t=k/steps;out.push([ev(cx,t),ev(cy,t),ev(cz,t)])}}
  if(!closed){const q=pts[n-1];out.push([q.x,q.y,q.z])}
  return out;
}
function tubeGeo(g,pts,r,c,m,closed,sides){
  sides=sides||8;const n=pts.length,cnt=closed?n:n-1;
  for(let i=0;i<cnt;i++){const a=pts[i],b=pts[(i+1)%n],d=V3.norm(V3.sub(b,a));if(!isFinite(d[0]))continue;const u=Math.abs(d[2])<0.9?[0,0,1]:[1,0,0];
    const x=V3.norm(V3.cross(d,u)),y=V3.cross(x,d);
    for(let k=0;k<sides;k++){const t0=k/sides*Math.PI*2,t1=(k+1)/sides*Math.PI*2,o0=V3.add(V3.mul(x,Math.cos(t0)),V3.mul(y,Math.sin(t0))),o1=V3.add(V3.mul(x,Math.cos(t1)),V3.mul(y,Math.sin(t1)));
      const s0=g.mark;g.V(V3.add(a,V3.mul(o0,r)),o0,c,null,m);g.V(V3.add(b,V3.mul(o0,r)),o0,c,null,m);g.V(V3.add(b,V3.mul(o1,r)),o1,c,null,m);g.V(V3.add(a,V3.mul(o1,r)),o1,c,null,m);
      g.T(s0,s0+1,s0+2);g.T(s0,s0+2,s0+3)}}
}
function vpMatrix(it){
  const r=k=>(it['RTV'+k]||0)*Math.PI/180,sz=it.VSIZ||[1,1,1],pos=it.VPOS||[0,0,0];
  // Visual Pinball's order: scale, then the extra translation, then rotate Z, Y, X, then the object rotation Z, Y, X, then place it
  let m=M4.sc(sz[0],sz[1],sz[2]);
  m=M4.mul(M4.tr(it.RTV3||0,it.RTV4||0,it.RTV5||0),m);
  m=M4.mul(M4.rz(r(2)),m);m=M4.mul(M4.ry(r(1)),m);m=M4.mul(M4.rx(r(0)),m);
  m=M4.mul(M4.rz(r(8)),m);m=M4.mul(M4.ry(r(7)),m);m=M4.mul(M4.rx(r(6)),m);
  return M4.mul(M4.tr(pos[0],pos[1],pos[2]),m);
}

// ---------------------------------------------------------------- glTF binary (.glb) writer
// table frame (x right, y up the playfield, z up) -> glTF (y up): (x, z, -y)
function glb(geo,imageUri,lean){
  if(lean){  /* a glow: only places, picture positions and triangles, straight into the file */
    const nv=geo.n/14,v=geo.v,nx=geo.ix.length,small=nv<65536,L=[nv*12,nv*8,nx*(small?2:4)],mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9],off=(L[0]+L[1]+L[2]+3)&~3;
    for(let i=0;i<nv;i++){const o=i*14,p=[v[o],v[o+2],-v[o+1]];for(let j=0;j<3;j++){if(p[j]<mn[j])mn[j]=p[j];if(p[j]>mx[j])mx[j]=p[j]}}
    const J={asset:{version:'2.0',generator:'VisualPinballJS table tool '+TOOL_VERSION},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0}],meshes:[{primitives:[{attributes:{POSITION:0,TEXCOORD_0:1},indices:2}]}],buffers:[{byteLength:off}],
      bufferViews:[{buffer:0,byteOffset:0,byteLength:L[0],target:34962},{buffer:0,byteOffset:L[0],byteLength:L[1],target:34962},{buffer:0,byteOffset:L[0]+L[1],byteLength:L[2],target:34963}],
      accessors:[{bufferView:0,componentType:5126,count:nv,type:'VEC3',min:mn,max:mx},{bufferView:1,componentType:5126,count:nv,type:'VEC2'},{bufferView:2,componentType:small?5123:5125,count:nx,type:'SCALAR'}]};
    const js=new TextEncoder().encode(JSON.stringify(J)),jl=(js.length+3)&~3,out=new Uint8Array(28+jl+off),dv=new DataView(out.buffer),B=28+jl;out.fill(32,20,20+jl);out.set(js,20);
    dv.setUint32(0,0x46546C67,true);dv.setUint32(4,2,true);dv.setUint32(8,out.length,true);dv.setUint32(12,jl,true);dv.setUint32(16,0x4E4F534A,true);dv.setUint32(20+jl,off,true);dv.setUint32(24+jl,0x004E4942,true);
    const P=new Float32Array(out.buffer,B,nv*3),T=new Float32Array(out.buffer,B+L[0],nv*2);for(let i=0;i<nv;i++){const o=i*14;P[i*3]=v[o];P[i*3+1]=v[o+2];P[i*3+2]=-v[o+1];T[i*2]=v[o+9];T[i*2+1]=1-v[o+10]}
    new (small?Uint16Array:Uint32Array)(out.buffer,B+L[0]+L[1],nx).set(geo.ix);return out}
  const nv=geo.v.length/14,v=geo.v,pos=new Float32Array(nv*3),nor=new Float32Array(nv*3),col=new Float32Array(nv*3),uv=new Float32Array(nv*2),mat=new Float32Array(nv*3);
  const mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];
  for(let i=0;i<nv;i++){const o=i*14,p=[v[o],v[o+2],-v[o+1]];pos.set(p,i*3);for(let j=0;j<3;j++){mn[j]=Math.min(mn[j],p[j]);mx[j]=Math.max(mx[j],p[j])}
    nor.set([v[o+3],v[o+5],-v[o+4]],i*3);col.set([v[o+6],v[o+7],v[o+8]],i*3);uv.set([v[o+9],1-v[o+10]],i*2);mat.set([v[o+11],v[o+12],v[o+13]],i*3)}
  const idx=new Uint32Array(geo.ix);
  const parts=[pos,nor,col,uv,mat,idx],views=[],acc=[];let off=0;
  parts.forEach((a,i)=>{views.push({buffer:0,byteOffset:off,byteLength:a.byteLength,...(i<5?{target:34962}:{target:34963})});off+=a.byteLength;off=(off+3)&~3});
  const A=(view,count,type,ct,extra)=>acc.push({bufferView:view,componentType:ct,count,type,...extra});
  A(0,nv,'VEC3',5126,{min:mn,max:mx});A(1,nv,'VEC3',5126);A(2,nv,'VEC3',5126);A(3,nv,'VEC2',5126);A(4,nv,'VEC3',5126);A(5,idx.length,'SCALAR',5125);
  const J={asset:{version:'2.0',generator:'VisualPinballJS table tool '+TOOL_VERSION},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0}],
    meshes:[{primitives:[{attributes:{POSITION:0,NORMAL:1,COLOR_0:2,TEXCOORD_0:3,_PJS_MATERIAL:4},indices:5,material:0}]}],
    materials:[{doubleSided:true,pbrMetallicRoughness:{baseColorFactor:[1,1,1,1],metallicFactor:0,roughnessFactor:0.5,...(imageUri?{baseColorTexture:{index:0}}:{})},...(imageUri?{alphaMode:'MASK',alphaCutoff:0.4}:{})}],
    buffers:[{byteLength:off}],bufferViews:views,accessors:acc};
  if(imageUri){J.textures=[{source:0}];J.images=[{uri:'../'+imageUri}]}
  const bin=new Uint8Array(off);let o2=0;parts.forEach(a=>{bin.set(new Uint8Array(a.buffer,a.byteOffset,a.byteLength),o2);o2+=a.byteLength;o2=(o2+3)&~3});
  let js=new TextEncoder().encode(JSON.stringify(J));const jl=(js.length+3)&~3;const jsp=new Uint8Array(jl).fill(32);jsp.set(js);
  const out=new Uint8Array(12+8+jl+8+bin.length),dv=new DataView(out.buffer);
  dv.setUint32(0,0x46546C67,true);dv.setUint32(4,2,true);dv.setUint32(8,out.length,true);
  dv.setUint32(12,jl,true);dv.setUint32(16,0x4E4F534A,true);out.set(jsp,20);
  dv.setUint32(20+jl,bin.length,true);dv.setUint32(24+jl,0x004E4942,true);out.set(bin,28+jl);
  return out;
}

