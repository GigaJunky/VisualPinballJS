// ---------------------------------------------------------------- table layout (shared by physics, meshes and art)
const LAMP={lane:0,tg:3,jackpot:8,bx:9,extra:13,again:14,chase:15,ramp:20,mb:21,bump:22,slL:25,slR:26,start:27,coin:28,neon:31};
const FLIP=[{px:0.151,py:0.11,rest:-30*Math.PI/180,up:28*Math.PI/180},{px:0.331,py:0.11,rest:Math.PI+30*Math.PI/180,up:Math.PI-28*Math.PI/180}];
const FLEN=0.072,FR1=0.0125,FR2=0.0068;
const BUMPERS=[{x:0.165,y:0.735},{x:0.315,y:0.735},{x:0.24,y:0.635}];
const BUMP_R=0.026;
const SLING_L=[[0.085,0.345],[0.085,0.235],[0.135,0.195]];
const SLING_R=SLING_L.map(p=>[MX(p[0]),p[1]]);
const GUIDE_L=[[0.04,0.345],[0.04,0.19],[0.150,0.135]];
const GUIDE_R=GUIDE_L.map(p=>[MX(p[0]),p[1]]);
const LANE_X=[0.155,0.21,0.265,0.32], LANE_Y0=0.86, LANE_Y1=0.92, ROLL_Y=0.89;
const LANES=[0,1,2].map(i=>(LANE_X[i]+LANE_X[i+1])/2);
const BANK=[[0,0.40],[0.026,0.418],[0.061,0.632],[0,0.665]];
const TGA=[0.029,0.4155],TGB=[0.064,0.6295];   // target face (slightly proud of the bank)
const TGD=V3.norm([TGB[0]-TGA[0],TGB[1]-TGA[1],0]),TGN=[TGD[1],-TGD[0]];
const TGLEN=Math.hypot(TGB[0]-TGA[0],TGB[1]-TGA[1]);
const TARGETS=[0,1,2,3,4].map(i=>{const t0=(i+0.08)/5,t1=(i+0.92)/5,tm=(i+0.5)/5;
  return {a:[TGA[0]+TGD[0]*TGLEN*t0,TGA[1]+TGD[1]*TGLEN*t0],b:[TGA[0]+TGD[0]*TGLEN*t1,TGA[1]+TGD[1]*TGLEN*t1],
    c:[TGA[0]+TGD[0]*TGLEN*tm,TGA[1]+TGD[1]*TGLEN*tm]}});
const SAU={x:0.405,y:0.53,r:0.017};
const LANEWALL_X=0.484, PL={x:0.5035,hw:0.018,rest:0.05,travel:0.045,pull:0,held:false,fireT:0,auto:0,grab:null};
const ARC_C=[0.26,0.82],ARC_R=0.26;
const laneBall=b=>b.x>PL.x-PL.hw&&b.x<PL.x+PL.hw&&b.y<PL.rest+0.15;
const GATE_Y=0.775,GATE_A=[LANEWALL_X,0.770],GATE_B=[W,0.806],GATE_ANG=Math.atan2(GATE_B[1]-GATE_A[1],GATE_B[0]-GATE_A[0]),GATE_LEN=Math.hypot(GATE_B[0]-GATE_A[0],GATE_B[1]-GATE_A[1]);
const TGCOL=['#ff3b3b','#ff8a1e','#ffe03a','#3dff6a','#3ab8ff'];
const INSERTS=[];
LANES.forEach((x,i)=>INSERTS.push({id:LAMP.lane+i,shape:'circle',x,y:0.835,r:0.0105,col:'#ffd23a'}));
TARGETS.forEach((t,i)=>INSERTS.push({id:LAMP.tg+i,shape:'circle',x:t.c[0]+TGN[0]*0.036,y:t.c[1]+TGN[1]*0.036,r:0.0115,col:TGCOL[i],label:'COMET'[i]}));
INSERTS.push({id:LAMP.jackpot,shape:'arrow',x:0.368,y:0.462,w:0.034,h:0.056,rot:-Math.atan2(SAU.x-0.368,SAU.y-0.462),col:'#ff4a2a',label:'JACKPOT'});
['2X','3X','4X','5X'].forEach((t,i)=>INSERTS.push({id:LAMP.bx+i,shape:'rect',x:0.171+i*0.0467,y:0.345,w:0.036,h:0.022,col:'#8fd8ff',label:t}));
INSERTS.push({id:LAMP.extra,shape:'circle',x:0.437,y:0.452,r:0.012,col:'#ffae00',label:'EB'});
INSERTS.push({id:LAMP.again,shape:'circle',x:0.241,y:0.052,r:0.0115,col:'#ff3040',label:'SA'});
for(let i=0;i<5;i++)INSERTS.push({id:LAMP.chase+i,shape:'tri',x:0.241,y:0.405+i*0.04,w:0.03,h:0.026,col:'#3af0ff'});
INSERTS.push({id:LAMP.ramp,shape:'arrow',x:0.322,y:0.505,w:0.03,h:0.05,rot:-0.12,col:'#b46bff',label:'RAMP'});
INSERTS.push({id:LAMP.mb,shape:'circle',x:0.447,y:0.585,r:0.0125,col:'#2bff9a',label:'MB'});
const LAMPCOL=[];INSERTS.forEach(s=>LAMPCOL[s.id]=hex(s.col));
LAMPCOL[LAMP.bump]=LAMPCOL[LAMP.bump+1]=LAMPCOL[LAMP.bump+2]=[1,0.62,0.3];
LAMPCOL[LAMP.slL]=LAMPCOL[LAMP.slR]=[1,0.35,0.75];LAMPCOL[LAMP.start]=[1,0.2,0.1];
function hex(h){return [parseInt(h.slice(1,3),16)/255,parseInt(h.slice(3,5),16)/255,parseInt(h.slice(5,7),16)/255]}

// ---------------------------------------------------------------- physics colliders
const COL=[];
function seg(ax,ay,bx,by,o){COL.push(Object.assign({ax,ay,bx,by,r:0,e:0.5,f:0.15,kind:'wood',last:-9},o||{}))}
const GRID=new Map(),DYNCOL=[],SOLIDS=[],FLOORS=[],GC=0.04;const gkey=(x,y)=>Math.floor(x/GC)*4096+Math.floor(y/GC);
function buildGrid(){GRID.clear();for(const c of COL){if(c===PL.col)continue;const m=R+c.r+0.002;
  const x0=Math.floor((Math.min(c.ax,c.bx)-m)/GC),x1=Math.floor((Math.max(c.ax,c.bx)+m)/GC),y0=Math.floor((Math.min(c.ay,c.by)-m)/GC),y1=Math.floor((Math.max(c.ay,c.by)+m)/GC);
  for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++){const k=x*4096+y;let a=GRID.get(k);if(!a)GRID.set(k,a=[]);a.push(c)}}}
function circ(x,y,r,o){seg(x,y,x,y,Object.assign({r},o||{}))}
function poly(p,o,closed){for(let i=0;i<p.length-(closed?0:1);i++){const a=p[i],b=p[(i+1)%p.length];seg(a[0],a[1],b[0],b[1],o)}}
function buildColliders(){
  seg(0,-0.06,0,ARC_C[1],{kind:'wood'});seg(W,-0.06,W,ARC_C[1],{kind:'wood'});
  const arc=[];for(let i=0;i<=32;i++){const a=i/32*Math.PI;arc.push([ARC_C[0]+Math.cos(a)*ARC_R,ARC_C[1]+Math.sin(a)*ARC_R])}
  poly(arc,{kind:'metal',e:0.4,f:0.05});
  seg(LANEWALL_X,0,LANEWALL_X,0.76,{r:0.003,kind:'wood'});
  seg(GATE_A[0],GATE_A[1],GATE_B[0],GATE_B[1],{kind:'gate',ow:[-Math.sin(GATE_ANG),Math.cos(GATE_ANG)],e:0.3,f:0});
  [GUIDE_L,GUIDE_R].forEach(g=>{poly(g,{r:0.003,kind:'metal',e:0.45});circ(g[0][0],g[0][1],0.006,{kind:'rubber',e:0.8})});
  for(let i=0;i<4;i++)seg(LANE_X[i],LANE_Y0,LANE_X[i],LANE_Y1,{r:0.005,kind:'rubber',e:0.7});
  [[SLING_L,0],[SLING_R,1]].forEach(([s,id])=>{
    seg(s[0][0],s[0][1],s[1][0],s[1][1],{r:0.0065,kind:'rubber',e:0.75});
    seg(s[1][0],s[1][1],s[2][0],s[2][1],{r:0.0065,kind:'rubber',e:0.75});
    seg(s[0][0],s[0][1],s[2][0],s[2][1],{r:0.0065,kind:'sling',id,e:0.7});
  });
  BUMPERS.forEach((b,i)=>circ(b.x,b.y,BUMP_R,{kind:'bumper',id:i,e:0.6}));
  seg(BANK[0][0],BANK[0][1],BANK[1][0],BANK[1][1],{kind:'wood'});
  seg(BANK[1][0],BANK[1][1],BANK[2][0],BANK[2][1],{kind:'wood'});
  seg(BANK[2][0],BANK[2][1],BANK[3][0],BANK[3][1],{kind:'wood'});
  TARGETS.forEach((t,i)=>seg(t.a[0],t.a[1],t.b[0],t.b[1],{r:0.002,kind:'target',id:i,e:0.35}));
  seg(RAMP_MOUTH.x0,RAMP_MOUTH.y-0.002,RAMP_MOUTH.x0+0.008,0.63,{r:0.003,kind:'plastic',e:0.5});
  seg(RAMP_MOUTH.x1,RAMP_MOUTH.y-0.002,RAMP_MOUTH.x1+0.012,0.63,{r:0.003,kind:'plastic',e:0.5});
  seg(RAMP_MOUTH.x0+0.008,0.63,RAMP_MOUTH.x1+0.012,0.63,{r:0.003,kind:'plastic',e:0.5});
  COL.push(PL.col={ax:0.4875,ay:PL.rest,bx:W,by:PL.rest,r:0,e:0.2,f:0,kind:'plunger',last:-9});
}
const SENS=[
  ...LANES.map((x,i)=>({x,y:ROLL_Y,r:0.012,kind:'lane',id:i})),
  {x:0.0625,y:0.27,r:0.016,kind:'inlane',id:0},{x:MX(0.0625),y:0.27,r:0.016,kind:'inlane',id:1},
  {x:0.019,y:0.26,r:0.014,kind:'outlane',id:0},{x:MX(0.019),y:0.26,r:0.014,kind:'outlane',id:1},
  {x:PL.x,y:0.80,r:0.02,kind:'exit',id:0}
];

// ---------------------------------------------------------------- wire ramp (a 3D path the ball rides)
const RAMP_PTS=[[0.330,0.548,0],[0.336,0.600,0.012],[0.352,0.665,0.038],[0.388,0.760,0.066],[0.400,0.850,0.084],[0.372,0.945,0.094],
  [0.290,0.995,0.096],[0.190,0.995,0.094],[0.105,0.950,0.090],[0.060,0.860,0.084],[0.044,0.740,0.076],[0.044,0.620,0.068],[0.050,0.520,0.052],[0.058,0.455,0.032],[0.0625,0.405,0.012]];
const RAMP=(()=>{const P=RAMP_PTS,out=[];const cr=(a,b,c,d,t)=>{const t2=t*t,t3=t2*t;return 0.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t2+(-a+3*b-3*c+d)*t3)};
  for(let i=0;i<P.length-1;i++){const p0=P[Math.max(0,i-1)],p1=P[i],p2=P[i+1],p3=P[Math.min(P.length-1,i+2)];
    for(let k=0;k<16;k++){const t=k/16;out.push([0,1,2].map(j=>cr(p0[j],p1[j],p2[j],p3[j],t)))}}
  out.push(P[P.length-1].slice());
  const len=[0];for(let i=1;i<out.length;i++)len.push(len[i-1]+Math.hypot(out[i][0]-out[i-1][0],out[i][1]-out[i-1][1],out[i][2]-out[i-1][2]));
  return {pts:out,len,total:len[len.length-1]}})();
function rampAt(sv){const L2=RAMP.len;sv=clamp(sv,0,RAMP.total);let lo=0,hi=L2.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(L2[m]<=sv)lo=m;else hi=m}
  const a=RAMP.pts[lo],b=RAMP.pts[hi],f=(sv-L2[lo])/((L2[hi]-L2[lo])||1),p=[0,1,2].map(j=>a[j]+(b[j]-a[j])*f),d=V3.norm(V3.sub(b,a));return {p,d}}
const RAMP_MOUTH={x0:0.3075,x1:0.3525,y:0.556};
// height in the world along the ramp (for gravity): table z and the playfield slope
const rampH=sv=>{const q=rampAt(sv).p;return q[2]*cS+q[1]*sS};
buildColliders();buildGrid();

// ---------------------------------------------------------------- physics state
let ball={x:PL.x,y:PL.rest+R,z:0,vx:0,vy:0,live:false,cap:false,capT:0,still:0,ramp:null,sin:{}};
let balls=[ball];
const mkBall=(x,y)=>({x,y,z:0,vx:0,vy:0,live:true,cap:false,capT:0,still:0,ramp:null,sin:{}});
const flips=FLIP.map((f,i)=>({...f,a:f.rest,w:0,on:false,sgn:Math.sign(f.up-f.rest),i}));
let PT=0;               // physics time
const nudgeQ=[];        // pending nudge impulses
const $t0=v=>v===true||(typeof v==='number'&&v!==0);  // a script's True / 1
// A ball at rest is worked out only once in eight steps (Indiana Jones 2008 has nine of them lying about, and each cost as much as the one in play). It wakes at once when something touches, moves or nudges it,
// when a flipper turns near it or the plunger moves under it, and when it moves by itself by as much as four thousandths of a millimeter
function asleep(b,dt,nz){const q=b.zz;if(!q||!b.live)return false;if(q.n<240)return false;
  if(nz||b.x!==q.x||b.y!==q.y||Math.abs(b.vx-q.vx)+Math.abs(b.vy-q.vy)>1e-3||b.cap!==q.cap||b.sway||b.tun>0||b.und||b.fall>0||b.air!==q.air){q.n=0;return false}
  if(!b.cap){if((PL.fireT>0||PL.pull>0||PL.held)&&laneBall(b)){q.n=0;return false}for(const f of flips)if((f.w||f.on)&&Math.hypot(b.x-f.px,b.y-f.py)<f.len+0.05){q.n=0;return false}}
  if((++q.k&7)===0)return false;if(b.cap)b.capT+=dt;if(b.still>0)b.still+=dt;return true}
function restSee(b){if(!b.live)return;const q=b.zz||(b.zz={x:9,y:9,ax:9,ay:9,vx:0,vy:0,n:0,k:0,cap:false,air:0}),d=Math.abs(b.x-q.ax)+Math.abs(b.y-q.ay);
  if(d>(q.n<240?2e-5:4e-6)||Math.abs(b.vx)+Math.abs(b.vy)>0.03||b.cap!==q.cap||b.air>0&&b.air!==q.air||b.ramp&&Math.abs(b.ramp.v||0)>0.01){q.n=0;q.ax=b.x;q.ay=b.y}else if(++q.n===240){q.ax=b.x;q.ay=b.y}q.x=b.x;q.y=b.y;q.vx=b.vx;q.vy=b.vy;q.cap=b.cap;q.air=b.air}
function physStep(dt){
  PT+=dt/SPD;if(SCR.vpm)SCR.vpm.$advance(dt/SPD);  /* a faster ball: only the ball's world runs faster, the machine and its clock don't */
  if(TABLE.spinners)for(const sp of TABLE.spinners){if(!sp.w&&!sp.a)continue;  /* a spinner turns, slows (its damping) and swings back to hanging straight down */
    const a0=sp.a;sp.w-=350*Math.sin(sp.a)*dt;sp.w*=Math.pow(sp.damp,dt*100);if(Math.abs(sp.w)<0.6&&Math.abs(Math.sin(sp.a))<0.02){sp.w=0;sp.a=Math.round(sp.a/(2*Math.PI))*2*Math.PI;continue}sp.a+=sp.w*dt;
    const k0=Math.floor((a0-Math.PI)/(2*Math.PI)),k1=Math.floor((sp.a-Math.PI)/(2*Math.PI));  // past the top (straight up) once more: one turn, the script's _Spin
    if(k0!==k1&&SCR.on&&sp.name)scriptFire(sp.name,'spin',[],null);if(Math.abs(sp.a)>2e4)sp.a%=2*Math.PI}
  for(const f of flips){
    const on=f.on&&!G.tilted;
    if(on)f.w+=f.sgn*3200*dt;else f.w-=f.sgn*1300*dt;
    const mx=on?40:20;if(Math.abs(f.w)>mx)f.w=Math.sign(f.w)*mx;
    f.a+=f.w*dt;
    if(f.sgn>0){if(f.a>f.up){f.a=f.up;f.w=0}if(f.a<f.rest){f.a=f.rest;f.w=0}}
    else{if(f.a<f.up){f.a=f.up;f.w=0}if(f.a>f.rest){f.a=f.rest;f.w=0}}
  }
  // plunger
  if(PL.fireT>0){PL.fireT-=dt;PL.pull=Math.max(0,PL.pull-dt*40)}
  else if(PL.held&&!PL.grab)PL.pull=Math.min(1,PL.pull+dt*1.5);
  const face=PL.rest-PL.travel*PL.pull;PL.col.ay=PL.col.by=face;
  const nz=nudgeQ.length?nudgeQ.shift():null;
  if(TABLE.vpx&&SCR.on)troughFeed(dt);
  for(let i=0;i<balls.length;i++){const b=balls[i];if(!asleep(b,dt,nz)){stepBall(b,dt,nz);restSee(b)}if(b.live&&!b.aux&&(!b.cap||PT-(b.movedT||-99)<5))SCR.ballT=PT}
  // ball against ball
  for(let i=0;i<balls.length;i++)for(let j=i+1;j<balls.length;j++){const a=balls[i],b=balls[j];
    if(!a.live||!b.live||a.ramp||b.ramp||a.tiny||b.tiny||(a.cap&&b.cap)||(a.m3||b.m3)&&Math.abs((a.m3?a.z:0)-(b.m3?b.z:0))>R*1.5)continue;
    let nx=b.x-a.x,ny=b.y-a.y;const d=Math.hypot(nx,ny);if(d>=2*R||d<1e-6)continue;nx/=d;ny/=d;
    // a ball held in a kicker (a captive ball, a locked ball) does not move: the other ball bounces off it
    const wa=a.cap?0:b.cap?2:1,wb=2-wa;
    const pen=(2*R-d)/2;a.x-=nx*pen*wa;a.y-=ny*pen*wa;b.x+=nx*pen*wb;b.y+=ny*pen*wb;
    const vn=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;if(vn<0){const k=-(1+0.9)*vn/2;a.vx-=k*nx*wa;a.vy-=k*ny*wa;b.vx+=k*nx*wb;b.vy+=k*ny*wb;
      if(-vn>0.15)SND.play('clack',[(a.x+b.x)/2,(a.y+b.y)/2,0.01],-vn)}}
  // drained balls
  for(let i=balls.length-1;i>=0;i--){const b=balls[i];if(b.drained){b.drained=false;
    const others=balls.filter(o=>o!==b&&o.live).length;
    if(others>0){balls.splice(i,1);if(b===ball)ball=balls[0];SND.play('drain',[0.24,0,0],0.7);game.ballLost(balls.length)}
    else game.drain()}}
}
const inPoly=(p,x,y)=>{let r=false;for(let i=0,n=p.length/2,j=n-1;i<n;j=i++){const xi=p[i*2],yi=p[i*2+1],xj=p[j*2],yj=p[j*2+1];if(((yi>y)!==(yj>y))&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)r=!r}return r};
// the triggers under a ball. Each works at its own height only: one on a ramp for a ball on that ramp, one down in a tunnel for a ball rolling there, one on the playfield not for a ball on a ramp above it
const inTunnel=s=>s.h&&s.h[1]<0.003;
// ---- ramps that are 3D models: the ball rolls on the model's own triangles. TABLE.m3: 9 corner numbers for each triangle, and a grid of 2 cm cells with the triangles a ball in that cell can touch
const M3C=0.02;
function m3Build(list){TABLE.m3=null;if(!list||!list.length)return;let n=0;for(const m of list)n+=m.ix.length/3;const T=new Float32Array(n*9),Z=new Float32Array(n*2),own=[],grid=new Map();let k=0;
  for(const m of list)for(let i=0;i+2<m.ix.length;i+=3){let x0=9,x1=-9,y0=9,y1=-9,z0=9,z1=-9;for(let j=0;j<3;j++){const o=m.ix[i+j]*3,x=m.v[o],y=m.v[o+1],z=m.v[o+2];T[k*9+j*3]=x;T[k*9+j*3+1]=y;T[k*9+j*3+2]=z;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);z0=Math.min(z0,z);z1=Math.max(z1,z)}
    Z[k*2]=z0;Z[k*2+1]=z1;own[k]=m.n.toLowerCase();const e=R+0.004;for(let gx=Math.floor((x0-e)/M3C);gx<=Math.floor((x1+e)/M3C);gx++)for(let gy=Math.floor((y0-e)/M3C);gy<=Math.floor((y1+e)/M3C);gy++){const q=gx*4096+gy;let g=grid.get(q);if(!g)grid.set(q,g=[]);g.push(k)}k++}
  TABLE.m3={T,Z,own,grid};console.log('ramps that are models: '+list.map(m=>m.n+' ('+m.ix.length/3+' triangles)').join(', '))}
const m3Cell=(x,y)=>TABLE.m3.grid.get(Math.floor(x/M3C)*4096+Math.floor(y/M3C)),m3P=[0,0,0];
// the point of triangle k nearest to a point, in m3P; returns the distance squared
function m3Near(k,x,y,z){const T=TABLE.m3.T,o=k*9,ax=T[o],ay=T[o+1],az=T[o+2],ux=T[o+3]-ax,uy=T[o+4]-ay,uz=T[o+5]-az,vx=T[o+6]-ax,vy=T[o+7]-ay,vz=T[o+8]-az,px=x-ax,py=y-ay,pz=z-az;
  const d1=ux*px+uy*py+uz*pz,d2=vx*px+vy*py+vz*pz,uu=ux*ux+uy*uy+uz*uz,uv=ux*vx+uy*vy+uz*vz,vv=vx*vx+vy*vy+vz*vz;let s,t;const det=uu*vv-uv*uv;
  if(det>1e-16){s=(vv*d1-uv*d2)/det;t=(uu*d2-uv*d1)/det}else s=t=-1;
  if(!(s>=0&&t>=0&&s+t<=1)){let best=1e9;const e=(bs,bt)=>{const ex=px-ux*bs-vx*bt,ey=py-uy*bs-vy*bt,ez=pz-uz*bs-vz*bt,d=ex*ex+ey*ey+ez*ez;if(d<best){best=d;s=bs;t=bt}};
    e(uu>0?clamp(d1/uu,0,1):0,0);e(0,vv>0?clamp(d2/vv,0,1):0);const wx=vx-ux,wy=vy-uy,wz=vz-uz,ww=wx*wx+wy*wy+wz*wz,q=ww>0?clamp(((px-ux)*wx+(py-uy)*wy+(pz-uz)*wz)/ww,0,1):0;e(1-q,q)}
  m3P[0]=ax+ux*s+vx*t;m3P[1]=ay+uy*s+vy*t;m3P[2]=az+uz*s+vz*t;return (x-m3P[0])**2+(y-m3P[1])**2+(z-m3P[2])**2}
// a ramp or a raised level that the script switches off (Collidable = 0) is not there for the balls, until it is switched on again: Super Mario's two hidden levels lie in the same place
function deckSync(){if(!TABLE||!TABLE.ramps||!SCR.objs)return;const on=q=>{const o=q.name&&SCR.objs.get(q.name.toLowerCase());return !(o&&o._col===false)};
  if(!TABLE.ramps0){TABLE.ramps0=TABLE.ramps;TABLE.floors0=FLOORS.slice()}TABLE.ramps=TABLE.ramps0.filter(on);const f=TABLE.floors0.filter(on),nw=f.filter(q=>q.float&&!FLOORS.includes(q));FLOORS.length=0;FLOORS.push(...f);
  /* a level that appears under a ball just kicked out at its height carries it */
  if(nw.length)for(const b of balls)if(b.live&&!b.cap&&!b.ramp&&!b.m3&&!b.floor&&b.air>0.02){const q=nw.find(q=>b.air>q.top-0.012&&b.air<q.top+0.02&&inPoly(q.p,b.x,b.y));if(q){b.lvl=b.floor=b.air=b.air0=q.top;b.z=0;b.vza=0}}}
const m3Off=n=>{const o=SCR.on&&SCR.objs?SCR.objs.get(n):null;return !!o&&(o._col===false||o.collidable===false)};
// is there a piece of such a ramp that a ball at this height can touch?
function m3Touch(x,y,h){const g=m3Cell(x,y);if(!g)return false;const Z=TABLE.m3.Z;for(const k of g)if(Z[k*2]<h+R*2&&Z[k*2+1]>h-0.002&&m3Near(k,x,y,h+R)<(R+0.003)**2&&!m3Off(TABLE.m3.own[k]))return true;return false}
// how high a solid block is (from the walls round it), 9 when not known
function solidTop(s){if(s.top===undefined){s.top=9;if(s.obj){let t=0;for(const c of COL)if(c.obj&&c.obj.toLowerCase()===s.obj)t=Math.max(t,c.top==null?9:c.top);if(t)s.top=t}}return s.top}
function m3Start(b,h,vz){b.m3={vz:vz||0,t:0,c:PT};b.z=h;b.lvl=b.floor=b.air=b.air0=b.vza=b.fall=0;b.onD=b.offD=null}
// a ceiling over a ramp: a ball whose middle is under it can't rise through it; its climb goes on along the ceiling
function roofs(b,m){for(const r of TABLE.roofs){if(m3Off(r.n))continue;const P=r.pts;for(let i=0;i<P.length-1;i++){const A=P[i],B=P[i+1],dx=B[0]-A[0],dy=B[1]-A[1],l2=dx*dx+dy*dy;if(!l2)continue;const u=((b.x-A[0])*dx+(b.y-A[1])*dy)/l2;if(u<0||u>1||Math.hypot(b.x-A[0]-dx*u,b.y-A[1]-dy*u)>A[3]+(B[3]-A[3])*u)continue;
    const z=A[2]+(B[2]-A[2])*u;if(b.z+R>=z||b.z+2*R<=z)continue;const l=Math.sqrt(l2),k=(B[2]-A[2])/l*((b.vx*dx+b.vy*dy)/l);b.z=Math.max(0,z-2*R);if(m.vz>k)m.vz=k;return}}}
const p0y=b=>b.pen.y;
function m3Under(b){b.m3=null;b.z=0;b.m3u=PT;b.lvl=b.floor=b.air=b.air0=b.vza=b.fall=0}  // from here the ball is on the flat table only, until it is clear of the ramp
function m3Step(b,dt){const m=b.m3,Z=TABLE.m3.Z,N=2,h0=dt/N;
  for(let n=0;n<N;n++){m.vz-=9.81*cS*h0;b.vy-=GY*h0;b.x+=b.vx*h0;b.y+=b.vy*h0;b.z+=m.vz*h0;
    for(let it=0;it<3;it++){const g=m3Cell(b.x,b.y);if(!g)break;let bd=R*R,bk=-1,qx=0,qy=0,qz=0;const cz=b.z+R;for(const k of g){if(Z[k*2]>cz+R||Z[k*2+1]<cz-R)continue;const d=m3Near(k,b.x,b.y,cz);if(d<bd&&!m3Off(TABLE.m3.own[k])){bd=d;bk=k;qx=m3P[0];qy=m3P[1];qz=m3P[2]}}
      if(bk<0)break;
      /* a ball on the table under a low ramp: the sheet's underside doesn't hold it (in Visual Pinball a sheet is only hit from its front). It rolls on under the ramp and comes out at the entrance, instead of wedging there (Batman's car and Joker ramps) */
      if(b.z<0.004&&m.vz<0.1&&qz-cz>0.35*Math.sqrt(bd)){m3Under(b);return false}
      let d=Math.sqrt(bd),nx,ny,nz;if(d<1e-6){nx=0;ny=0;nz=1;d=0}else{nx=(b.x-qx)/d;ny=(b.y-qy)/d;nz=(cz-qz)/d}const p=R-d;b.x+=nx*p;b.y+=ny*p;b.z+=nz*p;m.c=PT;
      const vn=b.vx*nx+b.vy*ny+m.vz*nz;if(vn<0){const e=vn<-0.35?1.25:1;b.vx-=e*vn*nx;b.vy-=e*vn*ny;m.vz-=e*vn*nz;if(vn<-0.5&&PT-(m.s||-9)>0.08){m.s=PT;SND.play('metal',[b.x,b.y,b.z],Math.min(1,-vn/3))}}}
    if(b.z<=0){b.z=0;if(m.vz<0)m.vz=m.vz<-0.4?-m.vz*0.2:0}
    const gl0=0.113+0.103*clamp(b.y/L,0,1)-2*R;if(b.z>gl0){b.z=gl0;if(m.vz>0)m.vz*=-0.3}}  /* the glass: 11 cm up at the front, 22 at the back, Visual Pinball's usual */
  if(TABLE.roofs&&TABLE.roofs.length)roofs(b,m);
  // down onto the top of a block (a slingshot): it rolls off there
  if(b.z>0.001&&m.vz<=0)for(const s of SOLIDS){if(b.x<s.x0||b.x>s.x1||b.y<s.y0||b.y>s.y1)continue;const t=solidTop(s);if(t>8||b.z>t||b.z<t-0.01||!inPoly(s.p,b.x,b.y))continue;b.z=t;m.vz=0;m.c=m.blk=PT}
  if(b.z<0.004&&PT-m.c<0.03&&Math.hypot(b.vx,b.vy)<0.05){m.w=(m.w||0)+dt;if(m.w>0.2){m3Under(b);return false}}else m.w=0;  /* pinned between the edge of a ramp and a wall */
  const f=1-0.05*dt;b.vx*=f;b.vy*=f;m.vz*=f;
  // the flat walls that are as high as the ball is now. What only has an outline on the playfield (a post, a model) is below a ball up on a ramp
  const h=b.z;b.floor=b.air=h;const cell=GRID.get(gkey(b.x,b.y));if(cell)for(const c of cell){if((h>0.02||h>0.008&&PT-(m.blk||-9)<0.05/* on top of a block: the outline of the model that dresses it must not fence the ball in there (Back to the Future's lane guides) */)&&c.top==null&&c.obj)continue;
    if(c.top!=null&&c.top>0.004&&h+R>c.top&&c.kind!=='gate'){  /* the middle of the ball is above the wall: it can only touch the wall's top edge */if(h>=c.top||c.api&&(c.api._drop||c.api._col===false))continue;const dx=c.bx-c.ax,dy=c.by-c.ay,l2=dx*dx+dy*dy,u=l2?clamp(((b.x-c.ax)*dx+(b.y-c.ay)*dy)/l2,0,1):0,ex=b.x-c.ax-dx*u,ey=b.y-c.ay-dy*u,ez=b.z+R-c.top,d=Math.hypot(ex,ey,ez);if(d>=R||d<1e-6)continue;const nx=ex/d,ny=ey/d,nz=ez/d,p=R-d;b.x+=nx*p;b.y+=ny*p;b.z+=nz*p;m.c=PT;const vn=b.vx*nx+b.vy*ny+m.vz*nz;if(vn<0){const e=vn<-0.35?1.25:1;b.vx-=e*vn*nx;b.vy-=e*vn*ny;m.vz-=e*vn*nz}continue}
    colSeg(c,b)}
  if(h<0.02){colSeg(PL.col,b);for(const c of DYNCOL)colSeg(c,b);for(const q of flips)if(!((q.z||0)>0.02))colFlip(q,b)}b.floor=b.air=b.air0=0;
  if(Math.hypot(b.vx,b.vy)>0.03)b.movedT=PT;
  /* at rest up on a part: soft taps, and after some ten seconds down to the table */
  if(h>=0.004&&!b.aux&&SCR.on&&Math.hypot(b.vx,b.vy)<0.03){m.r=(m.r||0)+dt;if(m.r>0.7){m.r=0;m.tap=(m.tap||0)+1;const w=Math.random()*Math.PI*2,v=Math.min(0.4,0.12+0.04*m.tap);if(m.tap>12){console.log('ball resting on a part at x '+b.x.toFixed(3)+' y '+b.y.toFixed(3)+': let down to the table');m3Under(b);b.vx=Math.cos(w)*0.4;b.vy=Math.sin(w)*0.4;return true}b.vx+=Math.cos(w)*v;b.vy+=Math.sin(w)*v}}else m.r=0;
  sensors(b,h);if(b.cap||!b.live||b.m3!==m)return true;
  if(SCR.on)for(const k of TABLE.kickers||[]){if(k.sub||Math.abs((k.z||0)-h)>0.02||(b.x-k.x)**2+(b.y-k.y)**2>(k.r*0.7)**2||(k.script&&k.script._en===false)||(TABLE.makers&&k.z>0.03&&TABLE.makers.has((k.name||'').toLowerCase()))||(b.kickK===k&&PT-b.kickT<0.6)||balls.some(o=>o!==b&&o.live&&o.cap&&o.capK===k))continue;
    b.m3=null;b.cap=true;b.capK=k;b.capT=0;b.vx=b.vy=0;scriptFire(k.name,'hit',[],b);return true}
  if(h>0.012){  // onto one of Visual Pinball's own ramps, or down onto an upper playfield
    for(const R2 of TABLE.ramps||[]){for(let i=0;i<R2.pts.length-1;i++){const A=R2.pts[i],B=R2.pts[i+1],dx=B[0]-A[0],dy=B[1]-A[1],l2=dx*dx+dy*dy;if(!l2)continue;const u=((b.x-A[0])*dx+(b.y-A[1])*dy)/l2;if(u<0||u>1)continue;const z=A[2]+(B[2]-A[2])*u;if(z<0.012||h>z+0.004||h<z-0.012||Math.hypot(b.x-A[0]-dx*u,b.y-A[1]-dy*u)>Math.max(A[3]+(B[3]-A[3])*u,0.012)||m3Touch(b.x,b.y,h))continue;
      const l=Math.sqrt(l2);b.m3=null;b.ramp={R:R2,s:clamp(R2.len[i]+l*u,0.002,R2.total-0.002),v:(b.vx*dx+b.vy*dy)/l};if(SCR.on&&R2.name)scriptFire(R2.name,'hit',[],b);return true}}
    if(m.vz<0&&PT-m.c>0.01)for(const q of FLOORS)if(q.float&&h<=q.top+0.002&&h>q.top-0.006&&b.x>q.x0&&b.x<q.x1&&b.y>q.y0&&b.y<q.y1&&inPoly(q.p,b.x,b.y)){b.m3=null;b.z=0;b.lvl=b.floor=q.top;return true}}
  else if(h<0.0006&&PT-m.c>0.03&&!m3Touch(b.x,b.y,0)){b.m3=null;b.z=0}
  return true}
function sensors(b,z){
  for(let i=0;i<SENS.length;i++){const s=SENS[i];if(!s.h&&(b.ramp||b.cap))continue;
    const d2=(b.x-s.x)**2+(b.y-s.y)**2,near=d2<s.r*s.r||(!!s.poly&&d2<0.04&&inPoly(s.poly,b.x,b.y))/* lying still a few millimeters beside a round switch in the row of waiting balls: our row isn't pushed up as tightly as Visual Pinball's (FunHouse's sw72: "ball missing") */||(TABLE.vpx&&s.y<0.2&&!s.poly&&s.r>=0.012&&d2<0.00044&&!b.cap&&!b.ramp&&(b.sin[i]||PT-(b.movedT||0)>0.3)&&Math.hypot(b.vx,b.vy)<0.05&&s.kind==='trigger');
    if(s.hole){if(near&&!b.cap&&!b.ramp&&z<0.01&&(d2<(s.r*0.6)**2?Math.hypot(b.vx,b.vy)<2.2:Math.hypot(b.vx,b.vy)<0.35/* a slow ball falls in over the rim too */)&&SCR.on&&!(b.kickT&&PT-b.kickT<0.8&&b.kickK&&b.kickK.sub)/* just thrown out of that tunnel: it comes up through this hole */&&intoHole(b,s))return;continue}
    const inn=near&&(!s.h||(inTunnel(s)?b.tun>0||b.und:!(b.tun>0||b.und)&&z>s.h[0]-0.012&&z<s.h[1]+0.008));
    if(inn&&!b.sin[i]){b.sin[i]=true;game.sensor(s,b);if(s.name)scriptFire(s.name,'hit',[],b)}else if(!inn&&b.sin[i]&&s.name)scriptFire(s.name,'unhit',[],b);b.sin[i]=inn}
}
// a hole in the playfield with no kicker in it: the ball drops in and rolls through the tunnel, over the switches there, to the hidden hole it comes up from (Twilight Zone's camera, piano and gumball machine)
function intoHole(b,s){
  const n=(s.name||'').toLowerCase().replace(/_?(hole|enter|entry)\d*$/,''),sub=(TABLE.kickers||[]).filter(k=>k.sub&&!(k.script&&k.script._en===false)&&!balls.some(o=>o!==b&&o.live&&o.cap&&o.capK===k)),D=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
  const own=sub.find(k=>(k.name||'').toLowerCase()===n),K=own||sub.filter(k=>k.y<s.y-0.02).sort((a,c)=>D(a,s)-D(c,s))[0];if(!K)return false;
  const via=[];if(!own){const sw=SENS.filter(q=>inTunnel(q)&&!q.hole&&q.y<s.y),H=SENS.filter(q=>q.hole),mine=sw.filter(q=>D(q,s)<0.2&&!H.some(h=>D(h,q)<D(s,q)-1e-6)).sort((a,c)=>D(a,s)-D(c,s))[0],last=sw.filter(q=>q!==mine&&D(q,K)<0.15).sort((a,c)=>D(a,K)-D(c,K))[0];if(mine)via.push(mine);if(last)via.push(last)}
  b.vx=b.vy=0;if(own||!goUnder(b,b.x,b.y,K)){tunnelTo(b,K,0.6);b.via=via}if(s.name)scriptFire(s.name,'hit',[],b);return true}
// the tunnels as the table's author built them: the ball rolls on the sunken floors, between their walls, over the switches, round the diverters the machine sets, and lines up behind a ball that is waiting
function underFloor(x,y,z){const U=TABLE.under;let best=null;
  for(const r of U.ramps)for(let i=0;i+1<r.length;i++){const p=r[i],q=r[i+1],dx=q[0]-p[0],dy=q[1]-p[1],l2=dx*dx+dy*dy;if(l2<1e-12)continue;let u=((x-p[0])*dx+(y-p[1])*dy)/l2;if(u<-0.05||u>1.05)continue;u=clamp(u,0,1);if(Math.hypot(p[0]+dx*u-x,p[1]+dy*u-y)>p[3]+(q[3]-p[3])*u+0.001)continue;const h=p[2]+(q[2]-p[2])*u;if(h<=z+0.006&&(!best||h>best.z))best={z:h,gx:(q[2]-p[2])*dx/l2,gy:(q[2]-p[2])*dy/l2}}
  for(const q of U.polys)if(q.z<=z+0.006&&(!best||q.z>best.z)&&inPoly(q.p,x,y))best={z:q.z,gx:0,gy:0};
  return best}
function goUnder(b,x,y,back){if(!TABLE.under)return false;const f=underFloor(x,y,0);if(!f||f.z>-0.008)return false;b.und={z:f.z,t:0,still:0,off:0,back};b.cap=true;b.capK={under:true,x,y};b.capT=0;b.x=x;b.y=y;b.vx=(Math.random()-0.5)*0.02;b.vy=-0.05;b.tun=0;b.ramp=null;b.kOverK=null;return true}
function underStep(b,dt){const o=b.und;o.t+=dt;b.movedT=PT;b.z=-0.04;
  const f=underFloor(b.x,b.y,o.z);if(f){o.z=f.z;o.off=0;b.vx-=9.81*0.7*f.gx*dt;b.vy-=9.81*0.7*f.gy*dt}else o.off+=dt;
  b.vy-=GY*dt;let sp=Math.hypot(b.vx,b.vy);if(sp>0){const d=Math.min(sp,0.04*dt);b.vx-=b.vx/sp*d;b.vy-=b.vy/sp*d}if(sp>2){b.vx*=2/sp;b.vy*=2/sp}
  b.x+=b.vx*dt;b.y+=b.vy*dt;
  const push=(cx,cy,min,e)=>{let nx=b.x-cx,ny=b.y-cy;const d=Math.hypot(nx,ny);if(d>=min||d<1e-7)return false;nx/=d;ny/=d;b.x=cx+nx*min;b.y=cy+ny*min;const vn=b.vx*nx+b.vy*ny;if(vn<0){b.vx-=(1+e)*vn*nx;b.vy-=(1+e)*vn*ny}return true};
  let queued=false;  /* waiting behind another ball or a gate the machine has closed */
  for(const c of TABLE.under.segs){if(c.top<o.z+0.004||c.bot>o.z+R*2)continue;if(b.x<Math.min(c.ax,c.bx)-R||b.x>Math.max(c.ax,c.bx)+R||b.y<Math.min(c.ay,c.by)-R||b.y>Math.max(c.ay,c.by)+R)continue;if(c.n){const w=SCR.objs&&SCR.objs.get(c.n);if(w&&(w._drop||w._col===false))continue}
    const dx=c.bx-c.ax,dy=c.by-c.ay,l2=dx*dx+dy*dy;const u=l2?clamp(((b.x-c.ax)*dx+(b.y-c.ay)*dy)/l2,0,1):0;if(push(c.ax+dx*u,c.ay+dy*u,R*0.8/* a little slack where tunnels meet */,0.2)&&c.gate)queued=true}
for(const q of balls)if(q!==b&&q.live&&(q.und||(q.cap&&!(q.tun>0)&&q.capK&&q.capK.sub))&&push(q.x,q.y,2*R,0.1)&&(!o.back||Math.hypot(q.x-o.back.x,q.y-o.back.y)<Math.hypot(b.x-o.back.x,b.y-o.back.y)))queued=true;
  sensors(b,-0.04);if(!b.und||!b.live)return;
  for(const k of TABLE.kickers){if(!k.sub||(k.script&&k.script._en===false)||Math.hypot(k.x-b.x,k.y-b.y)>Math.max(k.r*0.5,0.009)||balls.some(q=>q!==b&&q.live&&q.cap&&q.capK===k))continue;b.und=null;b.capK=k;b.capT=0;b.vx=b.vy=0;scriptFire(k.name,'hit',[],b);return}
  sp=Math.hypot(b.vx,b.vy);o.still=sp<0.02&&!queued?o.still+dt:0;
  if(o.off>0.25||o.still>1||(o.t>12&&!queued)){const K=o.back||TABLE.kickers.filter(k=>k.sub).sort((a,c)=>Math.hypot(a.x-b.x,a.y-b.y)-Math.hypot(c.x-b.x,c.y-b.y))[0];if(!(o.off>0.25)&&K&&balls.some(q=>q!==b&&q.live&&q.cap&&q.capK===K)){o.still=o.t=0;return}  /* the place ahead is taken: wait here */console.log('tunnel: carried a ball on from x '+b.x.toFixed(3)+' y '+b.y.toFixed(3)+(o.off>0.25?' (no floor)':' (stopped)'));b.und=null;if(K)tunnelTo(b,K,0.6)}
}
function tunnelTo(b,K,v){b.cap=true;b.capK=K;b.capT=0;b.kOverK=null;b.via=null;b.tun=0.1+Math.min(1.5,Math.hypot(K.x-b.x,K.y-b.y)/Math.max(0.5,v))}
// a corner with no way on that a ball fits through (Super Mario World, beside the captive balls): over the parts that hold it, to the nearest place further down where it lies free and can roll on
// a table with a real trough (FunHouse): the balls under the apron lie one behind another, the first one held by the hole that serves it. They wait there, they aren't stuck
function inQueue(b){if(laneBall(b))return false;if(TABLE.plung2&&TABLE.plung2.some(q=>Math.abs(b.x-q.x)<q.hw&&b.y<q.rest+R+0.012)){if(!b.p2T||PT-b.p2T>20){b.p2T=PT;toast('The ball waits on the second plunger: pull and let go',4000)}return true}if(TABLE.feed&&TABLE.feed.at&&TABLE.feed.at.some(p=>Math.hypot(p[0]-b.x,p[1]-b.y)<0.03))return true;  /* on one of the row's own places, alone */const seen=new Set([b]);let at=[b];for(let n=0;n<8&&at.length;n++){const nx=[];for(const p of at)if((TABLE.kickers||[]).some(k=>k.y<0.22&&/rel|trough|feed/i.test(k.name||'')&&!/drain|outhole/i.test(k.name||'')&&!(Math.abs(k.x-PL.x)<PL.hw)&&Math.hypot(k.x-p.x,k.y-p.y)<0.068))return true;  /* or next to that hole, empty while its ball is in play */for(const p of at)for(const o of balls)if(o.live&&!seen.has(o)&&o.y<0.22&&Math.hypot(o.x-p.x,o.y-p.y)<0.068/* small walls keep them apart */){if(o.cap&&!o.und)return true;seen.add(o);nx.push(o)}at=nx}return false}
// that row moves up by its own weight in a real machine. Here: the places are remembered when the row is full, and when the first one is empty the balls go on to the next place
function troughFeed(dt){const F=TABLE.feed||(TABLE.feed={t:0,K:undefined,at:null});if((F.t+=dt)<0.25)return;F.t=0;
  if(F.K===undefined)F.K=(TABLE.kickers||[]).find(k=>k.y<0.22&&/rel|trough|feed/i.test(k.name||'')&&!/drain|outhole/i.test(k.name||'')&&!(Math.abs(k.x-PL.x)<PL.hw))||null;const K=F.K;if(!K)return;
  const first=balls.find(b=>b.live&&b.cap&&b.capK===K),row=balls.filter(b=>b.live&&!b.cap&&!b.ramp&&!b.lvl&&b.y<0.2&&b.y<K.y&&Math.hypot(b.vx,b.vy)<0.08&&Math.hypot(b.x-K.x,b.y-K.y)<0.2&&inQueue(b)).sort((p,q)=>Math.hypot(p.x-K.x,p.y-K.y)-Math.hypot(q.x-K.x,q.y-K.y));
  if(first&&row.length&&(!F.at||row.length>=F.at.length)&&row.every(b=>(b.rowT=(b.rowT||0)+1)>4)){const at=row.map(b=>[b.x,b.y]);if(!F.at||at.length>F.at.length)F.at=at}
  if(!F.at||!row.length)return;if(!first){const b=row[0];if((b.rowW=(b.rowW||0)+1)<3)return;b.rowW=0;Object.assign(b,{x:K.x,y:K.y,z:(K.z||0)-0.004,vx:0,vy:0,cap:true,capK:K,capT:0,still:0,anc:null,nud:null});scriptFire(K.name,'hit',[],b);return}
  for(let i=0;i<row.length&&i<F.at.length;i++){const b=row[i],p=F.at[i];if(Math.hypot(b.x-p[0],b.y-p[1])>0.012&&Math.hypot(p[0]-K.x,p[1]-K.y)<Math.hypot(b.x-K.x,b.y-K.y)&&!balls.some(o=>o!==b&&o.live&&Math.hypot(o.x-p[0],o.y-p[1])<2*R-0.002)){b.x=p[0];b.y=p[1];b.vx=b.vy=0;b.still=0;b.anc=null;return}}}
function hopOut(b){if(b.lvl||b.floor||b.air||b.y<0.2)return false;const C=COL.concat(DYNCOL).filter(c=>c&&c.ax!==undefined&&!(c.bot>0.004)&&!(c.api&&(c.api._drop||c.api._col===false||c.api._open))&&Math.min(c.ax,c.bx)<b.x+0.12&&Math.max(c.ax,c.bx)>b.x-0.12&&Math.min(c.ay,c.by)<b.y+0.02&&Math.max(c.ay,c.by)>b.y-0.2),
    free=(x,y)=>x>R&&x<W-R&&!(TABLE.outer&&!inPoly(TABLE.outer,x,y))&&C.every(c=>{const dx=c.bx-c.ax,dy=c.by-c.ay,l2=dx*dx+dy*dy||1e-9,t=clamp(((x-c.ax)*dx+(y-c.ay)*dy)/l2,0,1);return Math.hypot(x-c.ax-dx*t,y-c.ay-dy*t)>R+(c.r||0)+0.001})&&!balls.some(o=>o!==b&&o.live&&Math.hypot(o.x-x,o.y-y)<2*R+0.002);
  let best=null;for(let dy=0.024;dy<0.13;dy+=0.006)for(let dx=-0.06;dx<=0.0601;dx+=0.006){const d=Math.hypot(dx,dy);if(best&&d>=best[0])continue;const x=b.x+dx,y=b.y-dy;if(free(x,y)&&free(x,y-0.02)&&free(x,y-0.045))best=[d,x,y]}
  if(!best)return false;console.log('ball in a corner at x '+b.x.toFixed(3)+' y '+b.y.toFixed(3)+': over the edge to x '+best[1].toFixed(3)+' y '+best[2].toFixed(3));b.x=best[1];b.y=best[2];b.vx=0;b.vy=-0.25;b.slim=0;b.anc=b.nud=null;b.still=0;b.srch=0;return true}
function targetThrough(b){for(const c of COL.concat(DYNCOL)){if(!c||c.kind!=='target'||c.ax===undefined||(c.api&&c.api._drop))continue;  /* caught behind a raised drop target: let it through to the front */const tx=c.bx-c.ax,ty=c.by-c.ay,l2=tx*tx+ty*ty||1e-9;let t=((b.x-c.ax)*tx+(b.y-c.ay)*ty)/l2;t=t<0?0:t>1?1:t;const px=c.ax+tx*t,py=c.ay+ty*t,d=Math.hypot(px-b.x,py-b.y);if(d>R+0.006||d<1e-5||py>=b.y)continue;b.x=px+(px-b.x)/d*(R+0.002);b.y=py+(py-b.y)/d*(R+0.002);b.vx=(px-b.x)*-6;b.vy=-0.2;b.shk=b.srch=0;return true}
  return false}
// a ball going through a gate: the gate swings, and the script hears of it
function gatePass(b){if(b.gx!==undefined&&!b.cap&&Math.hypot(b.x-b.gx,b.y-b.gy)<0.03)for(const g of TABLE.gates){const s0=(b.gx-g.ax)*g.ow[0]+(b.gy-g.ay)*g.ow[1],s1=(b.x-g.ax)*g.ow[0]+(b.y-g.ay)*g.ow[1];if((s0<0)===(s1<0))continue;const dx=g.bx-g.ax,dy=g.by-g.ay,u=((b.x-g.ax)*dx+(b.y-g.ay)*dy)/(dx*dx+dy*dy||1);if(u<0||u>1)continue;
      const h=b.ramp?b.z||0:Math.max(b.z||0,b.lvl||0,b.air||0);if(Math.abs(h-g.z)>0.02||PT-g.t<0.1)continue;g.t=PT;const o=SCR.objs&&SCR.objs.get(g.n);if(o&&!o._open){SND.play('metal',[b.x,b.y,g.z],0.25);scriptFire(g.n,'hit',[],b)}}
    b.gx=b.x;b.gy=b.y}
function stepBall(b,dt,nz){
  if(!b.live){b.cage=null;return}if(b.tst){if(b.y>0.07){b.movedT=PT;b.still=0;b.anc=b.nud=null}if((b.wn=(b.wn||0)+1)%8===0&&b.way.length<9000)b.way.push(b.x,b.y,(b.ramp||b.m3?b.z:Math.max(b.lvl||0,b.air||0))>0.02)}/* a test ball of the editor: nothing helps it on when it is stuck, as that is what the test is for */if(SCR.on&&TABLE.gates&&TABLE.gates.length)gatePass(b);if(b.aux&&!b.hid&&!b.cage&&(laneBall(b)||(SCR.started&&!b.cap&&(b.ramp||b.y>0.2)&&Math.hypot(b.vx,b.vy)+(b.ramp?Math.abs(b.ramp.v||0):0)>0.3&&(b.hx===undefined||Math.hypot(b.x-b.hx,b.y-b.hy)>0.12))))b.aux=false;  /* out on the table during a game, away from where it was made: a ball like any other (Star Trek TNG fills its lock holes before the game and shoots those balls out later) */if(b.slim>0)b.slim-=dt;
  if(!b.cap&&(b.ramp?Math.abs(b.ramp.v||0)>0.02:Math.hypot(b.vx,b.vy)>0.05))b.movedT=PT;
  if(b.hx!==undefined&&Math.hypot(b.x-b.hx,b.y-b.hy)>0.15)b.hx=undefined;  /* it has left for the table: a ball like any other, made in a hole that waits with the others (Back to the Future's kicker1) */
  /* a helper ball under the apron, let go on a little slope of its own: it rocks there and the script moves a toy with it (Metallica's Sparky) */
  if(b.hx!==undefined&&!b.cap&&b.sway===undefined)b.sway=b.hy<0.12&&b.hx<PL.x-0.08&&Math.hypot(b.x-b.hx,b.y-b.hy)<0.004&&(TABLE.ramps||[]).some(r=>r.pts.some(p=>Math.hypot(p[0]-b.hx,p[1]-b.hy)<0.012));
  if(b.sway&&!b.cap){b.hid=b.aux=true;b.vx-=((b.x-b.hx)*400+b.vx*3)*dt;b.vy-=((b.y-b.hy)*400+b.vy*3)*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.still=0;b.movedT=PT;return}
  if(b.hx!==undefined&&!b.cap&&Math.hypot(b.x-b.hx,b.y-b.hy)<0.03){b.movedT=PT;b.still=0;b.anc=null}  /* a captive ball at home in its pen is not stuck (Cyber Race: the shakes threw them out) */
  // (flippers thinner than 4 mm are no flippers but an author's hidden helpers that turn a door or a toy: a ball is never held on one, Serious Sam II)
  // a ball that has sat still for 4 s somewhere it can't be played (wedged in a notch under a ramp or plastic) gets the small shake a real cabinet would give it; not on a flipper, in the plunger lane or by a hole
  /* at rest on a raised level below that level's own flippers, beside the hole there: nobody can reach it, so the hole takes it (Super Mario's kart track) */
  if(TABLE.vpx&&!b.cap&&!b.aux&&!b.ramp&&b.lvl>=0.03&&b.movedT!==undefined&&PT-b.movedT>1.5){const F=flips.filter(f=>!(f.r1<0.004)&&Math.abs((f.z||0)-b.lvl)<0.02);if(F.length&&F.every(f=>b.y<f.py-0.035)){const k=(TABLE.kickers||[]).find(k=>k.z&&Math.abs(k.z-b.lvl)<0.012&&!(k.script&&k.script._en===false)&&Math.hypot(b.x-k.x,b.y-k.y)<0.06);if(k){b.x=k.x;b.y=k.y;b.kickK=null;b.movedT=PT}}}
  if(TABLE.vpx&&!b.cap&&!b.aux&&!b.ramp&&b.movedT!==undefined&&PT-b.movedT>4&&!(typeof laneBall==='function'&&laneBall(b))&&!flips.some(f=>!(f.r1<0.004)&&!((f.z||0)>0.02&&!b.lvl)&&Math.hypot(b.x-f.px,b.y-f.py)<f.len+0.04)&&!(TABLE.kickers||[]).some(k=>Math.hypot(b.x-k.x,b.y-k.y)<0.035)&&!(SCR.on&&b.y<0.2&&inQueue(b))){
    const a=Math.random()*Math.PI*2;b.shk=PT-(b.shkT===undefined?-99:b.shkT)<7?(b.shk||0)+1:0;b.shkT=PT;nudged(b);const sv=0.25*Math.min(4,1+0.6*b.shk);b.vx+=Math.cos(a)*sv;b.vy+=Math.sin(a)*sv+0.1;  /* stronger each time it stays stuck */
    if(b.shk>=2)targetThrough(b);if(b.shk>=3){b.slim=1.2;b.slimK=0.72}  /* shaking does not help: it sits on a gap a little too narrow for it, so it gets squeezed through */
    b.movedT=PT;console.log('stuck ball shaken loose at x '+b.x.toFixed(3)+' y '+b.y.toFixed(3))}
  if(b.und){if(b.cap&&b.capK&&b.capK.under){underStep(b,dt);return}b.und=null}
  /* it rolled back into the hole that only serves balls, and the script has not kicked it out: on to the lane, behind the balls that wait there */
  if(b.cap&&b.rolled&&b.rolled===b.capK&&b.capT>4&&TABLE.serve&&TABLE.serve.has((b.capK.name||'').toLowerCase())){let y=PL.rest+R+0.004;for(const o of balls)if(o!==b&&o.live&&!o.cap&&laneBall(o))y=Math.max(y,o.y+2*R+0.002);console.log('ball moved on from '+b.capK.name+' to the plunger lane');Object.assign(b,{cap:false,capK:null,rolled:null,x:PL.x,y,z:0,vx:0,vy:0,ramp:null,air:0,floor:0,lvl:0,kickT:PT,movedT:PT})}
  if(b.cap){const K=b.capK||SAU;b.anc=b.nud=null;if(b.capT<0.01)b.still=0;  /* a ball held by a hole isn't stuck: the count from before it was caught ran on, and a good kick was stopped by a shake for a stuck ball (Cyclone's side channel) */b.capT+=dt;b.m3=null;if(b.tiny){b.vx=b.vy=0;b.z=K.z;return}
    /* free play (no script): the drain takes the ball, any other hole gives it back after a moment, towards the middle of the table */
    if(TABLE.vpx&&!SCR.on&&b.capK&&!K.under&&!(b.tun>0)&&!K.to&&!(K.y<L*0.3&&Math.abs(K.x-PL.x)<PL.hw+0.015)){if(K.y<L*0.13||/drain|outhole|trough/i.test(K.name||'')){b.cap=false;b.capK=null;b.live=false;b.drained=true;b.lostWhy='drained in '+K.name;return}
      if(b.capT>1.4){K.$s=K.$t!==undefined&&PT-K.$t<3.2?(K.$s||0)+1:0;if(K.$s>7&&!TABLE.comet){K.$s=0;K.$n=0;K.$ok=0;K.$t=undefined;b.cap=false;b.capK=null;b.kickK=null;b.ramp=null;b.x=PL.x;b.y=PL.rest+R+0.004;b.z=0;b.vx=b.vy=0;b.lvl=b.floor=b.air=0;toast('That hole only lets the ball go under its own rules: back to the plunger');return}  /* tried every way out (AC/DC's bell) */K.$n=K.$t!==undefined&&PT-K.$t<3?(K.$n||0)+1:K.$ok||0;K.$ok=K.$n;K.$t=PT;  /* fell straight back in: another direction, and the one that worked is kept */
        const a0=Math.atan2(L*0.3-K.y,W/2-K.x)+[0,0.7,-0.7,1.4,-1.4,2.1,-2.1,3.1][K.$n%8],dx=Math.cos(a0),dy=Math.sin(a0),l=1,v=1.1+Math.random()*0.3+0.15*Math.min(4,K.$n>>3),up=(K.z||0)>0.03?FLOORS.find(f=>f.float&&Math.abs(f.top-K.z)<0.006):null;b.cap=false;b.capK=null;b.kickK=K;b.kickT=PT;b.z=0;b.vx=dx/l*v;b.vy=dy/l*v;if(up)b.lvl=b.floor=up.top;SND.play('kick',[K.x,K.y,0],0.7);addScore(1000);return}}
    // tunnels under the playfield: the ball drops through the hole and rolls, out of sight, to the hidden hole at the other end
    if(b.tun>0){b.tun-=dt;b.z=-0.04;b.movedT=PT;if(b.via&&b.via.length){const q=b.via[0],d=Math.hypot(q.x-b.x,q.y-b.y),st=0.6*dt;if(d<=st+1e-4){b.via.shift();b.tun=0.1+Math.hypot(K.x-b.x,K.y-b.y)/0.6}else{b.x+=(q.x-b.x)/d*st;b.y+=(q.y-b.y)/d*st;b.tun+=dt;sensors(b,-0.04);return}}const f=Math.min(1,dt/Math.max(dt,b.tun+dt));b.x+=(K.x-b.x)*f;b.y+=(K.y-b.y)*f;b.vx=b.vy=0;sensors(b,-0.04);if(b.tun<=0&&balls.some(q=>q!==b&&q.live&&q.cap&&q.capK===K&&!(q.tun>0)))b.tun=0.05;  /* another ball still waits there */if(b.tun<=0){b.tun=0;b.x=K.x;b.y=K.y;b.capT=0;scriptFire(K.name,'hit',[],b)}return}
    if(K.to&&b.capT>0.15){const q=TABLE.kickers.find(q=>q.name===K.to);if(q){if(!goUnder(b,K.x,K.y,q))tunnelTo(b,q,0.8);return}}
    // a fall-through hole in the shooter lane: the ball goes down under the playfield and comes back to the plunger
    if(K.ft&&b.capT>1.5&&Math.abs(K.x-PL.x)<PL.hw+0.01){b.cap=false;b.capK=null;b.x=PL.x;b.y=PL.rest+R+0.002;b.z=0;b.vx=b.vy=0;b.kickT=PT;return}
    /* a held ball that the script itself carries about (the two at Indiana Jones' Temple of Doom) stays where the script puts it: pulled back to its hole in between, it shook */
    if(b.scT!==undefined&&PT-b.scT<0.25){if(b.zo&&b.zo.k===K)b.z=(b.zo.v-(TABLE.J&&TABLE.J.zBase||0))*VPXK-R;b.vx=b.vy=0;return}
    if(K.ft&&K.z>0.03&&SCR.on&&b.capT>0.08&&!b.aux){b.cap=false;b.capK=null;b.z=0;b.vx=b.vy=0;b.fall=0.05;b.air=b.air0=b.vza=b.lvl=b.floor=0;b.kickK=K;b.kickT=PT;SND.play('rampout',[b.x,b.y,0],0.6);return}  /* caught some other way: a fall-through hole still lets it drop */
    b.x+=(K.x-b.x)*Math.min(1,dt*20);b.y+=(K.y-b.y)*Math.min(1,dt*20);b.z=Math.max((K.z||0)-0.0075,b.z-dt*0.06);b.vx=b.vy=0;return}
  if(b.offD&&laneBall(b))b.offD=null;
  if(b.ramp){if(b.ramp.R)vpRampStep(b,dt);else rampStep(b,dt);return}
  if(TABLE.m3&&b.m3u){if(b.lvl||b.ramp||b.air>0||b.floor>0||!m3Touch(b.x,b.y,0))b.m3u=0}
  if(TABLE.m3){if(!b.m3&&!b.m3u&&!(b.z<-0.01)){let h=Math.max(b.lvl||0,b.floor||0,b.air||0);const kk=b.kickK;if(kk&&PT-b.kickT<0.03&&kk.z>0.02&&!kk.sub)h=Math.max(h,kk.z);  /* thrown out of a hole up on such a ramp */if(m3Touch(b.x,b.y,h))m3Start(b,h,b.vza)}if(b.m3){if(nz){b.vx+=nz[0];b.vy+=nz[1]}m3Step(b,dt);return}}
  if(b.fall>0)b.fall=Math.max(0,b.fall-dt*0.6);
  b.z=0;
  b.vy-=GY*dt;
  if(nz){b.vx+=nz[0];b.vy+=nz[1]}
  // saucer dip
  if(TABLE.comet){const dx=SAU.x-b.x,dy=SAU.y-b.y,d=Math.hypot(dx,dy);
   if(d<0.024&&d>1e-5){const a=3.0*(1-d/0.024);b.vx+=dx/d*a*dt;b.vy+=dy/d*a*dt;
     const sp=Math.hypot(b.vx,b.vy);if(d<0.007&&sp<0.75&&G.mode!=='attract'&&!balls.some(o=>o.cap)){b.cap=true;b.capK=SAU;b.capT=0;game.saucer(b)}}}
  // a hole cut into the playfield, with a tunnel below it (under Starship Troopers' magnets)
  if(TABLE.holes&&SCR.on&&!b.cap&&!b.ramp&&!b.lvl&&!b.air&&!b.m3&&(b.z||0)<0.004&&!(b.kickT&&PT-b.kickT<0.8&&b.kickK&&b.kickK.sub)&&Math.hypot(b.vx,b.vy)<2.2)for(const h of TABLE.holes)if(inPoly(h.p,b.x,b.y)&&!h.c.some(n=>{const w=SCR.objs&&SCR.objs.get(n);return !w||!(w._drop||w._col===false)})){
    const f=underFloor(b.x,b.y,0),K=f&&f.z<-0.02&&TABLE.kickers.filter(k=>k.sub&&!(k.script&&k.script._en===false)).sort((p,q)=>Math.hypot(p.x-b.x,p.y-b.y)-Math.hypot(q.x-b.x,q.y-b.y))[0];if(K&&goUnder(b,b.x,b.y,K))return}
  // a hole cut into a raised playfield (Addams Family's chair, swamp and bookcase)
  if(TABLE.pit&&SCR.on&&!b.cap&&!b.ramp&&!b.lvl&&!b.air&&!b.m3&&b.y>0.1&&(b.z||0)<0.004&&!(b.kickT&&PT-b.kickT<0.8&&b.kickK&&b.kickK.sub)&&Math.hypot(b.vx,b.vy)<2.2&&!inPoly(TABLE.pit.pts,b.x,b.y)&&!TABLE.pit.lids.some(l=>inPoly(l,b.x,b.y))){
    const K=TABLE.kickers.filter(k=>k.sub&&!(k.script&&k.script._en===false)).sort((p,q)=>Math.hypot(p.x-b.x,p.y-b.y)-Math.hypot(q.x-b.x,q.y-b.y))[0];if(K&&goUnder(b,b.x,b.y,K))return}
  if(TABLE.kickers)for(const k of TABLE.kickers){if(k.sub&&!k.open||k.script&&k.script._en===false||serveHole(k))continue;  /* a hole that is switched off: the ball rolls over it */if(k.z&&Math.max(b.z||0,b.floor||0)<k.z-0.015)continue;  // a kicker up on a raised level only catches balls up there
    if(Math.max(b.z||0,b.floor||0)>(k.z||0)+0.025)continue;  // nor does a hole catch a ball rolling over it on a raised level above (Visual Pinball's hit height, 40 units)
    if(TABLE.gen&&k.name==='BallRelease')continue;if(k.z>0.03&&TABLE.makers&&TABLE.makers.has((k.name||'').toLowerCase()))continue;  /* a table we make: the hole that serves the ball lies in the plunger lane; a soft shot that rolls back must not fall in again, as nothing would kick it out */
    const dx=k.x-b.x,dy=k.y-b.y,d=Math.hypot(dx,dy);
    if(b.outK===k){if(d>k.r*0.75||PT-b.kickT>3)b.outK=null;else continue}  /* just kicked out of this hole: it has to be clear of it before it can fall in again (Cyber Race's garage) */
    if(d<Math.max(k.r*1.1,0.02)&&d>1e-5&&!(b.kickT&&PT-b.kickT<0.6)){const a=2.5*(1-d/Math.max(k.r*1.1,0.02));b.vx+=dx/d*a*dt;b.vy+=dy/d*a*dt}  // (not a ball just kicked out of a hole nearby)
    // a ball that crosses a hole fast and comes back over it within 1.5 s (bounced off the wall behind) drops in
    const inC=d<Math.max(k.r*0.45,0.009)  /* a small saucer still takes a ball resting in it */;if(inC&&!b.cap&&(b.kOverK!==k||PT-b.kOverT>1.5)){b.kOverK=k;b.kOverT=PT;b.kOverOut=false}else if(!inC&&b.kOverK===k)b.kOverOut=true;
    const back=b.kOverK===k&&b.kOverOut&&PT-b.kOverT<1.5;
    const fromDrain=SCR.on&&b.kickK&&b.kickK!==k&&k.y<0.2&&b.kickK.y<0.2&&/drain|outhole/i.test(b.kickK.name||'')&&PT-b.kickT<0.6&&Math.hypot(k.x-b.kickK.x,k.y-b.kickK.y)<0.25&&Math.abs(k.x-PL.x)>PL.hw+0.01;  /* the drain kicks the ball over to the row of holes where the balls wait: the first empty one catches it, or it bounces off the next ball and falls back into the drain for ever (Back to the Future) */
    if(inC&&(TABLE.old||fromDrain||Math.hypot(b.vx,b.vy)<(k.to?(Math.abs(k.x-PL.x)<PL.hw+0.01?9:2):k.open?2.2:1.2)||(back&&Math.hypot(b.vx,b.vy)<3))&&!b.cap&&!balls.some(o=>o!==b&&o.live&&o.cap&&o.capK===k)&&!(b.kickT&&PT-b.kickT<(b.kickK&&b.kickK!==k?(Math.hypot(k.x-b.kickK.x,k.y-b.kickK.y)>0.25/* far from the hole it was kicked out of: a shot like any other (Star Trek TNG's plunger sends the ball into a hole at the top within half a second) */||TABLE.old||fromDrain||(/trough/i.test(k.name||'')&&/trough|drain/i.test(b.kickK.name||''))||(k.y<0.2&&b.kickK.y<0.2&&Math.hypot(k.x-b.kickK.x,k.y-b.kickK.y)<0.16/* Tales of the Arabian Nights' drain sw35 is 136 mm from sw34: the ball flew over it, bounced off the next one and rolled back for ever */)||(Math.hypot(b.vx,b.vy)<0.5&&Math.hypot(k.x-b.kickK.x,k.y-b.kickK.y)<0.05)/* a lock lane: a soft kick moves the ball one hole on (Twilight Zone's sw85, sw84, sw88) */?0.012:0.6):0.25)  /* old tables, and the row of holes under the apron where the balls wait (Twilight Zone's sw25, sw17, sw16, sw15): the next hole catches at once (Blues Brothers kicks the drained ball from one hole straight into another) */)&&!(k.script&&k.script._en===false)){if(SCR.on){b.rolled=k;b.cap=true;b.capK=k;b.capT=0;b.vx=b.vy=0;scriptFire(k.name,'hit',[],b);return}if(k.drain){b.live=false;b.drained=true;return}b.cap=true;b.capK=k;b.capT=0;game.kicker(b,k);return}}
  let sp=Math.hypot(b.vx,b.vy);
  if(sp>0){const dec=Math.min(sp,0.05*dt);b.vx-=b.vx/sp*dec;b.vy-=b.vy/sp*dec}
  if(sp>8){b.vx*=8/sp;b.vy*=8/sp}
  const py=b.y;
  b.x+=b.vx*dt;b.y+=b.vy*dt;
  // into the ramp mouth?
  const px0=b.x-b.vx*dt;
  if(TABLE.ramps&&!b.fall)for(const Rp of TABLE.ramps){for(const end of Rp.ends){const dx=b.x-end.x,dy=b.y-end.y,lon=dx*end.dx+dy*end.dy,pl=(px0-end.x)*end.dx+(py-end.y)*end.dy,lat=Math.abs(-dx*end.dy+dy*end.dx);if(end.z&&!(Math.abs((b.floor||0)-end.z)<0.008))continue;
    if(pl<0&&lon>=0&&lat<end.hw&&b.vx*end.dx+b.vy*end.dy>(end.z?0.03:0.2)){b.ramp={R:Rp,s:end.s===0?0.002:Rp.total-0.002,v:(b.vx*end.dx+b.vy*end.dy)*(end.s===0?1:-1)};b.lvl=b.floor=b.air=b.air0=b.vza=0;  /* the ramp sets its height from here on */SND.play('rampin',[b.x,b.y,0],0.7);if(SCR.on&&Rp.name)scriptFire(Rp.name,'hit',[],b);return}}}
  if(TABLE.comet&&py<RAMP_MOUTH.y&&b.y>=RAMP_MOUTH.y&&b.vy>0&&b.x>RAMP_MOUTH.x0+0.004&&b.x<RAMP_MOUTH.x1-0.004){
    const d=rampAt(0).d,v=b.vx*d[0]+b.vy*d[1];b.ramp={s:0.002,v:Math.max(0.2,v)};SND.play('rampin',[b.x,b.y,0],Math.min(1,v/2));return}
  // a vertical U-turn at the end of a lane: with enough speed the ball goes up and over, back onto the upper playfield above; else it rolls back
  if(TABLE.vturns&&b.vy>0&&!b.lvl&&!b.air&&!(b.floor>0.012))for(const v of TABLE.vturns){if(b.x<v.x0||b.x>v.x1||b.y<v.y1-R-0.014||b.y>v.y1)continue;
    let f=null,y=0;for(const q of FLOORS){if(!q.float||q.top>v.z||b.x<q.x0||b.x>q.x1)continue;for(let t=v.y1;t>v.y0-0.05;t-=0.002)if(inPoly(q.p,b.x,t)&&inPoly(q.p,b.x,t-0.006)){f=q;y=t-0.006;break}if(f)break}
    if(!f)continue;const v2=b.vy*b.vy-2*9.81*(f.top+R);if(v2<0.04)continue;b.y=y;b.lvl=b.floor=f.top;b.vy=-Math.sqrt(v2)*0.8;b.vx*=0.6;b.fall=b.air=b.air0=b.vza=0;SND.play('rampin',[b.x,b.y,0],0.7);return}
  // on a raised floor (a lifted shooter lane) the ball rides above low guides there
  /* free play on a raised main playfield: a ball back from a ramp or a hole lies up there again, but not over the opening of the small lower one */
  if(TABLE.base&&!SCR.on&&!b.lvl&&!b.ramp&&!(b.z<-0.02)&&(!FLOORS.some(f=>!f.float&&f.top<0.03&&inPoly(f.p,b.x,b.y))||laneBall(b)))b.lvl=TABLE.base;
  b.floor=0;let onF=false,deck=null;for(const f of FLOORS){if(b.x<f.x0||b.x>f.x1||b.y<f.y0||b.y>f.y1)continue;const p=f.p,n=p.length/2;let ins=false;for(let i=0,j=n-1;i<n;j=i++){const xi=p[i*2],yi=p[i*2+1],xj=p[j*2],yj=p[j*2+1];if(((yi>b.y)!==(yj>b.y))&&b.x<(xj-xi)*(b.y-yi)/(yj-yi)+xi)ins=!ins}if(ins){if(f.float){if(!(b.lvl>=f.top-0.008))continue;onF=true}else if(f.top>0.012)deck=f;b.floor=Math.max(b.floor,f.top)}}
  // a solid deck is a step up: a ball that rolled off it a while ago can't roll back onto it from the playfield, it bounces off its side (Cyber Race: back into the plunger lane)
  if(deck&&b.offD===deck&&PT-b.offT>0.4&&!(b.air>deck.top-0.006)){const p=deck.p,n=p.length/2;let bd=9,ex=0,ey=0,qx=0,qy=0;for(let i=0,j=n-1;i<n;j=i++){const ax=p[j*2],ay=p[j*2+1],dx=p[i*2]-ax,dy=p[i*2+1]-ay,l2=dx*dx+dy*dy||1e-9;let u=((b.x-ax)*dx+(b.y-ay)*dy)/l2;u=u<0?0:u>1?1:u;const cx=ax+dx*u,cy=ay+dy*u,d=Math.hypot(b.x-cx,b.y-cy);if(d<bd){bd=d;qx=cx;qy=cy;ex=cx-b.x;ey=cy-b.y;const l=Math.sqrt(l2);if(d<1e-6){ex=dy/l;ey=-dx/l}}}
    const l=Math.hypot(ex,ey)||1;ex/=l;ey/=l;b.x=qx+ex*0.0005;b.y=qy+ey*0.0005;const vn=b.vx*ex+b.vy*ey;if(vn<0){b.vx-=1.4*vn*ex;b.vy-=1.4*vn*ey}b.floor=0;deck=null}
  else if(deck){b.onD=deck;b.offD=null}else if(b.onD){b.offD=b.onD;b.offT=PT;b.onD=null}
if(b.lvl&&!onF)b.lvl=0;  /* off the edge of an upper playfield: it falls */
  // a ball that runs off the side of a raised floor is still in the air for a moment: it falls (rather than dropping at once) and clears low guides below, as in Visual Pinball
  if(b.floor){b.air=b.air0=b.floor;b.vza=0}else if(b.air>0){b.vza=(b.vza||0)-9.81*Math.cos(SLOPE)*dt;b.air=Math.max(0,b.air+b.vza*dt);if(b.air>0)b.floor=b.air0}  // guides it was clearing stay cleared until it lands
  const cell=GRID.get(gkey(b.x,b.y));if(cell){if(b.vx*b.vx+b.vy*b.vy>1){const c=nearSeg(cell,b);if(c)colSeg(c,b)}for(let i=0;i<cell.length;i++)colSeg(cell[i],b)}
  colSeg(PL.col,b);for(const c of DYNCOL)colSeg(c,b);
  /* a captive ball that rests on the two posts of its pen: the gap between them can be hardly narrower than the ball (Guns N' Roses: 25 mm), and coming back down hard it would squeeze through. It stays above the place where it came to rest, unless one of those parts is taken away */
  if(b.hx!==undefined&&!b.pen&&!b.lvl&&cell&&Math.hypot(b.vx,b.vy)<0.03&&Math.hypot(b.x-b.hx,b.y-b.hy)<0.015&&(b.penT=(b.penT||0)+dt)>0.6){const on=[];let l=0,r=0;for(const c of cell){if(c.ax===undefined)continue;const dx=c.bx-c.ax,dy=c.by-c.ay,q=dx*dx+dy*dy,t=q?clamp(((b.x-c.ax)*dx+(b.y-c.ay)*dy)/q,0,1):0,px=c.ax+dx*t-b.x,py=c.ay+dy*t-b.y;if(Math.hypot(px,py)>R+0.0015)continue;on.push(c);if(py<0){if(px<-0.002)l=1;else if(px>0.002)r=1}}if(l&&r)b.pen={x:b.x,y:b.y,on};else b.penT=0}
  if(b.pen&&(b.y<p0y(b)-0.03||Math.hypot(b.x-b.pen.x,b.y-b.pen.y)>0.35)){if(b.pen.on.some(c=>c.api&&(c.api._drop||c.api._col===false)))b.pen=null;else{console.log('captive ball put back in its pen from x '+b.x.toFixed(3)+' y '+b.y.toFixed(3));b.x=b.pen.x;b.y=b.pen.y;b.vx=b.vy=0;b.hx=b.x;b.hy=b.y;return}}
  // two captive balls let go by the script, one behind the other: they only move along their own line and never come lower than the lower one's place (Tales of the Arabian Nights)
  if(b.capt&&b.live){const c=b.capt;if(c.o===undefined){const o=balls.find(q=>q!==b&&q.live&&q.capt&&Math.hypot(q.capt.x-c.x,q.capt.y-c.y)<R*4);c.o=0;if(o){const lo=o.capt.y<c.y?o.capt:c,hi=lo===c?o.capt:c,l=Math.hypot(hi.x-lo.x,hi.y-lo.y);c.o={x:lo.x,y:lo.y,ux:(hi.x-lo.x)/l,uy:(hi.y-lo.y)/l}}}
    const a=c.o;if(a){const dx=b.x-a.x,dy=b.y-a.y;let s=dx*a.ux+dy*a.uy,q=dx*a.uy-dy*a.ux;if(s<0.055){let ch=false;if(s<-0.004){s=-0.004;ch=true;const v=b.vx*a.ux+b.vy*a.uy;if(v<0){b.vx-=1.2*v*a.ux;b.vy-=1.2*v*a.uy}}if(Math.abs(q)>0.005){q=Math.sign(q)*0.005;ch=true;const v=b.vx*a.uy-b.vy*a.ux;if(v*q>0){b.vx-=v*a.uy;b.vy+=v*a.ux}}if(ch){b.x=a.x+a.ux*s+a.uy*q;b.y=a.y+a.uy*s-a.ux*q}}}}
  if(b.pen){const p=b.pen;if(b.y<p.y-0.0008&&b.y>p.y-0.03&&Math.abs(b.x-p.x)<0.015){if(p.on.some(c=>c.api&&(c.api._drop||c.api._col===false)))b.pen=null;else{b.x+=(p.x-b.x)*0.5;b.y=p.y;if(b.vy<0)b.vy*=-0.25}}}
  for(const f of flips)colFlip(f,b);
  // a ball that slipped inside a solid block (fast hit, a gap between parts) is put back outside it, on the nearest side
  if(!b.z||b.z<0.02)for(const s of SOLIDS){if(b.x<s.x0||b.x>s.x1||b.y<s.y0||b.y>s.y1)continue;
    if(b.lvl){if(solidTop(s)<=b.lvl+0.0065)continue}  /* the ball rolls on top of this block (a raised playfield), it isn't inside it */
    const p=s.p,n=p.length/2;let inside=false;
    for(let i=0,j=n-1;i<n;j=i++){const xi=p[i*2],yi=p[i*2+1],xj=p[j*2],yj=p[j*2+1];if(((yi>b.y)!==(yj>b.y))&&b.x<(xj-xi)*(b.y-yi)/(yj-yi)+xi)inside=!inside}
    if(!inside||b.hx!==undefined&&inPoly(s.p,b.hx,b.hy)/* made inside it: a little box that keeps a helper ball (Medieval Madness' tower) */)continue;if(s.obj&&SCR.on&&SCR.objs){const o=SCR.objs.get(s.obj);if(o&&(o.isdropped===true||o.collidable===false))continue}
    let best=1e9,bx=0,by=0;for(let i=0,j=n-1;i<n;j=i++){const ax=p[j*2],ay=p[j*2+1],dx=p[i*2]-ax,dy=p[i*2+1]-ay,l2=dx*dx+dy*dy;let t=l2?((b.x-ax)*dx+(b.y-ay)*dy)/l2:0;t=t<0?0:t>1?1:t;const cx=ax+dx*t,cy=ay+dy*t,d=Math.hypot(b.x-cx,b.y-cy);if(d<best){if(TABLE.outer&&d>1e-6&&!inPoly(TABLE.outer,cx+(cx-b.x)/d*(R+0.0005),cy+(cy-b.y)/d*(R+0.0005)))continue;  /* never out through the outer wall (a lane guide standing against it) */best=d;bx=cx;by=cy}}
    if(best<R*0.5||best>1e8)continue;
    let nx=bx-b.x,ny=by-b.y;const l=Math.hypot(nx,ny)||1;nx/=l;ny/=l;b.x=bx+nx*(R+0.0005);b.y=by+ny*(R+0.0005);const vn=b.vx*nx+b.vy*ny;if(vn<0){b.vx-=1.5*vn*nx;b.vy-=1.5*vn*ny}}
  // an old table's outer wall keeps the ball in at any height: one that dropped off a high ramp over it would lie behind it for good (the Jetsons' left side)
  /* not one that rolls on an upper playfield, which may reach out over that wall (Snow White's, at the top right) */
  if(TABLE.outer&&!b.lvl){const p=TABLE.outer,n=p.length/2;let inside=false,best=1e9,bx=0,by=0;
    for(let i=0,j=n-1;i<n;j=i++){const xi=p[i*2],yi=p[i*2+1],xj=p[j*2],yj=p[j*2+1];if(((yi>b.y)!==(yj>b.y))&&b.x<(xj-xi)*(b.y-yi)/(yj-yi)+xi)inside=!inside}
    if(!inside){for(let i=0,j=n-1;i<n;j=i++){const ax=p[j*2],ay=p[j*2+1],dx=p[i*2]-ax,dy=p[i*2+1]-ay,l2=dx*dx+dy*dy;let t=l2?((b.x-ax)*dx+(b.y-ay)*dy)/l2:0;t=t<0?0:t>1?1:t;const cx=ax+dx*t,cy=ay+dy*t,d=Math.hypot(b.x-cx,b.y-cy);if(d<best){best=d;bx=cx;by=cy}}
      if(best>1e-5){const nx=(bx-b.x)/best,ny=(by-b.y)/best;b.x=bx+nx*(R+0.0005);b.y=by+ny*(R+0.0005);const vn=b.vx*nx+b.vy*ny;if(vn<0){b.vx-=1.4*vn*nx;b.vy-=1.4*vn*ny}TABLE.outerN=(TABLE.outerN||0)+1}}}
  if(TABLE.spinners&&TABLE.spinners.length){const lv=Math.max(b.floor||0,b.air||0);b.spS=b.spS||[];
    for(let i=0;i<TABLE.spinners.length;i++){const sp=TABLE.spinners[i],dx=b.x-sp.x,dy=b.y-sp.y,al=dx*sp.ax[0]+dy*sp.ax[1],sd=dx*sp.n[0]+dy*sp.n[1],pv=b.spS[i];b.spS[i]=sd;
      if(pv===undefined||Math.abs(al)>sp.len/2||Math.abs(lv+(b.z||0)-sp.z)>0.02||Math.abs(sd)>0.03||(pv<0)===(sd<0))continue;
      const vn=b.vx*sp.n[0]+b.vy*sp.n[1],nw=-vn/(sp.ph*0.55);  /* the ball passing through flips the plate round as fast as it goes */
      sp.w=Math.sign(nw)===Math.sign(sp.w)?Math.max(Math.abs(sp.w),Math.abs(nw))*Math.sign(nw):nw;if(Math.abs(sp.w)>260)sp.w=Math.sign(sp.w)*260;
      b.vx-=vn*0.06*sp.n[0];b.vy-=vn*0.06*sp.n[1]}}
  sensors(b,Math.max(b.lvl||0,b.floor||0,b.air||0));if(b.cap||!b.live)return;
  // safety net: a ball that somehow got out past the cabinet's sides or top is put back on the playfield
  if(TABLE.vpx&&(b.x<-0.03||b.x>W+0.03||b.y>L+0.03)){b.ramp=null;b.fall=0;b.z=0;b.x=clamp(b.x,R+0.01,W-R-0.01);b.y=Math.min(b.y,L-R-0.01);b.vx=-b.vx*0.3;b.vy=-Math.abs(b.vy)*0.3}
  // a ball that ended up under the plunger goes back on top of it (else it would drop out of the bottom unseen, and the script would wait for it for ever)
  if(TABLE.vpx&&laneBall(b)&&b.y<PL.rest-PL.travel-0.03){b.y=PL.rest+R+0.002;b.vx=b.vy=0;console.log('ball under the plunger: put back on it')}
  if(b.y<-0.02&&!laneBall(b)){
    // a scripted table: a ball that got past the bottom (the apron's walls are often only pictures here) goes into the
    // table's drain, so its script sees the drain and serves the next ball, as the apron would in Visual Pinball
    if(SCR.on){const dk=(TABLE.kickers||[]).filter(k=>k.drain||/drain/i.test(k.name||'')).sort((a,c)=>Math.abs(a.x-b.x)-Math.abs(c.x-b.x))[0];
      if(dk){b.x=dk.x;b.y=dk.y;b.z=0;b.vx=b.vy=0;b.ramp=null;b.air=0;b.cap=true;b.capK=dk;b.capT=0;scriptFire(dk.name,'hit',[],b);return}
      const ds=SENS.find(s=>s.name&&/drain/i.test(s.name));if(ds){b.live=false;b.lostWhy='fell past the bottom into '+ds.name;scriptFire(ds.name,'hit',[],b);return}}
    b.live=false;b.lostWhy='fell off the table at x '+b.x.toFixed(3)+' y '+b.y.toFixed(3)+' (no drain found)';console.log('ball '+b.lostWhy);if(!SCR.on)b.drained=true;return}
  /* a captive ball that was hit runs up its own lane and always comes back to its hole. It drifted aside on the way and lay beside its pen for good (Super Mario World) */
  if(b.cage){const c=b.cage,k=c.k,dx=b.x-k.x,dy=b.y-k.y,s=dx*c.ux+dy*c.uy,q=dx*c.uy-dy*c.ux,vs=b.vx*c.ux+b.vy*c.uy;if(b.cap)b.cage=null;else{if(Math.abs(q)>0.004){const e=q-Math.sign(q)*0.004,vq=b.vx*c.uy-b.vy*c.ux;b.x-=e*c.uy;b.y+=e*c.ux;if(vq*q>0){b.vx-=1.3*vq*c.uy;b.vy+=1.3*vq*c.ux}}
      if(vs<=0.02&&s<0.004||PT-c.t>8){Object.assign(b,{cage:null,x:k.x,y:k.y,z:(k.z||0)-0.004,vx:0,vy:0,cap:true,capK:k,capT:0,aux:true,hx:k.x,hy:k.y,still:0,anc:null,nud:null,ramp:null,slim:0});scriptFire(k.name,'hit',[],b)}return}}
  if(TABLE.vpx&&SCR.on&&b.y<0.2&&!b.cap&&inQueue(b)){b.still=0;b.anc=b.nud=null;b.srch=0;b.trap=null}else
  if(TABLE.vpx&&TABLE.ready&&!b.aux){pocketOut(b,dt);if(b.cap)return}
  sp=Math.hypot(b.vx,b.vy);
  if(b.scT!==undefined&&PT-b.scT<0.5||b.hid&&b.aux||(b.pen||b.capt&&b.capt.o)&&Math.hypot(b.x-(b.pen||b.capt).x,b.y-(b.pen||b.capt).y)<0.03/* a captive ball at home (Guns N' Roses): the game used to take it for a stuck one */){b.still=0;b.anc=null;b.nud=null;return}  /* the script itself moves this ball (the two unseen ones that turn the magic lamp of Tales of the Arabian Nights): never a stuck ball */
  const onPlunger=laneBall(b),cradled=!(b.movedT!==undefined&&PT-b.movedT>15)/* fallen into a corner near a flipper that can't reach it */&&flips.some(f=>!(f.r1<0.004)&&!((f.z||0)>0.02&&!b.lvl)&&Math.hypot(b.x-f.px,b.y-f.py)<(f.len||0.07)+0.03);  // a ball held on a flipper is not stuck
  if(sp<0.03&&!onPlunger&&!cradled)b.still+=dt;else b.still=0;
  const again=()=>{b.srch=PT-(b.srchT===undefined?-99:b.srchT)<10?(b.srch||0)+1:0;b.srchT=PT;if(balls.some(o=>o!==b&&o.live&&o.cap&&!o.und&&!(o.tun>0)&&!(o.aux&&b.y>0.3)/* a captive ball up the table is no queue (Super Mario World) */&&Math.hypot(o.x-b.x,o.y-b.y)<2*R+0.012)){b.srch=0;b.anc=null;return false}  /* waiting its turn behind a held ball (under the apron) */
    if((b.srch>=10||trapped(b))&&TABLE.vpx&&SCR.on&&!balls.some(o=>o!==b&&o.live&&!o.cap&&laneBall(o))){  /* nothing got it out in 20 seconds, or it keeps falling back into the same pocket: back to the plunger, as the operator would do with the glass off */
      console.log('ball stuck at x '+b.x.toFixed(3)+' y '+b.y.toFixed(3)+': put back on the plunger');Object.assign(b,{ramp:null,fall:0,air:0,floor:0,lvl:0,z:0,x:PL.x,y:PL.rest+R+0.002,vx:0,vy:0,still:0,anc:null,srch:0,trap:null,slim:0,kickT:PT,movedT:PT});backHome(b);return true}
    /* wedged right beside a kick-out hole (Addams Family: two rubbers just below the swamp's): after a few nudges the hole takes it, and its own kicker throws it out again */
    if(b.srch>=4&&TABLE.vpx&&SCR.on&&!b.lvl){const k=(TABLE.kickers||[]).filter(k=>!k.drain&&!k.z&&!/drain|trough|release$/i.test(k.name||'')&&k.y>0.12&&!(k.script&&k.script._en===false)&&Math.hypot(b.x-k.x,b.y-k.y)<0.04&&!balls.some(o=>o!==b&&o.live&&o.cap&&o.capK===k)).sort((p,q)=>Math.hypot(b.x-p.x,b.y-p.y)-Math.hypot(b.x-q.x,b.y-q.y))[0];
      if(k){console.log('stuck ball beside '+k.name+': into that hole');Object.assign(b,{x:k.x,y:k.y,z:k.z0<0?k.z0:0,vx:0,vy:0,cap:true,capK:k,capT:0,still:0,anc:null,srch:0,slim:0,movedT:PT});scriptFire(k.name,'hit',[],b);return true}}
    if(b.srch>=1&&TABLE.vpx){/* wedged between two parts: it slips through the gap */const Q=TABLE.pock||(TABLE.pock=[]);if(b.srch===1&&Q.length<60&&!Q.some(q=>Math.hypot(b.x-q[0],b.y-q[1])<0.008))Q.push([b.x,b.y]);if(targetThrough(b)){b.anc=null;return true}if(b.srch>=3&&hopOut(b))return true;b.slim=1.2;b.slimK=0.72;b.vx=0;b.vy=-0.2;b.anc=null;return true}return b.srch>=2&&TABLE.vpx&&targetThrough(b)};  /* nudged several times and still in the same trouble */
  if(TABLE.old&&!onPlunger&&!b.cap&&!b.ramp&&!(b.slim>0)&&b.movedT!==undefined&&PT-b.movedT>1.5&&!(b.slimT&&PT-b.slimT<6)){b.slim=0.8;b.slimK=0.93;b.slimT=PT}  /* old tables: a gap a hair too narrow for the ball (Sirens of Titan's drain, 49.3 units wide) lets it through */
  if(TABLE.vpx&&!SCR.on&&b.still>1&&b.y<0.03&&!onPlunger&&!b.cap&&!b.ramp&&!b.aux){b.live=false;b.drained=true;b.lostWhy='lay at the bottom edge';return}  /* free play: that is the drain (Street Fighter II) */
  if(b.still>0.7&&b.y<0.05&&!(b.hx!==undefined&&Math.hypot(b.x-b.hx,b.y-b.hy)<0.06)/* a helper ball where the script put it (Medieval Madness' swinging tower) */&&!onPlunger&&!b.lvl&&!b.cap&&TABLE.vpx&&SCR.on){  /* it slipped past the drain hole and lies on the table's bottom edge under the apron: the apron would guide it into the drain */
    const dk=(TABLE.kickers||[]).filter(k=>(k.drain||/drain/i.test(k.name||''))&&(k.y>b.y-0.01||k.y<0/* a drain below the table's edge (Medieval Madness) */)).sort((a,c)=>Math.abs(a.x-b.x)-Math.abs(c.x-b.x))[0];
    if(dk&&Math.abs(dk.x-b.x)<0.4&&!(dk.script&&dk.script._en===false)&&!balls.some(o=>o!==b&&o.live&&o.cap&&o.capK===dk)){b.x=dk.x;b.y=dk.y;b.z=0;b.vx=b.vy=0;b.still=0;b.air=0;b.cap=true;b.capK=dk;b.capT=0;scriptFire(dk.name,'hit',[],b);return}}
  /* a slow ball that a gate has shut in behind it (Medieval Madness: inside the castle, short of its hole): after two seconds it rolls on into the hole up there */
  if(TABLE.vpx&&SCR.on&&!onPlunger&&!b.aux&&!b.cap&&!b.ramp&&!b.lvl&&b.y>0.3&&sp<0.3&&shutFor(b)>2){
    const k=(TABLE.kickers||[]).filter(k=>!k.drain&&!k.z&&k.y>b.y+0.02&&!(k.script&&k.script._en===false)&&Math.hypot(b.x-k.x,b.y-k.y)<0.1&&!balls.some(o=>o!==b&&o.live&&o.cap&&o.capK===k)).sort((p,q)=>Math.hypot(b.x-p.x,b.y-p.y)-Math.hypot(b.x-q.x,b.y-q.y))[0];
    if(k){Object.assign(b,{x:k.x,y:k.y,z:k.z0<0?k.z0:0,vx:0,vy:0,cap:true,capK:k,capT:0,still:0,anc:null,nud:null,srch:0,slim:0,movedT:PT});scriptFire(k.name,'hit',[],b);return}}
  /* balanced on a post or in the notch of a lane guide: a real ball never stays there. Up to three soft taps, half a second apart, before the shake below */
  /* a spot where a ball was wedged before on this table: the next one slips through at once */
  if(TABLE.pock&&SCR.on&&b.still>0.35&&!onPlunger&&!b.aux&&!b.cap&&!b.ramp&&!(b.pockT&&PT-b.pockT<4&&b.pockN>2)&&TABLE.pock.some(q=>Math.hypot(b.x-q[0],b.y-q[1])<0.012)&&!balls.some(o=>o!==b&&o.live&&!(o.aux&&b.y>0.3)&&Math.hypot(o.x-b.x,o.y-b.y)<2*R+0.012)){b.pockN=b.pockT&&PT-b.pockT<4?b.pockN+1:0;b.pockT=PT;b.still=0;b.anc=b.nud=null;if(!targetThrough(b)&&!(b.pockN&&hopOut(b))){b.slim=1.2;b.slimK=0.72;b.vy=-0.2}nudged(b);return}
  if(b.nud&&Math.hypot(b.x-b.nud.x,b.y-b.nud.y)>0.03)b.nud=null;
  if(TABLE.vpx&&SCR.on&&!onPlunger&&!b.aux&&!b.cap&&b.y>0.06/* under the apron the drain takes it, above */&&b.still>0.5&&(!b.nud||b.nud.n<3)&&!(b.hx!==undefined)&&!laneBall(b)&&!flips.some(f=>!(f.r1<0.004)&&Math.hypot(b.x-f.px,b.y-f.py)<f.len+0.04)&&!(TABLE.kickers||[]).some(k=>Math.hypot(b.x-k.x,b.y-k.y)<0.035)){
    const q=b.nud||(b.nud={x:b.x,y:b.y,n:0,d:Math.random()<0.5?-1:1}),v=[0.15,0.22,0.32][q.n++];nudged(b);b.vx+=q.d*v;b.vy+=v*0.5;q.d=-q.d;b.still=0}
  if(b.still>3&&again()){b.still=0;nudged(b);return}
  if(b.still>3){b.still=0;nudged(b);b.vx+=(onPlunger?-0.5:(Math.random()-0.5)*0.6);b.vy+=0.4}  // ball search: free a stuck ball
  // a ball that rattles in one small spot (pinned, wedged under something) also counts as stuck: after 2.5 s give it a firmer push
  if(onPlunger||cradled||b.cap||b.ramp){b.anc=null}else{if(!b.anc||Math.hypot(b.x-b.anc.x,b.y-b.anc.y)>0.012)b.anc={x:b.x,y:b.y,t:PT};
    else if(PT-b.anc.t>(TABLE.vpx&&SCR.on?1.1:2.5)&&again()){b.anc=null;nudged(b)}else if(b.anc&&PT-b.anc.t>(TABLE.vpx&&SCR.on?1.1:2.5)){nudged(b);const a=Math.random()*Math.PI*2;b.vx=Math.cos(a)*0.9;b.vy=Math.abs(Math.sin(a))*0.5+0.5;b.anc={x:b.x,y:b.y,t:PT}}}
}
/* a hole out on the playfield that only serves the ball: the script makes balls there and has no Hit for it, so one that rolls over it must not fall in, as nothing would ever kick it out (Hockey Pinball's faceoff spot, which the table covers during play) */
function serveHole(k){if(!SCR.on||SCR.vpm||!SCR.P||TABLE.gen||k.sub||k.drain||!(k.y>0.25)||!k.name)return false;if(k.svP!==SCR.P){k.svP=SCR.P;const n=k.name.toLowerCase(),q='$o.'+n+',"createball"',S=Object.values(SCR.P).filter(f=>typeof f==='function').map(String).join('\n'),all=S.split(/"create(?:sized)?ball/i).length-1;k.sv=!SCR.P[n+'_hit']&&all>0&&S.split(q).length-1===all;  /* and it is the only place where balls are made (Nova and Snow White have others) */
    /* no plunger and no hole at a lane's foot: there is no lane, and a ball lying in that corner is stuck like any other */
    if(k.sv&&TABLE.J.physics.plunger.obj===undefined&&!TABLE.kickers.some(q=>q!==k&&Math.abs(q.x-PL.x)<0.06&&q.y<0.3))PL.hw=-1}return k.sv}
/* where a rescued ball goes: the plunger, or on a table without one the hole that serves its balls, with a push like the table's own */
function backHome(b){const J=TABLE.J,k=TABLE.vpx&&J&&PL.hw<0&&(TABLE.kickers||[]).find(serveHole);Object.assign(b,{x:PL.x,y:PL.rest+R+0.002,vx:0,vy:0});if(k){const s=Math.random()<0.5?-1:1;Object.assign(b,{x:k.x,y:k.y,vx:s*0.38,vy:0.05,outK:k,kickK:k,kickT:PT})}return !!k}
/* does the ball lie right above a wide wall that the script raises and drops, and that is up now? */
function shutFor(b){const q=b.shut;if(q&&PT>=q.t&&Math.hypot(b.x-q.x,b.y-q.y)<0.035)return PT-q.t>2&&!shutIn(b)?0:PT-q.t;b.shut=shutIn(b)?{x:b.x,y:b.y,t:PT}:null;return 0}  /* the game's own nudges in between don't count as getting away */
function shutIn(b){for(const c of COL){if(!c.obj||c.kind==='target'||c.kind==='gate'||Math.abs(c.bx-c.ax)<0.04)continue;const lx=Math.min(c.ax,c.bx),hx=Math.max(c.ax,c.bx);if(b.x<lx||b.x>hx)continue;const y=c.ay+(c.by-c.ay)*(b.x-c.ax)/(c.bx-c.ax);if(b.y<y||b.y-y>R*1.35)continue;const n=c.obj.toLowerCase(),o=SCR.objs.get(n);if(o&&!o._drop&&(TABLE.J.objects||[]).some(q=>q.droppable&&(q.name||'').toLowerCase()===n))return true}return false}
function rampStep(b,dt){
  const r=b.ramp,h=0.002,slope=(rampH(r.s+h)-rampH(r.s-h))/(2*h);
  r.v+=(-9.81*slope-Math.sign(r.v)*0.12-r.v*0.08)*dt;
  r.s+=r.v*dt;
  const q=rampAt(r.s);b.x=q.p[0];b.y=q.p[1];b.z=q.p[2];
  if(Math.abs(r.v)>0.3&&Math.random()<dt*30)rampRoll=Math.min(1,Math.abs(r.v)/2);
  if(r.s>=RAMP.total){const d=q.d,v=Math.max(0.3,r.v);b.ramp=null;b.z=0;b.vx=d[0]*v;b.vy=d[1]*v;b.x=q.p[0];b.y=q.p[1];
    SND.play('rampout',[b.x,b.y,0],1);game.ramp(b);return}
  if(r.s<=0){const d=rampAt(0).d,v=Math.min(-0.05,r.v);b.ramp=null;b.z=0;b.x=RAMP_PTS[0][0];b.y=RAMP_MOUTH.y-0.004;b.vx=d[0]*v;b.vy=d[1]*v;game.rampMiss()}
}
let rampRoll=0;
// ramps of loaded tables: the ball follows the ramp's centre line in 3D
function rampAtR(Rp,sv){const L2=Rp.len;sv=clamp(sv,0,Rp.total);let lo=0,hi=L2.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(L2[m]<=sv)lo=m;else hi=m}
  const a=Rp.pts[lo],b=Rp.pts[hi],f=(sv-L2[lo])/((L2[hi]-L2[lo])||1);return {p:[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f],d:V3.norm([b[0]-a[0],b[1]-a[1],b[2]-a[2]]),hw:a[3]+(b[3]-a[3])*f}}
// closed-in spots (under the plastic of a slingshot, behind targets): a map of where a ball's middle can be, and which small areas have no way out.
// In Visual Pinball a ball dropped there would land on the plastic and roll off, so here it is put back outside
function pocketMap(){const c=0.003,nx=Math.ceil(W/c)+1,ny=Math.ceil(L/c)+1,bl=new Uint8Array(nx*ny),rb=R*0.8;
  for(const s of COL){if(!s||s.ax===undefined||s===PL.col||s.bot!=null||s.kind==='gate'||s.kind==='target'||s.ow||(s.top!=null&&s.top<0.012)||(s.api&&s.api._tog))continue;
    const rr=rb+(s.r||0),x0=Math.max(0,Math.floor((Math.min(s.ax,s.bx)-rr)/c)),x1=Math.min(nx-1,Math.ceil((Math.max(s.ax,s.bx)+rr)/c)),y0=Math.max(0,Math.floor((Math.min(s.ay,s.by)-rr)/c)),y1=Math.min(ny-1,Math.ceil((Math.max(s.ay,s.by)+rr)/c)),dx=s.bx-s.ax,dy=s.by-s.ay,l2=dx*dx+dy*dy;
    for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const px=i*c-s.ax,py=j*c-s.ay;let t=l2?(px*dx+py*dy)/l2:0;t=t<0?0:t>1?1:t;const ex=px-dx*t,ey=py-dy*t;if(ex*ex+ey*ey<rr*rr)bl[j*nx+i]=1}}
  const id=new Int32Array(nx*ny),size=[0];for(let k=0;k<id.length;k++){if(bl[k]||id[k])continue;const n=size.length;let q=[k],cnt=0;id[k]=n;while(q.length){const m=q.pop();cnt++;const i=m%nx,j=(m/nx)|0;for(const [a,b] of [[i-1,j],[i+1,j],[i,j-1],[i,j+1]])if(a>=0&&b>=0&&a<nx&&b<ny){const z=b*nx+a;if(!bl[z]&&!id[z]){id[z]=n;q.push(z)}}}size.push(cnt)}
  const open=size.map(v=>v>=450);for(const K of TABLE.kickers||[]){const n=pkCell({c,nx,ny,id},K.x,K.y);if(n)open[n]=true}return {c,nx,ny,id,open}}
function pkCell(M,x,y){const i0=Math.round(x/M.c),j0=Math.round(y/M.c);let best=9,n=0;for(let j=j0-2;j<=j0+2;j++)for(let i=i0-2;i<=i0+2;i++){if(i<0||j<0||i>=M.nx||j>=M.ny)continue;const v=M.id[j*M.nx+i],d=Math.hypot(i-i0,j-j0);if(v&&d<best){best=d;n=v}}return n}
function pocketOut(b,dt){b.pkN=(b.pkN||0)+dt;if(b.pkN<0.2)return;b.pkN=0;if(laneBall(b)||b.floor||b.air||b.lvl){b.pkS=0;return}
  const M=TABLE.pk||(TABLE.pk=pocketMap()),n=pkCell(M,b.x,b.y);if(n&&M.open[n]){b.pkS=0;return}  /* no free spot near it at all: wedged between parts */
  b.pkS=(b.pkS||0)+0.2;
  /* closed in, but with a tunnel below: the author's way out is a hole in the floor here (behind the Joker's face on Batman). Down it goes, to the hole at the tunnel's low end */
  if(TABLE.under){const f=underFloor(b.x,b.y,0),K=f&&f.z<-0.02&&TABLE.kickers.filter(k=>k.sub&&k.y<b.y-0.02&&!(k.script&&k.script._en===false)).sort((p,q)=>Math.hypot(p.x-b.x,p.y-b.y)-Math.hypot(q.x-b.x,q.y-b.y))[0];if(K&&goUnder(b,b.x,b.y,K)){b.pkS=0;b.anc=null;b.still=0;return}}
  if(b.pkS<0.7)return;b.pkS=0;let bd=1e9,X=0,Y=0;for(let j=0;j<M.ny;j++)for(let i=0;i<M.nx;i++){const v=M.id[j*M.nx+i];if(!v||!M.open[v])continue;const x=i*M.c,y=j*M.c,d=Math.hypot(x-b.x,y-b.y)+Math.max(0,y-b.y)*0.8;if(d<bd&&!(TABLE.outer&&!inPoly(TABLE.outer,x,y))){bd=d;X=x;Y=y}}
  if(bd<0.15){console.log('ball in a closed-in spot at x '+b.x.toFixed(3)+' y '+b.y.toFixed(3)+': let out at x '+X.toFixed(3)+' y '+Y.toFixed(3));b.x=X;b.y=Y;b.vx=0;b.vy=-0.15;b.anc=null;b.still=0}}
function railHole(b,Rp,x,y,z,vx,vy,rad){if(TABLE.kickers)for(const K of TABLE.kickers)if(K.ft&&K.z&&!(K.script&&K.script._en===false)&&Math.abs(K.z-z)<0.015&&Math.hypot(K.x-x,K.y-y)<rad){
    b.ramp=null;b.x=K.x;b.y=K.y;b.z=0;b.vx=vx*0.05;b.vy=vy*0.05;b.fall=0.05;b.air=b.air0=b.vza=b.lvl=b.floor=0;SND.play('rampout',[b.x,b.y,0],0.6);if(SCR.on){if(Rp.name)scriptFire(Rp.name,'unhit',[],b);if(K.name)scriptFire(K.name,'hit',[],b)}return true}return false}
function vpRampStep(b,dt){
  const r=b.ramp,Rp=r.R,h=0.002,H=s=>{const q=rampAtR(Rp,s).p;return q[2]*cS+q[1]*sS},slope=(H(r.s+h)-H(r.s-h))/(2*h);
  r.v+=(-9.81*slope-Math.sign(r.v)*0.1-r.v*0.06)*dt;r.s+=r.v*dt;
  const q=rampAtR(Rp,r.s);b.x=q.p[0];b.y=q.p[1];b.z=q.p[2];sensors(b,b.z);if(b.ramp!==r||b.cap||!b.live)return;
  if(Math.abs(r.v)<0.02&&SCR.on&&!b.aux&&b.movedT!==undefined&&PT-b.movedT>0.6){b.rn=-(b.rn||1);r.v=b.rn*0.35;b.movedT=PT}  /* balanced on the highest point of a level track: a small push */
  // a swinging arm across the track (a flipper called a diverter): the ball bounces off it, over the open side, onto the track that starts there (the Ark of Indiana Jones 2008)
  if(SCR.on&&b.z>0.02)for(const f of flips){if(!/div/i.test(f.name||''))continue;const ex=Math.cos(f.a)*f.len,ey=Math.sin(f.a)*f.len,u=clamp(((b.x-f.px)*ex+(b.y-f.py)*ey)/(f.len*f.len),0,1),nx=f.px+ex*u-b.x,ny=f.py+ey*u-b.y,d=Math.hypot(nx,ny);if(d>R+0.003)continue;
    const p2=rampAtR(Rp,clamp(r.s+Math.sign(r.v||1)*0.004,0,Rp.total)).p;if(Math.hypot(nx,ny)<=Math.hypot(f.px+ex*u-p2[0],f.py+ey*u-p2[1]))continue;  /* moving away from it */
    SND.play('metal',[b.x,b.y,b.z],0.5);let best=null;for(const R2 of TABLE.ramps)if(R2!==Rp)for(const at of [0,1]){const e=R2.pts[at?R2.pts.length-1:0],o=R2.pts[at?0:R2.pts.length-1],dd=Math.hypot(e[0]-b.x,e[1]-b.y);if(dd<0.05&&Math.abs(e[2]-b.z)<0.012&&o[1]<e[1]-0.01&&(!best||dd<best.dd))best={dd,R2,at}}
    if(best){const s=best.at?best.R2.total-0.003:0.003;b.ramp={R:best.R2,s,v:best.at?-0.25:0.25};if(best.R2.name)scriptFire(best.R2.name,'hit',[],b)}else{r.v*=-0.35;r.s=clamp(r.s+r.v*dt*2,0.002,Rp.total-0.002)}return}
  // a ball already waiting up on the track holds up the next one behind it
  if(SCR.on)for(const o of balls){if(o===b||!o.live||!o.cap||!o.capK||!(o.capK.z>0.03)||Math.abs(b.z-o.capK.z)>0.03)continue;const d0=Math.hypot(b.x-o.x,b.y-o.y);if(d0>2*R)continue;const nx=rampAtR(Rp,clamp(r.s+Math.sign(r.v||1)*0.002,0,Rp.total)).p,d1=Math.hypot(nx[0]-o.x,nx[1]-o.y);
    if(d1<d0||d0<0.006){r.s=clamp(r.s-r.v*dt,0.002,Rp.total-0.002);r.v=0;b.movedT=PT;return}}
  // a hole up on the track itself takes the ball (Twilight Zone's gumballs wait in a row of them)
  if(SCR.on&&railHole(b,Rp,b.x,b.y,b.z,0,0,0.0095))return;  /* a fall-through hole never holds a ball: down it goes (The Walking Dead's RHD held one for good) */
  if(SCR.on)for(const k of TABLE.kickers||[]){if(!(k.z>0.03)||k.sub||k.ft||(TABLE.makers&&TABLE.makers.has((k.name||'').toLowerCase()))||Math.abs(b.z-k.z)>0.025||(b.x-k.x)**2+(b.y-k.y)**2>(k.r*0.7)**2||(k.script&&k.script._en===false)||(b.kickK===k&&PT-b.kickT<0.6)||balls.some(o=>o!==b&&o.live&&o.cap&&o.capK===k))continue;
    b.ramp=null;b.cap=true;b.capK=k;b.capT=0;b.vx=b.vy=0;scriptFire(k.name,'hit',[],b);return}
  // a fall-through hole on the ramp (JP's rail ends, by the rubber stop): the ball drops straight down through it into the lane below
  if(railHole(b,Rp,q.p[0],q.p[1],q.p[2],q.d[0]*r.v,q.d[1]*r.v,0.011))return;
  if(r.s>=Rp.total||r.s<=0){const atEnd=r.s>=Rp.total,e=rampAtR(Rp,atEnd?Rp.total:0),dir=atEnd?1:-1,v=Math.abs(r.v)||0.2;
    let vx=e.d[0]*dir,vy=e.d[1]*dir;const l=Math.hypot(vx,vy)||1;vx=vx/l*v;vy=vy/l*v;
    b.ramp=null;
    let lx=e.p[0]+vx*0.004,ly=e.p[1]+vy*0.004;
    if(TABLE.m3&&m3Touch(e.p[0]+vx/v*0.004,e.p[1]+vy/v*0.004,e.p[2])){b.x=e.p[0]+vx/v*0.004;b.y=e.p[1]+vy/v*0.004;b.vx=vx;b.vy=vy;m3Start(b,e.p[2]+0.001,0);if(SCR.on&&Rp.name)scriptFire(Rp.name,'unhit',[],b);return}  /* on to a ramp that is a model */
    if(e.p[2]>0.012&&v>0.1&&((vy>v*0.7&&e.p[1]+R>L)||(vx>v*0.7&&e.p[0]+R>W)||(vx<-v*0.7&&e.p[0]<R))){b.ramp=r;r.v=-dir*v*0.35;r.s=atEnd?Rp.total-0.002:0.002;SND.play('metal',[b.x,b.y,b.z],Math.min(1,v/2));return}  /* the ramp ends at the edge of the table: the ball bounces off the cabinet and rolls back down the ramp */
    // the ramp ends flush on a solid deck of the same height: the ball simply rolls on (Cyber Race's plunger lane; the flight below took the deck's curved side rail for a wall and threw a hard shot back)
    if(e.p[2]>0.012)for(const f of FLOORS){if(f.float||Math.abs(f.top-e.p[2])>0.004)continue;const qx=e.p[0]+vx/v*0.008,qy=e.p[1]+vy/v*0.008;if(qx<f.x0||qx>f.x1||qy<f.y0||qy>f.y1||!inPoly(f.p,qx,qy))continue;
      b.x=qx;b.y=qy;b.z=0;b.vx=vx;b.vy=vy;b.floor=b.air=b.air0=f.top;b.vza=0;b.lvl=0;b.fall=0.02;SND.play('rampout',[qx,qy,0],0.6);if(SCR.on&&Rp.name)scriptFire(Rp.name,'unhit',[],b);return}
    if(e.p[2]>0.012){// a raised end: the ball flies on and lands on a ramp below it, or on the playfield where it comes down
      const t1=Math.min(0.004,0.012/v);  /* a very fast ball (Super Mario's kart jumps) in finer steps, so it can't fly past its landing */
      let inR=null;  /* the walled track the ball is flying low over, below the top of its walls */
      for(let t=t1;t<0.4;t+=t1){let inN=null;const fx=e.p[0]+vx*t,fy=e.p[1]+vy*t-0.5*GY*t*t,fz=e.p[2]-0.5*9.81*cS*t*t;if(railHole(b,Rp,fx,fy,fz,vx,vy,0.014))return;
        for(const R2 of TABLE.ramps){if(R2===Rp&&t<0.05)continue;for(let i=0;i<R2.pts.length-1;i++){const A=R2.pts[i],B=R2.pts[i+1],dx=B[0]-A[0],dy=B[1]-A[1],l2=dx*dx+dy*dy;let u=l2?((fx-A[0])*dx+(fy-A[1])*dy)/l2:0;u=clamp(u,0,1);
          const cx=A[0]+dx*u,cy=A[1]+dy*u,z=A[2]+(B[2]-A[2])*u;
          const l=Math.sqrt(l2)||1,vp=(vx*dx+(vy-GY*t)*dy)/l,sp=Math.hypot(vx,vy-GY*t)||1;
          if(R2.wh&&fz>z+0.006&&fz<z+R2.wh&&Math.hypot(fx-cx,fy-cy)<A[3]+(B[3]-A[3])*u+0.001){const s=R2.len[i]+l*u;if(!inN||inR&&inR.R===R2)inN={R:R2,s,vp,sp,end:s<0.012||s>R2.total-0.012}}
          if(Math.abs(vp)/sp>0.6&&Math.hypot(fx-cx,fy-cy)<Math.max(A[3]+(B[3]-A[3])*u,0.015)&&fz<=z+0.006&&fz>=z-0.02){
            {const s=R2.len[i]+l*u;if(t<0.05&&(vp>0?R2.total-s:s)<0.008)continue}  /* a second ramp in the same place, which ends here too (Pirates' plunger lane): not back onto that one, for ever */
            b.ramp={R:R2,s:clamp(R2.len[i]+l*u,0.002,R2.total-0.002),v:vp||0.1};b.x=cx;b.y=cy;b.z=z;SND.play('metal',[cx,cy,z],0.5);return}}}
        if(inN&&SCR.on){const k=(TABLE.kickers||[]).find(k=>k.rp&&!k.sub&&fz>k.z&&fz-k.z<0.04&&(fx-k.x)**2+(fy-k.y)**2<k.r**2&&!(k.script&&k.script._en===false)&&!(b.kickK===k&&PT-b.kickT<0.6)&&!balls.some(o=>o!==b&&o.live&&o.cap&&o.capK===k));
          if(k){b.x=k.x;b.y=k.y;b.z=k.z;b.cap=true;b.capK=k;b.capT=0;b.vx=b.vy=0;b.lvl=b.floor=b.air=0;scriptFire(k.name,'hit',[],b);return}}  /* a hole in that walled track takes a ball passing low over it (the finish line of Super Mario's kart race) */
        if(inR&&!inR.end&&(!inN||inN.R!==inR.R)&&Math.abs(inR.vp)/inR.sp>0.35){b.ramp={R:inR.R,s:clamp(inR.s,0.002,inR.R.total-0.002),v:inR.vp};b.z=0;SND.play('metal',[fx,fy,fz],0.6);return}inR=inN;  /* it would fly out over the side of that track: its wall stops it, and it drops onto the track there (the last jump of Super Mario's kart track, into the curve) */
        {let land=null;for(const f of FLOORS){if(!f.float||fz>f.top+0.003||e.p[2]<f.top-0.01||fx<f.x0||fx>f.x1||fy<f.y0||fy>f.y1)continue;const p=f.p,n=p.length/2;let ins=false;for(let i=0,j=n-1;i<n;j=i++){const xi=p[i*2],yi=p[i*2+1],xj=p[j*2],yj=p[j*2+1];if(((yi>fy)!==(yj>fy))&&fx<(xj-xi)*(fy-yi)/(yj-yi)+xi)ins=!ins}if(ins&&(!land||f.top>land.top))land=f}  /* the highest of several, one over the other (Pirates' disk) */
         if(land){lx=fx;ly=fy;vy-=GY*t;b.lvl=land.top;b.air=b.air0=land.top;b.vza=0;break}}  /* lands on an upper playfield */
        if(fz<=0){lx=fx;ly=fy;vy-=GY*t;break}
        // a wall in the way stops the flight: the ball drops down there and bounces back off it
        let wall=null;for(const c of COL){if(c.api&&(c.api._drop||c.api._col===false))continue;  /* switched off or dropped: not there */if(c.top!==null&&c.top!==undefined&&fz-R*0.5>c.top)continue;if(c.top==null&&c.kind==='rubber'&&fz>0.035)continue;  /* a rubber ring down on the playfield is no wall for a ball flying over it (Guns N' Roses' skill shot) */if(c.bot!=null&&fz+R<c.bot)continue;const dx=c.bx-c.ax,dy=c.by-c.ay,l2=dx*dx+dy*dy;let u=l2?((fx-c.ax)*dx+(fy-c.ay)*dy)/l2:0;u=u<0?0:u>1?1:u;const ex=fx-c.ax-dx*u,ey=fy-c.ay-dy*u;if(ex*ex+ey*ey<(R+c.r)*(R+c.r)){const el=Math.hypot(ex,ey)||1,wx=vx,wy=vy-GY*t;if((wx*ex+wy*ey)/el<-0.4*Math.hypot(wx,wy)){wall={nx:ex,ny:ey};break}}}
        if(wall&&t<0.021&&(wall.nx*vx+(vy-GY*t)*wall.ny)/((Math.hypot(wall.nx,wall.ny)||1)*(Math.hypot(vx,vy-GY*t)||1))<-0.7){b.ramp=r;r.v=-dir*v*0.35;r.s=atEnd?Rp.total-0.002:0.002;SND.play('metal',[b.x,b.y,b.z],Math.min(1,v/2));return}  /* the ramp ends right at a wall (the cabinet's back): the ball bounces off it and rolls back down the ramp */
        if(wall){const px=e.p[0]+vx*(t-0.004),py=e.p[1]+vy*(t-0.004)-0.5*GY*(t-0.004)**2,nl=Math.hypot(wall.nx,wall.ny)||1,nx=wall.nx/nl,ny=wall.ny/nl;vy-=GY*t;const vn=vx*nx+vy*ny;if(vn<0){vx-=1.3*vn*nx;vy-=1.3*vn*ny}lx=px;ly=py;
          for(const f of [...FLOORS].sort((p,q)=>q.top-p.top)){if(!f.float||f.top>fz+0.003||px<f.x0||px>f.x1||py<f.y0||py>f.y1)continue;const p=f.p,n=p.length/2;let ins=false;for(let i=0,j=n-1;i<n;j=i++){const xi=p[i*2],yi=p[i*2+1],xj=p[j*2],yj=p[j*2+1];if(((yi>py)!==(yj>py))&&px<(xj-xi)*(py-yi)/(yj-yi)+xi)ins=!ins}if(ins){b.lvl=f.top;b.air=b.air0=Math.max(f.top,fz);b.vza=0;break}}  /* stopped over a raised deck: it comes down on the deck */
          break}}
      b.fall=b.lvl?0:0.02}  /* landed on a platform: it can roll into the next ramp at once */
    /* switches hanging up there that it flies past on the way down (Pirates' sw22, just behind the ramp's end, counts the balls on the disk) */
    if(SCR.on&&e.p[2]>0.04){const z1=Math.max(b.lvl||0,b.floor||0);for(const [i,s] of SENS.entries()){if(!s.h||!(s.h[0]>0.03)||s.hole||!s.name||b.sin&&b.sin[i])continue;for(let q=1;q<=8;q++){const u=q/8,x=e.p[0]+(lx-e.p[0])*u,y=e.p[1]+(ly-e.p[1])*u,z=e.p[2]-(e.p[2]-z1)*u*u;if((s.poly?inPoly(s.poly,x,y):(x-s.x)**2+(y-s.y)**2<s.r*s.r)&&z>s.h[0]-0.012&&z<s.h[1]+0.008){game.sensor(s,b);scriptFire(s.name,'hit',[],b);scriptFire(s.name,'unhit',[],b);break}}}}
    b.z=0;b.x=lx;b.y=ly;b.vx=vx;b.vy=vy;SND.play('rampout',[b.x,b.y,0],0.6);if(SCR.on&&Rp.name)scriptFire(Rp.name,'unhit',[],b)}
}
// a fast ball goes some way into a curved rail in one step, and may then touch the end point of the next piece of it, which would throw it off at a steep angle (or straight back): the piece it is closest to goes first
function nearSeg(cell,b){let bc=null,bd=(R+0.004)**2;for(let i=0;i<cell.length;i++){const c=cell[i];if(c.ax===undefined||c.r>0||c.lo&&b.lvl>=0.03)continue;if(c.bot!=null&&Math.max(b.floor||0,b.air||0)<c.bot-0.004)continue;if(b.floor&&c.top!=null&&c.top<=b.floor+0.0065)continue;if(c.api&&(c.api._drop||c.api._col===false||c.api._open))continue;
    const dx=c.bx-c.ax,dy=c.by-c.ay,l2=dx*dx+dy*dy;let t=l2>0?((b.x-c.ax)*dx+(b.y-c.ay)*dy)/l2:0;t=t<0?0:t>1?1:t;const nx=b.x-c.ax-dx*t,ny=b.y-c.ay-dy*t,d=nx*nx+ny*ny;if(c.ow&&nx*c.ow[0]+ny*c.ow[1]<0)continue;if(d<bd){bd=d;bc=c}}return bc}
function colSeg(c,b){
  if(c.lo&&b.lvl>=0.03)return;  /* a post, rubber or target down on the playfield, under the deck this ball rolls on (the Lord of the Rings' right ramp) */
  if(c.bot!=null&&Math.max(b.floor||0,b.air||0)<c.bot-0.004)return;  /* up on an upper playfield; this ball is below it */
  if(b.floor&&c.top!=null&&c.top<=b.floor+0.0065)return;
  const dx=c.bx-c.ax,dy=c.by-c.ay,l2=dx*dx+dy*dy;
  let t=l2>0?((b.x-c.ax)*dx+(b.y-c.ay)*dy)/l2:0;t=t<0?0:t>1?1:t;
  const cx=c.ax+dx*t,cy=c.ay+dy*t;let nx=b.x-cx,ny=b.y-cy;const d2=nx*nx+ny*ny,lw=c.top!=null&&c.kind!=='gate'&&!(c.r>0.002)?c.top-(b.floor||0):9,rr=lw>0&&lw<R?Math.sqrt(lw*(2*R-lw)):R,/* a wall lower than the ball's middle touches it further down, where the ball is narrower (Pin-Bot's anti-rebound wires, 3 mm high, held it above the drain) */min=(b.slim>0?rr*(b.slimK||0.93):rr)+c.r-(c.tol||0);
  if(d2>=min*min)return;
  if(c.ow&&(nx*c.ow[0]+ny*c.ow[1])<0)return;
  if(c.api&&(c.api._drop||c.api._col===false||c.api._open))return;
  const d=Math.sqrt(d2)||1e-6;nx/=d;ny/=d;
  b.x=cx+nx*min;b.y=cy+ny*min;
  const vn=b.vx*nx+b.vy*ny;
  if(vn<0){
    const sp=-vn;let e=c.e;if(c.kind==='rubber'||c.kind==='sling')e=Math.max(0.3,c.e-0.07*sp);
    if(sp<0.06)e=0;
    b.vx-=(1+e)*vn*nx;b.vy-=(1+e)*vn*ny;
    const tx=-ny,ty=nx,vt=b.vx*tx+b.vy*ty,dvt=Math.min(Math.abs(vt),c.f*(1+e)*sp)*Math.sign(vt)*0.4;
    b.vx-=dvt*tx;b.vy-=dvt*ty;
    hit(c,sp,nx,ny,cx,cy,b);
    if(c.objHit&&SCR.on&&sp>0.15&&PT-(c.lastEv||0)>0.06){c.lastEv=PT;scriptFire(c.obj,'hit',[],b)}
  }else if(c.kind==='bumper')hit(c,0.05,nx,ny,cx,cy,b);
}
function kick(b,nx,ny,v){const vn=b.vx*nx+b.vy*ny;if(vn<v){b.vx+=nx*(v-vn);b.vy+=ny*(v-vn)}}
function hit(c,sp,nx,ny,cx,cy,b){
  const since=PT-c.last;
  switch(c.kind){
    case 'bumper':if(since>0.07){c.last=PT;{const tb=TABLE&&TABLE.vpx&&TABLE.bumpers[c.id];if(tb){if(sp>0.1){const add=(tb.f===undefined?15:tb.f)*0.055;b.vx+=nx*add;b.vy+=ny*add;b.bRest=null}
          else{/* a ball resting against a bumper sets it off, as the skirt switch does; wedged there (a post on the other side) the push goes up the table so it comes out */
            const r=b.bRest&&b.bRest.c===c&&PT-b.bRest.t<0.6?b.bRest:(b.bRest={c,n:0,t:PT});r.n++;r.t=PT;
            let ux=nx,uy=ny;if(r.n>=2){ux=nx*0.6+(nx>=0?0.25:-0.25);uy=Math.abs(ny)*0.4+0.75}const l=Math.hypot(ux,uy),add=Math.min(1.2,(tb.f===undefined?15:tb.f)*0.055)*0.6;b.vx+=ux/l*add;b.vy+=uy/l*add}}  /* as in Visual Pinball: a real hit adds the bumper's force; no extra push for a slow touch */else kick(b,nx,ny,1.75)}game.bumper(c.id);if(SCR.on&&TABLE.bumpers[c.id])scriptFire(TABLE.bumpers[c.id].name,'hit',[],b)}break;
    case 'sling':if(sp>0.25&&since>0.1){c.last=PT;kick(b,nx,ny,1.45);game.sling(c.id)}else if(sp>0.12&&since>0.04){c.last=PT;SND.play('rubber',[cx,cy,0.01],sp)}break;
    case 'target':if(sp>0.12&&since>0.1){c.last=PT;game.target(c.id,sp)}break;
    case 'vsling':if(sp>0.2&&since>0.1&&!(c.api&&$t0(c.api.disabled))){c.last=PT;{const q=(Math.random()-0.5)*0.3,cq=Math.cos(q),sq=Math.sin(q);kick(b,nx*cq-ny*sq,nx*sq+ny*cq,Math.min(2.4,(c.id>0?c.id:80)/80*1.5)*(0.88+Math.random()*0.24))}  /* never twice exactly the same, so a ball can't bounce between two slingshots for ever (Bowie) */SND.play('sling',[cx,cy,0.02],1);if(SCR.on&&c.obj)scriptFire(c.obj,'slingshot',[],b)}else if(sp>0.12&&since>0.04){c.last=PT;SND.play('rubber',[cx,cy,0.01],sp)}break;
    case 'plunger':break;
    default:if(sp>0.1&&since>0.035){c.last=PT;SND.play(c.kind==='metal'||c.kind==='gate'?'metal':c.kind==='rubber'?'rubber':c.kind==='plastic'?'plastic':'wood',[cx,cy,0.01],sp)}
  }
}
function colFlip(f,b){
  {const h=Math.max(b.z||0,b.lvl||0);if((f.z||0)>0.02?h<f.z-0.015:h>0.035)return}  // a flipper up on a raised level, or a ball rolling on a raised level over a flipper below
  const ca=Math.cos(f.a),sa=Math.sin(f.a);
  const FL=f.len||FLEN,r1=f.r1||FR1,r2=f.r2||FR2;
  let t=((b.x-f.px)*ca+(b.y-f.py)*sa)/FL;t=t<0?0:t>1?1:t;
  const cx=f.px+ca*FL*t,cy=f.py+sa*FL*t,rr=r1+(r2-r1)*t;
  let nx=b.x-cx,ny=b.y-cy;const d=Math.hypot(nx,ny),min=R+rr;
  if(d>=min||d<1e-9)return;
  nx/=d;ny/=d;b.x=cx+nx*min;b.y=cy+ny*min;
  const px=cx+nx*rr-f.px,py=cy+ny*rr-f.py,svx=-f.w*py,svy=f.w*px;
  const rvx=b.vx-svx,rvy=b.vy-svy,vn=rvx*nx+rvy*ny;
  if(vn<0){
    const sp=-vn;let e=Math.max(0.3,0.72-0.045*sp);if(sp<0.08)e=0;
    if(Math.abs(f.w)>3&&sp>0.5&&PT-(b.flipT||-9)>0.3){b.flipT=PT;AUTO.flips=(AUTO.flips||0)+1}  /* a flipper swung and hit the ball (for the automatic status) */
    b.vx-=(1+e)*vn*nx;b.vy-=(1+e)*vn*ny;
    const tx=-ny,ty=nx,vt=(b.vx-svx)*tx+(b.vy-svy)*ty,dvt=Math.min(Math.abs(vt),0.12*sp)*Math.sign(vt);
    b.vx-=dvt*tx;b.vy-=dvt*ty;
    if(sp>0.15&&PT-(f.last||0)>0.04){if(SCR.on&&f.name)scriptFire(f.name,'collide',[sp/VPXK*0.01],b);f.last=PT;SND.play('rubber',[cx,cy,0.01],sp*0.8);if(Math.abs(f.w)>3)haptic(f.i?'right':'left',Math.min(1,sp/3),25)}
  }
}

