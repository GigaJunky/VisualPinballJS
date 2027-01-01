// ---------------------------------------------------------------- WebXR
const XR={session:null,ref:null,ar:false,placing:false,hitSrc:null,reticle:null,layer:null,hands:{},placed:false,lastHead:null};
async function xrSupport(){
  $('bAR').hidden=false;
  XR.why='';
  if(!window.isSecureContext)XR.why='VR and AR need the page to come from an https:// address. This page is <b>'+location.origin+'</b>, which the browser treats as not secure.<br><br>If you set the chrome://flags option <i>Insecure origins treated as secure</i>, it must contain exactly <b>'+location.origin+'</b>, and the browser must be fully closed and opened again.<br><br>Or put VisualPinballJS.html on your GitHub site and open it from there.';
  else if(!navigator.xr)XR.why='This browser has no WebXR. Use the Meta Quest browser, or Chrome on a PC with a headset connected (Quest Link / Air Link).';
  XR.ok={vr:false,ar:false};
  if(navigator.xr){try{XR.ok.vr=await navigator.xr.isSessionSupported('immersive-vr')}catch(_){}try{XR.ok.ar=await navigator.xr.isSessionSupported('immersive-ar')}catch(_){}}
  $('bAR').style.opacity=XR.ok.ar||XR.ok.vr?1:0.5;xrLabel();
}
// one button: AR where the device has it (its menu can put the dark VR room around the machine), else VR, for PC headsets
// while VR or AR is starting the button is locked: it is also the way out, and a second, impatient press ended AR again before its first pictures
const xrWait=()=>XR.busy||XR.session&&XR.frames<30&&performance.now()-XR.t0<15000;
function xrLabel(){const k=XR.ok||{},w=xrWait();$('bAR').disabled=!!w;clearTimeout(xrLabel.h);if(w)xrLabel.h=setTimeout(xrLabel,500);$('bAR').textContent=w?'Starting …':XR.session?(XR.ar?'Exit AR':'Exit VR'):k.ar?'Enter AR':k.vr?'Enter VR':'AR / VR'}
function xrWhy(){return XR.why||'No VR or AR headset found. On the Quest, open this page in its own browser; on a PC, connect the headset with Quest Link or Air Link first.'}
xrSupport();
$('bAR').onclick=()=>{const k=XR.ok||{},ar=!!k.ar;if(XR.session||ar||k.vr)enterXR(ar?'immersive-ar':'immersive-vr').catch(e=>alertBox('Could not start '+(ar?'AR':'VR')+': '+e.message));else alertBox(xrWhy())};
function alertBox(t){const h=$('help');$('help').hidden=true;let b=$('xrmsg');if(!b){b=document.createElement('div');b.id='xrmsg';b.style.cssText='position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);max-width:480px;width:calc(100% - 40px);background:rgba(14,10,30,.97);border:1px solid #6a5a9a;border-radius:12px;padding:16px 20px;font:15px/1.5 system-ui,sans-serif;z-index:10;color:#ddd';document.body.appendChild(b);b.onclick=()=>b.remove()}
  b.innerHTML='<b style="color:#ffb347">VR / AR</b><br>'+t+'<div style="margin-top:10px;color:#999;font-size:13px">Click to close</div>'}
function xrLayer(s,ar){const q=QUAL[PREF.quality],l=new XRWebGLLayer(s,gl,{antialias:true,alpha:true,framebufferScaleFactor:q.scale})  /* with alpha in VR too: the same kind of picture as AR, as VR stayed black on a Quest 3 (browser 158) without */;try{l.fixedFoveation=q.fov}catch(_){}return l}
// the picture quality was changed while in the headset: a new picture size, from the next picture on
// The menu's sharp copy (AR): a small picture of its own that the headset lays under ours, always at its full sharpness, however small the machine's picture is. Where the menu is, our picture has a hole that it shows through, so hands and the machine still go in front of it.
// Only when it is switched on (Options, Headset menu): the session has to be asked for the 'layers' feature, and from then on this browser refuses the usual baseLayer (0.9.309 couldn't start AR on the Quest for that). Everything then goes in the list of layers, and if that is refused too, AR starts again the usual way
const SHARP={q:null,b:null,ver:-1,use:false,said:'',
  apply(s,more){s.updateRenderState(XR.lay?{layers:SHARP.q?[SHARP.q,XR.layer]:[XR.layer],...more}:{baseLayer:XR.layer,...more})},
  off(why){const s=XR.session;if(SHARP.q){const q=SHARP.q;SHARP.q=null;if(s)try{SHARP.apply(s)}catch(_){}setTimeout(()=>{try{q.destroy()}catch(_){}},300)}SHARP.use=false;if(why&&why!==SHARP.said){SHARP.said=why;console.log('menu at its own sharpness: '+why)}},
  on(){const s=XR.session;if(!s||!XR.ar||!XR.lay||SHARP.q)return;
    if(typeof XRWebGLBinding==='undefined'||!XRWebGLBinding.prototype.createQuadLayer||s.enabledFeatures&&!s.enabledFeatures.includes('layers')){SHARP.off('not offered by this browser');return}
    try{SHARP.b=new XRWebGLBinding(s,gl);SHARP.q=SHARP.b.createQuadLayer({space:XR.ref,viewPixelWidth:MENU.W,viewPixelHeight:MENU.H,layout:'mono',width:MENU.w/2,height:MENU.h/2,transform:new XRRigidTransform({x:0,y:-500,z:0})});SHARP.ver=-1;SHARP.n=0;SHARP.use=false;SHARP.apply(s);console.log('menu at its own sharpness: on')}catch(e){SHARP.off(e.message)}},
  // once for every picture, before it is drawn: the panel's place and, when it was painted anew, its content
  tick(frame){const q=SHARP.q;SHARP.use=false;if(!q||!MENU.cv)return;const now=XR.session.renderState.layers;if(!now||!now.includes(q))return;  /* it counts from the next picture on */
    const show=!XR.placing&&!menuHid()&&!roomOn();try{
      if(!show&&SHARP.ver>=0){if(SHARP.seen){SHARP.seen=false;q.transform=new XRRigidTransform({x:0,y:-500,z:0})}return}
      const m=M4.mul(ANCHOR,menuPose()),k=Math.hypot(m[0],m[1],m[2])||1,r=[0,1,2,4,5,6,8,9,10].map(i=>m[i]/k),[a,b,c,d,e,f,g,h,i]=r,t=a+e+i;let x,y,z,w;
      if(t>0){const s=2*Math.sqrt(t+1);w=s/4;x=(f-h)/s;y=(g-c)/s;z=(b-d)/s}else if(a>e&&a>i){const s=2*Math.sqrt(1+a-e-i);w=(f-h)/s;x=s/4;y=(d+b)/s;z=(g+c)/s}else if(e>i){const s=2*Math.sqrt(1+e-a-i);w=(g-c)/s;x=(d+b)/s;y=s/4;z=(h+f)/s}else{const s=2*Math.sqrt(1+i-a-e);w=(b-d)/s;x=(g+c)/s;y=(h+f)/s;z=s/4}
      q.transform=new XRRigidTransform({x:m[12],y:m[13],z:m[14]},{x,y,z,w});q.width=MENU.w*k/2;q.height=MENU.h*k/2;SHARP.seen=true;
      if(SHARP.ver!==MENU.ver||q.needsRedraw){if(SHARP.n<3)while(gl.getError());const u=SHARP.b.getSubImage(q,frame);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,u.colorTexture);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texSubImage2D(gl.TEXTURE_2D,0,u.viewport.x,u.viewport.y,gl.RGBA,gl.UNSIGNED_BYTE,MENU.cv);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.bindTexture(gl.TEXTURE_2D,null);const er=SHARP.n++<3?gl.getError():0;if(er)throw new Error('graphics error '+er);SHARP.ver=MENU.ver}
      if(!show){SHARP.seen=false;q.transform=new XRRigidTransform({x:0,y:-500,z:0});return}
      SHARP.use=true}catch(e){SHARP.off(e.message)}}};
const sharpLabel=()=>{$('bSharp').textContent='Headset menu: '+(OPT.sharp==='on'?'sharp (test)':'plain')};sharpLabel();
// the layer that is being shown now (a new one counts from the next picture on)
const xrNow=s=>s.renderState.baseLayer||[...(s.renderState.layers||[])].find(l=>l&&l.framebuffer!==undefined)||XR.layer;
function xrQuality(){const s=XR.session;if(!s)return;try{XR.layer=xrLayer(s,XR.ar);SHARP.apply(s)}catch(e){console.log('quality in VR: '+e.message);toast('This quality starts the next time you enter VR')}}
// for the log and "Copy debug info"
const xrState=()=>XR.frames+' pictures drawn · '+(XR.ar?XR.placing?'the machine was not put down yet'+(XR.reticle?'':', no place on the floor found')+(XR.back?', looking for its old place':''):'machine put down'+(XR.how?' ('+XR.how+')':''):'VR')+(LOAD.on?' · a table is loading':'')+(G.paused?' · paused':'');
// leaving may already be under way (pressed twice, or the headset ended it)
function xrEnd(){const s=XR.session;if(XR.inF){XR.leave=true;return}  /* pressed on the floating menu, in the middle of a picture: finish the picture first */
  if(s)try{const p=s.end();if(p&&p.catch)p.catch(()=>{})}catch(_){}}
async function enterXR(mode){
  SND.init();
  if(xrWait())return;
  if(XR.session){xrEnd();return}
  XR.busy=true;xrLabel();BOX.write();try{await xrStart(mode)}finally{XR.busy=false;xrLabel()}}  /* pressed twice: one start is enough */
async function xrStart(mode){
  const ar=mode==='immersive-ar';
  let s=null;try{s=await navigator.xr.requestSession(mode,{requiredFeatures:['local-floor'],optionalFeatures:ar?['hit-test','anchors','dom-overlay','hand-tracking',...(OPT.sharp==='on'?['layers']:[])]:['hand-tracking'],...(ar?{domOverlay:{root:document.body}}:{})});
  await gl.makeXRCompatible();if(PREF.quality==='auto')autoTable();
  const layer=xrLayer(s,ar);SHARP.q=null;XR.layer=layer;XR.lay=ar&&OPT.sharp==='on'&&(!s.enabledFeatures||s.enabledFeatures.includes('layers'));
  try{SHARP.apply(s,{depthNear:0.03,depthFar:40})}catch(e){if(!XR.lay)throw e;
    /* never let the sharp menu stand in the way of AR */console.log('sharp menu refused, AR starts without it: '+e.message);XR.lay=false;OPT.sharp='off';optSave();sharpLabel();try{await s.end()}catch(_){}s=null;return await xrStart(mode)}
  XR.ref=await s.requestReferenceSpace('local-floor');
  // the Quest's recenter (hold the Meta button, or the hand menu) puts the machine back in front of you
  try{XR.ref.addEventListener('reset',e=>{if(!XR.ar){XR.placed=false;XR.move=null}
    else if(!XR.placing&&!XR.anc&&e.transform){const p=XR.placed;setAnchor(M4.mul(M4.inv(e.transform.matrix),ANCHOR));XR.placed=p;XR.move=null}})  /* AR: the machine stays where it stands in the room */}catch(_){}
  SHARP.q=null;SHARP.use=SHARP.seen=false;SHARP.said='';Object.assign(XR,{session:s,layer,ar,placing:ar,placed:false,reticle:null,hitSrc:null,hands:{}});
  XR.rpos=null;XR.ryaw=null;XR.anc=null;XR.ancWait=false;XR.vs=1;XR.chk=null;XR.at=null;XR.walked=false;XLOG.k=XLOG.f='';MENU.page='main';MENU.key='';MENU.drag=null;
  s.addEventListener('end',()=>{if(XR.session!==s)return;console.log((ar?'AR':'VR')+' ended after '+Math.round((performance.now()-XR.t0)/1000)+' s: '+xrState());arSave();if(TEST.on&&!$('tpanel'))closeTest();XR.session=null;XR.ar=false;setAnchor(M4.I());lastT=0;xrLabel();IN.xr={l:false,r:false,pl:false};flipState();requestAnimationFrame(frame)});
  SHARP.on();XR.t0=performance.now();XR.frames=0;XR.how='';if(ar)arBack(s);console.log((ar?'AR':'VR')+' started: picture '+layer.framebufferWidth+'x'+layer.framebufferHeight+', '+(s.frameRate||'?')+' a second, table height '+PREF.height);
  $('tip').style.opacity=0;
  /* not waited for: the picture must not depend on this answer */
  if(ar)(async()=>{const vs=await s.requestReferenceSpace('viewer'),h=await s.requestHitTestSource({space:vs});if(XR.session===s)XR.hitSrc=h})().catch(()=>{});
  xrLabel();$('hud').textContent='';
  s.requestAnimationFrame(xrFrame);
  }catch(e){console.log((ar?'AR':'VR')+' could not start: '+e.message);if(s&&XR.session!==s)try{s.end().catch(()=>{})}catch(_){}throw e}
}
// quality auto: down a step (QSTEP: a smaller picture, then no glass and glow) when the headset can't keep up, and up again when there is room. A step that was too slow for this table isn't tried again for three minutes, and the step is kept with the table for the next time.
// A step down that brings nothing is taken back: some tables miss a picture now and then at any size (The Beatles: 67-70 of 72 on high and on the smallest)
const XA={t:0,n:0,k:1,id:'',low:0,good:0,min:0,slow:0,behind:false,try:null,hold:0,r0:0,rid:'',rs:null};
function autoStep(k,keep){XA.k=k;XA.low=XA.good=0;XA.try=null;Object.assign(QUAL.auto,QSTEP[k]);if(!keep)return;xrQuality();const e=statCur();if(e){e.aq=k;e.aqMin=XA.min;e.aqV=VERSION;statSave()}console.log('quality auto: step '+(k+1)+' of '+QSTEP.length+', picture '+Math.round(QSTEP[k].scale*100)+'%')}
function autoTable(){const id=statKey();if(XA.id===id)return false;XA.id=id;const e=statCur(),own=e&&e.aqV===VERSION,k=own&&QSTEP[e.aq]?e.aq:1/* a new version may be faster */,was=XA.k;XA.min=own?e.aqMin||0:0;XA.hold=0;autoStep(k);return k!==was}
// a Quest may run at 90 or 120 pictures a second. A table that can't keep up then falls to half of that; at 72 there is more time for each picture, so ask for 72. A table that needed it is remembered and gets it from the start, so the rate doesn't go to and fro
const rateAsk=(s,r)=>{try{s.updateTargetFrameRate(r).catch(()=>{})}catch(_){}};
function xrRate(ms,s){const id=statKey(),e=statCur(),want=!!e&&e.hz===72&&e.hzV===VERSION;if(!s.updateTargetFrameRate||!s.supportedFrameRates)return;
  if(XA.rs!==s){XA.rs=s;XA.r0=0;XA.rid=''}  /* every time VR or AR starts, the headset is back at its own rate */
  const f=[...s.supportedFrameRates].filter(r=>r>=71&&r<=73)[0];if(!f)return;
  if(XA.rid!==id){XA.rid=id;XA.slow=0;XA.rest=5;XA.asks=0;if(XA.r0&&!want){rateAsk(s,XA.r0);XA.r0=0}}
  const rest=XA.rest>0;if(rest)XA.rest--;if(!(s.frameRate>75)){XA.wait=0;return}
  if(want){if(XA.wait>0){XA.wait--;return}if(XA.asks++<4){XA.r0=XA.r0||s.frameRate;XA.low=-1;XA.wait=3;rateAsk(s,f)}return}
  if(rest)return;  /* the first seconds of a table are never smooth */
  XA.slow=ms>1000/s.frameRate*1.1?XA.slow+1:Math.max(0,XA.slow-0.5);if(XA.slow<3)return;
  XA.r0=s.frameRate;XA.low=-1;XA.wait=3;XA.asks=1;if(e){e.hz=72;e.hzV=VERSION;statSave()}console.log('asked the headset for 72 pictures a second instead of '+Math.round(s.frameRate));rateAsk(s,f)}
function xrAuto(t,s,pose){const auto=PREF.quality==='auto',per=1000/(s.frameRate||72);if(auto&&!LOAD.on&&autoTable())xrQuality();
  if(!XR.placing&&!LOAD.on&&!G.paused){XA.n++;if(!XA.t)XA.t=t;const el=t-XA.t;if(el>1000){const ms=el/XA.n;XA.t=t;XA.n=0;if(ms<400){xrRate(ms,s);XA.behind=ms>per*1.1;
      if(auto&&!(XA.rest>0)&&!(XA.wait>0)){const T=XA.try;XA.ms=XA.ms?XA.ms*0.75+ms*0.25:ms;if(XA.hold>0)XA.hold--;
        if(T&&++T.n>2){T.s+=ms;if(T.n>=10){const a=T.s/(T.n-2);XA.try=null;if(a>T.ms*0.96){const k=T.k;XA.min=T.min;XA.hold=120;autoStep(k,true);XA.ms=0;console.log('quality auto: a smaller picture was no faster')}}}
        else if(ms>per*1.1&&(XR.cpu||0)<ms*0.85){XA.good=0;XA.low+=ms>per*1.25?2.5:1;if(!T&&XA.low>=7&&!XA.hold&&XA.k<QSTEP.length-1){const o={k:XA.k,min:XA.min,ms:XA.ms,n:0,s:0};XA.min=XA.k+1;autoStep(Math.min(QSTEP.length-1,XA.k+(ms>per*2?2:1)),true);XA.try=o}}
        else{XA.low=Math.max(0,XA.low-0.5);if(ms<per*1.08){if(++XA.good>=(XA.k>XA.min?25:180)&&XA.k>0){XA.min=Math.min(XA.min,XA.k-1);autoStep(XA.k-1,true)}}else XA.good=0}}}}}else{XA.t=0;XA.n=0}
  XR.vs=XR.placing?0.6:1;for(const v of pose.views)if(v.requestViewportScale)try{v.requestViewportScale(XR.vs)}catch(_){}}
// how much higher or lower the player wants the machine in VR. Until 0.9.190 moving it in AR counted too, without a limit: VR then began far above or below the machine and its room, in the dark
function okHeight(h){return Number.isFinite(h)?clamp(h,-0.3,0.3):0}
function placeInFront(pose){
  PREF.height=okHeight(PREF.height);
  const m=pose.transform.matrix,f=[-m[8],0,-m[10]],l=Math.hypot(f[0],f[2])||1;f[0]/=l;f[2]/=l;
  const seated=PREF.seat==='sit'||(PREF.seat!=='stand'&&m[13]<1.35);XR.seated=seated;
  // sitting: raise or lower the machine so the lockdown bar sits the same distance below your eyes as when standing
  const y=seated?m[13]-1.55+PREF.height:PREF.height;
  const yaw=Math.atan2(-f[0],-f[2]),pos=[m[12]+f[0]*(seated?0.19:0.22),y,m[14]+f[2]*(seated?0.19:0.22)];
  setAnchor(M4.mul(M4.tr(...pos),M4.ry(yaw)));XR.placed=true;XR.at=[m[12],m[13],m[14],yaw];
}
// VR places the machine by where the head is in the first picture. A headset that is still switching over can give a wrong place then, and the player would look into the dark: in the first seconds the machine follows a head that turns up somewhere else, and later it comes back when it is far out of reach
function vrCheck(t,pose,s){const m=pose.transform.matrix,k=XR.chk||(XR.chk={t0:t,n:0,next:0}),el=t-k.t0,a=XR.at;if(!a||XR.move||PL.grab||MENU.drag)return;
  const dx=Math.hypot(m[12]-a[0],m[14]-a[2]),dy=Math.abs(m[13]-a[1]),turn=Math.abs(Math.atan2(Math.sin(Math.atan2(m[8],m[10])-a[3]),Math.cos(Math.atan2(m[8],m[10])-a[3])));
  const c=M4.pt(ANCHOR,[0,0,-0.6]),far=Math.hypot(m[12]-c[0],m[14]-c[2])>4||Math.abs(m[13]-1.5-c[1])>1.4;
  if(el<6000&&!XR.walked&&(dx>0.6||dy>0.35||el<3000&&turn>1&&Math.abs(m[9])<0.8)||far){placeInFront(pose);if(k.n++<8)console.log('VR: the head was somewhere else ('+dx.toFixed(2)+' m, '+dy.toFixed(2)+' m up or down, '+Math.round(turn*57.3)+' degrees): machine placed again after '+(el/1000).toFixed(1)+' s')}}
// what the picture in VR holds, for the log: right after the start, after 1.5 and after 6 seconds
function vrLook(t,pose,s,layer){const k=XR.chk;if(!k||t-k.t0<[0,1500,6000,1e12][k.next])return;k.next++;const m=pose.transform.matrix,f=v=>v.toFixed(2),B=[];
  try{while(gl.getError());const p=new Uint8Array(4096);for(const v of pose.views){const vp=layer.getViewport(v);gl.readPixels(vp.x+(vp.width>>1)-16,vp.y+(vp.height>>1)-16,32,32,gl.RGBA,gl.UNSIGNED_BYTE,p);const e=gl.getError();let q=0;for(let i=0;i<p.length;i+=4)q+=p[i]+p[i+1]+p[i+2];B.push(e?'not readable ('+e+')':(q/3072).toFixed(0)+' of 255, alpha '+p[3])}}catch(e){B.push(e.message)}
  console.log('VR check '+k.next+': head '+f(m[12])+' '+f(m[13])+' '+f(m[14])+(pose.emulatedPosition?' (guessed)':'')+' facing '+Math.round(Math.atan2(m[8],m[10])*57.3)+' · machine '+f(ANCHOR[12])+' '+f(ANCHOR[13])+' '+f(ANCHOR[14])+' facing '+Math.round(Math.atan2(ANCHOR[8],ANCHOR[10])*57.3)+' · '+s.visibilityState+' · eyes '+pose.views.length+' · middle of the picture '+B.join(' and '))}
// plunger grab and cabinet nudges, for controllers and bare hands (wp: hand position in the world)
// a Visual Pinball table's script wants a coin (5) and then Start (1): press both, as the keys would
// no ball in play: none loose on the table, and none has moved for 5 s (captive balls sit held in kickers)
// or Start hasn't been pressed since the table loaded (some tables leave a ball waiting in the plunger lane)
const nameEntry=()=>SCR.on&&SCR.G&&(SCR.G.hsbmodeactive===true||SCR.G.hsbmodeactive===-1);  /* the high score name entry most original tables share: Start and the plunger pick letters there */
setInterval(()=>{if(nameEntry()&&!G.paused)toast('High score! Pick a letter with the flippers, then press Start (1) or the plunger to accept it. After 3 letters, Start begins a new game.',1600)},1000);
// …but not in the wait between two balls (the bonus count: up to 8 s or so): Start would add a player, or end the game (Wallace and Gromit takes it for a slam tilt)
const tableIdle=()=>SCR.on&&!nameEntry()&&PT-(XR.csT||-99)>10&&!(SCR.started&&PT-(SCR.ballT===undefined?-99:SCR.ballT)<14)&&(!SCR.started||!balls.some(b=>b.live&&(!b.aux&&(!b.cap||(b.movedT!==undefined&&PT-b.movedT<5))||(b.cap&&b.capK&&!b.capK.sub&&!b.capK.under&&Math.abs(b.capK.x-PL.x)<PL.hw+0.01&&b.capK.y<L*0.3))));  /* a ball waiting in the gun or launcher at the foot of the lane is a ball in play (Terminator 2) */
// is the game over (or not begun)? Then the Start button and the coin slots blink. Most scripts say so themselves; else it shows by no ball being in play for a while
/* 1942 asks after Start how many balls to play, on a screen that is hard to see here */
let askT=-99;setInterval(()=>{if(SCR.on&&SCR.G&&SCR.G.choosingballs===true&&!G.paused&&PT-askT>4){askT=PT;toast('Choose your game: left flipper = 3 balls, right flipper = 5 balls',4500)}},400);
function gameOver(){if(SCR.on&&SCR.G&&SCR.G.choosingballs===true)return false;if(LOAD.on||G.paused||TEST.on||nameEntry()||PT-(XR.csT||-99)<3)return false;if(!SCR.on)return G.mode==='attract';
  const sam=SCR.vpm&&SCR.vpm.$M&&SCR.vpm.$M.sam&&SCR.vpm.$M;if(sam){if(sam.sol2&1)OVER.live=PT;if(PT-(OVER.live===undefined||OVER.live>PT?-99:OVER.live)<14)return false}  /* a Stern S.A.M. switches its flippers off while it counts the bonus */
  const g=SCR.G||{};for(const k of ['bgameinplay','gameinplay','bgameinprogress','glf_gamestarted']){const v=g[k];if(v===true||v===-1||v===1)return false;if(v===false||v===0)return true}return tableIdle()}
// does it want a coin first? yes, no, or null when the table doesn't tell (a real machine's program keeps its credits to itself)
function wantsCoin(){if(!SCR.on)return false;if(SCR.vpm)return null;if(!SCR.coinKey)return false;const g=SCR.G||{},on=v=>v===true||v===-1||v===1;for(const k of ['bfreeplay','freeplay'])if(on(g[k]))return false;for(const k of ['credits','credit'])if(typeof g[k]==='number'||typeof g[k]==='string'&&g[k]!==''&&!isNaN(g[k]))return Number(g[k])<=0;return null}
const OVER={coin:false,start:false,on:false,t:0,was:false,blink:()=>OVER.on&&performance.now()%900<450};
function overTick(){const now=performance.now();if(now-OVER.t<250)return;OVER.t=now;const o=gameOver();if(o&&!OVER.on&&OVER.was)toast('Game over \u2013 '+(XR.session?'touch the blinking button, or Coin + Start in the menu':isTouch&&document.body.classList.contains('touch')?'press Launch to start again':SCR.on?(wantsCoin()===false?'press '+keyOf('start')+' to start again':keyOf('coin')+' for a coin, then '+keyOf('start')+' to start again'):'Enter to start again'),6000);if(!o)OVER.was=true;OVER.on=o;const c=o?wantsCoin():false;OVER.coin=o&&c!==false;OVER.start=o&&c!==true}
function coinStart(){if(!SCR.on){game.start();return}XR.csT=PT;
  /* most Data East machines want two coins for a game */
  const two=!!(SCR.vpm&&SCR.vpm.$M&&SCR.vpm.$M.de),wait=two?1900:500;if(two)setTimeout(()=>{IN.coinBtn=true;flipState();setTimeout(()=>{IN.coinBtn=false;flipState()},150)},450);
  IN.coinBtn=true;flipState();setTimeout(()=>{IN.coinBtn=false;flipState()},150);
  setTimeout(()=>{if(balls.some(b=>b.live&&!b.aux&&!b.cap&&b.movedT!==undefined&&PT-b.movedT<1))return;  /* a ball has come out meanwhile: leave Start alone */IN.startBtn=true;flipState();setTimeout(()=>{IN.startBtn=false;flipState()},150)},wait)}
// VR/AR: touch the cabinet's own Start button (front, left) or a coin slot on the coin door
function pressKey(k){IN[k]=true;flipState();setTimeout(()=>{IN[k]=false;flipState()},150)}
function cabButtons(side,hp,h,key){if(!SCR.on)return;const fy=-0.1355,d=(x,y,z)=>Math.hypot(hp[0]-x,hp[1]-y,hp[2]-z);
  const hit=d(0.06,fy-0.01,0.02)<0.035?'start':(d(0.215,fy-0.01,-0.12)<0.04||d(0.305,fy-0.01,-0.12)<0.04)?'coin':'';
  if(hit&&h[key]!==hit&&PT-(XR.btT||-9)>0.6){XR.btT=PT;if(hit==='start'){pressKey('startBtn');SCR.started=true;toast('Start')}else{pressKey('coinBtn');toast('Coin in')}haptic(side,0.7,60)}
  h[key]=hit}
function handsOn(side,wp,grip,h,reach){
  const hp=M4.pt(TLi,M4.pt(M4.inv(ANCHOR),wp));h.wpos=wp;h.tpos=hp;
  const knob=[PL.x,KNOB_Y-PL.travel*PL.pull,0.008],nearKnob=Math.hypot(hp[0]-knob[0],hp[1]-knob[1],hp[2]-knob[2])<reach;
  if(nearKnob&&!h.near)haptic(side,0.25,15);h.near=nearKnob;if(nearKnob)XR.knobNear=1;
  cabButtons(side,hp,h,'onB');
  // grab: squeeze near the knob, or reach it while already squeezing
  if(grip&&nearKnob&&!PL.grab&&PL.fireT<=0){if(G.mode==='attract')game.start();else if(tableIdle()){coinStart();toast('No ball in play: coin in, Start')}
    PL.grab={side,y0:hp[1]+PL.pull*0.05};PL.held=false;haptic(side,0.5,30)}
  if(PL.grab&&PL.grab.side===side){if(grip){const np=clamp((PL.grab.y0-hp[1])/0.05,0,1);if(Math.abs(np-PL.pull)>0.08)haptic(side,0.1,10);PL.pull=np}else release()}
  if(h.last){const v=V3.mul(V3.sub(hp,h.last),1/Math.max(0.005,XR.dt||0.014));
    const nearFront=hp[1]<-0.08&&hp[1]>-0.3&&hp[0]>-0.1&&hp[0]<W+0.1&&hp[2]>-0.2&&hp[2]<0.2;
    const nearL=hp[0]<0.0&&hp[0]>-0.15&&hp[1]>-0.1&&hp[1]<0.6,nearR=hp[0]>W&&hp[0]<W+0.15&&hp[1]>-0.1&&hp[1]<0.6;
    if(PT-(XR.nudgeT||0)>0.45){if(nearFront&&v[1]>0.6){game.nudge(0,1);XR.nudgeT=PT;haptic(side,0.8,50)}
      else if(nearL&&v[0]>0.6){game.nudge(1,0.3);XR.nudgeT=PT;haptic(side,0.8,50)}else if(nearR&&v[0]<-0.6){game.nudge(-1,0.3);XR.nudgeT=PT;haptic(side,0.8,50)}}}
  h.last=hp;return hp;
}
// bare hands (controllers put down): pinch thumb and index finger
const JOINTS=['wrist','thumb-metacarpal','thumb-phalanx-proximal','thumb-phalanx-distal','thumb-tip','index-finger-metacarpal','index-finger-phalanx-proximal','index-finger-phalanx-intermediate','index-finger-phalanx-distal','index-finger-tip',
  'middle-finger-phalanx-proximal','middle-finger-phalanx-intermediate','middle-finger-tip','ring-finger-phalanx-proximal','ring-finger-phalanx-intermediate','ring-finger-tip','pinky-finger-phalanx-proximal','pinky-finger-phalanx-intermediate','pinky-finger-tip'];
function handInput(src,frame,side,st){
  const hand=src.hand,h=XR.hands[side]||(XR.hands[side]={ed:{},last:null});
  const jp={};for(const n of JOINTS){const j=hand.get(n);const p=j&&frame.getJointPose&&frame.getJointPose(j,XR.ref);
    if(p){const t=p.transform.position;jp[n]=[t.x,t.y,t.z];XR.joints.push([t.x,t.y,t.z,Math.max(0.005,(p.radius||0.008)*0.9),side])}}
  const th=jp['thumb-tip'],ix=jp['index-finger-tip'];if(!th||!ix)return;
  const d=Math.hypot(th[0]-ix[0],th[1]-ix[1],th[2]-ix[2]);
  const pinch=h.pinch?d<0.04:d<0.022;h.pinch=pinch;
  const mid=[(th[0]+ix[0])/2,(th[1]+ix[1])/2,(th[2]+ix[2])/2];
  // closed fist: middle and ring fingertips near the wrist
  const wr=jp['wrist'],mt=jp['middle-finger-tip'],rt=jp['ring-finger-tip'],pp=jp['middle-finger-phalanx-proximal'];
  const dm=wr&&mt?Math.hypot(mt[0]-wr[0],mt[1]-wr[1],mt[2]-wr[2]):1,dr=wr&&rt?Math.hypot(rt[0]-wr[0],rt[1]-wr[1],rt[2]-wr[2]):1;
  const fist=(dm+dr)/2<(h.fist?0.135:0.115);h.fist=fist;
  const palm=wr&&pp?[(wr[0]+pp[0])/2,(wr[1]+pp[1])/2,(wr[2]+pp[2])/2]:mid;
  if(XR.placing){if(pinch&&!h.ed.t&&XR.reticle){setAnchor(XR.reticle.slice());XR.placing=false;XR.placed=true}if(pinch)XR.aimHand=side;h.ed.t=pinch;return}
  const onMenu=menuPoint(src,frame,side,pinch,false,h,ix);
  const toT=w=>M4.pt(TLi,M4.pt(M4.inv(ANCHOR),w)),knob=[PL.x,KNOB_Y-PL.travel*PL.pull,0.008];
  const dk=w=>{const q=toT(w);return Math.hypot(q[0]-knob[0],q[1]-knob[1],q[2]-knob[2])};
  const usePalm=dk(palm)<dk(mid),at=usePalm?palm:mid,nearKnob=dk(at)<0.11;
  const grabbing=PL.grab&&PL.grab.side===side,hold=pinch||fist;
  handsOn(side,at,hold&&(nearKnob||grabbing),h,0.11);cabButtons(side,toT(ix),h,'onBi');h.wpos=palm;h.tpos=toT(palm);h.hold=fist;h.seen=XR.frameNo;
  if(onMenu);
  else if(pinch&&!h.ed.t&&G.mode==='attract'&&!nearKnob)game.start();
  else if(!(PL.grab&&PL.grab.side===side)&&!nearKnob){if(side==='left')st.l=pinch;else if(side==='right')st.r=pinch}
  h.ed.t=pinch;h.ed.g=hold&&(nearKnob||grabbing);
}
// the thumbsticks change where you stand: left stick turns (left/right) and raises or lowers the machine (up/down), right stick walks (forward, back, left, right).
// In AR the room stays put, so the machine moves instead: left stick turns it on the spot, right stick slides it away, nearer or sideways
function stickMove(side,x,y,d,m){const c=v=>Math.abs(v)<0.2?0:Math.sign(v)*((Math.abs(v)-0.2)/0.8)**2,cx=c(x),cy=c(y);
  if(side==='left'){if(cx){const p=XR.ar||!m?M4.pt(ANCHOR,[0,0,-0.6]):[m[12],0,m[14]];setAnchor(M4.mul(M4.tr(p[0],0,p[2]),M4.mul(M4.ry((XR.ar?-1:1)*cx*1.1*d),M4.mul(M4.tr(-p[0],0,-p[2]),ANCHOR))))}
    if(cy&&!XR.ar&&Math.abs(y)>Math.abs(x)){const h0=PREF.height;PREF.height=clamp(h0-cy*0.25*d,-0.3,0.3);setAnchor(M4.mul(M4.tr(0,PREF.height-h0,0),ANCHOR));XR.hSave=1}else if(XR.hSave){XR.hSave=0;savePref()}return}
  if(!(cx||cy)||!m)return;XR.walked=true;
  let f=[-m[8],-m[10]];if(Math.hypot(...f)<0.35)f=m[9]>0?[m[4],m[6]]:[-m[4],-m[6]];  /* looking almost straight down: the top of the head points forward */
  if(XR.ar){const w=M4.dir(ANCHOR,[0,0,-1]);f=[w[0],w[2]]}
  const l=Math.hypot(...f)||1,fx=f[0]/l,fz=f[1]/l,k=(XR.ar?-0.5:0.8)*d,fw=-cy*k,rt=cx*k,a=M4.mul(M4.tr(-(fx*fw-fz*rt),0,-(fz*fw+fx*rt)),ANCHOR),q=M4.pt(a,[0,0,-0.6]);
  if(Math.hypot(q[0]-m[12],q[2]-m[14])<4)setAnchor(a)}
function xrInput(frame){XR.joints=[];XR.knobNear=0;XR.frameNo=(XR.frameNo||0)+1;
  const ctrls=[];const st={l:false,r:false,pl:false};const C2W=ANCHOR,W2C=M4.inv(ANCHOR);
  for(const src of XR.session.inputSources){
    const side0=src.handedness;
    if(src.hand){handInput(src,frame,side0,st);continue}
    const gp=src.gamepad,side=src.handedness;if(!gp)continue;
    const pose=src.gripSpace&&frame.getPose(src.gripSpace,XR.ref);if(pose)ctrls.push(pose.transform.matrix);
    const b=i=>gp.buttons[i]&&(gp.buttons[i].pressed||gp.buttons[i].value>0.5),bv=i=>gp.buttons[i]?gp.buttons[i].value:0;
    const h=XR.hands[side]||(XR.hands[side]={ed:{},last:null});
    const trig=bv(0)>0.35,grip=b(1),ax=b(4),by=b(5),stick=b(3);
    if(XR.placing){
      if(trig&&!h.ed.t&&XR.reticle){setAnchor(XR.reticle.slice());XR.placing=false;XR.placed=true;haptic(side,0.6,60);h.ed.t=true;continue}
      if(trig)XR.aimHand=side;
    }else{
      const onMenu=menuPoint(src,frame,side,trig,grip,h);if(onMenu);  /* pointing at the menu: the trigger presses its buttons */
      else if(side==='left')st.l=trig;else if(side==='right')st.r=trig;else st.l=st.r=trig;
      // physical plunger grab
      if(pose){const m=pose.transform.matrix;handsOn(side,[m[12]-m[8]*0.035,m[13]-m[9]*0.035,m[14]-m[10]*0.035],grip,h,0.12)}
      h.hold=grip;h.seen=XR.frameNo;
      if(ax){if(G.mode==='attract'&&ax&&!h.ed.a)game.start();else if(G.mode!=='attract')st.pl=true}
      if(by&&!h.ed.b){if(SCR.on&&side==='left'){coinStart();haptic(side,0.6,50);toast('Coin in, Start')}else if(G.mode==='attract')game.start();else{game.nudge(0,1);haptic(side,0.7,40)}}
      // the grips are the shoulder buttons: each nudges from its own side (near the plunger knob they grab it instead)
      if(grip&&!h.ed.g&&!onMenu&&!h.near&&!PL.grab&&G.mode!=='attract'&&PT-(XR.nudgeT||0)>0.2){nudgeSide(side==='left'?'l':'r');XR.nudgeT=PT;haptic(side,0.7,40)}
      if(!PL.grab||PL.grab.side!==side){const a=stickRest(XR['rest'+side]||(XR['rest'+side]={}),[gp.axes[2]||0,gp.axes[3]||0],true);if(!menuStick(side,a[1]))stickMove(side,a[0],a[1],XR.dt||0.014,XR.lastPose&&XR.lastPose.transform.matrix)}
      // thumbstick click: left brings the machine in front of you, right rescues a stuck ball (as the B key; the debug info logs where it was)
      if(stick&&!h.ed.s){if(side==='right'){rescueBall();haptic(side,0.6,60);toast('Rescue ball')}else placeInFront(frame.getViewerPose(XR.ref))}
      if(XR.ar&&side==='right'){if(b(1)&&XR.hands.left&&XR.hands.left.ed.g&&!PL.grab&&!MENU.drag)XR.bothT=(XR.bothT||0)+(XR.dt||0.014);else XR.bothT=0}
      if(XR.ar&&XR.bothT>1){XR.bothT=0;arAgain()}
    }
    h.ed.t=trig;h.ed.g=grip;h.ed.a=ax;h.ed.b=by;h.ed.s=stick;h.ed.gNear=grip&&!!PL.grab;
  }
  // both hands holding the cabinet (fists or grips near its top edges): move it with your hands
  const L=XR.hands.left,Rh=XR.hands.right;
  const onCab=h=>h&&h.seen===XR.frameNo&&h.hold&&h.tpos&&!(PL.grab&&PL.grab.side===(h===L?'left':'right'))&&
    h.tpos[0]>-0.22&&h.tpos[0]<W+0.22&&h.tpos[1]>-0.4&&h.tpos[1]<1.2&&h.tpos[2]>-0.15&&h.tpos[2]<0.4;
  if(!XR.placing&&(XR.move?(L&&Rh&&L.hold&&Rh.hold&&L.seen===XR.frameNo&&Rh.seen===XR.frameNo):(XR.holdT=onCab(L)&&onCab(Rh)?(XR.holdT||0)+(XR.dt||0.014):0)>0.5)){  /* held for half a second: a quick squeeze is a nudge */
    const mid=[(L.wpos[0]+Rh.wpos[0])/2,(L.wpos[1]+Rh.wpos[1])/2,(L.wpos[2]+Rh.wpos[2])/2];
    const ang=Math.atan2(Rh.wpos[2]-L.wpos[2],Rh.wpos[0]-L.wpos[0]);
    if(!XR.move){XR.move={m0:mid,ang0:ang,a0:ANCHOR.slice()};haptic('left',0.5,30);haptic('right',0.5,30);toast('Moving the machine')}
    // follow the hands: move with their midpoint, turn as the line between them turns
    let da=-(ang-XR.move.ang0);da=Math.atan2(Math.sin(da),Math.cos(da));const m0=XR.move.m0;
    setAnchor(M4.mul(M4.tr(mid[0],mid[1],mid[2]),M4.mul(M4.ry(da),M4.mul(M4.tr(-m0[0],-m0[1],-m0[2]),XR.move.a0))));
    st.l=st.r=st.pl=false;
  }else if(XR.move){if(!XR.ar){PREF.height=okHeight(PREF.height+ANCHOR[13]-XR.move.a0[13]);savePref()}  /* AR: the machine stands in the room, that isn't VR's height */XR.move=null;haptic('left',0.3,20);haptic('right',0.3,20)}
  if(st.l!==IN.xr.l||st.r!==IN.xr.r||st.pl!==IN.xr.pl){IN.xr=st;flipState()}
  return ctrls;
}
// AR: choose the place on the floor again
function arAgain(){XR.back=null;if(XR.anc)try{XR.anc.a.delete()}catch(_){}XR.anc=null;XR.ancWait=false;XR.placing=true;XR.rpos=null;XR.ryaw=null;XR.reticle=null}
// AR: tie the machine to the real room. The headset keeps correcting where it thinks it is; an anchor tells by how much, and the machine moves along
function arPin(frame){if(XR.placing||XR.move||!XR.placed)return;
  if(!XR.anc){if(!XR.ancWait&&frame.createAnchor){XR.ancWait=true;try{frame.createAnchor(new XRRigidTransform({x:ANCHOR[12],y:ANCHOR[13],z:ANCHOR[14]}),XR.ref).then(a=>{if(!XR.session||!XR.ancWait||XR.placing)return;const q=XR.anc={a,m:null};if(a.requestPersistentHandle)a.requestPersistentHandle().then(id=>{q.id=id;if(XR.anc===q)arSave()}).catch(()=>{})}).catch(()=>{})}catch(_){}}return}
  const p=frame.getPose(XR.anc.a.anchorSpace,XR.ref);if(!p)return;const m=p.transform.matrix;
  if(XR.anc.m){const D=M4.mul(m,M4.inv(XR.anc.m)),yaw=Math.atan2(D[8],D[10]),q=M4.pt(D,[ANCHOR[12],ANCHOR[13],ANCHOR[14]]);
    if(Math.abs(yaw)>1e-5||Math.hypot(q[0]-ANCHOR[12],q[1]-ANCHOR[13],q[2]-ANCHOR[14])>1e-5){const a=M4.mul(M4.ry(yaw),ANCHOR);a[12]=q[0];a[13]=q[1];a[14]=q[2];setAnchor(a)}}  /* turned about the upright only, so it never leans */
  XR.anc.m=Float32Array.from(m);if(PT-(XR.savT||0)>2){XR.savT=PT;arSave()}}
// AR: the place in the room is kept (the Quest can find an anchor again), so the machine stands there again the next time
const ARK='vpjs-aranchor',arKept=()=>{try{return JSON.parse(localStorage.getItem(ARK)||'null')}catch(_){return null}};
function arSave(){const q=XR.anc;if(!q||!q.id||!q.m||!XR.ar)return;const rel=[...M4.mul(M4.inv(q.m),ANCHOR)].map(v=>+v.toFixed(4)),was=arKept();if(was&&was.id===q.id&&was.rel.join()===rel.join())return;
  if(was&&was.id!==q.id&&XR.session&&XR.session.deletePersistentAnchor)try{XR.session.deletePersistentAnchor(was.id).catch(()=>{})}catch(_){}
  try{localStorage.setItem(ARK,JSON.stringify({id:q.id,rel}))}catch(_){}}
function arBack(s){XR.back=null;const k=arKept();if(!k||!s.restorePersistentAnchor)return;try{s.restorePersistentAnchor(k.id).then(a=>{if(XR.session===s&&XR.placing)XR.back={a,k}}).catch(()=>{})}catch(_){}}
function arFound(frame){if(!XR.back)return false;const p=frame.getPose(XR.back.a.anchorSpace,XR.ref);if(!p||p.emulatedPosition)return false;
  const m=Float32Array.from(p.transform.matrix),A=M4.mul(m,XR.back.k.rel);setAnchor(M4.mul(M4.tr(A[12],A[13],A[14]),M4.ry(Math.atan2(A[8],A[10]))));
  XR.anc={a:XR.back.a,m,id:XR.back.k.id};XR.ancWait=true;XR.back=null;XR.placing=false;XR.placed=true;XR.how='at its old place';toast('The machine stands where you left it. Place on the floor (in the menu) moves it',5000);return true}
function arPlace(frame,pose){
  const s=XR.session,hm=pose.transform.matrix;let hit=null,aimed=false;
  // where a controller or hand points at the floor (the headset knows how high the floor is, also in a room it hasn't scanned)
  const far=(o,d)=>{if(d[1]>-0.05)return null;const t=-o[1]/d[1],p=[o[0]+d[0]*t,0,o[2]+d[2]*t],l=Math.hypot(p[0]-hm[12],p[2]-hm[14]);return t>0&&l>0.3&&l<6?p:null};
  const src=[...s.inputSources].filter(q=>q.targetRayMode==='tracked-pointer'&&q.targetRaySpace),rank=q=>q.handedness===XR.aimHand?0:q.handedness==='right'?1:2;src.sort((a,b)=>rank(a)-rank(b));
  for(const q of src){const p=frame.getPose(q.targetRaySpace,XR.ref);if(!p)continue;aimed=true;const m=p.transform.matrix;hit=far([m[12],m[13],m[14]],[-m[8],-m[9],-m[10]]);if(hit)break}
  if(!aimed){  /* a phone, or nothing in the hands: where the middle of the view meets the floor */
    let r=[];if(XR.hitSrc)try{r=frame.getHitTestResults(XR.hitSrc)}catch(_){}
    for(const h of r){const p=h.getPose(XR.ref);if(!p)continue;const m=p.transform.matrix,dist=Math.hypot(m[12]-hm[12],m[14]-hm[14]);if(m[5]>0.85&&m[13]<hm[13]-0.8&&dist>0.3&&dist<6){hit=[m[12],m[13],m[14]];break}}
    if(!hit&&!XR.hitSrc)hit=far([hm[12],hm[13],hm[14]],[-hm[8],-hm[9],-hm[10]])}
  if(!hit)return;
  const kp=1-Math.exp(-(XR.dt||0.014)/0.07),kr=1-Math.exp(-(XR.dt||0.014)/0.09);  /* follows as fast at 25 pictures a second as at 72 */
  if(!XR.rpos||Math.hypot(hit[0]-XR.rpos[0],hit[2]-XR.rpos[2])>2)XR.rpos=hit.slice();
  else for(let i=0;i<3;i++)XR.rpos[i]+=(hit[i]-XR.rpos[i])*kp;
  const dx=XR.rpos[0]-hm[12],dz=XR.rpos[2]-hm[14],l=Math.hypot(dx,dz)||1,yaw=Math.atan2(-dx/l,-dz/l);
  if(XR.ryaw===null)XR.ryaw=yaw;else{let d=yaw-XR.ryaw;d=Math.atan2(Math.sin(d),Math.cos(d));XR.ryaw+=d*kr}
  XR.reticle=M4.mul(M4.tr(XR.rpos[0],XR.rpos[1],XR.rpos[2]),M4.ry(XR.ryaw));
  setAnchor(XR.reticle.slice());
}
let xrLast=0;
let xrFps=0;
function xrFrame(t,frame){const s=frame.session;if(!XR.session||s!==XR.session)return;s.requestAnimationFrame(xrFrame);
  XR.inF=true;try{xrDraw(t,frame,s)}finally{XR.inF=false;if(XR.leave){XR.leave=false;xrEnd()}}}
// how smooth it was in the headset, a line for every ten seconds, for "Copy debug info"
const XLOG={l:[],n:0,t:0,w:0,k:''};
function xrLog(gap,s){const k=(XR.ar?'AR':'VR')+' '+PREF.quality+'|'+statKey();if(XLOG.k!==k||gap>1500||XR.placing||LOAD.on||G.paused){XLOG.k=k;XLOG.n=XLOG.t=XLOG.w=0;return}
  XLOG.n++;XLOG.t+=gap;XLOG.w=Math.max(XLOG.w,gap);if(XLOG.t<(XLOG.f===k?10000:3000))return;XLOG.f=k;const L=xrNow(s);
  XLOG.l.push(new Date().toTimeString().slice(0,8)+' '+TABLE.name.slice(0,24)+' · '+k.split('|')[0]+' · '+Math.round(XLOG.n*1000/XLOG.t)+(s.frameRate?' of '+Math.round(s.frameRate):'')+' fps · slowest '+Math.round(XLOG.w)+' ms · code '+(XR.cpu||0).toFixed(1)+' ms · picture '+(L?L.framebufferWidth+'x'+L.framebufferHeight:'?')+(k.includes(' auto|')?' · auto step '+(XA.k+1):''));
  if(XLOG.l.length>24)XLOG.l.shift();XLOG.n=XLOG.t=XLOG.w=0}
function xrDraw(t,frame,s){
  const pose=frame.getViewerPose(XR.ref);if(!pose){if((XR.noPose=(XR.noPose||0)+1)===90)console.log('the headset gives no head position: nothing can be drawn');return}XR.noPose=0;
  const dt=xrLast?Math.min(0.05,(t-xrLast)/1000):0.014;xrLast=t;XR.dt=dt;
  if(xrFps){fpsTick(t-xrFps,s.frameRate);xrLog(t-xrFps,s)}xrFps=t;
  XR.lastPose=pose;XR.frames++;if(XR.frames===1||XR.frames===30){console.log((XR.ar?'AR':'VR')+': picture '+XR.frames+' after '+((performance.now()-XR.t0)/1000).toFixed(1)+' s');if(XR.frames===30)xrLabel()}
  if(!XR.placed&&(!XR.ar||!XR.placing))placeInFront(pose);
  if(!XR.ar)vrCheck(t,pose,s);
  const w0=performance.now();if(XR.ar){if(XR.placing){if(!arFound(frame))arPlace(frame,pose)}else{XR.back=null;arPin(frame)}}
  const ctrls=xrInput(frame);
  step(dt);
  SND.listener(pose.transform.matrix);
  const layer=xrNow(s);gl.bindFramebuffer(gl.FRAMEBUFFER,layer.framebuffer);
  xrAuto(t,s,pose);menuPaint();SHARP.tick(frame);renderLamps();
  gl.bindFramebuffer(gl.FRAMEBUFFER,layer.framebuffer);
  const room=roomOn();if(!room)gl.clearColor(0,0,0,0);else gl.clearColor(0.03,0.035,0.09,1);  /* dark blue: outside the room it isn't plain black, which would look like a VR that doesn't work */
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  for(const v of pose.views){const vp=layer.getViewport(v);gl.viewport(vp.x,vp.y,vp.width,vp.height);renderView(v.projectionMatrix,v.transform.inverse.matrix,ctrls,XR.joints)}
  /* VR, or a room in AR: nothing of the picture may be see-through */
  if(room){gl.bindFramebuffer(gl.FRAMEBUFFER,layer.framebuffer);gl.colorMask(false,false,false,true);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);gl.colorMask(true,true,true,true)}
  if(!XR.ar)vrLook(t,pose,s,layer);
  XR.cpu=(XR.cpu||0)*0.95+(performance.now()-w0)*0.05;
}
// ---------------------------------------------------------------- the menu that floats beside the machine in VR and AR (the page's own menu can't be seen there)
// Drag its top to move it, a bottom corner to resize it. Long pages scroll with the stick, or by dragging them with the trigger or a pinch
const MENU={page:'main',cv:null,g:null,tex:null,mesh:null,tab:null,key:'',btn:[],list:null,off:0,hov:{},arm:'',armT:0,W:768,H:1000,w:0.5,h:0.651,drag:null,pt:0,show:'switches'};
const menuHid=()=>!!PREF.menuHide&&!LOAD.on,HEAD=96;
// where it is, seen from the machine: beside it at eye height, turned towards the player, or where the player put it
function menuPose(){const a=PREF.menuAt;if(a)return M4.mul(M4.tr(a.x,a.y,a.z),M4.mul(M4.ry(a.yaw),M4.mul(M4.rx(a.pitch),M4.sc(a.s))));return M4.mul(M4.tr(-0.72,1.3,-0.22),M4.mul(M4.ry(0.85),M4.rx(-0.12)))}
function menuAt(){return PREF.menuAt||(PREF.menuAt={x:-0.72,y:1.3,z:-0.22,yaw:0.85,pitch:-0.12,s:1})}
function menuGo(p){if(MENU.page==='tables')PREF.menuOff=Math.round(MENU.off);if(MENU.page==='test'&&p!=='test')closeTest();MENU.page=p;MENU.off=0;MENU.key='';
  if(p==='tables'){const i=menuTables().findIndex(t=>t.now),L=menuPage().list;MENU.off=PREF.menuOff!==undefined?PREF.menuOff:Math.max(0,i*L.rh-L.h/2)}
  if(p==='info')MENU.info=menuWrap();
  if(p==='test'){if(!TABLE.vpx){MENU.page='main';toast('Test mode is for Visual Pinball tables');return}TEST.on=true}savePref()}
const mbTxt=n=>(n/1048576).toFixed(n<1e7?1:0)+' MB';
function menuTables(){const by=MENU.tf?statByFile():{},ok=t=>MENU.tf==='fav'?FAV.has(t.n):MENU.tf==='new'?!isPlayed(by[t.n]):MENU.tf==='ok'?(by[t.n]||{}).play==='Plays':true,own=MENU.tf?[]:[{n:'JS Storm Lab',lab:1,now:!!(TABLE.gen&&TABLE.gen.lab)},{n:'New random table',rnd:1,now:!!(TABLE.gen&&!TABLE.gen.lab)}];
  return own.concat((tlAll()||[]).filter(ok).map(t=>({n:(FAV.has(t.n)?'★ ':'')+t.n.replace(/\.(zip|vp(?:[xt]|js))$/i,''),t,now:!!TABLE.ready&&!TABLE.gen&&menuFile()===t.n})))}
const menuFile=()=>{const F=TABLE.J&&TABLE.J.from;return F?F.download||F.file||'':''};
// what is known about a table in the list: its own numbers when it was opened here before, else what its file name says
function menuFacts(q){if(q.lab)return ['The built-in show table: a mad scientist\'s lab with its own rules, art and music.'];if(q.rnd)return ['Makes a new table with its own art, name and rules.'];
  const t=q.t,e=Object.values(STATS).find(x=>x&&x.file===t.n),bad=TLIST.notes[t.n],v=(e&&e.ver)||(/\((?:v|ver\.? ?)?(\d+(?:\.\w+)*)\)/i.exec(t.n)||/[ _]v?(\d+\.\d[\w.]*)/i.exec(t.n)||[])[1],vp=e&&e.vpx?Math.floor(e.vpx/100)+'.'+Math.floor(e.vpx%100/10):(/\[VP(X?)(\d\d)\]/i.exec(t.n)||[])[2],L=[];
  L.push('Status: '+(e&&e.play?e.play:bad?(/ROM/.test(bad)?'needs a machine or ROM that can\'t run here':'didn\'t open'):e?'opened before':'not opened here yet')+((t.local?t.key:srvIdx()[t.u])&&!bad?' · ready, opens fast':t.local&&!t.fh?' · needs its file':''));
  L.push([v?'Version '+v:'',e&&e.author?'by '+e.author:'',e&&e.date||''].filter(Boolean).join(' · '));
  L.push([t.size?mbTxt(t.size):'',vp?'Visual Pinball '+vp:'',t.rom?'real machine':'',b2sFor(t.n)?'backglass':''].filter(Boolean).join(' · '));
  if(e)L.push('Played '+Math.round((e.secs||0)/60)+' min, opened '+e.loads+' times'+(e.best?' · best '+Number(e.best).toLocaleString():''));
  if(e){const f=fpsLines(e);if(f.length)L.push('fps  '+f.join(' · '))}
  if((e&&e.fix)||bad)L.push((e&&e.fix)||String(bad).replace(/^Could not open [^:]*: /,''));return L.filter(Boolean)}
function menuFont(s,w){MENU.g.font=(w||'600')+' '+s+'px system-ui,Arial,sans-serif'}
function menuLines(t,w,s,wt){const g=MENU.g,out=[];menuFont(s,wt);for(const par of String(t).split('\n')){let l='';for(let q of par.split(/\s+/)){while(g.measureText(q).width>w&&q.length>8){let n=q.length-1;while(n>8&&g.measureText(q.slice(0,n)).width>w)n--;if(l){out.push(l);l=''}out.push(q.slice(0,n));q=q.slice(n)}const u=l?l+' '+q:q;if(g.measureText(u).width>w&&l){out.push(l);l=q}else l=u}out.push(l)}return out}
function menuWrap(){const L=[];for(const [k,v] of tableInfoRows()){L.push({t:k,h:1});for(const l of menuLines(v,690,28,'500'))L.push({t:l})}return L}
// test mode's things to switch: the script's switches (hit once), the lights and the flashers (script, on, off, blink)
function menuTest(){const st=q=>q.test===1?'on':q.test===0?'off':q.test===2?'blink':'script',cyc=q=>{const o=[undefined,1,0,2];q.test=o[(o.indexOf(q.test)+1)%4];if(q.test===undefined)delete q.test;q.tflash=performance.now()+1500};
  if(MENU.show==='lights')return SCR.lights.map(q=>({t:q.name,r:st(q),f:()=>cyc(q)}));if(MENU.show==='flashers')return (TABLE.flashers||[]).map(q=>({t:q.name,r:st(q),f:()=>cyc(q)}));
  if(MENU.sw&&MENU.swT===TABLE.J)return MENU.sw;MENU.swT=TABLE.J;
  return MENU.sw=bonusLevels().map(o=>({t:o.t,r:'play from there',f:()=>bonusGo(o)})).concat(((TABLE.J&&TABLE.J.objects)||[]).filter(o=>o.name&&(/^(Trigger|HitTarget|Kicker|Bumper|Spinner|Gate)$/.test(o.type)||(/^(Wall|Rubber|Primitive)$/.test(o.type)&&SCR.P&&(SCR.P[o.name.toLowerCase()+'_hit']||SCR.P[o.name.toLowerCase()+'_slingshot']))))
    .map(o=>({t:o.name,r:o.type,f:()=>{const b=balls.find(q=>q.live)||ball;scriptFire(o.name,o.type==='Spinner'?'spin':'hit',[],b);if(o.type==='Trigger')setTimeout(()=>scriptFire(o.name,'unhit',[],b),150);toast(o.name+' hit')}})))}
// the buttons and the scrolling part of the page that is open
function menuPage(){const B=[],row=(y,h,...q)=>q.forEach((b,i)=>b&&B.push({x:24+i*(720/q.length),y,w:720/q.length-(i<q.length-1?12:0),h,...b})),dom=id=>({t:$(id).textContent,f:()=>$(id).click()}),back={t:'Back',f:()=>menuGo('main')};
  const sure=(id,t,f)=>MENU.arm===id&&performance.now()-MENU.armT<4000?{t:'Press again',red:1,f:()=>{MENU.arm='';f()}}:{t,f:()=>{MENU.arm=id;MENU.armT=performance.now()}};
  if(LOAD.on){row(790,84,LOAD.stop?{t:'Canceling …',off:true}:sure('stop','Cancel loading',()=>loadStop('the headset\'s menu')));return {B,list:null}}  /* low on the panel and pressed twice: the first opening of a big table takes minutes, and a stray pull of the trigger ended it (Dark Chaos) */
  if(MENU.page==='tables'){const cur=TABLE.ready&&!TABLE.gen&&!TABLE.comet?menuFile():'',M=[['','All tables'],['fav','★ Favorites'],['new','Never played'],['ok','Plays']],i=Math.max(0,M.findIndex(q=>q[0]===(MENU.tf||'')));row(826,74,back,{t:'Show: '+M[i][1],on:i>0,f:()=>{MENU.tf=M[(i+1)%M.length][0];MENU.off=0}},{t:FAV.has(cur)?'★ Favorite':'☆ Add this one',off:!cur,f:()=>favSet(cur,!FAV.has(cur))});return {B,list:{y:HEAD+6,h:496,rh:62,rows:menuTables().map(q=>({t:q.n,r:q.now?'now':'',q,f:()=>{menuGo('main');if(q.lab)openLab();else if(q.rnd)makeTable();else openListed(q.t)}}))}}}
  if(MENU.page==='info'){row(826,74,back);return {B,list:{y:HEAD+6,h:708,rh:36,text:1,rows:MENU.info||[]}}}
  if(MENU.page==='test'){const all=(t,v)=>({t,on:TEST.all===v,f:()=>{TEST.all=v;for(const q of SCR.lights)delete q.test;for(const q of (TABLE.flashers||[]))delete q.test}}),sp=(t,v)=>({t,on:TEST.speed===v,f:()=>{TEST.speed=v}}),sh=(t,v)=>({t,on:MENU.show===v,f:()=>{MENU.show=v;MENU.off=0}});
    row(HEAD+6,62,all('Script',null),all('All on',1),all('All off',0),all('Blink',2));row(HEAD+76,62,sp('Normal',1),sp('Half',0.5),sp('1/5',0.2),sp('Pause',0));row(HEAD+146,62,sh('Switches','switches'),sh('Lights','lights'),sh('Flashers','flashers'));
    row(826,74,back,{t:'One step',off:TEST.speed!==0,f:()=>{for(let i=0;i<16;i++)physStep(1/1000);scriptTick(1/60)}},{t:'Rescue ball',f:()=>rescueBall()});return {B,list:{y:HEAD+218,h:496,rh:62,rows:menuTest()}}}
  /* the last lines of the panel are for messages, such as how far a table has loaded: no button goes below 912 */
  const fill=R=>{R=R.filter(Boolean);const p=Math.min(104,(912-HEAD-6)/R.length);R.forEach((q,i)=>row(HEAD+6+i*p,p-10,...q))};
  if(MENU.page==='settings'){fill([[dom('bQ'),dom('bFps')],[{t:'Movies: '+(pupOpt()==='off'?'off':'on'),f:()=>pupSet(pupOpt()==='off'?'on':'off')},dom('bHol')],[dom('bClear'),dom('bXray')],
    XR.ar?[{t:'Place on the floor',f:()=>arAgain()},{t:PREF.arRoom?'Room: dark VR room':'Room: your own room',f:()=>{PREF.arRoom=!PREF.arRoom;savePref()}}]:[dom('bSeat')],[{t:'Table higher',f:()=>menuLift(0.03)},{t:'Table lower',f:()=>menuLift(-0.03)}],[{t:'Menu back in place',off:!PREF.menuAt,f:()=>{delete PREF.menuAt;savePref()}},XR.ar?{t:$('bSharp').textContent.replace('Headset menu','Menu'),f:()=>$('bSharp').click()}:null],[back]]);return {B,list:null}}
  fill([[{t:'Coin + Start',hi:1,on:OVER.blink(),f:()=>coinStart()},{t:'Rescue ball',f:()=>rescueBall()}],[{t:'Change table',f:()=>menuGo('tables')},sure('reset','Reset table',()=>resetTable())],[{t:'Table info',f:()=>menuGo('info')},{t:'Test',f:()=>menuGo('test')},{t:CEN.on?'Send debug':'Copy debug',f:()=>xrDebug()}],
   VOLS.map(([k,t])=>({t,vol:k,v:volOf(k)})),[dom('bSnd'),{t:'Settings',f:()=>menuGo('settings')}],[{t:'Bring it to me',f:()=>{if(XR.lastPose)placeInFront(XR.lastPose)}},{t:'Hide menu',f:()=>{PREF.menuHide=true;savePref()}}],[sure('exit',XR.ar?'Exit AR':'Exit VR',xrEnd)]]);
  return {B,list:null}}
// the debug report from inside the headset: into the saves folder when our own server is there, else copied
function xrDebug(){if(!CEN.on){copyText(debugInfo());return}toast('Sending the debug report ...',2000);cenPost('/api/debug',{text:debugInfo()}).then(()=>toast('Debug report saved in the saves folder',4000),()=>toast('The debug report could not be sent',4000))}
function menuLift(d){if(!XR.ar){const h=PREF.height;PREF.height=clamp(h+d,-0.3,0.3);d=PREF.height-h;savePref()}setAnchor(M4.mul(M4.tr(0,d,0),ANCHOR))}
const menuPx=(x,y)=>[(x/MENU.w+0.5)*MENU.W,(0.5-y/MENU.h)*MENU.H],menuMax=()=>MENU.list?Math.max(0,MENU.list.rows.length*MENU.list.rh-MENU.list.h):0;
function menuScroll(px){const o=MENU.off;MENU.off=clamp(o+px,0,menuMax());return MENU.off!==o}
// what is at a place of the panel
function menuHit(px,py){if(menuHid())return {tab:1,f:()=>{PREF.menuHide=false;savePref()}};const L=MENU.list;
  const b=MENU.btn.find(b=>!b.off&&px>=b.x&&px<=b.x+b.w&&py>=b.y&&py<=b.y+b.h);if(b)return b;
  if(L&&py>=L.y&&py<L.y+L.h){const i=Math.floor((py-L.y+MENU.off)/L.rh),r=L.rows[i];return {list:1,i,row:L.text?null:r,f:r&&r.f}}
  if(py<HEAD)return {move:1};if(py>934&&(px<110||px>MENU.W-110))return {size:1};return null}
// the stick, while a hand points at a page that scrolls or drags the menu
function menuStick(side,y){const d=XR.dt||0.014,D=MENU.drag;if(D&&D.kind==='move'){if(D.side===side&&y)D.t=clamp(D.t*Math.exp(-y*1.3*d),0.25,3.5);return D.side===side}
  if(!MENU.list||!Object.values(MENU.hov).some(Boolean))return false;if(y)menuScroll(Math.sign(y)*y*y*1500*d);return true}
// a controller's or hand's ray, or a fingertip, on the menu: true while it is used for the menu, so the trigger doesn't flip too
function menuPoint(src,frame,side,press,grip,h,tip){const was=h.mPress,wasG=h.mGrip;h.mPress=press;h.mGrip=grip;MENU.hov[side]=null;let D=MENU.drag;if(XR.placing){if(D)MENU.drag=null;return false}
  const P=M4.mul(ANCHOR,menuPose()),Pi=M4.inv(P),hid=menuHid(),inside=(x,y)=>hid?Math.abs(x)<0.1&&Math.abs(y)<0.045:Math.abs(x)<MENU.w/2&&Math.abs(y)<MENU.h/2;
  const slide=(b,x)=>volSet(b.vol,(menuPx(x,0)[0]-b.x-22)/(b.w-44)*1.5);  /* a volume slider follows the hand */
  const go=b=>{if(!b||!b.f)return;haptic(side,0.6,40);b.f();MENU.key=''};
  if(tip&&!press&&!(D&&D.side===side)){const q=M4.pt(Pi,tip),z0=h.mZ===undefined?1:h.mZ;h.mZ=q[2];if(inside(q[0],q[1])&&q[2]<0.08&&q[2]>-0.06){const b=menuHit(...menuPx(q[0],q[1]));MENU.hov[side]={b,p:tip};h.mT=1;h.mLate=false;if(b&&b.vol&&q[2]<0.004){slide(b,q[0]);h.mVol=1}else if(h.mVol){h.mVol=0;savePref()}if(q[2]<0.004&&z0>=0.004)go(b);return true}}
  const p=src.targetRaySpace&&frame.getPose(src.targetRaySpace,XR.ref);if(!p){h.mT=0;if(D&&D.side===side)MENU.drag=null;return false}
  const m=p.transform.matrix,o=[m[12],m[13],m[14]],dw=[-m[8],-m[9],-m[10]],ol=M4.pt(Pi,o),d=M4.dir(Pi,dw),t=d[2]<-0.02&&ol[2]>0?-ol[2]/d[2]:0,x=ol[0]+d[0]*t,y=ol[1]+d[1]*t;
  if(D&&D.side===side){  /* a drag goes on until the hand lets go */
    if(!(D.grip?grip:press)){MENU.drag=null;MENU.key='';if(D.kind==='scroll'){if(!D.moved)go(D.b)}else{savePref();if(D.b&&D.b.vol==='volS')SND.play('bumper',[W/2,L/2,0],0.8)}return true}
    const a=D.kind==='scroll'||D.kind==='slide'?null:menuAt();if(D.kind==='slide'&&t)slide(D.b,x);
    if(D.kind==='move'){const q=o.map((v,i)=>v+dw[i]*D.t),H=XR.lastPose.transform.matrix,n=V3.norm(V3.sub([H[12],H[13],H[14]],q)),yaw=Math.atan2(n[0],n[2]),pitch=clamp(-Math.asin(clamp(n[1],-1,1)),-0.9,0.9),c=V3.sub(q,M4.dir(M4.mul(M4.ry(yaw),M4.rx(pitch)),[D.x*a.s,D.y*a.s,0])),l=M4.pt(M4.inv(ANCHOR),c);
      a.x=l[0];a.y=l[1];a.z=l[2];a.yaw=yaw-Math.atan2(ANCHOR[8],ANCHOR[10]);a.pitch=pitch}
    else if(t&&D.kind==='size')a.s=clamp(D.s*Math.hypot(x*a.s,y*a.s)/D.l,0.45,2.6);
    else if(t&&D.kind==='scroll'){const [,py]=menuPx(x,y);if(Math.abs(py-D.py)>16)D.moved=true;if(D.moved)MENU.off=clamp(D.off+D.py-py,0,menuMax())}
    MENU.hov[side]={b:D.b,o,p:D.kind==='move'?o.map((v,i)=>v+dw[i]*D.t):t?M4.pt(P,[x,y,0]):o};return true}
  if(!t||t>4||!inside(x,y)){h.mT=0;return false}
  h.mT=(h.mT||0)+(XR.dt||0.014);if(h.mT<(LOAD.on||tableIdle()||G.paused?0.04:0.2)){if(press||grip)h.mLate=true;return false}  /* a hand that only sweeps past keeps its flipper */
  if(!press&&!grip)h.mLate=false;if(h.mLate)return false;
  const [px,py]=menuPx(x,y),b=menuHit(px,py),dist=t;MENU.hov[side]={b,o,p:M4.pt(P,[x,y,0])};
  if(!D){if(grip&&!wasG&&!hid)MENU.drag={side,kind:'move',grip:1,t:dist,x,y,b:{move:1}};
    else if(press&&!was){if(!b);else if(b.move)MENU.drag={side,kind:'move',t:dist,x,y,b};else if(b.size)MENU.drag={side,kind:'size',s:menuAt().s,l:Math.hypot(x,y)*menuAt().s,b};else if(b.vol){MENU.drag={side,kind:'slide',b};slide(b,x)}else if(b.list)MENU.drag={side,kind:'scroll',py,off:MENU.off,b};else go(b)}
    if(MENU.drag)haptic(side,0.4,25)}
  return true}
function menuPaint(){const now=performance.now();if(!MENU.cv){[MENU.cv,MENU.g]=mk(MENU.W,MENU.H);MENU.tex=tex(MENU.cv);
    const quad=(w,h,u,v)=>{const g=new Geo();g.quad([-w/2,-h/2,0],[w/2,-h/2,0],[w/2,h/2,0],[-w/2,h/2,0],[1,1,1],MAT.plastic,[[u[0],v[0]],[u[1],v[0]],[u[1],v[1]],[u[0],v[1]]]);return g.upload()};
    MENU.mesh=quad(MENU.w,MENU.h,[0,1],[0,1]);MENU.tab=quad(0.2,0.09,[0,300/MENU.W],[1-135/MENU.H,1])}
  if(MENU.key&&now-MENU.pt<33)return;MENU.pt=now;  /* at most 30 times a second */
  const pg=menuPage(),B=MENU.btn=pg.B,L=MENU.list=pg.list,hid=menuHid();if(L)MENU.off=clamp(MENU.off,0,menuMax());
  const hs=Object.values(MENU.hov).filter(q=>q&&q.b).map(q=>q.b),hB=b=>hs.some(q=>q.x===b.x&&q.y===b.y&&q.w===b.w&&q.t!==undefined),hR=i=>hs.some(q=>q.list&&q.i===i),hv=hs.find(q=>q.list&&q.row&&q.row.q);
  if(MENU.page==='tables'){const q=hv?hv.row.q:MENU.sel||null;if(q&&(!MENU.sel||MENU.sel.n!==q.n||!MENU.facts))MENU.facts=menuFacts(q);MENU.sel=q}else MENU.sel=MENU.facts=null;
  const tip=$('tip'),st=LOAD.on?(LOAD.text||'Opening ...')+(LOAD.pct>=0?' '+LOAD.pct+'%':''):tip.style.opacity!=='0'&&tip.textContent?tip.textContent:lastErr?'Problem: '+lastErr:'';
  const i0=L?Math.floor(MENU.off/L.rh):0,i1=L?Math.min(L.rows.length,Math.ceil((MENU.off+L.h)/L.rh)):0;
  const key=[hid,MENU.page,B.map(b=>b.t+(b.red?1:0)+(b.on?2:0)+(b.off?3:0)+(b.vol?b.v:'')).join('|'),hs.map(q=>q.tab?'t':q.move?'m':q.size?'s':q.list?'l'+q.i:q.x+','+q.y).join(),Math.round(MENU.off),L?L.rows.slice(i0,i1).map(r=>r.t+(r.r||'')).join('|'):'',MENU.sel&&MENU.sel.n,st,TABLE.name,OPT.fps?FPS.a+FPS.b:'',MENU.drag&&MENU.drag.kind].join('#');if(key===MENU.key)return;MENU.key=key;MENU.ver=(MENU.ver||0)+1;
  const g=MENU.g,fit=(t,w,s,wt)=>{menuFont(s,wt);while(s>22&&g.measureText(t).width>w){s--;menuFont(s,wt)}while(t.length>4&&g.measureText(t).width>w)t=t.slice(0,-2).trimEnd()+'\u2026';return t},box=(x,y,w,h,r)=>{g.beginPath();g.roundRect?g.roundRect(x,y,w,h,r):g.rect(x,y,w,h)};
  g.fillStyle='#0e0a1e';g.fillRect(0,0,MENU.W,MENU.H);g.textBaseline='middle';
  if(hid){g.fillStyle=hs.some(q=>q.tab)?'#6a56c4':'#46388a';box(6,6,288,123,18);g.fill();g.fillStyle='#fff';g.textAlign='center';g.fillText(fit('Menu',260,52,'700'),150,70)}
  else{const dk=MENU.drag&&MENU.drag.kind,mv=dk==='move'||hs.some(q=>q.move),sz=dk==='size'||hs.some(q=>q.size);
    g.fillStyle=mv?'#46388a':'#1b1436';g.fillRect(0,0,MENU.W,HEAD-8);g.fillStyle=mv?'#fff':'#8a7ac0';box(MENU.W/2-60,8,120,7,3);g.fill();  /* the grip bar */
    g.textAlign='left';g.fillStyle='#b9a8f0';menuFont(22,'600');g.fillText('v'+VERSION,28,20);
    g.textAlign='left';g.fillStyle='#ffcf8a';g.fillText(fit(MENU.page==='tables'?'Change table':MENU.page==='info'?'Table info':MENU.page==='test'?'Test':MENU.page==='settings'?'Settings':TABLE.name||'JS Comet',OPT.fps?390:710,38,'700'),28,54);
    if(OPT.fps){g.textAlign='right';g.fillStyle='#8dffb0';g.fillText(fit(FPS.a,310,29),744,38);g.fillStyle='#d8d2f0';g.fillText(fit(FPS.b,310,24),744,70)}
    if(L){g.save();g.beginPath();g.rect(0,L.y,MENU.W,L.h);g.clip();
      for(let i=i0;i<i1;i++){const r=L.rows[i],y=L.y+i*L.rh-MENU.off,m=y+L.rh/2+1;if(L.text){g.textAlign='left';g.fillStyle=r.h?'#ffcf8a':'#fff';menuFont(28,r.h?'700':'500');g.fillText(r.t,30,m);continue}
        const h=hR(i);g.fillStyle=h?'#6a56c4':i%2?'#1a1430':'#231b42';box(24,y+2,696,L.rh-4,10);g.fill();if(h){g.strokeStyle='#fff';g.lineWidth=3;g.stroke()}
        let w=0;if(r.r){g.textAlign='right';g.fillStyle='#8dffb0';const t=fit(r.r,220,25);w=g.measureText(t).width+20;g.fillText(t,706,m)}g.textAlign='left';g.fillStyle='#fff';g.fillText(fit(r.t,666-w,29),40,m)}
      g.restore();const mx=menuMax();if(mx){const th=Math.max(50,L.h*L.h/(L.h+mx));g.fillStyle='#2a2350';box(732,L.y,14,L.h,7);g.fill();g.fillStyle='#9a86e0';box(732,L.y+(L.h-th)*MENU.off/mx,14,th,7);g.fill()}}
    if(MENU.page==='tables'){g.textAlign='left';let y=632;if(MENU.sel){g.fillStyle='#ffcf8a';g.fillText(fit(MENU.sel.n,716,28,'700'),28,y);y+=36;g.fillStyle='#fff';for(const f of MENU.facts||[])for(const l of menuLines(f,716,25,'500')){if(y>810)break;g.fillText(l,28,y);y+=31}}else{g.fillStyle='#d8d2f0';menuFont(27,'500');g.fillText('Point at a table to see its details. Scroll with the stick,',28,y+10);g.fillText('or hold the trigger (or pinch) and drag.',28,y+46)}}
    for(const b of B){const h=hB(b);g.globalAlpha=b.off?0.4:1;g.fillStyle=b.red?'#a32634':h&&!b.off?'#6a56c4':b.on?'#2f7a4a':b.hi?'#46388a':'#2a2350';box(b.x,b.y,b.w,b.h,14);g.fill();g.strokeStyle=h&&!b.off?'#fff':'#6a5a9a';g.lineWidth=h&&!b.off?4:2;g.stroke();if(b.vol){g.fillStyle='#fff';g.textAlign='left';menuFont(26);g.fillText(b.t,b.x+22,b.y+24);g.textAlign='right';g.fillText(Math.round(b.v*100)+'%',b.x+b.w-22,b.y+24);const X=b.x+22,W2=b.w-44,k=b.v/1.5;g.fillStyle='#0e0a1e';box(X,b.y+46,W2,12,6);g.fill();g.fillStyle='#b9a6ff';box(X,b.y+46,Math.max(12,W2*k),12,6);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(X+W2*k,b.y+52,13,0,7);g.fill();g.globalAlpha=1;continue}
      g.fillStyle='#fff';g.textAlign='center';g.fillText(fit(b.t,b.w-24,32),b.x+b.w/2,b.y+b.h/2+2);g.globalAlpha=1}
    g.textAlign='center';g.fillStyle='#d8d2f0';menuLines(st.replace(/\s+/g,' '),520,25,'500').slice(0,2).forEach((l,i,a)=>g.fillText(l,384,952+(i-(a.length-1)/2)*30));
    g.strokeStyle='#6a5a9a';g.lineWidth=6;g.strokeRect(3,3,MENU.W-6,MENU.H-6);g.strokeStyle=sz?'#fff':'#9a86e0';g.lineWidth=10;g.lineCap='round';for(const k of [0,1]){const X=k?MENU.W-16:16,e=k?-1:1;g.beginPath();g.moveTo(X,930);g.lineTo(X,MENU.H-16);g.lineTo(X+e*66,MENU.H-16);g.stroke()}}
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,MENU.tex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,MENU.cv);gl.generateMipmap(gl.TEXTURE_2D);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false)}
function menuDraw(W2T){if(!MENU.tex||XR.placing)return;gl.uniform1f(U.uAlpha,1);if(SHARP.use){gl.enable(gl.BLEND);gl.blendFunc(gl.ZERO,gl.ZERO)}  /* the hole its sharp copy shows through */draw(menuHid()?MENU.tab:MENU.mesh,8,M4.mul(W2T,M4.mul(ANCHOR,menuPose())),{tex:MENU.tex,tint:[1,1,1]});if(SHARP.use)gl.disable(gl.BLEND);gl.uniform1f(U.uAlpha,0.85);
  for(const k in MENU.hov){const q=MENU.hov[k];if(!q)continue;draw(MESH.jointHold,0,M4.mul(W2T,M4.mul(M4.tr(...q.p),M4.sc(0.006))));
    if(q.o){const v=V3.sub(q.p,q.o),l=Math.hypot(...v)||1,z=v.map(a=>a/l),x=V3.norm(V3.cross([0,1,0.01],z)),y=V3.cross(z,x),c=q.o.map((a,i)=>a+v[i]/2),r=0.0015;draw(MESH.joint,0,M4.mul(W2T,new Float32Array([x[0]*r,x[1]*r,x[2]*r,0,y[0]*r,y[1]*r,y[2]*r,0,z[0]*l/2,z[1]*l/2,z[2]*l/2,0,...c,1])))}}
  gl.uniform3f(U.uTint,1,1,1)}
