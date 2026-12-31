// ---------------------------------------------------------------- Dolby AC-3 sound (own decoder, after the published standard ATSC A/52), for movies whose sound a browser can't play
// Everything is inside ac3Lib so it can run in a worker of its own. mkvSound(bytes): the first sound track of a Matroska file; ac3Decode(bytes): left and right, mixed down from however many channels there are
function ac3Lib(){
  const FRAMEK=[32,40,48,56,64,80,96,112,128,160,192,224,256,320,384,448,512,576,640],NCH=[2,1,2,3,3,4,4,5];
  // bit allocation: bands of the 253 lines, how loud a sound must be to be heard in each (for 48, 44.1 and 32 kHz), the bits a line gets
  const BND=(()=>{const a=[];for(let i=0;i<28;i++)a.push(i);for(const [w,n] of [[3,7],[6,6],[12,4],[24,5]])for(let i=0;i<n;i++){a.push(a.nx||28);a.nx=(a.nx||28)+w}a.push(253);return a})(),MASKT=(()=>{const m=new Uint8Array(256);for(let b=0;b<50;b++)for(let i=BND[b];i<BND[b+1];i++)m[i]=b;return m})();
  const LAT=(()=>{const t=new Uint8Array(256);let i=0,v=64;for(const n of [1,1,1,1,1,1,1,1,1,1,1,1,2,1,1,1,1,2,1,1,2,1,1,2,1,1,2,1,2,2,1,2,2,1,2,2,2,2,2,2,2,2,2,3,2,3,3,3,3,3,3,4,4,4,5,5,6,6,8,8,11,14,19,32]){for(let k=0;k<n;k++)t[i++]=v;v--}return t})();
  const HTH=[[0x4d0,0x4d0,0x440,0x400,0x3e0,0x3c0,0x3b0,0x3b0,0x3a0,0x3a0,0x3a0,0x3a0,0x3a0,0x390,0x390,0x390,0x380,0x380,0x370,0x370,0x360,0x360,0x350,0x350,0x340,0x340,0x330,0x320,0x310,0x300,0x2f0,0x2f0,0x2f0,0x2f0,0x300,0x310,0x340,0x390,0x3e0,0x420,0x460,0x490,0x4a0,0x460,0x440,0x440,0x520,0x800,0x840,0x840],
    [0x4f0,0x4f0,0x460,0x410,0x3e0,0x3d0,0x3c0,0x3b0,0x3b0,0x3a0,0x3a0,0x3a0,0x3a0,0x3a0,0x390,0x390,0x390,0x380,0x380,0x380,0x370,0x370,0x360,0x360,0x350,0x350,0x340,0x340,0x320,0x310,0x300,0x2f0,0x2f0,0x2f0,0x2f0,0x300,0x320,0x350,0x390,0x3e0,0x420,0x450,0x4a0,0x490,0x460,0x440,0x480,0x630,0x840,0x840],
    [0x580,0x580,0x4b0,0x450,0x420,0x3f0,0x3e0,0x3d0,0x3c0,0x3b0,0x3b0,0x3b0,0x3a0,0x3a0,0x3a0,0x3a0,0x3a0,0x3a0,0x3a0,0x3a0,0x390,0x390,0x390,0x390,0x380,0x380,0x380,0x370,0x360,0x350,0x340,0x330,0x320,0x310,0x300,0x2f0,0x2f0,0x2f0,0x300,0x310,0x330,0x350,0x3c0,0x410,0x470,0x4a0,0x460,0x440,0x450,0x4e0]];
  const BAP=(()=>{const t=new Uint8Array(64);let i=0;[1,5,2,3,2,2,4,4,4,4,4,4,4,4,8,9].forEach((n,v)=>{for(let k=0;k<n;k++)t[i++]=v});return t})(),MBITS=[0,0,0,3,0,4,5,6,7,8,9,10,11,12,14,16];
  const SDEC=[15,17,19,21],FDEC=[63,83,103,123],SGAIN=[0x540,0x4d8,0x478,0x410],DBPB=[0,0x700,0x900,0xb00],FLOORT=[0x2f0,0x2b0,0x270,0x230,0x1f0,0x170,0xf0,-0x800],REMB=[13,25,37,61,253];
  // window: Kaiser-Bessel derived, alpha 5
  const WIN=(()=>{const n=256,b=x=>{let s=1,t=1;for(let k=1;k<60;k++){t*=(x/2/k)**2;s+=t}return s},w=[],W=new Float32Array(512);let sum=0;for(let i=0;i<=n;i++){sum+=b(Math.PI*5*Math.sqrt(1-(2*i/n-1)**2));w.push(sum)}for(let i=0;i<n;i++)W[i]=W[511-i]=Math.sqrt(w[i]/sum);return W})();
  // a cosine transform of K lines (type IV) by a complex Fourier transform of K/2 points
  function dct4(K){const M=K/2,cr=new Float64Array(M),ci=new Float64Array(M),pr=new Float64Array(M),pi=new Float64Array(M),tr=new Float64Array(M),ti=new Float64Array(M),fr=new Float64Array(M/2),fi=new Float64Array(M/2),rev=new Uint16Array(M),lg=Math.log2(M);
    for(let n=0;n<M;n++){const a=-Math.PI*(4*n+1)/(4*K);cr[n]=Math.cos(a);ci[n]=Math.sin(a);pr[n]=Math.cos(Math.PI*n/K);pi[n]=-Math.sin(Math.PI*n/K);let r=0;for(let b=0;b<lg;b++)if(n>>b&1)r|=1<<(lg-1-b);rev[n]=r}for(let n=0;n<M/2;n++){fr[n]=Math.cos(2*Math.PI*n/M);fi[n]=-Math.sin(2*Math.PI*n/M)}
    return (x,o,step,y)=>{for(let n=0;n<M;n++){const a=x[o+2*n*step],b=x[o+(K-1-2*n)*step],q=rev[n];tr[q]=a*cr[n]-b*ci[n];ti[q]=a*ci[n]+b*cr[n]}
      for(let s=1;s<M;s*=2){const j=M/(2*s);for(let i=0;i<M;i+=2*s)for(let k=0;k<s;k++){const wr=fr[k*j],wi=fi[k*j],p=i+k,q=p+s,a=tr[q]*wr-ti[q]*wi,b=tr[q]*wi+ti[q]*wr;tr[q]=tr[p]-a;ti[q]=ti[p]-b;tr[p]+=a;ti[p]+=b}}
      for(let k=0;k<M;k++){y[2*k]=tr[k]*pr[k]-ti[k]*pi[k];y[K-1-2*k]=-(tr[k]*pi[k]+ti[k]*pr[k])}}}
  const D256=dct4(256),D128=dct4(128),CL=new Float64Array(256),CA=new Float64Array(128),CB=new Float64Array(128),Y=new Float64Array(512);
  function synth(X,short,delay,out,at){const y=Y;
    if(short){D128(X,0,2,CA);D128(X,1,2,CB);for(let n=0;n<128;n++){y[n]=CA[n];y[n+128]=-CA[127-n];y[n+256]=-CB[127-n];y[n+384]=-CB[n]}}
    else{D256(X,0,1,CL);for(let n=0;n<128;n++){y[n]=CL[n+128];y[n+384]=-CL[n]}for(let n=128;n<384;n++)y[n]=-CL[383-n]}
    for(let n=0;n<256;n++){out[at+n]=-2*(y[n]*WIN[n]+delay[n]);delay[n]=y[n+256]*WIN[n+256]}}
  let D=null,P=0;const bits=n=>{let v=0;while(n>0){const k=8-(P&7),t=Math.min(k,n);v=v*(1<<t)+((D[P>>3]>>(k-t))&((1<<t)-1));P+=t;n-=t}return v},flag=()=>{const v=(D[P>>3]>>(7-(P&7)))&1;P++;return v};
  let seed=1;const dith=()=>{seed=(seed*47989+1)&0xffff;return (seed-32768)/32768*0.7071};
  // the threshold curve: which lines are masked by louder ones beside them, and so how many bits each line was given
  const psd=new Int32Array(256),bpsd=new Int32Array(52),mask=new Int32Array(52);
  function alloc(exp,s,e,fgain,snr,q,lfe,leak,del,fs,bap){
    if(snr===null){bap.fill(0,s,e);return}
    for(let i=s;i<e;i++)psd[i]=3072-(exp[i]<<7);const b0=MASKT[s],b1=MASKT[e-1]+1;
    for(let b=b0;b<b1;b++){let i=Math.max(s,BND[b]),v=psd[i++];const z=Math.min(BND[b+1],e);for(;i<z;i++){const p=psd[i],hi=Math.max(v,p);v=hi+LAT[Math.min(255,Math.abs(v-p)>>1)]}bpsd[b]=v}bpsd[b1]=b1<50?-32768:0;
    let fast=0,slow=0,low=0,b=b0;const lowc=(k)=>{if(k>=20){low=Math.max(0,low-128);return}const a=bpsd[k],c=bpsd[k+1];if(a+256===c)low=k<7?384:320;else if(a>c)low=Math.max(0,low-64)};
    const put=(k,x)=>{if(bpsd[k]<q.db)x+=(q.db-bpsd[k])>>2;mask[k]=Math.max(x,HTH[fs][k])};
    if(b0===0){let settled=false;for(;b<Math.min(b1,22);b++){if(!(lfe&&b===6))lowc(b);const f=bpsd[b]-fgain,g=bpsd[b]-q.sg;
        if(!settled){fast=f;slow=g;put(b,f-low);if(b>=2&&!(lfe&&b===6)&&bpsd[b]<=bpsd[b+1]||b>=6)settled=true}
        else{fast=Math.max(fast-q.fd,f);slow=Math.max(slow-q.sd,g);put(b,Math.max(fast-low,slow))}}}
    else{fast=(leak[0]<<8)+768;slow=(leak[1]<<8)+768}
    for(;b<b1;b++){fast=Math.max(fast-q.fd,bpsd[b]-fgain);slow=Math.max(slow-q.sd,bpsd[b]-q.sg);put(b,Math.max(fast,slow))}
    if(del){let k=b0;for(const [o,l,a] of del){k+=o;const d=(a>=4?a-3:a-4)*128;for(let i=0;i<l&&k<50;i++)mask[k++]+=d}}
    for(let k=b0;k<b1;k++){const m=(Math.max(0,mask[k]-snr-q.fl)&0x1fe0)+q.fl;for(let i=Math.max(s,BND[k]),z=Math.min(BND[k+1],e);i<z;i++){const a=(psd[i]-m)>>5;bap[i]=BAP[a<0?0:a>63?63:a]}}}
  function exps(strat,n,first,a,at){let e=first;const g=strat===3?4:strat;for(let k=0;k<n;k++){const v=bits(7);for(const d of [Math.floor(v/25),Math.floor(v/5)%5,v%5]){e+=d-2;if(e<0||e>24)throw new Error('exponent');for(let i=0;i<g;i++)a[at++]=e}}}
  function ac3Decode(data,progress){
    const frames=[];for(let i=0;i+7<data.length;){if(data[i]!==0x0b||data[i+1]!==0x77){i++;continue}const fs=data[i+4]>>6,fc=data[i+4]&63,bs=data[i+5]>>3;if(fs===3||fc>37||bs>10){i++;continue}const k=FRAMEK[fc>>1],w=fs===0?k*2:fs===2?k*3:Math.floor(k*1000*96/44100)+(fc&1),z=w*2;if(i+z>data.length)break;frames.push([i,z,fs,bs]);i+=z}
    if(!frames.length)throw new Error('no AC-3 sound found');const rate=[48000,44100,32000][frames[0][2]],L=new Float32Array(frames.length*1536),R=new Float32Array(frames.length*1536);
    const mk=n=>Array.from({length:n},()=>new Float64Array(256)),X=mk(5),CP=new Float64Array(256),dl=mk(5),pcm=new Float32Array(256*5),ex=Array.from({length:7},()=>new Int8Array(256)),ba=Array.from({length:7},()=>new Uint8Array(256));  /* 5: coupling, 6: low effects */
    let bad=0;for(let f=0;f<frames.length;f++){const [o,z,fs]=frames[f];D=data.subarray(o,o+z+8<data.length?o+z+8:data.length);P=40;
      try{bits(5);bits(3);const mode=bits(3),n=NCH[mode];let cm=0.7071,sm=0.7071;if((mode&1)&&mode!==1)cm=[0.7071,0.5946,0.5,0.5946][bits(2)];if(mode&4)sm=[0.7071,0.5,0,0.5][bits(2)];if(mode===2)bits(2);const lfe=flag();
        for(let k=0;k<(mode?1:2);k++){bits(5);if(flag())bits(8);if(flag())bits(8);if(flag())bits(7)}bits(2);if(flag())bits(14);if(flag())bits(14);if(flag()){const m=bits(6)+1;P+=m*8}
        const incpl=[0,0,0,0,0],co=mk(5),end=[0,0,0,0,0],phs=[],bstr=[],q={sd:0,fd:0,sg:0,db:0,fl:0},fsn=new Array(7).fill(0),fgn=new Array(7).fill(0),leak=[0,0],del=new Array(7).fill(null),rem=[0,0,0,0],dyn=[1,1];let cpl=0,cb=0,ce=0,s0=0,s1=0,nb=0,csn=0,phu=0;
        for(let blk=0;blk<6;blk++){const sw=[],di=[];for(let c=0;c<n;c++)sw.push(flag());for(let c=0;c<n;c++)di.push(flag());
          for(let k=0;k<(mode?1:2);k++)if(flag()){const v=bits(8),e=v>>5;dyn[k]=Math.pow(2,(e>3?e-8:e)+1)*(32+(v&31))/64}else if(!blk)dyn[k]=1;
          if(flag()){cpl=flag();if(cpl){for(let c=0;c<n;c++)incpl[c]=flag();phu=mode===2?flag():0;cb=bits(4);ce=bits(4)+3;if(ce<=cb)throw new Error('coupling');s0=37+12*cb;s1=37+12*ce;nb=1;bstr.length=0;bstr.push(0);for(let k=cb+1;k<ce;k++){if(!flag())nb++;bstr.push(nb-1)}phs.length=0;for(let k=0;k<nb;k++)phs.push(0)}else{incpl.fill(0);phu=0}}
          else if(!blk)throw new Error('no coupling information');
          if(cpl){let any=0;for(let c=0;c<n;c++)if(incpl[c]&&flag()){any=1;const m=3*bits(2);for(let k=0;k<nb;k++){const e=bits(4),v=bits(4);co[c][k]=(e===15?v/16:(v+16)/32)*Math.pow(2,-e-m)*8}}if(phu&&any)for(let k=0;k<nb;k++)phs[k]=flag()}
          const nr=!cpl||cb>2?4:cb>0?3:2;if(mode===2&&flag())for(let k=0;k<nr;k++)rem[k]=flag();
          const ces=cpl?bits(2):0,es=[];for(let c=0;c<n;c++)es.push(bits(2));const les=lfe?flag():0;
          for(let c=0;c<n;c++)if(es[c]){if(incpl[c])end[c]=s0;else{const w=bits(6);if(w>60)throw new Error('bandwidth');end[c]=37+3*(w+12)}}
          if(ces){const a=bits(4)<<1,g=ces===3?4:ces;exps(ces,(s1-s0)/(3*g),a,ex[5],s0)}
          for(let c=0;c<n;c++)if(es[c]){const g=es[c]===3?4:es[c],a=bits(4);ex[c][0]=a;exps(es[c],Math.floor((end[c]-1+3*(g-1))/(3*g)),a,ex[c],1);bits(2)}
          if(les){const a=bits(4);ex[6][0]=a;exps(1,2,a,ex[6],1)}
          if(flag()){q.sd=SDEC[bits(2)];q.fd=FDEC[bits(2)];q.sg=SGAIN[bits(2)];q.db=DBPB[bits(2)];q.fl=FLOORT[bits(3)]}
          if(flag()){csn=(bits(6)-15)<<4;if(cpl){fsn[5]=bits(4);fgn[5]=(bits(3)+1)<<7}for(let c=0;c<n;c++){fsn[c]=bits(4);fgn[c]=(bits(3)+1)<<7}if(lfe){fsn[6]=bits(4);fgn[6]=(bits(3)+1)<<7}}
          if(cpl&&flag()){leak[0]=bits(3);leak[1]=bits(3)}
          if(flag()){const who=(cpl?[5]:[]).concat([0,1,2,3,4].slice(0,n)),d=who.map(()=>bits(2));who.forEach((c,k)=>{if(d[k]===1){const m=bits(3)+1;del[c]=[];for(let i=0;i<m;i++)del[c].push([bits(5),bits(4),bits(3)])}else if(d[k]===2)del[c]=null})}else if(!blk)del.fill(null);
          const zero=csn===-240&&!fsn.some(Boolean),snr=c=>zero?null:(csn+fsn[c])<<2;for(let c=0;c<n;c++)alloc(ex[c],0,end[c],fgn[c],snr(c),q,false,leak,del[c],fs,ba[c]);if(cpl)alloc(ex[5],s0,s1,fgn[5],snr(5),q,false,leak,del[5],fs,ba[5]);if(lfe)alloc(ex[6],0,7,fgn[6],snr(6),q,true,leak,null,fs,ba[6]);
          if(flag())P+=bits(9)*8;
          // the numbers themselves; the small ones come packed two or three together
          let a1=0,n1=0,a2=0,n2=0,a4=0,n4=0;const val=b=>{switch(b){case 1:{if(!n1){a1=bits(5);n1=3}n1--;const v=n1===2?Math.floor(a1/9):n1===1?Math.floor(a1/3)%3:a1%3;return (v-1)*2/3}
              case 2:{if(!n2){a2=bits(7);n2=3}n2--;const v=n2===2?Math.floor(a2/25):n2===1?Math.floor(a2/5)%5:a2%5;return (v-2)*2/5}case 3:return (bits(3)-3)*2/7;
              case 4:{if(!n4){a4=bits(7);n4=2}n4--;const v=n4===1?Math.floor(a4/11):a4%11;return (v-5)*2/11}case 5:return (bits(4)-7)*2/15;default:{const w=MBITS[b],v=bits(w),h=1<<(w-1);return (v>=h?v-2*h:v)/h}}};
          let got=false;for(let c=0;c<n;c++){const x=X[c],e=ex[c],b=ba[c],z1=end[c];x.fill(0);for(let i=0;i<z1;i++)x[i]=(b[i]?val(b[i]):di[c]?dith():0)*Math.pow(2,-e[i]);
            if(cpl&&incpl[c]&&!got){got=true;for(let i=s0;i<s1;i++)CP[i]=ba[5][i]?val(ba[5][i]):NaN}}
          if(cpl)for(let c=0;c<n;c++)if(incpl[c]){const x=X[c];for(let i=s0;i<s1;i++){const k=bstr[Math.floor((i-s0)/12)],m=CP[i];x[i]=(m===m?m:di[c]?dith():0)*Math.pow(2,-ex[5][i])*co[c][k]*(c===1&&phu&&phs[k]?-1:1)}}
          if(lfe)for(let i=0;i<7;i++)if(ba[6][i])val(ba[6][i]);
          if(mode===2){const top=Math.min(end[0],end[1]);for(let k=0,i=13;k<nr;k++){const zz=Math.min(k===nr-1&&cpl?s0:REMB[k+1],cpl?s0:top);for(;i<zz;i++)if(rem[k]){const l=X[0][i],r=X[1][i];X[0][i]=l+r;X[1][i]=l-r}}}
          for(let c=0;c<n;c++)synth(X[c],sw[c],dl[c],pcm,c*256);
          const at=(f*6+blk)*256,g0=dyn[0],g1=mode?g0:dyn[1],ce0=(mode&1)&&mode>1?1:-1,rc=ce0<0?1:2,sf=mode>=4?(mode&1?3:2):-1,ns=mode>=6?2:mode>=4?1:0,nm=1/(1+(ce0>0?cm:0)+(ns?sm*(ns===1?0.7071:1):0));
          for(let i=0;i<256;i++){let l,r;if(mode===1)l=r=pcm[i];else{l=pcm[i];r=pcm[rc*256+i];if(ce0>0){const v=pcm[256+i]*cm;l+=v;r+=v}if(ns===1){const v=pcm[sf*256+i]*sm*0.7071;l+=v;r+=v}else if(ns===2){l+=pcm[sf*256+i]*sm;r+=pcm[(sf+1)*256+i]*sm}l*=nm;r*=nm}L[at+i]=l*g0;R[at+i]=r*g1}}
      }catch(e){bad++;for(const d of dl)d.fill(0);if(bad>20&&bad>f/2)throw e}}
    return {rate,l:L,r:R,frames:frames.length,bad}}
  // Matroska: a tree of elements, each with an id and a length
  function mkvSound(u){let tr=null;const parts=[];let scale=1e6,ct=0,t0=null;
    const vint=(p,keep)=>{const b=u[p];let n=1,m=0x80;while(n<9&&!(b&m)){n++;m>>=1}let v=keep?b:b&(m-1),ones=!keep&&(b&(m-1))===m-1;for(let i=1;i<n;i++){v=v*256+u[p+i];if(u[p+i]!==255)ones=false}return [v,n,ones]},uint=(p,n)=>{let v=0;for(let i=0;i<n;i++)v=v*256+u[p+i];return v};
    const kids=(p,e,fn)=>{while(p<e-1){const [id,a]=vint(p,true),[len,b,unk]=vint(p+a,false),s=p+a+b,z=unk?e:Math.min(e,s+len);if(!a||!b)return;if(fn(id,s,z,unk)===false)return;p=z}};
    const track=(p,e)=>{const t={n:0,type:0,codec:'',pre:null,comp:-1};kids(p,e,(id,s,z)=>{if(id===0xd7)t.n=uint(s,z-s);else if(id===0x83)t.type=uint(s,z-s);else if(id===0x86)t.codec=String.fromCharCode(...u.subarray(s,z)).replace(/\0+$/,'');else if(id===0x6d80)kids(s,z,(i2,s2,z2)=>{if(i2===0x6240)kids(s2,z2,(i3,s3,z3)=>{if(i3===0x5034){t.comp=0;kids(s3,z3,(i4,s4,z4)=>{if(i4===0x4254)t.comp=uint(s4,z4-s4);else if(i4===0x4255)t.pre=u.slice(s4,z4)})}})})});if(t.type===2&&!tr)tr=t};
    const block=(s,z)=>{if(!tr)return;const [n,a]=vint(s,false);if(n!==tr.n)return;if(t0===null){let t=uint(s+a,2);if(t>32767)t-=65536;t0=(ct+t)*scale/1e9}if(tr.comp===3&&tr.pre)parts.push(tr.pre);parts.push(u.subarray(s+a+3,z))};
    const cluster=(id,s,z)=>{if(id===0xe7)ct=uint(s,z-s);else if(id===0xa3)block(s,z);else if(id===0xa0)kids(s,z,(i2,s2,z2)=>{if(i2===0xa1)block(s2,z2)})};
    const seg=(id,s,z,unk)=>{if(id===0x1549a966)kids(s,z,(i2,s2,z2)=>{if(i2===0x2ad7b1)scale=uint(s2,z2-s2)});else if(id===0x1654ae6b)kids(s,z,(i2,s2,z2)=>{if(i2===0xae)track(s2,z2)});else if(id===0x1f43b675)kids(s,z,(i2,s2,z2,k2)=>{if(i2===0x1f43b675||i2===0x1c53bb6b){seg(i2,s2,z2,k2);return}cluster(i2,s2,z2)})};
    kids(0,u.length,(id,s,z)=>{if(id===0x18538067)kids(s,z,seg)});
    if(!tr)return null;let n=0;for(const p of parts)n+=p.length;const data=new Uint8Array(n);n=0;for(const p of parts){data.set(p,n);n+=p.length}return {codec:tr.codec,comp:tr.comp,data,t0:t0||0}}
  return {ac3Decode,mkvSound,synth,LAT,BND,BAP,WIN}}
