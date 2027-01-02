// ---------------------------------------------------------------- input
const IN={keys:{},touch:{l:new Set(),r:new Set()},pad:{l:false,r:false,pl:false},xr:{l:false,r:false,pl:false}};
function flipState(){
  if(SCR.on){scriptKeys();return}
  const k=IN.keys,l=k.ShiftLeft||k.KeyZ||k.ArrowLeft||IN.touch.l.size>0||IN.pad.l||IN.xr.l,r=k.ShiftRight||k.Slash||k.ArrowRight||IN.touch.r.size>0||IN.pad.r||IN.xr.r;
  [l,r].forEach((on,i)=>{const fs=flips.filter(f=>f.i===i);if(!fs.length)return;const f=fs[0];if(on&&!f.on){fs.forEach(q=>q.on=true);if(!G.tilted){SND.play('flip',[f.px,f.py,0],1);haptic(i?'right':'left',0.35,18)}game.flipPress(i)}
    else if(!on&&f.on){fs.forEach(q=>q.on=false);if(!G.tilted)SND.play('flipdown',[f.px,f.py,0],1)}});
  const pl=k.Enter||k.ArrowDown||k.NumpadEnter||IN.touchPl||IN.pad.pl||IN.xr.pl;
  if(pl&&!PL.held&&!PL.grab&&PL.fireT<=0){if(G.mode==='attract'){game.start();IN.plBlock=true}else if(!IN.plBlock){PL.held=true;SND.play('pull',[PL.x,0,0],0.6)}}
  if(!pl){IN.plBlock=false;if(PL.held){if(PL.btn&&!SCR.on)PL.pull=Math.max(PL.pull,0.9+Math.random()*0.1);release()}}
}
const START_KEYS=new Set(['Digit1','KeyS']);
// in a scripted table the buttons become Visual Pinball key codes and the table's script decides what they do
const VPKEYS={l:42,r:54,pl:28,start:2,coin:6,nl:44,nr:53,nc:57,ml:29,mr:157};
// every other key goes to the table's script too, with the key number Visual Pinball gives it (DirectInput scan codes):
// tables use their own keys (Young Frankenstein: S releases the ball, K, G, H, J)
const DIK=(()=>{const m={};'1234567890'.split('').forEach((c,i)=>m['Digit'+c]=2+i);
  [['QWERTYUIOP',16],['ASDFGHJKL',30],['ZXCVBNM',44]].forEach(([r,b])=>r.split('').forEach((c,i)=>m['Key'+c]=b+i));
  Object.assign(m,{Minus:12,Equal:13,Backspace:14,Tab:15,BracketLeft:26,BracketRight:27,Semicolon:39,Quote:40,Backquote:41,Backslash:43,Comma:51,Period:52,
    F1:59,F2:60,F3:61,F4:62,F5:63,F6:64,F7:65,F10:68,F11:87,F12:88,ArrowUp:200,PageUp:201,PageDown:209,Home:199,End:207,Insert:210,Delete:211,AltLeft:56,AltRight:184,
    Numpad0:82,Numpad1:79,Numpad2:80,Numpad3:81,Numpad4:75,Numpad5:76,Numpad6:77,Numpad7:71,Numpad8:72,Numpad9:73,NumpadAdd:78,NumpadSubtract:74,NumpadMultiply:55,NumpadDivide:181});
  // already sent through the flipper/plunger/start/coin/magna-save keys above, or the game's own
  for(const c of ['ShiftLeft','ShiftRight','KeyZ','Slash','ArrowLeft','ArrowRight','ArrowDown','Enter','NumpadEnter','Digit1','Digit5','ControlLeft','ControlRight','Space',
    'KeyC','KeyB','KeyP'])delete m[c];  /* view, rescue ball and pause are the game's own: many tables carry their author's "ball control" test on C (with B), which leaves the ball hanging in the lane (Pink Floyd) */
  return m})();
const toTable=c=>DIK[c];
const tableHasKeys=()=>SCR.on&&SCR.P&&!!SCR.P[SCR.tname+'_keydown'];
function scriptKeys(){
  const k=IN.keys,st={l:!!(k.ShiftLeft||k.KeyZ||k.ArrowLeft||IN.touch.l.size>0||IN.pad.l||IN.xr.l),r:!!(k.ShiftRight||k.Slash||k.ArrowRight||IN.touch.r.size>0||IN.pad.r||IN.xr.r),
    pl:!!(k.Enter||k.ArrowDown||k.NumpadEnter||IN.touchPl||IN.pad.pl||IN.xr.pl),start:!!(k.Digit1||IN.startBtn),coin:!!(k.Digit5||IN.coinBtn),ml:!!k.ControlLeft,mr:!!k.ControlRight};
  const prev=SCR.keys||(SCR.keys={});
  for(const n in st)if(st[n]!==!!prev[n]){prev[n]=st[n];if(n==='start'&&!st[n])SCR.started=true;if(n==='pl'&&st[n]&&tableIdle()){coinStart();toast('No ball in play: coin in, Start')}if(!scriptKey(st[n],VPKEYS[n])){ // no key handler: work the table directly
      if(n==='l'||n==='r'){flips.filter(f=>f.i===(n==='l'?0:1)).forEach(f=>f.on=st[n])}else if(n==='pl'){if(st[n])PL.held=true;else release()}}
    if((n==='l'||n==='r')&&st[n])haptic(n==='l'?'left':'right',0.35,18)}
}
// some tables want a key of their own pressed for every ball (Young Frankenstein: S): the game presses it when a game is on and no ball is out, as nobody would guess it, and a phone or gamepad has no such key
const SERVE={k:null,n:0,t:0,tries:0,told:null};
function serveKey(){if(SERVE.k===SCR.P)return SERVE.n;Object.assign(SERVE,{k:SCR.P,n:0,t:PT,tries:0});const f=String(SCR.P&&SCR.P[SCR.tname+'_keydown']||''),R=/keycode_,(?:\$b\.(\w+)|(\d+))\)/g,M=[...f.matchAll(R)];
  M.forEach((m,i)=>{if(!SERVE.n&&m[2]&&!Object.values(VPKEYS).includes(+m[2])&&f.slice(m.index,(M[i+1]||{}).index).includes('"createball"'))SERVE.n=+m[2]});if(M.some((m,i)=>/^(startgamekey|plungerkey)$/.test(m[1]||'')&&f.slice(m.index,(M[i+1]||{}).index).includes('"createball"')))SERVE.n=0;return SERVE.n}
setInterval(()=>{if(!SCR.on||!SCR.started||!SCR.P||G.paused||LOAD.on||SCR.vpm||!serveKey())return;if(balls.some(b=>b.live&&!b.aux)){SERVE.t=PT;SERVE.tries=0;return}
  if(PT-SERVE.t<1.5||SERVE.tries>=4)return;SERVE.t=PT;SERVE.tries++;const n=SERVE.n;scriptKey(true,n);setTimeout(()=>{if(SCR.P===SERVE.k)scriptKey(false,n)},150)},300);
// typing in a text box (Table info notes) doesn't play the table
for(const t of ['keydown','keyup'])addEventListener(t,e=>{if(/^(TEXTAREA|SELECT|INPUT)$/.test(e.target&&e.target.tagName||''))e.stopImmediatePropagation()},true);
addEventListener('keydown',e=>{const own=KEYM.own(e.code);  /* a key of the player's own (keys.js) */
  if(!/^Shift/.test(e.code))shiftFix(e);
  if(e.repeat){if(own||['Space','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();return}
  SND.init();
  if(e.code==='Escape'&&!$('help').hidden){$('help').hidden=true;return}
  if(mouseKey(e,true)){e.preventDefault();return}
  if(own)e.preventDefault();else if(e.code==='Space')e.preventDefault();
  KEYM.down.set(e.code,own||e.code);keyDown(own||e.code,own?{}:e)});
// what a key does; e: the event, for the keys it is pressed together with
function keyDown(c,e){
  IN.keys[c]=true;
  if(START_KEYS.has(c)&&!SCR.on)game.start();
  if(c==='Space'){if(!scriptKey(true,57))game.nudge(0,1)}
  if(c==='KeyA')nudgeSide('l');
  if(c==='KeyD')nudgeSide('r');
  if(c==='KeyC'&&!e.ctrlKey&&!e.metaKey){if(e.altKey){e.preventDefault();padHome()}else stepView(e.shiftKey?-1:1)}
  if(c==='Escape')hideErr();
  if(c==='F8'){e.preventDefault();SHOT.want=true}
  if(c==='F9'){e.preventDefault();copyText(debugInfo());cenDebug()}
  if(c==='KeyB')rescueBall();
  if(c==='KeyP'){G.paused=!G.paused;PAUSED.p=G.paused;quietTick();toast(G.paused?'Paused':'')}
  if(e.key==='?'||(c==='KeyH'&&!tableHasKeys())){$('help').hidden=!$('help').hidden}
  if(toTable(c)&&tableHasKeys())scriptKey(true,DIK[c]);
  if(e.preventDefault&&['ArrowDown','ArrowLeft','ArrowRight','Slash'].includes(c))e.preventDefault();
  flipState();
}
// let go: unless another key with the same job is still down
function keyLift(id){const c=KEYM.down.get(id);if(c===undefined)return;KEYM.down.delete(id);for(const v of KEYM.down.values())if(v===c)return;IN.keys[c]=false;flipState();if(DIK[c]&&tableHasKeys())scriptKey(false,DIK[c])}
function keysUp(){KEYM.down.clear();IN.keys={};flipState()}
addEventListener('keyup',e=>{if(mouseKey(e,false))return;keyLift(e.code);shiftFix(e)});
// Windows sends no key-up for one Shift key while the other is still held, so letting go of both flippers could leave one up:
// whenever a key event says Shift is no longer down, both Shift flippers are let go
function shiftFix(e){if(e.getModifierState&&!e.getModifierState('Shift'))for(const c of ['ShiftLeft','ShiftRight'])if(c!==e.code)keyLift(c)}
addEventListener('blur',()=>{const held=Object.keys(IN.keys).some(k=>IN.keys[k]);keysUp();PERF.blurs=(PERF.blurs||0)+1;
  // something took the keyboard during play (Windows' Sticky Keys prompt after Shift was pressed 5 times, another window): say so
  if(!S2.on&&(held||document.body.classList.contains('playing')))PERF.blurNote=true});
addEventListener('focus',()=>{if(PERF.blurNote){PERF.blurNote=false;toast('The game lost the keyboard for a moment (another window, or Windows\' Sticky Keys prompt) – see ? for turning that prompt off',6000)}});
function toast(t,ms){if(LOAD.on){if(t)loadText(t);return}const e=$('tip');e.textContent=t;e.style.opacity=t?1:0;clearTimeout(toast.h);if(t)toast.h=setTimeout(()=>e.style.opacity=0,ms||1800)}
// touch
const isTouch=('ontouchstart' in window)||navigator.maxTouchPoints>0;
// the on-screen touch controls show only once the screen is really touched (many PCs report touch support but are played
// with a mouse and keyboard; the controls would cover the table and take the mouse's drags); the mouse or a key hides them again
function showTouch(on){document.body.classList.toggle('bytouch',on);$('touch').style.display=on?'block':'none';if(on){$('tip').textContent='Flippers: touch low on the left / right · Nudge the table: tap higher up on that side · hold Launch to plunge · three-finger tap: next view';document.body.classList.add('nzhint');clearTimeout(showTouch.h);showTouch.h=setTimeout(()=>document.body.classList.remove('nzhint'),9000)}}
if(isTouch&&!matchMedia('(pointer:fine)').matches)showTouch(true);
// a phone or tablet: the first touch goes full screen, and in portrait the overhead view fits the whole table
let touchSet=false;
addEventListener('touchstart',()=>{if($('touch').style.display!=='block'||!touchSet)showTouch(true);
  if(!touchSet){touchSet=true;if(!/OculusBrowser|Quest|Pico/i.test(navigator.userAgent)&&(!matchMedia('(pointer:fine)').matches||performance.now()-GYRO.live<3000)&&!PREF.ph3&&PREF.view===0){if(innerHeight>innerWidth)PREF.view=1;PREF.ph3=1;try{savePref()}catch(_){}}}},{passive:true,capture:true});
// full screen: the first tap on the table turns it on (browsers allow it at the end of a touch, not at its start); the Full screen button turns it off and on, and the game remembers "off"
const FULLS={el:()=>document.fullscreenElement||document.webkitFullscreenElement,auto:false,
  on(){const d=document.documentElement,f=d.requestFullscreen||d.webkitRequestFullscreen;if(!f)return false;try{const r=f.call(d,{navigationUI:'hide'});if(r&&r.catch)r.catch(()=>{})}catch(_){}return true},
  off(){const f=document.exitFullscreen||document.webkitExitFullscreen;try{const r=f&&f.call(document);if(r&&r.catch)r.catch(()=>{})}catch(_){}},
  label(){$('bFull').textContent=FULLS.el()?'Exit full screen':'Full screen'}};
$('bFull').onclick=()=>{if(FULLS.el()){PREF.full=false;FULLS.off()}else{PREF.full=true;if(!FULLS.on())toast(navigator.standalone?'Already full screen':'This browser has no full screen. On an iPhone: Share, then Add to Home Screen, and open the game from there',7000)}savePref()};
for(const n of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(n,FULLS.label);
addEventListener('touchend',e=>{if(FULLS.auto||PREF.full===false||XR.session||!$('touch').contains(e.target))return;FULLS.auto=true;if(!FULLS.el())FULLS.on()},{passive:true,capture:true});
addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&$('touch').style.display==='block')showTouch(false)});
addEventListener('keydown',()=>{if($('touch').style.display==='block'&&matchMedia('(pointer:fine)').matches)showTouch(false)});
// the next view by touch: the View button under the menu, or a quick tap with three fingers. The mouse-only views are left out
const TVIEWS=[1,0,8,2,3,4,5,7];
function touchView(){const v=PREF.view%VIEWS.length;PREF.view=TVIEWS[(TVIEWS.indexOf(v)+1)%TVIEWS.length];PREF.ph3=1;savePref();toast(VIEWS[PREF.view]+' view');gyroAsk()}
const TRI={t0:0,on:false,p:null};
addEventListener('touchstart',e=>{const n=e.touches.length,now=performance.now();if(n===1){TRI.t0=now;TRI.on=false}
  if(n===3&&now-TRI.t0<350&&!LK.mode){TRI.on=true;TRI.p=[...e.touches].map(t=>[t.identifier,t.clientX,t.clientY]);e.stopPropagation();if(e.cancelable)e.preventDefault();IN.touch.l.clear();IN.touch.r.clear();IN.touchPl=false;clearTimeout(TRI.nudge);flipState()}
  else if(n>3)TRI.on=false},{passive:false,capture:true});
addEventListener('touchmove',e=>{if(TRI.on)for(const t of e.touches){const q=TRI.p.find(a=>a[0]===t.identifier);if(q&&Math.hypot(t.clientX-q[1],t.clientY-q[2])>30)TRI.on=false}},{passive:true,capture:true});  // a three-finger swipe is the phone's own (screenshots)
addEventListener('touchcancel',()=>{TRI.on=false},{passive:true,capture:true});
addEventListener('touchend',()=>{if(TRI.on){TRI.on=false;if(performance.now()-TRI.t0<800)touchView()}},{passive:true,capture:true});
// fingers on the picture: drag to change the angle, pinch to zoom, two fingers to move it, double tap to put the view back. While a ball is in play one finger
// only turns the view from the top middle (the rest of the screen is flippers and nudges), and a pinch has to be a clear one
const LK={t:new Map(),mode:'',last:null,tap:0};
const lkIdle=()=>(!SCR.on&&G.mode==='attract')||(SCR.on&&tableIdle());
function lkChange(f){const v=PREF.view%VIEWS.length,A=Object.assign({},lookAdj()),o=Object.assign({},A);f(A);A.z=clamp(A.z,0.35,2);A.a=clamp(A.a,-0.6,0.6);A.b=clamp(A.b,-0.8,0.8);A.y=clamp(A.y,-1.3,1.3);
  const ok=q=>{const r=eyeView(M4.persp(1,1,0.05,40),camCur.eye,camCur.tgt,camCur.up,0,0,q);return r.ok!==false};if(!ok(A)){A.p=o.p;if(!ok(A)){A.y=o.y;if(!ok(A))return}}
  (PREF.look||(PREF.look={}))[v]=A}
function lkBegin(m){LK.mode=m;IN.touch.l.clear();IN.touch.r.clear();clearTimeout(TRI.nudge);flipState();foldMenu()}
addEventListener('touchstart',e=>{for(const t of e.changedTouches)if($('touch').contains(t.target)&&!t.target.closest('button'))LK.t.set(t.identifier,{x0:t.clientX,y0:t.clientY,x:t.clientX,y:t.clientY,top:t.target.id==='tlook'||t.target.id==='touch',t0:performance.now()});
  if(LK.t.size===2&&!LK.mode){for(const q of LK.t.values()){q.x0=q.x;q.y0=q.y}}},{passive:true,capture:true});
addEventListener('touchmove',e=>{if(!LK.t.size||XR.session)return;for(const t of e.changedTouches){const q=LK.t.get(t.identifier);if(q){q.x=t.clientX;q.y=t.clientY}}
  if(TRI.on||LK.t.size>2||!camCur)return;const Q=[...LK.t.values()],idle=lkIdle();
  if(Q.length===2){const [a,b]=Q,D=Math.hypot(a.x-b.x,a.y-b.y),D0=Math.hypot(a.x0-b.x0,a.y0-b.y0),mx=(a.x+b.x)/2,my=(a.y+b.y)/2,m0=(a.x0+b.x0)/2,n0=(a.y0+b.y0)/2;
    if(LK.mode!=='pinch'){if(Math.abs(D-D0)>(idle?14:50)||(idle&&Math.hypot(mx-m0,my-n0)>18)){lkBegin('pinch');LK.last=[D,mx,my]}else return}
    const [d1,x1,y1]=LK.last,k=1.1/Math.max(300,cv.clientHeight);LK.last=[D,mx,my];lkChange(A=>{A.z*=d1/Math.max(20,D);A.a-=(mx-x1)*k*A.z;A.b+=(my-y1)*k*A.z})}
  else if(Q.length===1&&LK.mode!=='pinch'){const q=Q[0];if(LK.mode!=='drag'){if(!(q.top||idle)||Math.hypot(q.x-q.x0,q.y-q.y0)<(q.top?9:16))return;lkBegin('drag');LK.last=[q.x,q.y]}
    const [x1,y1]=LK.last;LK.last=[q.x,q.y];lkChange(A=>{A.y-=(q.x-x1)*0.005;A.p+=(q.y-y1)*0.005})}},{passive:true,capture:true});
for(const n of ['touchend','touchcancel'])addEventListener(n,e=>{for(const t of e.changedTouches){const q=LK.t.get(t.identifier);LK.t.delete(t.identifier);
    if(q&&n==='touchend'&&q.top&&!LK.mode&&!LK.t.size&&performance.now()-q.t0<300){const now=performance.now();if(now-LK.tap<380){LK.tap=0;if(PREF.look&&PREF.look[PREF.view%VIEWS.length]){delete PREF.look[PREF.view%VIEWS.length];savePref();toast('View put back')}}else LK.tap=now}}
  if(!LK.t.size&&LK.mode){LK.mode='';savePref()}},{passive:true,capture:true});
const foldMenu=()=>{if(!$('bar').classList.contains('closed'))setMenu(false)};  // playing by touch: the menu folds up to its ☰ button
function tz(el,set){
  el.addEventListener('touchstart',e=>{e.preventDefault();SND.init();foldMenu();for(const t of e.changedTouches)set.add(t.identifier);flipState()},{passive:false});
  const end=e=>{e.preventDefault();for(const t of e.changedTouches)set.delete(t.identifier);flipState()};
  el.addEventListener('touchend',end,{passive:false});el.addEventListener('touchcancel',end,{passive:false});
}
tz($('tzl'),IN.touch.l);tz($('tzr'),IN.touch.r);
// a push on the side of the cabinet. A table's own script gets Visual Pinball's nudge key, so its sounds and tilt warnings work; if that does not move the table, the game does
let nudgeN=0;
function nudgeSide(k){const n=nudgeN,code=k==='l'?VPKEYS.nl:VPKEYS.nr;if(scriptKey(true,code))setTimeout(()=>scriptKey(false,code),60);if(nudgeN===n)game.nudge(k==='l'?1:-1,0.3)}
$('tlook').addEventListener('touchstart',e=>{e.preventDefault();SND.init();foldMenu()},{passive:false});$('tlook').addEventListener('touchend',e=>e.preventDefault(),{passive:false});
for(const k of ['l','r']){const el=$('nz'+k);let last=0;el.addEventListener('touchstart',e=>{e.preventDefault();SND.init();const now=performance.now();if(now-last<180)return;last=now;foldMenu();clearTimeout(TRI.nudge);TRI.nudge=setTimeout(()=>{nudgeSide(k);try{navigator.vibrate&&navigator.vibrate(35)}catch(_){}el.classList.add('hit');setTimeout(()=>el.classList.remove('hit'),140)},50)},{passive:false});el.addEventListener('touchend',e=>e.preventDefault(),{passive:false})}
const tb=(id,down,up)=>{const b=$(id);b.addEventListener('touchstart',e=>{e.preventDefault();SND.init();down()},{passive:false});b.addEventListener('touchend',e=>{e.preventDefault();up&&up()},{passive:false});
  b.addEventListener('mousedown',()=>{SND.init();down()});b.addEventListener('mouseup',()=>up&&up())};
tb('tview',()=>touchView());
// New game: coin and Start at any time, or the table fresh as it opened
const ngShow=on=>{$('ngame').hidden=!on};
async function resetTable(){ngShow(false);
  if(!SCR.on){G.mode='attract';game.start();return}
  if(await reopenTable()&&!lastErr)toast(isTouch?'Table reset: press Launch to start':'Table reset: press '+keyOf('coin')+' for a coin, then '+keyOf('start')+' to start',4000)}
// the table on screen once more, from its file
async function reopenTable(){
  let l=null;try{l=await lastDB('readonly',st=>st.get('last'))}catch(_){}
  if(!l||!l.name){toast('This table is no longer kept here: open it again with the Table button',5000);return false}
  if(l.url)await openFromServer({u:l.url,n:l.name});else if(l.key||l.h)await openAgain(l);else await openTableFile(l);XR.csT=-99;return true}
tb('tnew',()=>{},()=>ngShow(true));$('bNew').onclick=()=>{foldMenu();ngShow(true)};
$('ngClose').onclick=()=>ngShow(false);$('ngReset').onclick=()=>resetTable();$('ngStart').onclick=()=>{ngShow(false);SND.init();coinStart()};
tb('tlaunch',()=>{if(isTouch)foldMenu();if(!SCR.on&&G.mode==='attract')game.start();IN.touchPl=true;flipState()},()=>{IN.touchPl=false;flipState()});
// phones: Launch also starts a game (a Visual Pinball table gets a coin and Start when no ball is in play); there are no Start or Nudge buttons to cover the table
// gamepad
// a gamepad's sticks fly the camera like a drone, the same in every view (the usual layout, "mode 2"): left stick up and down is height, left and right turns; right stick goes forward, back and sideways.
// While it flies, the shoulder buttons tilt the camera (at rest they nudge). Click the left stick to put the view back.
// What a pad did last is kept here by its number: the browser may give a new object at every read
const PADS={},padSt=p=>PADS[p.index||0]||(PADS[p.index||0]={ed:{},vt:0,vs:0,t0:0,moved:0});
// pads the browser doesn't know (some copies of the PS4 pad) report their raw order: square, cross, circle, triangle ..., the right stick on axes 2 and 5, the D-pad as one axis
const PADRAW={0:1,1:2,2:0,3:3,4:4,5:5,6:6,7:7,8:8,9:9,10:10,11:11,16:12,17:13};
// the Steam Deck without Steam in between: the order of Linux' own driver; its back buttons L4, R4, L5, R5 keep their numbers 20 to 23, the triggers are axes 9 and 8 too
const PADDECK={0:3,1:4,2:5,3:6,4:7,5:8,6:9,7:10,8:11,9:12,10:14,11:15,12:16,13:17,14:18,15:19,16:13,20:20,21:21,22:22,23:23};
function padRead(p){const B=i=>!!p.buttons[i]&&(p.buttons[i].pressed||p.buttons[i].value>0.4),A=p.axes||[];if(!p.mapping&&/28de.*1205/i.test(p.id||'')&&p.buttons.length>=20)return {b:i=>B(PADDECK[i])||i===6&&A[9]>-0.3&&A[9]!==0||i===7&&A[8]>-0.3&&A[8]!==0,ax:A};if(p.mapping||A.length<6)return {b:B,ax:A};
  const h=A[9],at=(...v)=>v.some(q=>Math.abs(h-q)<0.07);
  return {b:i=>i===14?at(0.714,0.43,1):i===15?at(-0.43,-0.714,-0.143):i===13?at(0.143):i===12?at(-1):B(PADRAW[i]),ax:[A[0],A[1],A[2],A[5]]}}
// sticks rarely rest at exactly zero, and worn or cheap ones rest well off it: a stick that hasn't moved for a while near the middle is at rest, and that spot counts as zero.
// An axis that sits at its end from the start is a trigger, and is left out. On a gamepad, one that stays at the same value for 4 seconds, wherever that is, is stuck: nobody holds a stick that still
// A calibrated pad (Options, Controller check, Calibrate; kept per model in OPT.pads) has its own reach in every direction, so a stick that stops short still counts as full
function stickRest(q,ax,vr,cal){const now=performance.now(),S=q.rest||(q.rest=[0,1,2,3].map(()=>({c:0,lo:9,hi:-9,t:now,l2:9,h2:-9,t2:now,seen:false,set:false,trig:false,stuck:null}))),o=S.map((s,i)=>{const v=ax[i]||0;if(Math.abs(v)<0.6)s.seen=true;
    s.lo=Math.min(s.lo,v);s.hi=Math.max(s.hi,v);if(s.hi-s.lo>0.16){s.lo=s.hi=v;s.t=now}
    else if(now-s.t>900){const m=(s.lo+s.hi)/2;if(!s.seen)s.trig=true;if(cal?Math.abs(m-cal.c[i])<0.15:Math.abs(m)<(s.set?0.45:0.6)){s.c=m;s.set=true}s.lo=s.hi=v;s.t=now}
    s.l2=Math.min(s.l2,v);s.h2=Math.max(s.h2,v);if(s.h2-s.l2>0.1){s.l2=s.h2=v;s.t2=now}else if(!vr&&!cal&&now-s.t2>4000)s.stuck=v;
    if(s.stuck!==null&&Math.abs(v-s.stuck)>0.2)s.stuck=null;
    return !s.seen||s.trig||s.stuck!==null?0:clamp((v-s.c)/(cal?Math.max(0.15,Math.abs((v>s.c?cal.hi[i]:cal.lo[i])-s.c)*0.94):1-Math.abs(s.c)),-1,1)});
  for(const i of [0,2])if(Math.hypot(o[i],o[i+1])<0.3)o[i]=o[i+1]=0;return o}
function padView(ax,q,id,tl,tr){if(q.cal)calRead(q,ax,id);const cal=(OPT.pads||{})[id];if(cal&&!q.rest){stickRest(q,ax);q.rest.forEach((s,i)=>{s.c=cal.c[i];s.set=true})}ax=stickRest(q,ax,false,cal);q.out=ax;if(OPT.sticks==='off'||q.cal||PN.on){q.v=null;return}const now=performance.now(),d=Math.min(0.05,(now-(q.vt||now))/1000);q.vt=now;const c=i=>{const v=ax[i]||0;return Math.abs(v)<0.2?0:Math.sign(v)*((Math.abs(v)-0.2)/0.8)**2},on=c(0)||c(1)||c(2)||c(3);
  if(XR.session){if(on||q.vs){const m=XR.lastPose&&XR.lastPose.transform.matrix;stickMove('left',ax[0]||0,ax[1]||0,d,m);stickMove('right',ax[2]||0,ax[3]||0,d,m)}q.vs=on?1:0;return}
  if(on)q.flyT=now;const tilt=q.tilt&&!trkAim()?(tr?1:0)-(tl?1:0):0;if(tilt)q.flyT=now;
  /* turn, climb, forward, sideways, tilt: each eases in and out, as a drone does */
  const w=[c(0)*1.5,-c(1)*0.5,-c(3)*0.65,c(2)*0.55,tilt*0.9],k=1-Math.exp(-d/0.13),v=q.v||(q.v=[0,0,0,0,0]);let go=false;for(let i=0;i<5;i++){v[i]+=(w[i]-v[i])*k;if(!w[i]&&Math.abs(v[i])<0.004)v[i]=0;if(v[i])go=true}
  if(!go){if(q.vs){q.vs=0;savePref()}return}if(!camCur)return;
  if(!q.vs){q.vs=1;if(!(PREF.droneTip>1)){PREF.droneTip=(PREF.droneTip||0)+1;toast('Left stick: height and turn. Right stick: move. The camera follows the ball (D-pad up: off or gentle). Click the left stick to go back',7000)}}
  droneMove(v[0]*d,v[1]*d,v[2]*d,v[3]*d,v[4]*d)}
const PADSONY=/054c|sony|playstation|dualshock|dualsense|^wireless controller/i,PADFLY=q=>performance.now()-(q.flyT||-1e9)<700;
function droneMove(turn,rise,fwd,side,tilt){/* aimed at the ball: turning circles round it, and a mouse drag down climbs */let arc=0;if(trkAim()){arc=turn;turn=0;rise-=tilt*0.8;tilt=0}const n=PREF.view%VIEWS.length,o=lookAdj(),A=Object.assign({},o,{D:(o.D||[0,0,0]).slice(),dy:(o.dy||0)+turn,dp:o.dp||0}),E=camCur.eye,at=q=>eyeView(M4.persp(1,1,0.05,40),E,camCur.tgt,camCur.up,0,0,q);let P=at(A);
  /* forward is where the camera points, seen from above; for one that looks straight down, the top of the picture */
  let f=V3.norm(V3.sub(P.tgt,P.eye));const h=q=>Math.asin(clamp(q[1],-1,1));{const p=h(f);A.dp=clamp(A.dp+clamp(p+tilt,-1.5,1.3)-p,-2.6,2.6)}let g=[f[0],f[2]];if(Math.abs(P.up[1])<0.99&&f[1]<0)g=[P.up[0],P.up[2]];const l=Math.hypot(...g)||1;g=[g[0]/l,g[1]/l];
  const D=A.D,d0=D.slice();D[0]=clamp(D[0]+g[0]*fwd-g[1]*side,-2,2);D[2]=clamp(D[2]+g[1]*fwd+g[0]*side,-2,2);D[1]=clamp(D[1]+rise,-1.4,2);if(arc){const x=P.eye[0]-TRK.p[0],z=P.eye[2]-TRK.p[2],c=Math.cos(arc),s=Math.sin(arc);D[0]=clamp(D[0]+x*c+z*s-x,-2,2);D[2]=clamp(D[2]+z*c-x*s-z,-2,2)}
  /* it stays above the playfield, and above the floor */
  const free=()=>{const e=at(A).eye,t=M4.pt(TLi,e);return e[1]>0.08&&!(t[0]>-0.03&&t[0]<W+0.03&&t[1]>-0.05&&t[1]<L+0.05&&t[2]<0.05&&t[2]>-0.5)};
  if(!free()){const e=at(A).eye,t=M4.pt(TLi,e);if(e[1]>0.08&&t[2]>-0.15&&rise>=0)D[1]+=(0.051-t[2])/cS;if(!free()){D[0]=d0[0];D[2]=d0[2];if(!free())D[1]=Math.max(d0[1],D[1])}}
  (PREF.look||(PREF.look={}))[n]=A}
function padHome(){if(XR.session){if(XR.lastPose)placeInFront(XR.lastPose);return}const v=PREF.view%VIEWS.length;
  if(PREF.look&&PREF.look[v]){delete PREF.look[v];savePref();toast('View put back')}else toast(VIEWS[v]+' view: it is as it should be')}
// a moved view shows a way back: an icon under the view icon by touch, a button in the menu
tb('tback',()=>{},()=>padHome());$('bBack').onclick=()=>padHome();
// the phone's New game and Put the view back icons, for the mouse as well
for(const [a,b,f] of [['tnew','pnew',()=>{SND.init();ngShow(true)}],['tback','pback',()=>padHome()]]){const e=$(a).cloneNode(true);e.id=b;if(b==='pback')e.title+=' (Alt+C, or double-click)';e.addEventListener('mousedown',e=>e.preventDefault());e.onclick=f;$('pcI').appendChild(e)}
setInterval(()=>{const L=PREF.look&&PREF.look[PREF.view%VIEWS.length],m=!!L&&!XR.session&&(['y','p','a','b','t','dy','dp'].some(k=>Math.abs(L[k]||0)>0.015)||Math.abs((L.z===undefined?1:L.z)-1)>0.02||!!L.D&&Math.hypot(...L.D)>0.01);if($('tback').hidden===m)$('tback').hidden=$('bBack').hidden=$('pback').hidden=!m;
  const B=$('bar'),up=B.style.display!=='none'&&(!B.classList.contains('closed')||B.classList.contains('peek'))?B.getBoundingClientRect().bottom+6:52,q=Math.round(Math.max(52,up))+'px';if($('pcI').style.top!==q)$('pcI').style.top=q},200);
const PADDO={9:()=>coinStart(),1:()=>game.nudge(0,1),4:()=>nudgeSide('l'),5:()=>nudgeSide('r'),10:padHome,11:()=>rescueBall(),12:()=>{if(!XR.session)trkNext()}};
function pollPads(){mouseFly();
  const PS=pads();let l=false,r=false,pl=false;const S={dir:'',y2:0},was=PN.on;
  for(const p of PS){if(!p||!p.connected||p.mapping==='xr-standard'||/oculus|quest|openxr/i.test(p.id||''))continue;const {b:b0,ax}=padRead(p),q=padSt(p);if(KEYM.ask){KEYM.padAsk(b0);continue}
    const OWN=KEYM.pads();for(const i in OWN)if(was)KEYM.on[i]=b0(+i);else KEYM.pad(i,b0(+i));const SW=OPT.padFlip==='shoulder'?{4:6,5:7,6:4,7:5}:{},b=i=>{i=SW[i]??i;return !Object.hasOwn(OWN,i)&&b0(i)};  /* buttons with a job of the player's own (keys.js); while the options are open they do nothing */
    l=l||b(6)||b(14)||b(20)||b(22);r=r||b(7)||b(15)||b(21)||b(23);pl=pl||b(0)||b(13);
    for(const i in PADDO){const d=b(+i),sh=i==='4'||i==='5';if(sh&&!d&&!b(4)&&!b(5))q.tilt=false;if(d&&!q.ed[i]&&!was){if(sh&&!trkAim()&&(q.tilt||PADFLY(q)))q.tilt=true;else PADDO[i]()}q.ed[i]=d;if(d)PN.used=performance.now()}
    // the options and other windows with the pad (padmenu.js), and the views
    {const nm=[0,2,3,8],hit=i=>{const k='n'+i,d=b(i),e=d&&!q.ed[k];q.ed[k]=d;if(e){PN.used=performance.now();PN.sony=PADSONY.test(p.id||'')}return e},H={};for(const i of [...nm,1,4,5,9])H[i]=hit(i);
      if(!XR.session){if(H[3])stepView(1);if(H[2])stepView(-1);
        if(H[8]){if(PN.on)pnEnd(true);else pnStart()}else if(was&&PN.on){const root=pnRoot();if(H[9])pnEnd(true);else if(root&&PN.root===root){if(H[1])pnBack(root);else if(H[0])pnPress();else if(H[4]||H[5])for(let k=0;k<6;k++)pnMove(root,pnItems(root),H[4]?'u':'d')}}
        if(PN.on){const o=OPT.sticks==='off'||PCHK.el?[0,0,0,0]:q.out||[0,0,0,0],x=o[0],y=o[1];S.dir=S.dir||(b(12)?'u':b(13)?'d':b(14)?'l':b(15)?'r':Math.max(Math.abs(x),Math.abs(y))<0.55?'':Math.abs(y)>=Math.abs(x)?(y<0?'u':'d'):x<0?'l':'r');if(Math.abs(o[3])>0.25)S.y2=o[3]}}}
    // the touchpad: a short press is the next view; pressing and sliding looks around where the pad also works as a mouse
    {const d=b(17),now=performance.now();if(d&&!q.ed[17]){q.t0=now;PADS.tp=now}else if(!d&&q.ed[17]&&now-q.t0<400&&!(PADS.drag>q.t0)){PADS.tp=now;if(XR.session)padHome();else touchView()}q.ed[17]=d}
    padView(ax,q,p.id||'',b(4),b(5))}
  pnTick(S);if(PN.on||PN.rel){if(!PN.on&&!l&&!r&&!pl)PN.rel=false;l=r=pl=false}  /* the button that chose something does not work the plunger or a flipper after it */
  if(l!==IN.pad.l||r!==IN.pad.r||pl!==IN.pad.pl){IN.pad={l,r,pl};flipState()}
}
// Options, Controller check: what the pad really sends, to find out why one misbehaves
// calibration: 2 s with the sticks at rest, then 7 s of rolling them around their edge
const CALN=['left stick left','left stick right','left stick up','left stick down','right stick left','right stick right','right stick up','right stick down'];
function calRead(q,ax,id){const C=q.cal,t=performance.now()-C.t0;if(t<800)return;if(t<2000){C.n++;C.c=C.c.map((v,i)=>v+(ax[i]||0));return}
  if(!C.lo){C.c=C.c.map(v=>v/Math.max(1,C.n));C.lo=C.c.slice();C.hi=C.c.slice()}
  if(t<9000){for(let i=0;i<4;i++){C.lo[i]=Math.min(C.lo[i],ax[i]||0);C.hi[i]=Math.max(C.hi[i],ax[i]||0)}return}
  q.cal=null;q.rest=null;const short=[],still=[];for(let i=0;i<4;i++){if(C.c[i]-C.lo[i]<0.2){C.lo[i]=-1;still.push(CALN[i*2])}else if(C.lo[i]>-0.85)short.push(CALN[i*2]+' '+Math.round(-C.lo[i]*100)+'%');
    if(C.hi[i]-C.c[i]<0.2){C.hi[i]=1;still.push(CALN[i*2+1])}else if(C.hi[i]<0.85)short.push(CALN[i*2+1]+' '+Math.round(C.hi[i]*100)+'%')}
  if(still.length>=8){q.note='Nothing moved, so nothing was saved.';return}
  (OPT.pads||(OPT.pads={}))[id]={c:C.c,lo:C.lo,hi:C.hi};optSave();
  q.note='Saved.'+(short.length?' Stops short, now corrected: '+short.join(', ')+'.':'')+(still.length?' Did not move: '+still.join(', ')+'.':'')}
const PCHK={el:null,t:0};
function padCheck(){if(PCHK.el){PCHK.el.remove();PCHK.el=null;clearInterval(PCHK.t);return}
  const el=PCHK.el=document.createElement('div');el.style.cssText='position:fixed;left:12px;top:12px;z-index:60;max-width:min(560px,92vw);background:#10141cf2;color:#fff;border:1px solid #567;border-radius:8px;padding:12px 14px;font:15px/1.5 Consolas,monospace;white-space:pre-wrap';
  const tx=document.createElement('div'),row=document.createElement('div');row.style.cssText='margin-top:10px;display:flex;flex-wrap:wrap;gap:8px';el.append(tx,row);
  const bt=(n,f)=>{const b=document.createElement('button');b.textContent=n;b.style.cssText='font:15px system-ui;padding:6px 12px';b.onclick=()=>{f(b);b.blur()};row.append(b)};
  bt('Copy',b=>{const done=()=>{b.textContent='Copied'};try{navigator.clipboard.writeText(tx.textContent).then(done,()=>toast('Could not copy; a photo of this works too'))}catch(_){toast('Could not copy; a photo of this works too')}});
  bt('Calibrate sticks',()=>{for(const p of pads())if(p&&p.connected){const q=padSt(p);q.note='';q.cal={t0:performance.now(),c:[0,0,0,0],n:0}}});
  bt('Forget calibration',()=>{delete OPT.pads;optSave();for(const k in PADS)if(PADS[k]&&PADS[k].ed){PADS[k].rest=null;PADS[k].cal=null;PADS[k].note='Calibration removed.'}});
  bt('Close',padCheck);document.body.append(el);
  const f=v=>(v<0?'':' ')+v.toFixed(2),show=()=>{const L=['Controller check (version '+VERSION+'). Leave the sticks alone and look at the numbers.'];let n=0;
    for(const p of pads()){if(!p||!p.connected)continue;n++;const q=padSt(p),R=q.rest||[];
      L.push('',p.index+': '+p.id,'layout: '+(p.mapping||'unknown to the browser')+', '+p.buttons.length+' buttons','all axes: '+p.axes.map((a,i)=>i+':'+f(a)).join(' '),'rest:     '+R.map(s=>s.trig?'trigger':s.stuck!==null?'stuck':f(s.c)).join(' '),'used:     left '+(q.out||[]).slice(0,2).map(f).join(' ')+'   right '+(q.out||[]).slice(2).map(f).join(' '),'pressed:  '+(p.buttons.map((b,i)=>b.pressed||b.value>0.1?i:-1).filter(i=>i>=0).join(' ')||'none'));if(q.cal){const t=performance.now()-q.cal.t0;L.push('',t<2000?'CALIBRATING: let go of both sticks':'CALIBRATING: roll both sticks slowly around their edge, all the way ('+Math.max(0,Math.ceil((9000-t)/1000))+')')}else if(q.note)L.push('',q.note);else if((OPT.pads||{})[p.id||''])L.push('calibrated')}
    if(!n)L.push('','No controller seen yet: press a button on it.');L.push('','tilt: '+(PADTILT.dev?'on, '+GYRO.x.toFixed(2)+' '+GYRO.y.toFixed(2):'off')+'   sticks: '+(OPT.sticks==='off'?'off':'on')+'   view: '+VIEWS[PREF.view%VIEWS.length]);tx.textContent=L.join('\n')};
  show();PCHK.t=setInterval(show,150)}
{const sg=()=>{$('bSticks').textContent='Controller sticks: '+(OPT.sticks==='off'?'off':'on')};sg();$('bSticks').onclick=()=>{OPT.sticks=OPT.sticks==='off'?'on':'off';optSave();sg()};$('bChk').onclick=()=>{$('opClose').click();padCheck()}}
addEventListener('gamepadconnected',e=>{if(!/oculus|quest|openxr/i.test(e.gamepad.id||''))toast('Controller ready: '+(OPT.padFlip==='shoulder'?'shoulder buttons flip, triggers nudge':'triggers flip, shoulder buttons nudge')+', sticks fly the camera like a drone. '+(PADSONY.test(e.gamepad.id||'')?'Share: options. Triangle: next view':'Back: options. Y: next view'),7000)});
// buttons
// the Table button: when the server that runs the game also lists its Tables folder (npx live-server does), choose from that list; otherwise pick a file
const TLIST={items:null,notes:{}};try{TLIST.notes=JSON.parse(localStorage.getItem('vpjs-tablenotes')||'{}')||{}}catch(_){}
async function tableList(){if(!BESIDE)return null;
  try{const seen=new Set(),out=[],b2s=new Map();TLIST.b2s=b2s;const RZ=new Map();TLIST.roms=RZ;let roms=false;
    for(const dir of ['Tables/','Tables/roms/']){if(dir!=='Tables/'&&!roms)break;const base=new URL(dir,location.href),r=await fetch(base,{cache:'no-store'});if(!r.ok||!/html/i.test(r.headers.get('content-type')||'')){if(dir==='Tables/')return null;break}
    const d=new DOMParser().parseFromString(await r.text(),'text/html');
    for(const a of d.querySelectorAll('a[href]')){const u=new URL(a.getAttribute('href'),r.url||base);if(/\/Tables\/roms\/?$/i.test(u.pathname))roms=true;  /* tables of real machines may sit in a roms folder of their own */if(u.origin!==location.origin||!/\.(vpx|vpt|vpjs|zip|directb2s)$/i.test(u.pathname))continue;let n;try{n=decodeURIComponent(u.pathname.split('/').pop())}catch(_){continue}
      if(/\.directb2s$/i.test(n)){b2s.set(b2sKey(n),u.href);continue}
      if(seen.has(n)||/^scripts\.zip$/i.test(n))continue;
      /* a ROM file by itself (gnr_300.zip, or lotr.zip in Tables/roms): not a table, but the game takes it from here when a table asks for it */
      {const m=/^([a-z][a-z0-9]{1,9}(?:_[a-z0-9]{1,8})?)\.zip$/i.exec(n);if(m&&(dir!=='Tables/'||(m[1].includes('_')&&VPM.family(m[1])))){RZ.set(m[1].toLowerCase(),u.href);continue}}
      seen.add(n);const z=a.querySelector('.size');const dt=a.querySelector('.date');out.push({n,u:u.href,size:z?+z.textContent||0:0,rom:dir!=='Tables/',date:dt&&Date.parse(dt.textContent)||0})}}
    TLIST.bz=[];const L=out.filter(t=>{if(BZK[bzId(t)]!==1)return true;TLIST.bz.push(t);return false});
    return L.length?L.sort((a,b)=>a.n.localeCompare(b.n,undefined,{numeric:true,sensitivity:'base'})):null}catch(_){return null}}
// a zip with only a backglass (.directb2s) in it is not a table: it goes with the table of the same name (sideBackglass in packs.js). What a zip is stands in its last few hundred bytes, so each one is asked for once, and remembered
const bzId=t=>t.n+'|'+t.size+'|'+t.date,BZK=(()=>{try{return JSON.parse(localStorage.getItem('vpjs-bzips')||'{}')||{}}catch(_){return {}}})();
async function bzLook(which){const all=(TLIST.items||[]).filter(t=>/\.zip$/i.test(t.n)&&BZK[bzId(t)]===undefined&&t.u&&(!which||which(t)));if(!all.length||TLIST.noRange)return;let found=0,n=0;
  try{const r=await fetch(all[0].u,{headers:{Range:'bytes=0-0'}});if(r.body)r.body.cancel().catch(()=>{});if(r.status!==206){TLIST.noRange=true;return}}catch(_){return}  /* a server that only sends whole files: not worth it */
  const one=async()=>{while(n<all.length){const t=all[n++];if(BZK[bzId(t)]!==undefined)continue;try{const L=(await ZIP.open(await lazyFile(t.u))).names();const b=L.some(x=>/\.directb2s$/i.test(x))&&!L.some(x=>/\.(vpx|vpt|vpjs|zip)$/i.test(x));BZK[bzId(t)]=b?1:0;if(b){found++;TLIST.bz=(TLIST.bz||[]).concat(t);TLIST.items=TLIST.items.filter(q=>q.u!==t.u);console.log('a backglass for its table: '+t.n)}}catch(_){BZK[bzId(t)]=0}}};
  await Promise.all([one(),one(),one()]);TLIST.bz=[...new Map((TLIST.bz||[]).map(t=>[t.u,t])).values()];for(const k in BZK)if(!all.some(t=>bzId(t)===k)&&!(TLIST.items||[]).concat(TLIST.bz).some(t=>bzId(t)===k))delete BZK[k];  /* files that are gone */try{localStorage.setItem('vpjs-bzips',JSON.stringify(BZK))}catch(_){}
  if(found&&!$('tlist').hidden&&tab==='v')tableRows()}
// without a server's Tables folder (the page opened as a file, or from a web site): the tables opened in this browser before, from the status list.
// One that is still kept converted opens at once; for the others the game asks for the file again
async function savedList(){let keys=[];try{keys=((await cacheDB('readonly',st=>st.getAllKeys()))||[]).map(String)}catch(_){}
  const c=cidx(),by=new Map(),here=new Map();for(const k of keys.filter(k=>k.split('|')[3]===CONVERTER).sort((a,b)=>((c[a]||{}).used||0)-((c[b]||{}).used||0)))if((c[k]||{}).md5)here.set(c[k].md5,k);
  for(const [id,e] of Object.entries(STATS)){if(!e||!e.file||!/\.(vpx|vpt|vpjs|zip)$/i.test(e.file))continue;const key=here.get(e.md5||id)||'',o=by.get(e.file);if(!o||key&&!o.key)by.set(e.file,{n:e.file,u:'',size:0,rom:!!e.rom,date:0,local:true,key})}
  for(const n of Object.keys(TLIST.notes))if(!by.has(n)&&/\.(vpx|vpt|vpjs|zip)$/i.test(n))by.set(n,{n,u:'',size:0,rom:false,date:0,local:true,key:''});
  for(const n of Object.keys(MYF.files)){const o=by.get(n);if(o)o.fh='file';else by.set(n,{n,u:'',size:0,rom:false,date:0,local:true,key:'',fh:'file'})}
  for(const q of MYF.list){const o=by.get(q.n)||{n:q.n,u:'',local:true,key:''};by.set(q.n,Object.assign(o,{size:q.size,date:q.date,rom:o.rom||q.rom,fh:MYF.sess?'sess':'dir'}))}
  return by.size?[...by.values()].sort((a,b)=>a.n.localeCompare(b.n,undefined,{numeric:true,sensitivity:'base'})):null}
const tlAll=()=>TLIST.items||TLIST.saved||null;
async function tlRead(){const l=await tableList();if(l){TLIST.items=l;return}if(!TLIST.items){await MYF.ready;myUse();TLIST.saved=await savedList()}}
const openListed=t=>t.local?openSaved(t):openFromServer(t);
// favorites (a star on each table) and the filters of the table window
const FAVK='vpjs-favs',FAV=new Set((()=>{try{const a=JSON.parse(localStorage.getItem(FAVK)||'[]');return Array.isArray(a)?a:[]}catch(_){return []}})());
function favSet(n,on){if(!n)return;if(on)FAV.add(n);else FAV.delete(n);try{localStorage.setItem(FAVK,JSON.stringify([...FAV]))}catch(_){}}
const TF={fav:false,neu:false,st:'',vp:'',kind:'',when:'',sort:PREF.tsort||'name'},DAY=864e5;
const statByFile=()=>{const by={};for(const e of Object.values(STATS))if(e&&e.file)by[e.file]=e;return by};
const lastPlayed=e=>e&&(e.lastT||Date.parse(e.last||'')||0)||0,isPlayed=e=>!!(e&&e.secs>0);  /* a table counts as played once a game was on */
const vpOf=(t,e)=>{let v=e&&+e.vpx?+e.vpx/100:0;if(!v){const m=/\[VPX?(\d\d)\]/i.exec(t.n),x=/\[(?:VPX)\]/i.test(t.n);if(m)v=/\[VPX/i.test(m[0])?10+(+m[1]%10)/10:+m[1]>=80?+m[1]/10:10+(+m[1]%10)/10;else if(x)return 'Visual Pinball X (10)'}
  return !v?'':v>=10?'Visual Pinball 10.'+Math.floor(v*10+0.001)%10:'Visual Pinball '+Math.floor(v)};  /* the version of Visual Pinball that saved it: from the file once it was opened here, else from its name */
const statOf=(t,e)=>e&&e.play?e.play:TLIST.notes[t.n]?(/ROM/.test(TLIST.notes[t.n])?'Needs a ROM':"Didn't open"):isPlayed(e)?'Not marked':'';
function tfPass(t,e){const now=Date.now(),L=lastPlayed(e);
  if(TF.fav&&!FAV.has(t.n)||TF.neu&&isPlayed(e)||TF.vp&&vpOf(t,e)!==(TF.vp==='?'?'':TF.vp))return false;
  if(TF.st&&statOf(t,e)!==TF.st)return false;
  if(TF.kind==='rom'&&!(t.rom||e&&e.rom)||TF.kind==='own'&&(t.rom||e&&e.rom||!e)||TF.kind==='here'&&!t.key&&!t.fh||TF.kind==='b2s'&&!b2sAll(t.n).length)return false;
  if(TF.when[0]==='a'&&!(t.date&&now-t.date<+TF.when.slice(1)*DAY)||TF.when[0]==='p'&&!(isPlayed(e)&&now-L<+TF.when.slice(1)*DAY)||TF.when[0]==='o'&&!(isPlayed(e)&&now-L>=+TF.when.slice(1)*DAY))return false;
  return true}
const tfOn=()=>['st','vp','kind','when'].filter(k=>TF[k]).length,tfAny=()=>TF.fav||TF.neu||tfOn()>0;
function tfClear(){Object.assign(TF,{fav:false,neu:false,st:'',vp:'',kind:'',when:''})}
function tfSort(L,by){const s=TF.sort,e=t=>by[t.n];if(s==='added')L.sort((a,b)=>b.date-a.date);else if(s==='last')L.sort((a,b)=>(isPlayed(e(b))?lastPlayed(e(b)):0)-(isPlayed(e(a))?lastPlayed(e(a)):0));else if(s==='most')L.sort((a,b)=>((e(b)||{}).secs||0)-((e(a)||{}).secs||0));else if(s==='size')L.sort((a,b)=>b.size-a.size);else if(s==='fav')L.sort((a,b)=>FAV.has(b.n)-FAV.has(a.n));return L}
// the row of filters above the tables: two buttons that are always there, the rest behind "Filters"
function tfBar(by){const bar=$('tlFilt');bar.hidden=tab==='r'||!tlAll();if(bar.hidden)return;const T=tlAll(),n=f=>T.filter(f).length;
  const chip=(id,on,t)=>{const b=$(id);b.setAttribute('aria-pressed',on);b.textContent=t};
  chip('tfFav',TF.fav,'★ Favorites ('+(n(t=>FAV.has(t.n))+['⚡ JS Storm Lab','JS Comet'].filter(q=>FAV.has(q)).length)+')');chip('tfNew',TF.neu,'Never played ('+n(t=>!isPlayed(by[t.n]))+')');
  const k=tfOn();$('tfMore').textContent='Filters'+(k?' ('+k+' on)':'')+(PREF.tfOpen?' ▴':' ▾');$('tfMore').setAttribute('aria-expanded',!!PREF.tfOpen);$('tfBox').hidden=!PREF.tfOpen;$('tfClr').hidden=!tfAny();
  const opts=(id,cur,L)=>{const s=$(id),h=JSON.stringify(L);if(s.dataset.h!==h){s.dataset.h=h;s.textContent='';for(const [v,t] of L){const o=document.createElement('option');o.value=v;o.textContent=t;s.append(o)}}s.value=cur;s.classList.toggle('on',!!cur&&id!=='tfSort')};
  const cnt=f=>{const m=new Map();for(const t of T){const v=f(t,by[t.n]);m.set(v,(m.get(v)||0)+1)}return m},S=cnt(statOf),V=cnt(vpOf);
  opts('tfSt',TF.st,[['','Any'],...['Plays','Partly','Broken','Not marked','Needs a ROM',"Didn't open"].filter(v=>S.get(v)||TF.st===v).map(v=>[v,(v==='Broken'?"Doesn't play":v)+' ('+(S.get(v)||0)+')'])]);
  opts('tfVp',TF.vp,[['','Any'],...[...V.keys()].filter(Boolean).sort((a,b)=>b.localeCompare(a,undefined,{numeric:true})).map(v=>[v,v+' ('+V.get(v)+')']),...(V.get('')?[['?','Not known yet ('+V.get('')+')']]:[])]);
  opts('tfKind',TF.kind,[['','Any'],...(TLIST.items?[]:[['here','Opens without choosing its file ('+n(t=>t.key||t.fh)+')']]),['rom','Real machines, with a ROM ('+n(t=>t.rom||(by[t.n]||{}).rom)+')'],['own','With their own rules ('+n(t=>by[t.n]&&!t.rom&&!by[t.n].rom)+')'],...(n(t=>b2sAll(t.n).length)?[['b2s','With a backglass file ('+n(t=>b2sAll(t.n).length)+')']]:[])]);
  opts('tfWhen',TF.when,[['','Any'],...(T.some(t=>t.date)?[['a1','Added today'],['a7','Added in the last 7 days'],['a30','Added in the last 30 days']]:[]),['p1','Played today'],['p7','Played in the last 7 days'],['o30','Not played for 30 days']]);
  opts('tfSort',TF.sort,[['name','Name'],...(T.some(t=>t.date)?[['added','Newest first']]:[]),['last','Last played'],['most','Most played'],['fav','Favorites first'],...(T.some(t=>t.size)?[['size','Biggest first']]:[])])}
// the two halves of the table window: tables from files, and tables the game makes itself
let tab=PREF.tab==='r'?'r':'v';
function setTab(t){tab=PREF.tab=t;savePref();$('tlFind').value='';tableRows()}
function madeDrop(seed){try{localStorage.setItem(MADE,JSON.stringify(madeList().filter(q=>q.s!==seed)));lsDrop(lsKeys(/^pinjs-val-gen/).filter(k=>k.startsWith('pinjs-val-gen'+seed.replace(/[^\w]/g,'_')+'-')))}catch(_){}}
function madeRows(){const box=$('tlist').querySelector('.rows'),v=$('tlFind').value.trim();box.textContent='';
  const btn=(t,go,cls,tip)=>{const b=document.createElement('button');b.textContent=t;b.className=cls||'';if(tip){b.title=tip;b.setAttribute('aria-label',tip)}b.onclick=go;return b};
  box.append(btn(v?'Make a table from "'+seedOf(v)+'"':'🎲 Make a new random table',()=>askThen(()=>makeTable(v||undefined)),'big'));
  const L=madeList();for(const m of L){const r=document.createElement('div');r.className='mk';const a=btn('',()=>askThen(()=>makeTable(m.s))),n=document.createElement('span'),z=document.createElement('span');n.className='n';n.textContent=m.n;z.className='m'+(TABLE.gen&&TABLE.gen.seed===m.s?' ok':'');z.textContent=TABLE.gen&&TABLE.gen.seed===m.s?'playing now':m.s;a.append(n,z);
    r.append(a,btn('Share',()=>shareTable(m.s,m.n),'','Share '+m.n),btn('✕',e=>{const b=e.currentTarget;if(b.className!=='arm'){b.className='arm';b.textContent='Delete?';setTimeout(()=>{if(b.isConnected){b.className='';b.textContent='✕'}},4000);return}madeDrop(m.s);madeRows()},'','Delete '+m.n+' and its high score'));box.append(r)}
  $('tlist').querySelector('.foot').textContent=L.length?'The same word or number always makes the same table, so a shared link gives your friend exactly this one.':'Each table gets its own art, name and rules. Type a word or number to make one from it.'}
// the details of the table the mouse is on, or that is selected with Tab: the same as in the headset's menu
function listFacts(q){const d=$('tlDet');d.hidden=tab==='r'||!tlAll()||matchMedia('(hover:none)').matches;if(d.hidden)return;d.textContent='';const b=document.createElement('b');b.textContent=q?q.n+(q.now?' (playing now)':''):'Point at a table to see its details';d.append(b);
  for(const t of q?q.text||[...menuFacts(q),...(q.t?cenLines((statByFile()[q.t.n]||{}).md5,q.t.n):[])]:[]){const p=document.createElement('div');p.textContent=t;d.append(p)}}
function tableRows(){$('tlDet').hidden=tab==='r';$('tlFilt').hidden=true;$('tabV').setAttribute('aria-selected',tab==='v');$('tabR').setAttribute('aria-selected',tab==='r');$('tlFile').hidden=tab==='r';$('tlDir').hidden=tab==='r'||!!TLIST.items||(!myCanDir()&&(/Android|iPhone|iPad|Quest|Mobile/i.test(navigator.userAgent)||!('webkitdirectory' in $('fDir'))));$('tlDir').textContent=MYF.dir||MYF.sess?'Change folder…':'Choose a folder…';$('tlFind').placeholder=tab==='r'?'Type any word or number':'Find a table';$('tlFind').setAttribute('aria-label',$('tlFind').placeholder);if(tab==='r')return madeRows();
  const box=$('tlist').querySelector('.rows'),q=$('tlFind').value.trim().toLowerCase().split(/\s+/).filter(Boolean),by=statByFile();
  /* the same download twice under two names (1942_2.4 and 1942_2.4b): the same size to the byte. The one that came later says so, and both show the same status */
  const twin={};{const S=new Map();for(const t of (tlAll()||[]).slice().sort((a,b)=>(a.date||0)-(b.date||0)||(a.n<b.n?-1:1)))if(t.size>1e5){const o=S.get(t.size);if(!o)S.set(t.size,t);else{twin[t.n]=o.n;const e=by[t.n]||by[o.n];if(e)by[t.n]=by[o.n]=e}}}tfBar(by);
  box.textContent='';let now=null;const cur=TABLE.ready&&!TABLE.gen?menuFile():'',add=(name,meta,cls,go,facts)=>{const b=document.createElement('button'),n=document.createElement('span'),m=document.createElement('span'),r=document.createElement('div'),s=document.createElement('button');n.className='n';n.textContent=name;m.className='m '+(cls||'');m.textContent=meta;b.append(n,m);b.onclick=go;
    const star=()=>{const on=FAV.has(name);s.className='star'+(on?' on':'');s.textContent=on?'★':'☆';s.setAttribute('aria-pressed',on);s.title=on?'A favorite: click to take it off':'Make this a favorite';s.setAttribute('aria-label','Favorite: '+name)};star();s.onclick=()=>{favSet(name,!FAV.has(name));star();tfBar(by)};r.className='mk';r.append(b,s);box.append(r);if(facts){const f=()=>listFacts(facts);b.onpointerenter=e=>{if(e.pointerType!=='touch')f()};b.onfocus=f;if(facts.now){b.classList.add('now');now=facts}}};
  /* a separate backglass stands under its table: a click uses it, or goes back to the table's own */
  const seen=new Set(),glass=(z,t)=>{seen.add(z.u);const on=t&&b2sFor(t.n)===z.u;add('↳ '+z.n,t?on?'backglass · in use':'backglass · click to use it':'backglass · no table for it',on?'ok':'',()=>b2sPick(z),{n:z.n,text:[t?on?"This backglass is shown with its table. Click to use the table's own instead.":'Click to open its table with this backglass.':'A backglass whose table is not in the list. It is used when a table with the same name is there.']});box.lastChild.lastChild.remove();box.lastChild.classList.add('bgl')};
  const own=n=>!q.length&&!TF.neu&&!tfOn()&&(!TF.fav||FAV.has(n));
  if(own('⚡ JS Storm Lab'))add('⚡ JS Storm Lab','built in','',()=>askThen(openLab),{n:'JS Storm Lab',lab:1,now:!!(TABLE.gen&&TABLE.gen.lab)});
  if(own('JS Comet'))add('JS Comet','built in','',()=>askThen(()=>{location.href=location.pathname+'?comet'}),{n:'JS Comet',text:['The first built-in table: spell COMET, light the jackpot and start multiball.'],now:!!TABLE.comet});
    let k=0;for(const t of tfSort((tlAll()||[]).slice(),by)){if(!q.every(w=>t.n.toLowerCase().includes(w))||!tfPass(t,by[t.n]))continue;k++;const e=by[t.n],bad=TLIST.notes[t.n],v=e&&e.play;
    add(t.n,[twin[t.n]?'same file as '+twin[t.n]:'',v||(bad?(/ROM/.test(bad)?'needs a ROM':"didn't open"):e?'opened before':''),t.rom?'real machine':'',t.local?t.key?'opens at once':t.fh?'':'needs its file':'',b2sFor(t.n)?'backglass':'',TF.sort==='added'&&t.date?new Date(t.date).toLocaleDateString():'',TF.sort==='last'&&isPlayed(e)&&lastPlayed(e)?new Date(lastPlayed(e)).toLocaleDateString():'',TF.sort==='most'&&isPlayed(e)?Math.max(1,Math.round(e.secs/60))+' min':'',t.size?(t.size/1048576).toFixed(t.size<1e7?1:0)+' MB':''].filter(Boolean).join(' · '),v==='Plays'?'ok':v==='Partly'?'part':v||bad?'bad':'',()=>askThen(()=>openListed(t)),{n:t.n.replace(/\.(zip|vp(?:[xt]|js))$/i,''),t,now:t.n===cur});for(const z of b2sAll(t.n))glass(z,t)}
  if(!tfAny())for(const z of b2sLoose().concat(TLIST.bz||[]))if(!seen.has(z.u)&&q.every(w=>z.n.toLowerCase().includes(w))&&!(tlAll()||[]).some(t=>b2sAll(t.n).some(y=>y.u===z.u)))glass(z,null);
  if(tlAll()&&!box.childElementCount){const p=document.createElement('div');p.className='none';p.textContent=TF.fav&&!FAV.size?'No favorites yet: click the star beside a table to add it.':'No table fits these filters.';box.append(p)}
  listFacts(now);
  $('tlist').querySelector('.foot').textContent=((q.length||tfAny())&&tlAll()?k+' of ':'')+(TLIST.items?TLIST.items.length+' tables in the server\'s Tables folder':TLIST.saved?TLIST.saved.length+(MYF.dir||MYF.sess?' tables: the folder “'+(MYF.dir?MYF.dir.name:MYF.sessN)+'” and the ones opened before':' tables opened in this browser before. Choose a file… adds another')+(myDesk?'. You can also drop tables or a folder here':''):'Choose a .vpx, .vpt or .zip file to play a Visual Pinball table'+(myDesk?', or drop one here, or a whole folder of them':''))}
// the table maker: a new table from a seed. Sharing one is a link with its seed in it, as the same seed always builds the same table
const GENV=1,MADE='vpjs-made',madeList=()=>{try{return JSON.parse(localStorage.getItem(MADE)||'[]')||[]}catch(_){return []}},seedOf=t=>String(t||'').replace(/[^\w -]/g,'').trim().slice(0,24)||String(100000+Math.floor(Math.random()*900000));
async function makeTable(seed){seed=seedOf(seed);$('tlist').hidden=true;const v=+new URLSearchParams(location.search).get('v');if(v&&v!==GENV)toast('This link was made with another version of the table maker: the table may look different',6000);
  try{history.replaceState(null,'',location.pathname+'?make='+encodeURIComponent(seed)+'&v='+GENV)}catch(_){}lastErr='';await openTableFile(new File(['JSGEN\n'+seed+'\n'],seed+'.vpgen',{lastModified:1}))}
// the built-in show table
async function openLab(){$('tlist').hidden=true;try{history.replaceState(null,'',location.pathname)}catch(_){}lastErr='';await openTableFile(new File(['JSGEN\n$lab\n'],'JS Storm Lab.vpgen',{lastModified:1}))}
function madeNote(){const g=TABLE.gen;if(!g||g.lab)return;try{localStorage.setItem(MADE,JSON.stringify([{s:g.seed,n:TABLE.name}].concat(madeList().filter(m=>m.s!==g.seed)).slice(0,40)))}catch(_){}toast(TABLE.name+' · seed '+g.seed+' – to share it: Table, Random tables, Share',5000)}
// the address a friend can open: this page if it is on a web site, else the game's home on the web
const shareUrl=s=>(/^https:/.test(location.protocol)&&!/^(localhost|127\.|192\.168\.|10\.)/.test(location.hostname)?location.origin+location.pathname:'https://gigajunky.github.io/ai/VisualPinballJS.html')+'?make='+encodeURIComponent(s)+'&v='+GENV;
async function shareTable(s,n){const u=shareUrl(s),t='Play my pinball table "'+n+'" (seed '+s+')';
  if(isTouch&&navigator.share)try{await navigator.share({title:n,text:t,url:u});return}catch(e){if(e&&e.name==='AbortError')return}
  try{await navigator.clipboard.writeText(u);toast('Link copied: '+u,6000)}catch(_){const a=document.createElement('textarea');a.value=u;a.style.cssText='position:fixed;opacity:0';document.body.append(a);a.select();let ok=false;try{ok=document.execCommand('copy')}catch(_){}a.remove();toast((ok?'Link copied: ':'The link: ')+u,9000)}}
// a table on the server that this browser has converted before opens without downloading it again (if the file there has not changed, or the server can't be reached)
const SRV='vpjs-srv',srvIdx=()=>{try{return JSON.parse(localStorage.getItem(SRV)||'{}')||{}}catch(_){return {}}};
// a big file in pieces, five at a time: much faster than in one go (323 MB from the same computer: 10 s before, 1 s now). A piece that fails is asked for once more; null: this server can't do it, so the usual way
async function fetchParts(u,size,lm,on){const C=12582912,n=Math.ceil(size/C),out=new Array(n);let next=0,got=0;const one=async i=>{const a=i*C,b=Math.min(size,a+C)-1,r=await fetch(u,{headers:{Range:'bytes='+a+'-'+b},cache:'no-store',signal:LOAD.ac.signal});if(r.status!==206||(r.headers.get('last-modified')||'')!==lm){try{r.body.cancel()}catch(_){}throw new Error('no pieces')}const p=await r.blob();if(p.size!==b-a+1)throw new Error('a piece is short');return p};
  const run=async()=>{while(next<n){const i=next++;let p;try{p=await one(i)}catch(e){if(LOAD.stop||e.message==='no pieces')throw e;p=await one(i)}out[i]=p;got+=p.size;on(got/size)}};
  try{await Promise.all([0,1,2,3,4].map(run));return new Blob(out)}catch(e){if(LOAD.stop)throw e;console.log('download in pieces: '+e.message);next=n;return null}}
async function openFromServer(t){$('tlist').hidden=true;loadBegin(t.n);const prevLast=lastDB('readonly',st=>st.get('last')).catch(()=>null);
  try{lastErr='';if(new URLSearchParams(location.search).get('table')||/[?&](comet\b|make=)/i.test(location.search))history.replaceState(null,'',location.pathname);  /* so a reload opens this table again, not the one in the address */
    let head=null,done=false;let m=srvIdx()[t.u];if(m&&/\.vpjs(\.zip)?$/i.test(t.n)&&m.nm!==t.n&&!/ \+ /.test(m.nm))m=null;/* before 1.13.0 a mod was remembered as the table it is for */try{const c=new AbortController(),h=setTimeout(()=>c.abort(),6000),r=await fetch(t.u,{method:'HEAD',cache:'no-store',signal:c.signal});clearTimeout(h);if(r.ok)head={size:+r.headers.get('content-length')||0,lm:r.headers.get('last-modified')||'',parts:/bytes/.test(r.headers.get('accept-ranges')||'')&&!r.headers.get('content-encoding')}}catch(_){}loadChk();
    if(m&&(!head||(head.lm===m.lm&&head.size===m.size))){try{localStorage.setItem('vpjs-opening',t.n)}catch(_){}lastDB('readwrite',st=>st.put({name:t.n,url:t.u},'last')).catch(()=>{});
      const w=await verServer(t),id=w?{...m,...w}:m;loadChk();CURBLOB={size:0};CURMD5=null;PROB.clear();done=await openKept(await packKey(id.nm,id.isize,id.time),id.nm);
      if(done&&w){const o=srvIdx();o[t.u]=id;try{localStorage.setItem(SRV,JSON.stringify(o))}catch(_){}}}
    if(!done){loadChk();loadText('Downloading …');LOAD.ac=new AbortController();const say=(k,all)=>loadText('Downloading '+(all/1048576).toFixed(0)+' MB: '+Math.min(100,Math.round(k*100))+'%');let pb=null;if(head&&head.parts&&head.lm&&head.size>3e7){say(0,head.size);pb=await fetchParts(t.u,head.size,head.lm,k=>say(k,head.size))}
      const r=pb?{ok:true,headers:{get:k=>k==='content-length'?String(head.size):k==='last-modified'?head.lm:null},blob:async()=>pb}:await fetch(t.u,{signal:LOAD.ac.signal});if(!r.ok)throw new Error(r.status+' '+r.statusText);
      const all=+r.headers.get('content-length')||t.size||0;let n=0,at=0,b;
      if(r.body&&typeof TransformStream!=='undefined')b=await new Response(r.body.pipeThrough(new TransformStream({transform(c,k){n+=c.byteLength;const now=performance.now();if(all&&now-at>150){at=now;loadText('Downloading '+(all/1048576).toFixed(0)+' MB: '+Math.min(100,Math.round(n/all*100))+'%')}k.enqueue(c)}}))).blob();else b=await r.blob();LOAD.ac=null;loadChk();
      const lm=r.headers.get('last-modified')||'';await openTableFile(new File([b],t.n,{lastModified:Date.parse(lm)||0}),t.u);
      if(LOAD.id&&!lastErr&&!LOAD.stop){const o=srvIdx();o[t.u]={...LOAD.id,size:+r.headers.get('content-length')||0,lm};try{localStorage.setItem(SRV,JSON.stringify(o))}catch(_){}}}
    if(lastErr)TLIST.notes[t.n]=lastErr.slice(0,300);else delete TLIST.notes[t.n];try{localStorage.setItem('vpjs-tablenotes',JSON.stringify(TLIST.notes))}catch(_){}
  }catch(e){loadEnd();if(LOAD.stop){lastBack(prevLast,t.n);loadBack()}else showErr('Could not load '+t.n+': '+e.message)}finally{loadEnd()}}
TLIST.ready=tlRead();TLIST.ready.then(()=>setTimeout(()=>bzLook().catch(()=>{}),2500));
$('bTable').onclick=()=>{optsShow(false);$('tlist').hidden=false;if(TABLE.gen&&!TABLE.gen.lab)tab='r';$('tlFind').value='';const top=TLIST.top||0,r=$('tlist').querySelector('.rows');tableRows();r.scrollTop=top;r.onscroll=()=>{if(!$('tlFind').value&&!tfAny()&&tab==='v'&&!$('tlist').hidden&&r.childElementCount>3)TLIST.top=r.scrollTop};if(!isTouch)$('tlFind').focus();tlRead().then(()=>{if(tlAll()){if(!$('tlist').hidden){const y=r.scrollTop;tableRows();r.scrollTop=y}}})};
{const re=()=>{tableRows();$('tlist').querySelector('.rows').scrollTop=0};$('tfFav').onclick=()=>{TF.fav=!TF.fav;re()};$('tfNew').onclick=()=>{TF.neu=!TF.neu;re()};$('tfMore').onclick=()=>{PREF.tfOpen=!PREF.tfOpen;savePref();tfBar(statByFile())};$('tfClr').onclick=()=>{tfClear();re()};
  for(const [id,k] of [['tfSt','st'],['tfVp','vp'],['tfKind','kind'],['tfWhen','when'],['tfSort','sort']])$(id).onchange=e=>{TF[k]=e.target.value;if(k==='sort'){PREF.tsort=TF.sort;savePref()}re()}}
// the table editor is a page of its own beside the game; it opens the table that is on now, if it can get at it
$('tlEd').onclick=async()=>{const p='VisualPinballJS-Editor.html',g=TABLE.gen,n=menuFile(),q=g&&!g.edited?'?seed='+encodeURIComponent(g.lab?'$lab':g.seed):!TABLE.comet&&n&&TLIST.items&&TLIST.items.some(t=>t.n===n)?'?open='+encodeURIComponent(n):'';const w=window.open(p+q,'_blank');if(!w){location.href=p+q;return}
  if(/^http/.test(location.protocol))try{const r=await fetch(p,{method:'HEAD'});if(!r.ok){w.close();toast('The editor is not here yet: put VisualPinballJS-Editor.html in the same folder as the game',7000)}}catch(_){}};
$('tabV').onclick=()=>setTab('v');$('tabR').onclick=()=>setTab('r');$('tlFind').oninput=tableRows;$('tlFind').addEventListener('keydown',e=>{if(e.key==='Enter'&&tab==='r'){e.preventDefault();const v=$('tlFind').value||undefined;askThen(()=>makeTable(v))}});$('tlFile').onclick=()=>{$('tlist').hidden=true;chooseFile()};$('tlDir').onclick=chooseDir;$('tlClose').onclick=()=>{$('tlist').hidden=true};
for(const k of ['keydown','keyup'])$('tlist').addEventListener(k,e=>{e.stopPropagation();if(k==='keydown'&&e.key==='Escape')$('tlist').hidden=true});  /* typing here must not work the flippers */
// Storage: what the game keeps in this browser, and deleting it
const CIDX='vpjs-cacheidx',cidx=()=>{try{return JSON.parse(localStorage.getItem(CIDX)||'{}')||{}}catch(_){return {}}},cidxSave=o=>{try{localStorage.setItem(CIDX,JSON.stringify(o))}catch(_){}};
const packSize=p=>p&&p.blob?p.blob.size:((p&&p.files)||[]).reduce((a,f)=>a+(f.data?f.data.length:0),0);
async function cacheDrop(keys){for(const k of keys)await cacheDB('readwrite',st=>st.delete(k));const o=cidx();for(const k of keys)delete o[k];cidxSave(o)}
// a table made by an older converter is never opened again, so it only takes up room; and at most `room` tables are kept, the one opened longest ago goes first
async function cacheTidy(room){const keys=(await cacheDB('readonly',st=>st.getAllKeys()))||[],o=cidx(),old=keys.filter(k=>String(k).split('|')[3]!==CONVERTER),cur=keys.filter(k=>!old.includes(k)).sort((a,b)=>((o[a]||{}).used||0)-((o[b]||{}).used||0));
  const go=old.concat(cur.slice(0,Math.max(0,cur.length-room)));if(go.length)await cacheDrop(go)}
function cacheUsed(key,pack,md5){const o=cidx();o[key]={size:packSize(pack),used:Date.now()};if(md5||(md5=(cidx()[key]||{}).md5))o[key].md5=md5;cidxSave(o)}
const mb=n=>n>=1073741824?(n/1073741824).toFixed(2)+' GB':n>=104857.6?(n/1048576).toFixed(n<1e7?1:0)+' MB':n>=1024?Math.round(n/1024)+' KB':n+' bytes';
const lsKeys=re=>{const a=[];try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(re.test(k))a.push(k)}}catch(_){}return a},lsSize=a=>a.reduce((n,k)=>n+2*(k.length+(localStorage.getItem(k)||'').length),0),lsDrop=a=>{for(const k of a)try{localStorage.removeItem(k)}catch(_){}};
const LS_SCORES=/^pinjs-(val-|hi$)/,LS_NOTES=/^vpjs-(tablestats|tablenotes)$/,LS_ALL=/^(pinjs|vpjs)-/;
let storeRun=0;
async function storePanel(){const run=++storeRun,el=$('store'),box=el.querySelector('.rows'),sum=el.querySelector('.sum');sum.textContent='Adding it up …';
  const list=[],o=cidx();let keys=[];try{keys=(await cacheDB('readonly',st=>st.getAllKeys()))||[]}catch(_){}
  for(const k of keys){let e=o[k];if(!e){let p=null;try{p=await cacheDB('readonly',st=>st.get(k))}catch(_){}e={size:packSize(p),used:(p&&p.made)||0};const n=cidx();n[k]=e;cidxSave(n)}list.push({k,...e})}
  list.sort((a,b)=>b.size-a.size);
  let last=null,help={};try{last=await lastDB('readonly',st=>st.get('last'))}catch(_){}try{help=(await toolDB('readonly',st=>st.get('helpers')))||{}}catch(_){}
  let est=null;try{est=await navigator.storage.estimate()}catch(_){}
  if(run!==storeRun||el.hidden)return;
  const scores=lsKeys(LS_SCORES),notes=lsKeys(LS_NOTES),nh=Object.keys(help).length,hs=Object.values(help).reduce((a,t)=>a+t.length,0),conv=list.reduce((a,e)=>a+e.size,0),total=conv+(last?last.size:0)+hs+lsSize(lsKeys(LS_ALL));
  sum.textContent='The game keeps about '+mb(total)+' here.'+(est&&est.quota?' The browser allows this web site up to '+mb(est.quota)+'.':'');
  box.textContent='';
  const row=(name,small,size,act,sub,label)=>{const r=document.createElement('div'),n=document.createElement('div'),z=document.createElement('span');r.className='r'+(sub?' sub':'');n.className='n';n.textContent=name;if(small){const s=document.createElement('small');s.textContent=small;n.append(s)}z.className='z';z.textContent=size;r.append(n,z);
    if(act){const b=document.createElement('button');b.textContent=label||'Delete';b.setAttribute('aria-label',(label||'Delete')+': '+name);let arm=0;b.onclick=async()=>{if(!arm){arm=setTimeout(()=>{arm=0;b.className='';b.textContent=label||'Delete'},4000);b.className='arm';b.textContent='Sure?';return}
      clearTimeout(arm);b.disabled=true;b.textContent='…';try{await act()}catch(e){showErr('Could not delete it: '+e.message)}storePanel()};r.append(b)}box.append(r)};
  row('Converted tables ('+list.length+')','So a table opens at once the next time. Deleted ones convert again when you open them. At most 10 are kept.',mb(conv),list.length?()=>cacheDrop(list.map(e=>e.k)):null,false,'Delete all');
  for(const e of list)row(String(e.k).split('|')[0],e.used?'opened '+new Date(e.used).toLocaleDateString():'',mb(e.size),()=>cacheDrop([e.k]),true);
  row('Last table opened',last?last.name+' – opens again when you reload the page':'none',last&&last.size?mb(last.size):'',last?()=>lastDB('readwrite',st=>st.delete('last')):null);
  row('Helper scripts',nh?nh+' scripts from your Scripts folder':'none remembered'+(/\(/.test($('bScripts').textContent)?' (found next to the game instead)':''),nh?mb(hs):'',nh?async()=>{await toolDB('readwrite',st=>st.delete('helpers'));await showScripts()}:null);
  {const nf=Object.keys(MYF.files).length;row('Remembered files and folder',(nf||MYF.dir?[nf?nf+' table files':'',MYF.dir?'the folder “'+MYF.dir.name+'”':''].filter(Boolean).join(' and ')+', so they open without the file window':'none'),'',nf||MYF.dir?async()=>{await mySave('myfiles');await mySave('myfolder');Object.assign(MYF,{files:{},dir:null,list:[]});await tlRead()}:null)}
  row('High scores and table settings',scores.length?'JS Comet\'s high score and what the tables saved themselves. Can\'t be undone; the page reloads.':'none',scores.length?mb(lsSize(scores)):'',scores.length?()=>{lsDrop(lsKeys(LS_SCORES));location.reload()}:null);
  row('Play counts and table status',notes.length?'Shown in Table info and the table list':'none',notes.length?mb(lsSize(notes)):'',notes.length?()=>{STATS={};TLIST.notes={};lsDrop(lsKeys(LS_NOTES))}:null);
  row('Everything','All of the above and your options (view, sound, quality …). Can\'t be undone; the page starts again with JS Comet.',mb(total),async()=>{await cacheDB('readwrite',st=>st.clear());await lastDB('readwrite',st=>st.clear());await toolDB('readwrite',st=>st.clear());STATS={};lsDrop(lsKeys(LS_ALL));location.href=location.pathname+'?comet'},false,'Delete all')}
$('bStore').onclick=()=>{const el=$('store');el.hidden=!el.hidden;if(!el.hidden)storePanel()};$('stClose').onclick=()=>{$('store').hidden=true};
for(const k of ['keydown','keyup'])$('store').addEventListener(k,e=>{e.stopPropagation();if(k==='keydown'&&e.key==='Escape')$('store').hidden=true});
$('bScripts').onclick=()=>$('fScripts').click();
$('fScripts').onchange=async e=>{const F=[...e.target.files],m={};e.target.value='';for(const f of F)if(/\.vbs$/i.test(f.name))m[f.name.toLowerCase()]=await f.text();await scriptsGiven(m,true)};
$('fScrZip').onchange=async e=>{const f=e.target.files[0],m={};e.target.value='';if(!f)return;try{const z=await ZIP.open(f);for(const x of z.names())if(/\.vbs$/i.test(x))m[x.split('/').pop().toLowerCase()]=new TextDecoder('windows-1252').decode(await z.bytes(x))}catch(_){}await scriptsGiven(m,false)};
// helper scripts chosen by the player: remembered, and a table that was missing them starts again with them
async function scriptsGiven(m,dir){const n=Object.keys(m).length,bad=!n?(dir?'No .vbs files there – choose the Scripts folder inside your Visual Pinball folder':'There are no scripts in that .zip – choose the Visual Pinball download with “Minimal” in its name'):NEED.m&&!m['core.vbs']?'Visual Pinball\'s own scripts (core.vbs) are not in there':'';
  if(bad){if(NEED.on)$('ndE').textContent=bad+'.';else toast(bad,6000);return}
  let old={};if(!dir)try{old=(await toolDB('readonly',st=>st.get('helpers')))||{}}catch(_){}m={...old,...m};
  let kept=true;try{await toolDB('readwrite',st=>st.put(m,'helpers'))}catch(_){kept=false}if(!kept){toast('The browser could not keep the scripts: its storage is off or full',7000);return}
  toast(n+' helper scripts remembered');showScripts(m);needAgain()}
// the card for a table whose helper scripts are missing because Visual Pinball's scripts were never chosen
const NEED={m:null,J:null,f:null,key:null,on:false,seen:false,paused:false};
function needHide(){if(!NEED.on)return;NEED.on=false;G.paused=NEED.paused;$('need').hidden=true;if(document.activeElement&&$('need').contains(document.activeElement))document.activeElement.blur()}
function needTick(){if(NEED.m&&!LOAD.on&&TABLE.J!==NEED.J)NEED.m=null;if(!NEED.m||LOAD.on||XR.session){needHide();return}if(NEED.seen||NEED.on||ASK.on||!TABLE.ready)return;
  NEED.seen=NEED.on=true;NEED.paused=!!G.paused;G.paused=true;$('ndT').textContent=(TABLE.name||'This table')+' needs Visual Pinball\'s helper scripts';$('ndE').textContent='';$('need').hidden=false}
// the same table once more, now with the scripts: from the server, the file opened before, or its remembered file; never from the copy made without them
async function needAgain(){if(!NEED.m)return;const key=NEED.key,f=NEED.f;needHide();NEED.m=null;while(LOAD.on)await new Promise(r=>setTimeout(r,100));let l=null;try{l=await lastDB('readonly',st=>st.get('last'))}catch(_){}
  if(l&&l.url)await openFromServer({u:l.url,n:l.name});else if(f&&(!l||l.name===f.name))await openTableFile(f);else if(l&&l.name){await MYF.ready;const t=((await savedList())||[]).find(t=>t.n===l.name)||{n:l.name,local:true};await openSaved({...t,key:''})}else{toast('Now open the table again with the Table button',7000);return}
  if(!NEED.m&&!lastErr&&key)cacheDrop([key]).catch(()=>{})}
$('ndZip').onclick=()=>$('fScrZip').click();$('ndDir').onclick=()=>$('fScripts').click();$('ndLook').onclick=needHide;
for(const n of ['keydown','keyup'])addEventListener(n,ev=>{if(!NEED.on)return;if(n==='keydown'&&ev.key==='Escape')needHide();ev.stopImmediatePropagation()},true);  /* reading it must not work the table */
// the Scripts… button shows how many helper scripts the game has (remembered from your folder, or found next to the game)
async function showScripts(given){const h=given||await helperScripts(),n=Object.keys(h).length,b=$('bScripts');
  b.textContent=n?'Scripts ('+n+')':'Scripts…';
  b.title=n?n+' helper scripts ready: '+Object.keys(h).sort().join(', ')+'\nClick to choose a different Scripts folder.':'Choose your Visual Pinball Scripts folder (core.vbs, controller.vbs …) – many tables need it'}
setTimeout(()=>showScripts().catch(()=>{}),0);
$('fTable').onchange=e=>{const f=e.target.files[0];if(f)myReads(f).then(ok=>{if(ok)askThen(()=>openTableFile(f))});e.target.value=''};
addEventListener('dragover',e=>{e.preventDefault();if([...((e.dataTransfer||{}).types||[])].includes('Files')){e.dataTransfer.dropEffect='copy';dropSign(true)}});addEventListener('dragleave',e=>{if(!e.relatedTarget)dropSign(false)});
addEventListener('drop',e=>{e.preventDefault();dropSign(false);myDrop(e.dataTransfer)});
if(EDITP){addEventListener('message',e=>{if(e.source===parent&&e.data&&e.data.vpjsTest){if(TABLE.ready&&!LOAD.on)$('bTest').click();return}if(e.source!==parent||!e.data||!e.data.vpjsPlay||location.origin!=='null'&&location.protocol!=='file:'&&e.origin!==location.origin)return;if(e.data.base)e.data.vpjsPlay.$base=e.data.base;openTableFile(e.data.vpjsPlay).then(()=>parent.postMessage({vpjsOpened:1,err:lastErr||''},'*'))});setTimeout(()=>parent.postMessage({vpjsReady:VERSION},'*'),300)}
else{const q=new URLSearchParams(location.search).get('table'),mk=new URLSearchParams(location.search).get('make');if(mk!==null&&!q)setTimeout(()=>makeTable(mk),300);else if(!q&&!/[?&]comet\b/i.test(location.search))setTimeout(()=>lastDB('readonly',st=>st.get('last')).then(f=>{if(!f||!f.name){let bad=null;try{bad=localStorage.getItem('vpjs-opening')}catch(_){}if(typeof OffscreenCanvas!=='undefined'&&bad!=='JS Storm Lab.vpgen')openLab();else try{localStorage.removeItem('vpjs-opening')}catch(_){}return}if(f&&f.name){let bad=null;try{bad=localStorage.getItem('vpjs-opening')}catch(_){}if(bad===f.name){try{localStorage.removeItem('vpjs-opening')}catch(_){}console.log(f.name+' did not finish opening last time, so it was not opened again');toast(f.name+' did not finish opening last time, so it was not opened again');return}if(f.url)openFromServer({u:f.url,n:f.name});else if(f.key||f.h)openAgain(f,true);else{toast('Opening '+f.name+' again (add ?comet to the address for JS Comet)');openTableFile(f)}}}).catch(()=>{}),300);if(q)setTimeout(()=>fetch(q).then(r=>{if(!r.ok)throw new Error(r.status+' '+r.statusText);return r.blob().then(b=>({b,t:Date.parse(r.headers.get('last-modified')||'')||0}))}).then(({b,t})=>{const nm=decodeURIComponent(q.split('/').pop().split('?')[0]);return openTableFile(new File([b],nm,{lastModified:t}))}).catch(e=>showErr('Could not load '+q+': '+e.message)),300)}
// the mouse on a PC flies the camera too, from every view: hold a button and drag to look around, and meanwhile W A S D move and E / Q go up and down (they don't reach the table then);
// the wheel goes forward and back, Shift-drag or the middle button slides, a double-click puts the view back
const MFLY={on:false,k:{},v:[0,0,0],t:0,save:0};
const mouseKey=(e,down)=>{if(e.code==='KeyT'&&down&&MFLY.on&&!e.ctrlKey&&!e.metaKey){MFLY.k.KeyT=true;trkNext();return true}if(e.code==='KeyT'&&!down&&MFLY.k.KeyT){delete MFLY.k.KeyT;return true}if(!/^Key[WASDEQ]$/.test(e.code))return false;if(down){if(!MFLY.on||e.ctrlKey||e.metaKey)return false;MFLY.k[e.code]=true;return true}if(!MFLY.k[e.code])return false;delete MFLY.k[e.code];return true};
const mouseSave=()=>{clearTimeout(MFLY.save);MFLY.save=setTimeout(savePref,500)};
function mouseFly(){const now=performance.now(),d=Math.min(0.05,(now-(MFLY.t||now))/1000),K=MFLY.k,V=MFLY.v;MFLY.t=now;if(XR.session)return;const a=(p,n)=>(K[p]?1:0)-(K[n]?1:0),w=[a('KeyE','KeyQ')*0.5,a('KeyW','KeyS')*0.65,a('KeyD','KeyA')*0.55],k=1-Math.exp(-d/0.1);let go=false;
  for(let i=0;i<3;i++){V[i]+=(w[i]-V[i])*k;if(!w[i]&&Math.abs(V[i])<0.004)V[i]=0;if(V[i])go=true}if(go&&camCur){droneMove(0,V[0]*d,V[1]*d,V[2]*d,0);mouseSave()}}
{const cvs=cv;let drag=null;const end=()=>{drag=null;MFLY.on=false;MFLY.k={}};
 cvs.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||OPT.mflip&&e.button!==1)return;if(e.button===1)e.preventDefault();drag={x:e.clientX,y:e.clientY,pan:e.button===1||e.shiftKey,go:false};MFLY.on=true;cvs.setPointerCapture(e.pointerId)});
 cvs.addEventListener('pointermove',e=>{if(!drag||!camCur||XR.session)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.go){if(Math.hypot(dx,dy)<5)return;drag.go=true;PADS.drag=performance.now();  /* a click without moving changes nothing */
     if(!(PREF.mouseTip>1)){PREF.mouseTip=(PREF.mouseTip||0)+1;toast('While you hold the button: W A S D move, E / Q up and down. Wheel: forward and back. Double-click: view back',7000)}}
   drag.x=e.clientX;drag.y=e.clientY;if(drag.pan)droneMove(0,dy*0.0014,0,-dx*0.0014,0);else droneMove(dx*0.004,0,0,0,-dy*0.004);mouseSave()});
 for(const n of ['pointerup','pointercancel','lostpointercapture'])cvs.addEventListener(n,e=>{if(n!=='pointerup'||!e.buttons)end()});addEventListener('blur',end);cvs.addEventListener('contextmenu',e=>e.preventDefault());
 cvs.addEventListener('wheel',e=>{e.preventDefault();if(!camCur||XR.session)return;const q=eyeView(M4.persp(1,1,0.05,40),camCur.eye,camCur.tgt,camCur.up,0,0);if(!q.eye)return;const f=V3.norm(V3.sub(q.tgt,q.eye)),a=-clamp(e.deltaY*(e.deltaMode===1?33:1),-300,300)*0.0008;droneMove(0,f[1]*a,Math.sqrt(Math.max(0,1-f[1]*f[1]))*a,0,0);mouseSave()},{passive:false});
 cvs.addEventListener('dblclick',()=>{if(performance.now()-(PADS.tp||-1e4)<900)return;padHome()})}
$('bView').onclick=()=>stepView(1);
const SEATS={auto:'Seat: auto',sit:'Seat: sitting',stand:'Seat: standing'};
$('bSharp').onclick=()=>{OPT.sharp=OPT.sharp==='on'?'off':'on';optSave();sharpLabel();if(!XR.session)return;if(OPT.sharp==='off')SHARP.off('switched off');else{SHARP.on();if(XR.ar&&!SHARP.q)toast('The sharp menu starts the next time you enter AR',4000)}};
function seatLabel(){$('bSeat').textContent=SEATS[PREF.seat]||SEATS.auto}
$('bSeat').onclick=()=>{const k=Object.keys(SEATS);PREF.seat=k[(k.indexOf(PREF.seat)+1)%k.length];savePref();seatLabel();toast(SEATS[PREF.seat]+(XR.session?' – click a stick to apply':''));if(XR.session&&!XR.ar&&XR.lastPose)placeInFront(XR.lastPose)};
$('bQ').onclick=()=>{const k=Object.keys(QUAL).filter(q=>q!=='auto'||XR.session);PREF.quality=k[(k.indexOf(PREF.quality)+1)%k.length];PREF.qSet=true;savePref();qualLabel();resize();xrQuality()};
function qualLabel(){$('bQ').textContent='Quality: '+PREF.quality}
qualLabel();seatLabel();
$('bSnd').onclick=()=>{SND.init();setSound(!PREF.sound)};setSound(PREF.sound);
{const sc=()=>{$('bClear').textContent='Ramps: '+OPT.clear;$('bXray').textContent='X-ray ball: '+OPT.xray;$('bStk').textContent='Stuck-ball marker: '+(OPT.stuck||'on');$('bDmd').textContent='DMD: '+OPT.dmd;$('bDmc').textContent='DMD colors: '+(OPT.dmc||'on');$('bTilt').textContent='3D tilt: '+OPT.tilt;$('bHol').textContent='Holidays: '+(OPT.hol||'auto');$('bPup').textContent='Movies: '+pupOpt()};sc();$('bCrom').onclick=()=>ALTC.save();$('bDmc').onclick=()=>{OPT.dmc=OPT.dmc==='off'?'on':'off';optSave();sc();toast(SCR.color||OPT.dmc==='on'?'This counts from the next time a table is opened':'The display stays in one color from now on',4000)};$('bStk').onclick=()=>{OPT.stuck=OPT.stuck==='off'?'on':'off';optSave();sc()};$('bPup').onclick=()=>pupSet({on:'backglass only','backglass only':'off',off:'on'}[pupOpt()]);$('bHol').onclick=()=>{OPT.hol={auto:'christmas',christmas:'new year','new year':'off',off:'auto'}[OPT.hol||'auto']||'auto';optSave();sc()};$('bTilt').onclick=()=>{OPT.tilt={slight:'strong',strong:'off',off:'slight'}[OPT.tilt]||'slight';optSave();sc();gyroAsk(true)};$('bDmd').onclick=()=>{OPT.dmd={left:'right',right:'off',off:'left'}[OPT.dmd]||'left';optSave();sc()};
 const fp=()=>{$('bFps').textContent='FPS: '+(OPT.fps?'on':'off');$('fps').hidden=!OPT.fps};fp();$('bFps').onclick=()=>{OPT.fps=!OPT.fps;optSave();fp()};
 $('bClear').onclick=()=>{OPT.clear={auto:'clear',clear:'solid',solid:'auto'}[OPT.clear]||'auto';optSave();sc()};$('bXray').onclick=()=>{OPT.xray={auto:'on',on:'off',off:'auto'}[OPT.xray]||'auto';optSave();sc()}}
if(SITE){const h=$('hSite'),a=h.querySelector('a');h.hidden=false;a.href=SITE;a.textContent=SITE.replace(/^https?:\/\//,'')}
$('bHelp').onclick=()=>{$('help').hidden=!$('help').hidden};
// ☰ shows or hides the other buttons (remembered); it also shows the version
$('barVer').textContent=$('menuVer').textContent='v'+VERSION;
function optsShow(on){if(on)ALTC.btn();$('opts').hidden=!on;$('bOpts').setAttribute('aria-expanded',on);const tc=document.body.classList.contains('bytouch'),in_=$('opts').parentNode===$('bar');
  /* by touch the options unfold inside the menu, one panel for both; it scrolls so that they fill it */
  if(on&&tc&&!in_)$('bar').append($('opts'));else if(on&&!tc&&in_)$('bar').after($('opts'));
  if(on&&tc){toast('');$('opts').style.top=$('opts').style.maxHeight='';if($('bar').classList.contains('closed'))setMenu(true);requestAnimationFrame(()=>{$('bar').scrollTop+=$('bOpts').getBoundingClientRect().top-$('bar').getBoundingClientRect().top-54})}
  if(!on&&tc)$('bar').scrollTop=0;if(on&&!tc){const r=$('bar').getBoundingClientRect();$('opts').style.top=Math.min(r.bottom+8,innerHeight*0.5)+'px';$('opts').style.maxHeight='calc(100% - '+(Math.min(r.bottom+8,innerHeight*0.5)+12)+'px)'}}
$('bOpts').onclick=()=>optsShow($('opts').hidden);$('opClose').onclick=()=>optsShow(false);
// settings stay open to try several; tools that open something of their own, and a click beside it, close it
$('opts').addEventListener('click',e=>{const b=e.target.closest('button');if(b&&/^(bInfo|bTest|bDbg|bRep|bScripts|bStore|bFull)$/.test(b.id))optsShow(false)});
// a click or tap outside a window closes it, and does nothing else (it doesn't start a game or turn the view). Not the questions that need an answer, nor the test panel, which works with the table behind it
const OUTC={t:-1e9};
addEventListener('pointerdown',e=>{if(XR.session||LOAD.on)return;const at=s=>e.target.closest&&e.target.closest(s),w=pnRoot();
  if(w&&(/^(verp|how|store|help|tinfo|tlist|ngame|keys|deck)$/.test(w.id)||w===PCHK.el)&&!w.contains(e.target)&&!at('#bar,#opts,#padHint')){e.preventDefault();e.stopImmediatePropagation();if(w.id==='how')howClose();else pnShut(w);OUTC.t=performance.now();return}
  if(!$('opts').hidden&&!at('#opts,#bOpts')&&!($('opts').parentNode===$('bar')&&at('#bar')))optsShow(false)},true);
for(const t of ['mousedown','mouseup','click','dblclick','touchstart','touchend','pointerup'])addEventListener(t,e=>{if(performance.now()-OUTC.t>(t==='touchstart'||t==='mousedown'?250:700))return;if(t==='click'||t==='touchend')OUTC.t=-1e9;if(e.cancelable)e.preventDefault();e.stopImmediatePropagation()},{capture:true,passive:false});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('opts').hidden)optsShow(false)});
// buttons never keep the keyboard: a click does not leave them focused, and Enter / Space always go to the game
// (a focused button would be pressed again by the plunger key, even with the bar hidden)
for(const el of [$('bar'),$('opts'),$('err'),$('touch')])el.addEventListener('mousedown',e=>{if(e.target.closest('button'))e.preventDefault()});
for(const t of ['keydown','keyup'])addEventListener(t,e=>{const a=document.activeElement;if(a&&a!==document.body&&(a.tagName==='BUTTON'||a.tagName==='INPUT')&&['Enter','NumpadEnter','Space'].includes(e.code)&&$('help').hidden){e.preventDefault();a.blur()}},true);
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button');if(b)setTimeout(()=>b.blur(),0)},true);
// hide the mouse pointer while playing: at a key press, or after 2.5 s without moving; it comes back when the mouse moves
{let t=0;const hide=()=>{if($('help').hidden)document.body.classList.add('nocur')};
  addEventListener('mousemove',()=>{document.body.classList.remove('nocur');clearTimeout(t);t=setTimeout(hide,2500)});
  addEventListener('keydown',e=>{if(!/^F\d/.test(e.code)){hide();if($('help').hidden)document.body.classList.add('playing')}});t=setTimeout(hide,2500)}
// the button bar: hidden while playing, shown when the mouse comes to the top-right corner (also when the ☰ menu is closed)
addEventListener('mousemove',e=>{const r=$('bar').getBoundingClientRect(),near=e.clientY<Math.max(70,r.bottom+30)&&e.clientX>Math.min(innerWidth-160,r.left-40);
  $('bar').classList.toggle('peek',near&&!document.body.classList.contains('bytouch')/* a tap sends a mouse move too: the menu came up by itself and went away at the next tap */&&(PREF.menu===false||document.body.classList.contains('playing')));if(near)document.body.classList.remove('playing')});
function setMenu(open){if(!open&&!$('opts').hidden&&$('opts').parentNode===$('bar'))optsShow(false);PREF.menu=open;savePref();$('bar').classList.toggle('closed',!open)}
$('bMenu').onclick=()=>setMenu(PREF.menu===false);setMenu(PREF.menu!==false);
$('bBall').onclick=()=>rescueBall();$('bDbg').onclick=()=>{copyText(debugInfo());cenDebug()};$('bInfo').onclick=()=>{if($('tinfo'))$('tinfo').remove();else tableInfo()};
// ---------------------------------------------------------------- How to play: the rules, cards and flyers that came with a table
// They are read from the table's own download or from the table itself, on this device only, when the button is pressed
const HOW={urls:[],was:false,n:0};
const docGood=n=>{const b=n.split('/').pop();if(/(^|\/)(__MACOSX|b2s|dmd|music|sounds?|roms?|nvram)\//i.test(n)||/change.?log|install|desktop|b2s|backglass|pup|tables \+ roms|shadow|clipboard|screenshot/i.test(b))return false;return /\.(pdf|docx|hta|txt|rtf)$/i.test(b)||/\.(png|jpe?g|gif|webp|bmp)$/i.test(b)&&/card|flyer|rule|instruct|manual/i.test(n)};
// a file on the server, read in pieces: only the pages asked for are fetched, not the whole 200 MB download
async function lazyFile(u){const h=await fetch(u,{headers:{Range:'bytes=0-0'}}),m=/\/(\d+)$/.exec(h.headers.get('content-range')||'');if(h.status!==206||!m){const r=h.ok&&h.status===200?h:await fetch(u);return r.blob()}
  const get=(a,b)=>fetch(u,{headers:{Range:'bytes='+a+'-'+(b-1)}}),size=+m[1];return {size,slice:(a,b=size)=>({arrayBuffer:async()=>b<=a?new ArrayBuffer(0):(await get(a,Math.min(b,size))).arrayBuffer(),stream(){const t=new TransformStream();get(a,Math.min(b,size)).then(r=>r.body.pipeTo(t.writable)).catch(e=>t.writable.abort(e).catch(()=>{}));return t.readable}})}}
async function docList(){const J=TABLE.J||{},F=J.from||{},out=[],seen=new Set(),add=(n,z)=>{const b=n.split('/').pop(),k=(b+'|'+n.split('/').slice(-2,-1)).toLowerCase();if(seen.has(k))return;seen.add(k);out.push({n,b,get:()=>z.bytes(n)})};
  const Z=TABLE.z;if(Z&&Z.names)for(const n of Z.names())if(/^docs\//.test(n))add(n,Z);
  const t=!out.length&&F.download&&TLIST.items&&TLIST.items.find(t=>t.n===F.download);if(t&&/\.zip($|\?)/i.test(t.u))try{const z=await ZIP.open(await lazyFile(t.u));for(const n of z.names())if(!n.endsWith('/')&&docGood(n))add(n,z)}catch(e){console.log('How to play: '+e.message)}
  if(Z&&Z.names)for(const n of Z.names())if(/^images\//.test(n)&&/instruct|inst_?card|rule.?card|(^|[^a-z])card/i.test(n)&&!/score|_nrm|normal|shadow|flash|bump/i.test(n))add(n,Z);return out}
const docKind=d=>/\.pdf$/i.test(d.b)?'pdf':/\.(png|jpe?g|gif|webp|bmp)$/i.test(d.b)?'img':'text';
const docName=(d,all)=>{const p=d.n.split('/'),dir=(p[p.length-2]||'').replace(/[_-]+/g,' ').trim(),q=/flyer/i.test(d.n)&&/^(front|back|inside ?\d*)$/i.test(dir)?'Flyer: '+dir.toLowerCase().replace(/(\d)/,' $1'):/instruction cards?/i.test(dir)?'Instruction card':'';let b=d.b.replace(/\.\w+$/,'').replace(/[_]+/g,' ').replace(/\s*\[[^\]]*\]/g,'').trim();if(/^images\//.test(d.n))b='Card: '+b;const s=q||b;return all.filter(o=>o!==d&&(o.t||'')===s).length?s+' ('+d.b.split('.').pop()+')':s};
const txt=u=>{try{return new TextDecoder('utf-8',{fatal:true}).decode(u)}catch(_){return new TextDecoder('windows-1252').decode(u)}},escH=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// the simple marks some authors use in the rules they put in a table: # titles, **bold**, * lists, ![picture](name)
function rulesHtml(src){const L=String(src).replace(/\r\n?/g,'\n').split('\n'),out=[];let ul=0,para=[];const marks=/^\s*#{1,4} |\*\*[^*]+\*\*|^\s*[*-] /m.test(src),inl=t=>escH(t).replace(/!\[([^\]]*)\]\(([^)\s]+)[^)]*\)/g,(m,a,n)=>'<img alt="'+a+'" data-pic="'+n+'">').replace(/\[([^\]]+)\]\((https?:[^)\s]+)[^)]*\)/g,'<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>').replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/(^|[\s(])\*([^*\s][^*]*)\*/g,'$1<i>$2</i>');
  if(!marks)return '<div class="pre">'+escH(src).replace(/https?:\/\/[^\s<>"]+/g,u=>'<a href="'+u+'" target="_blank" rel="noopener noreferrer">'+u+'</a>')+'</div>';
  const flush=()=>{if(para.length){out.push('<p>'+para.join('<br>')+'</p>');para=[]}},end=n=>{while(ul>n){out.push('</ul>');ul--}};
  for(const l of L){let m;if(!l.trim()){flush();continue}if((m=/^\s*(#{1,4})\s+(.*)$/.exec(l))){flush();end(0);out.push(m[1].length<2?'<h2>'+inl(m[2])+'</h2>':'<h3>'+inl(m[2])+'</h3>');continue}
    if(/^\s*([-*_])(\s*\1){2,}\s*$/.test(l)){flush();end(0);out.push('<hr>');continue}if((m=/^(\s*)[*+-]\s+(.*)$/.exec(l))){flush();const d=Math.min(3,1+(m[1].replace(/\t/g,'  ').length>>1));end(d);while(ul<d){out.push('<ul>');ul++}out.push('<li>'+inl(m[2])+'</li>');continue}end(0);para.push(inl(l))}flush();end(0);return out.join('')}
// a web page or a Word file, as plain titles, paragraphs, lists and tables: nothing in it can run
function cleanNode(n){const OK=/^(P|H[1-6]|UL|OL|LI|B|STRONG|I|EM|U|BR|TABLE|TBODY|THEAD|TR|TD|TH|PRE|HR|BLOCKQUOTE|DL|DT|DD)$/,f=document.createDocumentFragment();for(const c of n.childNodes){if(c.nodeType===3){f.append(c.textContent);continue}if(c.nodeType!==1||/^(SCRIPT|STYLE|HEAD|TITLE|OBJECT|IFRAME|EMBED|SELECT|INPUT|BUTTON|TEXTAREA|NOSCRIPT)$/i.test(c.tagName))continue;const T=c.tagName.toUpperCase();if(OK.test(T)){const e=document.createElement(/^H1$/.test(T)?'h2':/^H[2-6]$/.test(T)?'h3':T);e.append(cleanNode(c));f.append(e)}else if(T==='DIV'||T==='CENTER'){const e=document.createElement('div');e.append(cleanNode(c));f.append(e)}else f.append(cleanNode(c))}return f}
async function docText(d,u){const e=document.createElement('div');if(/\.docx$/i.test(d.b)){const z=await ZIP.open(new Blob([u])),x=new DOMParser().parseFromString(new TextDecoder().decode(await z.bytes('word/document.xml')),'text/xml'),N='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
    for(const p of x.getElementsByTagNameNS(N,'p')){let t='',bold=0,len=0;for(const r of p.getElementsByTagNameNS(N,'r')){let q='';for(const c of r.childNodes)q+=c.localName==='t'?c.textContent:c.localName==='br'?'\n':c.localName==='tab'?'  ':'';t+=q;const b=r.getElementsByTagNameNS(N,'b')[0];if(b&&b.getAttributeNS(N,'val')!=='0')bold+=q.length;len+=q.length}if(!t.trim())continue;const st=p.getElementsByTagNameNS(N,'pStyle')[0],h=st&&/heading|title/i.test(st.getAttributeNS(N,'val')||'')||len<80&&bold===len,li=p.getElementsByTagNameNS(N,'numPr').length,q=document.createElement(h?'h3':'p');q.className='pre';q.textContent=(li&&!h?'• ':'')+t;e.append(q)}return e}
  const t=txt(u);if(/\.hta$/i.test(d.b)||/^\s*<(!doctype|html)/i.test(t)){e.append(cleanNode(new DOMParser().parseFromString(t,'text/html').body));if(e.textContent.trim().length>40)return e;e.textContent=''}
  if(/\.rtf$/i.test(d.b)){e.className='pre';e.textContent=t.replace(/\{\\(\*|fonttbl|colortbl|stylesheet|info)[^{}]*(\{[^{}]*\}[^{}]*)*\}/g,'').replace(/\\'([0-9a-f]{2})/gi,(m,h)=>String.fromCharCode(parseInt(h,16))).replace(/\\(par|line)\b ?/g,'\n').replace(/\\[a-z]+-?\d* ?|[{}]/gi,'').trim();return e}e.innerHTML=rulesHtml(t);return e}
function howClose(){if($('how').hidden)return;$('how').hidden=true;$('hwB').textContent='';for(const u of HOW.urls)URL.revokeObjectURL(u);HOW.urls=[];HOW.n++;G.paused=HOW.was}
async function howShow(d){const B=$('hwB'),my=++HOW.n;$('hwBack').hidden=false;$('hwT').textContent=d.t||d.b;B.textContent='Opening …';B.scrollTop=0;try{const u=await d.get();if(my!==HOW.n)return;if(!u)throw new Error('the file could not be read');const k=docKind(d);if(k==='text'){const e=await docText(d,u);if(my!==HOW.n)return;B.textContent='';B.append(e);return}
    const x=d.b.split('.').pop().toLowerCase(),url=URL.createObjectURL(new Blob([u],{type:k==='pdf'?'application/pdf':'image/'+(x==='jpg'?'jpeg':x)}));HOW.urls.push(url);B.textContent='';if(k==='img'){const i=new Image();i.alt=d.t||d.b;i.src=url;B.append(i);return}
    if(navigator.pdfViewerEnabled&&!isTouch){const f=document.createElement('iframe');f.title=d.t||d.b;f.src=url;B.append(f)}else{const p=document.createElement('p'),a=document.createElement('a');a.href=url;a.target='_blank';a.download=d.b;a.textContent='Open '+d.b;p.append('This device opens the manual in its own PDF app: ',a);B.append(p)}}catch(e){if(my===HOW.n)B.textContent='Could not open '+d.b+': '+e.message}}
async function howToPlay(){const W=$('how'),B=$('hwB');if(W.hidden){HOW.was=!!G.paused;G.paused=true;W.hidden=false}const my=++HOW.n,J=TABLE.J||{},I=(J.from&&J.from.info)||{},name=TABLE.name||'JS Comet';$('hwBack').hidden=true;$('hwT').textContent='How to play: '+name;B.scrollTop=0;B.focus();
  const sec=(h,html)=>'<h2>'+h+'</h2>'+html,vp=!!TABLE.vpx,keys=isTouch&&document.body.classList.contains('touch')?'Tap the left or right side for the flippers, hold <b>Launch</b> for the plunger, and use the round arrow for a new game.':(vp?'<kbd>5</kbd> coin, <kbd>1</kbd> start, ':'<kbd>1</kbd> start, ')+'hold <kbd>Enter</kbd> for the plunger, <kbd>Shift</kbd> left and right for the flippers, <kbd>Space</kbd> to nudge. The <b>?</b> button lists all keys.';
  const own=TABLE.comet?'<p>'+[...document.querySelectorAll('#help>div')][0].innerHTML+'</p>':'',rules=String(I.TableRules||'').trim(),about=String(I.TableDescription||'').trim();let look='';if(TABLE.look)look='<p>This table opens only to look at, with free play: its real rules are in a machine we can\'t run yet, so the rules below won\'t count.</p>';
  B.innerHTML='<p>'+keys+'</p>'+look+own+'<div id="hwF"><p><small>Looking for rule sheets and cards …</small></p></div>'+(rules?sec('Rules',rulesHtml(rules)):'')+(about?sec('From the author',rulesHtml(about)):'');
  for(const im of B.querySelectorAll('img[data-pic]')){const k=im.dataset.pic.toLowerCase().replace(/[^a-z0-9]/g,''),n=TABLE.z&&TABLE.z.names&&TABLE.z.names().find(n=>/^images\//.test(n)&&n.split('/').pop().replace(/\.\w+$/,'').toLowerCase().replace(/[^a-z0-9]/g,'')===k);if(!n){im.remove();continue}TABLE.z.blobOf(n).then(b=>{if(my!==HOW.n||!b)return;const u=URL.createObjectURL(b);HOW.urls.push(u);im.src=u}).catch(()=>im.remove())}
  const D=vp&&!TABLE.gen?await docList():[];if(my!==HOW.n)return;const F=$('hwF');F.textContent='';for(const d of D)d.t=docName(d,D);for(const d of D)d.t=docName(d,D);
  if(D.length){const o={text:0,pdf:0,img:1};D.sort((a,b)=>o[docKind(a)]-o[docKind(b)]||(docKind(a)==='img'?a.t.localeCompare(b.t,undefined,{numeric:true}):b.t.localeCompare(a.t,undefined,{numeric:true})));const h=document.createElement('h2');h.textContent='That came with the table';const g=document.createElement('div');g.className='files';for(const d of D.slice(0,40)){const b=document.createElement('button');b.textContent=d.t;b.title=d.b;b.onclick=()=>howShow(d);g.append(b)}F.append(h,g)}
  if(vp&&!TABLE.gen){const p=document.createElement('p'),a=document.createElement('a');a.href='https://duckduckgo.com/?q='+encodeURIComponent(String((J.from&&(J.from.download||J.from.file))||name).replace(/\.(zip|vp(?:[xt]|js))$/i,'').replace(/[_]+/g,' ').replace(/\s*[([].*$/,'').replace(/[\s-]+v?\d+(\.\d+)+.*$/i,'').replace(/^(.+), (The|A)$/i,'$2 $1').trim()+' pinball rules');a.target='_blank';a.rel='noopener noreferrer';a.textContent='Search the web for its rules';p.append(!D.length&&!rules?'This table came without a rule sheet. ':'',a);(D.length||rules?B:F).append(p)}}
$('bHow').onclick=()=>{if($('how').hidden)howToPlay();else howClose()};$('hwX').onclick=howClose;$('hwBack').onclick=howToPlay;
addEventListener('keydown',e=>{if($('how').hidden)return;if(e.key==='Escape'){e.preventDefault();howClose()}e.stopImmediatePropagation()},true);addEventListener('keyup',e=>{if(!$('how').hidden)e.stopImmediatePropagation()},true);  /* reading must not work the flippers */

// the status card: before the next table opens, asks whether the one just played works, unless it is known to (once for each version of the game)
const ASK={k:null,on:false,was:'',note:'',secs:0,go:null,paused:false};
// called with what opens the next table: asks first about the one on screen, if it was played and is not known to work, then goes on
function askThen(go){const e=statCur();if(NEED.m||XR.session||LOAD.on||!e||!TABLE.vpx||TABLE.gen||TABLE.look||ASK.k!==statKey()||e.askV===VERSION||(e.secs||0)-ASK.secs<15||(ASK.was==='Plays'&&e.play==='Plays')||(!ASK.was&&!ASK.note&&e.play==='Plays')){go();return}
  optsShow(false);$('tlist').hidden=true;ngShow(false);ASK.go=go;if(!ASK.on)ASK.paused=!!G.paused;ASK.on=true;G.paused=true;
  const said=ASK.was==='Broken'?'It was marked “Broken”':ASK.was==='Partly'?'It was marked “Partly”':ASK.note?'It had a note':'It has no mark yet',n=ASK.note.replace(/^\(auto\)\s*/,'').trim();
  $('asT').textContent='Before the next table: does '+(TABLE.name||'this one')+' work?';$('asN').textContent=said+(n?': '+n:'')+'.';$('asB').hidden=false;$('asW').hidden=true;$('ask').hidden=false}
function askHide(){if(ASK.on)G.paused=ASK.paused;ASK.on=false;$('ask').hidden=true;if(document.activeElement&&$('ask').contains(document.activeElement))document.activeElement.blur()}
function askNext(){const go=ASK.go;ASK.go=null;askHide();if(go)go()}
function askStay(){ASK.go=null;askHide()}
function askDone(play,fix){const e=statCur();if(e&&statKey()===ASK.k){e.play=play;e.playAuto=false;e.fix=fix;e.fixAuto=false;e.askV=VERSION;statSave()}askNext()}
// remembers how a table was marked when it opened, before playing it changes the automatic status
function askTick(){if(LOAD.on||typeof TABLE==='undefined'||!TABLE||!TABLE.ready){if(ASK.on)askStay();return}const k=statKey(),e=statCur();if(!k||!e)return;if(ASK.k!==k){if(ASK.on)askStay();Object.assign(ASK,{k,was:e.play||'',note:e.play==='Plays'?'':String(e.fix||''),secs:e.secs||0})}}
$('asYes').onclick=()=>askDone('Plays','');$('asLater').onclick=askNext;$('asStay').onclick=askStay;
for(const [id,v] of [['asPart','Partly'],['asNo','Broken']])$(id).onclick=()=>{ASK.pick=v;$('asB').hidden=true;$('asW').hidden=false;$('asX').value=ASK.note.replace(/^\(auto\)\s*/,'');if(!isTouch)$('asX').focus()};
$('asOk').onclick=()=>askDone(ASK.pick,$('asX').value.trim());
for(const n of ['keydown','keyup'])$('ask').addEventListener(n,ev=>{ev.stopPropagation();if(n==='keydown'&&ev.key==='Enter'&&ev.target.id==='asX')$('asOk').click();if(n==='keydown'&&ev.key==='Escape')askStay()});
for(const n of ['keydown','keyup'])addEventListener(n,ev=>{if(!ASK.on||ev.target instanceof Node&&$('ask').contains(ev.target))return;if(n==='keydown'&&ev.key==='Escape')askStay();ev.stopImmediatePropagation()},true);  /* answering must not work the table */
setInterval(()=>{askTick();needTick()},400);
// Options, Ball speed: a slider with a notch at the speed the table itself has. Dragging sticks to the notch a little; a step with the keys or a gamepad that would pass it stops on it
{const E=$('spdR'),show=()=>{const d=Math.round(spdOwn()*100),v=Math.round(SPD*100);if(+E.value!==v)E.value=v;$('spdN').style.left='calc(9px + (100% - 18px) * '+((clamp(d,50,150)-50)/100)+')';$('spdT').textContent=v+'%';$('spdT').style.color=v===d?'#ffb347':'';$('spdL').textContent=v===d?'Ball speed (the table\'s own)':'Ball speed (table: '+d+'%)'};let drag=false,was=100;
  E.addEventListener('pointerdown',()=>{drag=true});addEventListener('pointerup',()=>{drag=false});
  E.addEventListener('input',()=>{const d=Math.round(spdOwn()*100);was=Math.round(SPD*100);let v=+E.value;if(drag?Math.abs(v-d)<=3:(was<d&&v>d||was>d&&v<d))v=d;SPD=v===d?spdOwn():v/100;const k=spdKey();if(k){OPT.spd=OPT.spd||{};if(v===d)delete OPT.spd[k];else OPT.spd[k]=SPD;optSave()}show()});
  setInterval(()=>{if(!$('opts').hidden&&!drag)show()},300);show()}
