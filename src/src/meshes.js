// ---------------------------------------------------------------- meshes
const C={white:[0.92,0.92,0.95],black:[0.05,0.05,0.06],chrome:[0.85,0.86,0.9],wood:[0.45,0.3,0.18],purple:[0.16,0.08,0.26],dark:[0.07,0.06,0.1],red:[0.85,0.1,0.12],
  rubber:[0.06,0.06,0.06],yellow:[1,0.82,0.15],cab:[0.1,0.05,0.18],trim:[0.75,0.76,0.8]};
const MESH={};
function buildMeshes(){
  // playfield
  let g,s;
  // lamp quads (render into the lamp texture)
  g=new Geo();for(const s of INSERTS){const rr=Math.max(s.r||0,(s.w||0)*0.75,(s.h||0)*0.75)*1.25;
    const p=[[s.x-rr,s.y-rr],[s.x+rr,s.y-rr],[s.x+rr,s.y+rr],[s.x-rr,s.y+rr]];
    g.quad(...p.map(q=>[q[0],q[1],0]),[1,1,1],[0,0],p.map(q=>[q[0]/W,q[1]/L]),s.id)}
  MESH.lampq=g.upload();
  // static table parts
  g=new Geo();
  g.wall(LANEWALL_X,-0.005,LANEWALL_X,0.76,0.008,0,0.036,[0.85,0.82,0.9],MAT.paint,[1,0.7,0.3]);
  g.cyl(LANEWALL_X,0.76,0,0.04,0.0055,16,C.chrome,MAT.chrome,true);
  for(let i=0;i<32;i++){const a0=i/32*Math.PI,a1=(i+1)/32*Math.PI;const p0=[ARC_C[0]+Math.cos(a0)*(ARC_R+0.0015),ARC_C[1]+Math.sin(a0)*(ARC_R+0.0015)],p1=[ARC_C[0]+Math.cos(a1)*(ARC_R+0.0015),ARC_C[1]+Math.sin(a1)*(ARC_R+0.0015)];
    g.wall(p0[0],p0[1],p1[0],p1[1],0.003,0,0.032,C.chrome,MAT.chrome)}
  // the wooden fill behind the arch
  for(const side of [0,1]){const corner=side?[W,L]:[0,L],pts=[];
    for(let i=0;i<=16;i++){const a=side?i/16*Math.PI/2:Math.PI-i/16*Math.PI/2;pts.push([ARC_C[0]+Math.cos(a)*(ARC_R+0.003),ARC_C[1]+Math.sin(a)*(ARC_R+0.003)])}
    const s=g.mark;g.V([corner[0],corner[1],0.032],[0,0,1],C.cab,null,MAT.paint);for(const p of pts)g.V([p[0],p[1],0.032],[0,0,1],C.cab,null,MAT.paint);
    for(let i=1;i<pts.length;i++)g.T(s,s+i,s+i+1)}
  // guides
  [GUIDE_L,GUIDE_R].forEach(p=>{for(let i=0;i<2;i++)g.wall(p[i][0],p[i][1],p[i+1][0],p[i+1][1],0.003,0,0.024,C.chrome,MAT.chrome);
    g.cyl(p[0][0],p[0][1],0,0.042,0.0035,12,C.chrome,MAT.chrome,true);g.cyl(p[0][0],p[0][1],0.008,0.02,0.0075,16,C.rubber,MAT.rubber,true);
    g.cyl(p[2][0],p[2][1],0,0.026,0.003,10,C.chrome,MAT.chrome,true)});
  for(let i=0;i<4;i++){g.wall(LANE_X[i],LANE_Y0,LANE_X[i],LANE_Y1,0.004,0,0.022,C.chrome,MAT.chrome);
    for(const y of [LANE_Y0,LANE_Y1]){g.cyl(LANE_X[i],y,0,0.035,0.003,10,C.chrome,MAT.chrome,true);g.cyl(LANE_X[i],y,0.008,0.018,0.0065,16,C.rubber,MAT.rubber,true)}}
  // slingshots
  [[SLING_L,LAMP.slL],[SLING_R,LAMP.slR]].forEach(([s,lid])=>{
    const body=ccw(offsetTri(s,-0.004));g.prism(body,0,0.03,C.white,MAT.plastic);
    for(let i=0;i<3;i++){const a=s[i],b=s[(i+1)%3];if(i!==2)continue;}
    for(let i=0;i<3;i++){const p=s[i];g.cyl(p[0],p[1],0,0.045,0.0035,12,C.chrome,MAT.chrome,true);g.cyl(p[0],p[1],0.008,0.02,0.0075,16,C.rubber,MAT.rubber,true)}
    for(const [i,j] of [[0,1],[1,2]]){const a=s[i],b=s[j],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy),c=offsetTri(s,0)[0];
      let nx=-dy/l,ny=dx/l;const mid=[(a[0]+b[0])/2,(a[1]+b[1])/2],cen=[(s[0][0]+s[1][0]+s[2][0])/3,(s[0][1]+s[1][1]+s[2][1])/3];
      if((mid[0]-cen[0])*nx+(mid[1]-cen[1])*ny<0){nx=-nx;ny=-ny}
      g.wall(a[0]+nx*0.0055,a[1]+ny*0.0055,b[0]+nx*0.0055,b[1]+ny*0.0055,0.004,0.008,0.02,C.rubber,MAT.rubber)}
    const top=ccw(offsetTri(s,0.011));g.prism(top,0.045,0.049,[1,0.4,0.8],MAT.gloss,[1,0.45,0.82],MAT.gloss,false,lid);
  });
  // bumpers (static parts)
  BUMPERS.forEach((b,i)=>{g.cyl(b.x,b.y,0,0.006,0.031,28,C.black,MAT.plastic,true);g.cyl(b.x,b.y,0.006,0.012,0.0275,28,[0.9,0.2,0.3],MAT.plastic,true);
    g.cyl(b.x,b.y,0.012,0.041,0.017,24,C.white,MAT.plastic,true);
    g.cyl(b.x,b.y,0.041,0.054,0.0305,28,[1,0.38,0.08],MAT.gloss,true,[1,0.6,0.25],MAT.gloss,LAMP.bump+i,LAMP.bump+i);
    g.cyl(b.x,b.y,0.054,0.056,0.022,24,[0.9,0.85,0.8],MAT.plastic,true,[0.95,0.75,0.5],MAT.plastic,LAMP.bump+i,LAMP.bump+i)});
  // target bank
  g.prism(ccw(BANK),0,0.036,C.purple,MAT.paint,[0.25,0.12,0.38],MAT.paint);
  g.wall(BANK[1][0],BANK[1][1],BANK[2][0],BANK[2][1],0.003,0,0.037,C.chrome,MAT.chrome);
  // saucer rim
  g.cyl(SAU.x,SAU.y,0,0.003,SAU.r+0.004,28,C.chrome,MAT.chrome,false);g.ring(SAU.x,SAU.y,0.003,SAU.r,SAU.r+0.004,28,C.chrome,MAT.chrome);
  g.cyl(SAU.x,SAU.y,-0.02,0.003,SAU.r,28,[0.02,0.02,0.02],MAT.dark,false);
  // rollover wires
  LANES.forEach(x=>{g.wall(x,ROLL_Y-0.012,x,ROLL_Y+0.012,0.0016,0,0.003,C.chrome,MAT.chrome)});
  // flipper pivots under the bats
  FLIP.forEach(f=>g.cyl(f.px,f.py,0,0.003,0.009,16,C.chrome,MAT.chrome,true));
  MESH.table=g.upload();
  // wire ramp: plastic entrance, then four chrome wires on posts
  g=new Geo();
  const tube=(pts,r,c,m)=>{for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],d=V3.norm(V3.sub(b,a));let u=Math.abs(d[2])<0.9?[0,0,1]:[1,0,0];
      const x=V3.norm(V3.cross(d,u)),y=V3.cross(x,d);
      for(let k=0;k<6;k++){const t0=k/6*Math.PI*2,t1=(k+1)/6*Math.PI*2,o0=V3.add(V3.mul(x,Math.cos(t0)*r),V3.mul(y,Math.sin(t0)*r)),o1=V3.add(V3.mul(x,Math.cos(t1)*r),V3.mul(y,Math.sin(t1)*r));
        g.quad(V3.add(a,o0),V3.add(b,o0),V3.add(b,o1),V3.add(a,o1),c,m)}}};
  const frame=sv=>{const q=rampAt(sv),side=V3.norm(V3.cross(q.d,[0,0,1]));return {p:q.p,side}};
  const N=Math.ceil(RAMP.total/0.01),plasticEnd=0.13,rails=[[-0.0085,0],[0.0085,0],[-0.016,0.013],[0.016,0.013]],wires=rails.map(()=>[]);
  for(let i=0;i<=N;i++){const sv=i/N*RAMP.total,f=frame(sv);if(sv<plasticEnd-0.01)continue;
    rails.forEach((r,k)=>wires[k].push(V3.add(V3.add(f.p,V3.mul(f.side,r[0])),[0,0,r[1]-0.001])))}
  wires.forEach(w=>tube(w,0.0016,C.chrome,MAT.chrome));
  for(let i=0;i<N;i++){const s0=i/N*RAMP.total,s1=(i+1)/N*RAMP.total;if(s0>=plasticEnd)break;const a=frame(s0),b=frame(s1),w=0.022;
    const al=V3.add(a.p,V3.mul(a.side,-w)),ar=V3.add(a.p,V3.mul(a.side,w)),bl=V3.add(b.p,V3.mul(b.side,-w)),br=V3.add(b.p,V3.mul(b.side,w)),up=[0,0,0.024];
    g.quad(al,ar,br,bl,[0.55,0.35,0.95],MAT.gloss);g.quad(al,bl,V3.add(bl,up),V3.add(al,up),[0.6,0.4,1],MAT.gloss);g.quad(br,ar,V3.add(ar,up),V3.add(br,up),[0.6,0.4,1],MAT.gloss)}
  for(let k=1;k<RAMP_PTS.length-1;k+=2){const p=RAMP_PTS[k];if(p[2]<0.03)continue;g.cyl(p[0],p[1],0,p[2]-0.002,0.0025,8,C.chrome,MAT.chrome,true);
    const f=frame(RAMP.len[k*16]);g.wall(...[-0.02,0.02].flatMap(o=>[p[0]+f.side[0]*o,p[1]+f.side[1]*o]),0.003,p[2]-0.004,p[2]-0.001,C.chrome,MAT.chrome)}
  MESH.ramp=g.upload();
  // apron (textured)
  g=new Geo();
  const ap=[[0,-0.12],[LANEWALL_X+0.004,-0.12],[LANEWALL_X+0.004,0.032],[0,0.032]];
  g.quad(...ap.map(p=>[p[0],p[1],0.03]),[1,1,1],MAT.gloss,ap.map(p=>[p[0]/(LANEWALL_X+0.004),(p[1]+0.12)/0.152]));
  g.quad([0,0.032,0],[LANEWALL_X+0.004,0.032,0],[LANEWALL_X+0.004,0.032,0.03],[0,0.032,0.03],[0.3,0.2,0.45],MAT.plastic,[[0,0.99],[1,0.99],[1,1],[0,1]]);
  MESH.apron=g.upload();
  buildCabinet();
  // room
  g=new Geo();g.quad([-6,0,6],[6,0,6],[6,0,-6],[-6,0,-6],[0.8,0.8,0.8],[0.04,0],[[0,0],[1,0],[1,1],[0,1]]);MESH.floor=g.upload();
  g=new Geo();
  for(const [a,b] of [[[-4,-4],[4,-4]],[[4,-4],[4,4]],[[-4,4],[-4,-4]],[[4,4],[-4,4]]]){
    g.quad([a[0],0,a[1]],[b[0],0,b[1]],[b[0],3.2,b[1]],[a[0],3.2,a[1]],[0.05,0.045,0.07],MAT.paint);
    const n=V3.norm([-(b[1]-a[1]),0,b[0]-a[0]]);
    for(const [h,col] of [[2.4,[1,0.25,0.7]],[2.47,[0.2,0.85,1]]]){const o=V3.mul(n,0.02);
      g.quad(V3.add([a[0],h,a[1]],o),V3.add([b[0],h,b[1]],o),V3.add([b[0],h+0.025,b[1]],o),V3.add([a[0],h+0.025,a[1]],o),col,[0.3,0],null,LAMP.neon)}}
  g.quad([-4,3.2,4],[4,3.2,4],[4,3.2,-4],[-4,3.2,-4],[0.02,0.02,0.03],MAT.paint);
  MESH.room=g.upload();
  // dynamic parts
  g=new Geo();g.prism(flipOutline(FR1-0.0018,FR2-0.0018,FLEN,18),0.002,0.022,C.white,MAT.plastic,[0.98,0.98,1],MAT.plastic,true);
  g.prism(flipOutline(FR1,FR2,FLEN,18),0.008,0.016,C.red,MAT.rubber,null,null,true);
  g.cyl(0,0,0.022,0.0245,0.0045,12,C.chrome,MAT.chrome,true);MESH.flip=g.upload();
  g=new Geo();g.sphere(1,16,[1,1,1],[1,1]);MESH.ball=g.upload();
  g=new Geo();g.quad([-1,-1,0],[1,-1,0],[1,1,0],[-1,1,0],[1,1,1],MAT.gloss,[[0,0],[1,0],[1,1],[0,1]]);MESH.puck=g.upload();
  g=new Geo();g.V([0,0,0],[0,0,1],[1,1,1],[0,0],MAT.gloss);for(let i=0;i<=24;i++){const a=i/12*Math.PI;g.V([Math.cos(a),Math.sin(a),0],[0,0,1],[1,1,1],[0,0],MAT.gloss)}for(let i=1;i<=24;i++)g.T(0,i,i+1);MESH.disc=g.upload();
  g=new Geo();g.sphere(1,6,[0.85,0.8,0.98],MAT.plastic);MESH.joint=g.upload();
  g=new Geo();g.sphere(1,6,[1,0.6,0.15],MAT.plastic);MESH.jointHold=g.upload();
  g=new Geo();g.sphere(1,6,[0.2,1,0.4],MAT.plastic);MESH.jointMove=g.upload();
  g=new Geo();g.cyl(0,0,0,0.006,0.022,24,C.chrome,MAT.chrome,true);MESH.bring=g.upload();
  g=new Geo();g.box(0.004,-0.0008,-0.026,GATE_LEN-0.002,0.0008,0,C.chrome,MAT.chrome);s=g.mark;g.cyl(0,0,0,GATE_LEN,0.0015,8,C.chrome,MAT.chrome,true);g.xf(s,M4.ry(Math.PI/2));MESH.gate=g.upload();
  g=new Geo();TARGETS.forEach((t,i)=>{});
  MESH.tgt=[];TARGETS.forEach((t,i)=>{const gg=new Geo(),ang=Math.atan2(TGD[1],TGD[0]),len=Math.hypot(t.b[0]-t.a[0],t.b[1]-t.a[1]);
    gg.box(-len/2,-0.003,0.002,len/2,0.003,0.028,hex(TGCOL[i]),MAT.gloss);gg.box(-0.002,-0.012,0,0.002,-0.003,0.02,C.chrome,MAT.chrome);
    gg.xf(0,M4.mul(M4.tr(t.c[0],t.c[1],0),M4.rz(ang)));MESH.tgt.push(gg.upload())});
  g=new Geo();g.box(-0.0035,-0.006,0.002,0.0035,0.006,0.008,[1,1,1],MAT.rubber);
  MESH.sling=null;
  g=new Geo();g.box(-0.018,-0.022,-0.07,0.018,0.022,0.04,[0.12,0.12,0.14],MAT.dark);g.box(-0.012,-0.03,-0.06,0.012,-0.022,-0.03,[0.3,0.3,0.35],MAT.plastic);
  s=g.mark;g.cyl(0,0,0,0.004,0.035,24,[0.2,0.2,0.24],MAT.dark,false);g.xf(s,M4.mul(M4.tr(0,0,-0.07),M4.rx(Math.PI/2)));MESH.ctrl=g.upload();
  g=new Geo();for(let i=0;i<32;i++){const a=i/32*Math.PI*2,b=(i+1)/32*Math.PI*2;g.quad([Math.cos(a)*0.1,0.003,Math.sin(a)*0.1],[Math.cos(a)*0.13,0.003,Math.sin(a)*0.13],[Math.cos(b)*0.13,0.003,Math.sin(b)*0.13],[Math.cos(b)*0.1,0.003,Math.sin(b)*0.1],[0.4,0.9,1],[0,0])}MESH.reticle=g.upload();
  // glow quads (filled each frame)
  MESH.glow={vao:gl.createVertexArray(),vb:gl.createBuffer(),count:0,data:new Float32Array(64*6*14)};
  gl.bindVertexArray(MESH.glow.vao);gl.bindBuffer(gl.ARRAY_BUFFER,MESH.glow.vb);gl.bufferData(gl.ARRAY_BUFFER,MESH.glow.data.byteLength,gl.DYNAMIC_DRAW);
  [[0,3,0],[1,3,12],[2,3,24],[3,2,36],[4,3,44]].forEach(([l,n,o])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,56,o)});gl.bindVertexArray(null);
}
buildMeshes();

// ---------------------------------------------------------------- DMD
let dmdKey='';
const fmt=n=>n.toLocaleString('en-US');
function dmdName(){const n=TABLE.name.toUpperCase();if(n.length<=19)return n;const c=n.slice(0,20),i=c.lastIndexOf(' ');return i>5?c.slice(0,i):c.slice(0,18)}  // the table's name on the score display, never cut inside a word
// the table's own score screen (TABLE.board), laid flat on the cabinet's screen
function boardMesh(){const B=TABLE.board;B.bb=MESH.bb;const {yb,zf}=MESH.bb,k=Math.min(0.41/B.w,0.17/B.h);
  for(const f of B.items){const g=new Geo();for(let i=0;i<f.v.length;i+=5)g.V([(f.v[i]-B.cx)*k,yb+0.125+(f.v[i+1]*B.dy+f.v[i+2]*B.dz-B.cs)*k,zf+0.004],[0,0,1],[1,1,1],[f.v[i+3],f.v[i+4]],MAT.plastic);for(let i=0;i<f.t.length;i+=3)g.T(f.t[i],f.t[i+1],f.t[i+2]);f.bmesh=g.upload()}}
// the game's own tables: a colour score screen, drawn anew 25 times a second. The message picks the show
const MD={t:0,k:'',t0:0,s:Array.from({length:26},()=>[Math.random()*128,Math.random()*32,8+Math.random()*30])};
function madeDmd(t){if(t-MD.t<0.04&&t>=MD.t)return;const dt=Math.min(0.1,Math.max(0,t-MD.t));MD.t=t;const g=dmdG,G0=TABLE.gen,C=G0.col||['#ffcc33','#ff4f9a','#3fd9ff'],d=SCR.display(),a=String(d.a),b=String(d.b||''),key=d.big?'score':a+'|'+b;if(key!==MD.k){MD.k=key;MD.t0=t}const e=t-MD.t0,live=!!SCR.G.bgameinplay,multi=!!SCR.G.bmulti;
  g.globalAlpha=1;g.fillStyle='#000';g.fillRect(0,0,128,32);g.textAlign='center';g.textBaseline='middle';const txt=(x,s,px,y,c,w)=>{g.font='bold '+px+'px Arial,sans-serif';g.lineWidth=3;g.strokeStyle='#000';g.lineJoin='round';g.strokeText(x,s,y,w||124);g.fillStyle=c;g.fillText(x,s,y,w||124)};
  const burst=(n,sp)=>{for(let i=0;i<n;i++){const q=i/n*6.2832+t*sp;g.fillStyle=C[i%3];g.globalAlpha=0.55;g.beginPath();g.moveTo(64,16);g.lineTo(64+90*Math.cos(q),16+90*Math.sin(q));g.lineTo(64+90*Math.cos(q+0.16),16+90*Math.sin(q+0.16));g.fill()}g.globalAlpha=1},
    zap=n=>{for(let i=0;i<n;i++){g.strokeStyle=i%2?'#fff':'#8fe9ff';g.lineWidth=1;g.beginPath();let x=0,y=4+Math.random()*24;g.moveTo(x,y);while(x<128){x+=6+Math.random()*9;y=Math.max(1,Math.min(31,y+(Math.random()-0.5)*18));g.lineTo(x,y)}g.stroke()}},
    stars=k=>{for(const q of MD.s){q[0]-=q[2]*dt*k;if(q[0]<0){q[0]=128;q[1]=Math.random()*32}g.fillStyle=q[2]>26?'#9aa':'#445';g.fillRect(q[0],q[1],1,1)}},pop=1+0.12*Math.sin(t*14),up=a.toUpperCase();
  if(d.big&&live){stars(multi?5:1);if(multi){for(let i=0;i<3;i++){g.fillStyle=C[i];g.beginPath();g.arc(12+i*52+8*Math.sin(t*3+i),4+22*Math.abs(Math.sin(t*4+i*1.3)),3,0,7);g.fill()}}
    const gr=g.createLinearGradient(0,2,0,20);gr.addColorStop(0,'#fff');gr.addColorStop(1,C[0]);txt(a,64,19,11,gr);
    const w=G0.word||'',n=Number(SCR.G.letters)||0,rdy=!!SCR.G.mbready,x0=64-(w.length-1)*4.5;if(!multi)for(let i=0;i<w.length;i++)txt(w[i],x0+i*9,9,26,rdy?(Math.floor(t*6)%2?C[1]:'#fff'):i<n?C[1]:'#3a3a48');else txt('JACKPOT '+fmt(Number(SCR.G.jp)||0),64,8,26,C[2]);
    txt('B'+(Number(SCR.G.ballnumber)||1),8,8,26,C[2]);if((Number(SCR.G.bonusx)||1)>1)txt(SCR.G.bonusx+'X',120,8,26,C[2])}
  else if(!live&&!/GAME OVER|HIGH|TILT/.test(up)){const n=TABLE.name.toUpperCase(),k=Math.floor(t/4)%3,f=(t%4);if(G0.lab&&f<0.35)zap(3);stars(2);const y=Math.min(11,-8+f*50);if(k===1&&Number(SCR.G.highscore)>0){txt('HIGH SCORE',64,11,y-1,C[1]);txt(fmt(Number(SCR.G.highscore)),64,13,24,'#fff')}else{const gr=g.createLinearGradient(0,2,0,20);gr.addColorStop(0,'#fff');gr.addColorStop(1,C[k%3]);txt(n,64,17,y,gr);if(Math.floor(t*2)%2)txt(document.body.classList.contains('bytouch')?'TAP LAUNCH TO START':'PRESS 1 TO START',64,10,25,C[0])}}
  else if(/JACKPOT|LIGHTNING/.test(up)){burst(9,2.4);if(/LIGHT/.test(up))zap(3);txt(a,64,(b?15:19)*pop,b?10:16,Math.floor(t*10)%2?'#fff':C[0]);if(b)txt(b,64,15,24,'#fff')}
  else if(/MULTIBALL|REACTOR/.test(up+b)){burst(12,-1.6);for(let i=0;i<4;i++){g.fillStyle='#dfe8ee';g.beginPath();g.arc((e*70+i*38)%150-10,27-20*Math.abs(Math.sin(e*5+i)),4,0,7);g.fill()}txt(a,64,(b?15:19)*pop,b?10:16,'#fff');if(b)txt(b,64,10,25,C[0])}
  else if(/TILT|DANGER/.test(up)){const s=(Math.random()-0.5)*5;if(Math.floor(t*8)%2){g.fillStyle='#7a0010';g.fillRect(0,0,128,32)}txt(a,64+s,22,16+s/2,'#fff')}
  else if(/HIGH SCORE|EXTRA/.test(up)){for(let i=0;i<26;i++){g.fillStyle=C[i%3];g.fillRect((i*37+Math.sin(t*3+i)*6)%128,(i*13+t*26)%32,2,2)}txt(a,64,14*pop,b?10:16,'#fff');if(b)txt(b,64,14,24,C[0])}
  else{stars(1.5);const x=64+Math.max(0,1-e*4)*130;txt(a,x,b?15:18,b?10:16,'#fff');if(b)txt(b,128-x,13,24,C[0])}
  dmdKey='';gl.bindTexture(gl.TEXTURE_2D,TX.dmd);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,dmdCv);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false)}
function dmdUpdate(t){
  if(LOAD.on){G.msg={text:'LOADING',sub:LOAD.pct>=0?LOAD.pct+' %':'PLEASE WAIT',until:G.t+1}}
  else if(TABLE.gen&&SCR.on){madeDmd(performance.now()/1000);return}
  if(!LOAD.on&&SCR.flexDraw)SCR.flexDraw();
  let a,b='';
  let sb=false;if(SCR.on&&!G.msg){const d=SCR.display?SCR.display():{a:TABLE.name,b:''};a=String(d.a).slice(0,22);b=String(d.b||'').slice(0,30);sb=!!d.big}
  else if(G.msg){a=G.msg.text;b=G.msg.sub}
  else if(G.mode==='attract'){const k=Math.floor(t/3)%4;[a,b]=[[TABLE.vpx?dmdName():'JS COMET',TABLE.vpx?'FREE PLAY':'PINBALL'],['PRESS START',''],['HIGH SCORE',fmt(G.hi)],['LAST GAME',fmt(G.last)]][k]}
  else{a=fmt(G.score);b='BALL '+G.ball+(G.bx>1?'   '+G.bx+'X':'')+(G.extra?'   EB':'')+(G.mb?'   MULTIBALL':G.save>0?'   SAVE':'')}
  const big=SCR.on?sb:!G.msg&&G.mode!=='attract';
  const key=a+'|'+b+'|'+big;if(key===dmdKey)return;dmdKey=key;
  const g=dmdG;g.fillStyle='#000';g.fillRect(0,0,128,32);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';
  if(big){g.font='bold 19px Arial,sans-serif';g.fillText(a,64,12,124);g.font='bold 8px Arial,sans-serif';g.fillText(b,64,27,124)}
  else{g.font='bold '+(b?13:16)+'px Arial,sans-serif';g.fillText(a,64,b?10:16,124);if(b){g.font='bold 10px Arial,sans-serif';g.fillText(b,64,25,124)}}
  gl.bindTexture(gl.TEXTURE_2D,TX.dmd);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,dmdCv);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
  const h=$('hud');if(h&&!XR.session)h.textContent=SCR.on?(b?a+'   '+b:a):(G.mode==='attract'?(G.msg?a+'  '+b:'High score '+fmt(G.hi)):fmt(G.score)+'   Ball '+G.ball+(G.msg?'\n'+a+' '+b:''));
}
// a hockey puck lying flat: radius 1, half as high, its edges a little rounded, with a coloured spot on top
function puckMesh(top,mid,side){const g=new Geo(),n=40,h=0.5,b=0.05,ring=(r0,z0,r1,z1,nr,nz,c,m)=>{const s=g.mark;for(let i=0;i<=n;i++){const a=i/n*2*Math.PI,x=Math.cos(a),y=Math.sin(a);g.V([x*r0,y*r0,z0],[x*nr,y*nr,nz],c,[0,0],m);g.V([x*r1,y*r1,z1],[x*nr,y*nr,nz],c,[0,0],m)}for(let i=0;i<n;i++){const q=s+i*2;g.T(q,q+2,q+1);g.T(q+1,q+2,q+3)}};
  const M=[0.55,0];ring(1,0,1,h-b,1,0,side,M);ring(1,h-b,1-b,h,0.707,0.707,side.map((v,i)=>(v+top[i])/2),M);ring(1-b,h,0.52,h,0,1,top,M);ring(0.52,h,0,h,0,1,mid,M);return g.upload()}
