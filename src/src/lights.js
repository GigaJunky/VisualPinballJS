// ---------------------------------------------------------------- table lights (inserts and glows) for loaded tables
const LGP=prog(`#version 300 es
layout(location=0) in vec3 aP;layout(location=2) in vec3 aC;layout(location=3) in vec2 aUV;layout(location=4) in vec3 aM;
uniform vec3 uLI[192];uniform vec2 uPF;out vec3 vC;out vec2 vUV;out float vK;
void main(){vC=uLI[int(aM.z+0.5)];vUV=aUV;vK=aM.x;gl_Position=vec4(aP.xy/uPF*2.-1.,0.,1.);}`,`#version 300 es
precision highp float;in vec3 vC;in vec2 vUV;in float vK;out vec4 o;
void main(){float f=vK>0.5?1.:pow(max(0.,1.-length(vUV)),2.)*0.6;o=vec4(vC*f,1.);}`);
// a table with baked lighting brings the light of its lamps as pictures: ours must not come on top of it. Lamps the author hid only steer those pictures. own: it also has lamps that are to be seen themselves
const BAKED={t:null,on:false,own:false};
function lampBaked(){if(BAKED.t===TABLE.J)return BAKED;const G=new Set((TABLE.J&&TABLE.J.meshes||[]).filter(m=>m.glow&&m.glow.lmap).map(m=>m.glow.lmap));Object.assign(BAKED,{t:TABLE.J,on:G.size>0,own:false});if(!BAKED.on)return BAKED;
  for(const l of SCR.lights){const n=String(l.name).toLowerCase(),o=SCR.objs&&SCR.objs.get(n);l.$bk=G.has(n)?1:0;l.$bo=o||null;if(!l.$bk&&o&&o.visible!==false&&o.visible!==0)BAKED.own=true}return BAKED}
const OWNS=5;  // how strong a room light of the editor's user is
let LIGHTMESH=null;const lightI=new Float32Array(192),lightRGB=new Float32Array(576);  // up to 192 table lamps (Zelda has more than 64: its general lights were never lit)
// Visual Pinball places a model: scale, extra move, turn Z Y X, object turn Z Y X, then its position (all in its own units)
function vpPlace(rt,pos,sz){const r=i=>(rt[i]||0)*Math.PI/180;let m=M4.sc(sz[0],sz[1],sz[2]);m=M4.mul(M4.tr(rt[3]||0,rt[4]||0,rt[5]||0),m);
  m=M4.mul(M4.rz(r(2)),m);m=M4.mul(M4.ry(r(1)),m);m=M4.mul(M4.rx(r(0)),m);m=M4.mul(M4.rz(r(8)),m);m=M4.mul(M4.ry(r(7)),m);m=M4.mul(M4.rx(r(6)),m);return M4.mul(M4.tr(pos[0],pos[1],pos[2]),m)}
function moveMatrix(d){let o=SCR.on&&SCR.objs?SCR.objs.get(d.obj):null;
  if(!o&&TABLE.look&&TABLE.lookMv){const L=TABLE.lookMv.get(d.obj);if(L){const r=d.move.rt.slice(),p=d.move.pos,s=d.move.sz;for(const v of L)r[v.k]=v.g(Math.atan2(Math.cos(v.f.a),Math.sin(v.f.a))*180/Math.PI,(a,b)=>a+b);o={rotx:r[0],roty:r[1],rotz:r[2],transx:r[3],transy:r[4],transz:r[5],objrotx:r[6],objroty:r[7],objrotz:r[8],x:p[0],y:p[1],z:p[2],size_x:s[0],size_y:s[1],size_z:s[2]}}}
  if(!o)return null;
  const mv=d.move,rt=[o.rotx,o.roty,o.rotz,o.transx,o.transy,o.transz,o.objrotx,o.objroty,o.objrotz].map(Number),pos=[+o.x,+o.y,+(o.z||0)],sz=[o.size_x,o.size_y,o.size_z].map(Number),key=rt.join()+'|'+pos.join()+'|'+sz.join();
  if(d.mkey===key)return d.mmat;d.mkey=key;
  if(!d.base){const J=TABLE.J,o0=J.origin||[0,0],k=VPXK,C=[k,0,0,0, 0,-k,0,0, 0,0,k,0, -o0[0]*k,o0[1]*k,0,1];d.C=C;d.Ci=M4.inv(C);d.base=M4.inv(vpPlace(mv.rt,mv.pos,mv.sz))}
  if(sz.some(v=>!isFinite(v)||v===0)||rt.some(v=>!isFinite(v))||pos.some(v=>!isFinite(v))){d.mmat=null;return null}
  d.mmat=M4.mul(d.C,M4.mul(vpPlace(rt,pos,sz),M4.mul(d.base,d.Ci)));return d.mmat}
function buildLightMesh(){
  const g=new Geo();
  SCR.lights.forEach((Lt,i)=>{if(i>=192||Lt.big)return;const c=Lt.color.map(v=>Math.pow(v,2.2));let gr=Math.min(Lt.r,0.12);
    if(Lt.own&&Lt.bulb)gr=Lt.r;const q=[[-1,-1],[1,-1],[1,1],[-1,1]];g.quad(...q.map(([u,v])=>[Lt.x+u*gr,Lt.y+v*gr,0]),c,[0,0],q,i);
    if(Lt.pts&&Lt.tris&&Lt.tris.length){const s0=g.mark;for(const p of Lt.pts)g.V([p[0],p[1],0],[0,0,1],c,[0,0],[1,0],i);for(let k=0;k<Lt.tris.length;k+=3)g.T(s0+Lt.tris[k],s0+Lt.tris[k+1],s0+Lt.tris[k+2])}});
  gpuFree(LIGHTMESH);LIGHTMESH=g.ix.length?g.upload():null;
}
const SEQN=76;  // how many sequence names the converter numbers (seqblinking 0 … seqlastdynamic)
// ---- light sequencer (LightSeq.Play animation, tail, repeat, pause): runs on game time, overrides its collection's lights (Lt.seq) while it plays
function lsItems(o){const c=SCR.objs.get(String(o.collection||'').toLowerCase());const its=c&&c.$items?c.$items().map(x=>x&&x.$L).filter(Boolean):[];
  if(!its.length)return its;let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const L of its){x0=Math.min(x0,L.x);x1=Math.max(x1,L.x);y0=Math.min(y0,L.y);y1=Math.max(y1,L.y)}
  const cx=(x0+x1)/2,cy=(y0+y1)/2,dx=Math.max(1e-3,x1-x0),dy=Math.max(1e-3,y1-y0),rm=Math.max(1e-3,...its.map(L=>Math.hypot(L.x-cx,L.y-cy)));
  for(const L of its){L.$u=(L.x-x0)/dx;L.$v=(L.y-y0)/dy;L.$r=Math.hypot(L.x-cx,L.y-cy)/rm;L.$a=(Math.atan2(L.x-cx,L.y-cy)/(2*Math.PI)+1)%1}return its}
function lsKey(k,L){const u=L.$u,v=L.$v,a=L.$a;switch(k){case 0:return v;case 1:return 1-v;case 2:return u;case 3:return 1-u;case 4:return (u+v)/2;case 5:return (1-u+v)/2;case 6:return (u+1-v)/2;case 7:return (2-u-v)/2;
  case 8:return Math.abs(u-0.5)*2;case 9:return 1-Math.abs(u-0.5)*2;case 10:return Math.abs(v-0.5)*2;case 11:return 1-Math.abs(v-0.5)*2;case 12:case 13:case 16:case 17:return v;case 14:case 15:case 18:case 19:return u;
  case 20:return L.$r;case 21:return 1-L.$r;case 22:case 24:case 26:case 29:case 32:return a;default:return 1-a}}
function lsNext(o){const q=o.$q||[];const a=q.shift();if(!a){lsEnd(o,false);return}o.$items=lsItems(o);o.$run=Object.assign(a,{t:0,n:0})}
function lsEnd(o,stopped){if(o.$items)for(const L of o.$items)delete L.seq;const was=o.$run;o.$run=null;if(was&&!stopped)scriptFire(o.$name||'', 'playdone')}
function lsTick(dt){for(const o of SCR.lseq||[]){const r=o.$run;if(!r)continue;r.t+=dt;const its=o.$items||[],c=r.seq,ui=Math.max(10,o.updateinterval||25)/1000;
  if(c===2||c===3){for(const L of its)L.seq=c===3?1:0;if(r.t>=Math.max(r.pause/1000,ui)){r.n++;r.t=0;if(r.n>=r.rep)lsNext(o)}continue}
  if(c===0||c===1||c<0||c>=SEQN){const ph=Math.max(0.08,(r.pause||0)/1000||ui*4);const k=Math.floor(r.t/ph);
    for(const L of its)L.seq=c===1?((Math.random()<0.5)?1:0):(k%2===0?1:0);if(c===1&&r.t%ph>dt)for(const L of its)L.seq=L.$rs===undefined?0:L.$rs;if(c===1&&Math.floor((r.t-dt)/ph)!==k)for(const L of its)L.$rs=Math.random()<0.5?1:0;
    if(k>=r.rep*2){r.n=r.rep;lsNext(o)}continue}
  const d=c-4,kind=d>>1,on=(d&1)===0,dur=Math.max(0.25,ui*20),tail=Math.max(0.1,Math.min(1,(r.tail||4)/20));
  if(r.t<=dur){const f=r.t/dur*(1+tail);for(const L of its){const kk=lsKey(kind,L),inb=f>=kk&&f-kk<tail;L.seq=on?(inb?1:0):(inb?0:1)}}
  else{for(const L of its)L.seq=on?0:1;if(r.t>=dur+(r.pause||0)/1000){r.n++;r.t=0;if(r.n>=r.rep)lsNext(o)}}}}
function renderVpxLights(){
  gl.bindFramebuffer(gl.FRAMEBUFFER,lampFB);gl.viewport(0,0,LAMP_W,LAMP_H);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);
  OWN.n=0;if(!LIGHTMESH)return;const now=performance.now(),bk=TABLE.vpx?lampBaked():{};
  SCR.lights.forEach((Lt,i)=>{let on=Lt.state===1?1:0;if(Lt.seq!==undefined){on=Lt.seq}else
    if(Lt.state===2){const pat=Lt.blink||'10',k=Math.floor((now-Lt.t0)/Math.max(10,Lt.blinkInterval))%pat.length;on=pat[k]==='1'?1:0}
    if(Lt.is!==undefined)on*=clamp(Lt.is,0,1.5);  /* many scripts leave their lamps switched on and fade them with this (Indiana Jones) */
    if(TEST.on){const m=Lt.test!==undefined?Lt.test:TEST.all;if(m===1)on=1;else if(m===0)on=0;else if(m===2)on=Math.floor(now/300)%2;if(Lt.tflash&&now<Lt.tflash)on=Math.floor(now/110)%2}  /* test mode */
    Lt.cur+=(on-Lt.cur)*0.35;if(i<192)lightI[i]=Lt.cur*Lt.int*1.3*(Lt.$cap?0.2:1)*(Lt.bulb&&Lt.r>0.05?(Lt.color&&Math.max(...Lt.color)-Math.min(...Lt.color)>0.5?0.7:0.15):1);if(Lt.own&&i<192){const m=TABLE.$pfm===undefined?TABLE.$pfm=(TABLE.J.objects||[]).some(o=>/^playfield_mesh$/i.test(o.name)):TABLE.$pfm;if((Lt.bulb||Lt.own&&!Lt.own1)&&OWN.n<16){const n=OWN.n++,s=Lt.cur*Lt.own*OWNS;OWN.p.set([Lt.x,Lt.y,Math.max(0.01,Lt.r),0],n*4);OWN.c.set(Lt.color.map(v=>Math.pow(Math.max(0,v),2.2)*s),n*3);if(Lt.bulb)lightI[i]=0}else lightI[i]=(Lt.bulb?Lt.cur*Lt.own:lightI[i])*(m?3:1)}/* a light the player put in with the editor: as bright as it is set. A playfield that is a model takes less light */else if(bk.on&&i<192&&(Lt.$bk?bk.own:!Lt.$bo||Lt.$bo.visible===false||Lt.$bo.visible===0))lightI[i]=0});  /* a coloured flasher washes its colour over the table; white general lights only tint */  /* big soft general-illumination bulbs only tint the playfield */
  gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.useProgram(LGP.p);/* each lamp's color as it is now: a script may change it at any time (Alien fades all its lamps through the rainbow) */SCR.lights.forEach((Lt,i)=>{if(i>=192)return;const own=Lt.nc>30&&!Lt.bulb;/* an insert whose color the script keeps fading (Alien; not one that is given a color now and then) shines paler and softer in Visual Pinball: its art stays white, with a hint of the color */for(let q=0;q<3;q++){const v=Math.pow(Math.max(0,Lt.color[q]),2.2);lightRGB[i*3+q]=lightI[i]*(own?(0.45+v*0.55)*0.27:v)}});gl.uniform3fv(LGP.u.uLI,lightRGB);gl.uniform2f(LGP.u.uPF,W,L);
  gl.bindVertexArray(LIGHTMESH.vao);gl.drawElements(gl.TRIANGLES,LIGHTMESH.count,gl.UNSIGNED_INT,0);gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);
}

