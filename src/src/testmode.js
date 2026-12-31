// ---------------------------------------------------------------- test mode: lights by hand, a map of the walls and balls, put a ball anywhere
const TEST={on:false,all:null,timer:0,speed:1,names:false};
$('bTest').onclick=()=>{if($('tpanel')){closeTest();return}openTest()};
// "Play from there": hidden bonus levels that a table's script opens with a trigger and a hole named <level>_PreStart_Trigger / _PreStart_Kicker (Super Mario's Smash Bros. arena and kart track)
function bonusLevels(){if(!TABLE||!TABLE.vpx||!SCR.on||!SCR.P)return [];const NM={ssb:'Super Smash Bros. level',mk:'Mario Kart level'};
  return (TABLE.kickers||[]).map(k=>{const m=/^(.+)_prestart_kicker$/i.exec(k.name||'');if(!m)return null;const p=m[1].toLowerCase();return SCR.P[p+'_prestart_trigger_hit']&&SCR.P[p+'_prestart_kicker_hit']?{p,k,t:NM[p]||m[1].replace(/_/g,' ')+' level'}:null}).filter(Boolean)}
function bonusGo(lv){const all=bonusLevels(),tb=TABLE;if(TEST.lv){toast('A bonus level is on its way');return}
  if(FLOORS.some(f=>f.float&&all.some(o=>(f.name||'').toLowerCase().startsWith(o.p+'_')))){toast('A bonus level is being played now');return}
  const pick=()=>{const q=balls.filter(b=>b.live&&!b.cap&&!b.aux&&b.hx===undefined);return q.find(b=>laneBall(b))||q[0]||null};
  toast(lv.t+(pick()?': here we go':': starting a game first'),4000);if(!pick())coinStart();
  const T={n:0,pt:0,b:null};TEST.lv=setInterval(()=>{const end=()=>{clearInterval(TEST.lv);TEST.lv=0};if(TABLE!==tb||!SCR.on){end();return}
    if(T.b){if(PT-T.pt<1.5)return;end();const k=lv.k;const b=balls.includes(T.b)&&T.b.live&&!T.b.cap?T.b:pick();if(!b){toast('The ball got away: try again');return}
      Object.assign(b,{live:true,x:k.x,y:k.y,z:k.z||0,vx:0,vy:0,ramp:null,m3:null,lvl:0,floor:0,air:0,air0:0,vza:0,fall:0,cap:true,capK:k,capT:0,aux:false,anc:null,still:0});console.log('test mode: '+lv.t);scriptFire(k.name,'hit',[],b);return}
    const b=pick();if(!b){if(++T.n>600){end();toast('No ball came out: start a game, then try again')}return}
    if(!T.seen){T.seen=PT;return}if(T.n&&PT-T.seen<1.5)return;  /* a ball that has just come out: let the table finish serving it */
    T.b=b;T.pt=PT;const t=SCR.objs.get(lv.p+'_prestart_trigger');if(t)t.enabled=true;scriptFire(lv.p+'_prestart_trigger','hit',[],b)},100)}
function closeTest(){const el=$('tpanel');if(el)el.remove();TEST.on=false;TEST.all=null;TEST.speed=1;clearInterval(TEST.timer);for(const Lt of (SCR.lights||[])){delete Lt.test;delete Lt.tflash}for(const f of (TABLE.flashers||[]))delete f.test}
function openTest(){
  if(!TABLE||!TABLE.vpx){toast('Test mode is for Visual Pinball tables');return}
  TEST.on=true;const esc=t=>String(t).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
  const el=document.createElement('div');el.id='tpanel';el.style.cssText='position:fixed;right:8px;top:70px;bottom:8px;width:290px;overflow:hidden auto;background:#111d;color:#eee;border:1px solid #555;border-radius:10px;padding:10px 12px;z-index:60;font:12px/1.4 system-ui,sans-serif;backdrop-filter:blur(6px)';
  const mw=266,mh=Math.round(mw*L/W);
  const BL=bonusLevels(),UP=(TABLE.floors0||FLOORS).some(f=>f.float);
  el.innerHTML='<b style="font-size:14px">Test mode</b><button id="tClose" style="float:right">Close</button>'+
    (BL.length?'<div style="margin:8px 0 4px;color:#9ab">Play from there: hidden bonus levels</div><div>'+BL.map((o,i)=>'<button data-lv="'+i+'">'+esc(o.t)+'</button>').join(' ')+'</div>':'')+
    '<div style="margin:8px 0 4px;color:#9ab">All lights</div><div><button data-a="s">As the script says</button> <button data-a="1">On</button> <button data-a="0">Off</button> <button data-a="2">Blink</button></div>'+
    '<div style="margin:10px 0 4px;color:#9ab">Map (click to put a ball there)</div><canvas id="tMap" width="'+mw+'" height="'+mh+'" style="background:#000;border:1px solid #333;cursor:crosshair;display:block"></canvas>'+
    '<div id="tPos" style="color:#9ab;margin:2px 0 4px">&nbsp;</div><label><input type="checkbox" id="tNames"> names on the map</label>'+(UP?'<br><label><input type="checkbox" id="tUp"> put the ball on a raised level where there is one</label>':'')+
    '<div style="margin:8px 0 4px;color:#9ab">Speed</div><div><button data-sp="1">Normal</button> <button data-sp="0.5">½</button> <button data-sp="0.2">⅕</button> <button data-sp="0">Pause</button> <button id="tStep" title="one 1/60 s step while paused">Step</button></div>'+
    '<div style="margin:8px 0 4px;color:#9ab">Balls</div><div id="tBalls" style="font:11px/1.35 ui-monospace,monospace;white-space:pre"></div>'+
    '<div style="margin:8px 0 4px;color:#9ab">Switches (as if the ball hit them)</div><input id="tSwF" placeholder="find a switch, target or kicker" style="width:100%;box-sizing:border-box;margin-bottom:4px"><div id="tSw" style="max-height:180px;overflow:auto"></div>'+
    '<div style="color:#9ab;margin:6px 0 4px">Lights ('+SCR.lights.length+'): click a name to switch it (script → on → off → blink)</div><input id="tFind" placeholder="find a light" style="width:100%;box-sizing:border-box;margin-bottom:4px"><div id="tList"></div>'+
    ((TABLE.flashers||[]).length?'<div style="color:#9ab;margin:8px 0 4px">Flashers ('+TABLE.flashers.length+'): click a name to switch it (script → on → off → blink)</div><div id="tFl"></div>':'');
  document.body.appendChild(el);
  $('tClose').onclick=closeTest;
  el.querySelectorAll('[data-lv]').forEach(b=>b.onclick=()=>{b.blur();bonusGo(BL[+b.dataset.lv])});
  el.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{const a=b.dataset.a;TEST.all=a==='s'?null:+a;for(const Lt of SCR.lights)delete Lt.test;for(const f of (TABLE.flashers||[]))delete f.test;list();flist()});
  const stName=Lt=>Lt.test===1?'on':Lt.test===0?'off':Lt.test===2?'blink':'script';
  const list=()=>{const q=($('tFind').value||'').toLowerCase();
    $('tList').innerHTML=SCR.lights.map((Lt,i)=>({Lt,i})).filter(o=>!q||o.Lt.name.toLowerCase().includes(q)).map(({Lt,i})=>{const c=(Lt.color||[1,1,1]).map(v=>Math.round(Math.min(1,v)*255)).join(',');
      return '<div data-i="'+i+'" style="cursor:pointer;padding:1px 2px;display:flex;gap:6px;align-items:center"><span style="width:10px;height:10px;border-radius:50%;background:rgb('+c+');opacity:'+(0.3+0.7*Math.min(1,Lt.cur||0)).toFixed(2)+'"></span><span style="flex:1">'+esc(Lt.name)+'</span><span style="color:#9ab">'+stName(Lt)+'</span></div>'}).join('')};
  $('tFind').oninput=list;
  const flist=()=>{const e2=$('tFl');if(!e2)return;e2.innerHTML=TABLE.flashers.map((f,i)=>{const c=(f.col||[1,1,1]).map(v=>Math.round(Math.min(1,v)*255)).join(',');
      return '<div data-f="'+i+'" style="cursor:pointer;padding:1px 2px;display:flex;gap:6px;align-items:center"><span style="width:10px;height:10px;border-radius:2px;background:rgb('+c+')"></span><span style="flex:1">'+esc(f.name)+'</span><span style="color:#9ab">'+stName(f)+'</span></div>'}).join('')};
  if($('tFl')){flist();$('tFl').onclick=e=>{const d=e.target.closest('[data-f]');if(!d)return;const f=TABLE.flashers[+d.dataset.f];const order=[undefined,1,0,2];f.test=order[(order.indexOf(f.test)+1)%4];if(f.test===undefined)delete f.test;flist()}}
  $('tList').onclick=e=>{const d=e.target.closest('[data-i]');if(!d)return;const Lt=SCR.lights[+d.dataset.i];const order=[undefined,1,0,2];Lt.test=order[(order.indexOf(Lt.test)+1)%4];if(Lt.test===undefined)delete Lt.test;Lt.tflash=performance.now()+1500;list()};
  $('tList').onmouseover=e=>{const d=e.target.closest('[data-i]');if(d){const Lt=SCR.lights[+d.dataset.i];Lt.tflash=performance.now()+800;TEST.hi=Lt}};
  $('tList').onmouseleave=()=>{TEST.hi=null};
  const cv2=$('tMap'),g=cv2.getContext('2d'),sx=mw/W,sy=mh/L,P=TABLE.J.physics||{};
  const toM=(x,y)=>[x*sx,mh-y*sy];
  cv2.onmousemove=e=>{const r=cv2.getBoundingClientRect(),x=(e.clientX-r.left)/sx,y=(mh-(e.clientY-r.top))/sy;$('tPos').textContent='x '+x.toFixed(3)+'  y '+y.toFixed(3)};
  cv2.onclick=e=>{const r=cv2.getBoundingClientRect(),x=(e.clientX-r.left)/sx,y=(mh-(e.clientY-r.top))/sy;
    let b=balls.find(o=>o.live&&!o.cap&&o.movedT!==undefined&&PT-o.movedT>1)||balls.find(o=>o.live&&!o.cap)||balls.find(o=>!o.live);
    if(!b){b=mkBall(x,y);balls.push(b)}Object.assign(b,{x,y,z:0,vx:0,vy:0,live:true,cap:false,capK:null,ramp:null,m3:null,lvl:0,floor:0,air:0,lostWhy:''});
    const up=$('tUp')&&$('tUp').checked?FLOORS.filter(f=>f.float&&inPoly(f.p,x,y)).sort((p,q)=>q.top-p.top)[0]:null;if(up){b.lvl=b.floor=b.air=b.air0=up.top;b.vza=0}if(typeof ball!=='undefined'&&!ball.live)ball=b;
    console.log('test mode: ball put at x '+x.toFixed(3)+' y '+y.toFixed(3))};
  const drawMap=()=>{if(!$('tMap'))return;g.clearRect(0,0,mw,mh);
    g.lineWidth=1;for(const q of (P.segments||[])){const a=toM(q[0],q[1]),b=toM(q[2],q[3]);g.strokeStyle=q[5]==='gate'?'#4a4':q[5]==='metal'?'#89a':q[5]==='rubber'?'#c66':'#777';g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke()}
    for(const c of (P.bumpers||[])){const a=toM(c.x,c.y);g.strokeStyle='#f66';g.beginPath();g.arc(a[0],a[1],Math.max(2,c.r*sx),0,7);g.stroke()}
    for(const c of (P.sensors||[])){const a=toM(c.x,c.y);g.strokeStyle='#4c4';g.beginPath();g.arc(a[0],a[1],Math.max(1.5,c.r*sx),0,7);g.stroke()}
    for(const r of (P.ramps||[])){g.strokeStyle='#a7f';g.beginPath();r.pts.forEach((p,i)=>{const a=toM(p[0],p[1]);i?g.lineTo(a[0],a[1]):g.moveTo(a[0],a[1])});g.stroke()}
    for(const Lt of SCR.lights){const a=toM(Lt.x,Lt.y),c=(Lt.color||[1,1,1]).map(v=>Math.round(Math.min(1,v)*255));g.fillStyle='rgba('+c.join(',')+','+(0.15+0.85*Math.min(1,Lt.cur||0)).toFixed(2)+')';g.beginPath();g.arc(a[0],a[1],TEST.hi===Lt?5:2,0,7);g.fill()}
    for(const k of (TABLE.kickers||[])){const a=toM(k.x,k.y);g.strokeStyle='#fc3';g.beginPath();g.arc(a[0],a[1],Math.max(2,k.r*sx),0,7);g.stroke()}
    for(const f of flips){const a=toM(f.px,f.py),c=Math.cos(f.a),s2=Math.sin(f.a);const b=toM(f.px+c*f.len,f.py+s2*f.len);g.strokeStyle='#fff';g.lineWidth=3;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();g.lineWidth=1}
    for(const b of balls){if(!b.live)continue;const a=toM(b.x,b.y);g.fillStyle=b.cap?'#fc3':'#fff';g.beginPath();g.arc(a[0],a[1],Math.max(2.5,R*sx),0,7);g.fill()}
    if(TEST.names){g.font='8px system-ui';g.fillStyle='#ddd';const lab=(x,y,t)=>{const a=toM(x,y);g.fillText(t,a[0]+3,a[1]-2)};
      for(const k of (TABLE.kickers||[]))lab(k.x,k.y,k.name);for(const c of (P.sensors||[]))if(c.name)lab(c.x,c.y,c.name);for(const c of (P.bumpers||[]))lab(c.x,c.y,c.name);
      g.fillStyle='#aa8';for(const Lt of SCR.lights)lab(Lt.x,Lt.y-0.004,Lt.name)}};
  el.querySelectorAll('[data-sp]').forEach(b=>b.onclick=()=>{TEST.speed=+b.dataset.sp;el.querySelectorAll('[data-sp]').forEach(x=>x.style.outline=x===b?'2px solid #6af':'')});
  $('tStep').onclick=()=>{if(TEST.speed!==0)return;for(let i=0;i<16;i++)physStep(1/1000);scriptTick(1/60)};
  $('tNames').onchange=e=>{TEST.names=e.target.checked;drawMap()};
  // switches: triggers, targets, kickers, bumpers, spinners, gates – fire the script's events as a ball would
  const J=TABLE.J,objs=(J.objects||[]).filter(o=>/^(Trigger|HitTarget|Kicker|Bumper|Spinner|Gate|Wall|Rubber|Primitive)$/.test(o.type)&&o.name&&(o.type!=='Wall'&&o.type!=='Rubber'&&o.type!=='Primitive'||(SCR.P&&(SCR.P[o.name.toLowerCase()+'_hit']||SCR.P[o.name.toLowerCase()+'_slingshot']))));
  const swList=()=>{const q=($('tSwF').value||'').toLowerCase();
    $('tSw').innerHTML=objs.filter(o=>!q||o.name.toLowerCase().includes(q)||o.type.toLowerCase().includes(q)).map(o=>{const k=o.type==='Kicker';
      return '<div style="display:flex;gap:4px;align-items:center;padding:1px 0"><span style="flex:1">'+esc(o.name)+' <span style="color:#789">'+o.type+'</span></span>'+
        (o.type==='Trigger'?'<button data-sw="'+esc(o.name)+'" data-e="hit">On</button><button data-sw="'+esc(o.name)+'" data-e="unhit">Off</button>':'<button data-sw="'+esc(o.name)+'" data-e="hit">Hit</button>')+
        (o.type==='Spinner'?'<button data-sw="'+esc(o.name)+'" data-e="spin">Spin</button>':'')+
        (k?'<button data-kick="'+esc(o.name)+'" title="kick out a ball held here (straight up the table)">Kick</button>':'')+'</div>'}).join('')||'<div style="color:#789">none</div>'};
  $('tSwF').oninput=swList;
  $('tSw').onclick=e=>{const b=e.target.closest('button');if(!b)return;
    if(b.dataset.sw){const live=balls.find(o=>o.live)||ball;scriptFire(b.dataset.sw,b.dataset.e,[],live);console.log('test mode: '+b.dataset.sw+'_'+b.dataset.e);toast(b.dataset.sw+'_'+b.dataset.e)}
    if(b.dataset.kick){const o=SCR.objs&&SCR.objs.get(b.dataset.kick.toLowerCase());if(o&&o.kick){o.kick(0,15);console.log('test mode: '+b.dataset.kick+'.kick')}}};
  const ballInfo=()=>{if(!$('tBalls'))return;const f=v=>(v>=0?' ':'')+v.toFixed(3);
    $('tBalls').textContent=balls.map((b,i)=>b.live?'#'+(i+1)+' x'+f(b.x)+' y'+f(b.y)+' z'+f(b.z||0)+' v'+Math.hypot(b.vx,b.vy).toFixed(2)+(b.cap?' held'+(b.capK&&b.capK.name?' '+b.capK.name:''):'')+(b.ramp?' ramp '+((b.ramp.R&&b.ramp.R.name)||''):''):'#'+(i+1)+' not in play'+(b.lostWhy?' ('+b.lostWhy+')':'')).join('\n')||'no balls'};
  swList();list();drawMap();ballInfo();TEST.timer=setInterval(()=>{drawMap();ballInfo();if(!$('tFind')||document.activeElement!==$('tFind'))list()},250);
}
$('eCopy').onclick=()=>copyText(debugInfo());$('eClose').onclick=hideErr;$('err').querySelector('.msg').onclick=hideErr;
// Rescue ball: a ball that is stuck (has not moved for a while) or was lost goes back onto the plunger
function rescueBall(){
  const onPl=b=>Math.abs(b.x-PL.x)<PL.hw+0.01&&b.y<PL.rest+0.06;
  const free=balls.filter(b=>b.live&&!b.cap&&!b.aux&&!onPl(b));
  let b=free.sort((a,c)=>(a.movedT??-1)-(c.movedT??-1))[0];  // the one that has been still longest
  const inGame=SCR.on||G.mode==='play';
  if(b&&b.movedT!==undefined&&PT-b.movedT<1.5&&free.length>1)b=free[0];
  if(!b)b=balls.find(o=>o.live&&o.cap&&!o.aux&&o.capK&&Math.abs(o.capK.x-PL.x)<PL.hw&&!/trough/i.test(o.capK.name||'')&&(o.movedT===undefined||PT-o.movedT>4))||null;  // held in a hole in the plunger lane
  if(!b&&!balls.some(o=>o.live&&!o.cap&&!o.aux)&&inGame){
    /* a table that keeps its balls in a trough has them all: a ball from outside (left over from the table before) would be one too many, and it stays in the drain for good (Dark Chaos) */
    const own=SCR.on?balls.filter(o=>o.live&&o.cap&&!o.aux):[],away=o=>!/trough|drain|release/i.test(o.capK&&o.capK.name||'')&&!(o.y<0.2),far=SCR.vpm?null:own.find(o=>away(o)&&o.movedT!==undefined&&PT-o.movedT>10);
    if(far)b=far;  /* held in a hole on the table for long: that one */
    else if(own.length&&!SCR.vpm){toast(own.some(away)?'The table is holding the ball. Give it a few seconds':'The table has all its balls. The next one comes by itself; after a game, press Start',5000);return}
    else b=balls.find(o=>!o.live&&!(SCR.on&&/^left over/.test(o.lostWhy||'')))||(SCR.on?null:balls.find(o=>!o.live))||null}  // none left on the table during a game: bring one back
  /* a real machine's rules hold the ball themselves for a while (a lock, a magnet, the trough): one more would be a ball too many, and two would sit in the lane (The Shadow) */
  if(b&&!b.live&&SCR.vpm&&!/^fell off|^lay at/.test(b.lostWhy||''))b=null;
  /* before a game there is no ball to bring back, and on a table that serves the ball itself the next one comes from there (Hockey Pinball: the extra ball lay in a corner it could never leave) */
  if(b&&!b.live&&SCR.on&&!SCR.vpm&&(!SCR.started||PL.hw<0)){toast(SCR.started?'No ball is stuck. Press Launch for the next one':'No ball in play yet: coin in, then Start',4000);return}
  if(!b&&SCR.vpm&&inGame&&!balls.some(o=>o.live&&!o.aux)){toast('The machine has the ball. It will bring it back by itself',4000);return}
  if(!b){toast(balls.some(o=>o.live&&onPl(o))?'The ball is on the plunger':'No ball to rescue');return}
  // say where the ball was, so "Copy debug info" afterwards still shows the stuck spot
  {const f=v=>(+v).toFixed(3);console.log('rescue ball: was '+(b.live?'at x '+f(b.x)+' y '+f(b.y)+' z '+f(b.z||0)+' v '+f(b.vx)+','+f(b.vy)+(b.cap?' held'+(b.capK&&b.capK.name?' in '+b.capK.name:''):'')+(b.ramp?' on ramp '+(b.ramp.R&&b.ramp.R.name||''):'')+(b.floor?' on a raised floor':'')+(b.movedT!==undefined?', still for '+(PT-b.movedT).toFixed(1)+' s':''):'not in play'+(b.lostWhy?' – '+b.lostWhy:'')+(b.lostT!==undefined?', '+(PT-b.lostT).toFixed(1)+' s ago':'')))}
  Object.assign(b,{lostWhy:'',live:true,drained:false,cap:false,capK:null,ramp:null,m3:null,m3u:0,lvl:0,aux:false,fall:0,air:0,floor:0,z:0,x:PL.x,y:PL.rest+R+0.002,vx:0,vy:0,still:0,anc:null,kickT:PT,movedT:PT});const spot=backHome(b);
  if(!balls.includes(b))balls.push(b);toast(spot?'Ball back in play':'Ball back on the plunger');console.log('rescue ball: put back on the plunger')}$('hx').onclick=()=>{$('help').hidden=true};

