// ---------------------------------------------------------------- the 3D window of the table editor
// The editor opens the game with ?edit&look beside its flat view. Nothing is played here: the table stands still to be looked at from all sides, and is built again when the editor sends it anew.
const LOOK3={yaw:0,pitch:0.9,d:0,t:null,vp:null,sel:null,b:null,ptr:new Map(),pin:null,cv:null,slow:1,balls:[]};
// the view: round a point on the table. t: that point in table measures, d: how far away (0: the whole table fits)
function look3Cam(asp){const A=LOOK3,fov=0.75,proj=M4.persp(fov,asp,0.02,40);if(!A.t)A.t=[W/2,L/2,0];
  const at=(d,t)=>{const c=Math.cos(A.pitch),e=[t[0]+d*Math.sin(A.yaw)*c,t[1]-d*Math.cos(A.yaw)*c,t[2]+d*Math.sin(A.pitch)];return M4.look(M4.pt(TL,e),M4.pt(TL,t),M4.dir(TL,A.pitch>1.45?[-Math.sin(A.yaw),Math.cos(A.yaw),0]:[0,0,1]))};
  if(!A.d){let d=0.6;for(let i=0;i<60;i++,d*=1.05){const m=M4.mul(M4.mul(proj,at(d,A.t)),TL);if([[0,0],[W,0],[W,L],[0,L]].every(p=>[0,0.06].every(z=>{const q=look3Pt(m,[p[0],p[1],z]);return q&&Math.abs(q[0])<0.96&&Math.abs(q[1])<0.9})))break}A.d=d}
  const view=at(A.d,A.t);A.vp=M4.mul(M4.mul(proj,view),TL);look3Sel();return {proj,view}}
function look3Pt(m,p){const w=m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15];return w>0.01?[(m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12])/w,(m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13])/w]:null}
// the parts chosen in the editor, outlined where they stand: b: the table's edges in its own units, p: lists of points [x, y, z]
function look3Sel(){const A=LOOK3,c=A.cv;if(!c)return;const w=c.clientWidth,h=c.clientHeight,r=Math.min(2,devicePixelRatio||1);if(c.width!==Math.round(w*r)||c.height!==Math.round(h*r)){c.width=Math.round(w*r);c.height=Math.round(h*r)}const g=c.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,c.width,c.height);if(!A.sel||!A.b||LOAD.on)return;g.scale(r,r);
  const k=W/((A.b.r-A.b.l)||1),P=(q,z)=>{const s=look3Pt(A.vp,[(q[0]-A.b.l)*k,(A.b.b-q[1])*k,z*k]);return s&&[(s[0]+1)/2*w,(1-s[1])/2*h]};
  for(const s of A.sel){const ring=o=>{g.beginPath();let on=false;for(const q of s.p){const v=P(q,(q[2]||0)+o);if(!v){on=false;continue}on?g.lineTo(v[0],v[1]):g.moveTo(v[0],v[1]);on=true}if(!s.open)g.closePath()};for(const [c2,lw] of [['rgba(0,0,0,.6)',5],['#ffe14d',2.4]]){g.strokeStyle=c2;g.lineWidth=lw;ring(1);g.stroke();if(s.h>8){ring(s.h);g.stroke()}}}}
// the place on the playfield under a point of the window, in the table's own units
function look3At(x,y){const A=LOOK3;if(!A.vp||!A.b)return null;const i=M4.inv(A.vp),n=[x/cv.clientWidth*2-1,1-y/cv.clientHeight*2],f=z=>{const w=i[3]*n[0]+i[7]*n[1]+i[11]*z+i[15];return [0,1,2].map(k=>(i[k]*n[0]+i[4+k]*n[1]+i[8+k]*z+i[12+k])/w)},a=f(-1),b=f(1),t=a[2]/(a[2]-b[2]);if(!(t>0&&t<=1))return null;const k=W/((A.b.r-A.b.l)||1);return [A.b.l+(a[0]+(b[0]-a[0])*t)/k,A.b.b-(a[1]+(b[1]-a[1])*t)/k]}
// ---- test balls: one put down, shot off or sent from the plunger in the editor rolls here with the game's own physics, and the editor is told where it is
// what lies highest at a place of the table: a ramp, a ramp that is a model, or a raised level
function look3Top(x,y){let T={z:0.012};for(const Rp of TABLE.ramps||[])for(let i=0;i<Rp.pts.length-1;i++){const a=Rp.pts[i],b=Rp.pts[i+1],dx=b[0]-a[0],dy=b[1]-a[1],l2=dx*dx+dy*dy;if(!l2)continue;const u=clamp(((x-a[0])*dx+(y-a[1])*dy)/l2,0,1);if(Math.hypot(x-a[0]-dx*u,y-a[1]-dy*u)>Math.max(a[3]||0,0.012))continue;const z=a[2]+(b[2]-a[2])*u;if(z>T.z){const l=Math.sqrt(l2);T={z,R:Rp,s:Rp.len[i]+(Rp.len[i+1]-Rp.len[i])*u,d:[dx/l,dy/l],n:Rp.name}}}
  for(const f of FLOORS)if(f.float&&f.top>T.z&&inPoly(f.p,x,y))T={z:f.top,f,n:f.name};
  if(TABLE.m3){const q=TABLE.m3.T;for(const k of m3Cell(x,y)||[]){if(m3Off(TABLE.m3.own[k]))continue;const o=k*9,ax=q[o],ay=q[o+1],ux=q[o+3]-ax,uy=q[o+4]-ay,vx=q[o+6]-ax,vy=q[o+7]-ay,D=ux*vy-uy*vx;if(Math.abs(D)<1e-10)continue;const s=((x-ax)*vy-(y-ay)*vx)/D,t=(ux*(y-ay)-uy*(x-ax))/D;if(s<0||t<0||s+t>1)continue;const z=q[o+2]+(q[o+5]-q[o+2])*s+(q[o+8]-q[o+2])*t;if(z>T.z)T={z,m3:1,n:TABLE.m3.own[k]}}}return T.z>0.012?T:null}
function look3Ball(m){const A=LOOK3,k=W/((m.b.r-m.b.l)||1);A.b=m.b;if(!m.add){for(const q of A.balls){const i=balls.indexOf(q.b);if(i>=0)balls.splice(i,1)}A.balls=[]}
  const q={id:m.id,t:PT,say:''},b=q.b=mkBall((m.x-m.b.l)*k,(m.b.b-m.y)*k);b.tst=true;b.way=[];b.movedT=PT;
  if(m.how==='plunger'){if(!(PL.hw>0)){parent.postMessage({vpjsBalls:[{id:m.id,end:'nolane'}]},'*');return}b.x=PL.x;b.y=PL.rest+R+0.002;balls.push(b);PL.fireT=0;PL.pull=clamp(m.pull||1,0.05,1);release(true)}
  else{b.vx=m.vx||0;b.vy=m.vy||0;const T=m.under?null:look3Top(b.x,b.y);if(T&&T.R){b.ramp={R:T.R,s:clamp(T.s,0.002,T.R.total-0.002),v:b.vx*T.d[0]+b.vy*T.d[1]};b.z=T.z;b.vx=b.vy=0}else if(T&&T.f){b.lvl=b.floor=b.air=b.air0=T.z;b.vza=0}else if(T)m3Start(b,T.z+0.004,0);if(T)q.on=T.n||'';balls.push(b)}
  if(!ball.live)ball=b;q.p=[b.x,b.y];q.pt=PT;A.balls.push(q)}
function look3Balls(){const A=LOOK3;if(!A.balls.length||!A.b)return;const k=W/((A.b.r-A.b.l)||1),o=[];
  for(const q of A.balls){const b=q.b,K=b.capK,low=b.y<L*0.13,dr=K&&(/drain|outhole|trough/i.test(K.name||'')||K.drain||low&&K.y<L*0.13&&Math.abs(K.x-PL.x)>PL.hw+0.01);let end='',say='';
    if(!balls.includes(b)||!b.live)end=low||q.low?'drain':'gone';else if(b.cap){if(dr)end='drain';else{say='hole';if(b.capT>6)end='hole'}}
    else{if(Math.hypot(b.x-q.p[0],b.y-q.p[1])>0.004){q.p=[b.x,b.y];q.pt=PT}else if(PT-q.pt>2.5)end=laneBall(b)?'lane':flips.some(f=>Math.hypot(b.x-f.px,b.y-f.py)<f.len+0.02)?'flipper':'stuck'}
    q.low=low;if(!end&&PT-q.t>90)end='long';const w=b.way||[],W2=[];b.way=[];for(let i=0;i<w.length;i+=3)W2.push([A.b.l+w[i]/k,A.b.b-w[i+1]/k,w[i+2]]);
    o.push({id:q.id,w:W2,x:A.b.l+b.x/k,y:A.b.b-b.y/k,v:b.ramp?Math.abs(b.ramp.v||0):Math.hypot(b.vx,b.vy),up:b.ramp?b.z>0.02:Math.max(b.lvl||0,b.air||0,b.m3?b.z:0)>0.02,t:PT-q.t,say,end,n:K&&b.cap?K.name:q.on});q.end=end}
  parent.postMessage({vpjsBalls:o},'*');
  A.balls=A.balls.filter(q=>{if(!q.end)return true;if(q.end==='drain'||q.end==='gone'||q.end==='hole'){const i=balls.indexOf(q.b);if(i>=0)balls.splice(i,1);if(ball===q.b)ball=balls[0]||mkBall(PL.x,PL.rest+R);if(!balls.length){ball.live=false;balls.push(ball)}}return false})}
function look3Flip(s,on){for(const f of flips)if(s==='b'||(s==='l')===(f.i===0))f.on=!!on}
function look3View(n){const A=LOOK3;A.d=0;A.t=null;A.yaw=0;A.pitch=n==='top'?1.56:n==='low'?0.35:0.9}
if(LOOKP){document.body.classList.add('look3');OPT.dmd=OPT.hol='off';OPT.fps=false;PREF.sound=false;PREF.qSet=1;PREF.quality='medium';
  const A=LOOK3,o=A.cv=document.createElement('canvas');o.id='lk3';document.body.append(o);const own=e=>e.target.closest&&e.target.closest('#gfx'),stop=e=>{if(own(e))return;e.stopImmediatePropagation();if(e.cancelable)e.preventDefault()};
  for(const n of ['keydown','keyup'])addEventListener(n,e=>{e.stopImmediatePropagation();if(e.key==='Shift'){look3Flip(e.location===2?'r':'l',n==='keydown');return}if(n==='keydown'&&/^(F5|Escape)$|^[sz]$/i.test(e.key)&&(e.key==='F5'||e.key==='Escape'||e.ctrlKey)){e.preventDefault();parent.postMessage({vpjsKey:e.key,shift:e.shiftKey},'*')}},true);
  for(const n of ['touchstart','touchmove','touchend','mousedown','mousemove','mouseup','click','dblclick','contextmenu'])addEventListener(n,stop,{capture:true,passive:false});
  const pan=(dx,dy)=>{const s=A.d*0.78/cv.clientHeight,c=Math.cos(A.yaw),q=Math.sin(A.yaw),fx=-dx*s,fy=dy*s/Math.max(0.35,Math.sin(A.pitch));A.t=[clamp(A.t[0]+fx*c-fy*q,-0.3,W+0.3),clamp(A.t[1]+fx*q+fy*c,-0.3,L+0.3),A.t[2]]};
  addEventListener('pointerdown',e=>{if(own(e))return;stop(e);A.ptr.set(e.pointerId,[e.clientX,e.clientY]);try{o.setPointerCapture(e.pointerId)}catch(_){}A.dn=A.ptr.size===1?{x:e.clientX,y:e.clientY,b:e.button||(e.shiftKey?2:0)}:null;A.pin=null},true);
  addEventListener('pointermove',e=>{stop(e);const p=A.ptr.get(e.pointerId);if(!p||!A.t)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];p[0]=e.clientX;p[1]=e.clientY;
    if(A.ptr.size>1){const [a,b]=[...A.ptr.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;if(A.pin){A.d=clamp(A.d*A.pin.d/Math.max(1,d),0.12,4);pan(x-A.pin.x,y-A.pin.y)}A.pin={d,x,y};return}
    if(A.dn&&Math.hypot(e.clientX-A.dn.x,e.clientY-A.dn.y)>4)A.dn.m=true;if(!A.dn||!A.dn.m)return;if(A.dn.b)pan(dx,dy);else{A.yaw-=dx*0.008;A.pitch=clamp(A.pitch+dy*0.006,0.08,1.56)}},true);
  const up=e=>{stop(e);A.ptr.delete(e.pointerId);const d=A.dn;A.dn=A.pin=null;if(e.type==='pointerup'&&d&&!d.m){const q=look3At(e.clientX,e.clientY);if(q)parent.postMessage({vpjsPick:q,shift:e.shiftKey},'*')}};addEventListener('pointerup',up,true);addEventListener('pointercancel',up,true);
  addEventListener('wheel',e=>{stop(e);A.d=clamp((A.d||1)*Math.exp(clamp(e.deltaY,-200,200)*0.0015),0.12,4)},{capture:true,passive:false});
  addEventListener('message',e=>{if(e.source!==parent||!e.data)return;const m=e.data;if(m.vpjsSel){A.b=m.vpjsSel.b;A.sel=m.vpjsSel.p}if(m.vpjsView)look3View(m.vpjsView);if('vpjsHold' in m)A.hold=!!m.vpjsHold;if(m.vpjsBall&&!LOAD.on)look3Ball(m.vpjsBall);if('vpjsSlow' in m)A.slow=m.vpjsSlow?0.25:1;if('vpjsLights' in m){TEST.on=m.vpjsLights!=='';TEST.all=TEST.on?+m.vpjsLights:null}if(m.vpjsFlip)look3Flip(m.vpjsFlip.s,m.vpjsFlip.on)})}
