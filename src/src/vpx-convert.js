// ---------------------------------------------------------------- .vpx -> pack
const safe=s=>(s||'x').replace(/[^\w\- .()]+/g,'_').trim().slice(0,60)||'x';
  // An old table can wear one picture laid over the whole screen (a backglass decal covering old Visual Pinball's fixed 1000 x 750 view): playfield, walls, apron and backglass all painted in, lined up with the table underneath (Snow White).
  // Find that camera, then use the picture as a slide projector: oldView returns where any point of the table shows in the picture, and the playfield seen from straight above.
  function oldView(items,g0,outline,px,pw,ph){
    const L0=g0.LEFT||0,R0=g0.RGHT||1000,T0=g0.TOPX||0,B0=g0.BOTM||2000,cx=(L0+R0)/2,inc=(g0.INCL===undefined?43:g0.INCL)*Math.PI/180,tf=Math.tan(((g0.FOVX||45)*Math.PI/180)/2),f=375/tf,gl=g0.GLAS||210;
    const walls=items.filter(w=>w.type==='Wall'&&(w.pts||[]).length>=3&&(w.VSBL!==false||w.SVBL!==false)).map(w=>({w,out:!!w.outerWall,Q:outline(w.pts),t:w.HTTP===undefined?50:w.HTTP,b:w.HTBT||0}));
    // Visual Pinball stood its camera just far enough back for everything to fit top and bottom
    const V=[];for(const x of [L0,R0])for(const y of [T0,B0])for(const z of [0,gl])V.push([x,y,z]);for(const o of walls)for(const q of o.Q){V.push([q[0],q[1],o.b]);V.push([q[0],q[1],o.t])}
    const fit=th=>{const c=Math.cos(th),s=Math.sin(th);let A=-1e9,B=-1e9,X=-1e9;for(const [x,y,z] of V){const Y=y*c-z*s,q=y*s+z*c;A=Math.max(A,-Y+tf*q);B=Math.max(B,Y+tf*q);X=Math.max(X,Math.abs(x-cx)/(tf*4/3)+q)}return [th,Math.max(X,(A+B)/(2*tf)),(B-A)/2,0]};
    const at=(q,x,y,z)=>{const c=Math.cos(q[0]),s=Math.sin(q[0]),w=q[1]-(y*s+z*c);return [500+f*(x-cx-q[3])/w,375+f*(y*c-z*s-q[2])/w]};
    // fine-tune: slide the walls' outlines until they lie on the picture's edges
    const sx=pw/1000,sy=ph/750,N=pw*ph,lum=new Float32Array(N);for(let i=0;i<N;i++)lum[i]=px[i*4]*0.3+px[i*4+1]*0.59+px[i*4+2]*0.11;
    const blur=(a,r)=>{const o=new Float32Array(N),t=new Float32Array(N),n=2*r+1;for(let p=0;p<2;p++){for(let y=0;y<ph;y++){let s=0;const k=y*pw;for(let x=-r;x<=r;x++)s+=a[k+Math.max(0,Math.min(pw-1,x))];for(let x=0;x<pw;x++){t[k+x]=s/n;s+=a[k+Math.min(pw-1,x+r+1)]-a[k+Math.max(0,x-r)]}}
      for(let x=0;x<pw;x++){let s=0;for(let y=-r;y<=r;y++)s+=t[Math.max(0,Math.min(ph-1,y))*pw+x];for(let y=0;y<ph;y++){o[y*pw+x]=s/n;s+=t[Math.min(ph-1,y+r+1)*pw+x]-t[Math.max(0,y-r)*pw+x]}}a=o.slice()}return o};
    const lb=blur(lum,1),gr=new Float32Array(N);for(let y=1;y<ph-1;y++)for(let x=1;x<pw-1;x++){const i=y*pw+x;gr[i]=Math.min(28,Math.hypot(lb[i+1]-lb[i-1],lb[i+pw]-lb[i-pw]))}
    const G1=blur(gr,5),G2=blur(gr,2),S=[];for(const o of walls){if((o.w.VSBL===false&&!o.out)||o.t>=gl+5)continue;const Q=o.Q;for(let i=0;i<Q.length;i++){const a=Q[i],b=Q[(i+1)%Q.length],n=Math.max(1,Math.round(Math.hypot(a[0]-b[0],a[1]-b[1])/22));for(let j=0;j<n;j++){const y=a[1]+(b[1]-a[1])*j/n;if(y>T0-50&&y<B0+50)S.push(a[0]+(b[0]-a[0])*j/n,y,o.t)}}}
    let seed=12345;const rnd=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff},nrm=()=>(rnd()+rnd()+rnd()+rnd()-2)*1.7;
    const q0=fit(inc),lim=[0.12,q0[1]*0.1,B0*0.07,R0*0.025],score=(q,G)=>{const c=Math.cos(q[0]),s=Math.sin(q[0]);let t=0;for(let i=0;i<S.length;i+=3){const w=q[1]-(S[i+1]*s+S[i+2]*c),x=((500+f*(S[i]-cx-q[3])/w)*sx)|0,y=((375+f*(S[i+1]*c-S[i+2]*s-q[2])/w)*sy)|0;if(x>=0&&y>=0&&x<pw&&y<ph)t+=G[y*pw+x]}return t/(S.length/3)};
    let best=q0,bs=S.length>300?-1:1e9;if(S.length>300)for(const add of [-0.05,-0.017,0,0.017,0.05]){let q=fit(inc+add);for(const [G,k] of [[G1,1],[G2,0.35]]){let b=score(q,G);for(let it=0;it<1100;it++){const m=k*(it<500?1:0.3),n=[q[0]+nrm()*0.03*m,q[1]+nrm()*120*m,q[2]+nrm()*60*m,q[3]+nrm()*10*m];if(n.some((v,i)=>Math.abs(v-q0[i])>lim[i]))continue;const v=score(n,G);if(v>b){b=v;q=n}}if(G===G2&&b>bs){bs=b;best=q}}}
    const P=(x,y,z)=>at(best,x,y,z);
    // the playfield from above; what stood in front of it (walls, ramps) is left out and filled in from around it
    const mask=new Uint8Array(N),poly=pts=>{let y0=1e9,y1=-1e9;for(const p of pts){y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1])}for(let y=Math.max(0,Math.floor(y0));y<=Math.min(ph-1,Math.ceil(y1));y++){const xs=[];for(let i=0,j=pts.length-1;i<pts.length;j=i++){const a=pts[i],b=pts[j];if((a[1]>y+0.5)!==(b[1]>y+0.5))xs.push(a[0]+(y+0.5-a[1])*(b[0]-a[0])/(b[1]-a[1]))}xs.sort((a,b)=>a-b);for(let i=0;i+1<xs.length;i+=2)for(let x=Math.max(0,Math.floor(xs[i]-1));x<=Math.min(pw-1,Math.ceil(xs[i+1]+1));x++)mask[y*pw+x]=1}};
    const s2=(x,y,z)=>{const v=P(x,y,z);return [v[0]*sx,v[1]*sy]};
    for(const o of walls){if(o.t<4||o.out)continue;const Q=o.Q;if(o.w.VSBL!==false)poly(Q.map(q=>s2(q[0],q[1],o.t)));if(o.w.SVBL!==false)for(let i=0;i<Q.length;i++){const a=Q[i],b=Q[(i+1)%Q.length];poly([s2(a[0],a[1],o.b),s2(b[0],b[1],o.b),s2(b[0],b[1],o.t),s2(a[0],a[1],o.t)])}}
    for(const r of items){if(r.type!=='Ramp'||(r.pts||[]).length<2)continue;const Q=outline(r.pts,true),n=Q.length,wb=(r.WDBT||75)/2,wt=(r.WDTP||60)/2;for(let i=1;i<n;i++){const a=Q[i-1],b=Q[i],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l,ny=(b[0]-a[0])/l,za=(r.HTBT||0)+((r.HTTP||0)-(r.HTBT||0))*(i-1)/n,zb=(r.HTBT||0)+((r.HTTP||0)-(r.HTBT||0))*i/n,w=wb+(wt-wb)*i/n;
      for(const h of [0,40])poly([s2(a[0]+nx*w,a[1]+ny*w,za+h),s2(b[0]+nx*w,b[1]+ny*w,zb+h),s2(b[0]-nx*w,b[1]-ny*w,zb+h),s2(a[0]-nx*w,a[1]-ny*w,za+h)])}}
    // an outer wall (Inner off): all outside its line is a raised border, its top as high as the wall
    const rim=walls.filter(o=>o.out).sort((a,b)=>b.Q.length-a.Q.length)[0],inside=(x,y)=>{const Q=rim.Q;let r=false;for(let i=0,j=Q.length-1;i<Q.length;j=i++)if(((Q[i][1]>y)!==(Q[j][1]>y))&&x<(Q[j][0]-Q[i][0])*(y-Q[i][1])/(Q[j][1]-Q[i][1])+Q[i][0])r=!r;return r},
      back=(u,v,z)=>{const c=Math.cos(best[0]),s=Math.sin(best[0]),b=(v-375)/f,y=(b*(best[1]-z*c)+z*s+best[2])/(c+b*s),w=best[1]-(y*s+z*c);return [(u-500)/f*w+cx+best[3],y]};
    const OW=1024,OH=Math.min(2048,Math.round(OW*(B0-T0)/(R0-L0))),out=new Uint8ClampedArray(OW*OH*4),have=new Uint8Array(OW*OH);
    for(let j=0;j<OH;j++)for(let i=0;i<OW;i++){const X0=L0+(i+0.5)/OW*(R0-L0),Y0=T0+(j+0.5)/OH*(B0-T0),inn=!rim||inside(X0,Y0);if(rim&&inn){const g=P(X0,Y0,0),q=back(g[0],g[1],rim.t);if(!inside(q[0],q[1]))continue}const v=s2(X0,Y0,inn?0:rim.t),x=v[0]-0.5,y=v[1]-0.5,x0=Math.floor(x),y0=Math.floor(y),k=(j*OW+i)*4;if(x0<0||y0<0||x0>=pw-1||y0>=ph-1)continue;const p=(y0*pw+x0)*4,fx=x-x0,fy=y-y0;
      if(mask[y0*pw+x0]||mask[(y0+1)*pw+x0+1])continue;have[j*OW+i]=1;for(let c=0;c<3;c++)out[k+c]=(px[p+c]*(1-fx)+px[p+4+c]*fx)*(1-fy)+(px[p+pw*4+c]*(1-fx)+px[p+pw*4+4+c]*fx)*fy}
    // fill the gaps: average down until every gap is covered, then back up
    const lev=[{w:OW,h:OH,d:Float32Array.from(out),a:Float32Array.from(have)}];while(lev[lev.length-1].w>2&&lev[lev.length-1].h>2){const s=lev[lev.length-1],w=s.w>>1,h=s.h>>1,d=new Float32Array(w*h*4),a=new Float32Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){let n=0;const k=y*w+x;for(const [ox,oy] of [[0,0],[1,0],[0,1],[1,1]]){const m=(y*2+oy)*s.w+x*2+ox;if(s.a[m]){n++;for(let c=0;c<3;c++)d[k*4+c]+=s.d[m*4+c]}}if(n){a[k]=1;for(let c=0;c<3;c++)d[k*4+c]/=n}}lev.push({w,h,d,a})}
    for(let l=lev.length-2;l>=0;l--){const s=lev[l],u=lev[l+1];for(let y=0;y<s.h;y++)for(let x=0;x<s.w;x++){const k=y*s.w+x;if(s.a[k])continue;const ux=Math.min(u.w-1,x>>1),uy=Math.min(u.h-1,y>>1),x2=Math.max(0,Math.min(u.w-1,ux+(x&1?1:-1))),y2=Math.max(0,Math.min(u.h-1,uy+(y&1?1:-1)));for(let c=0;c<3;c++)s.d[k*4+c]=u.d[(uy*u.w+ux)*4+c]*0.5625+u.d[(uy*u.w+x2)*4+c]*0.1875+u.d[(y2*u.w+ux)*4+c]*0.1875+u.d[(y2*u.w+x2)*4+c]*0.0625;}
      for(let k=0;k<s.a.length;k++)s.a[k]=1}
    const D=lev[0].d;for(let k=0;k<OW*OH;k++){for(let c=0;c<3;c++)out[k*4+c]=D[k*4+c];out[k*4+3]=255}
    return {at:P,eye:best,score:bs,pf:{w:OW,h:OH,px:out}}}
// OpenEXR pictures with DWAA / DWAB, ZIP or no compression (own code, from the file format's description), at half size: the glow pictures of tables with baked lighting.
// Returns {w,h,px} with px = RGBA bytes, gamma-encoded. The size comes straight out of the 8 x 8 blocks: N = 4: half size (their low 4 x 4 frequencies), N = 2: a quarter (a phone or headset uses no more).
const GLOWMAX=64,GLOWG=3.2;  // the glow pictures hold light far brighter than white (the bulb in a lit dome): they are kept with this as their brightest and a steeper curve, so their dark parts stay smooth; the drawing makes up for both (glowTint, uGm)
async function exrHalf(u8,top,N){top=top||1;N=N||4;const SH=N===4?1:2,ST=1<<SH;const gm=top>1?GLOWG:2.2;
  const dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength);if(dv.getUint32(0,true)!==20000630)throw new Error('not an EXR picture');
  let p=8;const cstr=()=>{let s='';while(u8[p])s+=String.fromCharCode(u8[p++]);p++;return s};const A={};
  while(u8[p]){const n=cstr(),t=cstr(),z=dv.getInt32(p,true);p+=4;A[n]={t,p,z};p+=z}p++;
  const ch=[];{let q=A.channels.p;while(u8[q]){let s='';while(u8[q])s+=String.fromCharCode(u8[q++]);q++;ch.push({n:s,type:dv.getInt32(q,true)});q+=16}}
  const cmp=u8[A.compression.p],w0=A.dataWindow.p,W=dv.getInt32(w0+8,true)-dv.getInt32(w0,true)+1,H=dv.getInt32(w0+12,true)-dv.getInt32(w0+4,true)+1,y00=dv.getInt32(w0+4,true);
  const LN={0:1,2:1,3:16,8:32,9:256}[cmp];if(!LN)throw new Error('EXR compression '+cmp+' is not supported');if(ch.some(c=>c.type!==1&&c.type!==2))throw new Error('EXR pixel type is not supported');
  const nb=Math.ceil(H/LN),w=W>>SH,h=H>>SH,px=new Uint8ClampedArray(w*h*4);for(let i=3;i<px.length;i+=4)px[i]=255;
  const H2F=exrHalf.t||(exrHalf.t=(()=>{const f=new Float32Array(65536);for(let i=0;i<65536;i++){const e=(i>>10)&31,m=i&1023,s=i&32768?-1:1;f[i]=e===0?s*m*Math.pow(2,-24):e===31?0:s*(1+m/1024)*Math.pow(2,e-15)}return f})());
  const zl=async d=>new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
  const unpred=d=>{for(let i=1;i<d.length;i++)d[i]=(d[i-1]+d[i]-128)&255;const o=new Uint8Array(d.length),m=(d.length+1)>>1;for(let i=0,a=0,b=m;i<d.length;){o[i++]=d[a++];if(i<d.length)o[i++]=d[b++]}return o};
  const enc=v=>v<=0?0:v>=top?255:Math.pow(v/top,1/gm)*255;
  const eH=new Uint8Array(65536);if(cmp<4)for(let i=0;i<65536;i++)eH[i]=Math.round(enc(H2F[i]));
  const LV=1+Math.log(top)/Math.log(9.02501329156),LK=65535/LV,LT=new Uint8Array(65536);if(cmp>=4)for(let i=0;i<65536;i++)LT[i]=Math.round(Math.min(255,lu0((i+0.5)/LK)));const lu=v=>v<=0?0:v>=LV?255:LT[v*LK|0];  /* worked out beforehand: this is asked for every point of the picture */
  const ci=n=>({R:0,G:1,B:2})[n.split('.').pop()];
  const one=async b=>{let q=Number(dv.getBigUint64(p+b*8,true));const y0=dv.getInt32(q,true)-y00,size=dv.getInt32(q+4,true);q+=8;const D=u8.subarray(q,q+size),rows=Math.min(LN,H-y0);
    if(cmp<4){let raw=D;const cb=ch.map(c=>c.type===2?4:2),rb=cb.reduce((a,c)=>a+c,0)*W,want=rows*rb;if(cmp>0&&size<want)raw=unpred(await zl(D));
      const rv=new DataView(raw.buffer,raw.byteOffset);for(let r=0;r<rows;r++){const y=y0+r;if(y&(ST-1)||(y>>SH)>=h)continue;let at=r*rb;ch.forEach((c,k)=>{const o=ci(c.n),a0=at;at+=cb[k]*W;if(o===undefined)return;const Q=(y>>SH)*w;if(cb[k]===4)for(let x=0;x<w;x++)px[(Q+x)*4+o]=enc(rv.getFloat32(a0+x*ST*4,true));else for(let x=0;x<w;x++)px[(Q+x)*4+o]=eH[rv.getUint16(a0+x*ST*2,true)]})}return}
    const d=new DataView(D.buffer,D.byteOffset,D.byteLength),I=i=>Number(d.getBigUint64(i*8,true)),[ver,uU,uC,aC,dC,rC,rU,rR,nA,nD,aM]=[0,1,2,3,4,5,6,7,8,9,10].map(I);let o=88;
    const rules=[];if(ver>=2){const rs=d.getUint16(o,true),e=o+rs;o+=2;while(o<e){let s='';while(D[o])s+=String.fromCharCode(D[o++]);o++;rules.push({s,v:D[o],t:D[o+1]});o+=2}}
    else for(const n of ['R','G','B'])for(const t of [1,2])rules.push({s:n,v:((({R:0,G:1,B:2})[n]+1)<<4)|(1<<2),t});
    o+=uC;const ac=aC?(aM===0?huf(D.subarray(o,o+aC),nA):(x=>new Uint16Array(x.buffer,0,x.length>>1))(await zl(D.subarray(o,o+aC)))):new Uint16Array(0);o+=aC;
    const dcb=dC?unpred(await zl(D.subarray(o,o+dC))):new Uint8Array(0),dc=new Uint16Array(dcb.buffer,0,dcb.length>>1);
    // which channels are packed as frequencies, and which three go together as brightness and colour
    const L=[];for(const c of ch){const sfx=c.n.split('.').pop(),r=rules.find(r=>r.s===sfx&&r.t===c.type);if(r&&((r.v>>2)&3)===1)L.push({c,csc:(r.v>>4)-1,o:ci(c.n)})}
    const tri=[0,1,2].map(i=>L.find(l=>l.csc===i)),groups=[];if(tri.every(Boolean))groups.push(tri);for(const l of L)if(!(tri.every(Boolean)&&tri.includes(l)))groups.push([l]);
    const bx=Math.ceil(W/8),by=Math.ceil(rows/8);let ap=0,dp=0;
    const NN=N*N;for(const g of groups){const n=g.length,F=new Float32Array(NN),S=g.map(()=>new Float32Array(NN)),S0=S[0],S1=S[1],S2=S[2];
      for(let j=0;j<by;j++){const Y0=((y0+j*8)>>SH);for(let i=0;i<bx;i++){
        for(let k=0;k<n;k++){F.fill(0);F[0]=H2F[dc[dp+k*bx*by+j*bx+i]];let z=1,any=false;while(z<64){const v=ac[ap++];if(v===0xff00||v===undefined)break;if((v>>8)===255){z+=v&255;continue}const t=ZZ[z++];if(t>=0){F[t]=H2F[v];any=true}}
          idct4(F,S[k],any)}
        const X0=i*N;
        for(let r=0;r<N;r++){const Y=Y0+r;if(Y>=h)break;for(let c=0;c<N;c++){const X=X0+c;if(X>=w)break;const at=(Y*w+X)*4,s=r*N+c;
          if(n===3){const y=S0[s],cb=S1[s],cr=S2[s];px[at]=lu(y+1.5747*cr);px[at+1]=lu(y-0.1873*cb-0.4682*cr);px[at+2]=lu(y+1.8556*cb)}
          else if(g[0].o!==undefined)px[at+g[0].o]=lu(S0[s])}}}}
      dp+=n*bx*by}};
  // the stored values are "perceptual": up to 1 they are already the value ^ (1/2.2)
  function lu0(v){if(v<=0)return 0;const l=v<=1?Math.pow(v,2.2):Math.pow(9.02501329156,v-1);return l>=top?255:Math.pow(l/top,1/gm)*255}
  // zigzag order -> place in the low 4 x 4 (or -1)
  const ZZ=(()=>{const o=[];for(let s=0;s<15;s++)for(let i=0;i<=s;i++){const a=s&1?i:s-i,b=s-a;if(a<8&&b<8)o.push(a<N&&b<N?a*N+b:-1)}return Int32Array.from(o)})();
  const C4=[];for(let x=0;x<4;x++)for(let u=0;u<4;u++)C4.push((u?0.5:Math.SQRT1_2/2)*Math.cos((2*x+1)*u*Math.PI/8));
  const tm=new Float32Array(16);

  function idct4(f,s,any){if(!any){s.fill(f[0]*0.125);return}
    if(N===2){const a=f[0]*0.125,b=f[1]*0.125,c=f[2]*0.125,d=f[3]*0.125;s[0]=a+b+c+d;s[1]=a-b+c-d;s[2]=a+b-c-d;s[3]=a-b-c+d;return}
    for(let r=0;r<4;r++)for(let x=0;x<4;x++)tm[r*4+x]=f[r*4]*C4[x*4]+f[r*4+1]*C4[x*4+1]+f[r*4+2]*C4[x*4+2]+f[r*4+3]*C4[x*4+3];
    for(let x=0;x<4;x++)for(let y=0;y<4;y++)s[y*4+x]=tm[x]*C4[y*4]+tm[4+x]*C4[y*4+1]+tm[8+x]*C4[y*4+2]+tm[12+x]*C4[y*4+3]}
  // canonical Huffman code over 16-bit values
  function huf(d,n){const v=new DataView(d.buffer,d.byteOffset,d.byteLength),im=v.getUint32(0,true),iM=v.getUint32(4,true),nBits=v.getUint32(12,true);let q=20,c=0,lc=0;
    const bits=k=>{while(lc<k){c=((c<<8)|d[q++])>>>0;lc+=8;}lc-=k;const r=(c>>>lc)&((1<<k)-1);c&=(1<<lc)-1;return r};
    const len=new Uint8Array(65537);for(let i=im;i<=iM;i++){const l=bits(6);if(l===63){i+=bits(8)+5;continue}if(l>=59){i+=l-59+1;continue}len[i]=l}
    const cnt=new Float64Array(59);for(let i=im;i<=iM;i++)cnt[len[i]]++;let cd=0;const st=new Float64Array(59);for(let l=58;l>0;l--){const nc=Math.floor((cd+cnt[l])/2);st[l]=cd;cd=nc}
    const TB=14,tab=new Int32Array(1<<TB).fill(-1),first=st.slice(),syms=[];for(let l=0;l<59;l++)syms.push([]);
    for(let i=im;i<=iM;i++){const l=len[i];if(!l)continue;const code=st[l]++;syms[l].push(i);if(l<=TB){const a=code*2**(TB-l),e=a+2**(TB-l);for(let k=a;k<e;k++)tab[k]=i*64+l}}
    // the next 32 bits from any bit on, as one number
    const out=new Uint16Array(n),D2=new Uint8Array(d.length-q+12);D2.set(d.subarray(q));let m=0,at=0;const word=p=>{const b=p>>>3,s=p&7,v=(D2[b]<<24)|(D2[b+1]<<16)|(D2[b+2]<<8)|D2[b+3];return (s?(v<<s)|(D2[b+4]>>(8-s)):v)>>>0};
    while(m<n&&at<nBits){const v=word(at),t=tab[v>>>(32-TB)];let sym;
      if(t>=0){sym=t>>6;at+=t&63}
      else{let l=TB+1;for(;;l++){if(l>58)throw new Error('bad EXR data');const code=(l<=32?v>>>(32-l):v*2**(l-32)+(word(at+32)>>>(64-l)))-first[l];if(code>=0&&code<syms[l].length){sym=syms[l][code];break}}at+=l}
      if(sym===iM){const r=word(at)>>>24;at+=8;const pv=out[m-1],e=Math.min(n,m+r);out.fill(pv,m,e);m=e}else out[m++]=sym}
    return out}
  const Q=N===2?3:8;for(let b=0;b<nb;b+=Q)await Promise.all(Array.from({length:Math.min(Q,nb-b)},(_,i)=>one(b+i)));
  return {w,h,px}}
// how large a picture is, from its head
function exrMax(u8){try{const s='dataWindow\0box2i\0';for(let p=8;p<4000;p++){let i=0;while(i<s.length&&u8[p+i]===s.charCodeAt(i))i++;if(i===s.length){const d=new DataView(u8.buffer,u8.byteOffset+p+i+4,16);return Math.max(d.getInt32(8,true)-d.getInt32(0,true),d.getInt32(12,true)-d.getInt32(4,true))+1}}}catch(_){}return 0}
async function exrWebp(u8,N){const r=await exrHalf(u8,GLOWMAX,N),cv=new OffscreenCanvas(r.w,r.h);cv.getContext('2d').putImageData(new ImageData(r.px,r.w,r.h),0,0);return {w:r.w,h:r.h,data:new Uint8Array(await (await cv.convertToBlob({type:'image/webp',quality:0.94})).arrayBuffer())}}
async function convert(T,file,opts,progress,extra){
  extra=extra||{};
  const g0=T.game,k=VPXK,L0=g0.LEFT||0,T0=g0.TOPX||0,R0=g0.RGHT||952,B0=g0.BOTM||2162;
  const X=x=>(x-L0)*k,Y=y=>(B0-y)*k,Z=z=>z*k,W=(R0-L0)*k,L=(B0-T0)*k,r5=v=>Math.round(v*1e5)/1e5;
  // a table whose whole playfield is built up on a raised floor (Addams Family's: 75 units up, its tunnels at 0): everything goes down by that much, so its playfield is at 0 like any other's and its tunnels lie below it
  const notes0=[];
  const base=T.items.find(i=>{if(i.type!=='Wall'||i.CLDW===false||i.HTTP===undefined||Math.abs(i.HTTP-(i.HTBT||0))>0.5||i.HTTP<20||i.HTTP>150||(i.pts||[]).length<4)return false;const x=i.pts.map(p=>p.x),y=i.pts.map(p=>p.y),n=(i.NAME||'').toLowerCase();
    return Math.max(...x)-Math.min(...x)>0.9*(R0-L0)&&Math.max(...y)-Math.min(...y)>0.9*(B0-T0)&&T.items.filter(q=>q.type==='Flipper'&&(q.SURF||'').toLowerCase()===n).length>=2});
  if(base){const D=base.HTTP;for(const i of T.items){
      if(i.type==='Wall'){i.HTTP=(i.HTTP===undefined?50:i.HTTP)-D;i.HTBT=(i.HTBT||0)-D}
      else if(i.type==='Ramp'){i.HTTP=(i.HTTP||0)-D;i.HTBT=(i.HTBT||0)-D}
      else if(i.type==='Rubber'){const h=i.HTTP===undefined?25:i.HTTP;i.HTHI=(i.HTHI===undefined?h:i.HTHI)-D;i.HTTP=h-D}
      else if(i.type==='Primitive'||i.type==='HitTarget')i.VPOS=[(i.VPOS||[0,0,0])[0],(i.VPOS||[0,0,0])[1],((i.VPOS||[0,0,0])[2]||0)-D];
      else if(i.type==='Flasher')i.FHEI=(i.FHEI===undefined?50:i.FHEI)-D;
      else if(!i.SURF&&!i.BGLS&&/^(Kicker|Trigger|Light|Gate|Flipper|Bumper|Plunger|Spinner|Decal)$/.test(i.type))i.SURF='$base';
      if(i.type==='Light'&&i.BHHI!==undefined)i.BHHI-=D}
    T.items.push({type:'Wall',NAME:'$base',raw:{},HTTP:-D,HTBT:-D,VSBL:false,SVBL:false,CLDW:true,pts:[[L0,T0],[R0,T0],[R0,B0],[L0,B0]].map(p=>({x:p[0],y:p[1],z:0,smooth:false}))});
    if(base.IMAG&&T.images[base.IMAG.toLowerCase()]&&base.VSBL!==false){g0.IMAG=base.IMAG;base.VSBL=false}
    base.$base=true;base.HTBT=base.HTTP=0;T.$zBase=D}
  // the cabinet art of a table whose author made a cabinet for it: the flat left, right and front panels of that model (and the two sides of its head), each laid out from 0 to 1 (a: front to back or left to right, b: bottom to top), with their places in the picture. The game puts them on its own cabinet
  const skin=(()=>{const F={},bad=/shadow|wood|metal|rail|blade|glass|transp|grill/i,cab=[],box=[];
    for(const i of T.items){if(i.type!=='Primitive'||!i.mesh||!i.IMAG||!T.images[i.IMAG.toLowerCase()]||bad.test(i.IMAG))continue;const n=i.NAME||'';if(/^(\w{2,4}_)?pincab_cabinet$|^primary_cab (left|right|front)$|^vr_cab_bm$/i.test(n)||/^(pin_?cab_?)?cabinet(_\w+)?$/i.test(i.IMAG)&&!bad.test(n))cab.push(i);else if(/^(\w{2,4}_)?pincab_backbox|^primary_backbox (left|right)$|^vr_backbox_bm$/i.test(n)||/^(pin_?cab_?)?backbox(_\w+)?$/i.test(i.IMAG)&&!bad.test(n))box.push(i)}
    const get=(list,front)=>{const tr=[];let x0=1e9,x1=-1e9,z0=1e9,y0=1e9,y1=-1e9;for(const i of list){const M=vpMatrix(i),v=i.mesh.v,p=[];for(let q=0;q<v.length;q+=8){const w=M4.pt(M,[v[q],v[q+1],v[q+2]]);p.push(w);x0=Math.min(x0,w[0]);x1=Math.max(x1,w[0]);z0=Math.min(z0,w[2]);y0=Math.min(y0,w[1]);y1=Math.max(y1,w[1])}
        const ix=i.mesh.i;for(let q=0;q+2<ix.length;q+=3){const k=[ix[q],ix[q+1],ix[q+2]],P=k.map(n=>p[n]),n=V3.cross(V3.sub(P[1],P[0]),V3.sub(P[2],P[0])),l=Math.hypot(n[0],n[1],n[2]);if(l<1e-3)continue;tr.push({P,uv:k.map(n=>[v[n*8+6],v[n*8+7]]),nx:Math.abs(n[0]/l),ny:Math.abs(n[1]/l),nz:n[2]/l*Math.sign(n[1]),s:l/2,img:i.IMAG,c:[0,1,2].map(a=>(P[0][a]+P[1][a]+P[2][a])/3)})}}
      if(!tr.length||front&&z0>-100||x1-x0<600)return;const mid=(x0+x1)/2,tol=(x1-x0)*0.01;
      const face=(id,ax,sg,want)=>{let lean=0;if(ax){let s=0;for(const t of tr)if(t.ny>0.95&&t.c[1]>(y0+y1)/2){lean+=t.nz*t.s;s+=t.s}lean/=s||1}  /* the front leans back a little */const at=t=>(t.c[ax]*sg+(ax?t.c[2]*lean:0))/tol,H=new Map();for(const t of tr)if(want(t)){const k=Math.round(at(t));H.set(k,(H.get(k)||0)+t.s)}if(!H.size)return;const top=Math.max(...H.values()),k=Math.max(...[...H].filter(q=>q[1]>top*0.5).map(q=>q[0])),L=tr.filter(t=>want(t)&&Math.abs(at(t)-k)<=1.1);  /* the outermost big flat face */
        const by=new Map();for(const t of L)by.set(t.img,(by.get(t.img)||0)+t.s);const img=[...by].sort((a,b)=>b[1]-a[1])[0][0],U=L.filter(t=>t.img===img),A=p=>ax?p[0]:-p[1];let a0=1e9,a1=-1e9;for(const t of U)for(const p of t.P){a0=Math.min(a0,A(p));a1=Math.max(a1,A(p))}if(a1-a0<100)return;
        const e=[[1e9,-1e9],[1e9,-1e9]];let lo=1e9,hi=-1e9;for(const t of U)for(const p of t.P){const a=(A(p)-a0)/(a1-a0);lo=Math.min(lo,p[2]);hi=Math.max(hi,p[2]);for(const [n,ok] of [[0,a<0.12],[1,a>0.88]])if(ok){e[n][0]=Math.min(e[n][0],p[2]);e[n][1]=Math.max(e[n][1],p[2])}}
        const fit=front&&!ax&&e.every(q=>q[1]-q[0]>(hi-lo)*0.3),r=v=>Math.round(v*1e4)/1e4,o=[];for(const t of U)t.P.forEach((p,n)=>{const a=(A(p)-a0)/(a1-a0),b0=fit?e[0][0]+(e[1][0]-e[0][0])*a:lo,b1=fit?e[0][1]+(e[1][1]-e[0][1])*a:hi;o.push(r(a),r(clamp((p[2]-b0)/(b1-b0),0,1)),r(t.uv[n][0]),r(t.uv[n][1]))});F[id]={img,v:o}};
      const p=front?'':'b';face(p+'l',0,-1,t=>t.nx>0.85&&t.c[0]<mid);face(p+'r',0,1,t=>t.nx>0.85&&t.c[0]>mid);if(front)face('f',1,1,t=>t.ny>0.95&&t.c[1]>(y0+y1)/2);for(const i of list)if(!(i.CLDR===true&&!i.ISTO))i.$skin=true};
    get(cab,true);if(!F.l&&!F.r)return null;get(box,false);return F})();
  // a table with its author's own virtual-reality cabinet and room round it (Super Mario's arcade): the game has a cabinet and a room of its own. The side art (blades) stays
  {const own=i=>i.type==='Primitive'&&/^((\w{2,4}_)?pincab_(?!blade)|vr_|primary_)/i.test(i.NAME||'');if(T.items.filter(own).length>=8){let n=0;for(const i of T.items)if(own(i)&&!(i.CLDR===true&&!i.ISTO)){i.mesh=null;i.U3DM=true;n++}if(n)notes0.push('left out the author\'s own VR cabinet and room ('+n+' parts)')}}
  for(const i of T.items)if(i.$skin){i.mesh=null;i.U3DM=true}
  // Visual Pinball's own simple shape (a model part without a 3D file): an upright prism with so many sides. Tables use thin hidden ones as posts and rubber corners
  for(const i of T.items)if(i.type==='Primitive'&&!i.mesh&&i.U3DM===false){const n=clamp(i.SIDS||4,3,100),r=-0.5/Math.cos(Math.PI/n),v=[],ix=[],V=(x,y,z,a,b,c,s,t)=>v.push(x,y,z,a,b,c,s,t);
    for(let q=0;q<n;q++){const a=Math.PI*2/n*q+Math.PI/n,b=a+Math.PI*2/n,m=(a+b)/2,x0=Math.sin(a)*r,y0=Math.cos(a)*r,x1=Math.sin(b)*r,y1=Math.cos(b)*r,nx=-Math.sin(m),ny=-Math.cos(m),s=v.length/8,u0=q/n,u1=(q+1)/n;
      V(x0,y0,0.5,nx,ny,0,u0,0.5);V(x1,y1,0.5,nx,ny,0,u1,0.5);V(x1,y1,-0.5,nx,ny,0,u1,1);V(x0,y0,-0.5,nx,ny,0,u0,1);ix.push(s,s+1,s+2,s,s+2,s+3);
      const e=v.length/8;for(const [z,o] of [[0.5,0.25],[-0.5,0.75]]){V(0,0,z,0,0,z*2,o,0.25);V(x0,y0,z,0,0,z*2,o+x0*0.45,0.25+y0*0.45);V(x1,y1,z,0,0,z*2,o+x1*0.45,0.25+y1*0.45)}ix.push(e,e+2,e+1,e+3,e+4,e+5)}
    i.mesh={v:new Float32Array(v),i:new Uint32Array(ix)};i.$plain=true}
  const P={segments:[],flippers:[],plunger:null,bumpers:[],kickers:[],sensors:[],ramps:[],solids:[],floors:[]},notes=notes0;
  const objects=[],objIdx=new Map();let curObj=-1;
  const seg=(ax,ay,bx,by,o)=>{o=o||{};P.segments.push([r5(ax),r5(ay),r5(bx),r5(by),r5(o.r||0),o.kind||'wood',Math.round((o.e===undefined?0.5:o.e)*100)/100,o.ow?r5(o.ow[0]):0,o.ow?r5(o.ow[1]):0,o.id===undefined?-1:o.id,curObj,o.top===undefined?null:r5(o.top),o.bot===undefined?null:r5(o.bot)])};
  const circ=(x,y,r,o)=>seg(x,y,x,y,Object.assign({},o,{r}));
  // the glow pictures of a table with baked lighting are often .exr files, which browsers can't show: turned into ordinary pictures
  if(typeof OffscreenCanvas!=='undefined'){const E=new Set();for(const it of T.items)if(it.type==='Primitive'&&it.ADDB===true&&it.IMAG){const im=T.images[it.IMAG.toLowerCase()];if(im&&im.mime==='image/exr')E.add(im)}let n=0;
    const NF=im=>extra.small&&(E.size>6||exrMax(im.data)>4096)?2:4,sub=typeof subWork==='function'?subWork:null;  /* each picture on a thread of its own */
    await Promise.all([...E].map(async im=>{try{let r=null;const N=NF(im);if(sub&&E.size>1)try{r=await sub({job:'exr',data:im.data.slice(),N})}catch(e){if(e.exr)throw e;console.log('EXR on its own thread: '+e.message)}if(!r)r=await exrWebp(im.data,N);im.data=r.data;im.mime='image/webp';im.w=r.w;im.h=r.h;im.hdr=GLOWMAX}catch(e){notes.push('picture '+im.name+': '+e.message)}progress(0.3*++n/E.size)}))}
  /* all the text labels of the table on one sheet. A size set by hand stretches the words to it; otherwise the font's own size counts, 3.39 units to a point (measured from Adventure's two-line labels: 3, 3.75 and 5.25 points stand 12, 15 and 21 units apart) */
  const textSheet=async()=>{T.$txt=true;const L=[],S=4,m0=new OffscreenCanvas(8,8).getContext('2d');
    for(const it of T.items){if(it.type!=='Decal'||!it.TEXT||it.TYPE===1||it.BGLS||!it.VCEN||it.IMAG&&T.images[it.IMAG.toLowerCase()])continue;const F=it.raw&&it.raw.FONT,sz=it.raw&&it.raw.SIZE?it.raw.SIZE[0]:0,vert=!!(it.raw&&it.raw.VERT&&it.raw.VERT[0]);
      let pt=12,fam='Arial',st='';if(F&&F.length>11){const v=new DataView(F.buffer,F.byteOffset,F.byteLength);pt=v.getInt32(6,true)/10000||12;fam=new TextDecoder('latin1').decode(F.subarray(11,11+F[10])).replace(/["\\]/g,'');st=(F[3]&2?'italic ':'')+(v.getInt16(4,true)>500?'bold ':'')}
      const em=clamp(pt,1,100)*3.39,px=clamp(em*S,24,220),font=st+px+'px "'+fam+'",Arial,sans-serif',txt=String(it.TEXT).trim();if(!txt)continue;m0.font=font;/* Visual Pinball breaks a label into lines no wider than its longest word (World Series of Poker's SHOOT / AGAIN) */
      const wrap=()=>{const ws=txt.split(/\s+/),mw=Math.max(...ws.map(v=>m0.measureText(v).width))*1.001,o=[];for(const v of ws){const j=o.length?o[o.length-1]+' '+v:v;if(o.length&&m0.measureText(j).width<=mw)o[o.length-1]=j;else o.push(v)}return o};
      const lines=vert?[...txt.replace(/\s+/g,' ')]:wrap(),M=lines.map(t=>m0.measureText(t)),up=Math.max(...M.map(q=>q.actualBoundingBoxAscent)),dn=Math.max(0,...M.map(q=>q.actualBoundingBoxDescent)),tw=Math.max(1,...M.map(q=>q.width)),lh=vert?px*0.92:px*1.2,th=Math.max(1,lh*(lines.length-1)+up+dn),nl=lines.length,hf=nl>1?Math.min(0.96,th/(nl*lh)):0.82;
      let w=tw/px*em,h=th/px*em;if(sz===2&&it.WDTH>0&&it.HIGH>0){w=it.WDTH*0.96;h=it.HIGH*hf}else if(sz===1&&it.HIGH>0){w*=it.HIGH*hf/h;h=it.HIGH*hf}
      L.push({it,lines,M,font,up,lh,W:Math.ceil(tw)+8,H:Math.ceil(th)+8,w,h,tw,th})}
    if(!L.length)return;L.sort((a,b)=>b.H-a.H);const SW=2048;let x=0,y=0,rh=0;for(let kg=1;kg>0.05;kg*=0.85){x=y=rh=0;for(const q of L){q.k=Math.min(kg,SW/q.W);const w=Math.ceil(q.W*q.k);if(x+w>SW){x=0;y+=rh;rh=0}q.x=x;q.y=y;x+=w;rh=Math.max(rh,Math.ceil(q.H*q.k))}if(y+rh<=4096)break}/* many big labels: all of them a little smaller, so that none is left out */const SH=Math.min(4096,y+rh),cv=new OffscreenCanvas(SW,SH),g=cv.getContext('2d');
    for(const q of L){if(q.y+q.H*q.k>SH)continue;g.save();g.translate(q.x,q.y);g.scale(q.k,q.k);g.beginPath();g.rect(0,0,q.W,q.H);g.clip();const c=(q.it.COLR||[0,0,0]).map(v=>Math.round(v*255));g.font=q.font;g.fillStyle='rgba('+c+',0.004)';g.fillRect(0,0,q.W,q.H);g.fillStyle='rgb('+c+')';q.lines.forEach((t,i)=>g.fillText(t,4+(q.tw-q.M[i].width)/2,4+q.up+i*q.lh));g.restore();
      q.it.$t={w:q.w,h:q.h,uv:[(q.x+4*q.k)/SW,1-(q.y+(4+q.th)*q.k)/SH,(q.x+(4+q.tw)*q.k)/SW,1-(q.y+4*q.k)/SH]}}
    T.images['$text']={name:'text labels',data:new Uint8Array(await (await cv.convertToBlob({type:'image/png'})).arrayBuffer()),mime:'image/png',w:SW,h:SH}};
  // how many decals already lie under this one on the same surface (they are stacked in the file's order, words and pictures alike)
  const decLay=(x,y,w,h,a,st0)=>{let lay=0;const L2=T.$dec=T.$dec||[],c0=Math.abs(Math.cos(a)),s0=Math.abs(Math.sin(a)),ex=w*c0+h*s0,ey=w*s0+h*c0;for(const q of L2)if(Math.abs(q.z-st0)<0.5&&Math.abs(q.x-x)<q.ex+ex&&Math.abs(q.y-y)<q.ey+ey)lay=Math.max(lay,q.lay+1);lay=Math.min(lay,8);L2.push({x,y,ex,ey,z:st0,lay});return lay};
  const used=new Map(),imgFile=name=>{if(!name)return null;const key=name.toLowerCase(),im=T.images[key];
    if(!im||!im.data||/exr|hdr|octet/.test(im.mime))return null;
    if(!used.has(key)){const ext=opts.img?'webp':({'image/png':'png','image/jpeg':'jpg','image/webp':'webp','image/bmp':'bmp','image/gif':'gif'}[im.mime]||'bin');
      let nm='images/'+safe(im.name)+'.'+ext,i=2;while([...used.values()].includes(nm))nm='images/'+safe(im.name)+'_'+(i++)+'.'+ext;used.set(key,nm)}
    return used.get(key)};
  const ballImg=(T.version||0)<1000&&imgFile(g0.BLIM)||undefined;  /* the table's own ball picture (Hockey Pinball's puck) */
  if(skin)for(const k in skin){const f=imgFile(skin[k].img);if(f)skin[k].img=f;else delete skin[k]}
  const mat=n=>T.mats[(n||'').toLowerCase()]||null,mcol=(n,d)=>{const m=mat(n);return m?m.base:d};
  const mm=n=>{const m=mat(n);return m?[clamp(m.rough,0.1,0.95),m.metal?1:0]:MAT.plastic};
  const groups=new Map(),gmeta=new Map(),geo=img=>{const key=(img||'')+(curDyn?'|'+curDyn.name:'')+(curAlpha?'|a'+curAlpha:'')+(curDL?'|d'+curDL:'')+(curSee?'|s:'+curSee:'')+(curUnlit?'|u':'')+(curGlow?'|g:'+curGlow.lmap:'')+(curSoft?'|soft':'')+(curIns?'|i'+curIns:'');let g=groups.get(key);if(!g){g=new Geo();groups.set(key,g);gmeta.set(key,{img,dyn:curDyn,alpha:curAlpha,dl:curDL,see:curSee,unlit:curUnlit,glow:curGlow,soft:curSoft,ins:curIns})}return g};
  // tunnels: a hole on a floor or ramp well below the playfield belongs to a hidden tunnel (sub: that floor's name, z0: its height); a fall-through hole over such a floor leads into it (to: the hole at its low end)
  const tunnel=it=>{const low=surfTop(it.SURF)<-10;if(low)return {sub:it.SURF.toLowerCase(),z0:r5(Z(surfTop(it.SURF)))};if(it.FATH!==true)return {};
    const x=it.VCEN[0],y=it.VCEN[1],K=T.items.filter(q=>q.type==='Kicker'&&q!==it&&q.VCEN&&surfTop(q.SURF)<-10);if(!K.length)return {};
    const D=q=>Math.hypot(q.VCEN[0]-x,q.VCEN[1]-y),near=K.filter(q=>D(q)<30).sort((a,b)=>D(a)-D(b))[0];if(near)return {to:near.NAME};
    const over=n=>{const w=T.items.find(i=>(i.type==='Wall'||i.type==='Ramp')&&(i.NAME||'').toLowerCase()===n.toLowerCase());if(!w||!w.pts)return false;const Q=w.pts;let ins=false;
      if(w.type==='Wall'){for(let i=0,j=Q.length-1;i<Q.length;j=i++)if(((Q[i].y>y)!==(Q[j].y>y))&&x<(Q[j].x-Q[i].x)*(y-Q[i].y)/(Q[j].y-Q[i].y)+Q[i].x)ins=!ins;return ins}
      for(let i=1;i<Q.length;i++){const a=Q[i-1],b=Q[i],ux=b.x-a.x,uy=b.y-a.y,l=ux*ux+uy*uy||1,t=Math.max(0,Math.min(1,((x-a.x)*ux+(y-a.y)*uy)/l));if(Math.hypot(a.x+ux*t-x,a.y+uy*t-y)<60)return true}return false};
    const on=K.filter(q=>over(q.SURF)).sort((a,b)=>b.VCEN[1]-a.VCEN[1])[0]||K.sort((a,b)=>D(a)-D(b))[0];return {to:on.NAME}};
  const surfTop=n=>{n=(n||'').toLowerCase();if(!n)return 0;const w=T.items.find(i=>(i.type==='Wall'||i.type==='Ramp')&&(i.NAME||'').toLowerCase()===n);if(!w)return 0;if(w.type==='Ramp')return Math.max(w.HTBT||0,w.HTTP||0);return w.HTTP===undefined?50:w.HTTP};
  // how high a floor or ramp is at one spot of it
  const localTop=(n,x,y)=>{const w=n&&T.items.find(i=>i.type==='Ramp'&&(i.NAME||'').toLowerCase()===n.toLowerCase());if(!w||!w.pts||w.pts.length<2)return surfTop(n);
    let tot=0,best=1e9,at=0,dz=0;const Q=w.pts;for(let i=1;i<Q.length;i++){const a=Q[i-1],b=Q[i],ux=b.x-a.x,uy=b.y-a.y,l=Math.hypot(ux,uy)||1e-6,t=Math.max(0,Math.min(1,((x-a.x)*ux+(y-a.y)*uy)/(l*l))),d=Math.hypot(a.x+ux*t-x,a.y+uy*t-y);if(d<best){best=d;at=tot+l*t;dz=(a.z||0)+((b.z||0)-(a.z||0))*t}tot+=l}
    return (w.HTBT||0)+((w.HTTP||0)-(w.HTBT||0))*at/(tot||1)+dz};
  const onRamp=n=>n&&surfTop(n)>30&&T.items.some(i=>i.type==='Ramp'&&(i.NAME||'').toLowerCase()===n.toLowerCase())||undefined;
  const RAILNAME=/^(?!.*ramp).*(lane|guide|rail|metal|wire)/i;
  const wallTops={},addPolyCol=(pts,closed,o)=>{for(let i=0;i<pts.length-(closed?0:1);i++){const a=pts[i],b=pts[(i+1)%pts.length];seg(X(a[0]),Y(a[1]),X(b[0]),Y(b[1]),o)}};
  // parts the script shows, hides or re-skins while playing get a model of their own, so the game can follow those changes
  const SRC=(extra&&extra.vbs)||T.script||'',DYN=new Set(),SWAP=new Set(),MOVE=new Set(),COLT=new Set();for(const m of SRC.matchAll(/\b(\w+)\s*\.\s*collidable\s*=/gi))COLT.add(m[1].toLowerCase());
  {let m;const re=/\b(\w+)\s*\.\s*(visible|image|isdropped|imagea|imageb|widthbottom|widthtop)\s*=/gi;while((m=re.exec(SRC)))DYN.add(m[1].toLowerCase());
   // parts kept in a list: Plungers = Array(pl1, pl2, ...) and then Plungers(i).WidthTop = 0 (JP's animated plunger)
   const ar=/\b(\w+)\s*\([^()\n]*\)\s*\.\s*(visible|image|isdropped|widthbottom|widthtop)\s*=/gi,ars=new Set();while((m=ar.exec(SRC)))ars.add(m[1].toLowerCase());
   for(const a of ars){const q=new RegExp('\\b'+a+'\\s*=\\s*array\\s*\\(([^)]*)\\)','gi');while((m=q.exec(SRC)))for(const n of m[1].split(','))if(/^\s*\w+\s*$/.test(n))DYN.add(n.trim().toLowerCase())}
   // the same in a For Each: BP_FlipperL = Array(BM_FlipperL, LM_...), then For Each el in BP_FlipperL: el.RotZ = a (tables with baked lighting)
   const LISTS=new Map();{const q=/\b(\w+)\s*=\s*array\s*\(([^)]*)\)/gi;while((m=q.exec(SRC))){const n=m[2].split(',').map(v=>v.trim().toLowerCase()).filter(v=>/^[a-z]\w*$/.test(v));if(n.length){const k=m[1].toLowerCase();LISTS.set(k,(LISTS.get(k)||[]).concat(n))}}
    const f2=/for\s+each\s+(\w+)\s+in\s+(\w+)([\s\S]{0,400}?)\bnext\b/gi;while((m=f2.exec(SRC))){const l=LISTS.get(m[2].toLowerCase());if(!l)continue;
      if(new RegExp('\\b'+m[1]+'\\s*\\.\\s*(visible|image|isdropped)\\s*=','i').test(m[3]))for(const n of l)DYN.add(n);
      if(new RegExp('\\b'+m[1]+'\\s*\\.\\s*(rotx|roty|rotz|objrotx|objroty|objrotz|transx|transy|transz|size_x|size_y|size_z|x|y|z)\\s*=','i').test(m[3]))for(const n of l)MOVE.add(n)}}
   // flasher domes and bulb models get their own model too, so they can light up with their lamp
   for(const it of T.items)if((it.type==='Primitive'&&it.NAME&&/flash|dome|bulb|cap/i.test(it.NAME))||(it.type==='Bumper'&&it.NAME))DYN.add(it.NAME.toLowerCase());
   // a whole group of parts: For Each x in LF2: x.IsDropped = 1, or in a list of groups, LF(n) with LF = Array(LF1, LF2, ...) (Pirates' flippers, built from walls)
   const fe=/for\s+each\s+(\w+)\s+in\s+(\w+)([\s\S]{0,400}?)\bnext\b/gi,grp=n=>{const c=(T.collections||[]).find(c=>(c.name||'').toLowerCase()===n);if(c)for(const q of c.items||[])DYN.add(String(q).toLowerCase())};
   while((m=fe.exec(SRC)))if(new RegExp('\\b'+m[1]+'\\s*\\.\\s*(visible|image|isdropped)\\s*=','i').test(m[3])){const n=m[2].toLowerCase();grp(n);if(/^\s*\(/.test(m[3]))for(const q of LISTS.get(n)||[])grp(q)}
   const mv=/\b(\w+)\s*\.\s*(rotx|roty|rotz|objrotx|objroty|objrotz|transx|transy|transz|size_x|size_y|size_z|x|y|z)\s*=/gi;while((m=mv.exec(SRC)))MOVE.add(m[1].toLowerCase());
   if(/\.\s*image[ab]?\s*=\s*[a-z_]\w*\s*\(/i.test(SRC)){const q=/"([^"\r\n]{1,40})"/g;let e;while((e=q.exec(SRC)))if(T.images[e[1].toLowerCase()]&&!/^(color)?lut/i.test(e[1]))SWAP.add(e[1])}  /* pictures picked out of a list in the script (Flames(i), Chars(n)) */
   if((T.version||0)<800&&/\.\s*image\s*=\s*[a-z_]\w*[ \t]*(?:$|:|')/im.test(SRC)&&T.items.some(i=>i.type==='Ramp'&&i.ALPH===1&&!i.TYPE)){const q=/"([^"\r\n]{1,40})"/g;let e;while((e=q.exec(SRC)))if(T.images[e[1].toLowerCase()])SWAP.add(e[1])}  /* pictures handed to a routine that sets them (Fish Tales' FadeAR 16, L116, "L4", ...) */
   const im=/\.\s*image[ab]?\s*=\s*"([^"]+)"(\s*[+&])?/gi;while((m=im.exec(SRC))){SWAP.add(m[1]);
      // a picture name built while playing ("IC_" & number): every picture of the table whose name starts that way
      if(m[2])for(const k in T.images)if(k.startsWith(m[1].toLowerCase()))SWAP.add(T.images[k].name||k)}}
  // the same with the name in a variable first: imagename = "sk" & n, then flasher.imageA = imagename
  {const vq=/\.\s*image[ab]?\s*=\s*([a-z]\w*)\s*(?:'[^\r\n]*)?[\r\n:]/gi,seen=new Set();let m;while((m=vq.exec(SRC))){const v=m[1].toLowerCase();if(seen.has(v))continue;seen.add(v);const aq=new RegExp('\\b'+v+'\\s*=\\s*"([^"\\r\\n]{1,40})"(\\s*&)?','gi');let a;
      while((a=aq.exec(SRC))){const n=a[1].toLowerCase();if(T.images[n])SWAP.add(T.images[n].name||n);if(a[2])for(const k in T.images)if(k.startsWith(n)&&/^\d/.test(k.slice(n.length)))SWAP.add(T.images[k].name||k)}}}
  for(const it of T.items)if(it.type==='Primitive'&&it.TVIS===false)it.VSBL=false;  /* a model that is not visible in the table (Munsters' unfinished 3D Herman behind the flat one); a script can still show it */
  // a flasher sits where its own outline is; the X and Y stored beside it are often left over from editing (Batman: y -2566; Diablo's flames stood outside the cabinet)
  for(const it of T.items)if(it.type==='Flasher'&&(it.pts||[]).length>=3){const q=vpSpline(it.pts,true);if(q.length<3)continue;let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const p of q){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1])}it.FLAX=(x0+x1)/2;it.FLAY=(y0+y1)/2}
  let curDyn=null,curAlpha=null,curDL=0,curSee=false,curUnlit=false,curGlow=null,curSoft=false,curIns=0;const OVER=[0,0,0];
  // low walls that a ramp runs up onto are floors the ball rolls over, not walls it hits (a raised shooter lane, a step up)
  const FLOOR=new Set(),FLOAT=new Set();let DECK=()=>null;  /* DECK(x,y,h): the top of the raised level that something at height h stands on there, or null */
  {const lowW=T.items.filter(i=>i.type==='Wall'&&(i.HTTP===undefined?50:i.HTTP)<=((T.version||0)>=1000?45:30)/* above 30 only where a ramp ends exactly at its top (Metallica's launch lane) */&&(i.HTBT||0)<3&&(i.pts||[]).length>=3&&(p=>Math.min(Math.max(...p.map(q=>q.x))-Math.min(...p.map(q=>q.x)),Math.max(...p.map(q=>q.y))-Math.min(...p.map(q=>q.y)))>=25)(i.pts));  // …and wide enough for a ball to roll on (not a pin)  // a step standing on the playfield; a plastic raised on posts stays a guide
   const inPoly=(x,y,P)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++)if(((P[i].y>y)!==(P[j].y>y))&&x<(P[j].x-P[i].x)*(y-P[i].y)/(P[j].y-P[i].y)+P[i].x)c=!c;return c};
   const near=(x,y,P)=>{if(inPoly(x,y,P))return true;for(let i=0,j=P.length-1;i<P.length;j=i++){const dx=P[i].x-P[j].x,dy=P[i].y-P[j].y,l2=dx*dx+dy*dy;let t=l2?((x-P[j].x)*dx+(y-P[j].y)*dy)/l2:0;t=Math.max(0,Math.min(1,t));if(Math.hypot(x-P[j].x-dx*t,y-P[j].y-dy*t)<30)return true}return false};
   /* a tall wall that stands on a raised level is a wall there, also where a ramp passes at its top (the right side of Super Mario's Smash Bros. arena) */
   const standsOn=(w,top)=>{const b=w.HTBT||0;return top-b>=35&&T.items.some(q=>q!==w&&q.type==='Wall'&&(q.HTBT||0)>=40&&(q.pts||[]).length>=3&&(q.HTTP===undefined?50:q.HTTP)-(q.HTBT||0)<=30&&Math.abs((q.HTTP===undefined?50:q.HTTP)-b)<=10&&w.pts.some(p=>near(p.x,p.y,q.pts)))};
   DECK=(x,y,h)=>{let t=null;for(const w of T.items)if(w.type==='Wall'&&FLOAT.has(w.NAME)){const q=w.HTTP===undefined?50:w.HTTP;if(h>=q-3&&h<=q+20&&(t===null||q>t)&&near(x,y,w.pts))t=q}return t};
   for(const r of T.items.filter(i=>i.type==='Ramp'&&(i.pts||[]).length>=2&&i.CLDR!==false)){const ends=[[r.pts[0],r.HTBT||0],[r.pts[r.pts.length-1],r.HTTP||0]];
     for(const w of lowW){const top=w.HTTP===undefined?50:w.HTTP;if(top<3)continue;for(const [p,h] of ends)if(Math.abs(h-top)<=(top>30?1:6)&&near(p.x,p.y,w.pts))FLOOR.add(w.NAME)}
     /* an unseen ramp in the plunger's lane that ends right at the edge of an unseen block of its own height, 45 to 60 up: the block's top is the rest of the lane (Star Wars, Data East) */
     if(r.HTTP>45&&r.HTTP<=60&&r.HTTP-(r.HTBT||0)>=20&&r.RVIS===false){const pl=T.items.find(i=>i.type==='Plunger'&&i.VCEN),e=r.pts[r.pts.length-1],on=w=>{if(inPoly(e.x,e.y,w.pts))return true;for(let i=0,j=w.pts.length-1;i<w.pts.length;j=i++){const A=w.pts[j],B=w.pts[i],dx=B.x-A.x,dy=B.y-A.y,l2=dx*dx+dy*dy,t=l2?Math.max(0,Math.min(1,((e.x-A.x)*dx+(e.y-A.y)*dy)/l2)):0;if(Math.hypot(e.x-A.x-dx*t,e.y-A.y-dy*t)<4)return true}return false};
       if(pl&&r.pts.every(q=>Math.abs(q.x-pl.VCEN[0])<40))for(const w of T.items)if(w.type==='Wall'&&w.CLDW!==false&&w.VSBL===false&&(w.HTBT||0)<3&&Math.abs((w.HTTP===undefined?50:w.HTTP)-r.HTTP)<=1&&(w.pts||[]).length>=3&&on(w))FLOOR.add(w.NAME)}
     // a thin shelf (no thickness, 10-40 up) that a ramp runs up onto: the ball rolls on it (Munsters' plunger lane)
     for(const w of T.items.filter(i=>i.type==='Wall'&&i.CLDW!==false&&i.HTTP!==undefined&&Math.abs(i.HTTP-(i.HTBT||0))<((T.version||0)<800?4/* a thin plate (Fish Tales' plunger lane) */:0.5)&&i.HTTP>=10&&i.HTTP<40&&(i.pts||[]).length>=3))for(const [p,h] of ends)if(h>=10&&Math.abs(h-w.HTTP)<=6&&near(p.x,p.y,w.pts)){FLOOR.add(w.NAME);FLOAT.add(w.NAME)}
     // an upper playfield: a wall floating above the playfield (bottom 40 or more) that a ramp ends on at its height; the ball rolls on it, and on the playfield underneath
     for(const w of T.items.filter(i=>i.type==='Wall'&&i.CLDW!==false/* not a sheet of shadows over the whole table (Terminator 2) */&&(i.HTBT||0)>=40&&(i.pts||[]).length>=3)){const top=w.HTTP===undefined?50:w.HTTP;for(const [p,h] of ends)if(Math.abs(h-top)<=8&&near(p.x,p.y,w.pts)&&!standsOn(w,top)){FLOOR.add(w.NAME);FLOAT.add(w.NAME)}}
     }
   /* an old table's raised platform that a ramp drops the ball onto from above (Pirates: Wolves of the Seas' rotating disk): several walls stand on it, and the ramp ends inside it, up to 12 cm (120 units) over it */
   if((T.version||0)<800)for(const w of T.items){if(w.type!=='Wall'||w.CLDW===false||FLOOR.has(w.NAME)||(w.HTBT||0)<40||(w.pts||[]).length<3)continue;const top=w.HTTP===undefined?50:w.HTTP;if(top-w.HTBT>30)continue;
     if(!T.items.some(r=>r.type==='Ramp'&&r.CLDR!==false&&(r.pts||[]).length>=2&&[[r.pts[0],r.HTBT||0],[r.pts[r.pts.length-1],r.HTTP||0]].some(([p,h])=>h>top+8&&h<=top+120&&inPoly(p.x,p.y,w.pts))))continue;
     if(T.items.filter(q=>q!==w&&q.type==='Wall'&&q.CLDW!==false&&Math.abs((q.HTBT||0)-top)<1&&(q.HTTP||50)-top>=20&&(q.pts||[]).length>=3&&q.pts.some(p=>inPoly(p.x,p.y,w.pts))).length>=4){FLOOR.add(w.NAME);FLOAT.add(w.NAME)}}
  // an old table's raised platform with a ball hole on it, and the hidden flat track (no thickness, nothing to see) the ball rolls onto from there: Wallace's bedroom and the wire track down to the right flipper
   if((T.version||0)<800){const hi=T.items.filter(i=>i.type==='Wall'&&(i.HTBT||0)>=40&&i.HTTP!==undefined&&(i.pts||[]).length>=3),go=[];
     for(const K of T.items)if(K.type==='Kicker'&&K.SURF&&K.VCEN){const w=hi.find(i=>(i.NAME||'').toLowerCase()===K.SURF.toLowerCase());if(w&&!go.includes(w)&&inPoly(K.VCEN[0],K.VCEN[1],w.pts))go.push(w)}
     for(let n=0;n<go.length;n++){const a=go[n];FLOOR.add(a.NAME);FLOAT.add(a.NAME);for(const b of hi)if(!go.includes(b)&&b.VSBL===false&&b.SVBL===false&&Math.abs(b.HTTP-b.HTBT)<0.5&&b.HTTP<=a.HTTP+2&&b.HTTP>=a.HTTP-15&&(b.pts.some(p=>near(p.x,p.y,a.pts))||a.pts.some(p=>near(p.x,p.y,b.pts))))go.push(b)}}}
  const FLOATTOPS=T.items.filter(i=>FLOAT.has(i.NAME)).map(i=>i.HTTP===undefined?50:i.HTTP);
  let ti=0,targets=0;
  const lights=[];
  for(const it of T.items){if(!it.NAME||it.NAME==='$base')continue;const o={name:it.NAME,type:it.type};const pos=it.VCEN||it.VPOS;if(pos){o.x=Math.round(pos[0]*10)/10;o.y=Math.round(pos[1]*10)/10;if(pos[2]!==undefined)o.z=Math.round(pos[2]*10)/10}if(it.EBLD===false&&/^(Kicker|Trigger)$/.test(it.type))o.off=true;  /* switched off in the table (Enabled = No) until the script turns it on */if(it.TMON)o.timerOn=true;if(it.TMIN)o.timerInterval=it.TMIN;if(it.HTEV)o.hitEvent=true;
    if(it.type==='Wall'||it.type==='Ramp'){o.h=[Math.round((it.HTBT||0)*10)/10,Math.round((it.HTTP===undefined?50:it.HTTP)*10)/10];if(it.raw.DROP)o.droppable=new DataView(it.raw.DROP.buffer,it.raw.DROP.byteOffset,4).getInt32(0,true)!==0;if(it.CLDW===false)o.collidable=false}
    if(it.type==='Primitive'){if(it.CLDR===false)o.collidable=false;if(it.ISTO)o.toy=true;if(it.DILT>0.001)o.dl=r5(it.DILT);o.rt=[0,1,2,3,4,5,6,7,8].map(i=>Math.round((it['RTV'+i]||0)*1000)/1000);if(it.VSIZ)o.sz=it.VSIZ.map(v=>Math.round(v*1000)/1000)}
    if((it.VSBL===false&&!(it.type==='Wall'&&(T.version||0)<800&&it.SVBL!==false)/* only its top is unseen: 1942's planes are pictures on such walls */)||it.RVIS===false)o.vis=false;if(it.IMAG)o.img=it.IMAG;
    if(it.type==='Flasher'){o.x=it.FLAX||0;o.y=it.FLAY||0;o.fh=it.FHEI===undefined?50:it.FHEI;o.vis=it.FVIS!==false;o.op=it.FALP===undefined?100:(T.version||0)<800?it.FALP/2.55:it.FALP;if(it.COLR)o.col=it.COLR;if(it.IMAB)o.imgb=it.IMAB}
    if(it.type==='Spinner'&&it.SVIS===false)o.vis=false;
    /* a score wheel (EM reel): its place is on the picture behind the table, which counts 1000 x 750 whatever its real size */
    if(it.type==='DispReel'&&it.raw){const fl=(t,i,d)=>{const r=it.raw[t];return r&&r.length>=i*4+4?new DataView(r.buffer,r.byteOffset,r.byteLength).getFloat32(i*4,true):d},it4=(t,d)=>{const r=it.raw[t];return r&&r.length>=4?new DataView(r.buffer,r.byteOffset,r.byteLength).getInt32(0,true):d};
      const x=Math.min(fl('VER1',0,0),fl('VER2',0,0)),y=Math.min(fl('VER1',1,0),fl('VER2',1,0)),im=imgFile(it.IMAG),bc=it.raw.CLRB;
      o.reel={x:r5(x),y:r5(y),w:it.WDTH||30,h:it.HIGH||40,n:clamp(Math.round(fl('RCNT',0,5)),1,32),sp:fl('RSPC',0,4),rng:clamp(Math.round(fl('RANG',0,9)),0,511),st:Math.max(1,Math.round(fl('MSTP',0,2))),ut:it.UPTM||50,cols:it4('UGRD',0)?Math.max(1,it4('GIPR',1)):0,tr:!!it4('TRNS',0),vis:it4('VISI',1)!==0,bc:bc&&bc.length>=3?[bc[0],bc[1],bc[2]]:null,img:im||null}}
    if(it.type==='Textbox'&&it.TEXT)o.text=it.TEXT;if(it.type==='LightSeq'){o.coll=it.COLC||'';o.ctr=[it.CTRX||0,it.CTRY||0];o.upt=it.UPTM||25}if(it.type==='Light'||it.type==='Bumper'&&(T.version||0)<800){o.state=it.STAT||0;if(it.BPAT)o.blink=it.BPAT;if(it.BINT)o.blinkInterval=it.BINT}
    objIdx.set(it.NAME.toLowerCase(),objects.length);objects.push(o)}
  // one picture over old Visual Pinball's whole view (see oldView): it becomes the playfield picture and is painted onto the walls that have no picture of their own
  let OV=null;if((T.version||0)<800&&!(g0.IMAG&&T.images[g0.IMAG.toLowerCase()])&&typeof OffscreenCanvas!=='undefined'){const d=T.items.find(i=>i.type==='Decal'&&i.BGLS&&i.VCEN&&(i.WDTH||0)>=900&&(i.HIGH||0)>=650&&i.IMAG&&T.images[i.IMAG.toLowerCase()]),im=d&&T.images[d.IMAG.toLowerCase()];
    if(im&&im.data)try{const bm=await createImageBitmap(new Blob([im.data],{type:im.mime})),cv=new OffscreenCanvas(bm.width,bm.height),c2=cv.getContext('2d');c2.fillStyle='#000';c2.fillRect(0,0,bm.width,bm.height);c2.drawImage(bm,0,0);const id=c2.getImageData(0,0,bm.width,bm.height);
      const r=oldView(T.items.filter(i=>!i.outside).map(i=>i.type==='Wall'&&i.raw&&i.raw.INNR&&i.raw.INNR.length>=4&&i.raw.INNR[0]===0&&i.raw.INNR[1]===0?Object.assign({},i,{outerWall:true}):i),g0,(pts,open)=>vpSpline(pts,!open),id.data,bm.width,bm.height);
      const jpg=async cv=>new Uint8Array(await (await cv.convertToBlob({type:'image/jpeg',quality:0.93})).arrayBuffer()),pc=new OffscreenCanvas(r.pf.w,r.pf.h);pc.getContext('2d').putImageData(new ImageData(r.pf.px,r.pf.w,r.pf.h),0,0);
      T.images['$overlay']={name:'overlay view',data:await jpg(cv),mime:'image/jpeg',w:bm.width,h:bm.height};T.images['$overlaypf']={name:'overlay playfield',data:await jpg(pc),mime:'image/jpeg',w:r.pf.w,h:r.pf.h};
      const q=r.eye,ce=Math.cos(q[0]),se=Math.sin(q[0]),x0=d.VCEN[0]-d.WDTH/2,y0=d.VCEN[1]-d.HIGH/2,VX=x=>x/k+L0,VY=y=>B0-y/k;d.$done=true;
      const HW=r.pf.w,HH=r.pf.h,HP=r.pf.px,dark=(i,j)=>i>=0&&j>=0&&i<HW&&j<HH&&HP[(j*HW+i)*4]+HP[(j*HW+i)*4+1]+HP[(j*HW+i)*4+2]<60;
      // black in the picture is see-through: a lamp shows only through its black window (an arrow, the magic mirror). The outline of the biggest black spot within the lamp's circle
      const hole=(vx,vy,rad)=>{const i0=(vx-L0)/(R0-L0)*HW,j0=(vy-T0)/(B0-T0)*HH,R2=rad/(R0-L0)*HW*1.15,seen=new Set();let big=null;for(let j=Math.floor(j0-R2);j<=j0+R2;j+=2)for(let i=Math.floor(i0-R2);i<=i0+R2;i+=2){if(Math.hypot(i-i0,j-j0)>R2||!dark(i,j)||seen.has(j*HW+i))continue;const st=[[i,j]],b=[];seen.add(j*HW+i);while(st.length&&b.length<60000){const [a,c]=st.pop();b.push([a,c]);for(const [x,y] of [[a+1,c],[a-1,c],[a,c+1],[a,c-1]])if(dark(x,y)&&!seen.has(y*HW+x)&&Math.hypot(x-i0,y-j0)<R2*1.6){seen.add(y*HW+x);st.push([x,y])}}if(!big||b.length>big.length)big=b}
        if(!big||big.length<40)return null;const M=new Set(big.map(q=>q[1]*HW+q[0])),on=(i,j)=>M.has(j*HW+i);let [i,j]=big.reduce((a,b)=>b[1]<a[1]||(b[1]===a[1]&&b[0]<a[0])?b:a);const si=i,sj=j,D=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]],C=[[i,j]];let dir=0;for(let n=0;n<6000;n++){let ok=false;for(let q=0;q<8;q++){const e=(dir+6+q)%8,x=i+D[e][0],y=j+D[e][1];if(on(x,y)){i=x;j=y;dir=e;ok=true;break}}if(!ok||(i===si&&j===sj))break;C.push([i,j])}
        const rdp=(a,b)=>{let m=0,k=-1;const A=C[a],B=C[b],l=Math.hypot(B[0]-A[0],B[1]-A[1]);for(let n=a+1;n<b;n++){const d=l<1e-6?Math.hypot(C[n][0]-A[0],C[n][1]-A[1]):Math.abs((B[0]-A[0])*(A[1]-C[n][1])-(A[0]-C[n][0])*(B[1]-A[1]))/l;if(d>m){m=d;k=n}}return m>1.6?rdp(a,k).concat(rdp(k,b)):[A]};
        const O=C.length>8?rdp(0,C.length-1):C;return O.length<3?null:O.map(q=>[(q[0]+0.5)/HW*(R0-L0)+L0,(q[1]+0.5)/HH*(B0-T0)+T0])};
      // the frame round the whole table: the people painted leaning over it would end up on it, so it gets its own middle colour
      const plain=(Q,top)=>{const cc=c2,v=[];for(let i=0;i<Q.length;i++){const a=Q[i],b=Q[(i+1)%Q.length];for(let t=0;t<1;t+=0.02){const g=r.at(VX(a[0]+(b[0]-a[0])*t),VY(a[1]+(b[1]-a[1])*t),top),x=Math.round(g[0]*bm.width/1000),y=Math.round(g[1]*bm.height/750);if(x>=0&&y>=0&&x<bm.width&&y<bm.height){const p=(y*bm.width+x)*4;v.push([id.data[p],id.data[p+1],id.data[p+2]])}}}
        if(v.length<20)return [0.5,0.5,0.5];return [0,1,2].map(c=>{const s=v.map(q=>q[c]).sort((a,b)=>a-b);return s[s.length>>1]/255})};
      OV={hole,plain,uv:(x,y,z)=>{const v=r.at(VX(x),VY(y),z);return [clamp((v[0]-x0)/d.WDTH,0.001,0.999),clamp(1-(v[1]-y0)/d.HIGH,0.001,0.999)]},eye:[X((L0+R0)/2+q[3]),Y(q[2]*ce+q[1]*se)],
        tri:(g,A,B,C,z,m,n)=>{/* cut big faces up, so the picture keeps its perspective */const l=[Math.hypot(A[0]-B[0],A[1]-B[1]),Math.hypot(B[0]-C[0],B[1]-C[1]),Math.hypot(C[0]-A[0],C[1]-A[1])],i=l.indexOf(Math.max(...l));if(l[i]>0.06&&n<9){const V=[A,B,C],a=V[i],b=V[(i+1)%3],c=V[(i+2)%3],h=[(a[0]+b[0])/2,(a[1]+b[1])/2];OV.tri(g,a,h,c,z,m,n+1);OV.tri(g,h,b,c,z,m,n+1);return}
          const s0=g.mark;for(const p of [A,B,C])g.V([p[0],p[1],Z(z)+0.0002],[0,0,1],[1,1,1],OV.uv(p[0],p[1],z),m);g.T(s0,s0+1,s0+2)}};
      g0.IMAG='$overlaypf';notes.push('its artwork is one picture laid over the whole screen: projected back onto the table')}catch(e){OV=null;console.log('overlay picture: '+e.message)}}
  // the plastic inserts of newer tables are models in holes of the playfield: a clear cover, and under it a reflector that the script makes shine: Lampz.Callback(7) = "DisableLighting p7on, 100,"
  /* only where the playfield's picture can have holes, and not in a table with baked lighting, which brings its own light for its inserts (Iron Man) */
  const INS=new Map(),INSP=[],holey=(()=>{const im=T.images[(g0.IMAG||'').toLowerCase()],d=im&&im.data;if(!d||d.length<40||T.items.filter(i=>i.type==='Primitive'&&i.ADDB===true).length>100/* a few are only the lamps of a VR backglass (Cyclone) */)return false;if(d[0]===0x89)return d[25]===6||d[25]===4;if(d[0]===0x52&&d[8]===0x57)return d[15]===0x58?!!(d[20]&16):d[15]===0x4c&&!!(d[24]&16);return false})();if(holey)for(const m of SRC.matchAll(/"\s*DisableLighting\w*\s+(\w+)\s*,\s*([\d.]+)?/gi))INS.set(m[1].toLowerCase(),+m[2]||1);
  if(INS.size)for(const it of T.items)if(it.type==='Primitive'&&it.VPOS&&INS.has((it.NAME||'').toLowerCase())&&it.VPOS[2]>-60&&it.VPOS[2]<8)INSP.push(it.VPOS);
  for(let it of T.items){curIns=0;curObj=it.NAME?objIdx.get(it.NAME.toLowerCase()):-1;
    {const ln=(it.NAME||'').toLowerCase(),mov=it.type==='Primitive'&&MOVE.has(ln);
     curUnlit=false;curGlow=null;curDyn=it.NAME&&(DYN.has(ln)||mov||it.type==='Primitive'&&/bump/.test(ln)&&/cap/i.test(ln+' '+(it.IMAG||''))/* its bulb lights it */)?{name:it.NAME,hidden:it.VSBL===false||it.RVIS===false}:null;
      curSee=((it.type==='Ramp'&&!(it.TYPE>0))||(it.type==='Wall'&&(FLOAT.has(it.NAME)||((it.HTBT||0)>=45&&FLOATTOPS.some(t=>Math.abs(t-it.HTBT)<=10))))||(it.type==='Primitive'&&/ramp|gutter|trough|platform|upper|habitrail/i.test(it.NAME||'')))?(it.NAME||'?'):false;  /* ramps and raised levels: can be drawn see-through (the Clear ramps option) */
      curAlpha=null;curDL=0;curSoft=false;if(it.type==='Ramp'){const m=mat(it.MATR);if(m&&m.opActive&&m.opacity<0.98)curAlpha=Math.round(Math.max(0.12,m.opacity)*100)/100;
        /* Visual Pinball 9: a ramp drawn with its picture's own see-through (Hockey Pinball's glass round the rink: 35 %) */
        if((T.version||0)<800&&it.ALPH===1&&it.IMAG){const im=T.images[it.IMAG.toLowerCase()];if(im&&im.data&&/png/.test(im.mime||'')){if(im.$ma===undefined){im.$ma=1;try{const b=await createImageBitmap(new Blob([im.data],{type:im.mime})),c=new OffscreenCanvas(32,32),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(b,0,0,32,32);b.close();const p=g.getImageData(0,0,32,32).data;let s=0,lo=255,hi=0,mid=0;for(let i=3;i<p.length;i+=4){s+=p[i];lo=Math.min(lo,p[i]);hi=Math.max(hi,p[i]);if(p[i]>16&&p[i]<225)mid++}if(lo>8&&hi<235)im.$ma=s/1024/255;else im.$soft=mid>70}catch(_){}}if(im.$ma<0.95)curAlpha=Math.round(Math.max(0.12,im.$ma)*100)/100}
          /* a soft glow on a flat ramp: how a Visual Pinball 9 table paints a lamp's light; the script swaps its picture to fade it (Fish Tales). A picture that isn't in the file is one the script sets */
          if(!it.TYPE&&it.NAME&&(im?im.$soft&&SWAP.size&&!/plast/i.test(it.IMAG):DYN.has(it.NAME.toLowerCase())||new RegExp('[,( ]\\s*'+it.NAME+'\\s*,\\s*"','i').test(SRC))){curSoft=true;curSee=false;curDyn=curDyn||{name:it.NAME,hidden:it.VSBL===false||it.RVIS===false}}}
        /* before pictures had an alpha of their own: a fine chequered picture with one see-through colour, laid small over the ramp, looks like half-clear plastic (1942's "TransFull") */
        if((T.version||0)<800&&it.IMAG&&!it.TYPE){const im=T.images[it.IMAG.toLowerCase()];if(im&&im.data&&im.trns!==undefined&&im.w<=256&&im.h<=256&&!/jpe?g/.test(im.mime||'')){if(im.$dz===undefined){im.$dz=null;try{const b=await createImageBitmap(new Blob([im.data],{type:im.mime})),c=new OffscreenCanvas(b.width,b.height),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(b,0,0);const w=b.width,h=b.height,p=g.getImageData(0,0,w,h).data,K=[im.trns&255,(im.trns>>8)&255,(im.trns>>16)&255],on=i=>Math.abs(p[i*4]-K[0])+Math.abs(p[i*4+1]-K[1])+Math.abs(p[i*4+2]-K[2])>=8;b.close();let n=0,ch=0,s=[0,0,0];for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,v=on(i);if(v){n++;for(let q=0;q<3;q++)s[q]+=p[i*4+q]}if(x&&v!==on(i-1))ch++}const f=n/(w*h);if(f>0.12&&f<0.88&&ch>w*h*0.15)im.$dz={a:f,c:s.map(v=>v/n/255)}}catch(_){}}
          if(im.$dz){curAlpha=Math.round(clamp(im.$dz.a,0.15,0.6)*100)/100;it=Object.assign({},it,{IMAG:'',COLR:im.$dz.c})}}}}  /* a ramp in a see-through material (12 Days: Opacity80) */
     // a model the script moves or turns: remember how it was placed, so the game can place it again from the script's values
     if(mov)curDyn.move={rt:[0,1,2,3,4,5,6,7,8].map(i=>it['RTV'+i]||0),pos:it.VPOS||[0,0,0],sz:it.VSIZ||[1,1,1]}}
    if(curDyn&&curDyn.hidden)it=Object.assign({},it,{VSBL:true,RVIS:true});
    // decorations that sit wholly outside the playfield's sides (rails, side boards, parts hidden in the cabinet) are not drawn: the game builds its own cabinet there
    {let xs=[];if(it.VCEN)xs=[it.VCEN[0]];if(it.VPOS)xs=[it.VPOS[0]];for(const p of (it.pts||[]))xs.push(p.x);
     if(it.type==='Primitive'&&it.mesh){const v=it.mesh.v,M=vpMatrix(it);xs=[];for(let i=0;i<v.length;i+=8*Math.max(1,Math.floor(v.length/8/200)))xs.push(M4.pt(M,[v[i],v[i+1],v[i+2]])[0])}
     if(xs.length&&(Math.max(...xs)<=L0+1||Math.min(...xs)>=R0-1)&&!/Light|Kicker|Trigger|Flipper|Plunger|Timer/.test(it.type))it=Object.assign({},it,{VSBL:false,RVIS:false,outside:true})}
    // how far drawn parts reach past the playfield's sides (a wire ramp over the side wall): the cabinet is built that much wider
    if(!it.outside&&it.VSBL!==false&&it.RVIS!==false&&/Wall|Ramp|Primitive|Rubber/.test(it.type)){let xs=[];const hw=it.type==='Ramp'?Math.max(it.WDBT||0,it.WDTP||0)/2:0;
      for(const p of (it.pts||[]))xs.push(p.x-hw,p.x+hw);if(it.type==='Primitive'&&it.mesh){const v=it.mesh.v,M=vpMatrix(it);for(let i=0;i<v.length;i+=8*Math.max(1,Math.floor(v.length/8/200)))xs.push(M4.pt(M,[v[i],v[i+1],v[i+2]])[0])}
      if(xs.length&&Math.max(...xs)-Math.min(...xs)<0.7*(R0-L0)){OVER[0]=Math.max(OVER[0],Math.min(90,L0-Math.min(...xs)));OVER[1]=Math.max(OVER[1],Math.min(90,Math.max(...xs)-R0))}}
    // and past its back end (Spider Man's flashers and lamps stand behind the playfield): the cabinet's back wall goes that much further back
    if(!it.outside&&it.VSBL!==false&&it.RVIS!==false&&it.FVIS!==false&&/Wall|Ramp|Primitive|Rubber|Flasher/.test(it.type)){let ys=[];for(const p of (it.pts||[]))ys.push(p.y);if(it.type==='Primitive'&&it.mesh){const v=it.mesh.v,M=vpMatrix(it);for(let i=0;i<v.length;i+=8*Math.max(1,Math.floor(v.length/8/200)))ys.push(M4.pt(M,[v[i],v[i+1],v[i+2]])[1])}
      if(ys.length&&Math.max(...ys)-Math.min(...ys)<0.5*(B0-T0))OVER[2]=Math.max(OVER[2]||0,Math.min(200,T0-Math.min(...ys)))}  // (not rails that run across the whole table)
    if(++ti%20===0){progress(ti/T.items.length*0.5);await new Promise(r=>setTimeout(r,0))}
    try{switch(it.type){
    case 'Wall':{
      if((T.version||0)<1000&&it.raw.INNR&&it.raw.INNR.length>=4&&it.raw.INNR[0]===0&&it.raw.INNR[1]===0)it=Object.assign({},it,{VSBL:false,outerWall:true});  /* an old table's outer wall (Inner off): its points go round the whole table; the ball plays inside it, so it has no top and pushes nothing out */
      if(it.CLDW===false&&COLT.has((it.NAME||'').toLowerCase()))it=Object.assign({},it,{CLDW:true});  /* off at first, and switched on by the script while playing */
      const Pp=vpSpline(it.pts,true);if(Pp.length===2&&(T.version||0)>=1000&&it.CLDW!==false&&(it.HTBT||0)<45&&(it.HTTP===undefined?50:it.HTTP)>2)addPolyCol(Pp,true,{top:Z(it.HTTP===undefined?50:it.HTTP),kind:/metal/i.test(it.SIMA||'')?'metal':'wood',e:clamp(it.ELAS===undefined?0.3:it.ELAS,0.1,0.9)});  /* a wall of just two points: a thin fence */if(Pp.length<3)break;
      {let a2=0;for(let i=0;i<Pp.length;i++){const p1=Pp[i],p2=Pp[(i+1)%Pp.length];a2+=p1[0]*p2[1]-p2[0]*p1[1]}if(Math.abs(a2)/2<4&&((T.version||0)<1000||Math.max(Math.max(...Pp.map(p=>p[0]))-Math.min(...Pp.map(p=>p[0])),Math.max(...Pp.map(p=>p[1]))-Math.min(...Pp.map(p=>p[1])))<0.2))break}  /* (a newer table's wall drawn as one thin line, or as a tiny peg, does stop the ball: the low stops of Tales of the Arabian Nights' captive balls) a wall whose points all sit together (no area: the Jetsons' Wall50 in its shooter lane) is nothing in Visual Pinball */const top=it.HTTP===undefined?50:it.HTTP,bot=it.HTBT||0;if(it.outerWall&&it.CLDW!==false&&bot<45){let ar=0,x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(let i=0;i<Pp.length;i++){const a=Pp[i],b=Pp[(i+1)%Pp.length];ar+=a[0]*b[1]-b[0]*a[1];x0=Math.min(x0,a[0]);x1=Math.max(x1,a[0]);y0=Math.min(y0,a[1]);y1=Math.max(y1,a[1])}
        if(x1-x0>0.7*(R0-L0)&&y1-y0>0.7*(B0-T0)&&(!P.outer||Math.abs(ar)>P.outer.ar))P.outer={ar:Math.abs(ar),pts:Pp.map(p=>[r5(X(p[0])),r5(Y(p[1]))]).flat()}}  /* the ball always stays inside it, whatever height it flies at */
      wallTops[(it.NAME||'').toLowerCase()]=top;
      // a solid wall block (a slingshot, an island): the game pushes out a ball that ever ends up inside it
      if(FLOOR.has(it.NAME)){P.floors.push({top:r5(Z(top)),pts:Pp.map(p=>[r5(X(p[0])),r5(Y(p[1]))]).flat(),float:FLOAT.has(it.NAME)||undefined,n:it.NAME});
        if(FLOAT.has(it.NAME)&&it.CLDW!==false&&top-bot>=20&&T.items.some(q=>q.NAME!==it.NAME&&q.type==='Wall'&&FLOAT.has(q.NAME)&&Math.abs((q.HTTP===undefined?50:q.HTTP)-bot)<=5))addPolyCol(Pp,true,{top:Z(top)-0.002,bot:Z(bot)-0.004,kind:'wood',e:0.3});  /* a higher level standing on a lower one: its edge stops a ball down there (Super Mario's kart track) */
        it=Object.assign({},it,{CLDW:false})}
      else if((T.version||0)<800&&!it.outerWall&&it.CLDW!==false&&bot<5&&top>=30&&top<=200){let a2=0;for(let i=0;i<Pp.length;i++){const p1=Pp[i],p2=Pp[(i+1)%Pp.length];a2+=p1[0]*p2[1]-p2[0]*p1[1]}
        if(Math.abs(a2)/2>1500)P.floors.push({top:r5(Z(top)),pts:Pp.map(p=>[r5(X(p[0])),r5(Y(p[1]))]).flat(),float:true})}  /* an old table's solid wall block: a ball flying off a ramp can land on its top and roll there, as in Visual Pinball (the Jetsons' shot: off Ramp15 onto Wall90) */
      if(!it.outerWall&&it.CLDW!==false&&bot<45&&top>2&&Pp.length>=3)P.solids.push({obj:curObj,pts:Pp.map(p=>[r5(X(p[0])),r5(Y(p[1]))]).flat()});
      if(it.CLDW!==false&&bot<45&&top>2){const o={top:Z(top),kind:/metal/i.test(it.SIMA||'')?'metal':'wood',e:clamp(it.ELAS===undefined?0.3:it.ELAS,0.1,0.9)};
        // slingshot edges (marked on the wall's points) kick the ball away and tell the script
        if(it.pts.some(p=>p.sling)&&Pp.length===it.pts.length){for(let i=0;i<Pp.length;i++){const a=Pp[i],b=Pp[(i+1)%Pp.length];seg(X(a[0]),Y(a[1]),X(b[0]),Y(b[1]),it.pts[i].sling?{kind:'vsling',e:0.6,id:Math.round(it.SLGF||80),top:Z(top)}:o)}}
        else addPolyCol(Pp,true,o)}
      else if(it.CLDW!==false&&bot>=45&&top>bot&&FLOATTOPS.some(t=>Math.abs(t-bot)<=10))addPolyCol(Pp,true,{top:Z(top),bot:Z(bot),kind:/metal/i.test(it.SIMA||'')?'metal':'wood',e:clamp(it.ELAS===undefined?0.3:it.ELAS,0.1,0.9)});  /* a wall standing on an upper playfield stops balls up there only */
      if(it.VSBL===false&&it.SVBL===false)break;  // the top and the sides are shown or hidden separately
      // the sides wear the wall's side picture (bricks on Zelda's castle), wrapped once round the wall, its top edge at the top
      const pts=ccw(Pp.map(p=>[X(p[0]),Y(p[1])])),z0=Z(bot),z1=Z(top),ovF=OV&&!it.outerWall&&Math.max(...pts.map(p=>p[0]))-Math.min(...pts.map(p=>p[0]))>W*0.7&&Math.max(...pts.map(p=>p[1]))-Math.min(...pts.map(p=>p[1]))>L*0.7?OV.plain(pts,top):null,sim=imgFile(it.SIMG)||(OV&&!ovF?imgFile('$overlay'):null),ovS=OV&&!ovF&&!imgFile(it.SIMG),gs=geo(sim),sc=sim?[1,1,1]:ovF?ovF:((T.version||0)<800&&it.COLR?it.COLR:mcol(it.SIMA,[0.7,0.7,0.75]));  /* an old wall's sides: its colour */
      {let per=0;const cum=[0];for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];per+=Math.hypot(b[0]-a[0],b[1]-a[1]);cum.push(per)}per=per||1;
       /* where the author set the picture's position by hand at two or more points (Hockey's player cards: the whole picture on the front), it runs evenly between those */
       let US=null;{const fx=[];for(const p of it.pts)if(p.tc!==undefined){let k=-1,bd=1e-6;pts.forEach((q,i)=>{const d=(q[0]-X(p.x))**2+(q[1]-Y(p.y))**2;if(d<bd){bd=d;k=i}});if(k>=0&&!fx.some(f=>f[0]===k))fx.push([k,p.tc])}
         if(fx.length>1){fx.sort((a,b)=>a[0]-b[0]);US=pts.map((q,i)=>{const seg=(i,end)=>{let j=fx.length-1;for(let n=0;n<fx.length;n++)if(fx[n][0]<=i)j=n;if(end&&fx[(j+1)%fx.length][0]===(i+1)%pts.length)return fx[(j+1)%fx.length][1];const f0=fx[j],f1=fx[(j+1)%fx.length],s0=cum[f0[0]];let len=cum[f1[0]]-s0,at=cum[end?i+1:i]-s0;if(len<=0)len+=per;if(at<0)at+=per;return f0[1]+(f1[1]-f0[1])*Math.min(1,at/(len||1))};return [seg(i),seg(i,true)]})}}
       if(ovS&&it.SVBL!==false)for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<1e-6)continue;const sg=it.outerWall?-1:1,seen=((b[1]-a[1])*(OV.eye[0]-a[0])-(b[0]-a[0])*(OV.eye[1]-a[1]))*sg>0,n=Math.max(1,Math.ceil(l/0.05)),m=Math.max(1,Math.ceil((z1-z0)/0.06));
         for(let j=0;j<n;j++)for(let q=0;q<m;q++){const p=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],A=p(j/n),B=p((j+1)/n),h0=bot+(top-bot)*q/m,h1=bot+(top-bot)*(q+1)/m,uv=(P0,h)=>OV.uv(P0[0],P0[1],seen?h:top);  /* a side that camera could not see takes the colour of its top edge */
           gs.quad([A[0],A[1],Z(h0)],[B[0],B[1],Z(h0)],[B[0],B[1],Z(h1)],[A[0],A[1],Z(h1)],[1,1,1],mm(it.SIMA),[uv(A,h0),uv(B,h0),uv(B,h1),uv(A,h1)])}}
       else if(it.SVBL!==false)for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length],u0=US?US[i][0]:cum[i]/per,u1=US?US[i][1]:cum[i+1]/per;
         gs.quad([a[0],a[1],z0],[b[0],b[1],z0],[b[0],b[1],z1],[a[0],a[1],z1],sc,mm(it.SIMA),sim?[[u0,0],[u1,0],[u1,1],[u0,1]]:null)}}
      if(ovF)it=Object.assign({},it,{TCLR:ovF});
      if(OV&&!ovF&&it.VSBL!==false&&!imgFile(it.IMAG)){const g=geo(imgFile('$overlay')),m=mm(it.TOMA);for(const t of earcut(pts)){const A=pts[t[0]],B=pts[t[1]],C=pts[t[2]],o=(B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0]);if(o>=0)OV.tri(g,A,B,C,top,m,0);else OV.tri(g,A,C,B,top,m,0)}}
      else if(it.VSBL!==false){const oldT=(T.version||0)<800,tcl=oldT&&it.TCLR&&((it.TCLR[0]+it.TCLR[1]+it.TCLR[2])>0.02||it.DSPT===false/* it says: no table picture on it */)?it.TCLR:null,im=imgFile(it.IMAG)||(oldT&&!tcl?imgFile(g0.IMAG):null),gt=geo(im),  /* an old wall's top: its picture, else its top colour, else (black) the playfield picture */  /* an old (VP5-7) table's wall with no picture shows the playfield picture on its top (the Jetsons' apron) */
        tc=im?[1,1,1]:tcl||mcol(it.TOMA,[0.75,0.75,0.8]),s0=gt.mark;
      const dk=!im&&tcl&&tcl[0]+tcl[1]+tcl[2]<=0.02?-0.00035:0;  /* a black one gives way to a picture at the same height (Hockey's ice over its black trophy holes) */
      for(const p of pts)gt.V([p[0],p[1],z1+0.0002+dk],[0,0,1],tc,[p[0]/W,p[1]/L],mm(it.TOMA));
      // the top must face up (seen from above its triangles go counter-clockwise), or the game lights its underside
      for(const t of earcut(pts)){const A=pts[t[0]],B=pts[t[1]],Cc=pts[t[2]],cr=(B[0]-A[0])*(Cc[1]-A[1])-(B[1]-A[1])*(Cc[0]-A[0]);if(cr>=0)gt.T(s0+t[0],s0+t[1],s0+t[2]);else gt.T(s0+t[0],s0+t[2],s0+t[1])}}
      break}
    case 'Rubber':{
      const Pp=vpSpline(it.pts,true);if(Pp.length<2)break;let th=8;try{th=new DataView(it.raw.WDTP.buffer,it.raw.WDTP.byteOffset,4).getInt32(0,true)||8}catch(_){}
      const h=it.HTTP===undefined?25:it.HTTP,hv=it.HTHI===undefined?h:it.HTHI,r=th/2*k,rx=it.ROTX||0,ry=it.ROTY||0,rz=it.ROTZ||0,tilt=Math.abs(rx)>0.5||Math.abs(ry)>0.5;
      if(it.CLDR!==false&&!tilt&&h-th/2<48&&h+th/2>5)addPolyCol(Pp,true,{r,kind:'rubber',e:clamp(it.ELAS||0.8,0.3,0.95)});
      // a rubber can be tilted (RotX/RotY/RotZ about its centre): Zelda's green habitrail rings stand upright this way
      let path=Pp.map(p=>[X(p[0]),Y(p[1]),Z(hv)]);
      if(tilt||Math.abs(rz)>0.5){let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const q of path){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);y0=Math.min(y0,q[1]);y1=Math.max(y1,q[1])}
        const cx=(x0+x1)/2,cy=(y0+y1)/2,cz=Z(hv),d2r=Math.PI/180,[ax,ay,az]=[rx*d2r,ry*d2r,rz*d2r];
        path=path.map(([x,y,z])=>{let px=x-cx,py=-(y-cy),pz=z-cz;  // in Visual Pinball's frame (y down the table)
          let t=py*Math.cos(ax)-pz*Math.sin(ax);pz=py*Math.sin(ax)+pz*Math.cos(ax);py=t;
          t=px*Math.cos(ay)+pz*Math.sin(ay);pz=-px*Math.sin(ay)+pz*Math.cos(ay);px=t;
          t=px*Math.cos(az)-py*Math.sin(az);py=px*Math.sin(az)+py*Math.cos(az);px=t;
          return [cx+px,cy-py,cz+pz]})}
      if(it.VSBL!==false)tubeGeo(geo(null),path,r,mcol(it.MATR,[0.92,0.92,0.92]),MAT.rubber,true,8);
      break}
    case 'Flipper':{
      const a0=(it.ANGS||0)*Math.PI/180,a1=(it.ANGE||0)*Math.PI/180,th=a=>Math.atan2(Math.cos(a),Math.sin(a));
      const rest=th(a0);let d=th(a1)-rest;d=Math.atan2(Math.sin(d),Math.cos(d));
      const left=/left/i.test(it.NAME||'')||(!/right/i.test(it.NAME||'')&&(it.ANGE<it.ANGS));
      P.flippers.push({obj:curObj,am:it.ANGS!==undefined&&it.ANGE!==undefined?(it.ANGS+it.ANGE)/2:undefined,x:r5(X(it.VCEN[0])),y:r5(Y(it.VCEN[1])),rest:r5(rest),up:r5(rest+d),len:r5((it.FLPR||130)*k),r1:r5((it.BASR||21)*k),r2:r5((it.ENDR||13)*k),h:r5(Z(it.HGHT||50)),z:r5(Z(surfTop(it.SURF))),
        side:left?'left':'right',img:it.IMAG?imgFile(it.IMAG):null,color:(T.version||0)<800&&it.COLR?it.COLR.map(v=>r5(Math.max(0.03,v))):mcol(it.MATR,[0.95,0.95,0.95]),rubber:mcol(it.RUMA,(T.version||0)<800&&it.raw&&it.raw.FCLR?[0,1,2].map(i=>r5(Math.max(0.03,it.raw.FCLR[i]/255))):[0.85,0.1,0.1]),rub:(()=>{const iv=v=>{if(v===undefined)return undefined;if(v!==0&&Math.abs(v)<1e-30){const b=new Float32Array([v]);return new Int32Array(b.buffer)[0]}return v};  /* older tables store the rubber's size as whole numbers */
          const t=iv(it.RTHK),hh=iv(it.RHGT),w=iv(it.RWDT);return t===undefined?null:[r5(t*k),r5((hh||19)*k),r5((w||24)*k)]})(),visible:it.VSBL!==false,name:it.NAME});
      break}
    case 'Plunger':{const stroke=it.HPSL||it.STRK||80;  /* VP keeps the plunger's stroke under HPSL */const pl={obj:curObj,name:it.NAME,spd:it.SPDF===undefined?undefined:r5(it.SPDF),x:r5(X(it.VCEN[0])),hw:r5(Math.max(0.016,(it.WDTH||25)*k*0.9)),rest:r5(Y(it.VCEN[1]-stroke*0.833)),travel:r5(stroke*0.7*k)};
      /* a table can have more than one (the Jetsons: "Plunger" in the shooter lane and "PlungerKickback" in the left outlane): the shooter is the one called Plunger, or else not a kickback */
      const score=q=>/^plunger$/i.test(q.name||'')?2:/kick/i.test(q.name||'')?0:1;if(!P.plunger||score(pl)>=score(P.plunger)){if(P.plunger)(P.plungers2=P.plungers2||[]).push(P.plunger);P.plunger=pl}else(P.plungers2=P.plungers2||[]).push(pl);break}
    case 'Bumper':{
      const x=X(it.VCEN[0]),y=Y(it.VCEN[1]),r=(it.RADI||45)*k,id=P.bumpers.length;P.bumpers.push({obj:curObj,name:it.NAME,x:r5(x),y:r5(y),r:r5(r),f:it.FORC===undefined?15:r5(it.FORC)});const bst=surfTop(it.SURF),bup=bst>=40&&FLOATTOPS.some(t=>Math.abs(t-bst)<=10);circ(x,y,r*0.62,Object.assign({kind:'bumper',id,e:0.6},bup?{bot:r5(Z(bst)-0.004)}:{}));  /* one on an upper playfield works up there only */
      // each part shows only if the table says so (a table often hides the cap and puts its own model on top)
      const g=geo(null),bz=Z(surfTop(it.SURF)),old=(T.version||0)<800;if(!old){/* Visual Pinball 10 draws its own model: a wide cut cap on a stem over a skirt disc, as high as the table says (90 units if it doesn't) */const hr=it.raw&&it.raw.HISC,H=hr&&hr.byteLength>=4?new DataView(hr.buffer,hr.byteOffset,4).getFloat32(0,true):90;
        if(it.BSVS!==false||it.SKVS!==false||it.RIVS!==false||it.CAVI!==false)g.jet(x,y,bz,r,(H>5&&H<400?H:90)*k,{base:it.BSVS!==false?mcol(it.BAMA||it.BASM,[0.1,0.1,0.1]):null,skirt:it.SKVS!==false?mcol(it.SKMA,[0.7,0.1,0.1]):null,ring:it.RIVS!==false?[0.8,0.81,0.84]:null,cap:it.CAVI!==false?mcol(it.CAPM||it.MATR,[1,0.5,0.2]):null},id<32?id:-1);break}  /* bz: a bumper standing on a raised deck (the Jetsons' FlashDeck) */
      if(it.BSVS!==false)g.cyl(x,y,bz,bz+0.006,r*0.68,24,mcol(it.BAMA||it.BASM,[0.1,0.1,0.1]).map(v=>Math.max(v,0.62)),MAT.plastic,true);if(it.SKVS!==false)g.cyl(x,y,bz+0.006,bz+0.011,r*0.6,24,old&&it.SCLR?it.SCLR:mcol(it.SKMA,[0.7,0.1,0.1]),MAT.plastic,true);  /* the skirt around the stem's foot, in its material (Bowie: red) */
      if(it.RIVS!==false)g.cyl(x,y,bz+0.012,bz+0.041,r*0.4,20,[0.5,0.5,0.53],MAT.plastic,true);const bl=old&&id<32?id:-1,lampV=(g,s,side)=>{if(bl<0)return;for(let v=s;v<g.mark;v++){const o=v*14;g.v[o+13]=bl;if(side&&g.v[o+5]<0.5)for(let q=0;q<3;q++)g.v[o+6+q]=side[q]}};  /* an old bumper's cap is a lamp of its own: lit, dark or blinking (World Series of Poker), with its own color round the side */const cs0=g.mark;if(it.CAVI!==false)g.cyl(x,y,bz+0.041,bz+0.054,old?Math.max(r*0.7,(it.RADI+(it.OVRH||0))*k*0.8):r*0.7,24,old&&it.COLR?it.COLR:mcol(it.CAPM||it.MATR,[1,0.5,0.2]),MAT.gloss,true);lampV(g,cs0,it.SCLR);
      if(old&&it.IMAG&&it.CAVI!==false){const im=imgFile(it.IMAG);if(im){const gi=geo(im),cr=Math.max(r*0.7,(it.RADI+(it.OVRH||0))*k*0.8),z=bz+0.0545,s0=gi.mark;gi.V([x,y,z],[0,0,1],[1,1,1],[0.5,0.5],MAT.gloss);
        for(let i=0;i<=24;i++){const a=i/24*Math.PI*2;gi.V([x+Math.cos(a)*cr,y+Math.sin(a)*cr,z],[0,0,1],[1,1,1],[0.5+Math.cos(a)/2,0.5+Math.sin(a)/2],MAT.gloss)}for(let i=0;i<24;i++)gi.T(s0,s0+1+i,s0+2+i);lampV(gi,s0)}}  /* an old bumper's picture on its cap (the Jetsons' "2500 points") */
      break}
    case 'Kicker':{
      const x=X(it.VCEN[0]),y=Y(it.VCEN[1]),r=(it.RADI||25)*k;P.kickers.push({obj:curObj,x:r5(x),y:r5(y),r:r5(r),drain:/drain/i.test(it.NAME||''),ft:it.FATH===true||undefined,z:surfTop(it.SURF)>30?r5(Z(Math.max(30,localTop(it.SURF,it.VCEN[0],it.VCEN[1])))):undefined,rp:onRamp(it.SURF),name:it.NAME,...tunnel(it)});  /* a hole on a ramp lies as high as the ramp is there, not at its top (the boosters along Super Mario's kart track) */
      if((T.version||0)<800&&it.TYPE===1&&it.COLR){const g=geo(null);g.ring(x,y,0.0015,r*0.62,r,24,[0.02,0.02,0.02],MAT.dark);g.ring(x,y,0.0014,0,r*0.64,24,it.COLR.map(v=>v*0.8),MAT.gloss)}  /* an old hole: a black rim round a floor of its own colour */
      else if(it.TYPE!==0){const g=geo(null);g.cyl(x,y,-0.01,0.0005,r*0.8,20,[0.02,0.02,0.02],MAT.dark,false);g.ring(x,y,0.0006,r*0.8,r*0.95,20,[0.85,0.86,0.9],MAT.chrome)}
      break}
    case 'Trigger':{
      let x=X(it.VCEN[0]),y=Y(it.VCEN[1]),r=(it.RADI||25)*k;
      if(it.pts.length>2&&it.SHAP!==2&&it.SHAP!==4/* a star or a button works round its center; the outline left over from its time as a wire can lie elsewhere (FunHouse's sw74) */){const xs=it.pts.map(p=>X(p.x)),ys=it.pts.map(p=>Y(p.y));x=(Math.min(...xs)+Math.max(...xs))/2;y=(Math.min(...ys)+Math.max(...ys))/2;r=Math.max(0.01,Math.min(Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys))/2)}
      const hz=localTop(it.SURF,it.VCEN[0],it.VCEN[1]);  /* the height it works at: the floor or ramp it lies on, up to its hit height (Visual Pinball's default is 50 units) */
      P.sensors.push({obj:curObj,x:r5(x),y:r5(y),r:r5(r),name:it.NAME,h:[r5(Z(hz)),r5(Z(hz+Math.max(it.HTHI===undefined?50:it.HTHI,25)))],z:T.gen&&surfTop(it.SURF)>30?r5(Z(surfTop(it.SURF))):undefined,poly:it.pts.length>2&&it.SHAP!==2&&it.SHAP!==4?vpSpline(it.pts,true).map(p=>[r5(X(p[0])),r5(Y(p[1]))]).flat():undefined});  /* a wire trigger works over its whole outline (Cyber Race's lane is a long box), a star or button in its circle */
      if(it.VSBL!==false){const g=geo(null);g.wall(x,y-r*0.5,x,y+r*0.5,0.0016,0,0.003,[0.85,0.86,0.9],MAT.chrome)}
      break}
    case 'HitTarget':{
      const p=it.VPOS||[0,0,0],sz=it.VSIZ||[32,32,32],rz=(it.ROTZ||0)*Math.PI/180,hw=sz[0]*0.5*k,cx=X(p[0]),cy=Y(p[1]),dx=Math.cos(-rz)*hw,dy=Math.sin(-rz)*hw;
      if(it.CLDR!==false&&(p[2]||0)<45)seg(cx-dx,cy-dy,cx+dx,cy+dy,{r:0.003,kind:'target',id:++targets,e:0.35});else if((it.CLDR!==false||COLT.has((it.NAME||'').toLowerCase()))&&FLOATTOPS.some(t=>Math.abs(t-(p[2]||0))<=10))seg(cx-dx,cy-dy,cx+dx,cy+dy,{r:0.003,kind:'target',id:++targets,e:0.35,bot:r5(Z(p[2])-0.004)});  /* one on an upper playfield */else ++targets;  /* a target raised above the ball (The Exorcist's sw06 at height 60, over its lane-top arc) is out of reach */
      if(it.VSBL!==false&&it.TVIS!==false){const im=imgFile(it.IMAG),g=geo(im),s0=g.mark;if(im){const zt=Z(sz[2]*1.6),c=[1,1,1],m=MAT.gloss,F=it.TRTY===7?[[0,0.3],[0.5,0.3],[0.5,0.92],[0,0.92]]:[[0,0.05],[0.86,0.05],[0.86,0.95],[0,0.95]],S=it.TRTY===7?[[0.3,0.62],[0.32,0.62],[0.32,0.64],[0.3,0.64]]:[[0.95,0.96],[0.97,0.96],[0.97,0.98],[0.95,0.98]];  /* flat drop targets (type 7) use the left half of their picture for the face; simple ones (type 2) use nearly all of it */
        g.quad([-hw,-0.003,0.002],[hw,-0.003,0.002],[hw,-0.003,zt],[-hw,-0.003,zt],c,m,F);g.quad([hw,0.003,0.002],[-hw,0.003,0.002],[-hw,0.003,zt],[hw,0.003,zt],c,m,F);
        g.quad([-hw,-0.003,zt],[hw,-0.003,zt],[hw,0.003,zt],[-hw,0.003,zt],c,m,S);g.quad([-hw,0.003,0.002],[-hw,-0.003,0.002],[-hw,-0.003,zt],[-hw,0.003,zt],c,m,S);g.quad([hw,-0.003,0.002],[hw,0.003,0.002],[hw,0.003,zt],[hw,-0.003,zt],c,m,S)}
        else g.box(-hw,-0.003,0.002,hw,0.003,Z(sz[2]*1.6),mcol(it.MATR,[1,0.8,0.2]),MAT.gloss);/* the target's picture on its faces */g.xf(s0,M4.mul(M4.tr(cx,cy,(p[2]||0)>0?Z(p[2]):0),M4.rz(-rz)))}  /* drawn at its height when raised */
      break}
    case 'Gate':{
      const x=X(it.VCEN[0]),y=Y(it.VCEN[1]),l=(it.LGTH||100)*k,ra=(it.ROTA||0)*Math.PI/180,a=-ra,dx=Math.cos(a)*l/2,dy=Math.sin(a)*l/2,h=Z(it.HGHT||50);
      if(it.CLDR!==false)(P.gates=P.gates||[]).push({n:it.NAME,l:[x-dx,y-dy,x+dx,y+dy].map(r5),ow:[r5(Math.sin(ra)),r5(Math.cos(ra))],z:r5(Z(localTop(it.SURF,it.VCEN[0],it.VCEN[1]))),two:it.TWWA===true||undefined});
      {const st=surfTop(it.SURF);if(it.TWWA!==true&&it.CLDR!==false&&(st<40||FLOATTOPS.some(t=>Math.abs(t-st)<=10)))seg(x-dx,y-dy,x+dx,y+dy,Object.assign({kind:'gate',ow:[Math.sin(ra),Math.cos(ra)],e:0.3},st>=40?{bot:r5(Z(st)-0.004)}:{}))}
      if(it.VSBL!==false)tubeGeo(geo(null),[[x-dx,y-dy,h],[x+dx,y+dy,h]],0.0015,[0.85,0.86,0.9],MAT.chrome,false,6);break}
    case 'Ramp':{
      {const Pq=vpSpline(it.pts,false);if(Pq.length>=2&&it.CLDR!==false){
        const ln=[0];for(let i=1;i<Pq.length;i++)ln.push(ln[i-1]+Math.hypot(Pq[i][0]-Pq[i-1][0],Pq[i][1]-Pq[i-1][1]));const tt=ln[ln.length-1]||1;
        const hb=it.HTBT||0,ht=it.HTTP||0,wb=it.WDBT||75,wt=it.WDTP||60;
        // a low wire, or a one-wire guide (type 5), is a rail beside the ball's path, not a ramp to ride
        // so is a flat one too thin to roll on, lying level a little above the playfield (the arc at the end of Batman Dark Knight's launch lane)
        const dk=Math.min(hb,ht)>=40&&(it.TYPE===5||(!it.TYPE&&Math.max(wb,wt)<18))?DECK(Pq[Pq.length>>1][0],Pq[Pq.length>>1][1],Math.min(hb,ht)):null;
        if(dk!==null)for(let i=0;i<Pq.length-1;i++)seg(X(Pq[i][0]),Y(Pq[i][1]),X(Pq[i+1][0]),Y(Pq[i+1][1]),{r:it.TYPE===5?0.003:0.0012,kind:'metal',e:0.3,bot:r5(Z(dk)-0.004)});  /* a rail or a wall-thin ramp standing on a raised level guides the balls up there (Super Mario's kart track) */
        else if(Math.max(hb,ht)<20||it.TYPE===5||(!it.TYPE&&Math.max(wb,wt)<18&&Math.abs(hb-ht)<3&&Math.max(hb,ht)<45)){if(it.TYPE&&it.TYPE!==5)  /* two to four wires on the floor: the ball runs between them (Cyclone's plunger lane), so a rail on each side, open at both ends */for(const sd of [-1,1]){const hw=((it.RADX||38)+20)/2+1,E=Pq.map((p,i)=>{const a=Pq[Math.max(0,i-1)],b=Pq[Math.min(Pq.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;return [p[0]-dy/l*hw*sd,p[1]+dx/l*hw*sd]});for(let i=0;i<E.length-1;i++)if(ln[i]>28&&ln[i+1]<tt-28)seg(X(E[i][0]),Y(E[i][1]),X(E[i+1][0]),Y(E[i+1][1]),{r:0,kind:'metal',e:0.3})}
          else if(it.TYPE&&Math.min(hb,ht)<40)  /* a one-wire rail high above the playfield (Batman 66 over its plunger lane) is out of reach of a ball on the playfield */for(let i=0;i<Pq.length-1;i++)seg(X(Pq[i][0]),Y(Pq[i][1]),X(Pq[i+1][0]),Y(Pq[i+1][1]),{r:0.003,kind:'metal',e:0.4})
          /* a flat ramp lying on the playfield is a curved guide: its side walls stop the ball (the arc at the top of Ghostbusters' plunger lane) */
          if(!it.TYPE)for(const [side,wh] of [[-1,it.WLHL===undefined?62:it.WLHL],[1,it.WLHR===undefined?62:it.WLHR]]){if(!(wh>0)||Math.max(hb,ht)+wh<5)continue;  /* a ramp sunk below the playfield (Pink Floyd's Ramp011 at -80) has walls the ball never meets */const E=Pq.map((p,i)=>{const a=Pq[Math.max(0,i-1)],b=Pq[Math.min(Pq.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,w=(wb+(wt-wb)*ln[i]/tt)/2;return [p[0]-dy/l*w*side,p[1]+dx/l*w*side]});
            for(let i=0;i<E.length-1;i++)if(ln[i]>28&&ln[i+1]<tt-28)seg(X(E[i][0]),Y(E[i][1]),X(E[i+1][0]),Y(E[i+1][1]),Math.max(hb,ht)+wh<45?{kind:'metal',e:0.3,top:Z(Math.max(hb,ht)+wh)}/* a low one: a ball up on a deck goes over it (Batman Dark Knight's launch lane) */:{kind:'metal',e:0.3})}}  /* open mouths at both ends (about half a ball): a ball a little off center slides in instead of hitting the wall's end */
        else{
          /* a track with side walls that runs a little above a raised level: its sides stop a ball down on that level */
          if(!it.TYPE&&FLOAT.size)for(const [side,wh] of [[-1,it.WLHL===undefined?62:it.WLHL],[1,it.WLHR===undefined?62:it.WLHR]]){if(!(wh>10))continue;const E=Pq.map((p,i)=>{const a=Pq[Math.max(0,i-1)],b=Pq[Math.min(Pq.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,w=(wb+(wt-wb)*ln[i]/tt)/2,h=hb+(ht-hb)*ln[i]/tt,x=p[0]-dy/l*w*side,y=p[1]+dx/l*w*side,d=h>=45?DECK(x,y,h):null;return [x,y,h,d!==null&&h-d>=8?d:null]});
            for(let i=0;i<E.length-1;i++)if(E[i][3]!==null&&E[i+1][3]!==null)seg(X(E[i][0]),Y(E[i][1]),X(E[i+1][0]),Y(E[i+1][1]),{kind:'wood',e:0.3,bot:r5(Z(Math.min(E[i][3],E[i+1][3]))-0.004),top:r5(Z(Math.max(E[i][2],E[i+1][2])+wh))})}
          P.ramps.push({name:it.NAME,obj:curObj,wire:!!it.TYPE,wh:it.TYPE?undefined:r5(Z(Math.min(it.WLHL===undefined?62:it.WLHL,it.WLHR===undefined?62:it.WLHR))),pts:Pq.map((p,i)=>{const f=ln[i]/tt;return [r5(X(p[0])),r5(Y(p[1])),r5(Z(hb+(ht-hb)*f)),r5((wb+(wt-wb)*f)/2*k)]})})}}}
      const Pp=vpSpline(it.pts,false);if(Pp.length<2||it.VSBL===false||it.RVIS===false)break;
      const len=[0];for(let i=1;i<Pp.length;i++)len.push(len[i-1]+Math.hypot(Pp[i][0]-Pp[i-1][0],Pp[i][1]-Pp[i-1][1]));const tot=len[len.length-1]||1;
      const hb=it.HTBT||0,ht=it.HTTP||0,wb=it.WDBT||75,wt=it.WDTP||60,flat=!it.TYPE;
      const oc=(T.version||0)<800&&it.COLR?it.COLR:null,im=flat?imgFile(it.IMAG):null,g=geo(im),c=im?[1,1,1]:oc||mcol(it.MATR,[0.6,0.6,0.7]);  /* an old ramp: its colour (COLR) */
      const F=Pp.map((_,i)=>{const t=len[i]/tot,a=Pp[Math.max(0,i-1)],b=Pp[Math.min(Pp.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,w=(wb+(wt-wb)*t)/2;
        return {c:[X(Pp[i][0]),Y(Pp[i][1]),Z(hb+(ht-hb)*t)+(flat?0.0007:0)],s:[-dy/l*w*k,dx/l*w*k],t}});  // a flat ramp lies just above a wall top at its height (cards on an apron)
      if(flat){const wvl=Z(it.WVHL===undefined?62:it.WVHL),wvr=Z(it.WVHR===undefined?62:it.WVHR);  // the side walls' visible heights
        for(let i=0;i<F.length-1;i++){const a=F[i],b=F[i+1];const al=[a.c[0]-a.s[0],a.c[1]+a.s[1],a.c[2]],ar=[a.c[0]+a.s[0],a.c[1]-a.s[1],a.c[2]],bl=[b.c[0]-b.s[0],b.c[1]+b.s[1],b.c[2]],br=[b.c[0]+b.s[0],b.c[1]-b.s[1],b.c[2]];
          // image mode: 'world' (Visual Pinball's default) lays the picture over the whole table, 'wrap' stretches it along the ramp
          const wuv=q=>[q[0]/W,q[1]/L];g.quad(al,ar,br,bl,c,mm(it.MATR),it.ALGN===1?[[0,a.t],[1,a.t],[1,b.t],[0,b.t]]:[wuv(al),wuv(ar),wuv(br),wuv(bl)]);
          if(wvl+wvr>0&&hb+ht>1){const iw=im&&it.raw&&it.raw.IMGW&&it.raw.IMGW[0],gw=iw?g:geo(null),wu=(p,q,l)=>{if(!iw)return null;const e=l?1:-1,at=o=>it.ALGN===1?[l,o.t]:wuv([o.c[0]+e*o.s[0],o.c[1]-e*o.s[1]]),A=at(p),B=at(q);return [A,B,B,A]},wc=iw?[1,1,1]:oc||mcol(it.MATR,[0.6,0.6,0.7]);if(wvl>0){const up=[0,0,wvl];gw.quad(al,bl,V3.add(bl,up),V3.add(al,up),wc,mm(it.MATR),wu(a,b,0))}if(wvr>0){const up=[0,0,wvr];gw.quad(br,ar,V3.add(ar,up),V3.add(br,up),wc,mm(it.MATR),wu(b,a,1))}}}}
      else{const gw=geo(null),wc=(T.version||0)<800&&it.COLR?it.COLR:it.MATR&&mat(it.MATR)?mcol(it.MATR,[0.85,0.86,0.9]):[0.85,0.86,0.9],wr=Math.max(0.0012,Math.min(0.006,(it.RADI||8)*k/2));  // the wires' own colour (material) and thickness, as in Visual Pinball
        // Visual Pinball's wire types: 1 four wires, 2 two (bottom), 3 three (top wire on the left), 4 three (top on the right), 5 one wire in the middle
        const bx=(it.RADX||38)/2,top=(it.RADY||88)/2*k,WS={1:[[-1,0],[1,0],[-2,1],[2,1]],2:[[-1,0],[1,0]],3:[[-1,0],[1,0],[-2,1]],4:[[-1,0],[1,0],[2,1]],5:[[0,0]]}[it.TYPE]||[[-1,0],[1,0],[-2,1],[2,1]];
        for(const [o0,hz] of WS)tubeGeo(gw,F.map(f=>{const hw=Math.hypot(f.s[0],f.s[1])||1e-9,o=Math.abs(o0)===2?Math.sign(o0):o0*Math.min(1,bx*k/hw);return [f.c[0]+f.s[0]*o,f.c[1]-f.s[1]*o,f.c[2]+hz*top]}),wr,wc,MAT.chrome,false,6)}
      break}
    case 'Primitive':{
      if(!it.mesh)break;
      if(/^ball_?shadow/i.test(it.NAME||'')&&!it.CLDR)break;  // flat pictures a script slides under the balls: the game draws its own ball shadows, and spare ones lie beside the cabinet (Voodoo's Carnival)
      // baked lighting: a model with AddBlend is the glow one lamp throws on a part (LightMap = that lamp). It is added on top of the part, as bright as the lamp; without a picture we can read (.exr) it is left out
      const glo=it.ADDB===true;if(glo&&!imgFile(it.IMAG))break;
      curUnlit=!glo&&it.DILT===1&&!!imgFile(it.IMAG);curGlow=glo?{lmap:(it.LMAP||'').toLowerCase(),name:it.NAME,op:it.raw&&it.raw.FALP&&it.raw.FALP.length>=4?new DataView(it.raw.FALP.buffer,it.raw.FALP.byteOffset,4).getFloat32(0,true):100,col:(it.COLR||[1,1,1]).map(r5),hdr:(T.images[(it.IMAG||'').toLowerCase()]||{}).hdr}:null;if(!glo&&!curUnlit&&it.IMAG&&it.DILT>0.02&&it.DILT<1)curDL=Math.round(it.DILT*100)/100;/* shows this much of its picture without any light on it */if(curGlow||curUnlit)curSee=false;const M=vpMatrix(it),v=it.mesh.v,ix=it.mesh.i,nv=v.length/8,vis=it.VSBL!==false||(it.NAME&&DYN.has(it.NAME.toLowerCase())&&!!curDyn),coll=it.CLDR&&!it.ISTO;if(!vis&&!coll)break;
      const Pt=new Float32Array(nv*3);for(let i=0;i<nv;i++){const q=M4.pt(M,[v[i*8],v[i*8+1],v[i*8+2]]);Pt[i*3]=X(q[0]);Pt[i*3+1]=Y(q[1]);Pt[i*3+2]=Z(q[2])}if(coll&&/^playfield_mesh$/i.test(it.NAME||''))T.$pfm={Pt,ix};else if(coll){let lo=0;for(let i=2;i<nv*3;i+=3)if(Pt[i]<lo)lo=Pt[i];if(lo<-0.012)(T.$low=T.$low||[]).push({Pt,ix})}
      if(INSP.length&&!coll&&!glo&&vis&&nv&&imgFile(it.IMAG)){const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(let i=0;i<nv*3;i++){lo[i%3]=Math.min(lo[i%3],Pt[i]);hi[i%3]=Math.max(hi[i%3],Pt[i])}
        if(hi[2]<0.004&&lo[2]>-0.05&&hi[0]-lo[0]<0.1&&hi[1]-lo[1]<0.1){const on=INS.get((it.NAME||'').toLowerCase()),p=it.VPOS||[0,0,0];if(on||INSP.some(q=>Math.abs(q[0]-p[0])<4&&Math.abs(q[1]-p[1])<4)){curIns=on?Math.max(1,on):-1;curSee=false;curDL=0;curUnlit=!on;curDyn=on?{name:it.NAME,hidden:it.VSBL===false}:curDyn;
          /* pressed almost flat and laid just below the playfield, the lit part above its cover: so the hole gives them their shape */const z0=on?-0.0016:-0.0032;for(let i=2;i<nv*3;i+=3)Pt[i]=z0+(Pt[i]-hi[2])*0.02}}}
      // a sheet of clear plastic over a window in the playfield (AC/DC's small playfield below)
      {const m=mat(it.MATR);if(m&&m.opActive&&m.opacity<=0.5&&!coll&&!glo&&!curUnlit&&nv){const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(let i=0;i<nv*3;i++){lo[i%3]=Math.min(lo[i%3],Pt[i]);hi[i%3]=Math.max(hi[i%3],Pt[i])}if(hi[0]-lo[0]>W*0.2&&hi[1]-lo[1]>L*0.1&&hi[2]<0.004&&hi[2]-lo[2]<0.012)curAlpha=Math.round(Math.max(0.12,m.opacity)*100)/100}}
      // a plain box round the whole table is the table's own cabinet body (Star Trek TNG's Korpus): the game draws a cabinet of its own
      if(nv&&ix.length<900&&!imgFile(it.IMAG)&&!coll){const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(let i=0;i<nv*3;i++){lo[i%3]=Math.min(lo[i%3],Pt[i]);hi[i%3]=Math.max(hi[i%3],Pt[i])}if(lo[0]<0.02&&hi[0]>W-0.02&&hi[1]-lo[1]>L*0.85&&hi[2]-lo[2]>0.05){notes.push('left out the table\'s own cabinet body ('+it.NAME+')');break}}
      // a model named playfield_mesh replaces the playfield and wears the table's playfield picture
      if(vis){const im=imgFile(/^playfield_mesh$/i.test(it.NAME||'')?(g0.IMAG||it.IMAG):it.IMAG),g=geo(im),mt=mat(it.MATR),c=im?(mt&&mt.metal&&!glo&&!curUnlit?mt.base.map(v=>Math.pow(Math.max(v,0.12),1/2.2)):curIns&&mt?(curIns>0?mt.base:mt.base.map(v=>(v+0.06)*1.6)/* an unlit cover still catches the light of the room */):[1,1,1]):mcol(it.MATR,[0.8,0.8,0.82]),m2=mm(it.MATR),s0=g.mark;
        for(let i=0;i<nv;i++){const n=V3.norm(M4.dir(M,[v[i*8+3],v[i*8+4],v[i*8+5]]));g.V([Pt[i*3],Pt[i*3+1],Pt[i*3+2]+0.0008],[n[0],-n[1],n[2]],c,[v[i*8+6],1-v[i*8+7]],m2)}
        // Visual Pinball's triangles face the other way once the model is mirrored into our frame (its y runs down the table): flip them so the lit side faces out
        const det=M[0]*(M[5]*M[10]-M[6]*M[9])-M[4]*(M[1]*M[10]-M[2]*M[9])+M[8]*(M[1]*M[6]-M[2]*M[5]);
        // a block of wood under the whole playfield, so the holes have wooden sides (The Walking Dead): its top lies exactly at the playfield's height and must not hide the playfield's picture
        let wood=false;if(imgFile(g0.IMAG)&&!curDyn&&!/^playfield_mesh$/i.test(it.NAME||'')&&imgFile(it.IMAG)!==imgFile(g0.IMAG)){let x0=9,x1=-9,y0=9,y1=-9,zl=9;for(let i=0;i<nv*3;i+=3){x0=Math.min(x0,Pt[i]);x1=Math.max(x1,Pt[i]);y0=Math.min(y0,Pt[i+1]);y1=Math.max(y1,Pt[i+1]);zl=Math.min(zl,Pt[i+2])}wood=x1-x0>W*0.8&&y1-y0>L*0.7&&zl<-0.004}
        const flat=q=>Math.abs(Pt[ix[q]*3+2])<0.0006;
        for(let i=0;i+2<ix.length;i+=3)if(wood&&flat(i)&&flat(i+1)&&flat(i+2));else if(det>0)g.T(s0+ix[i],s0+ix[i+2],s0+ix[i+1]);else g.T(s0+ix[i],s0+ix[i+1],s0+ix[i+2])}
      if(coll&&/v.?turn/i.test((it.NAME||'')+' '+(it.IMAG||''))){let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,z1=0;for(let i=0;i<nv;i++){x0=Math.min(x0,Pt[i*3]);x1=Math.max(x1,Pt[i*3]);y0=Math.min(y0,Pt[i*3+1]);y1=Math.max(y1,Pt[i*3+1]);z1=Math.max(z1,Pt[i*3+2])}(P.vturns=P.vturns||[]).push({x0:r5(x0),x1:r5(x1),y0:r5(y0),y1:r5(y1),z:r5(z1)})}  /* a vertical U-turn: the ball goes up its curve and comes back on the upper playfield (Friday the 13th's plunger lane) */
      // a ramp that is a model (Data East Batman's plastic ramp): the ball rolls on the model itself (m3 in physics.js)
      let m3=false;if(coll&&/ramp/i.test(it.NAME||'')&&!/v.?turn/i.test((it.NAME||'')+' '+(it.IMAG||''))&&ix.length<120000&&!(/"WPC\.VBS"/i.test(SRC)&&/cGameName\s*=\s*"(sttng|tz|taf|tafg|mm|totan|t2|ngg)_/i.test(SRC))/* Star Trek, Twilight Zone and the others tried here play well with their own simpler ramps; The Shadow's launch lane ends on such a model */){const lo=[9,9,9],hi=[-9,-9,-9];for(let i=0;i<nv*3;i++){lo[i%3]=Math.min(lo[i%3],Pt[i]);hi[i%3]=Math.max(hi[i%3],Pt[i])}
        if(lo[2]<R&&hi[2]>R*2&&Math.max(hi[0]-lo[0],hi[1]-lo[1])>0.054){m3=true;(P.m3=P.m3||[]).push({n:it.NAME,v:Array.from(Pt,r5),ix:Array.from(ix)})}}
      if(coll&&!m3){const mid=[];let zc=R;if(it.$plain){let hi=-9,lo=9;for(let i=2;i<nv*3;i+=3){hi=Math.max(hi,Pt[i]);lo=Math.min(lo,Pt[i])}if(hi<=R+0.0003&&hi>R*0.6&&lo<hi-0.004)zc=hi-0.0005}  /* a post just as high as the ball's middle */for(let i=0;i+2<ix.length;i+=3){const a=ix[i],b=ix[i+1],c=ix[i+2],pts=[];
          for(const [p,q] of [[a,b],[b,c],[c,a]]){const za=Pt[p*3+2]-zc,zb=Pt[q*3+2]-zc;if((za<0)!==(zb<0)){const t=za/(za-zb);pts.push([Pt[p*3]+(Pt[q*3]-Pt[p*3])*t,Pt[p*3+1]+(Pt[q*3+1]-Pt[p*3+1])*t])}}
          if(pts.length===2&&Math.hypot(pts[0][0]-pts[1][0],pts[0][1]-pts[1][1])>1e-4){seg(pts[0][0],pts[0][1],pts[1][0],pts[1][1],{kind:'wood',e:clamp(it.ELAS||0.3,0.1,0.9)});mid.push(pts)}}
        /* a thin guide rail lying a little above or below the ball's middle, on posts (the Lord of the Rings' inlanes): the ball slipped through between the posts */
        if(RAILNAME.test(it.NAME||''))for(const zh of [0.016,0.0175,0.0145,0.012,0.0105,0.009]){const had=mid.slice(),e=Math.sqrt(R*R-(zh-R)*(zh-R))-R;for(let i=0;i+2<ix.length;i+=3){const p=[ix[i],ix[i+1],ix[i+2]],pts=[];for(let q=0;q<3;q++){const m=p[q],n=p[(q+1)%3],za=Pt[m*3+2]-zh,zb=Pt[n*3+2]-zh;if((za<0)!==(zb<0)){const t=za/(za-zb);pts.push([Pt[m*3]+(Pt[n*3]-Pt[m*3])*t,Pt[m*3+1]+(Pt[n*3+1]-Pt[m*3+1])*t])}}
          if(pts.length!==2)continue;const dx=pts[1][0]-pts[0][0],dy=pts[1][1]-pts[0][1],l=Math.hypot(dx,dy);if(l<1e-4)continue;const cx=(pts[0][0]+pts[1][0])/2,cy=(pts[0][1]+pts[1][1])/2;
          if(had.some(h=>{const ax=h[0][0],ay=h[0][1],ux=h[1][0]-ax,uy=h[1][1]-ay,l2=ux*ux+uy*uy,t=l2?clamp(((cx-ax)*ux+(cy-ay)*uy)/l2,0,1):0;return Math.hypot(ax+ux*t-cx,ay+uy*t-cy)<0.004}))continue;seg(pts[0][0],pts[0][1],pts[1][0],pts[1][1],{r:e,kind:'metal',e:clamp(it.ELAS||0.3,0.1,0.9)});mid.push(pts)}}}
      break}
    case 'Decal':{
      if(it.TEXT&&it.TYPE!==1&&!imgFile(it.IMAG)&&!it.BGLS&&!it.outside&&!it.$done&&it.VCEN&&typeof OffscreenCanvas!=='undefined'){if(!T.$txt)await textSheet();const q=it.$t||(T.items.find(o=>o.raw===it.raw)||{}).$t;if(!q)break;  /* words on the playfield (Hockey Pinball's POWER PLAY, 1942's bonus numbers) */
        const x=X(it.VCEN[0]),y=Y(it.VCEN[1]),w=q.w*k/2,h=q.h*k/2,a=-(it.ROTA||0)*Math.PI/180,oldD=(T.version||0)<800,sT=surfTop(it.SURF)||0,z=Z(sT+(oldD?2.3+0.15*decLay(x,y,w,h,a,sT):3.2)),cs=Math.cos(a),sn=Math.sin(a),Q=[[-w,-h],[w,-h],[w,h],[-w,h]].map(([u,vv])=>[x+u*cs-vv*sn,y+u*sn+vv*cs,z]),[u0,v0,u1,v1]=q.uv;
        geo(imgFile('$text')).quad(Q[0],Q[1],Q[2],Q[3],[1,1,1],MAT.gloss,[[u0,v0],[u1,v0],[u1,v1],[u0,v1]]);break}
      if(!it.VCEN||it.outside||it.$done)break;const im=imgFile(it.IMAG);if(!im)break;const x=X(it.VCEN[0]),y=Y(it.VCEN[1]),w=(it.WDTH||100)*k/2,h=(it.HIGH||100)*k/2,a=-(it.ROTA||0)*Math.PI/180;
      if((T.version||0)<800&&it.BGLS){(T.$bg=T.$bg||[]).push({img:im,x:it.VCEN[0],y:it.VCEN[1],w:it.WDTH||100,h:it.HIGH||100,r:it.ROTA||0});break}  /* an old table's backglass picture: drawn flat over old Visual Pinball's one fixed view (the Jetsons' tower domes); placed below on the part it covers */
      // decals lying over each other on the same surface are stacked in the file's order (Wallace and Gromit's cards on its apron picture), so they never fight over the same height
      const st0=surfTop(it.SURF)||0,oldD=(T.version||0)<800;/* on an old table a decal lies over the lamps (World Series of Poker's cards) */const lay=decLay(x,y,w,h,a,st0);
      const z=Z(st0+(oldD?2.3+lay*0.15:0.6+lay*0.6)),g=geo(im),  /* its wall's top, found by name (the wall may come later in the file: the Jetsons' apron cards) */
        cs=Math.cos(a),sn=Math.sin(a),Q=[[-w,-h],[w,-h],[w,h],[-w,h]].map(([u,vv])=>[x+u*cs-vv*sn,y+u*sn+vv*cs,z]);
      g.quad(Q[0],Q[1],Q[2],Q[3],[1,1,1],MAT.gloss,[[0,0],[1,0],[1,1],[0,1]]);break}
    case 'Light':{
      if(!it.VCEN)break;const x=X(it.VCEN[0]),y=Y(it.VCEN[1]),Lr={name:it.NAME,x:r5(x),y:r5(y),r:r5(Math.min(0.2,(it.RADI||50)*k)),color:(()=>{const c=it.COLR,c2=it.COL2,lum=v=>v?v[0]+v[1]+v[2]:0;return lum(c)>0.3?c:(lum(c2)>lum(c)?c2:(c||[1,1,0.6]))})(),state:it.STAT||0,obj:curObj};  /* a black or very dark colour: use the light's full colour */
      // brightness from the light's intensity; a big soft light spreads it thin
      {const I=it.BWTH===undefined?1:it.BWTH,rad=it.RADI||50;Lr.int=r5(clamp(I/10,0.12,1.2)*clamp(Math.sqrt(120/rad),0.25,1));if(Array.isArray(it.$own)){const [I0,R0]=it.$own,q0=clamp(I0/10,0.12,1.2)*clamp(Math.sqrt(120/R0),0.25,1),q=I/Math.max(I0,0.1);
          if(it.BULT){Lr.own=r5(clamp(Math.max(q0*0.65*(Math.min(0.2,R0*k)>0.05?0.15:1)*q,Math.min(I*0.02,I0*0.02*q)),0,4));Lr.r=r5(Math.min(0.5,rad*k))}else{Lr.int=r5(clamp(q0*q,0,6));if(q>1)Lr.own=r5(clamp((q-1)*0.3,0,2))}}
        else if(it.$own){Lr.own=r5(clamp(I*0.02,0,2));if(!it.BULT)Lr.own1=1;else Lr.r=r5(Math.min(0.5,rad*k))}if(it.BULT){Lr.bulb=true;if((it.BHHI||0)>130)Lr.z=r5(Z(it.BHHI))  /* only a bulb hung well above the table (a flasher, a tower top) counts as up high */}}
      /* an old table's score panel has lights of its own: they are not on the playfield (Hockey Pinball: blocks of yellow beside the penalty meter) */
      if((T.version||0)<800&&it.BGLS){Lr.x=Lr.y=-9;Lr.r=0.001;Lr.bg=1;lights.push(Lr);break}
      /* Visual Pinball 8 and 9: off is nearly black, with a border of its own colour and width */
      if((T.version||0)>=600&&(T.version||0)<800&&!OV){Lr.v9=1;{const s=surfTop(it.SURF);if(s>0)Lr.sz=r5(Z(s))}const c=it.raw&&it.raw.BCOL,w=it.raw&&it.raw.BWTH&&new DataView(it.raw.BWTH.buffer,it.raw.BWTH.byteOffset,4).getFloat32(0,true);if(c&&w>0.2&&w<20){Lr.bc=[c[0],c[1],c[2]].map(v=>r5(v/255));Lr.bw=r5(w*k)}}
      const hq=OV&&!it.BULT?OV.hole(it.VCEN[0],it.VCEN[1],it.RADI||50):null;if(hq){const pts=hq.map(p=>[r5(X(p[0])),r5(Y(p[1]))]);Lr.pts=pts;Lr.tris=earcut(pts).flat()}
      else if(it.pts.length>2&&!it.BULT&&!((T.version||0)<800&&it.SHAP===0)/* an old light set to round: its leftover outline doesn't count (Hockey Pinball's slap shot) */){const pts=vpSpline(it.pts,true).map(p=>[r5(X(p[0])),r5(Y(p[1]))]);Lr.pts=pts;Lr.tris=earcut(pts).flat()}
      /* Visual Pinball 8 and 9: a light has a picture for off and one for on, laid over the whole table like the playfield's own (Pirates, Star Wars, Mars Attacks) */
      if(T.version<800&&Lr.pts&&(it.IMG1||it.IMG2)){const a=imgFile(it.IMG1),b=imgFile(it.IMG2);if(a||b){Lr.im=[a,b];const s=surfTop(it.SURF);if(s>0)Lr.sz=r5(Z(s))}}
      if(it.BPAT)Lr.blink=it.BPAT;if(it.BINT)Lr.blinkInterval=it.BINT;lights.push(Lr);break}
    case 'Spinner':{  /* a spinner: a plate on an axle across the ball's path; the ball passing through turns it */
      const st=surfTop(it.SURF),m=mat(it.MATR);
      (P.spinners=P.spinners||[]).push({name:it.NAME,x:r5(X(it.VCEN[0])),y:r5(Y(it.VCEN[1])),z:r5(Z(st)),h:r5(Z(it.HIGH===undefined?60:it.HIGH)),len:r5((it.LGTH===undefined?80:it.LGTH)*k),rot:it.ROTA||0,
        damp:it.AFRC===undefined?0.9879:clamp(it.AFRC,0.5,0.9999),vis:it.SVIS!==false,sup:it.SSUP!==false,img:it.IMGF?imgFile(it.IMGF):null,col:m&&m.base?m.base.map(r5):[0.8,0.8,0.82]});break}
    case 'Flasher':{  /* a flasher: a flat picture (or a patch of colour) at a height, often lit and faded by the script */
      /* Visual Pinball 9 stores a flasher as a width and a height, and its strength as 0 to 255 (Hockey Pinball's logos, ads and apron writing). One far beside the table belongs to the old fixed view's backdrop */
      if((T.version||0)<800&&!(it.pts||[]).length&&it.raw&&it.raw.FSIX){const f4=t=>{const d=it.raw[t];return d&&d.length>=4?new DataView(d.buffer,d.byteOffset,4).getFloat32(0,true):100},w=f4('FSIX')/2,h=f4('FSIY')/2,fx=it.FLAX||0;if(!(w>0&&h>0)||fx<L0-120||fx>R0+120)break;
        it=Object.assign({},it,{pts:[[-w,-h],[w,-h],[w,h],[-w,h]].map(p=>({x:p[0],y:p[1],z:0,smooth:false})),ALGN:1,FALP:it.FALP===undefined?100:it.FALP/2.55})}
      if((it.pts||[]).length<3)break;const P2=vpSpline(it.pts,true);if(P2.length<3)break;
      const cx=it.FLAX||0,cy=it.FLAY||0,hh=it.FHEI===undefined?50:it.FHEI,ax=(it.FROX||0)*Math.PI/180,ay=(it.FROY||0)*Math.PI/180,az=(it.FROZ||0)*Math.PI/180;
      let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const q of P2){x0=Math.min(x0,q[0]);y0=Math.min(y0,q[1]);x1=Math.max(x1,q[0]);y1=Math.max(y1,q[1])}
      const mx=(x0+x1)/2,my=(y0+y1)/2,v=[];for(const q of P2){let x=q[0]-mx,y=q[1]-my,z=0,t;  // as Visual Pinball does: the shape is centred on its own box, turned, then put at the flasher's X, Y and height
        t=x*Math.cos(az)-y*Math.sin(az);y=x*Math.sin(az)+y*Math.cos(az);x=t;   // turned as Visual Pinball does: Z, then Y, then X, round its centre
        t=x*Math.cos(ay)+z*Math.sin(ay);z=-x*Math.sin(ay)+z*Math.cos(ay);x=t;
        t=y*Math.cos(ax)-z*Math.sin(ax);z=y*Math.sin(ax)+z*Math.cos(ax);y=t;
        const u=it.ALGN===0?(q[0]-L0)/(R0-L0):(q[0]-x0)/((x1-x0)||1),w=it.ALGN===0?(q[1]-T0)/(B0-T0):(q[1]-y0)/((y1-y0)||1);
        v.push(r5(X(x+cx)),r5(Y(y+cy)),r5(Z(hh+z)),r5(u),r5(1-w))}  /* pictures are loaded with their top at v = 1 */
      /* Visual Pinball 9 adds such a glow's colour to its picture instead of tinting it: a red flare with a green colour shines nearly white (the lamps over Hockey Pinball's ice) */
      const o9=(T.version||0)<800;if(o9&&it.ADDB&&it.IMAG&&it.COLR&&it.COLR.some(v=>v>0.02)&&it.COLR.some(v=>v<0.95)/* white leaves the picture as it is (the goal nets) */&&typeof OffscreenCanvas!=='undefined'){const im=T.images[it.IMAG.toLowerCase()],nk='$add '+it.IMAG.toLowerCase()+' '+it.COLR.map(v=>Math.round(v*255)).join('_');if(im&&im.data&&!T.images[nk])try{const bm=await createImageBitmap(new Blob([im.data],{type:im.mime})),s=Math.min(1,512/Math.max(bm.width,bm.height)),cv=new OffscreenCanvas(Math.max(1,Math.round(bm.width*s)),Math.max(1,Math.round(bm.height*s))),g=cv.getContext('2d');g.drawImage(bm,0,0,cv.width,cv.height);g.globalCompositeOperation='lighter';g.fillStyle='rgb('+it.COLR.map(v=>Math.round(v*255))+')';g.fillRect(0,0,cv.width,cv.height);g.globalCompositeOperation='destination-in';g.drawImage(bm,0,0,cv.width,cv.height);bm.close();T.images[nk]={name:'glow '+nk.slice(5),data:new Uint8Array(await (await cv.convertToBlob({type:'image/png'})).arrayBuffer()),mime:'image/png',w:cv.width,h:cv.height}}catch(_){}
        if(T.images[nk])it=Object.assign({},it,{IMAG:nk,COLR:[1,1,1]})}
      const img=imgFile(it.IMAG)||imgFile(it.IMAB);
      (P.flashers=P.flashers||[]).push({name:it.NAME,v,t:earcut(P2.map(q=>[q[0],q[1]])).flat(),img,col:(it.COLR||[1,1,1]).map(r5),op:it.FALP===undefined?100:it.FALP,add:!!it.ADDB,flat:o9||undefined,mod:it.ADDB&&it.MOVA!==undefined?r5(it.MOVA):undefined,lmap:it.LMAP||undefined,db:it.FLDB||undefined,wait:!img&&it.NAME&&new RegExp('\\b'+it.NAME.replace(/\W/g,'\\$&')+'\\s*\\.\\s*image[ab]?\\s*=','i').test(SRC)||undefined,vis:it.FVIS!==false,cx:cx,cy:cy,h0:hh,k:r5(k*1e4)/1e4});break}
    }}catch(e){notes.push(it.type+' '+(it.NAME||'')+': '+e.message)}
  }
  // the plunger tip: the first spot up the lane where the ball is clear and has room to travel up
  if(P.plunger&&P.plunger.x<W*0.5&&(/kick/i.test(P.plunger.name||'')||P.kickers.some(q=>q.x>W*0.75&&q.y<0.3&&/shoot|launch|plung/i.test(q.name||'')))/* or the ball waits in a hole at the foot of the lane (Terminator 2's gun) */){(P.plungers2=P.plungers2||[]).push(P.plunger);P.plunger=null}  /* its only plunger is the kickback of the left outlane (Star Trek TNG launches with a trigger and a kicker) */
  const noPl=!P.plunger;if(noPl)P.plunger={x:r5(W-0.02),hw:0.016,rest:0.04,travel:0.03};
  // the plunger tip sits just above anything that crosses the middle of the lane (a cover, the lane floor)
  {const pl=P.plunger,x=pl.x;let top=-1;
   for(const q of P.segments){if(q[12]>0.02)continue;  /* a lid over the lane: the ball rolls under it (Guns N' Roses) */const x0=Math.min(q[0],q[2]),x1=Math.max(q[0],q[2]),dx=q[2]-q[0],dy=q[3]-q[1];if(Math.abs(dy)>Math.abs(dx)*1.5||x0>x-0.004||x1<x+0.004)continue;
     const yAt=dx?q[1]+dy*(x-q[0])/dx:Math.max(q[1],q[3]);if(yAt<pl.rest+0.12&&yAt>pl.rest-0.08)top=Math.max(top,yAt+q[4])}
   if(top>pl.rest-0.08)pl.rest=r5(Math.max(pl.rest,top+0.002));
   if(noPl){const K=P.kickers.filter(q=>q.y<0.3&&!q.drain&&q.x>W*0.75&&(/plung|launch|shoot/i.test(q.name||'')||Math.abs(q.x-x)<0.02)).sort((a,b)=>(/plung|launch|shoot/i.test(b.name||'')-/plung|launch|shoot/i.test(a.name||''))||a.y-b.y)[0];if(K){pl.x=K.x;pl.rest=r5(K.y-R-0.012)}}}  /* no plunger at all: the script launches the ball out of a hole at the foot of the lane (Wallace and Gromit), so nothing may stand over that hole */
  // files
  if(T.$bg&&T.$bg.length){  /* old Visual Pinball drew backglass pictures flat over its one camera (inclination INCL, field of view FOVX), lined up with tall parts of the table: the Jetsons' tower domes over its tower discs. Find that view, find the tall part under each picture, and stand the picture up there, turning to face the eye */
    const th=((g0.INCL||43)+6)*Math.PI/180,c=Math.cos(th),sn=Math.sin(th),cx=(L0+R0)/2,cy=(T0+B0)/2,dist=1.4*(B0-T0),
      pj=(x,y,z)=>{const xx=x-cx,yy=y-cy,D=dist-yy*sn-z*c;return [xx/D,(yy*c-z*sn)/D]};
    // first: pictures made to fit blank plates (Wallace and Gromit's rocket, trousers, plane): the plates' outlines, seen from that camera, match the pictures' places and sizes. Paint each picture onto its plate as that camera saw it
    {const pic=n=>!!(n&&T.images[n.toLowerCase()]);  /* some old files hold leftover text there */
     const box=w=>{const Q=vpSpline(w.pts,true),zz=[];if(w.VSBL!==false)zz.push(w.HTTP||0);if(w.SVBL!==false)zz.push(w.HTBT||0,w.HTTP||0);let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const q of Q)for(const zv of zz){const v=pj(q[0],q[1],zv);x0=Math.min(x0,v[0]);x1=Math.max(x1,v[0]);y0=Math.min(y0,v[1]);y1=Math.max(y1,v[1])}return {w,Q,x:(x0+x1)/2,y:(y0+y1)/2,W:x1-x0,H:y1-y0}};
     const all=T.items.filter(w=>w.type==='Wall'&&(w.pts||[]).length>=3&&!w.outside&&!w.outerWall&&!pic(w.IMAG)&&!pic(w.SIMG)&&(w.VSBL!==false||w.SVBL!==false)&&(w.HTTP===undefined?50:w.HTTP)>=20).map(box).filter(q=>q.W>0&&q.H>0),plates=all.filter(q=>q.w.HTTP>=100&&q.w.VSBL!==false),bg=T.$bg;
     const off=(d,q,sc,tx,ty)=>{const dd=Math.hypot(sc*q.x+tx-d.x,sc*q.y+ty-d.y),rw=Math.abs(Math.log(sc*q.W/d.w)),rh=Math.abs(Math.log(sc*q.H/d.h));return dd<14&&rw<0.26&&rh<0.3?dd+20*(rw+rh):1e9};
     let cam=null;for(const d0 of bg)for(const q0 of plates){const sc=d0.w/q0.W;if(Math.abs(Math.log(sc*q0.H/d0.h))>0.3)continue;const tx=d0.x-sc*q0.x,ty=d0.y-sc*q0.y;let n=0,e=0;const m=[];for(const d of bg){let b=null,be=1e8;for(const q of plates){const o=off(d,q,sc,tx,ty);if(o<be){be=o;b=q}}if(b&&!m.some(v=>v[1]===b)){n++;e+=be;m.push([d,b])}}
       if(n>=3&&(!cam||n>cam.n||(n===cam.n&&e<cam.e)))cam={n,e,m}}
     if(cam){const M=cam.m,n=M.length,av=f=>M.reduce((a,v)=>a+f(v),0)/n,mx=av(v=>v[1].x),my=av(v=>v[1].y),ux=av(v=>v[0].x),uy=av(v=>v[0].y);let nu=0,de=0;for(const [d,q] of M){nu+=(q.x-mx)*(d.x-ux)+(q.y-my)*(d.y-uy);de+=(q.x-mx)**2+(q.y-my)**2}const sc=nu/de,tx=ux-sc*mx,ty=uy-sc*my,done=new Set(),left=[];
       for(const d of bg){let b=null,be=1e8;for(const q of all){if(done.has(q))continue;const o=off(d,q,sc,tx,ty);if(o<be){be=o;b=q}}if(!b){left.push(d);continue}done.add(b);
         const w=b.w,g=geo(d.img),cxs=sc*b.x+tx,cys=sc*b.y+ty,fit=(a,c)=>Math.abs(Math.log(a/c))<0.12?a:c,pw=fit(sc*b.W,d.w),ph=fit(sc*b.H,d.h),ra=(d.r||0)*Math.PI/180,cr=Math.cos(ra),sr=Math.sin(ra);
         const uv=(x,y,zv)=>{const v=pj(x,y,zv),dx=sc*v[0]+tx-cxs,dy=sc*v[1]+ty-cys;return [clamp((dx*cr+dy*sr)/pw+0.5,0,1),clamp(0.5-(dy*cr-dx*sr)/ph,0,1)]};
         const top=w.HTTP===undefined?50:w.HTTP,bot=w.HTBT||0,V=ccw(b.Q.map(q=>[X(q[0]),Y(q[1]),q[0],q[1]]));
         if(w.VSBL!==false){const s0=g.mark;for(const q of V)g.V([q[0],q[1],Z(top)+0.0007],[0,0,1],[1,1,1],uv(q[2],q[3],top),MAT.plastic);
           for(const t of earcut(V)){const A=V[t[0]],B=V[t[1]],C=V[t[2]],o=(B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0]);if(o>=0)g.T(s0+t[0],s0+t[1],s0+t[2]);else g.T(s0+t[0],s0+t[2],s0+t[1])}}
         if(w.SVBL!==false&&top>bot)for(let i=0;i<V.length;i++){const A=V[i],B=V[(i+1)%V.length],l=Math.hypot(B[0]-A[0],B[1]-A[1])||1,nx=(B[1]-A[1])/l*0.0004,ny=-(B[0]-A[0])/l*0.0004;if(ny>-1e-5)continue;  /* only the sides that camera saw */
           g.quad([A[0]+nx,A[1]+ny,Z(bot)],[B[0]+nx,B[1]+ny,Z(bot)],[B[0]+nx,B[1]+ny,Z(top)],[A[0]+nx,A[1]+ny,Z(top)],[1,1,1],MAT.plastic,[uv(A[2],A[3],bot),uv(B[2],B[3],bot),uv(B[2],B[3],top),uv(A[2],A[3],top)])}
         (P.painted=P.painted||[]).push([d.img,w.NAME])}
       T.$bg=[];P.unplaced=left.map(d=>[d.img,d.x,d.y,d.w,d.h]);P.oldCam=[sc,tx,ty]}}
    const cand=T.items.filter(w=>w.type==='Wall'&&(w.pts||[]).length>=3&&w.VSBL!==false&&(w.HTTP||0)>=150).map(w=>{const Pq=vpSpline(w.pts,true);let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const q of Pq){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);y0=Math.min(y0,q[1]);y1=Math.max(y1,q[1])}return {x:(x0+x1)/2,y:(y0+y1)/2,z:w.HTTP,r:Math.max(x1-x0,y1-y0)/2}}).filter(q=>q.r<120);
    cand.forEach(q=>q.p=pj(q.x,q.y,q.z));const bg=T.$bg;let best=null;
    if(cand.length>=2&&bg.length>=2){let i0=0,j0=1,dm=0;for(let i=0;i<bg.length;i++)for(let j=i+1;j<bg.length;j++){const d=Math.hypot(bg[i].x-bg[j].x,bg[i].y-bg[j].y);if(d>dm){dm=d;i0=i;j0=j}}
      for(const a of cand)for(const b of cand){if(a===b)continue;const ax=a.p[0]-b.p[0],ay=a.p[1]-b.p[1],bx=bg[i0].x-bg[j0].x,by=bg[i0].y-bg[j0].y,aa=ax*ax+ay*ay;if(aa<1e-12)continue;const sc=(ax*bx+ay*by)/aa;if(sc<=0)continue;
        const tx=bg[i0].x-sc*a.p[0],ty=bg[i0].y-sc*a.p[1];let n=0,e=0;const m=bg.map(d=>{let bq=null,bd=1e9;for(const q of cand){const dd=Math.hypot(sc*q.p[0]+tx-d.x,sc*q.p[1]+ty-d.y);if(dd<bd){bd=dd;bq=q}}if(bd<30){n++;e+=bd}return bd<30?bq:null});
        if(!best||n>best.n||(n===best.n&&e<best.e))best={n,e,sc,tx,ty,m}}}
    if(best&&best.n>=2){const {sc,tx,ty}=best;bg.forEach((d,i)=>{const q=best.m[i];if(!q)return;
      let lo=0,hi=q.z+600;for(let it2=0;it2<40;it2++){const mid=(lo+hi)/2;if(sc*pj(q.x,q.y,mid)[1]+ty>d.y)lo=mid;else hi=mid}  // the height at which the picture's middle shows where old Visual Pinball drew it
      const zc=(lo+hi)/2,p0=pj(q.x,q.y,zc),p1=pj(q.x+10,q.y,zc),ls=sc*Math.hypot(p1[0]-p0[0],p1[1]-p0[1])/10,w=d.w/ls,h=d.h/ls;
      (P.billboards=P.billboards||[]).push({img:d.img,x:r5(X(q.x)),y:r5(Y(q.y)),z:r5(Z(zc-h/2)),w:r5(w*k),h:r5(h*k),f:r5(Math.min(q.r,w/2)*k)})})}}
  const files=[],meshes=[];let n=0;
  curDyn=null;const swaps={};for(const s of SWAP){const f=imgFile(s);if(f)swaps[s.toLowerCase()]=f}
  for(const [key,g] of groups){if(!g.ix.length)continue;const mt=gmeta.get(key),img=mt.img;const name='models/part'+(n++)+(img?'_'+img.replace(/^images\//,'').replace(/\.\w+$/,''):'')+'.glb';
    files.push({name,data:glb(g,img||null,!!mt.glow&&!!img),z:true});const me={file:name,image:img||null,triangles:g.ix.length/3};if(mt.dyn){me.obj=mt.dyn.name;if(mt.dyn.hidden)me.hidden=true;if(mt.dyn.move)me.move=mt.dyn.move}if(mt.alpha)me.alpha=mt.alpha;if(mt.dl)me.dl=mt.dl;if(mt.see)me.see=mt.see;if(mt.unlit)me.unlit=true;if(mt.soft)me.soft=1;if(mt.ins)me.ins=mt.ins;if(mt.glow)me.glow=mt.glow;meshes.push(me);g.f=new Float32Array(0);g.n=0;g.vw=null;g.ix=[]/* let go as soon as it is a file */}
  const pf=imgFile(g0.IMAG),bdrop=extra.preview&&!extra.preview.shot?null:(()=>{const q=Object.values(T.images).find(i=>(extra.preview?/^(vr|pincab)[_ ]?back[_ ]?glass/i:/^(vr[_ ]?|pincab[_ ]?)?back[_ ]?glass/i).test(i.name||'')&&/png|jpeg|webp/.test(i.mime||'')&&i.w>=600&&i.w/i.h>0.8&&i.w/i.h<2.2);return q?imgFile(q.name):!extra.preview&&g0.BIMG?imgFile(g0.BIMG):null})();  /* the backglass picture of its VR room, else */  // the table's backdrop (its backglass art for desktop play)
  let ii=0;for(const [key,name] of used){progress(0.5+0.45*(ii++/Math.max(1,used.size)));const im=T.images[key];
    files.push({name,data:opts.img?await shrink(im,opts.img):im.data,z:false})}
  // the table's own sounds and music
  for(const d of extra.docs||[])files.push({name:'docs/'+d.p,data:d.data,z:false});
  const dmd={};if(extra.dmd&&/flexdmd/i.test(T.script||'')){const src=T.script.toLowerCase(),fnt=extra.dmd.filter(d=>/\.fnt$/.test(d.p)&&src.includes(d.p.split('/').pop())).map(d=>d.p.replace(/\.fnt$/,''));let di=0;
    for(const d of extra.dmd){const base=d.p.replace(/\.\w+$/,''),isF=/\.fnt$/.test(d.p),fd=/(^|\/)fonts?\//.test(d.p);if((isF||fd)&&!fnt.some(f=>base===f||base.startsWith(f+'_')||base===f.replace(/_\d+$/,'')))continue;const nm='dmd/'+(di++)+'_'+safe(d.p.split('/').pop());files.push({name:nm,data:d.data,z:false});dmd[d.p]=nm}}
  const music={};for(const m of (extra.music||T.music||[])){const nm='music/'+safe(m.name);files.push({name:nm,data:m.data,z:false});music[m.name.toLowerCase()]=nm}
  const sounds={};{let si=0;for(const sd of (T.sounds||[])){const nm='sounds/'+safe(sd.name)+'_'+(si++)+'.'+sd.ext;files.push({name:nm,data:sd.data,z:sd.ext==='wav'});sounds[sd.name.toLowerCase()]=nm}}
  const script=extra.vbs||T.script;let conv=null,hpInfo={order:[],missing:[]};
  const locked=script&&(()=>{const t=script.slice(0,4000);let bad=0;for(let i=0;i<t.length;i++){const c=t.charCodeAt(i);if(c<9||(c>13&&c<32)||c===0xFFFD)bad++}return bad>t.length*0.02})();
  if(locked)notes.push('the table\'s script is locked (encrypted by its author), so it cannot be read: the table will not play');
  if(opts.script&&script&&!locked){
    const hp=helpersFor(script);hpInfo=hp;let full='';
    const part=n=>"' ===== helper script "+n+" (from your Visual Pinball Scripts folder) =====\r\n"+HELPERS.get(n)+"\r\n";
    // a real machine's table: LoadVPM runs the core scripts there and then, after the table has set its options (UseVPMModSol, BallSize, cSingleLFlip ...), so they go in at that line
    const at=romTable(script)?/^[ \t]*LoadVPM(?:ALT)?[ \t]+"/im.exec(script):null,pre=at?script.slice(0,at.index).replace(/^[ \t]*'.*$/gm,''):'',cnt=re=>(pre.match(re)||[]).length;
    if(at&&cnt(/^[ \t]*(?:(?:Public|Private)[ \t]+)?(?:Sub|Function|Class)\b/gim)===cnt(/\bEnd[ \t]+(?:Sub|Function|Class)\b/gi)){
      const top=hp.order.filter(n=>/^controller\.vbs$/i.test(n)),late=hp.order.filter(n=>!top.includes(n));
      full=top.map(part).join('')+"' ===== the table's script =====\r\n"+script.slice(0,at.index)+late.map(part).join('')+script.slice(at.index)}
    else full=hp.order.map(part).join('')+"' ===== the table's script =====\r\n"+script;
    if(hp.missing.length)notes.push('the script loads helper scripts that were not found: '+hp.missing.join(', ')+(HELPERS.size?'':' – choose your Visual Pinball Scripts folder in the options and make the pack again'));
    if(hp.order.length)notes.push('helper scripts included: '+hp.order.join(', '));
    try{conv=VBS2JS.convert(full,{title:(T.info.TableName||file),tool:TOOL_VERSION,tolerant:true});new Function('return ('+conv.js+')');
      files.push({name:'script.js',data:new TextEncoder().encode(conv.js),z:true});
      if(conv.notes.length)files.push({name:'script-notes.txt',data:new TextEncoder().encode('Lines of the original script the converter could not turn into JavaScript:\r\n\r\n'+conv.notes.map(n=>'line '+n.line+': '+n.msg).join('\r\n')+'\r\n'),z:true})}
    catch(e){notes.push('the script could not be converted: '+e.message);conv=null}
    if(opts.vbs||!conv)files.push({name:'script.vbs',data:new TextEncoder().encode(script),z:true})}
  const backdrop=g0.BIMG&&objects.some(o=>o.reel)?imgFile(g0.BIMG):null;  /* the picture behind the table, with the score wheels on it */
  let preview=null;
  if(extra.preview&&!bdrop){  /* a picture lying in the zip is often a snapshot of the whole machine (Starship Troopers): the table's own backglass goes before it */try{if(opts.img){const im={data:new Uint8Array(await extra.preview.blob.arrayBuffer()),mime:extra.preview.blob.type||'image/png'};preview='preview.webp';files.push({name:preview,data:await shrink(im,Math.min(1024,opts.img)),z:false})}
      else{preview='preview.'+extra.preview.ext;files.push({name:preview,data:new Uint8Array(await extra.preview.blob.arrayBuffer()),z:false})}}catch(e){notes.push('preview picture: '+e.message)}}
  else if(bdrop)preview=bdrop;
  // the tunnels under the playfield as they are built: sunken ramps and wall tops to roll on, and the walls down there, diverters included (Star Trek TNG's six "subway" ramps lead to the left lock and both cannons)
  if(P.kickers.some(q=>q.sub)){const U={ramps:[],polys:[],segs:[]},us=(a,b,z0,z1,o)=>U.segs.push([r5(X(a[0])),r5(Y(a[1])),r5(X(b[0])),r5(Y(b[1])),r5(Z(z0)),r5(Z(z1)),o||null]);
    for(const it of T.items){if(!it.pts||it.pts.length<2)continue;
      if(it.type==='Ramp'&&!it.TYPE&&it.CLDR!==false&&Math.min(it.HTBT||0,it.HTTP||0)<-15){const Q=vpSpline(it.pts,false);if(Q.length<2)continue;const ln=[0];for(let i=1;i<Q.length;i++)ln.push(ln[i-1]+Math.hypot(Q[i][0]-Q[i-1][0],Q[i][1]-Q[i-1][1]));const tt=ln[ln.length-1]||1,hb=it.HTBT||0,ht=it.HTTP||0,wb=it.WDBT||75,wt=it.WDTP||60,H=i=>hb+(ht-hb)*ln[i]/tt,Wd=i=>(wb+(wt-wb)*ln[i]/tt)/2;
        U.ramps.push(Q.map((p,i)=>[r5(X(p[0])),r5(Y(p[1])),r5(Z(H(i))),r5(Wd(i)*k)]));
        for(const [sd,wh] of [[-1,it.WLHL===undefined?62:it.WLHL],[1,it.WLHR===undefined?62:it.WLHR]]){if(!(wh>10))continue;const E=Q.map((p,i)=>{const a=Q[Math.max(0,i-1)],b=Q[Math.min(Q.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;return [p[0]-dy/l*Wd(i)*sd,p[1]+dx/l*Wd(i)*sd]});for(let i=0;i<E.length-1;i++)us(E[i],E[i+1],Math.min(H(i),H(i+1)),Math.max(H(i),H(i+1))+wh)}}
      else if(it.type==='Wall'&&it.CLDW!==false&&(it.HTBT||0)<-15){const top=it.HTTP===undefined?50:it.HTTP,bot=it.HTBT||0,Q=vpSpline(it.pts,true);if(Q.length<3)continue;if(top<-15)U.polys.push([r5(Z(top)),Q.map(p=>[r5(X(p[0])),r5(Y(p[1]))]).flat()]);if(top>bot+8)for(let i=0;i<Q.length;i++)us(Q[i],Q[(i+1)%Q.length],bot,top,it.NAME)}}
    const lv=[...new Set([...U.ramps.flatMap(r=>[r[0][2],r[r.length-1][2]]),...U.polys.map(q=>q[0])].map(z=>Math.round(z/0.008)))].slice(0,8);
    for(const {Pt,ix} of T.$low||[])for(const q of lv){const zc=q*0.008+R;let n=0;for(let i=0;i+2<ix.length&&n<900;i+=3){const c=[];for(const [a,b] of [[ix[i],ix[i+1]],[ix[i+1],ix[i+2]],[ix[i+2],ix[i]]]){const za=Pt[a*3+2]-zc,zb=Pt[b*3+2]-zc;if((za<0)!==(zb<0)){const t=za/(za-zb);c.push([Pt[a*3]+(Pt[b*3]-Pt[a*3])*t,Pt[a*3+1]+(Pt[b*3+1]-Pt[a*3+1])*t])}}
      if(c.length===2&&Math.hypot(c[0][0]-c[1][0],c[0][1]-c[1][1])>1e-4){n++;U.segs.push([r5(c[0][0]),r5(c[0][1]),r5(c[1][0]),r5(c[1][1]),r5(zc-0.004),r5(zc+0.004),null])}}}
    if(U.ramps.length+U.polys.length)P.under=U}
  // the raised floor of such a table has its holes cut into its outline: a ball rolling over one falls into the tunnel
  if(base&&P.under){const Q=vpSpline(base.pts,true),in2=(x,y,F)=>{let c=false;for(let i=0,j=F.length/2-1;i<F.length/2;j=i++)if(((F[i*2+1]>y)!==(F[j*2+1]>y))&&x<(F[j*2]-F[i*2])*(y-F[i*2+1])/(F[j*2+1]-F[i*2+1])+F[i*2])c=!c;return c};
    P.pit={pts:Q.map(p=>[r5(X(p[0])),r5(Y(p[1]))]).flat(),lids:T.items.filter(i=>i.type==='Wall'&&i!==base&&i.CLDW!==false&&Math.abs(i.HTTP)<=3&&(i.HTTP>i.HTBT+8||i.HTBT>-3)&&(i.pts||[]).length>=3).map(i=>vpSpline(i.pts,true).map(p=>[r5(X(p[0])),r5(Y(p[1]))]).flat())};
    for(const k of P.kickers)if(k.sub&&[[0,0],[0.008,0],[-0.008,0],[0,0.008],[0,-0.008]].every(d=>!in2(k.x+d[0],k.y+d[1],P.pit.pts)&&!P.pit.lids.some(l=>in2(k.x+d[0],k.y+d[1],l))))k.open=1}
  // holes cut into the playfield's own model: a trigger over one is where the ball drops into the tunnel below (Twilight Zone's camera, piano and gumball holes)
  if(T.$pfm&&P.kickers.some(q=>q.sub)){const {Pt,ix}=T.$pfm,open=(x,y)=>{for(let i=0;i+2<ix.length;i+=3){const a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3;if(Pt[a+2]<-0.006||Pt[b+2]<-0.006||Pt[c+2]<-0.006)continue;
      const d1=(Pt[b]-Pt[a])*(y-Pt[a+1])-(Pt[b+1]-Pt[a+1])*(x-Pt[a]),d2=(Pt[c]-Pt[b])*(y-Pt[b+1])-(Pt[c+1]-Pt[b+1])*(x-Pt[b]),d3=(Pt[a]-Pt[c])*(y-Pt[c+1])-(Pt[a+1]-Pt[c+1])*(x-Pt[c]);if((d1>=0&&d2>=0&&d3>=0)||(d1<=0&&d2<=0&&d3<=0))return false}return true};
    for(const q of P.sensors)if(q.h[0]<0.004&&q.y>0.1&&open(q.x,q.y)&&!P.kickers.some(w=>!w.sub&&Math.hypot(w.x-q.x,w.y-q.y)<0.02))q.hole=1;
    // and a kicker at the bottom of a pit that is open to the playfield: a ball rolling over it falls in (Batman's museum scoop)
    for(const k of P.kickers)if(k.sub&&[[0,0],[0.008,0],[-0.008,0],[0,0.008],[0,-0.008]].every(d=>open(k.x+d[0],k.y+d[1])))k.open=1;
    // any other cut-out wide enough for the ball (the holes under Starship Troopers' magnets): its outline, from the edges at the playfield's height that only one triangle has
    const id=i=>Math.round(Pt[i*3]*2e4)+','+Math.round(Pt[i*3+1]*2e4),E=new Map(),at=new Map();for(let i=0;i+2<ix.length;i+=3)for(let e=0;e<3;e++){const a=ix[i+e],b=ix[i+(e+1)%3];if(Math.abs(Pt[a*3+2])>0.002||Math.abs(Pt[b*3+2])>0.002)continue;const p=id(a),q=id(b);if(p===q)continue;at.set(p,[Pt[a*3],Pt[a*3+1]]);at.set(q,[Pt[b*3],Pt[b*3+1]]);const w=p<q?p+'|'+q:q+'|'+p;E.set(w,(E.get(w)||0)+1)}
    const N=new Map();for(const [w,n] of E)if(n===1){const [a,b]=w.split('|');for(const [p,q] of [[a,b],[b,a]]){if(!N.has(p))N.set(p,[]);N.get(p).push(q)}}
    const seen=new Set(),H=[];for(const s of N.keys()){if(seen.has(s))continue;const L=[];let c=s;while(c!==undefined&&!seen.has(c)){seen.add(c);L.push(at.get(c));c=N.get(c).find(q=>!seen.has(q))}
      if(L.length<4)continue;const x=L.map(p=>p[0]),y=L.map(p=>p[1]),x0=Math.min(...x),x1=Math.max(...x),y0=Math.min(...y),y1=Math.max(...y);if(Math.min(x1-x0,y1-y0)<0.03||x1-x0>W*0.6||y1-y0>0.5||!open((x0+x1)/2,(y0+y1)/2))continue;
      const F=L.flatMap(p=>[r5(p[0]),r5(p[1])]),inF=(x,y)=>{let c=false;for(let i=0,j=L.length-1;i<L.length;j=i++)if(((L[i][1]>y)!==(L[j][1]>y))&&x<(L[j][0]-L[i][0])*(y-L[i][1])/(L[j][1]-L[i][1])+L[i][0])c=!c;return c};
      if(P.kickers.some(q=>inF(q.x,q.y))||P.sensors.some(q=>q.hole&&inF(q.x,q.y)))continue;  /* that hole works already */const mx=(x0+x1)/2,my=(y0+y1)/2,on=p=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if(((p[i][1]>my)!==(p[j][1]>my))&&mx<(p[j][0]-p[i][0])*(my-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c;return c};
      H.push({p:F,c:T.items.filter(i=>i.type==='Wall'&&i.CLDW!==false&&(i.pts||[]).length>=3&&Math.abs(i.HTTP===undefined?50:i.HTTP)<=6&&on(vpSpline(i.pts,true).map(p=>[X(p[0]),Y(p[1])]))).map(i=>(i.NAME||'').toLowerCase())})}  /* c: walls lying over it as a cover (the Brain Bug's pit) */
    if(H.length&&P.under)P.holes=H}
  const info={name:(T.info.TableName||file.replace(/\.vp(?:[xt]|js)$/i,'')).trim(),author:T.info.AuthorName||'',version:T.info.TableVersion||'',released:T.info.ReleaseDate||'',description:T.info.TableDescription||''};
  const mine=(T.sounds||[]).filter(s=>s.mine).map(s=>s.name.toLowerCase());const json={format:'pinballjs-table',version:1,mine:mine.length?mine:undefined,gen:T.gen,mod:T.$mod,cam:T.cam,name:info.name,tableName:T.name||'Table1',W:r5(W),L:r5(L),origin:[L0,B0],zBase:T.$zBase,slope:g0.SLOP||6,grav:r5(g0.GAVT>0?g0.GAVT:1.76299),tilt:r5(((a,b,d)=>a+(b-a)*d)(g0.SLOP||6,g0.SLPX>0?g0.SLPX:g0.SLOP||6,g0.TDFT>=0&&g0.TDFT<=1?g0.TDFT:0.2)),/* the slope lies between the table's easy and hard one, by its difficulty */ballImg,light:{day:g0.GLES===undefined?1:r5(g0.GLES),bloom:g0.BLST===undefined?1:r5(g0.BLST),env:g0.ENES===undefined?1:r5(g0.ENES),room:g0.LIES===0||g0.LZDI&&Math.max(...g0.LZDI)<0.01?1:undefined},playfield:pf,preview,cab:skin||undefined,backdrop:backdrop||undefined,cabV:3,railV:1,upV:1,holV:2,dmd:Object.keys(dmd).length?dmd:undefined,sounds:Object.keys(sounds).length?sounds:undefined,music:Object.keys(music).length?music:undefined,meshes,swaps,overhang:[r5(OVER[0]*k),r5(OVER[1]*k),r5((OVER[2]||0)*k)],keys:(()=>{if((T.version||0)>=1000)return undefined;const K={};for(const [key,name] of used){const im=T.images[key];if(im&&im.trns!==undefined&&(im.trns>>>0)!==0xFF000000){const v=im.trns>>>0;K[name]=[v&255,(v>>8)&255,(v>>16)&255]}}return K})(),physics:P,objects,lights,collections:(T.collections||[]).filter(c=>c.name),script:conv?{file:'script.js',notes:conv.notes.length}:null,
    from:{file,vpxVersion:T.version,info:T.info,addons:(()=>{const src=(script||'')+'\n'+[...(hpInfo.order||[])].map(n=>HELPERS.get(n)||'').join('\n'),A=new Set();let m;const re=/CreateObject\s*\(\s*"([^"]+)"/gi;while((m=re.exec(script||'')))A.add(m[1]);if(/\bDOF\s*[\(\s]\s*\d/i.test(script||''))A.add('DOF');if(extra.preview)A.add('backglass picture (.directb2s)');if((extra.music||[]).length)A.add('music folder ('+extra.music.length+' files)');return [...A]})(),helpers:{loaded:hpInfo.order,missing:hpInfo.missing},rom:/\bLoadVPM\b|VPinMAME\.Controller/i.test(script||'')?((/cGameName\s*=\s*"([^"]+)"/i.exec(script||'')||[])[1]||'yes'):null,tool:'VisualPinballJS table tool '+TOOL_VERSION,toolVersion:TOOL_VERSION,srcSize:extra.srcSize||null,srcTime:extra.srcTime||null,opts:opts.key||null,made:new Date().toISOString().slice(0,10),pictures:opts.img?('up to '+opts.img+' px WebP'):'originals',script:opts.script&&script?(extra.vbs?'own .vbs from the download ('+extra.vbsName+')':'the table\'s own')+(conv?', converted to JavaScript':''):'none',download:extra.from||null},
    notes:[...new Set(notes)],personal:T.gen&&T.gen.edited?'Made with the VisualPinballJS table editor.':T.gen?'Made by the VisualPinballJS table maker. Free to share: the seed is all anyone needs.':'A personal copy of a table made by someone else. Keep it to your own devices; share it only if the table\'s author allows it.'};
  files.unshift({name:'table.json',data:new TextEncoder().encode(JSON.stringify(json)),z:true});
  files.push({name:'info.json',data:new TextEncoder().encode(JSON.stringify({...info,from:json.from,personal:json.personal},null,1)),z:true});
  files.push({name:'README.txt',data:new TextEncoder().encode(`VisualPinballJS table pack: ${info.name}${info.author?' by '+info.author:''}\r\nMade from ${file} with the VisualPinballJS table tool ${TOOL_VERSION} on ${json.from.made}.\r\n\r\n${json.personal}\r\n\r\ntable.json   the table: size, flippers, plunger, kickers, triggers, collision edges (metres)\r\nmodels/      3D parts (glTF .glb - opens in Blender and other 3D tools)\r\nimages/      the table's pictures\r\nscript.js    the table's script, converted from VBScript to JavaScript (edit it freely)\r\nscript-notes.txt  lines the converter could not convert, if any\r\npreview.*    the picture that came with the download (shown on the backglass)\r\n`),z:true});
  return {json,files};
}
async function shrink(im,max){
  const bmp=await createImageBitmap(new Blob([im.data],{type:im.mime})),sc=Math.min(1,max/Math.max(bmp.width,bmp.height));
  const c=new OffscreenCanvas(Math.max(1,Math.round(bmp.width*sc)),Math.max(1,Math.round(bmp.height*sc)));c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);
  return new Uint8Array(await (await c.convertToBlob({type:'image/webp',quality:0.9})).arrayBuffer());
}


