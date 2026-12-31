// ---------------------------------------------------------------- the stuck-ball marker: a ring round a ball that is stuck and a line that says what the game does about it, so a nudge of the game's own is never a surprise
// b.stk: {x,y,t} the spot the ball is at and since when; on: marked since; n: nudges there; nt: the last one; far: since when it is away; free / home: just got loose, or put back on the plunger
const STK={el:null,mesh:null,L:[]};
// called by the ball search each time it pushes a ball
// trap: a pocket it was pushed out of and fell back into (Super Mario World, behind the two targets on the right): counted over 45 s, so it isn't pushed in there for ever
function nudged(b){b.nudN=(b.nudN||0)+1;b.nudT=PT;const q=b.trap;if(q&&PT>=q.t&&PT-q.t<45&&Math.hypot(b.x-q.x,b.y-q.y)<0.045){q.n++;q.t=PT}else b.trap={x:b.x,y:b.y,t:PT,n:1}}
const trapped=b=>!!b.trap&&b.trap.n>=8&&PT-b.trap.t<45&&PT>=b.trap.t&&Math.hypot(b.x-b.trap.x,b.y-b.trap.y)<0.045;
function stkWatch(b){
  if(!b.live||b.cap||b.aux||b.hid||b.und||b.pen||b.capt&&b.capt.o||b.hx!==undefined||b.scT!==undefined&&PT-b.scT<0.5||TABLE.vpx&&SCR.on&&b.y<0.2&&inQueue(b))return false;
  if(!b.idl||PT<b.idl.t||Math.hypot(b.x-b.idl.x,b.y-b.idl.y)>0.035)b.idl={x:b.x,y:b.y,t:PT};const idle=PT-b.idl.t;if(b.y<0.07&&idle<5)return false;  /* under the apron, on its way into the drain */
  if(idle<15&&flips.some(f=>!(f.r1<0.004)&&!((f.z||0)>0.02&&!b.lvl)&&Math.hypot(b.x-f.px,b.y-f.py)<(f.len||0.07)+0.03))return false;  /* held on a flipper */
  return !(TABLE.kickers||[]).some(k=>!k.sub&&Math.hypot(b.x-k.x,b.y-k.y)<0.02&&!(k.script&&k.script._en===false))}
function stkTick(){const inGame=TABLE.vpx?SCR.on:G.mode==='play';STK.L.length=0;if(LOAD.on||!TABLE.ready||TEST.on||!inGame||OPT.stuck==='off'){for(const b of balls)b.stk=null;return}
  for(const b of balls){let s=b.stk;
    if(s&&(s.free||s.home)){if(PT-(s.free||s.home)>1.3||PT<(s.free||s.home)){b.stk=null}else STK.L.push(b);continue}
    if(!b.live||laneBall(b)){if(s&&s.on&&b.live&&!b.cap){s.home=PT;STK.L.push(b)}else b.stk=null;continue}
    if(!stkWatch(b)){b.stk=null;continue}
    const d=s?Math.hypot(b.x-s.x,b.y-s.y):9;
    if(!s||PT<s.t||(d>0.035&&!s.on)){b.stk={x:b.x,y:b.y,t:PT,on:0,n:0,nt:-9,far:0,nb:b.nudN||0};continue}
    if((b.nudN||0)>s.nb){s.n+=b.nudN-s.nb;s.nb=b.nudN;s.nt=PT}
    if(!s.on){if(PT-s.t>2||s.n&&PT-s.t>0.4)s.on=PT;else continue}
    if(d>0.06){if(!s.far)s.far=PT;if(d>0.14||PT-s.far>0.4){if(PT-s.on<0.25&&s.n<2)b.stk=null;else{s.free=PT;STK.L.push(b)}continue}}else s.far=0;
    STK.L.push(b)}}
const stkCol=s=>s.free||s.home?[0.25,1,0.45]:PT-s.nt<0.35?[1,1,1]:s.n>=3||PT-s.t>8?[1,0.22,0.12]:[1,0.62,0.08];
// the ring, seen through everything that lies over the ball
function stkDraw(bz){if(!STK.L.length)return;if(!STK.mesh){const g=new Geo();g.ring(0,0,0,0.74,1,48,[1,1,1],MAT.gloss);STK.mesh=g.upload()}
  gl.disable(gl.DEPTH_TEST);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  for(const b of STK.L){const s=b.stk;if(!s)continue;const k=s.free||s.home?(PT-(s.free||s.home))/1.3:0,p=PT-s.nt<0.35?1-(PT-s.nt)/0.35:0,r=0.038+0.006*Math.sin(performance.now()/160)+0.03*p+0.03*k;
    for(const [q,a] of [[1.16,0.85],[1,1]]){gl.uniform1f(U.uAlpha,a*(1-k));draw(STK.mesh,8,M4.mul(M4.tr(b.x,b.y,R+bz(b)),M4.sc(r*q)),{tint:q>1?[0,0,0]:stkCol(s).map(v=>v*v*1.3)})}}
  gl.uniform3f(U.uTint,1,1,1);gl.uniform1f(U.uAlpha,1);gl.enable(gl.DEPTH_TEST)}
const stkText=b=>{const s=b.stk;if(s.home)return 'Back on the plunger';if(s.free)return 'Ball is free';const long=s.n>=3||PT-s.t>8;return 'Ball stuck'+(s.n?' · auto nudge '+s.n:' …')+(long&&!document.body.classList.contains('bytouch')?' · B: back to the plunger':'')};
// the line beside the ring, on a screen (a headset shows the ring alone)
function stkLabel(proj,view){const b=STK.L[0],e=STK.el||(STK.el=$('stk'));if(!b||!b.stk){if(!e.hidden)e.hidden=true;return}
  const M=M4.mul(proj,M4.mul(view,TW)),x=b.x,y=b.y,z=R,w=M[3]*x+M[7]*y+M[11]*z+M[15];if(w<=0.01){e.hidden=true;return}
  const X=((M[0]*x+M[4]*y+M[8]*z+M[12])/w+1)/2*cv.clientWidth,Y=(1-(M[1]*x+M[5]*y+M[9]*z+M[13])/w)/2*cv.clientHeight,t=stkText(b);
  if(e.textContent!==t)e.textContent=t;e.className=b.stk.free||b.stk.home?'ok':b.stk.n>=3||PT-b.stk.t>8?'bad':'';e.hidden=false;const hw=e.offsetWidth/2+8;
  e.style.left=clamp(X,hw,Math.max(hw,cv.clientWidth-hw))+'px';e.style.top=clamp(Y-(78+cv.clientHeight*0.02),8,cv.clientHeight-50)+'px'}
