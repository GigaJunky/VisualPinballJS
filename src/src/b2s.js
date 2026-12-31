// ---------------------------------------------------------------- the live backglass: a .directb2s file holds a picture, number displays and lights at places on it; the table's script (B2S.Server) or its machine switches them
// written after the file itself: <Scores><Score ID Digits LocX …>, <Illumination><Bulb B2SID RomID Name LocX … Image>, <Animations><Animation Name Interval><AnimationStep On Off …>
const BGL={on:false,used:false,cv:null,g:null,base:null,tex:null,bulbs:[],scores:[],anims:new Map(),data:new Map(),dig:[],anim:new Map(),k:null,dirty:false,t:0,sig:'',run:0};
// what is worth keeping of the file: everything but the big pictures
function b2sTrim(t){const cut=(t,a,z)=>{const out=[];let p=0,q;while((q=t.indexOf(a,p))>=0){const e=t.indexOf(z,q+a.length);if(e<0)break;out.push(t.slice(p,q));p=e+z.length}out.push(t.slice(p));return out.join('')};  /* searched for by plain text: patterns run out of room on pictures of many MB */
  const e=t.lastIndexOf('<Images>'),f=t.lastIndexOf('</Images>');if(e>=0&&f>e&&/<(Thumbnail|Backglass)/.test(t.slice(e+8,e+90)))t=t.slice(0,e)+t.slice(f+9);for(const n of ['ThumbnailImage','BackglassImage','BackglassOnImage','BackglassOffImage','DMDImage'])t=cut(t,'<'+n+' ','>');t=cut(t,' OffImage="','"');
  return (t.includes('<Score ')||t.includes('<Bulb '))&&t.length<1.2e8?t:null}
const b2sPic=async im=>{const b=atob(im.replace(/\s/g,'')),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return createImageBitmap(new Blob([u],{type:u[0]===0x89?'image/png':u[0]===0x52?'image/webp':'image/jpeg'}))};
// the lights' pictures no larger than they are shown, as WebP (Diablo's are 54 MB as they come); w = width of the whole picture
async function b2sShrink(t,w){if(t.length<1.5e6)return t;const k=Math.min(1,1400/w),out=[],A=' Image="';let at=0,q;
  while((q=t.indexOf(A,at))>=0){const a=q+A.length,z=t.indexOf('"',a);if(z<0)break;let r=t.slice(a,z);out.push(t.slice(at,a));at=z;if(r.length>200)try{const p=await b2sPic(r),[c,g]=mk(Math.max(1,Math.round(p.width*k)),Math.max(1,Math.round(p.height*k)));g.imageSmoothingQuality='high';g.drawImage(p,0,0,c.width,c.height);p.close();const d=c.toDataURL('image/webp',0.9);c.width=c.height=1;if(d.startsWith('data:image/webp')&&d.length<r.length)r=d.slice(d.indexOf(',')+1)}catch(_){}out.push(r)}
  out.push(t.slice(at));return out.join('')}
function b2sReset(){BGL.run++;Object.assign(BGL,{on:false,used:false,cv:null,g:null,base:null,tex:null,bulbs:[],scores:[],anims:new Map(),data:new Map(),dig:[],anim:new Map(),k:null,dirty:false,sig:'',lit:false,last:null,reels:null,roll:false,rt:0,own:false,rom:false});const m=$('mov');if(m&&m.firstChild&&m.firstChild.$b2s){m.replaceChildren();m.hidden=true}}
// the picture is drawn at k = {x, y, s} on the backglass canvas
async function b2sLoad(text,cv,k){const my=BGL.run;let d;try{d=new DOMParser().parseFromString(text,'text/xml').documentElement}catch(_){return}
  const at=(e,n,v)=>e.hasAttribute(n)?e.getAttribute(n):v,num=(e,n,v)=>{const x=parseFloat(at(e,n,''));return isFinite(x)?x:v},rgb=(s,v)=>{const m=/^(\d+)\.(\d+)\.(\d+)$/.exec(s||'');return m?[+m[1],+m[2],+m[3]]:v};
  const back=e=>!/dmd/i.test(at(e,'Parent',''));  /* parts of a second window for the score display are left out */
  const box=e=>({x:num(e,'LocX',0),y:num(e,'LocY',0),w:num(e,'Width',0),h:num(e,'Height',0)});
  const S=[...d.querySelectorAll('Scores > Score')].filter(back).map(e=>({...box(e),id:num(e,'ID',0),n:clamp(num(e,'Digits',1),1,24),st:num(e,'B2SStartDigit',0),pl:num(e,'B2SPlayerNo',0),ty:num(e,'B2SScoreType',0),lit:rgb(at(e,'ReelLitColor'),[255,60,20]),dark:rgb(at(e,'ReelDarkColor'),[15,15,15]),gap:num(e,'Spacing',5),led:/led/i.test(at(e,'ReelType','')),abc:/led1[46]/i.test(at(e,'ReelType','')),reel:at(e,'ReelType','').replace(/_\d+$/,'').toLowerCase()}));
  /* wheels with numbers on them, as in the machines before about 1978: a picture for each number */
  const RL=new Map();for(const s of S)if(!s.led&&!RL.has(s.reel)){const L=[];for(const e of d.querySelectorAll('Reels Image')){const m=/^(.*)_(\d+)$/.exec(at(e,'Name',''));if(m&&m[1].toLowerCase()===s.reel&&+m[2]<10&&!L[+m[2]])try{L[+m[2]]=await b2sPic(at(e,'Image',''))}catch(_){}}RL.set(s.reel,L)}
  for(const s of S)if(!s.led&&(RL.get(s.reel)||[]).filter(Boolean).length===10)s.pics=RL.get(s.reel);
  let nx=1;for(const s of S){if(!(s.st>0))s.st=nx;nx=Math.max(nx,s.st+s.n)}
  const B=[];for(const e of [...d.querySelectorAll('Illumination > Bulb')].filter(back)){const im=at(e,'Image','');if(!im||at(e,'Visible','1')==='0')continue;let pic=null;try{pic=await b2sPic(im)}catch(_){continue}
    if(my!==BGL.run)return;B.push({...box(e),pic,name:at(e,'Name','').toLowerCase(),id:num(e,'B2SID',0),val:num(e,'B2SValue',0),rom:num(e,'RomID',0),rty:num(e,'RomIDType',0),rval:num(e,'RomIDValue',0),inv:at(e,'RomInverted','0')==='1',init:num(e,'InitialState',0)===1,z:num(e,'ZOrder',0),i:B.length})}
  B.sort((a,b)=>a.z-b.z||a.i-b.i);
  const A=new Map();for(const e of d.querySelectorAll('Animations > Animation'))if(back(e)){const L=v=>v.split(',').map(s=>s.trim().toLowerCase()).filter(Boolean);A.set(at(e,'Name','').toLowerCase(),{iv:Math.max(20,num(e,'Interval',100)),loops:num(e,'Loops',1),auto:at(e,'StartAnimationAtBackglassStartup','0')==='1',end:num(e,'LightsStateAtAnimationEnd',1),begin:num(e,'LightsStateAtAnimationStart',4),stop:num(e,'AnimationStopBehaviour',1),join:(/^\s*([a-z]*)\s*(\d+)/i.exec(at(e,'IDJoin',''))||[]).slice(1),steps:[...e.children].filter(q=>/AnimationStep/i.test(q.tagName)).map(q=>({on:L(at(q,'On','')),w1:num(q,'WaitLoopsAfterOn',0),off:L(at(q,'Off','')),w2:num(q,'WaitLoopsAfterOff',0)}))})}
  if(my!==BGL.run||!S.length&&!B.length)return;
  const [base,bg]=mk(cv.width,cv.height);bg.drawImage(cv,0,0);Object.assign(BGL,{on:true,cv,g:cv.getContext('2d'),base,tex:TX.bg,bulbs:B,scores:S,anims:A,k,dirty:true});cv.$b2s=true;
  for(const [n,a] of A){a.all=[...new Set(a.steps.flatMap(s=>[...s.on,...s.off]))];if(a.auto)b2sAnim(n)}console.log('backglass: '+S.length+' number displays, '+B.length+' lights'+(A.size?', '+A.size+' animations':''))}
// seven segments: a b c d e f g; a script may also send the segments themselves as a number, and the kind with 14 has 8-14: slanted, upright and the middle bar's right half (11)
const SEG7={0:63,1:6,2:91,3:79,4:102,5:109,6:125,7:7,8:127,9:111,'-':64,' ':0};
function b2sDigit(g,x,y,w,h,ch,lit,dark,abc){const t=Math.max(1.2,Math.min(w,h)*0.13),m=y+h/2,e=t*0.2,bits=typeof ch==='number'?ch:SEG7[ch]===undefined?0:SEG7[ch]|(SEG7[ch]&64?2048:0);
  const H=(yy,on)=>{g.fillStyle=on?lit:dark;g.beginPath();g.moveTo(x+e+t/2,yy);g.lineTo(x+e+t,yy-t/2);g.lineTo(x+w-e-t,yy-t/2);g.lineTo(x+w-e-t/2,yy);g.lineTo(x+w-e-t,yy+t/2);g.lineTo(x+e+t,yy+t/2);g.closePath();g.fill()};
  const V=(xx,y0,y1,on)=>{g.fillStyle=on?lit:dark;g.beginPath();g.moveTo(xx,y0+e);g.lineTo(xx+t/2,y0+e+t/2);g.lineTo(xx+t/2,y1-e-t/2);g.lineTo(xx,y1-e);g.lineTo(xx-t/2,y1-e-t/2);g.lineTo(xx-t/2,y0+e+t/2);g.closePath();g.fill()};
  const l=x+t/2,r=x+w-t/2,p=y+t/2,q=y+h-t/2;for(const pass of [0,1]){const on=b=>!!(bits>>b&1),go=(b,f)=>{if(on(b)===!!pass)f(on(b))};go(0,o=>H(p,o));go(1,o=>V(r,p,m,o));go(2,o=>V(r,m,q,o));go(3,o=>H(q,o));go(4,o=>V(l,m,q,o));go(5,o=>V(l,p,m,o));if(!abc){go(6,o=>H(m,o));continue}
    const c=x+w/2,n=t*0.8,D=(x0,y0,x1,y1,o)=>{g.strokeStyle=o?lit:dark;g.lineWidth=n;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke()},u=t*0.9;
    go(6,o=>D(l+u,m,c-n*0.3,m,o));go(11,o=>D(c+n*0.3,m,r-u,m,o));go(9,o=>D(c,p+u,c,m-u*0.7,o));go(13,o=>D(c,m+u*0.7,c,q-u,o));go(8,o=>D(l+u,p+u,c-u,m-u,o));go(10,o=>D(r-u,p+u,c+u,m-u,o));go(12,o=>D(c+u,m+u,r-u,q-u,o));go(14,o=>D(c-u,m+u,l+u,q-u,o))}}
const b2sLit=b=>{if(b.name&&BGL.anim.has(b.name))return BGL.anim.get(b.name);const M=SCR.vpm&&SCR.vpm.running?SCR.vpm:null;if(b.rom&&M&&b.rty){const v=b.rty===1?M.lamp(b.rom):b.rty===2?M.solenoid(b.rom):b.rty===3?M.gistring(b.rom)>0:0;return !!v!==b.inv}
  const id=b.id||(M?0:b.rom);if(id&&BGL.data.has(id)){const v=BGL.data.get(id);return b.val?v===b.val:v>0}return b.init};
// one wheel turns from the number it shows to the next one, always forward, as the real ones do. p: where it stands (a fraction while it turns), t: where it should be, m: how many numbers are on it
const reelStep=(p,t,m,d)=>{if(p===undefined)return t;const left=((t-p)%m+m)%m;return left<1e-4?t:left<=d?t:(p+d)%m};
// a number wheel's window: the number it stands on, or two of them sliding by. pic(i) draws number i in the box
function reelWin(g,x,y,w,h,p,m,pic){const a=Math.floor(p+1e-6)%m,f=p-Math.floor(p+1e-6);if(f<0.001){pic(a,x,y,w,h);return}g.save();g.beginPath();g.rect(x,y,w,h);g.clip();pic(a,x,y-f*h,w,h);pic((a+1)%m,x,y+(1-f)*h,w,h);g.restore()}
// the table's own wheels (EM reels). Their places are on the picture behind the table; often only a part of it is the backglass (Baseball), so that part is cut out
async function reelsLoad(J,z){const L=(J.objects||[]).filter(o=>o.reel&&o.reel.img&&o.reel.x>-20&&o.reel.y>-20&&o.reel.x<990&&o.reel.y<740&&!(o.reel.x<1&&o.reel.y<1&&o.reel.w<2));if(!L.some(o=>o.reel.rng>=9&&o.reel.rng<=10))return null;
  const my=BGL.run,P=new Map();for(const o of L)if(!P.has(o.reel.img))try{let b=await createImageBitmap(await z.blobOf(o.reel.img));const key=J.keys&&J.keys[o.reel.img];if(key&&o.reel.tr&&!(key[0]===123&&key[1]===123&&key[2]===123)){const [q,h]=mk(b.width,b.height);h.drawImage(b,0,0);const id=h.getImageData(0,0,q.width,q.height);keyOut(id.data,q.width,q.height,key,/\.jpe?g$/i.test(o.reel.img));h.putImageData(id,0,0);b=q}const [c,g]=mk(8,8);g.drawImage(b,0,0,8,8);const d=g.getImageData(0,0,1,1).data;P.set(o.reel.img,{b,dark:d[3]>250&&d[0]+d[1]+d[2]<60})}catch(_){}
  const R=L.filter(o=>P.has(o.reel.img)).map(o=>{const q=o.reel;return {...q,key:o.name.toLowerCase(),pic:P.get(q.img).b,glow:q.tr&&P.get(q.img).dark,cols:q.cols||q.rng+1,rows:q.cols?Math.ceil((q.rng+1)/q.cols):1,W:q.n*q.w+(q.n+1)*q.sp,H:q.h+2*q.sp,p:[]}});if(!R.length||my!==BGL.run)return null;
  let bd=null;if(J.backdrop)try{bd=await createImageBitmap(await z.blobOf(J.backdrop))}catch(_){}
  let x0=1000,y0=750,x1=0,y1=0;for(const r of R){x0=Math.min(x0,r.x);y0=Math.min(y0,r.y);x1=Math.max(x1,r.x+r.W);y1=Math.max(y1,r.y+r.H)}x0=clamp(x0,0,1000);x1=clamp(x1,0,1000);y0=clamp(y0,0,750);y1=clamp(y1,0,750);
  let B=[0,0,1000,750];
  /* spread out round the playfield (Nova), or with no picture behind them: the table keeps its own backglass, and just the players' scores go in a row on it */
  if(!bd||x1-x0>=480||y1-y0>=560){const S=R.filter(r=>r.n>=4&&r.rng>=9&&r.rng<=10&&!/credit|high|match|ball|dmd|bonus|time/i.test(r.key)).sort((a,b)=>a.y-b.y||a.x-b.x).filter((r,i,A)=>!A.slice(0,i).some(q=>Math.hypot(q.x-r.x,q.y-r.y)<4)/* a lit and a dark one in the same place */).slice(0,4);return S.length?{R:S,row:true}:null}
  {const mx=Math.max(12,(x1-x0)*0.3),my2=Math.max(12,(y1-y0)*0.5);B=[Math.max(0,x0-10),Math.max(0,y0-10),Math.min(1000,x1+10),Math.min(750,y1+10)];
    if(bd){/* the edge of the drawn backglass: the line, outside the wheels but not far, where the picture changes most along its whole length */const [c,g]=mk(500,375);g.drawImage(bd,0,0,500,375);const d=g.getImageData(0,0,500,375).data,px=(x,y)=>{const i=(y*500+x)*4;return [d[i],d[i+1],d[i+2]]},df=(a,b)=>Math.min(90,Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])+Math.abs(a[2]-b[2]));
      const scan=(from,to,s,f)=>{let best=0,at=null;for(let q=from;s>0?q<=to:q>=to;q+=s){const v=f(q);if(v>best){best=v;at=q}}return best>16?at:null},hy0=Math.round(y0/2),hy1=Math.round(y1/2),hx0=Math.round(x0/2),hx1=Math.round(x1/2);
      const col=q=>{if(q<1||q>499)return 0;let s=0;for(let y=hy0;y<hy1;y++)s+=df(px(q-1,y),px(q,y));return s/Math.max(1,hy1-hy0)},row=q=>{if(q<1||q>374)return 0;let s=0;for(let x=hx0;x<hx1;x++)s+=df(px(x,q-1),px(x,q));return s/Math.max(1,hx1-hx0)};
      const near=60;const l=scan(hx0-1,Math.max(1,hx0-mx/2),-1,col),r=scan(hx1+1,Math.min(499,hx1+mx/2),1,col),t=scan(hy0-1,Math.max(1,hy0-my2/2),-1,row),b=scan(hy1+1,Math.min(374,hy1+my2/2),1,row);
      /* close to the picture's own edge the backglass goes up to it */B=[x0<near?0:l!==null?l*2:B[0],y0<near?0:t!==null?t*2:B[1],1000-x1<near?1000:r!==null?r*2:B[2],750-y1<near?750:b!==null?b*2:B[3]]}}
  return {R,bd,B,ar:bd?(B[2]-B[0])/1000*bd.width/((B[3]-B[1])/750*bd.height):(B[2]-B[0])/(B[3]-B[1])}}
function reelsOn(q,cv,x,y,w,h){const [base,bg]=mk(cv.width,cv.height);bg.drawImage(cv,0,0);let a,b,c,d;
  if(q.row){/* one row at the bottom, each score as wide as fits */const n=q.R.length,H=cv.height*(n>2?0.075:0.1),gap=cv.width*0.03,wd=r=>r.n*r.w/r.h*H*1.06,k=Math.min(1,(cv.width-60-gap*(n+1))/q.R.reduce((s,r)=>s+wd(r),0)),hh=H*k,yy=cv.height-24-hh-cv.height*0.03,tot=q.R.reduce((s,r)=>s+wd(r)*k,0)+gap*(n-1);let xx=(cv.width-tot)/2;bg.fillStyle='rgba(8,6,18,.82)';bg.fillRect(xx-gap/2,yy-hh*0.18,tot+gap,hh*1.36);
    for(const r of q.R){const dw=r.w/r.h*hh;Object.assign(r,{x:xx,y:yy,sp:0,step:dw*1.06,w:dw,h:hh});xx+=wd(r)*k+gap}[a,b,c,d]=[0,0,1,1];x=y=0;w=h=1}
  else [a,b,c,d]=q.B;Object.assign(BGL,{on:true,used:true,cv,g:cv.getContext('2d'),base,tex:TX.bg,bulbs:[],scores:[],anims:new Map(),k:{x,y,s:1},reels:{L:q.R,x:x-a*w/(c-a),y:y-b*h/(d-b),kx:w/(c-a),ky:h/(d-b),row:q.row},dirty:true});cv.$b2s=true;console.log('score wheels: '+q.R.length+' on the '+(q.row?'backglass, in a row':'picture behind the table'))}
// each wheel's number now, and where it stands; true while one turns or changes
function reelsTurn(dt){let ch=false;BGL.roll=false;const N=v=>Number(vbNum(v))||0;
  const seen=o=>o?!(o.visible===false||o.visible===0):true,none=BGL.reels&&BGL.reels.row&&!BGL.reels.L.some(r=>seen(SCR.objs&&SCR.objs.get(r.key)));  /* hidden by the script because this isn't a desktop's view: the row shows them all the same */
  if(BGL.reels)for(const r of BGL.reels.L){const o=SCR.objs&&SCR.objs.get(r.key),vis=none||seen(o),m=r.rng+1;let v=Math.max(0,Math.floor(o?N(o.value):0));if(vis!==r.on){r.on=vis;ch=true}
    if(v!==r.v){if(r.v!==undefined&&v)r.at=PT;r.v=v}const num=m>=10&&r.n>=1&&r.rng<=10||r.n>1,d=dt*clamp(1000/(r.ut*r.st),7,16);for(let i=r.n-1;i>=0;i--){const t=v%m;v=Math.floor(v/m);const p=num&&vis?reelStep(r.p[i],t,m,d):t;if(p!==r.p[i]){r.p[i]=p;ch=true}if(p!==t)BGL.roll=true}}
  for(const s of BGL.scores)if(s.pics){s.p=s.p||[];for(let i=0;i<s.n;i++){const c=BGL.dig[s.st+i],t=Math.max(0,typeof c==='number'?[63,6,91,79,102,109,125,7,127,111].indexOf(c&127):+c||0),p=reelStep(s.p[i],t,10,dt*11);if(p!==s.p[i]){s.p[i]=p;ch=true}if(p!==t)BGL.roll=true}}
  return ch}
// the score on the wheels as text, for the game's own score line: the wheels that moved last (the player whose turn it is), else the first ones
function reelsText(){if(!BGL.reels)return null;const L=BGL.reels.L.filter(r=>r.on&&r.n>=3&&r.rng>=9&&r.rng<=10&&!/credit|high|match|ball/i.test(r.key));if(!L.length)return null;const r=L.reduce((a,b)=>(b.at===undefined?-1:b.at)>(a.at===undefined?-1:a.at)?b:a);return {a:fmt(r.v||0),b:'',big:true,now:r.at!==undefined&&PT-r.at<15}}
function reelsDraw(g){const Q=BGL.reels;for(const r of Q.L){if(!r.on)continue;const sw=r.pic.width/r.cols,sh=r.pic.height/r.rows,X=v=>Q.x+v*Q.kx,Y=v=>Q.y+v*Q.ky;
    if(r.glow)g.globalCompositeOperation='lighter';for(let i=0;i<r.n;i++)reelWin(g,X(r.x+r.sp+i*(r.step||r.w+r.sp)),Y(r.y+r.sp),r.w*Q.kx,r.h*Q.ky,r.p[i]||0,r.rng+1,(n,x,y,w,h)=>g.drawImage(r.pic,(n%r.cols)*sw,Math.floor(n/r.cols)*sh,sw,sh,x,y,w,h));g.globalCompositeOperation='source-over'}}
function b2sDraw(){const {g,cv,k}=BGL;g.globalCompositeOperation='source-over';g.drawImage(BGL.base,0,0);g.save();g.beginPath();g.rect(12,12,cv.width-24,cv.height-24);g.clip();
  for(const b of BGL.bulbs)if(b.on)g.drawImage(b.pic,k.x+b.x*k.s,k.y+b.y*k.s,(b.w||b.pic.width)*k.s,(b.h||b.pic.height)*k.s);
  for(const s of BGL.scores){const X=k.x+s.x*k.s,Y=k.y+s.y*k.s,W0=s.w*k.s,H0=s.h*k.s,pad=Math.min(W0,H0)*0.06,cw=(W0-2*pad)/s.n,dw=cw*0.76,lit='rgb('+s.lit+')',dark='rgb('+s.dark.map(v=>Math.min(255,v+14))+')';
    if(s.pics){const p=s.gap/100*W0/s.n*0.1,q=(W0-p*(s.n-1))/s.n;for(let i=0;i<s.n;i++)reelWin(g,X+i*(q+p),Y,q,H0,(s.p||[])[i]||0,10,(n,x,y,w,h)=>g.drawImage(s.pics[n],x,y,w,h));continue}
    if(!s.led){g.fillStyle='rgba(0,0,0,.35)';g.fillRect(X,Y,W0,H0)}g.shadowColor=lit;for(let i=0;i<s.n;i++){const ch=BGL.dig[s.st+i]===undefined?' ':BGL.dig[s.st+i];g.shadowBlur=0;b2sDigit(g,X+pad+cw*i+(cw-dw)/2,Y+pad,dw,H0-2*pad,ch,lit,dark,s.abc)}g.shadowBlur=0}
  if(BGL.reels)reelsDraw(g);
  g.restore();g.strokeStyle='#ffb347';g.lineWidth=8;g.strokeRect(14,14,cv.width-28,cv.height-28)}
// once a picture: anything changed? at most 15 times a second (6 on a phone or headset)
// a machine's own number displays: the backglass's digits are counted as the ROM's are, from 1, unless the script sends them itself
function b2sRom(){const M=SCR.vpm&&SCR.vpm.running&&SCR.vpm.$M,q=M&&M.seg;if(!q||BGL.own||!BGL.scores.length)return;if(!BGL.rom){if(!q.some(v=>v))return;BGL.rom=true}
  const Q=SEGLAY[M.lay];for(let i=0;i<q.length;i++){let v=q[i];if(Q&&Q.s7(i)&&v&64)v|=0x800;if(BGL.dig[i+1]!==v){BGL.dig[i+1]=v;BGL.dirty=true}}}
function b2sTick(){if(!BGL.on)return;const now=performance.now();const mob=/Mobile|Android|Quest|OculusBrowser/i.test(navigator.userAgent);if(now-BGL.t<(BGL.roll?mob?66:30:mob?160:66))return;const dt=Math.min(0.2,(now-BGL.t)/1000);BGL.t=now;b2sRom();let ch=BGL.dirty;if(!G.paused&&reelsTurn(dt))ch=true;
  for(const b of BGL.bulbs){const v=b2sLit(b);if(v!==b.on){b.on=v;ch=true;if(b.rom&&v)BGL.used=true}}const M=SCR.vpm&&SCR.vpm.running?SCR.vpm:null;if(M)for(const [n,a] of BGL.anims)if(a.join[1]&&/^[lsg]/i.test(a.join[0])){const q=+a.join[1],c=a.join[0][0].toLowerCase(),v=!!(c==='l'?M.lamp(q):c==='s'?M.solenoid(q):M.gistring(q)>0);if(v!==!!a.was){a.was=v;if(v)b2sAnim(n);else b2sAnimStop(n)}}
  if(!ch)return;BGL.dirty=false;b2sDraw();
  if(TX.bg!==BGL.tex)return;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,BGL.tex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,BGL.cv);gl.generateMipmap(gl.TEXTURE_2D);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);if(typeof ST==='object')ST.tex=null}
// an animation switches lights by name, step by step; what it leaves behind stays until the light's own number is set again
function b2sAnim(n){n=vbStr(n).toLowerCase();const a=BGL.anims.get(n);if(!a||!a.steps.length)return;const my=BGL.run,id=a.id=(a.id||0)+1,set=(L,v)=>{for(const q of L)BGL.anim.set(q,v)};a.run=true;let i=0,loop=0;const wait=ms=>new Promise(r=>setTimeout(r,ms)),live=()=>my===BGL.run&&a.id===id;
  if(a.begin<3)set(a.all,a.begin===2);
  (async()=>{while(live()){const s=a.steps[i];set(s.on,true);if(s.w1)await wait(s.w1*a.iv);if(!live())return;set(s.off,false);await wait(Math.max(s.w2,s.w1?0:1)*a.iv);while(live()&&G.paused)await wait(200);
    if(++i>=a.steps.length){i=0;loop++;if(a.ask||a.loops>0&&loop>=a.loops)break}}if(live())b2sAnimEnd(a)})();a.ask=false}
function b2sAnimEnd(a){a.id++;a.run=a.ask=false;if(a.end<3)for(const q of a.all)BGL.anim.set(q,a.end===2);if(a.end===3||a.end===1)for(const q of a.all)BGL.anim.delete(q)}
function b2sAnimStop(n){const a=BGL.anims.get(vbStr(n).toLowerCase());if(!a||!a.run)return;if(a.stop===2)a.ask=true;else b2sAnimEnd(a)}
// the text on a backglass's letter displays (14 segments), for the machine's own score screen: a table like Dark Chaos shows its scores, bonus and initials nowhere else
const SEG14=(()=>{const m=new Map();for(const [k,v] of Object.entries({A:[2167],B:[10767],C:[57],D:[8719],E:[121,2169],F:[2161,113],G:[2109],H:[2166],I:[8713],J:[31,30],K:[5232],L:[56],M:[1334],N:[4406],P:[2163],Q:[4159,4287],R:[6259],T:[8705],U:[62],V:[17456],W:[20534],X:[21760],Y:[9472],Z:[17417],0:[63,17471],1:[8704,6,1030],2:[2139],3:[2127,15],4:[2150],5:[2157],6:[2172,2173],7:[7,17409],8:[2175],9:[2159,2151],'-':[2112,64],'=':[2120],'+':[10816],'*':[32576],'/':[17408],'\\':[4352],'(':[5120],')':[16640],'?':[17414,10243],_:[8]}))for(const q of v)m.set(q,k);return m})();
function b2sText(){if(!BGL.on||BGL.rom)return null;const row=s=>{let t='';for(let i=0;i<s.n;i++){const v=BGL.dig[s.st+i];if(typeof v==='string'){t+=v;continue}const q=(v||0)&~0x8080;t+=(q?SEG14.get(q)||(q===0?' ':'.'):' ')+(v&0x80?',':'')}
    /* O and 0, S and 5 have the same segments: a letter beside a letter */
    return t.trim().replace(/\S+/g,w=>/[A-Z]/.test(w)?w.replace(/0/g,'O').replace(/5/g,'S'):w).replace(/\s{3,}/g,'   ')};
  const L=BGL.scores.filter(s=>s.abc);if(!L.some(s=>s.n>=8)||!L.some(s=>{for(let i=0;i<s.n;i++)if(BGL.dig[s.st+i])return BGL.lit=true;return false})&&!BGL.lit)return null;
  const T=L.filter(s=>s.n>=8).map(row).filter(Boolean),few=L.filter(s=>s.n<8).map(row).filter(Boolean)[0];let r=null;
  if(T.length)r={a:T[0],b:T[1]||(/^\d+$/.test(few||'')?'BALL '+(+few):few||''),big:/^[\d,]+$/.test(T[0])};
  if(r){if(r.big)r.a=fmt(+r.a.replace(/,/g,''));BGL.last=r;BGL.lastT=PT;return r}
  return BGL.last&&PT-BGL.lastT<1.2&&PT>=BGL.lastT?BGL.last:{a:dmdName(),b:''}}  /* a blinking text stays */
// what a script can ask of the backglass program. Most calls come with or without a light's number in front
const B2SAPI=(()=>{const N=v=>typeof v==='boolean'?(v?1:0):Number(vbNum(v))||0;
  const data=(id,v)=>{if(!BGL.on)return;id=N(id);v=N(v);const was=BGL.data.get(id)||0;BGL.data.set(id,v);BGL.used=true;if(BGL.anim.size)for(const b of BGL.bulbs)if(b.id===id&&b.name)BGL.anim.delete(b.name);
    for(const [n,a] of BGL.anims)if(a.join[1]&&+a.join[1]===id&&!/^[lsg]/i.test(a.join[0]))if(v&&!was)b2sAnim(n);else if(!v&&was)b2sAnimStop(n)};
  const put=(s,v)=>{if(!s)return;BGL.own=true;v=vbStr(v);if(s.last===v)return;s.last=v;const t=v.replace(/[^\d-]/g,'').slice(-s.n).padStart(s.n,' ');for(let i=0;i<s.n;i++)BGL.dig[s.st+i]=t[i];BGL.used=BGL.dirty=true};
  const one=d=>(...a)=>a.length>1?data(a[0],a[1]):data(d,a[0]);
  const score=(id,v)=>put(BGL.scores.find(s=>s.id===N(id)),v),player=(p,v)=>{p=N(p);put(BGL.scores.find(s=>s.pl===p)||(BGL.scores.some(s=>s.pl>0)?null:BGL.scores.filter(s=>s.ty!==2)[p-1]),v)};
  const api={b2ssetdata:data,b2spulsedata(id){data(id,1);setTimeout(()=>data(id,0),120)},b2ssetscore:score,b2ssetscoreplayer:player,b2ssetled(d,v){v=typeof v==='string'?v.slice(-1):N(v);d=N(d);BGL.own=true;if(BGL.dig[d]===v)return;BGL.dig[d]=v;BGL.used=BGL.dirty=true},b2ssetscoredigit(d,v){api.b2ssetled(d,vbStr(v))},b2ssetreel(d,v){api.b2ssetled(d,vbStr(v))},
    b2ssetcredits(...a){put(BGL.scores.find(s=>s.ty===2),a[a.length-1])},b2ssetplayerup:one(30),b2ssetcanplay:one(31),b2ssetballinplay:one(32),b2ssettilt:one(33),b2ssetmatch:one(34),b2ssetgameover:one(35),b2ssetshootagain:one(36),b2sstartanimation:n=>b2sAnim(n),b2sstopanimation:n=>b2sAnimStop(n),b2sstopallanimations(){for(const n of BGL.anims.keys())b2sAnimStop(n)}};
  for(let i=1;i<=6;i++)api['b2ssetscoreplayer'+i]=v=>player(i,v);return api})();
