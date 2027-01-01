// ---------------------------------------------------------------- table maker
// Makes a whole new table from a seed (a number or a word): layout, artwork, name and rules. The same seed always gives the same table, so a link with
// the seed in it is enough to share one. It builds the same kind of data as a .vpx file would give, and the converter does the rest.
const GEN=(()=>{
  const VERSION=1;
  function rng(seed){let h=2166136261;for(const c of String(seed)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}h^=VERSION*7919;let a=h>>>0;
    const f=()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296};for(let i=0;i<5;i++)f();
    const R={f,r:(x,y)=>x+(y-x)*f(),i:(x,y)=>Math.floor(x+(y-x+1)*f()),pick:l=>l[Math.floor(f()*l.length)],chance:p=>f()<p,shuffle:l=>{l=l.slice();for(let i=l.length-1;i>0;i--){const j=Math.floor(f()*(i+1));[l[i],l[j]]=[l[j],l[i]]}return l}};return R}
  // theme: words for the name, letters to spell, playfield colours (top, middle, bottom), three accents, wood/metal colour of the walls
  const THEMES=[
    {k:'space',a:['Cosmic','Lunar','Stellar','Orbital','Galactic','Nova'],n:['Voyage','Rocket','Station','Raiders','Odyssey','Drift'],w:['ORBIT','COMET','SATURN','ROCKET'],bg:['#0a0a2e','#2a1560','#0d2b5c'],ac:['#ffcc33','#ff4f9a','#3fd9ff'],wall:'#3a3f6e',font:'Impact'},
    {k:'ocean',a:['Deep','Coral','Sunken','Tidal','Pirate','Pearl'],n:['Treasure','Reef','Kraken','Harbor','Current','Lagoon'],w:['OCEAN','PEARL','KRAKEN','ANCHOR'],bg:['#063a5e','#0a7a94','#03243f'],ac:['#ffd45e','#ff7a59','#7df0d0'],wall:'#6b4a2b',font:'Georgia'},
    {k:'jungle',a:['Emerald','Jungle','Tiger','Lost','Hidden','Wild'],n:['Temple','Safari','Idol','River','Quest','Canopy'],w:['TIGER','JUNGLE','TEMPLE','VINES'],bg:['#0d3b1e','#2f7a34','#13401f'],ac:['#ffc12e','#ff6a2b','#c8f04a'],wall:'#5a3d1f',font:'Georgia'},
    {k:'city',a:['Neon','Midnight','Turbo','Electric','Chrome','Downtown'],n:['Nights','Racer','Skyline','Arcade','Heist','Express'],w:['NEON','TURBO','NIGHT','CITY'],bg:['#120a2a','#3b0f55','#0b0b22'],ac:['#ff2fa8','#20e3ff','#ffe03a'],wall:'#2a2745',font:'Impact'},
    {k:'desert',a:['Golden','Desert','Dusty','Outlaw','Canyon','Mirage'],n:['Rush','Gulch','Pyramid','Express','Showdown','Oasis'],w:['CACTUS','DESERT','OUTLAW','GOLD'],bg:['#f2a04a','#d9622f','#7a2e1c'],ac:['#fff0b0','#2ec4b6','#ffd23a'],wall:'#7a4a24',font:'Georgia'},
    {k:'haunted',a:['Haunted','Phantom','Creepy','Midnight','Cursed','Spooky'],n:['Manor','Carnival','Crypt','Moon','Graveyard','Masquerade'],w:['GHOST','SPOOKY','CRYPT','WITCH'],bg:['#1a1030','#3f2466','#0f1a22'],ac:['#ff8a1f','#8dff5a','#c79bff'],wall:'#3b2a3f',font:'Georgia'},
    {k:'candy',a:['Sugar','Candy','Bubble','Jelly','Cherry','Lollipop'],n:['Factory','Land','Pop','Rush','Kingdom','Parade'],w:['CANDY','SUGAR','JELLY','SWEET'],bg:['#ff9ecb','#ffd1e8','#b06be0'],ac:['#ff3f7f','#31c6f0','#fff04a'],wall:'#c2477f',font:'Impact'},
    {k:'volcano',a:['Lava','Molten','Inferno','Dragon','Magma','Ember'],n:['Island','Peak','Forge','Fury','Cavern','Lair'],w:['LAVA','MAGMA','DRAGON','FLAME'],bg:['#2a0a0a','#8a1f10','#1c0a12'],ac:['#ffb01f','#ff4a1c','#ffe88a'],wall:'#4a2a22',font:'Impact'},
    {k:'ice',a:['Frozen','Arctic','Crystal','Polar','Glacier','Winter'],n:['Expedition','Palace','Peak','Aurora','Kingdom','Quest'],w:['FROST','POLAR','ICICLE','AURORA'],bg:['#0b2b52','#3f8fc4','#bfe6f7'],ac:['#ffffff','#ff5c7a','#7affea'],wall:'#4d6f8f',font:'Georgia'},
    {k:'circus',a:['Grand','Flying','Amazing','Royal','Dazzling','Rowdy'],n:['Circus','Acrobats','Sideshow','Big Top','Jugglers','Parade'],w:['CIRCUS','CLOWN','TICKET','LIONS'],bg:['#8f1420','#d13a2c','#5a0f2a'],ac:['#ffe28a','#36b3ff','#ffffff'],wall:'#7a1a2a',font:'Georgia'}];
  const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255);
  const PW=952,PH=2162,CX=442.5,mxs=x=>885-x;

  // ---------------------------------------------------------------- JS Storm Lab: the built-in show table. Laid out by hand on the same frame, with models, pictures and music made here too
  const LAB='$lab',LABTH={k:'lab',a:[],n:[],w:[],bg:['#06131f','#12384a','#0a1626'],ac:['#7dff5a','#c07bff','#ffd23a'],wall:'#3d5566',font:'Impact'};
  // small model builder: colours are swatches of one palette picture. Points in Visual Pinball's units, z up
  const PAL=['#c9d3da','#8a97a3','#3a454f','#d9893a','#b5542a','#7dff5a','#c07bff','#ffd23a','#e8edf2','#1b2229','#2f7fd0','#d13a3a','#8fe9ff','#f4f0dc','#6b4a2b','#4fb070'];
  function mb(){const v=[],ix=[],uv=c=>[((c%8)+0.5)/8,(Math.floor(c/8)+0.5)/2],nrm=n=>{const l=Math.hypot(n[0],n[1],n[2])||1;return n.map(q=>q/l)};let F=p=>p;
    const M={v,ix,tf(f){F=f||(p=>p);return M},
      poly(c,P,N){const Q=P.map(F),e=(a,b)=>[b[0]-a[0],b[1]-a[1],b[2]-a[2]],a=e(Q[0],Q[1]),b=e(Q[0],Q[2]),g=nrm([a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]),o=F([0,0,0]),w=N?N.map(n=>{const q=F(n);return nrm([q[0]-o[0],q[1]-o[1],q[2]-o[2]])}):null,
          m=w?w.reduce((s,n)=>[s[0]+n[0],s[1]+n[1],s[2]+n[2]],[0,0,0]):g,out=g[0]*m[0]+g[1]*m[1]+g[2]*m[2]>=0,s0=v.length/8,t=uv(c);
        Q.forEach((q,i)=>{const n=w?w[i]||w[0]:g;v.push(q[0],q[1],q[2],n[0],n[1],n[2],t[0],t[1])});for(let i=1;i<Q.length-1;i++)out?ix.push(s0,s0+i,s0+i+1):ix.push(s0,s0+i+1,s0+i);return M},
      box(c,x0,y0,z0,x1,y1,z1){const f=(P,n)=>M.poly(c,P,[n]);f([[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],[0,0,1]);f([[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]],[0,1,0]);f([[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]],[0,-1,0]);f([[x0,y0,z0],[x0,y1,z0],[x0,y1,z1],[x0,y0,z1]],[-1,0,0]);f([[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1]],[1,0,0]);return M},
      // turned round an upright axis: prof is a list of [radius, height, colour]
      lathe(cx,cy,prof,n){n=n||20;for(let k=0;k<prof.length-1;k++){const [r0,z0,c]=prof[k],[r1,z1]=prof[k+1];if(Math.abs(r1-r0)+Math.abs(z1-z0)<0.01)continue;const nz=r0-r1,nr=z1-z0;for(let i=0;i<n;i++){const a=i/n*6.28319,b=(i+1)/n*6.28319,A=[Math.cos(a),Math.sin(a)],B=[Math.cos(b),Math.sin(b)],P=[[cx+r0*A[0],cy+r0*A[1],z0],[cx+r0*B[0],cy+r0*B[1],z0],[cx+r1*B[0],cy+r1*B[1],z1],[cx+r1*A[0],cy+r1*A[1],z1]],N=[[nr*A[0],nr*A[1],nz],[nr*B[0],nr*B[1],nz],[nr*B[0],nr*B[1],nz],[nr*A[0],nr*A[1],nz]];
          if(r0<0.01){P.splice(0,1);N.splice(0,1)}else if(r1<0.01){P.splice(3,1);N.splice(3,1)}M.poly(c,P,N)}}return M},
      ball(c,cx,cy,cz,r,n){const p=[];for(let i=0;i<=10;i++){const a=-Math.PI/2+i/10*Math.PI;p.push([Math.max(0,r*Math.cos(a)),cz+r*Math.sin(a),c])}return M.lathe(cx,cy,p,n||18)},
      ring(c,cx,cy,cz,R,r,n,m){n=n||28;m=m||8;for(let i=0;i<n;i++)for(let j=0;j<m;j++){const q=(i,j)=>{const a=i/n*6.28319,b=j/m*6.28319;return [[cx+(R+r*Math.cos(b))*Math.cos(a),cy+(R+r*Math.cos(b))*Math.sin(a),cz+r*Math.sin(b)],[Math.cos(b)*Math.cos(a),Math.cos(b)*Math.sin(a),Math.sin(b)]]},A=q(i,j),B=q(i+1,j),C=q(i+1,j+1),D=q(i,j+1);M.poly(c,[A[0],B[0],C[0],D[0]],[A[1],B[1],C[1],D[1]])}return M},
      gear(c,c2,R,h,teeth,hole){const n=teeth*4,rad=i=>((i%4)<2?R:R*0.84),pt=(i,r)=>{const a=i/n*6.28319;return [r*Math.cos(a),r*Math.sin(a)]};for(let i=0;i<n;i++){const a=pt(i,rad(i)),b=pt(i+1,rad(i)),b2=pt(i+1,rad(i+1)),d=pt(i,hole),e=pt(i+1,hole),up=[[0,0,1]];M.poly(c,[[...d,h],[...a,h],[...b,h],[...e,h]],up);M.poly(c,[[...d,0],[...a,0],[...b,0],[...e,0]],[[0,0,-1]]);M.poly(c2,[[...a,0],[...b,0],[...b,h],[...a,h]],[[a[0]+b[0],a[1]+b[1],0]]);if(Math.abs(rad(i)-rad(i+1))>0.1){const s=rad(i+1)>rad(i)?-1:1,t=[-b[1]*s,b[0]*s,0];M.poly(c2,[[...b,0],[...b2,0],[...b2,h],[...b,h]],[t])}M.poly(c2,[[...d,0],[...e,0],[...e,h],[...d,h]],[[-d[0],-d[1],0]])}return M},
      done(){return {v:new Float32Array(v),i:new Uint32Array(ix)}}};return M}
  const face=p=>[p[0],p[2],-p[1]];  // turns an upright axis towards the player: wheels on the back wall

  function labPlan(S,H){const {it,wall,light,lab,trig,kick,timer,mats}=H,A=S.th.ac;
    Object.assign(S,{name:'JS Storm Lab',title:['STORM','LAB'],word:'STORM',lanes:3,bump:3,banks:[],spin:['R'],sauc:[],ramps:[],shots:[],top:{},mods:['roof','orbit'],mid:'reactor',er:160,ey:1212,lab:true,flipUp:'RightFlipperUp'});
    const prim=(n,pos,m,o)=>it('Primitive',Object.assign({NAME:n,VPOS:pos,VSIZ:[1,1,1],mesh:m.done(),IMAG:'pal',MATR:'model',VSBL:true,CLDR:false,ISTO:true},o)),glow=(n,pos,m,o)=>prim(n,pos,m,Object.assign({DILT:1,IMAG:'palglow'},o));
    // deflectors, as on every table
    wall([[20,440],[80,534],[80,550],[20,632]],false,{HTTP:54,ELAS:0.55});for(const m of [false,true])wall([[20,1380],[54,1438],[54,1446],[20,1492]],m,{HTTP:50,ELAS:0.6});
    // three lanes at the top
    for(let i=0;i<4;i++){const x=432+i*82;wall([[x-6,262],[x+2,244],[x+6,258],[x+6,330],[x,338],[x-6,330]],false,{HTTP:45,TOMA:'plastic'})}
    for(let i=0;i<3;i++){trig('Top'+(i+1),473+i*82,292,20);light('L_Top'+(i+1),'c',473+i*82,368,17,A[i])}lab('3 LANES = BONUS X',555,410,16,'#fff');
    // Tesla coil bumpers
    [[468,486],[646,486],[557,628]].forEach((q,i)=>{it('Bumper',{NAME:'Bumper'+(i+1),VCEN:q,RADI:46,FORC:13,BASM:'bbase',SKMA:'bskirt',CAPM:'bcap'+i,BSVS:true,CAVI:false,SKVS:true,RIVS:true});light('L_Bump'+(i+1),'c',q[0],q[1],60,A[i]);
      const m=mb();m.lathe(0,0,[[30,40,2],[30,46,2],[22,48,1],[13,50,1]]);for(let k=0;k<6;k++)m.ring(3,0,0,54+k*7,16-k*0.9,3.6,18,6);m.lathe(0,0,[[9,50,1],[8,100,1]],12);m.ring(8,0,0,103,18,8,22,8);m.ball(0,0,0,112,12);prim('Coil'+(i+1),[q[0],q[1],0],m);
      glow('Zing'+(i+1),[q[0],q[1],0],mb().ring(12,0,0,103,18,9.5,22,8).ball(8,0,0,112,14),{VSBL:false})});
    // ---- the roof: a raised playfield you reach by the left ramp, with its own flipper, a lightning rod to hit, and a wire that crosses the whole table
    const z=92;wall([[24,470],[345,470],[345,935],[24,935]],false,{NAME:'Deck',HTBT:z-8,HTTP:z,IMAG:'roof',TOMA:'deck',SIMA:'deckside'});
    const rail=(l,o)=>wall(l,false,Object.assign({HTBT:z,HTTP:z+26,TOMA:'yellow',SIMA:'yellow',ELAS:0.45},o)),arc=[];for(let i=0;i<=14;i++){const a=Math.PI-i/14*Math.PI;arc.push([184.5+152*Math.cos(a),640-160*Math.sin(a)])}
    rail([[24,470],[345,470],[345,640]].concat(arc.slice().reverse()).concat([[24,640]]));rail([[24,638],[32,638],[32,935],[24,935]]);rail([[337,638],[345,638],[345,935],[337,935]]);
    rail([[122,886],[250,926],[250,935],[122,935]]);
    rail([[320,922],[337,900],[337,935],[320,935]]);it('Gate',{NAME:'RoofGate',VCEN:[77,874],LGTH:98,ROTA:16,HGHT:24,SURF:'Deck',TWWA:false,VSBL:true});  // the ball comes up through it and cannot go back down
    const e=[[256,1296,1],[212,1130,1],[118,1020,1],[78,926,1]];it('Ramp',{NAME:'LRamp',pts:H.P(e),HTBT:0,HTTP:z,WDBT:86,WDTP:66,TYPE:0,WLHL:30,WLHR:30,WVHL:26,WVHR:26,MATR:'ramp',CLDR:true,VSBL:true,RVIS:true,ALGN:1});H.guards(e,false);
    it('Ramp',{NAME:'RoofWire',pts:H.P([[287,927,1],[296,1000,1],[392,1078,1],[560,1108,1],[690,1190,1],[748,1330,1],[751,1530,1]]),HTBT:z,HTTP:46,WDBT:62,WDTP:60,TYPE:1,RADI:7,RADX:42,RADY:50,CLDR:true,MATR:'wire',VSBL:true,RVIS:true});
    it('Flipper',{NAME:'RightFlipperUp',VCEN:[322,800],BASR:15,ENDR:10,FLPR:98,ANGS:-122,ANGE:-66,HGHT:30,SURF:'Deck',MATR:'flip',RUMA:'fliprub',VSBL:true});
    kick('RoofHole',160,585,25,{SURF:'Deck'});
    {const m=mb();m.lathe(0,0,[[13,0,2],[13,5,1],[5,8,1],[4,86,0],[2,118,0]],12);m.ball(7,0,0,122,8);prim('Rod',[160,520,z],m);glow('RodGlow',[160,520,z],mb().ball(12,0,0,122,13),{VSBL:false})}
    light('L_LRamp','a',268,1372,20,A[2],-14);lab('ROOF',290,1424,20,'#fff');S.shots.push({s:'L',k:'Ramp'});
    // ---- the spinner orbit on the right
    H.orbit(true,'R',742,1128);
    // ---- the reactor in the middle: three drop targets guard it, the big ring over it turns
    const rx=478,ry=862,o1=[],o2=[];for(let i=0;i<=16;i++){const a=(-20+i/16*220)*Math.PI/180;o1.push([rx+80*Math.cos(a),ry-80*Math.sin(a)]);o2.push([rx+62*Math.cos(a),ry-62*Math.sin(a)])}wall(o1.concat(o2.reverse()),false,{NAME:'ReactorWall',HTTP:56,TOMA:'yellow',SIMA:'deckside'});
    kick('ReSaucer',rx,ry,30);trig('ReTrap',rx,ry+58,62,false);for(let i=0;i<3;i++){it('HitTarget',{NAME:'DT'+(i+1),VPOS:[rx-52+i*52,ry+92,0],VSIZ:[46,30,34],ROTZ:0,TRTY:1,MATR:'targ'+i,VSBL:true,CLDR:true});light('L_DT'+(i+1),'c',rx-52+i*52,ry+134,14,A[i])}
    S.banks.push({s:'D',n:3,drop:true,gate:true});S.sauc.push({s:'Re',ang:180,nm:'REACTOR'});S.shots.push({s:'Re',k:'Saucer'});light('L_ReSaucer','a',rx,ry+182,17,A[1],0);
    {const m=mb();for(let i=0;i<3;i++){const a=(90+i*120)*Math.PI/180;m.lathe(86*Math.cos(a),-86*Math.sin(a),[[9,0,2],[9,6,2],[6,8,0],[6,112,0],[9,114,7],[0,120,7]],10)}m.ring(1,0,0,108,86,5,36,8);prim('ReactorFrame',[rx,ry,0],m);
      const r=mb();r.ring(3,0,0,0,64,5,36,8);for(let i=0;i<8;i++){const a=i*Math.PI/4,c=Math.cos(a),s=Math.sin(a);r.tf(p=>[p[0]*c-p[1]*s,p[0]*s+p[1]*c,p[2]]);r.box(i%2?7:0,58,-7,-9,76,7,9)}r.tf();prim('ReactorRing',[rx,ry,108],r);
      const oct=(c,k)=>mb().lathe(0,0,[[0,-26*k,c],[14*k,0,c],[0,26*k,c]],6);prim('ReactorCore',[rx,ry,128],oct(6,1),{MATR:'gem'});glow('ReactorGlow',[rx,ry,128],oct(5,1.12),{VSBL:false})}
    // ---- the back of the lab: a neon sign, turning gears, a Tesla tower and Bolt the robot
    {const g=(n,x,zz,R,t,c)=>prim(n,[x,24,zz],mb().tf(face).gear(c,2,R,12,t,R*0.3).lathe(0,0,[[R*0.34,-3,1],[R*0.34,16,1],[0,18,1]],14));g('Gear1',232,152,58,16,3);g('Gear2',142,190,42,12,1);g('Gear3',722,150,50,14,0);
      const t=mb();t.lathe(0,0,[[54,0,2],[54,12,2],[40,16,1],[34,30,1],[24,34,1]],24);for(let k=0;k<13;k++)t.ring(3,0,0,42+k*9.5,24-k*0.8,4.6,22,6);t.lathe(0,0,[[17,34,4],[11,170,4],[16,172,0]],16);t.ring(8,0,0,186,40,14,30,10);t.ball(0,0,0,196,20);prim('Tower',[70,84,62],t);glow('TowerGlow',[70,84,62],mb().ring(12,0,0,186,40,16,30,10),{VSBL:false});
      const b=mb();b.lathe(-22,0,[[13,0,2],[13,16,2],[8,18,1],[8,42,1]],12);b.lathe(22,0,[[13,0,2],[13,16,2],[8,18,1],[8,42,1]],12);b.box(0,-40,-26,40,40,26,116);b.box(2,-30,26,60,30,30,104);b.box(7,-22,30,84,-8,33,96);b.box(5,-4,30,84,10,33,96);b.box(11,14,30,84,26,33,96);b.ring(1,0,0,0,1,0.5,4,3);b.lathe(0,0,[[12,116,2],[12,126,2]],12);b.box(1,-52,-9,84,-40,9,102);b.box(1,40,-9,84,52,9,102);prim('Robot',[856,92,62],b);
      const h=mb();h.box(8,-34,-24,0,34,24,46);h.box(2,-28,24,14,28,27,38);h.box(1,-18,24,4,18,27,9);h.lathe(0,0,[[4,46,1],[3,66,1]],10);h.ball(11,0,0,71,7);h.box(1,-41,-8,14,-34,8,32);h.box(1,34,-8,14,41,8,32);prim('RobotHead',[856,92,188],h);
      const ey=mb().tf(face);ey.lathe(-13,-26,[[9,27.5,5],[9,30,5],[0,31,5]],16);ey.lathe(13,-26,[[9,27.5,5],[9,30,5],[0,31,5]],16);glow('RobotEyes',[856,92,188],ey);
      const arm=mb().lathe(0,0,[[8,-6,0],[8,-10,2],[7,-54,0],[11,-56,7],[11,-70,7],[0,-74,7]],12);prim('RobotArmL',[856-62,96,160],arm);prim('RobotArmR',[856+58,96,160],arm)}
    // pictures standing or hanging in the air: the sign and the lightning
    const fl=(n,img,x,y,zz,w,h,rx2,o)=>it('Flasher',Object.assign({NAME:n,pts:[[x-w/2,y-h/2],[x+w/2,y-h/2],[x+w/2,y+h/2],[x-w/2,y+h/2]].map(p=>({x:p[0],y:p[1],z:0,smooth:false})),FLAX:x,FLAY:y,FHEI:zz,FROX:rx2,FROY:0,FROZ:0,IMAG:img,COLR:[1,1,1],FALP:100,ALGN:1,FVIS:true,ADDB:false},o));
    fl('Sign','sign',476,20,160,360,140,-90);const add={ADDB:true,FVIS:false};fl('Bolt1','bolt1',455,96,262,800,190,-90,add);fl('Bolt2','bolt2',455,100,256,800,190,-90,add);fl('Bolt3','bolt3',455,92,268,800,190,-90,add);
    fl('Arc1','bolt2',557,486,116,178,56,0,add);fl('Arc2','bolt3',557,486,120,178,56,0,add);fl('RodBolt','bolt1',115,302,250,46,440,0,Object.assign({FROZ:0,ALGN:1},add,{IMAG:'boltv'}));
    timer('ToyTimer',40);timer('RoofTimer',1500);
    const Z='Zap',arcN='Arc1.Visible = 0 : Arc2.Visible = 0';
    S.dim='TrapN, Zap, TA, ArcN, RoofN, Jaw, Coil, Hum';S.init=['  ToyTimer.Enabled = True'];S.onShot=['  Zap = 16'];S.onStart=['  PlayMusic "lab.wav", 0.4 : Hum = 1'];S.onMulti=['  Zap = 60','  PlayMusic "storm.wav", 0.45'];S.onCalm=['  PlayMusic "lab.wav", 0.4'];S.onOver=['  EndMusic'];S.onReady=['    DT1.IsDropped = 1 : DT2.IsDropped = 1 : DT3.IsDropped = 1 : Zap = 20'];S.onBump=['  Coil = 5 : ArcN = 4'];
    S.gateOpen=['    Say "REACTOR OPEN", "SHOOT THE CORE", 1600','    Zap = 10'];
    S.x=['Sub LRamp_UnHit()','  Dim q','  If ActiveBall.Y < 1100 Then q = BigShot("THE ROOF", 7500, False)','End Sub','Sub RoofWire_UnHit()','  Add 2500, 500','  PlaySound "syn_chime2"','End Sub','Sub Table1_MusicDone()','  If Not bGameInPlay Then Exit Sub','  If bMulti Then PlayMusic "storm.wav", 0.45 Else PlayMusic "lab.wav", 0.4','End Sub',
      'Sub RoofHole_Hit()','  Dim q','  PlaySound "syn_saucer"','  RoofN = RoofN + 1','  Zap = 34','  If bGameInPlay And Not Tilted Then','    q = BigShot("LIGHTNING STRIKE", 15000, True)','    AddLetter','  End If','  RoofTimer.Enabled = True','End Sub',
      'Sub RoofTimer_Timer()','  RoofTimer.Enabled = False','  PlaySound "syn_kick"','  RoofHole.Kick 118 + Rnd * 10, 9','End Sub',
      "' everything that moves: gears, the reactor, Bolt the robot and the lightning",
      'Sub ToyTimer_Timer()','  Dim f, h','  TA = TA + 1','  f = 1 : If bMulti Then f = 3','  Gear1.RotY = Gear1.RotY + 1.6 * f','  Gear2.RotY = Gear2.RotY - 2.13 * f','  Gear3.RotY = Gear3.RotY - 1.9 * f',
      '  If DBankOpen() Or MBReady Or bMulti Then f = f + 2','  ReactorRing.RotZ = ReactorRing.RotZ + 1.5 * f','  ReactorCore.RotZ = ReactorCore.RotZ - 3 * f : ReactorGlow.RotZ = ReactorCore.RotZ','  ReactorCore.TransZ = 6 * Sin(TA / 9) : ReactorGlow.TransZ = ReactorCore.TransZ',
      '  ReactorGlow.Visible = (DBankOpen() Or MBReady Or bMulti)',
      '  If ReTrap.BallCntOver > 0 Then TrapN = TrapN + 1 Else TrapN = 0','  If TrapN = 24 Then DT1.IsDropped = 1 : DT2.IsDropped = 1 : DT3.IsDropped = 1 : DBankTimer.Enabled = True : PlaySound "syn_knock"',
      '  h = 14 * Sin(TA / 23)','  If bMulti Then h = 26 * Sin(TA / 3.2) : RobotHead.TransZ = 6 * Abs(Sin(TA / 3.2)) Else RobotHead.TransZ = 0','  If Zap > 0 And Not bMulti Then h = 9 * Sin(TA * 1.9)','  RobotHead.RotZ = h : RobotEyes.RotZ = h : RobotEyes.TransZ = RobotHead.TransZ',
      '  RobotEyes.Visible = Not ((TA Mod 90) > 86 Or (Zap > 0 And (TA Mod 4) < 2))','  RobotArmL.RotX = -8 + 6 * Sin(TA / 15) : RobotArmR.RotX = -8 - 6 * Sin(TA / 15)','  If bMulti Then RobotArmL.RotX = -90 + 40 * Sin(TA / 3.2) : RobotArmR.RotX = -90 - 40 * Sin(TA / 3.2)',
      '  If Zap > 0 Then','    Zap = Zap - 1','    f = Int(Rnd * 4)','    Bolt1.Visible = (f = 1) : Bolt2.Visible = (f = 2) : Bolt3.Visible = (f = 3) : RodBolt.Visible = (RoofTimer.Enabled And f > 1)','    TowerGlow.Visible = (f > 0) : RodGlow.Visible = (RoofTimer.Enabled And f > 0)','    If Zap = 0 Then Bolt1.Visible = 0 : Bolt2.Visible = 0 : Bolt3.Visible = 0 : RodBolt.Visible = 0 : TowerGlow.Visible = 0 : RodGlow.Visible = 0','  ElseIf Rnd < 0.004 Then','    Zap = 6','  End If',
      '  If ArcN > 0 Then','    ArcN = ArcN - 1','    If ArcN = 0 Then '+arcN+' Else Arc1.Visible = (ArcN Mod 2) : Arc2.Visible = 1 - (ArcN Mod 2)','  End If',
      '  If Coil > 0 Then','    Coil = Coil - 1','    If Coil = 0 Then Zing1.Visible = 0 : Zing2.Visible = 0 : Zing3.Visible = 0','  End If','End Sub',
      'Function DBankOpen()','  DBankOpen = (DT1.IsDropped And DT2.IsDropped And DT3.IsDropped)','End Function'];
    return S}

  // ---- pictures of the lab
  function labArt(g,S,R,h){const {alpha,poly,circle,ball,hills}=h,t=S.th;
    alpha(0.16,()=>{g.strokeStyle='#8fe9ff';for(let x=0;x<=PW;x+=34){g.lineWidth=x%170?1:2.4;g.beginPath();g.moveTo(x,0);g.lineTo(x,PH);g.stroke()}for(let y=0;y<=PH;y+=34){g.lineWidth=y%170?1:2.4;g.beginPath();g.moveTo(0,y);g.lineTo(PW,y);g.stroke()}});
    // printed circuit lines
    for(let i=0;i<46;i++){let x=Math.round(R.r(1,27))*34,y=Math.round(R.r(4,58))*34;g.strokeStyle=R.pick(['#2f8f7a','#3fc4a0','#6a4fb0','#c08a2a']);g.lineWidth=5;g.lineJoin='round';g.globalAlpha=0.55;g.beginPath();g.moveTo(x,y);const x0=x,y0=y;for(let k=0;k<R.i(2,5);k++){const d=R.i(0,3),l=R.i(2,6)*34;x+=[l,-l,0,l*0.7][d];y+=[0,0,l,l*0.7][d];g.lineTo(x,y)}g.stroke();g.fillStyle=g.strokeStyle;circle(x,y,9);g.fill();circle(x0,y0,9);g.fill();g.globalAlpha=1}
    // glowing pools of light
    for(const [x,y,r,c] of [[478,862,330,'#c07bff'],[557,540,330,'#3fd9ff'],[442,1212,420,'#7dff5a'],[190,1500,300,'#ffd23a'],[700,1500,300,'#ffd23a']]){const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,c+'66');q.addColorStop(1,c+'00');g.fillStyle=q;circle(x,y,r);g.fill()}
    // the reactor's floor plate, with hazard stripes
    g.save();circle(478,862,150);g.clip();g.fillStyle='#ffd23a';g.fillRect(300,700,360,340);g.fillStyle='#1b2229';for(let i=-8;i<18;i++){poly([[300+i*40,690],[320+i*40,690],[660+i*40-340+20,1040],[640+i*40-340+20,1040]]);g.fill()}g.restore();ball(478,862,128,'#5a3b8c','#160c28');g.lineWidth=5;g.strokeStyle='#c07bff';circle(478,862,112);g.stroke();
    // flasks with bubbles
    for(const [x,y,s,c] of [[120,1190,1,'#7dff5a'],[770,560,0.9,'#ffd23a'],[320,1560,0.8,'#c07bff'],[610,1310,0.7,'#3fd9ff']]){g.save();g.translate(x,y);g.scale(s,s);g.fillStyle=c;g.globalAlpha=0.8;poly([[-42,60],[-22,0],[22,0],[42,60]]);g.fill();g.globalAlpha=1;g.lineWidth=6;g.strokeStyle='#eafcff';g.lineJoin='round';g.beginPath();g.moveTo(-14,-62);g.lineTo(-14,-22);g.lineTo(-50,66);g.lineTo(50,66);g.lineTo(14,-22);g.lineTo(14,-62);g.moveTo(-22,-62);g.lineTo(22,-62);g.stroke();g.fillStyle='#fff';for(let i=0;i<7;i++){g.globalAlpha=0.8;circle(R.r(-16,16),R.r(-110,50),R.r(3,8));g.fill()}g.restore()}
    // lightning out of the emblem
    for(let i=0;i<9;i++){const a=i/9*6.2832+0.2;for(const [w,c] of [[13,'rgba(143,233,255,.35)'],[5,'#fff']]){const r2=rng('bolt'+i);g.strokeStyle=c;g.lineWidth=w;g.beginPath();let d=160;g.moveTo(CX+d*Math.cos(a),1212+d*Math.sin(a));while(d<330){d+=r2.r(22,40);const b=a+r2.r(-0.12,0.12);g.lineTo(CX+d*Math.cos(b),1212+d*Math.sin(b))}g.stroke()}}}
  function bolt(w,h,seed,up){const cv=new OffscreenCanvas(w,h),g=cv.getContext('2d'),R=rng(seed);g.fillStyle='#000';g.fillRect(0,0,w,h);const L=up?h:w,D=up?w:h,path=[];const go=(a,b,amp,n)=>{if(!n){path.push(b);return}const m=[(a[0]+b[0])/2,(a[1]+b[1])/2+R.r(-amp,amp)];go(a,m,amp*0.55,n-1);go(m,b,amp*0.55,n-1)};
    const draw=l=>{for(const [lw,c] of [[L/26,'rgba(60,120,255,.28)'],[L/52,'rgba(120,210,255,.6)'],[Math.max(2,L/150),'#fff']]){g.lineWidth=lw;g.strokeStyle=c;g.lineJoin=g.lineCap='round';g.beginPath();l.forEach((p,i)=>{const q=up?[p[1],p[0]]:p;i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])});g.stroke()}};
    path.push([L*0.03,D/2]);go([L*0.03,D/2],[L*0.97,D/2],D*0.36,6);draw(path);for(let i=0;i<5;i++){const p=path[R.i(8,path.length-9)],l=[p];let x=p[0],y=p[1];const s=R.f()<0.5?-1:1;for(let k=0;k<5;k++){x+=R.r(0.01,0.035)*L;y+=s*R.r(0.02,0.09)*D;l.push([x,y])}draw(l)}return cv}
  async function labImages(S,img){const P=new OffscreenCanvas(256,64),g=P.getContext('2d'),I={};PAL.forEach((c,i)=>{g.fillStyle=c;g.fillRect((i%8)*32,Math.floor(i/8)*32,32,32)});I.pal=await img(P,'pal','image/png');const G=new OffscreenCanvas(256,64),gg=G.getContext('2d');gg.drawImage(P,0,0);I.palglow=await img(G,'palglow','image/png');
    for(const [n,s] of [['bolt1','a1'],['bolt2','b2'],['bolt3','c3']])I[n]=await img(bolt(1024,256,s),n);I.boltv=await img(bolt(96,512,'v',true),'boltv');
    // the roof's floor: steel plates, a danger border, and the way to the lightning rod (a picture laid over the whole table, only the roof's part shows)
    const k=0.9,r=new OffscreenCanvas(PW*k,PH*k),q=r.getContext('2d');q.scale(k,k);q.fillStyle='#4b5f6e';q.fillRect(0,440,380,520);q.strokeStyle='#33434f';q.lineWidth=4;for(let y=470;y<940;y+=78)for(let x=24;x<345;x+=80){q.strokeRect(x,y,80,78);q.fillStyle='#7d93a3';for(const [a,b] of [[9,9],[71,9],[9,69],[71,69]]){q.beginPath();q.arc(x+a,y+b,3.4,0,7);q.fill()}}
    q.save();q.beginPath();q.rect(24,470,321,465);q.rect(46,492,277,421);q.clip('evenodd');q.fillStyle='#ffd23a';q.fillRect(20,460,330,480);q.fillStyle='#1b2229';for(let i=-14;i<16;i++){q.beginPath();q.moveTo(20+i*44,460);q.lineTo(42+i*44,460);q.lineTo(502+i*44,940);q.lineTo(480+i*44,940);q.fill()}q.restore();
    q.fillStyle='rgba(143,233,255,.25)';q.beginPath();q.arc(160,585,62,0,7);q.fill();q.lineWidth=5;q.strokeStyle='#8fe9ff';q.stroke();q.textAlign='center';q.textBaseline='middle';q.font='bold 40px Impact, "Arial Black", Arial, sans-serif';q.lineJoin='round';q.lineWidth=9;q.strokeStyle='#10202c';q.fillStyle='#fff';q.strokeText('THE ROOF',190,742);q.fillText('THE ROOF',190,742);q.font='bold 22px Arial, sans-serif';q.lineWidth=6;q.strokeText('HIT THE ROD',165,672);q.fillStyle='#ffd23a';q.fillText('HIT THE ROD',165,672);I.roof=await img(r,'roof');
    const s=new OffscreenCanvas(1080,420),n=s.getContext('2d');n.fillStyle='#0c1720';n.beginPath();n.roundRect?n.roundRect(6,6,1068,408,50):n.rect(6,6,1068,408);n.fill();n.lineWidth=14;n.strokeStyle='#7dff5a';n.stroke();n.textAlign='center';n.textBaseline='middle';n.lineJoin='round';for(const [tx,y,z,c] of [['STORM',140,190,'#8fe9ff'],['LAB',300,190,'#7dff5a']]){n.font='bold '+z+'px Impact, "Arial Black", Arial, sans-serif';for(const [w,a] of [[46,0.18],[28,0.35],[14,0.8]]){n.globalAlpha=a;n.lineWidth=w;n.strokeStyle=c;n.strokeText(tx,540,y,960)}n.globalAlpha=1;n.fillStyle='#fff';n.fillText(tx,540,y,960)}I.sign=await img(s,'sign');return I}
  // ---- the music: two loops, made note by note
  function tune(bpm,bars,storm){const sr=22050,beat=60/bpm,N=Math.round(bars*4*beat*sr),o=new Float32Array(N),R=rng('tune'+storm),hz=m=>440*Math.pow(2,(m-69)/12);
    const tone=(t,d,m,v,w)=>{const a=Math.floor(t*sr),n=Math.floor(d*sr),f=hz(m);let p=0;for(let i=0;i<n;i++){const e=Math.min(1,i/90)*Math.pow(1-i/n,1.6);p+=f/sr;const q=p%1,x=w==='b'?(q<0.5?4*q-1:3-4*q)*0.75+(q<0.5?0.25:-0.25):w==='s'?(q<0.25?0.55:-0.45):Math.sin(q*6.28319)+0.3*Math.sin(q*12.566);o[(a+i)%N]+=x*e*v}};
    const hit=(t,k)=>{const a=Math.floor(t*sr),n=Math.floor((k==='k'?0.16:k==='s'?0.13:0.04)*sr);let p=0,l=0;for(let i=0;i<n;i++){const e=Math.pow(1-i/n,2.4);let x;if(k==='k'){p+=(48+130*Math.exp(-i/500))/sr;x=Math.sin(p*6.28319)*1.1}else{const r=R.f()*2-1;x=k==='h'?r-l:r*0.8+Math.sin(i/sr*6.28*190)*0.4;l=r}o[(a+i)%N]+=x*e*(k==='k'?0.55:k==='s'?0.3:0.13)}};
    const ch=storm?[[45,48,52],[45,48,52],[41,45,48],[43,47,50]]:[[45,48,52],[41,45,48],[48,52,55],[43,47,50]],mel=[76,null,79,76,81,null,79,74,72,null,76,74,71,null,74,71];
    for(let b=0;b<bars;b++){const c=ch[b%4],T=b*4*beat;for(let i=0;i<8;i++)tone(T+i*beat/2,beat*0.44,c[0]-12+(i%4===3?12:0),0.26,'b');for(let i=0;i<16;i++)tone(T+i*beat/4,beat*0.22,c[i%3]+12+(Math.floor(i/3)%2)*12,0.085,'s');
      for(let i=0;i<4;i++){hit(T+i*beat,'k');if(i%2)hit(T+i*beat,'s');hit(T+(i+0.5)*beat,'h');if(storm){hit(T+(i+0.25)*beat,'h');hit(T+(i+0.75)*beat,'k')}}
      if(b>=bars/2||storm)for(let i=0;i<4;i++){const m=mel[(b%4)*4+i];if(m)tone(T+i*beat,beat*0.9,m+(storm?0:0),0.17,'p')}if(!storm&&b%4===3)for(let i=0;i<4;i++)tone(T+3*beat+i*beat/4,beat*0.3,84+i*3,0.08,'p')}
    const u=new Uint8Array(44+N*2),d=new DataView(u.buffer),tg=(p,t)=>{for(let i=0;i<4;i++)u[p+i]=t.charCodeAt(i)};tg(0,'RIFF');d.setUint32(4,36+N*2,true);tg(8,'WAVE');tg(12,'fmt ');d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,1,true);d.setUint32(24,sr,true);d.setUint32(28,sr*2,true);d.setUint16(32,2,true);d.setUint16(34,16,true);tg(36,'data');d.setUint32(40,N*2,true);
    for(let i=0;i<N;i++)d.setInt16(44+i*2,Math.max(-1,Math.min(1,Math.tanh(o[i]*1.15)))*32000,true);return u}

  function plan(seed){const isLab=seed===LAB;
    const R=rng(seed),th=isLab?LABTH:R.pick(THEMES),S={seed:String(seed),th,R,name:isLab?'':R.pick(th.a)+' '+R.pick(th.n),word:isLab?'':R.pick(th.w),items:[],lights:[],labels:[],art:[],lamps:{}};
    const it=(type,o)=>{const q=Object.assign({type,pts:[],raw:{}},type==='HitTarget'?{HTEV:true}:{},o);S.items.push(q);return q},P=(l,m)=>l.map(q=>({x:m?mxs(q[0]):q[0],y:q[1],z:0,smooth:!!q[2],sling:!!q[3]}));
    let wn=0;const wall=(l,m,o)=>it('Wall',Object.assign({NAME:'W'+(++wn),pts:P(l,m),HTBT:0,HTTP:50,TOMA:'walltop',SIMA:'wallside',VSBL:true,SVBL:true,CLDW:true,ELAS:0.35},o));
    const col=i=>hex(th.ac[i%3]);
    // an insert light with its outline: c circle, a arrow (points along ang, degrees, 0 up), b bar
    const light=(name,shape,x,y,r,c,ang,label)=>{let pts=[];if(shape==='c')for(let i=0;i<18;i++)pts.push([Math.cos(i/18*Math.PI*2)*r,Math.sin(i/18*Math.PI*2)*r]);
      else if(shape==='a')pts=[[0,-r*1.5],[r,r*0.1],[r*0.45,r*0.1],[r*0.45,r*1.2],[-r*0.45,r*1.2],[-r*0.45,r*0.1],[-r,r*0.1]];else pts=[[-r*1.5,-r*0.7],[r*1.5,-r*0.7],[r*1.5,r*0.7],[-r*1.5,r*0.7]];
      const a=(ang||0)*Math.PI/180;pts=pts.map(p=>[x+p[0]*Math.cos(a)-p[1]*Math.sin(a),y+p[0]*Math.sin(a)+p[1]*Math.cos(a)]);
      it('Light',Object.assign({NAME:name,VCEN:[x,y],RADI:r*2.2,COLR:hex(c),COL2:hex(c),STAT:0,BWTH:10,pts:P(pts)},/^L_Bump/.test(name)?{BINT:70}:{}));S.lights.push({name,pts,c,x,y,r,label,shape});return name};
    const lab=(t,x,y,s,c,rot,o)=>S.labels.push(Object.assign({t,x,y,s,c,rot:rot||0},o));
    const trig=(n,x,y,r,vis)=>it('Trigger',{NAME:n,VCEN:[x,y],RADI:r||22,SHAP:4,VSBL:vis!==false,EBLD:true});
    const kick=(n,x,y,r,o)=>it('Kicker',Object.assign({NAME:n,VCEN:[x,y],RADI:r||26,TYPE:1,EBLD:true},o));
    const timer=(n,ms)=>it('Timer',{NAME:n,TMIN:ms,TMON:false});
    // ---- the frame: the same on every table, so every one of them plays
    const arch=[[0,-10],[PW,-10],[PW,500],[932,500]];for(let i=0;i<=26;i++){const a=i/26*Math.PI;arch.push([476+456*Math.cos(a),500-430*Math.sin(a)])}arch.push([0,500]);wall(arch,false,{HTTP:62,NAME:'Arch'});
    wall([[0,498],[20,498],[20,1962],[0,1962]],false,{HTTP:62});wall([[932,498],[PW,498],[PW,PH],[932,PH]],false,{HTTP:62});
    wall([[866,560],[869,551],[873,549],[877,551],[880,560],[880,2075],[866,2075]],false,{NAME:'LaneWall',HTTP:55});
    wall([[0,1960],[20,1960],[392,2096],[392,PH],[0,PH]],false,{HTTP:60,NAME:'ApronL',TOMA:'apron',ELAS:0.1});wall([[493,2096],[866,1960],[880,1960],[880,PH],[493,PH]],false,{HTTP:60,NAME:'ApronR',TOMA:'apron',ELAS:0.1});
    it('Gate',{NAME:'LaneGate',VCEN:[904,515],LGTH:78,ROTA:-40,HGHT:52,TWWA:false,VSBL:true});
    it('Plunger',{NAME:'Plunger',VCEN:[906,2060],WDTH:25,HPSL:80,SPDF:95,VSBL:true});trig('LaneTrigger',906,1930,20,false);
    kick('BallRelease',906,1880,22,{TYPE:0});kick('Drain',442.5,2118,48,{TYPE:0});
    for(const m of [false,true]){const s=m?'Right':'Left',X=x=>m?mxs(x):x;
      it('Flipper',{NAME:s+'Flipper',VCEN:[X(276),1826],BASR:21.5,ENDR:13,FLPR:134,ANGS:m?-121:121,ANGE:m?-70:70,HGHT:50,MATR:'flip',RUMA:'fliprub',VSBL:true});
      wall([[82,1566],[88,1560],[95,1566],[95,1694],[262,1801],[254,1813],[82,1706]],m,{NAME:'Guide'+s,HTTP:45});
      wall([[172,1492,0,1],[274,1722],[260,1722],[172,1664]],m,{NAME:s+'SlingShot',SLGF:R.i(62,82),TOMA:'plastic',SIMA:'rubber',HTTP:48});
      trig('Out'+s,X(51),1640,22);trig('In'+s,X(133),1640,22);light('L_Out'+s,'c',X(51),1500,17,th.ac[1]);light('L_In'+s,'a',X(133),1500,16,th.ac[2]);lab('SPECIAL',X(53),1530,9,'#fff');}
    function COMMON(){
    // ---- the letters to spell, in an arc over the flippers, and the bonus lights
    const wl=S.word.length;for(let i=0;i<wl;i++){const t=(i-(wl-1)/2),x=CX+t*52,y=1452+t*t*4;light('L_W'+(i+1),'c',x,y,21,th.ac[0]);lab(S.word[i],x,y+1,26,'#fff',t*4,{ins:true,b:true})}
    for(let i=0;i<4;i++){const x=CX+(i-1.5)*54;light('L_X'+(i+2),'c',x,1640,17,th.ac[2]);lab((i+2)+'X',x,1641,17,'#fff',0,{ins:true,b:true})}
    light('L_MB','b',CX,1560,20,th.ac[1]);lab('MULTIBALL',CX,1561,11,'#fff',0,{ins:true,b:true});light('L_JP','b',CX,1716,20,th.ac[0]);lab('JACKPOT',CX,1717,12,'#fff',0,{ins:true,b:true});
    // general light
    [[230,1250],[655,1250],[442,800],[180,560],[720,560],[442,1500],[230,1780],[655,1780]].forEach((q,i)=>it('Light',{NAME:'GI'+(i+1),VCEN:q,RADI:260,COLR:[1,0.93,0.8],COL2:[1,1,1],STAT:1,BWTH:5,BULT:true,BHHI:28}));
    for(const [n,ms] of [['SaverTimer',1000],['BonusTimer',140],['ServeTimer',900],['AttractTimer',160],['TiltTimer',900],['ShotTimer',1000],['WatchTimer',2000]].concat(S.sauc.map(q=>[q.s+'KickTimer',1400]),S.banks.filter(b=>b.drop).map(b=>[b.s+'BankTimer',900])))timer(n,ms);
    }
    function ORBIT(m,s,y0,y1){const ya=y0||R.i(700,760),yb=y1||R.i(1090,1180),X=x=>m?mxs(x):x;wall([[94,ya+26],[104,ya+4],[118,ya],[132,ya+4],[142,ya+26],[132,yb-40],[118,yb],[104,yb-10],[96,yb-40]],m,{HTTP:52,TOMA:'plastic'});
        it('Spinner',{NAME:s+'Spinner',VCEN:[X(57),yb-150],LGTH:70,HIGH:58,ROTA:0,AFRC:0.986,SVIS:true,SSUP:true,MATR:'spin'});trig(s+'Orbit',X(57),ya+40,24,false);wall([[20,yb+36],[58,yb+96],[58,yb+104],[20,yb+150]],m,{HTTP:50,ELAS:0.55});light('L_'+s+'Orbit','a',X(104),yb+74,19,th.ac[0],m?24:-24);lab('SPINNER',X(128),yb+130,17,'#fff');S.spin.push(s);S.shots.push({s,k:'Orbit'});S.top[s]=ya}
    const GUARDS=(e,m)=>{
        // guide rails beside the low part of the ramp, and a stop under it, so a ball on the playfield never rolls through it
        const at=t=>{const q=[e[0],e[1],e[2]];const i=t<0.5?0:1,u=t<0.5?t*2:t*2-1;return [q[i][0]+(q[i+1][0]-q[i][0])*u,q[i][1]+(q[i+1][1]-q[i][1])*u]};
        for(const sd of [-1,1])wall([0,0.2,0.4,0.6].map(t=>{const p=at(t);return [p[0]+sd*(46-t*6)-3,p[1]]}).concat([0.6,0.4,0.2,0].map(t=>{const p=at(t);return [p[0]+sd*(46-t*6)+3,p[1]]})),m,{HTTP:32,TOMA:'wire',SIMA:'wire',VSBL:true});
        {const p=at(0.6);wall([[p[0]-52,p[1]+14],[p[0]+4,p[1]-46],[p[0]+52,p[1]+14],[p[0]+40,p[1]+18],[p[0],p[1]-28],[p[0]-40,p[1]+18]],m,{HTTP:34,TOMA:'wire',SIMA:'wire'})}
    };
    light('L_Again','a',CX,1930,20,th.ac[0],0);lab('SHOOT AGAIN',CX,1975,20,'#fff');
    if(isLab){const H={it,wall,light,lab,trig,kick,timer,P,guards:GUARDS};Object.assign(S,{banks:[],spin:[],sauc:[],ramps:[],shots:[],top:{}});H.orbit=(m,s,a,b)=>{const ya=a,yb=b;ORBIT(m,s,ya,yb)};labPlan(S,H);S.spin=['R'];COMMON();return S}
    // deflectors on the side walls: without them a ball that follows the arch slides down the wall straight into the outlane
    {const y=R.i(425,455),w=R.i(52,66);wall([[20,y],[20+w,y+92],[20+w,y+108],[20,y+190]],false,{HTTP:54,ELAS:0.55});}
    for(const m of [false,true]){const w=R.i(28,46),y=R.i(1372,1392);wall([[20,y],[20+w,y+58],[20+w,y+66],[20,y+112]],m,{HTTP:50,ELAS:0.6})}
    // ---- top: rollover lanes, or an open top with an extra bumper
    const nl=R.pick([3,3,4,0]);S.lanes=nl;const topc=R.i(415,465);
    if(nl){const gap=82,x0=topc-gap*nl/2;for(let i=0;i<=nl;i++){const x=x0+i*gap;wall([[x-6,266],[x+2,248],[x+6,262],[x+6,334],[x,342],[x-6,334]],false,{HTTP:45,TOMA:'plastic'})}
      for(let i=0;i<nl;i++){trig('Top'+(i+1),x0+gap*(i+0.5),296,20);light('L_Top'+(i+1),'c',x0+gap*(i+0.5),372,17,th.ac[i%3])}lab(nl+' LANES = BONUS X',topc,416,17,'#fff')}
    // ---- bumpers
    const pat=R.pick(nl?['tri','inv','line','diamond']:['tri','diamond','five']),bx=R.i(425,460),by=nl?R.i(560,590):R.i(410,450),d=R.i(92,104);
    const bp={tri:[[-d,0],[d,0],[0,d*1.5]],inv:[[0,0],[-d,d*1.5],[d,d*1.5]],line:[[-d*1.55,d*0.5],[0,0],[d*1.55,d*0.5]],diamond:[[0,-10],[-d*1.15,d],[d*1.15,d],[0,d*2.05]],five:[[-d,-20],[d,-20],[0,d*0.95],[-d*1.2,d*1.9],[d*1.2,d*1.9]]}[pat];S.bump=bp.length;let bmax=0;
    bp.forEach((q,i)=>{const x=bx+q[0],y=by+q[1];bmax=Math.max(bmax,y);it('Bumper',{NAME:'Bumper'+(i+1),VCEN:[x,y],RADI:46,FORC:R.i(11,15),BASM:'bbase',SKMA:'bskirt',CAPM:'bcap'+(i%3),BSVS:true,CAVI:true,SKVS:true,RIVS:true});light('L_Bump'+(i+1),'c',x,y,58,th.ac[i%3])});
    // ---- the two sides: a different feature on each
    const MOD={
      targets(m,s){const n=R.i(3,5),ya=R.i(740,860),h=n*50+30,a=[R.i(92,112),ya+76],b=[R.i(40,56),ya+76+h],drop=R.chance(0.5);wall([[20,ya],a,b,[20,b[1]+62]],m,{HTTP:52});
        const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy),nx=dy/l,ny=-dx/l,X=x=>m?mxs(x):x;for(let i=0;i<n;i++){const t=(i+0.5)/n,x=a[0]+dx*t+nx*9,y=a[1]+dy*t+ny*9,ang=Math.atan2(m?dy:dy,m?-dx:dx)*180/Math.PI,nm=s+'T'+(i+1);
          it('HitTarget',{NAME:nm,VPOS:[X(x),y,0],VSIZ:[42,30,32],ROTZ:(ang+360)%360-180,TRTY:drop?1:4,MATR:'targ'+(i%3),VSBL:true,CLDR:true});light('L_'+nm,'c',X(x+nx*40),y+ny*40,15,th.ac[i%3])}
        S.banks.push({s,n,drop});lab(drop?'DROP BANK':'TARGETS',X(a[0]+86),ya+76+h/2,18,'#fff',m?90:-90);S.top[s]=ya},
      orbit(m,s){ORBIT(m,s)},
      saucer(m,s){const ya=R.i(800,900),X=x=>m?mxs(x):x;wall([[20,ya],[112,ya+74],[112,ya+88],[104,ya+94],[20,ya+94]],m,{HTTP:52});wall([[20,ya+184],[96,ya+204],[104,ya+216],[60,ya+330],[20,ya+390]],m,{HTTP:52});
        kick(s+'Saucer',X(56),ya+146,27);light('L_'+s+'Saucer','a',X(158),ya+150,19,th.ac[1],m?90:-90);lab('SECRET',X(206),ya+158,18,'#fff');S.sauc.push({s,ang:m?262:98});S.shots.push({s,k:'Saucer'});S.top[s]=ya},
      ramp(m,s){const X=x=>m?mxs(x):x,j=R.i(-8,10);const e=[[212+j,1262,1],[162+j,1060,1],[98,850,1],[76,700,1]],top=132;
        it('Ramp',{NAME:s+'Ramp',pts:P(e,m),HTBT:0,HTTP:top,WDBT:84,WDTP:64,TYPE:0,WLHL:30,WLHR:30,WVHL:26,WVHR:26,MATR:'ramp',CLDR:true,VSBL:true,RVIS:true,ALGN:1});
        it('Ramp',{NAME:s+'Wire',pts:P([[76,700,1],[84,628,1],[142,586,1],[204,626,1],[222,740,1],[226,1090,1],[196,1350,1],[134,1530,1]],m),HTBT:top,HTTP:46,WDBT:60,WDTP:60,TYPE:1,RADI:7,RADX:42,RADY:50,CLDR:true,MATR:'wire',VSBL:true,RVIS:true});
        GUARDS(e,m);
        light('L_'+s+'Ramp','a',X(226+j),1340,20,th.ac[2],m?14:-14);lab('RAMP',X(236+j),1394,20,'#fff');S.ramps.push(s);S.shots.push({s,k:'Ramp'});S.top[s]=600}};
    Object.assign(S,{banks:[],spin:[],sauc:[],ramps:[],shots:[],top:{}});
    const two=R.shuffle(['targets','orbit','saucer','ramp']).slice(0,2);if(!two.some(q=>q==='ramp'||q==='saucer'))two[R.i(0,1)]=R.pick(['ramp','saucer']);S.mods=two;MOD[two[0]](false,'L');MOD[two[1]](true,'R');
    // ---- the middle
    const cy=Math.max(bmax+165,R.i(860,900)),needT=!two.includes('targets'),mid=needT?'bank':R.pick(['bank','post','star','open']);S.mid=mid;S.er=mid==='open'?200:168;S.ey=mid==='open'?R.i(1080,1120):Math.min(1235,cy+(mid==='bank'?95:85)+S.er+14);const cx=R.i(425,460);
    if(mid==='bank'){const w=R.pick([3,3,4])*0.5*52+8,n=Math.round((w-8)*2/52);wall([[cx-w,cy],[cx,cy-46],[cx+w,cy],[cx+w,cy+18],[cx-w,cy+18]],false,{HTTP:52});
      for(let i=0;i<n;i++){const x=cx+(i-(n-1)/2)*52;it('HitTarget',{NAME:'CT'+(i+1),VPOS:[x,cy+27,0],VSIZ:[44,30,32],ROTZ:0,TRTY:4,MATR:'targ'+(i%3),VSBL:true,CLDR:true});light('L_CT'+(i+1),'c',x,cy+72,15,th.ac[i%3])}S.banks.push({s:'C',n,drop:false})}
    else if(mid==='post'){for(const q of [[-70,0],[70,0],[0,-60]])wall(Array.from({length:12},(_,i)=>[cx+q[0]+11*Math.cos(i/12*6.2832),cy+q[1]+11*Math.sin(i/12*6.2832)]),false,{HTTP:45,TOMA:'fliprub',SIMA:'fliprub',ELAS:0.8})}
    if(mid==='star'||mid==='post'){trig('Star',cx,cy,24);light('L_Star','c',cx,cy+62,16,th.ac[1]);S.star=true}
    COMMON();
    return S}

  // ---- the rules, as a Visual Pinball script
  function script(S){const L=[],o=(...l)=>L.push(...l),wl=S.word.length,all=S.lights.map(l=>l.name).filter(n=>!/^L_Bump/.test(n));
    const lit=S.shots.map(q=>'L_'+q.s+q.k);
    o("' "+S.name+' - made by the VisualPinballJS table maker from seed '+S.seed,'Option Explicit','Const cGameName = "gen'+S.seed.replace(/[^\w]/g,'_')+'"',
      'Dim Score, HighScore, BallNumber, bGameInPlay, BallsOut, BonusX, Bonus, Letters, MBReady, bMulti, SaverLeft, bAgain, Tilted, TiltN, JP, SpinValue, BumpHits, RampN, Served, Combo, ShotLeft, Step, DMD, DMDok, AutoServe, ExtraGiven, WatchN',
      ...(S.dim?['Dim '+S.dim]:[]),'Dim AllLights','AllLights = Array('+all.join(',')+')',
      'Sub Say(a, b, ms)','  If DMDok Then DMD.DisplayScene00 "", a, 15, b, 15, 14, ms, 14','End Sub',
      'Sub Table1_Init()','  On Error Resume Next','  Set DMD = CreateObject("UltraDMD.DMDObject")','  DMDok = (Err.Number = 0)','  On Error Goto 0',
      '  HighScore = 0','  If LoadValue(cGameName, "High") <> "" Then HighScore = CLng(LoadValue(cGameName, "High"))','  bGameInPlay = False','  Score = 0','  AttractTimer.Enabled = True',...(S.init||[]),...(S.init||[]),'End Sub',
      'Sub Table1_KeyDown(ByVal k)','  If k = PlungerKey Then Plunger.PullBack','  If k = LeftTiltKey Then Nudge 90, 4 : Bumped','  If k = RightTiltKey Then Nudge 270, 4 : Bumped','  If k = CenterTiltKey Then Nudge 0, 4 : Bumped',
      '  If bGameInPlay And Not Tilted Then','    If k = LeftFlipperKey Then LeftFlipper.RotateToEnd : PlaySound "syn_flip" : TurnLanes 1','    If k = RightFlipperKey Then RightFlipper.RotateToEnd'+(S.flipUp?' : '+S.flipUp+'.RotateToEnd':'')+' : PlaySound "syn_flip" : TurnLanes 0','  End If',
      '  If k = StartGameKey And Not bGameInPlay Then StartGame','End Sub',
      'Sub Table1_KeyUp(ByVal k)','  If k = PlungerKey Then Plunger.Fire : PlaySound "syn_plunge"','  If k = LeftFlipperKey Then LeftFlipper.RotateToStart','  If k = RightFlipperKey Then RightFlipper.RotateToStart'+(S.flipUp?' : '+S.flipUp+'.RotateToStart':''),'End Sub',
      'Sub Bumped()','  If Not bGameInPlay Or Tilted Then Exit Sub','  TiltN = TiltN + 1','  TiltTimer.Enabled = True','  If TiltN = 3 Then Say "DANGER", "", 900','  If TiltN > 4 Then','    Tilted = True','    LeftFlipper.RotateToStart','    RightFlipper.RotateToStart','    PlaySound "syn_tilt"','    Say "TILT", "", 2500','  End If','End Sub',
      'Sub TiltTimer_Timer()','  If TiltN > 0 Then TiltN = TiltN - 1','  If TiltN = 0 Then TiltTimer.Enabled = False','End Sub',
      'Sub AllOff()','  Dim q','  For Each q In AllLights','    q.State = 0','  Next','End Sub',
      'Sub AttractTimer_Timer()','  Dim i','  Step = Step + 1','  For i = 0 To UBound(AllLights)','    If (i + Step) Mod 5 = 0 Then AllLights(i).State = 1 Else AllLights(i).State = 0','  Next','End Sub',
      'Sub StartGame()','  AttractTimer.Enabled = False','  AllOff','  Score = 0 : BallNumber = 1 : Letters = 0 : MBReady = False : JP = 25000 : BumpHits = 0 : bAgain = False : BallsOut = 0','  bGameInPlay = True : WatchN = 0 : WatchTimer.Enabled = True',...(S.onStart||[]),'  PlaySound "syn_start"','  Say "'+S.name.toUpperCase()+'", "BALL 1", 1800','  NewBall','End Sub',
      'Sub NewBall()','  Tilted = False : TiltN = 0 : bMulti = False : Bonus = 0 : BonusX = 1 : SpinValue = 100 : RampN = 0 : Combo = 0 : ExtraGiven = False : ShotLeft = 0','  Relight','  Served = 1','  AutoServe = 0','  ServeTimer.Enabled = True','End Sub',
      'Sub ServeTimer_Timer()','  ServeTimer.Enabled = False','  If Served > 0 Then','    BallRelease.CreateBall','    BallsOut = BallsOut + 1','    Served = Served - 1','    PlaySound "syn_kick"','    If AutoServe > 0 Then','      BallRelease.Kick 0, 48','      AutoServe = AutoServe - 1','    Else','      BallRelease.Kick 180, 3','    End If','    If Served > 0 Then ServeTimer.Enabled = True','  End If','End Sub',
      'Sub LaneTrigger_UnHit()','  If bGameInPlay And ActiveBall.VelY < -5 And Not bMulti And SaverLeft = 0 And Bonus = 0 Then SaverLeft = 12 : SaverTimer.Enabled = True : L_Again.State = 2','End Sub',
      'Sub SaverTimer_Timer()','  If SaverLeft > 0 Then SaverLeft = SaverLeft - 1','  If SaverLeft = 0 Then','    SaverTimer.Enabled = False','    If bAgain Then L_Again.State = 1 Else L_Again.State = 0','  End If','End Sub',
      'Sub Drain_Hit()','  PlaySound "syn_drain"','  Drain.DestroyBall','  If Not bGameInPlay Then Exit Sub','  BallsOut = BallsOut - 1','  If SaverLeft > 0 And Not Tilted Then','    Served = Served + 1 : AutoServe = AutoServe + 1','    If Not bMulti Then Say "BALL SAVED", "", 1400','    ServeTimer.Enabled = True','    Exit Sub','  End If','  If BallsOut = 1 And bMulti And Served = 0 Then EndMulti','  If BallsOut <= 0 And Served = 0 Then','    BallsOut = 0','    BonusTimer.Enabled = True','    If Not Tilted And Bonus > 0 Then Say "BONUS " & FormatNumber(Bonus, 0), "x " & BonusX, 1600','  End If','End Sub',
      'Sub BonusTimer_Timer()','  If Bonus > 0 And Not Tilted Then','    Dim part','    part = 5000','    If Bonus < part Then part = Bonus','    Bonus = Bonus - part','    Score = Score + part * BonusX','    PlaySound "syn_chime2"','    Exit Sub','  End If','  BonusTimer.Enabled = False','  SaverLeft = 0',
      '  If bAgain And Not Tilted Then','    bAgain = False : L_Again.State = 0','    Say "SHOOT AGAIN", "", 1600','    NewBall','    Exit Sub','  End If','  BallNumber = BallNumber + 1','  If BallNumber > 3 Then','    GameOver','  Else','    Say "BALL " & BallNumber, "", 1200','    NewBall','  End If','End Sub',
      'Sub GameOver()','  bGameInPlay = False : BallNumber = 0',...(S.onOver||[]),'  LeftFlipper.RotateToStart','  RightFlipper.RotateToStart','  If Score > HighScore Then','    HighScore = Score','    SaveValue cGameName, "High", CStr(HighScore)','    PlaySound "syn_knock"','    Say "NEW HIGH SCORE", FormatNumber(Score, 0), 5000','  Else','    Say "GAME OVER", "HIGH " & FormatNumber(HighScore, 0), 5000','  End If','  AttractTimer.Enabled = True','End Sub',
      'Sub Add(n, b)','  If Not bGameInPlay Or Tilted Then Exit Sub','  Score = Score + n','  Bonus = Bonus + b','End Sub',
      // letters and multiball
      'Sub Relight()','  Dim i','  AllOff');
    for(let i=1;i<=wl;i++)o('  If Letters >= '+i+' Then L_W'+i+'.State = 1');
    for(let i=2;i<=5;i++)o('  If BonusX >= '+i+' Then L_X'+i+'.State = 1');
    o('  If Not MBReady And Not bMulti And Letters < '+wl+' Then Eval("L_W" & (Letters + 1)).State = 2');
    o('  If MBReady Then L_MB.State = 2','  If bAgain Then L_Again.State = 1',...lit.map(n=>'  '+n+'.State = '+(1)),'  If MBReady Then '+(S.sauc.length?S.sauc.map(q=>'L_'+q.s+'Saucer.State = 2').join(' : '):lit[0]+'.State = 2'),'End Sub',
      'Sub AddLetter()','  If Tilted Or bMulti Or MBReady Or Not bGameInPlay Then Exit Sub','  Letters = Letters + 1','  Eval("L_W" & Letters).State = 1','  If Letters < '+wl+' Then Eval("L_W" & (Letters + 1)).State = 2','  If Letters >= '+wl+' Then','    MBReady = True',...(S.onReady||[]),'    Add 25000, 5000','    PlaySound "syn_jack"','    Say "'+S.word+'", "MULTIBALL IS LIT", 2000','    Relight','  Else','    Say Left("'+S.word+'", Letters), "", 700','  End If','End Sub',
      'Sub StartMulti()','  bMulti = True : MBReady = False : Letters = 0 : JP = 25000','  Relight','  L_MB.State = 1 : L_JP.State = 2','  '+lit.map(n=>n+'.State = 2').join(' : '),'  Say "MULTIBALL", "", 2200',...(S.onMulti||[]),'  PlaySound "syn_start"','  SaverLeft = 14 : SaverTimer.Enabled = True : L_Again.State = 2','  Served = '+(S.R.chance(0.35)?2:1)+' : AutoServe = Served','  ServeTimer.Enabled = True','End Sub',
      'Sub EndMulti()','  bMulti = False',...(S.onCalm||[]),'  Relight','End Sub',
      "' a big shot: a jackpot in multiball, starts multiball when it is lit, else scores and builds a combo",
      'Function BigShot(nm, pts, canStart)','  BigShot = False',...(S.onShot||[]).map(l=>'  If bGameInPlay Then'+l),'  If Not bGameInPlay Or Tilted Then Exit Function','  If bMulti Then','    Add JP, 2000','    Say "JACKPOT", FormatNumber(JP, 0), 1600','    PlaySound "syn_jack"','    If JP < 100000 Then JP = JP + 12500','  ElseIf MBReady And canStart Then','    StartMulti','    BigShot = True','  Else','    If ShotLeft > 0 Then Combo = Combo + 1 Else Combo = 1','    ShotLeft = 7 : ShotTimer.Enabled = True','    Add pts * Combo, 1000','    If Combo > 1 Then Say Combo & "-WAY COMBO", FormatNumber(pts * Combo, 0), 1300 Else Say nm, FormatNumber(pts, 0), 900','    PlaySound "syn_chime1"','    AddLetter','    If Combo = 3 And Not ExtraGiven Then ExtraGiven = True : bAgain = True : L_Again.State = 1 : Say "EXTRA BALL", "", 2000 : PlaySound "syn_knock"','  End If','End Function',
      "' every ball gone without a drain (it should not happen): end the ball, so the game never hangs",'Sub WatchTimer_Timer()','  Dim n','  n = UBound(GetBalls) + 1','  If Not bGameInPlay Or n > 0 Or ServeTimer.Enabled Or BonusTimer.Enabled Then WatchN = 0 : Exit Sub','  WatchN = WatchN + 1','  If WatchN > 1 Then WatchN = 0 : BallsOut = 0 : Served = 0 : BonusTimer.Enabled = True','End Sub','Sub ShotTimer_Timer()','  If ShotLeft > 0 Then ShotLeft = ShotLeft - 1','  If ShotLeft = 0 Then ShotTimer.Enabled = False','End Sub');
    for(let i=1;i<=S.bump;i++)o('Sub Bumper'+i+'_Hit()','  PlaySound "syn_bumper"','  BumpHits = BumpHits + 1','  If BumpHits > 40 Then Add 1500, 50 Else Add 300, 20','  If BumpHits = 40 Then Say "SUPER BUMPERS", "", 1400','  L_Bump'+i+'.Duration 2, 420, 0',...(S.onBump?S.onBump.concat('  Zing'+i+'.Visible = 1'):[]),'End Sub');
    for(const s of ['Left','Right'])o('Sub '+s+'SlingShot_Slingshot()','  PlaySound "syn_sling"','  Add 110, 0','End Sub','Sub Out'+s+'_Hit()','  Add 3000, 0','  L_Out'+s+'.State = 1','End Sub','Sub In'+s+'_Hit()','  Add 1000, 200','  L_In'+s+'.State = 1','  PlaySound "syn_roll"','End Sub');
    if(S.lanes){const n=S.lanes;for(let i=1;i<=n;i++)o('Sub Top'+i+'_Hit()','  PlaySound "syn_roll"','  Add 500, 200','  If Not bGameInPlay Then Exit Sub','  L_Top'+i+'.State = 1','  CheckLanes','End Sub');
      o('Sub CheckLanes()','  If '+Array.from({length:n},(_,i)=>'L_Top'+(i+1)+'.State = 1').join(' And ')+' Then','    '+Array.from({length:n},(_,i)=>'L_Top'+(i+1)+'.State = 0').join(' : '),'    If BonusX < 5 Then','      BonusX = BonusX + 1','      Eval("L_X" & BonusX).State = 1','      Say "BONUS " & BonusX & "X", "", 1100','    End If','    Add 5000, 1000','    PlaySound "syn_chime3"','  End If','End Sub',
        'Sub TurnLanes(l)','  Dim t','  If l = 1 Then','    t = L_Top1.State',...Array.from({length:n-1},(_,i)=>'    L_Top'+(i+1)+'.State = L_Top'+(i+2)+'.State'),'    L_Top'+n+'.State = t','  Else','    t = L_Top'+n+'.State',...Array.from({length:n-1},(_,i)=>'    L_Top'+(n-i)+'.State = L_Top'+(n-i-1)+'.State'),'    L_Top1.State = t','  End If','End Sub')}
    else o('Sub TurnLanes(l)','End Sub');
    for(const b of S.banks){const nm=i=>(b.s==='C'?'CT':b.s+'T')+i,N=Array.from({length:b.n},(_,i)=>i+1);
      for(const i of N)o('Sub '+nm(i)+'_Hit()','  PlaySound "syn_target"',...(b.drop?['  '+nm(i)+'.IsDropped = 1']:[]),'  If Not bGameInPlay Or Tilted Then Exit Sub','  If L_'+nm(i)+'.State = 0 Then','    L_'+nm(i)+'.State = 1','    Add 1500, 300','    AddLetter','  Else','    Add 300, 0','  End If','  '+b.s+'Bank','End Sub');
      o('Sub '+b.s+'Bank()','  If '+N.map(i=>'L_'+nm(i)+'.State = 1').join(' And ')+' Then','    '+N.map(i=>'L_'+nm(i)+'.State = 0').join(' : '),'    Add 10000, 2000','    PlaySound "syn_chime3"','    SpinValue = SpinValue + 200','    Say "BANK COMPLETE", "10,000", 1200',...(b.gate?S.gateOpen:b.drop?['    '+b.s+'BankTimer.Enabled = True']:[]),'  End If','End Sub');
      if(b.drop)o('Sub '+b.s+'BankTimer_Timer()','  '+b.s+'BankTimer.Enabled = False','  PlaySound "syn_knock"',...N.map(i=>'  '+nm(i)+'.IsDropped = 0'),'End Sub')}
    const first=!S.sauc.length;
    for(const s of S.spin)o('Sub '+s+'Spinner_Spin()','  PlaySound "syn_clack"','  Add SpinValue, 10','End Sub','Sub '+s+'Orbit_Hit()','  Dim q','  If ActiveBall.VelY < 0 Then q = BigShot("ORBIT", 4000, '+(first&&!S.ramps.length?'True':'False')+')','End Sub');
    for(const s of S.ramps)o('Sub '+s+'Wire_UnHit()','  Dim q','  RampN = RampN + 1','  q = BigShot("RAMP", 7500, '+(first?'True':'False')+')','End Sub');
    for(const q of S.sauc)o('Sub '+q.s+'Saucer_Hit()','  Dim q','  PlaySound "syn_saucer"','  If bGameInPlay And Not Tilted Then',"    q = BigShot(\""+(q.nm||'SECRET')+"\", "+(q.nm?10000:5000)+", True)",'  End If','  '+q.s+'KickTimer.Enabled = True','End Sub','Sub '+q.s+'KickTimer_Timer()','  '+q.s+'KickTimer.Enabled = False','  PlaySound "syn_kick"',...(q.nm?['  DBankTimer.Enabled = True']:[]),'  '+q.s+'Saucer.Kick '+q.ang+' + Rnd * 8 - 4, 14','End Sub');
    if(S.x)o(...S.x);
    if(S.star)o('Sub Star_Hit()','  PlaySound "syn_chime2"','  Add 1000, 300','  L_Star.State = 1','End Sub');
    return L.join('\r\n')+'\r\n'}

  // ---- the artwork
  function paint(S,scale){const s=scale,cv=new OffscreenCanvas(Math.round(PW*s),Math.round(PH*s)),g=cv.getContext('2d'),R=rng(S.seed+'art'),t=S.th,[A,B,C]=t.ac;g.scale(s,s);
    const lg=g.createLinearGradient(0,0,0,PH);t.bg.forEach((c,i)=>lg.addColorStop(i/2,c));g.fillStyle=lg;g.fillRect(0,0,PW,PH);
    const ex=CX,ey=S.ey,er=S.er,circle=(x,y,r)=>{g.beginPath();g.arc(x,y,r,0,7)},alpha=(a,f)=>{g.save();g.globalAlpha=a;f();g.restore()},poly=l=>{g.beginPath();l.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath()};
    // rays from the middle
    const rays=R.pick([18,24,30]);alpha(0.13,()=>{g.fillStyle=A;for(let i=0;i<rays;i++){const a=i/rays*6.2832,b=(i+0.5)/rays*6.2832;poly([[ex,ey],[ex+1800*Math.cos(a),ey+1800*Math.sin(a)],[ex+1800*Math.cos(b),ey+1800*Math.sin(b)]]);g.fill()}});
    const hills=(y,amp,c,a,n)=>alpha(a,()=>{g.fillStyle=c;g.beginPath();g.moveTo(0,PH);const p=R.f()*9,q=R.r(0.6,1.4);for(let x=0;x<=PW;x+=14)g.lineTo(x,y-amp*(0.55*Math.sin(x/PW*6.28*q*n+p)+0.45*Math.sin(x/PW*14*q+p*2)));g.lineTo(PW,PH);g.fill()});
    const dots=(n,c,r0,r1,y1)=>{g.fillStyle=c;for(let i=0;i<n;i++){g.globalAlpha=R.r(0.25,0.95);circle(R.r(0,PW),R.r(0,y1||PH),R.r(r0,r1));g.fill()}g.globalAlpha=1};
    const star=(x,y,r,n,k,c)=>{const l=[];for(let i=0;i<n*2;i++){const q=i%2?r*k:r,a=i/n*Math.PI-Math.PI/2;l.push([x+q*Math.cos(a),y+q*Math.sin(a)])}poly(l);g.fillStyle=c;g.fill()};
    const ball=(x,y,r,c1,c2)=>{const q=g.createRadialGradient(x-r*0.35,y-r*0.4,r*0.1,x,y,r);q.addColorStop(0,c1);q.addColorStop(1,c2);g.fillStyle=q;circle(x,y,r);g.fill()};
    const DO={
      space(){dots(520,'#fff',0.6,2.6);for(let i=0;i<5;i++)alpha(0.16,()=>{const x=R.r(0,PW),y=R.r(0,PH),r=R.r(160,360),q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,R.pick(t.ac));q.addColorStop(1,'transparent');g.fillStyle=q;circle(x,y,r);g.fill()});ball(R.r(120,300),R.r(560,760),R.r(50,80),B,'#200a30');ball(R.r(600,760),R.r(1380,1500),R.r(40,70),C,'#04142e')},
      ocean(){for(let i=0;i<9;i++)hills(500+i*190,26,i%2?C:'#ffffff',0.09,2);for(let i=0;i<70;i++)alpha(R.r(0.2,0.6),()=>{g.strokeStyle='#dffcff';g.lineWidth=2;circle(R.r(0,PW),R.r(200,PH),R.r(4,17));g.stroke()});for(let i=0;i<9;i++){const x=R.r(60,820),y=R.r(500,1500),w=R.r(22,46);alpha(0.75,()=>{g.fillStyle=R.pick(t.ac);g.beginPath();g.ellipse(x,y,w,w*0.5,0,0,7);g.fill();poly([[x+w*0.8,y],[x+w*1.6,y-w*0.5],[x+w*1.6,y+w*0.5]]);g.fill()})}},
      jungle(){for(let i=0;i<70;i++){const x=R.r(-20,PW+20),y=R.r(80,PH),l=R.r(70,190),a=R.r(0,6.28);alpha(R.r(0.25,0.6),()=>{g.translate(x,y);g.rotate(a);g.fillStyle=R.pick(['#1f6b2c','#48a03c','#0f4420','#7fc242']);g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(l*0.5,-l*0.3,l,0);g.quadraticCurveTo(l*0.5,l*0.3,0,0);g.fill();g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=1.5;g.beginPath();g.moveTo(0,0);g.lineTo(l*0.95,0);g.stroke()})}},
      city(){alpha(0.5,()=>{g.strokeStyle=B;g.lineWidth=2;for(let i=0;i<26;i++){g.beginPath();g.moveTo(CX+(i-13)*28,1350);g.lineTo(CX+(i-13)*170,PH);g.stroke();const y=1350+Math.pow(i/26,2)*820;g.beginPath();g.moveTo(0,y);g.lineTo(PW,y);g.stroke()}});for(let L=0;L<2;L++)for(let x=-10;x<PW;){const w=R.r(46,104),h=R.r(180,620)*(L?0.6:1);g.fillStyle=L?'#0c0920':'#1b1240';g.fillRect(x,1352-h,w,h);g.fillStyle=R.pick(t.ac);for(let yy=1352-h+16;yy<1330;yy+=26)for(let xx=x+9;xx<x+w-12;xx+=19)if(R.f()<0.35)g.fillRect(xx,yy,8,12);x+=w+3}},
      desert(){ball(ex,560,170,'#fff6c8','#ffb53a');hills(900,50,'#c9542b',0.8,1);hills(1080,60,'#a63f22',0.85,1);hills(1300,46,'#7f2c1b',0.9,1.5);for(let i=0;i<7;i++){const x=R.r(50,820),y=R.r(1000,1500),h=R.r(60,120);g.strokeStyle='#1f5c40';g.lineCap='round';g.lineWidth=h*0.2;g.beginPath();g.moveTo(x,y);g.lineTo(x,y-h);g.moveTo(x,y-h*0.45);g.lineTo(x+h*0.32,y-h*0.45);g.lineTo(x+h*0.32,y-h*0.75);g.moveTo(x,y-h*0.35);g.lineTo(x-h*0.32,y-h*0.35);g.lineTo(x-h*0.32,y-h*0.62);g.stroke()}},
      haunted(){dots(150,'#fff',0.6,2,900);ball(660,560,120,'#fffbe0','#e8c86a');hills(1050,60,'#150c26',0.8,1);hills(1330,50,'#0a0716',0.85,1.6);for(let i=0;i<16;i++){const x=R.r(60,820),y=R.r(380,1300),w=R.r(16,38);g.fillStyle='#0a0614';g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x-w*0.5,y-w*0.7,x-w,y-w*0.1);g.quadraticCurveTo(x-w*0.5,y-w*0.1,x,y+w*0.35);g.quadraticCurveTo(x+w*0.5,y-w*0.1,x+w,y-w*0.1);g.quadraticCurveTo(x+w*0.5,y-w*0.7,x,y);g.fill()}},
      candy(){for(let i=0;i<44;i++){const x=R.r(0,PW),y=R.r(0,PH),r=R.r(16,52);alpha(0.75,()=>{ball(x,y,r,'#fff',R.pick(t.ac));g.strokeStyle='#fff';g.lineWidth=r*0.14;g.beginPath();for(let a=0;a<15;a+=0.3){const q=r*a/16;g.lineTo(x+q*Math.cos(a),y+q*Math.sin(a))}g.stroke()})}},
      volcano(){hills(820,70,'#3a100c',0.85,1);poly([[120,1560],[370,760],[515,760],[765,1560]]);g.fillStyle='#4a1a14';g.fill();for(let i=0;i<9;i++){g.strokeStyle=R.pick([A,B,C]);g.lineWidth=R.r(6,18);g.lineCap='round';g.beginPath();let x=R.r(380,505),y=766;g.moveTo(x,y);while(y<1560){x+=R.r(-40,40);y+=R.r(50,100);g.lineTo(x,y)}g.stroke()}dots(170,A,1,5,900);hills(1540,30,B,0.55,2)},
      ice(){for(let i=0;i<4;i++)alpha(0.22,()=>{g.strokeStyle=R.pick([B,C,A]);g.lineWidth=R.r(60,120);g.beginPath();const p=R.f()*6;for(let x=-40;x<=PW+40;x+=30)g.lineTo(x,360+i*90+70*Math.sin(x/170+p));g.stroke()});hills(1000,90,'#e8f8ff',0.55,1);hills(1250,60,'#ffffff',0.6,1.5);for(let i=0;i<34;i++){const x=R.r(0,PW),y=R.r(0,PH),r=R.r(10,30);alpha(0.75,()=>{g.strokeStyle='#fff';g.lineWidth=2.4;for(let k=0;k<6;k++){const a=k*Math.PI/3;g.beginPath();g.moveTo(x,y);g.lineTo(x+r*Math.cos(a),y+r*Math.sin(a));g.stroke()}})}},
      circus(){const n=26;for(let i=0;i<n;i++){const a=i/n*6.2832,b=(i+0.5)/n*6.2832;alpha(0.3,()=>{poly([[ex,560],[ex+2000*Math.cos(a),560+2000*Math.sin(a)],[ex+2000*Math.cos(b),560+2000*Math.sin(b)]]);g.fillStyle='#fff3d0';g.fill()})}for(let i=0;i<26;i++)alpha(0.85,()=>star(R.r(0,PW),R.r(80,PH),R.r(10,30),5,0.45,R.pick(t.ac)))}};
    if(S.lab)labArt(g,S,R,{alpha,poly,circle,ball,hills});else DO[t.k]();
    // the emblem in the middle: rings, a big star or ball, and the table's name
    alpha(0.92,()=>{ball(ex,ey,er,t.bg[1],t.bg[2])});g.lineWidth=10;g.strokeStyle=A;circle(ex,ey,er);g.stroke();g.lineWidth=4;g.strokeStyle=B;circle(ex,ey,er-15);g.stroke();
    for(let i=0;i<36;i++){const a=i/36*6.2832;g.fillStyle=i%2?'#fff':A;circle(ex+(er-29)*Math.cos(a),ey+(er-29)*Math.sin(a),4.5);g.fill()}
    star(ex,ey-10,er*0.62,R.pick([5,6,8,12]),R.r(0.45,0.7),C+'');alpha(0.35,()=>star(ex,ey-10,er*0.42,R.pick([5,6,8]),0.55,'#fff'));
    const F=(sz,b)=>(b===false?'':'bold ')+sz+'px '+t.font+', "Arial Black", Arial, sans-serif',out=(tx,x,y,w,c,lw,mw)=>{g.lineJoin='round';g.lineWidth=lw;g.strokeStyle=w;g.strokeText(tx,x,y,mw);g.fillStyle=c;g.fillText(tx,x,y,mw)};
    g.textAlign='center';g.textBaseline='middle';const words=S.title||S.name.toUpperCase().split(' '),w0=words[0],w1=words.slice(1).join(' ');g.font=F(er*0.42);out(w0,ex,ey-er*0.22,'#120b18','#fff',15,er*2.1);g.font=F(er*0.48);out(w1,ex,ey+er*0.2,'#120b18',A,17,er*2.3);
    // under the ramps, orbits and saucers: a coloured path that leads there
    for(const q of S.shots){const l=S.lights.find(l=>l.name==='L_'+q.s+q.k);if(!l)continue;alpha(0.4,()=>{g.strokeStyle=l.c;g.lineWidth=54;g.lineCap='round';g.beginPath();g.moveTo(l.x,l.y);g.quadraticCurveTo((l.x+ex)/2,l.y+150,ex+(q.s==='L'?70:-70),1520);g.stroke()})}
    // the lane, the edges and the slingshots
    g.fillStyle='rgba(0,0,0,.45)';g.fillRect(880,500,52,PH);for(let y=700;y<1900;y+=110){poly([[906,y],[924,y+30],[888,y+30]]);g.fillStyle=A;g.globalAlpha=0.7;g.fill();g.globalAlpha=1}
    // bonus panel
    g.fillStyle='rgba(8,4,20,.62)';g.beginPath();g.roundRect?g.roundRect(CX-126,1526,252,222,26):g.rect(CX-126,1526,252,222);g.fill();g.lineWidth=3;g.strokeStyle=A;g.stroke();
    // inserts
    for(const l of S.lights){poly(l.pts);if(/^L_Bump/.test(l.name)){alpha(0.45,()=>{g.fillStyle=l.c;g.fill()});g.lineWidth=5;g.strokeStyle='#fff';g.stroke();continue}g.fillStyle='#17121f';g.fill();alpha(0.42,()=>{g.fillStyle=l.c;g.fill()});g.lineWidth=5;g.strokeStyle='rgba(0,0,0,.8)';g.stroke();g.lineWidth=2.5;g.strokeStyle='#fff';g.stroke()}
    for(const l of S.labels){g.save();g.translate(l.x,l.y);g.rotate(l.rot*Math.PI/180);g.font=l.ins?'bold '+l.s+'px Arial, sans-serif':F(l.s+3);out(l.t,0,0,'#120b18',l.c,l.ins?3:6,l.ins&&!l.b?undefined:260);g.restore()}
    // printed like a real one: a fine dark line down the edges
    g.strokeStyle='rgba(0,0,0,.55)';g.lineWidth=12;g.strokeRect(20,60,846,PH-60);
    return cv}
  function card(S,w,h,lines,title){const cv=new OffscreenCanvas(w,h),g=cv.getContext('2d'),t=S.th;g.fillStyle='#fbf4e2';g.fillRect(0,0,w,h);g.strokeStyle=t.bg[1];g.lineWidth=14;g.strokeRect(7,7,w-14,h-14);g.textAlign='center';g.textBaseline='middle';g.fillStyle=t.bg[2];g.font='bold 50px '+t.font+', Arial, sans-serif';g.fillText(title,w/2,54,w-50);g.fillStyle='#1b1422';g.font='bold 32px Arial, sans-serif';lines.forEach((l,i)=>g.fillText(l,w/2,112+i*46,w-46));return cv}
  function glass(S){const cv=new OffscreenCanvas(1000,800),g=cv.getContext('2d'),t=S.th;const pf=S.pfc;g.drawImage(pf,0,pf.height*0.3,pf.width,pf.width*0.8,0,0,1000,800);g.fillStyle='rgba(8,4,20,.5)';g.fillRect(0,0,1000,800);
    const w=S.title||S.name.toUpperCase().split(' ');g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';[[w[0],290,190,'#fff'],[w.slice(1).join(' '),490,210,t.ac[0]]].forEach(([x,y,z,c])=>{g.font='bold '+z+'px '+t.font+', "Arial Black", Arial, sans-serif';g.lineWidth=34;g.strokeStyle=t.bg[2];g.strokeText(x,500,y,900);g.lineWidth=16;g.strokeStyle=t.ac[1];g.strokeText(x,500,y,900);g.fillStyle=c;g.fillText(x,500,y,900)});
    g.font='bold 34px Arial, sans-serif';g.fillStyle='#fff';g.fillText(S.lab?'Danger! High voltage! · GigaJunky with Claude':'One of a kind · seed '+S.seed,500,690,900);g.strokeStyle=t.ac[0];g.lineWidth=18;g.strokeRect(9,9,982,782);return cv}
  async function make(seed){const S=plan(seed),t=S.th,img=async(cv,name,type)=>({name,w:cv.width,h:cv.height,mime:type||'image/webp',data:new Uint8Array(await (await cv.convertToBlob({type:type||'image/webp',quality:0.92})).arrayBuffer())});
    const M=(base,rough,metal,op)=>({base:typeof base==='string'?hex(base):base,glossy:[1,1,1],clearcoat:[0,0,0],wrap:0,metal:!!metal,rough,edge:1,opacity:op||1,opActive:op!==undefined&&op<1}),wc=hex(t.wall);
    const mats={walltop:M(wc.map(v=>Math.min(1,v*1.25)),0.5),wallside:M(t.wall,0.5),apron:M(hex(t.bg[2]).map(v=>v*0.8+0.05),0.6),plastic:M(t.ac[2],0.8),rubber:M([0.93,0.93,0.95],0.2),flip:M([0.96,0.96,0.96],0.8),fliprub:M(t.ac[1],0.3),bbase:M([0.9,0.9,0.9],0.6),bskirt:M(t.ac[1],0.6),
      bcap0:M(t.ac[0],0.85),bcap1:M(t.ac[1],0.85),bcap2:M(t.ac[2],0.85),targ0:M(t.ac[0],0.7),targ1:M(t.ac[1],0.7),targ2:M(t.ac[2],0.7),spin:M([0.9,0.9,0.95],0.8,true),ramp:M(t.ac[2],0.9,false,0.45),wire:M([0.88,0.89,0.93],0.9,true)};
    if(S.lab)Object.assign(mats,{deck:M([1,1,1],0.7),deckside:M('#33434f',0.6,true),yellow:M('#ffd23a',0.7),model:M([1,1,1],0.75),gem:M([1,1,1],0.95)});
    for(const k in mats)mats[k].name=k;
    S.pfc=paint(S,1.6);const images={playfield:await img(S.pfc,'playfield')},how=[S.mods.includes('targets')||S.mid==='bank'?'Hit targets to spell '+S.word:'Spell '+S.word];how.push(S.lab?'then shoot the REACTOR for multiball':S.sauc.length?'then shoot SECRET for multiball':S.ramps.length?'then shoot the RAMP for multiball':'then shoot the ORBIT for multiball','In multiball every arrow is a JACKPOT','3 big shots in a row: EXTRA BALL');
    images.card1=await img(card(S,620,300,how,'HOW TO PLAY'),'card1');images.card2=await img(card(S,620,300,S.lab?['Ramp to THE ROOF: hit the rod!','3 targets open the REACTOR','Spell STORM = multiball','3 balls · free play']:['Made by the VisualPinballJS','table maker · seed '+S.seed,(S.lanes?'Top lanes raise the bonus':'Bumpers: 40 hits = SUPER'),'3 balls · free play'],S.name.toUpperCase()),'card2');images.backglass=await img(glass(S),'backglass');if(S.lab){Object.assign(images,await labImages(S,img));how.length=0}
    const deco=(n,x,rot)=>({type:'Decal',pts:[],raw:{},IMAG:n,VCEN:[x,2092],WDTH:206,HIGH:100,ROTA:rot,SURF:x<440?'ApronL':'ApronR'});S.items.push(deco('card1',160,0),deco('card2',725,0));
    return {version:1080,name:'Table1',game:{LEFT:0,TOPX:0,RGHT:PW,BOTM:PH,SLOP:6.3,IMAG:'playfield',GLES:1},items:S.items,images,mats,sounds:[],music:S.lab?[{name:'lab.wav',data:tune(128,16,false)},{name:'storm.wav',data:tune(156,8,true)}]:undefined,collections:[],script:script(S),info:{TableName:S.name,AuthorName:S.lab?'GigaJunky with Claude (Anthropic)':'VisualPinballJS table maker',TableVersion:S.lab?'1.0':'seed '+S.seed,TableDescription:S.lab?'The show table built into VisualPinballJS':'Made by the VisualPinballJS table maker from seed '+S.seed},gen:{seed:S.seed,v:VERSION,lab:S.lab,word:S.word,col:t.ac,theme:t.k,mods:S.mods,mid:S.mid,lanes:S.lanes,bumpers:S.bump}}}
  // the playfield picture again for a table changed in the editor: every light and its words are painted where they are now
  async function repaint(seed,items){const S=plan(seed),by=new Map(items.map(i=>[(i.NAME||'').toLowerCase(),i])),keep=[];for(const l of S.lights){const it=by.get(l.name.toLowerCase());if(!it||!it.VCEN){S.labels=S.labels.filter(q=>!(q.ins&&Math.hypot(q.x-l.x,q.y-l.y)<14));continue}
      const dx=it.VCEN[0]-l.x,dy=it.VCEN[1]-l.y;for(const q of S.labels)if(q.ins&&!q.$m&&Math.hypot(q.x-l.x,q.y-l.y)<14){q.x+=dx;q.y+=dy;q.$m=1}l.x=it.VCEN[0];l.y=it.VCEN[1];if(it.pts&&it.pts.length>2)l.pts=it.pts.map(p=>[p.x,p.y]);if(it.COLR)l.c=css(it.COLR);keep.push(l);by.delete(l.name.toLowerCase())}
    S.lights=keep;for(const it of by.values())if(it.type==='Light'&&!it.BULT&&!it.BGLS&&(it.pts||[]).length>2)S.lights.push({name:it.NAME||'',pts:it.pts.map(p=>[p.x,p.y]),c:css(it.COLR||[1,1,1]),x:it.VCEN[0],y:it.VCEN[1],r:20});
    if(seed===LAB&&!S.title){/* set while its pictures are made */}return paint(S,1.6)}
  const css=c=>'#'+c.map(v=>Math.round(Math.max(0,Math.min(1,v))*255).toString(16).padStart(2,'0')).join('');
  return {make,plan,script,repaint,mb,VERSION}})();
