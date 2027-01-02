// ---------------------------------------------------------------- rendering
// scale and fov: the size of the picture in a headset, and how much coarser its edges may be. gmin: a baked lamp glow fainter than this is left out
const QUAL={high:{scale:1,fov:0.5,gmin:0.01,shadows:1,glass:1,glow:1,dpr:2},medium:{scale:0.85,fov:0.8,gmin:0.05,shadows:0,glass:1,glow:1,dpr:1.5},low:{scale:0.65,fov:1,gmin:0.12,shadows:0,glass:0,glow:0,dpr:1},
  auto:{gmin:0.05,shadows:0,dpr:1.5}};
// auto, for headsets: goes down and up these steps while playing (xrAuto)
const QSTEP=[{scale:1,fov:0.6,glass:1,glow:1},{scale:0.85,fov:0.8,glass:1,glow:1},{scale:0.75,fov:1,glass:0,glow:0},{scale:0.65,fov:1,glass:0,glow:0},{scale:0.55,fov:1,glass:0,glow:0}];Object.assign(QUAL.auto,QSTEP[1]);
const PREF=Object.assign({quality:/OculusBrowser|Quest|Pico/i.test(navigator.userAgent)?'medium':'high',view:0,sound:true,height:0,seat:'auto'},JSON.parse(localStorage.getItem('pinjs-prefs')||'{}'));
const savePref=()=>{if(LOOKP)return;try{localStorage.setItem('pinjs-prefs',JSON.stringify(PREF))}catch(_){}};
if(!PREF.hFix){PREF.hFix=1;if(!(Math.abs(PREF.height)<0.25))PREF.height=0;savePref()}  /* until 0.9.190 moving the machine in AR also changed VR's table height */
const STATIC_L=[[0.04,0.62,0.11],[0.48,0.62,0.11],[0.24,0.14,0.13],[0.26,0.98,0.16]];
const STATIC_C=[[1.0,0.84,0.66],[1.0,0.84,0.66],[0.75,0.82,1.0],[1.0,0.86,0.7]];
const lightP=new Float32Array(36),lightC=new Float32Array(36);
// a Visual Pinball table's day/night setting (its global emission scale: 1 is daylight, Bowie 0.09, Zelda 0.22) dims the room and
// general lighting, so the table's own lamps glow, as in Visual Pinball
function giScale(){const T=TABLE&&TABLE.vpx&&TABLE.J&&TABLE.J.light,d=T?T.day*Math.max(1,(T.env||2)/2):1;/* a table can be lit by the picture of a room alone, set stronger (Indiana Jones: 4, most have 1 to 2) */return Math.min(1,Math.max(0.3,0.22+0.85*Math.sqrt(Math.max(0,d))))}
// how much of its picture a part shows whatever the light ("disable lighting"): the script's number, or the table's own
function partDL(d){let v=d.dl||0;if(d.obj&&SCR.on&&SCR.objs){const o=SCR.objs.get(d.obj),g=o?Number(o.blenddisablelighting):NaN;if(g===g)v=g}return v>0&&v<=1?v:0}
// the plastic inserts that shine now: their reflector's picture in its material's color, as bright as the script says, added on top of the clear cover
function insDraw(){if(!TABLE.vpx||!SCR.on||!SCR.objs)return;let L=TABLE.$ins;if(!L||TABLE.$insN!==TABLE.draws.length){TABLE.$insN=TABLE.draws.length;L=TABLE.$ins=TABLE.draws.filter(d=>d.ins>0)}if(!L.length)return;let on=false;const up=TABLE.insUp?M4.tr(0,0,TABLE.insUp):null;
  for(const d of L){const o=SCR.objs.get(d.obj);if(!o||o.visible===false||o.visible===0)continue;const v=(Number(o.blenddisablelighting)||0)/d.ins;if(!(v>0.01))continue;if(!on){on=true;gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false)}gl.uniform1f(U.uUnl,Math.min(1.2,v)*26);draw(d.mesh,0,up,{tex:d.tex})}
  if(on){gl.uniform1f(U.uUnl,0);gl.disable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(true)}}
function setLights(){
  const gi=giScale();for(let i=0;i<4;i++){lightP.set([STATIC_L[i][0]*W/0.52,STATIC_L[i][1]*L/1.08,STATIC_L[i][2]],i*3);lightC.set(STATIC_C[i].map(v=>v*1.15*gi),i*3)}
  if(TABLE.comet)BUMPERS.forEach((b,i)=>{const k=lamp[LAMP.bump+i];lightP.set([b.x,b.y,0.06],(4+i)*3);lightC.set([1*k*0.9,0.6*k*0.9,0.3*k*0.9],(4+i)*3)});
  // a Visual Pinball table: its brightest coloured lamps up high (flashers on towers and posts) light the walls and parts around them
  else if(TABLE.vpx&&SCR.lights){const hi=SCR.lights.filter(l=>l.z&&(l.cur||0)>0.05&&l.color&&Math.max(...l.color)-Math.min(...l.color)>0.5).sort((a,b)=>b.cur-a.cur).slice(0,7),slots=[4,5,6,8,9,10,11];
    for(let i=0;i<7;i++){const l=hi[i],j=slots[i],sh=l?0.6*(l.r<0.03?0.45:1)/hi.filter(o=>Math.hypot(o.x-l.x,o.y-l.y)<0.03).length:0;  /* small lamps, and two in one place (Tommy's signs), share the light */lightP.set(l?[l.x,l.y,l.z]:[0,0,-5],j*3);lightC.set(l?l.color.map(v=>v*l.cur*sh):[0,0,0],j*3)}}
  else for(const j of [8,9,10,11]){lightP.set([0,0,-5],j*3);lightC.set([0,0,0],j*3)}
  const sl=Math.max(lamp[LAMP.slL],lamp[LAMP.slR]),s=lamp[LAMP.slL]>lamp[LAMP.slR]?SLING_L:SLING_R;
  if(flashLight[3]>sl){lightP.set(flashLight.slice(0,3),21);lightC.set([flashLight[3],flashLight[3],flashLight[3]],21)}
  else{lightP.set([s[0][0]*0.5+s[2][0]*0.5,s[1][1],0.06],21);lightC.set([sl*1.2,sl*0.4,sl*0.9],21)}
}
let RF=0;  /* counts the pictures: what both eyes share is worked out once */
// an old table's bumpers are lamps too: on, off or blinking, as the table and its script say
function bumpLamps(){if(!TABLE.bmp)TABLE.bmp=(TABLE.bumpers||[]).map(b=>{const k=(b.name||'').toLowerCase();return {k,m:(TABLE.J.objects||[]).find(o=>o.type==='Bumper'&&(o.name||'').toLowerCase()===k)||{}}});const now=performance.now();
  for(let i=0;i<TABLE.bmp.length&&i<32;i++){const {k,m}=TABLE.bmp[i],o=SCR.on&&SCR.objs&&SCR.objs.get(k),st=Number(o?o.state:m.state)||0,p=String(o?o.blinkpattern:m.blink||'10')||'10',t=Math.max(40,Number(o?o.blinkinterval:m.blinkInterval)||125);
    const on=TEST.on&&TEST.all!==null&&TEST.all!==undefined?(TEST.all===2?Math.floor(now/300)%2:TEST.all?1:0):st===1?1:st===2?(p[Math.floor(now/t)%p.length]==='1'?1:0):0;lamp[i]+=(on-lamp[i])*0.35}}
// other tables: the cap shines with the light that lies under it, and flashes three times when a ball hits it
function capLamps(){const now=performance.now(),B=TABLE.bumpers,S=SCR.lights||[];if(TABLE.capL===undefined||TABLE.capS!==S.length){TABLE.capS=S.length;TABLE.capL=B.map(b=>S.filter(L=>Math.hypot(L.x-b.x,L.y-b.y)<0.02))}
  for(let i=0;i<B.length&&i<32;i++){const t=now-(B[i].hitT||-1e9);let on=0;for(const L of TABLE.capL[i])on=Math.max(on,Math.min(1,L.cur||0));const q=t<420?(Math.floor(t/70)%2?0.35:2.1):0.75+0.45*on;lamp[i]+=(q-lamp[i])*(t<420?0.7:0.3)}}
function renderLamps(){RF++;holTick();stkTick();pupTick();b2sTick();if(TABLE.lit)lightSheets();
  if(TABLE.vpx){if(TABLE.old)bumpLamps();else if((TABLE.bumpers||[]).length)capLamps();renderVpxLights();return}
  gl.bindFramebuffer(gl.FRAMEBUFFER,lampFB);gl.viewport(0,0,LAMP_W,LAMP_H);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);
  gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
  gl.useProgram(LP.p);gl.uniform1fv(LP.u.uLamp,lamp);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,TX.lit);gl.uniform1i(LP.u.uLit,0);
  gl.bindVertexArray(MESH.lampq.vao);gl.drawElements(gl.TRIANGLES,MESH.lampq.count,gl.UNSIGNED_INT,0);
  gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);
}
// a high bulb glows only where the table has a model right at it (a tower cap, a flasher dome); a wide flasher hanging over the table just lights it
// a flasher's own dome model (a primitive named like it: "FlasherT5" for "flasher5", or a dome/flash/bulb model) up to 30 cm away gets the halo
/* a light under a bumper cap model ("BumperCap1" over "Bumper1Light") lights the cap itself, not a ring on the playfield */
function capPrim(Lt){const J=TABLE.J;if(!J||Lt.dome)return false;const o0=J.origin||[0,0],k=VPXK;
  for(const o of J.objects||[])if(o.type==='Bumper'&&o.x!==undefined&&Math.hypot((o.x-o0[0])*k-Lt.x,(o0[1]-o.y)*k-Lt.y)<0.025){Lt.bump=o.name.toLowerCase();break}  /* the bumper's own stem and base glow from its light too */
  for(const o of J.objects||[]){if(o.type!=='Primitive'||o.x===undefined||o.vis===false||!(/cap/i.test(o.name)||/bump/i.test(o.name)&&/cap/i.test(o.img||'')))continue;const d=Math.hypot((o.x-o0[0])*k-Lt.x,(o0[1]-o.y)*k-Lt.y);if(d<0.025){Lt.dome=o.name.toLowerCase();return true}}return false}
function nearPrim(Lt){const J=TABLE.J,o0=J&&J.origin||[0,0],k=VPXK,num=(String(Lt.name).match(/(\d+)$/)||[])[1];let best=null,bd=1e9;
  for(const o of (J&&J.objects)||[]){if(o.type!=='Primitive'||o.x===undefined||o.vis===false)continue;const px=(o.x-o0[0])*k,py=(o0[1]-o.y)*k,d=Math.hypot(px-Lt.x,py-Lt.y);
    const kw=(String(Lt.name).match(/flash|dome|bulb/i)||[])[0],named=!!kw&&o.name.toLowerCase().includes(kw.toLowerCase())&&(!num||(o.name.match(/(\d+)$/)||[])[1]===num);
    if(named&&d<0.3&&d-1<bd){best=[px,py,(o.z||0)*k+0.012,o.name.toLowerCase()];bd=d-1}else if(d<0.025&&d<bd){best=[Lt.x,Lt.y];bd=d}}  /* a dome named like the flasher wins */
  if((!best||!best[3])&&(Lt.z||0)>0.08&&Lt.color){  /* a high coloured lamp with a plain name (Spider Man's "F29b", blue, blinking): the nearest dome model of its colour up to 30 cm away */
    const c=Lt.color,cw=c[2]>c[0]*1.5&&c[2]>c[1]*1.5?'blue':c[0]>c[2]*1.5&&c[1]>c[2]*1.5?'yellow':c[0]>c[1]*1.5&&c[0]>c[2]*1.5?'red':c[1]>c[0]*1.5&&c[1]>c[2]*1.5?'green':'';let bd2=1e9;
    for(const o of (J&&J.objects)||[]){if(o.type!=='Primitive'||o.x===undefined||o.vis===false||!/dome/i.test(o.name))continue;const nm=o.name.toLowerCase();if(cw&&!nm.includes(cw)&&!nm.includes({blue:'blu',red:'ross',yellow:'giall',green:'verd'}[cw]))continue;
      const px=(o.x-o0[0])*k,py=(o0[1]-o.y)*k,d=Math.hypot(px-Lt.x,py-Lt.y);if(d<0.3&&d<bd2){bd2=d;best=[px,py,(o.z||0)*k+0.012,nm]}}}
  if(best){Lt.hx=best[0];Lt.hy=best[1];if(best[2]!==undefined)Lt.hz=best[2];if(best[3])Lt.dome=best[3]}return !!best}  /* on a dome: at the dome's height */
function fillGlows(){
  const d=MESH.glow.data;let n=0;
  const add=(x,y,z,s,c)=>{if(n>=64)return;
    let o=n*6*14;for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){d[o]=x;d[o+1]=y;d[o+2]=z;d[o+3]=0;d[o+4]=0;d[o+5]=1;d[o+6]=c[0];d[o+7]=c[1];d[o+8]=c[2];d[o+9]=u;d[o+10]=v;d[o+11]=s;d[o+12]=0;d[o+13]=-1;o+=14}n++};
  if(TABLE.comet)for(const s of INSERTS){const k=lamp[s.id];if(k<0.03)continue;const c=LAMPCOL[s.id];add(s.x,s.y,0.006,Math.max(s.r||0,s.w||0,s.h||0)*2.4,c.map(v=>Math.pow(v,1/2.2)*k*0.55))}
  if(TABLE.comet)BUMPERS.forEach((b,i)=>{const k=lamp[LAMP.bump+i];add(b.x,b.y,0.05,0.06,[k*0.75,k*0.5,k*0.3])});
  if(XR.session&&(XR.knobNear||PL.grab))add(PL.x,KNOB_Y-PL.travel*PL.pull,0.008,0.05,PL.grab?[0.9,0.6,0.2]:[0.45,0.35,0.15]);
  if(TABLE.comet)for(const [lid,s] of [[LAMP.slL,SLING_L],[LAMP.slR,SLING_R]]){const k=lamp[lid];if(k>0.05)add((s[0][0]+s[1][0]+s[2][0])/3,(s[0][1]+s[1][1]+s[2][1])/3,0.05,0.07,[k*0.8,k*0.35,k*0.7])}
  // a Visual Pinball table's lit lamps glow (bulbs higher up, inserts in the playfield); the table's bloom setting scales it
  if(TABLE.vpx&&SCR.lights){const bl=Math.min(2,(TABLE.J&&TABLE.J.light&&TABLE.J.light.bloom)||1),dk=1.3-giScale()*0.6;
    for(const Lt of SCR.lights){if(n>=64)break;  /* no more fit; the rest was worked out for nothing (Dark Chaos: 699 lamps, half of a headset's time) */const k=(Lt.cur||0)*(Lt.int||1);if(Lt.$halo===undefined)Lt.$halo=!!(Lt.z&&nearPrim(Lt));if(k<0.06||(Lt.bulb&&Lt.r>0.05&&!Lt.$halo)||TABLE.look&&Lt.z)continue;  /* no halo for big soft general-illumination bulbs; a bulb up high (on a tower) glows there */const c=Lt.color||[1,1,0.6],cg=Lt.bulb&&!Lt.z&&Math.max(...c)-Math.min(...c)>0.6;  /* a bulb in a strong color round the table throws a wide glow (Alien) */
      const sm=Lt.z&&Lt.r<0.025?0.35/SCR.lights.filter(o=>o.z&&(o.cur||0)>0.3&&Math.hypot(o.x-Lt.x,o.y-Lt.y)<0.03).length||0.35:1;  /* a small lamp by a sign glows a little; only a flasher shines far (Tommy) */
      const I=Lt.int===undefined?1:Lt.int,sf=Lt.z&&I<0.95?I*I/(SCR.lights.filter(o=>o.z&&o.int<0.95&&(o.cur||0)>0.3&&Math.hypot(o.x-Lt.x,o.y-Lt.y)<0.12).length||1):1;  /* soft lamps inside a building share a soft glow (Medieval Madness's castle was a white blot) */
      add(Lt.$halo&&Lt.hx!==undefined?Lt.hx:Lt.x,Lt.$halo&&Lt.hy!==undefined?Lt.hy:Lt.y,Lt.hz!==undefined&&Lt.$halo?Lt.hz:Lt.z?Lt.z+0.008:(Lt.bulb?0.02:0.005),Lt.z?(sm<1?0.045:0.09):Math.min(0.07,Math.max(0.02,(Lt.r||0.03)*1.2))*(cg?1.1:1),c.map(v=>sm*sf*Math.pow(Math.max(0,v),1/2.2)*(Lt.z?Math.min(Lt.cur||0,1)*(Math.max(...c)-Math.min(...c)>0.5?1.0:0.12):Math.min(k,1)*(cg?0.2:Lt.nc>30&&!Lt.bulb?0.05:0.17))*bl*dk))  /* a coloured bulb up high shines; a plain white one only a little */}}
  MESH.glow.count=n*6;gl.bindBuffer(gl.ARRAY_BUFFER,MESH.glow.vb);gl.bufferSubData(gl.ARRAY_BUFFER,0,d,0,n*6*14);
}
const U=P.u;
// what the graphics chip was told last, so it isn't told again (a headset spends much of its time on this); forgotten at the start of every view
const ST={mode:-1,on:-1,tex:null,uv:null,id:false},UV1=[1,1],CARP=[10,10];
function draw(m,mode,model,opt){
  if(ST.mode!==mode){ST.mode=mode;gl.uniform1i(U.uMode,mode)}
  if(model&&model!==IDM){ST.id=false;gl.uniformMatrix4fv(U.uModel,false,model)}else if(!ST.id){ST.id=true;gl.uniformMatrix4fv(U.uModel,false,IDM)}
  const tx=opt&&opt.tex||null,on=tx?1:0,uv=opt&&opt.uvs||UV1;if(ST.on!==on){ST.on=on;gl.uniform1i(U.uTexOn,on)}if(tx&&ST.tex!==tx){ST.tex=tx;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tx)}
  if(ST.uv!==uv){ST.uv=uv;gl.uniform2fv(U.uUVS,uv)}if(opt&&opt.tint)gl.uniform3fv(U.uTint,opt.tint);
  VARI.use(VARI.get(mode,on,!tx||!tx.$full));gl.bindVertexArray(m.vao);if(m.ib)gl.drawElements(gl.TRIANGLES,m.count,gl.UNSIGNED_INT,m.off||0);else gl.drawArrays(gl.TRIANGLES,0,m.count);
}
const IDM=M4.I();
// a flat picture in a ball's place, turned to the eye (cam); fw: that much nearer to it
function puckM(b,bz,cam,k,fw){const c=[b.x,b.y,R+bz(b)],f=[cam[0]-c[0],cam[1]-c[1],cam[2]-c[2]],l=Math.hypot(...f)||1;for(let i=0;i<3;i++){f[i]/=l;c[i]+=f[i]*fw}
  const n=Math.hypot(f[2],f[0])||1,r=[f[2]/n,0,-f[0]/n],u=[f[1]*r[2]-f[2]*r[1],f[2]*r[0]-f[0]*r[2],f[0]*r[1]-f[1]*r[0]],s=R*k;return [r[0]*s,r[1]*s,r[2]*s,0,u[0]*s,u[1]*s,u[2]*s,0,f[0],f[1],f[2],0,c[0],c[1],c[2],1]}
const OPT=(()=>{let o={};try{o=JSON.parse(localStorage.getItem('vpjs-opt')||'{}')}catch(_){}o=Object.assign({clear:'auto',xray:'auto',dmd:'left',tilt:'slight'},o);if(o.clear===true)o.clear='clear';if(o.clear===false)o.clear='solid';if(o.xray===true)o.xray='auto';if(o.xray===false)o.xray='off';if(!o.core2){o.core2=1;if(o.core==='shared')delete o.core}/* 'shared' was chosen for a comparison with 0.9.300; auto is right since 0.9.301 */return o})();
function optSave(){if(LOOKP)return;try{localStorage.setItem('vpjs-opt',JSON.stringify(OPT))}catch(_){}}
function drawDmd(m,M){const me=m||MESH.dmd,mo=m?M:TLi;if(TABLE.gen&&SCR.on){gl.uniform3f(U.uDG,128,32,1);draw(me,5,mo,{tex:TX.dmd,tint:[1,1,1]});return}const F=SCR.FLX&&SCR.FLX.on&&SCR.on?SCR.FLX:null,gray=F&&!F.rgb&&(F.vpm||!(Number(SCR.flex.rendermode)>=2)),c=F?(F.vpm?0x2058ff:Number(SCR.flex.color)|0):0;gl.uniform3f(U.uDG,F?F.cv.width:128,F?F.cv.height:32,F?(gray?2:1):0);draw(me,5,mo,{tex:F?F.tex:TX.dmd,tint:gray?[(c&255)/255,((c>>8)&255)/255,((c>>16)&255)/255]:[1,1,1]})}
// the baked lamp glows that shine now (Twilight Zone has 1237, a few hundred of them lit): found once a picture, for both eyes, and kept by texture. The way they are blended gives the same picture in any order
function glowJoin(A){A=A.filter(d=>d.mesh.c);if(!A.length)return;let nv=0,ni=0;for(const d of A){nv+=d.mesh.c.length/5;ni+=d.mesh.ix.length}
  const vao=gl.createVertexArray(),vb=gl.createBuffer(),ib=gl.createBuffer(),ix=new Uint32Array(ni);let v=0,i=0;
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,nv*20,gl.STATIC_DRAW);
  for(const d of A){const c=d.mesh.c,q=d.mesh.ix,n=q.length;gl.bufferSubData(gl.ARRAY_BUFFER,v*20,c);for(let j=0;j<n;j++)ix[i+j]=q[j]+v;d.mesh={vao,vb,ib,count:n,off:i*4};v+=c.length/5;i+=n}
  for(const [l,n,o] of [[0,3,0],[3,2,12]]){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,20,o)}
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ix,gl.STATIC_DRAW);gl.bindVertexArray(null)}
const GLOWS={rf:-1,t:null,all:null,on:[]};
// how bright a glow is now: its tint, or null when it is off
function glowTint(d,min){const q=d.glow;
  if(d.$la!==SCR.lights){d.$la=SCR.lights;d.$lt=q.lmap?(SCR.lights||[]).find(l=>String(l.name).toLowerCase()===q.lmap)||null:null;d.$k=(d.obj||q.name||'').toLowerCase()}
  const lk=q.lmap&&q.lmap!=='<none>'?(d.$lt?clamp(d.$lt.cur,0,1):0):1;if(!(lk>0.004))return null;  /* its lamp is off: most of them */
  const o=SCR.on&&SCR.objs?SCR.objs.get(d.$k):null;if(d.obj&&(o?(o.visible===false||o.visible===0):d.hidden))return null;
  let k=(o&&o.opacity!==undefined?Number(o.opacity)||0:q.op)/100*lk;if(!(k>min))return null;k=Math.min(1,k);
  let c=q.col;if(o&&o.color!==undefined){const v=Number(o.color)|0;c=[(v&255)/255,((v>>8)&255)/255,((v>>16)&255)/255]}
  if(q.hdr)d.tex.$gm=3.2;const b=k*(q.hdr||1);return c.map(v=>v*b)}  /* in units of light, as Visual Pinball counts: a lamp at a tenth of its color still looks fairly bright */
// the glows that aren't on a light sheet (lightBuild), drawn over the parts themselves
// parts that hang on the same lamp, together: a lamp that is off is passed over with all its parts
function lampSets(list,mix){const o=[],M=new Map();let g=null;for(const d of list){glowTint(d,0);const l=d.$lt||null;if(mix&&l){g=M.get(l);if(!g){M.set(l,g={l,d:[],was:true});o.push(g)}}else if(!g||g.l!==l||mix)o.push(g={l,d:[],was:true});g.d.push(d)}return o}
const lampOff=g=>g.l&&!(clamp(g.l.cur,0,1)>0.004);
const NOGLOW=[];
function glowList(min){/* a headset goes on drawing while the next table loads: its glows were joined for drawing one by one before the light sheets could take them, so hundreds of layers were laid over each other for as long as the table was open (Dark Chaos after another table: 72 -> 20 pictures a second) */if(TABLE.pack&&!TABLE.litV)return NOGLOW;if(GLOWS.t!==TABLE.draws||GLOWS.n!==TABLE.draws.length){GLOWS.t=TABLE.draws;GLOWS.n=TABLE.draws.length;GLOWS.rf=-1;GLOWS.la=null;const ids=new Map();GLOWS.all=TABLE.draws.filter(d=>d.glow&&d.tex&&d.mesh.count);for(const d of GLOWS.all)if(!ids.has(d.tex))ids.set(d.tex,ids.size);const key=d=>String(ids.get(d.tex)).padStart(4,'0')+(d.glow.lmap||'')+(d.move?'~':'');for(const d of GLOWS.all)d.$sk=key(d);GLOWS.all.sort((a,b)=>a.$sk<b.$sk?-1:a.$sk>b.$sk?1:0);glowJoin(GLOWS.all)}
  if(GLOWS.rf===RF)return GLOWS.on;GLOWS.rf=RF;const on=GLOWS.on=[];if(GLOWS.la!==SCR.lights){GLOWS.la=SCR.lights;GLOWS.sets=lampSets(GLOWS.all,false)}
  for(const g of GLOWS.sets){if(lampOff(g))continue;for(const d of g.d){const tint=glowTint(d,min);if(!tint)continue;
    let mm=d.move?moveMatrix(d):null;if(mm){if(d.$mm!==mm){d.$mm=mm;d.$still=mm.every((v,i)=>Math.abs(v-IDM[i])<2e-5)}if(d.$still)mm=null}  /* a part that can move but stands where it always stood */
    const p=on[on.length-1];
    if(p&&!mm&&!p.mm&&p.o.tex===d.tex&&p.d.mesh.vao===d.mesh.vao&&p.end===d.mesh.off&&p.o.tint.every((v,i)=>v===tint[i])){p.n+=d.mesh.count;p.end+=d.mesh.count*4;continue}  /* the same lamp on the next part: drawn in one go */
    on.push({d,mm,o:{tex:d.tex,tint},n:d.mesh.count,end:(d.mesh.off||0)+d.mesh.count*4})}}
  return on}
// Light sheets. A baked table has a copy of its parts for every lamp, showing only that lamp's light: laid over each other, hundreds of layers for each eye. Each triangle of a glow is also a triangle of the part it shines on,
// so all glows of the parts that share a picture can be drawn, once, onto one sheet laid out like that picture, and the parts then take their light from it. The blending is the same, so is the look.
// Two sheets each: one for lamps that haven't changed for a while, drawn seldom, and one for those that have
function lightBuild(D){const B=D.filter(d=>d.unlit&&d.$b&&d.tex.$w*d.tex.$h>2e5),G=D.filter(d=>d.glow&&d.tex&&d.mesh.c);if(!B.length||!G.length)return 'none';
  let nv=0,nt=0;for(const d of B){nv+=d.$b.v.length/14;nt+=d.$b.ix.length/3}
  semiSplit(B);
  const pow=n=>{let k=1024;while(k<n*2)k*=2;return k},VS=pow(nv),VM=VS-1,vh=new Int32Array(VS).fill(-1),vp=new Int32Array(nv*3),Q=1e5;let vn=0;
  const find=(v,o,add)=>{const x=Math.round(v[o]*Q),y=Math.round(v[o+1]*Q),z=Math.round(v[o+2]*Q);let h=(Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(z,83492791));h=(h^h>>>15)&VM;for(;;h=(h+1)&VM){const k=vh[h];if(k<0){if(!add)return -1;vh[h]=vn;vp[vn*3]=x;vp[vn*3+1]=y;vp[vn*3+2]=z;return vn++}if(vp[k*3]===x&&vp[k*3+1]===y&&vp[k*3+2]===z)return k}};
  const TS=pow(nt),TM=TS-1,th=new Int32Array(TS).fill(-1),tv=new Int32Array(nt*3),to=new Int32Array(nt*2);let tn=0;
  const hash=(a,b,c)=>{const h=Math.imul(a,73856093)^Math.imul(b,19349663)^Math.imul(c,83492791);return (h^h>>>15)&TM};
  B.forEach((d,bi)=>{const {v,ix}=d.$b,id=new Int32Array(v.length/14);for(let i=0;i<id.length;i++)id[i]=find(v,i*14,true);
    for(let i=0;i<ix.length;i+=3){let a=id[ix[i]],b=id[ix[i+1]],c=id[ix[i+2]],r=0;if(b<a&&b<=c){[a,b,c]=[b,c,a];r=1}else if(c<a&&c<b){[a,b,c]=[c,a,b];r=2}  /* the smallest corner first, the turning kept: a plate's two sides are different triangles */
      let h=hash(a,b,c);while(th[h]>=0)h=(h+1)&TM;th[h]=tn;tv[tn*3]=a;tv[tn*3+1]=b;tv[tn*3+2]=c;to[tn*2]=bi;to[tn*2+1]=i*4+r;tn++}});
  const own=B.map(d=>(d.obj||'').replace(/^bm_?/,'')),sheets=[],byTex=new Map();for(const d of B)if(!byTex.has(d.tex)){const s={tex:d.tex,i:sheets.length,parts:[],on:0};byTex.set(d.tex,s);sheets.push(s)}
  const F=[];let kept=0,all=0;  /* F: for every glow and sheet its corners (place on the sheet, place on the glow's picture) */
  for(const d of G){const {c,ix}=d.mesh,n=c.length/5,id=new Int32Array(n);for(let i=0;i<n;i++)id[i]=find(c,i*5,false);const nm=d.obj||'',likes=own.map(o=>!!o&&nm.endsWith('_'+o)),out=new Map(),rest=[];all+=ix.length/3;
    const look=(a,b,c0)=>{let r=0;if(b<a&&b<=c0){[a,b,c0]=[b,c0,a];r=1}else if(c0<a&&c0<b){[a,b,c0]=[c0,a,b];r=2}let best=-1;for(let h=hash(a,b,c0);th[h]>=0;h=(h+1)&TM){const t=th[h];if(tv[t*3]===a&&tv[t*3+1]===b&&tv[t*3+2]===c0){if(best<0)best=t;if(likes[to[t*2]]){best=t;break}}}return best<0?null:[best,r]};
    for(let i=0;i<ix.length;i+=3){const g=[ix[i],ix[i+1],ix[i+2]],a=id[g[0]],b=id[g[1]],e=id[g[2]];let q=null,rev=false;if(a>=0&&b>=0&&e>=0){q=look(a,b,e);if(!q){q=look(a,e,b);rev=true}}
      if(!q){rest.push(...g);continue}
      const bd=B[to[q[0]*2]],bo=to[q[0]*2+1],bi=bo>>2,br=bo&3,bx=bd.$b.ix,bv=bd.$b.v,s=byTex.get(bd.tex);let w=out.get(s);if(!w)out.set(s,w={s,v:[],ix:[],lb:new Int32Array(n).fill(-1),li:new Int32Array(n)});
      const gg=rev?[g[0],g[2],g[1]]:g;let ok=true;const tri=[];for(let k=0;k<3;k++){const gi=gg[(k+q[1])%3],vb=bx[bi+(k+br)%3],u=bv[vb*14+9],v=bv[vb*14+10];if(u<-0.001||u>1.001||v<-0.001||v>1.001){ok=false;break}tri.push(gi,vb,u,v)}
      if(!ok){rest.push(...g);continue}
      for(let k=0;k<12;k+=4){const gi=tri[k],vb=tri[k+1];if(w.lb[gi]!==vb){w.lb[gi]=vb;w.li[gi]=w.v.length/4;w.v.push(clamp(tri[k+2],0,1)*65535,clamp(tri[k+3],0,1)*65535,clamp(c[gi*5+3],0,1)*65535,clamp(c[gi*5+4],0,1)*65535)}w.ix.push(w.li[gi])}kept++}
    for(const w of out.values())F.push({d,s:w.s,v:Uint16Array.from(w.v),ix:w.ix});
    if(rest.length)d.mesh={vao:null,vb:null,ib:null,count:rest.length,c,ix:Uint32Array.from(rest)};else d.mesh={vao:null,vb:null,ib:null,count:0}}
  if(!F.length)return 'none';
  const tid=new Map();for(const f of F){if(!tid.has(f.d.tex))tid.set(f.d.tex,tid.size);f.k=String(f.s.i).padStart(3,'0')+String(tid.get(f.d.tex)).padStart(3,'0')+(f.d.glow.lmap||'')}F.sort((a,b)=>a.k<b.k?-1:a.k>b.k?1:0);
  // the parts themselves, for the alpha of their sheet: where it is 1 there is a part, lit or not
  const own1=[];for(const d of B){const s=byTex.get(d.tex);if(!F.some(f=>f.s===s))continue;const {v,ix}=d.$b,n=v.length/14,q=new Uint16Array(n*4);for(let k=0;k<n;k++){q[k*4]=clamp(v[k*14+9],0,1)*65535;q[k*4+1]=clamp(v[k*14+10],0,1)*65535}own1.push({s,v:q,ix,own:true,d})}
  own1.sort((a,b)=>a.s.i-b.s.i);F.push(...own1);
  let fv=0,fi=0;for(const f of F){fv+=f.v.length/4;fi+=f.ix.length;if(!f.own){const r=[1,1,0,0],v=f.v;for(let k=0;k<v.length;k+=4){const x=v[k]/65535,y=v[k+1]/65535;if(x<r[0])r[0]=x;if(y<r[1])r[1]=y;if(x>r[2])r[2]=x;if(y>r[3])r[3]=y}f.r=r;(f.d.$sh||(f.d.$sh=new Set())).add(f.s)}}  /* r: the area of the sheet this glow reaches */const VA=new Uint16Array(fv*4),IA=new Uint32Array(fi);let v=0,i=0;for(const f of F){VA.set(f.v,v*4);for(let k=0;k<f.ix.length;k++)IA[i+k]=f.ix[k]+v;f.off=i*4;f.n=f.ix.length;i+=f.n;v+=f.v.length/4;f.v=f.ix=null;if(f.own){if(!f.s.own)f.s.own=[f.off,0];f.s.own[1]+=f.n}else f.s.parts.push(f)}
  const vao=gl.createVertexArray(),vb=gl.createBuffer(),ib=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,VA,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.UNSIGNED_SHORT,true,8,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,IA,gl.STATIC_DRAW);gl.bindVertexArray(null);
  const S=sheets.filter(s=>s.parts.length);TABLE.lit={sheets:S,by:byTex,parts:[...new Set(F.filter(f=>!f.own).map(f=>f.d))],mesh:{vao,vb,ib,count:fi},cap:0,settle:0,last:0};TABLE.gpu.push(TABLE.lit.mesh);
  return S.length+' sheets, '+kept+' of '+all+' glow triangles'}
// the triangles whose picture is partly see-through go last in their part's list, so they can be drawn on their own: solid pixels with the rest, the others blended over what is behind them, as Visual Pinball does
function semiSplit(B){let n=0;for(const d of B){const A=d.tex.$am;if(!A)continue;const {v,ix}=d.$b,S=[],T=[];
    for(let i=0;i<ix.length;i+=3){let u0=9,u1=-9,v0=9,v1=-9;for(let k=0;k<3;k++){const o=ix[i+k]*14,u=v[o+9],w=1-v[o+10];if(u<u0)u0=u;if(u>u1)u1=u;if(w<v0)v0=w;if(w>v1)v1=w}
      const x0=clamp(Math.floor(u0*A.w),0,A.w-1),x1=clamp(Math.floor(u1*A.w),0,A.w-1),y0=clamp(Math.floor(v0*A.h),0,A.h-1),y1=clamp(Math.floor(v1*A.h),0,A.h-1);let hit=false;for(let y=y0;y<=y1&&!hit;y++)for(let x=x0;x<=x1;x++)if(A.M[y*A.w+x]===1){hit=true;break}
      /* glass so clear that its picture is empty there (Dark Chaos' domes): it still shows the glow of its lamp */if(!hit){const o=[0,1,2].map(k=>ix[i+k]*14),u=(v[o[0]+9]+v[o[1]+9]+v[o[2]+9])/3,w=1-(v[o[0]+10]+v[o[1]+10]+v[o[2]+10])/3;hit=A.M[clamp(Math.floor(w*A.h),0,A.h-1)*A.w+clamp(Math.floor(u*A.w),0,A.w-1)]===2}(hit?T:S).push(ix[i],ix[i+1],ix[i+2])}
    if(!T.length)continue;d.mesh.semi=[S.length*4,T.length];n+=T.length/3;const q=new Uint32Array(ix.length);q.set(S);q.set(T,S.length);d.$b.ix=q;gl.bindVertexArray(null);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,d.mesh.ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,q,gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,null)}
  if(n)console.log(n+' triangles partly see-through')}
function lightTex(s,cap){const w0=s.tex.$w||2048,h0=s.tex.$h||2048,k=Math.min(1,cap/Math.max(w0,h0));s.w=Math.max(1,Math.round(w0*k));s.h=Math.max(1,Math.round(h0*k));s.L=[0,1].map(i=>{const old=s.L&&s.L[i];if(old){gl.deleteTexture(old.t);gl.deleteFramebuffer(old.f);const n=TABLE.gpu.indexOf(old.t);if(n>=0)TABLE.gpu.splice(n,1)}
  const t=gl.createTexture(),f=gl.createFramebuffer(),mip=Math.max(s.w,s.h)>2048;gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,mip?Math.floor(Math.log2(Math.max(s.w,s.h)))+1:1,gl.RGBA8,s.w,s.h);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);TABLE.gpu.push(t);
  gl.viewport(0,0,s.w,s.h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(SHP.p);gl.uniform1i(SHP.u.uTex,0);gl.uniform3f(SHP.u.uTint,0,0,0);gl.uniform1f(SHP.u.uGm,2.2);gl.uniform1f(SHP.u.uZ,0);gl.bindTexture(gl.TEXTURE_2D,s.tex);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.bindVertexArray(TABLE.lit.mesh.vao);gl.drawElements(gl.TRIANGLES,s.own[1],gl.UNSIGNED_INT,s.own[0]);  /* written once; the lamps are drawn without touching the alpha */
  return {t,f,mip}})}
const HEADSET=/Quest|OculusBrowser/i.test(navigator.userAgent),POCKET=HEADSET||/Mobile|Android/i.test(navigator.userAgent);
// Drawing the sheets costs a headset as much as the picture for both eyes, so only a sheet with a lamp that changed is drawn, and only the area its lamps reach
function lightSheets(){const X=TABLE.lit,now=performance.now(),q=QUAL[PREF.quality],cap=POCKET?2048:4096;
  if(X.cap!==cap){gl.activeTexture(gl.TEXTURE0);for(const s of X.sheets)lightTex(s,cap);X.cap=cap;for(const s of X.sheets){if(s.db)gl.deleteRenderbuffer(s.db);s.db=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,s.db);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,s.w,s.h);for(const l of s.L){gl.bindFramebuffer(gl.FRAMEBUFFER,l.f);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,s.db)}s.sD=true}}
  const mark=(d,k)=>{for(const s of d.$sh)s[k]=true};
  if(X.la!==SCR.lights){X.la=SCR.lights;X.sets=lampSets(X.parts,true)}
  for(const g of X.sets){const off=lampOff(g);if(off&&!g.was)continue;g.was=!off;for(const d of g.d){const t=off?null:glowTint(d,q.gmin),o=d.$t;if(t?!o||Math.abs(t[0]-o[0])+Math.abs(t[1]-o[1])+Math.abs(t[2]-o[2])>0.012:o){d.$t=t;d.$c=now;if(d.$s){d.$s=false;mark(d,'sD')}else mark(d,'dD')}}}
  if(now-X.settle>1500){X.settle=now;for(const d of X.parts)if(d.$t&&!d.$s&&now-d.$c>2000){d.$s=true;mark(d,'sD')}}
  /* a headset: blinking lamps about 25 times a second, 15 when the table can't keep up */
  const go=X.sheets.filter(s=>s.sD||s.dD&&!(POCKET&&now-(s.last||0)<(XR.session&&XA.behind?64:38)));if(!go.length)return;
  X.n=(X.n||0)+1;
  gl.useProgram(SHP.p);gl.uniform1i(SHP.u.uTex,0);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LESS);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE_MINUS_DST_COLOR,gl.ONE);gl.colorMask(true,true,true,false);gl.activeTexture(gl.TEXTURE0);gl.bindVertexArray(X.mesh.vao);gl.clearColor(0,0,0,0);gl.enable(gl.SCISSOR_TEST);
  for(const s of go){const all=s.sD;s.sD=s.dD=false;s.last=now;for(let i=all?0:1;i<2;i++){const R=[];let r0=null;for(const f of s.parts){const d=f.d;if(!d.$t||!!d.$s!==(i===0))continue;r0=r0?[Math.min(r0[0],f.r[0]),Math.min(r0[1],f.r[1]),Math.max(r0[2],f.r[2]),Math.max(r0[3],f.r[3])]:f.r;const p=R[R.length-1];if(p&&p.tex===d.tex&&p.end===f.off&&p.l===d.glow.lmap&&p.t[0]===d.$t[0]&&p.t[1]===d.$t[1]&&p.t[2]===d.$t[2]){p.n+=f.n;p.end+=f.n*4}else R.push({tex:d.tex,l:d.glow.lmap,t:d.$t,off:f.off,n:f.n,end:f.off+f.n*4})}
    const bit=1<<i,l=s.L[i],o=l.r;if(!R.length){s.on&=~bit;continue}s.on|=bit;gl.bindFramebuffer(gl.FRAMEBUFFER,l.f);gl.viewport(0,0,s.w,s.h);
    // the area to clear: where the lamps of this time and of the time before reach
    const c=o?[Math.min(o[0],r0[0]),Math.min(o[1],r0[1]),Math.max(o[2],r0[2]),Math.max(o[3],r0[3])]:r0,x=Math.max(0,Math.floor(c[0]*s.w)-1),y=Math.max(0,Math.floor(c[1]*s.h)-1);l.r=r0;gl.scissor(x,y,Math.min(s.w,Math.ceil(c[2]*s.w)+1)-x,Math.min(s.h,Math.ceil(c[3]*s.h)+1)-y);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);let tx=null,zi=0;
    // the two sides of a thin plate share a place on the sheet: a lamp may light it only once, so each lamp is drawn a step nearer than the one before and not twice at its own depth
    for(const r of R){gl.uniform1f(SHP.u.uZ,0.999-1.998*(++zi)/(R.length+1));if(tx!==r.tex){tx=r.tex;gl.bindTexture(gl.TEXTURE_2D,tx);gl.uniform1f(SHP.u.uGm,tx.$gm||2.2)}gl.uniform3fv(SHP.u.uTint,r.t);gl.drawElements(gl.TRIANGLES,r.n,gl.UNSIGNED_INT,r.off)}
    gl.invalidateFramebuffer(gl.FRAMEBUFFER,[gl.DEPTH_ATTACHMENT]);if(l.mip){gl.bindTexture(gl.TEXTURE_2D,l.t);gl.generateMipmap(gl.TEXTURE_2D)}}}
  gl.disable(gl.SCISSOR_TEST);gl.colorMask(true,true,true,true);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(null);gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
// parts whose picture has its light painted in: UL holds part, picture, place. soft: only their partly see-through pixels, blended
function drawBaked(UL,VP,soft){const u=UP.u,X=XR.placing?null:TABLE.lit;let layN=0,still=true,lt=null,cut=-9;const setCut=c=>{if(cut!==c){cut=c;gl.uniform1f(u.uCut,c)}};
  gl.useProgram(UP.p);gl.uniformMatrix4fv(u.uVP,false,VP);gl.uniform1i(u.uTex,0);gl.uniform1i(u.uLampTex,1);gl.uniform2f(u.uPF,W,L);gl.uniform1f(u.uLS,BAKED.on&&!BAKED.own&&BAKED.t===TABLE.J?0:(2.1-giScale()*1.1)*0.32);gl.uniformMatrix4fv(u.uModel,false,IDM);gl.uniform1i(u.uTexOn,1);gl.uniform1i(u.uL1,2);gl.uniform1i(u.uL2,3);gl.uniform1i(u.uLOn,0);
  for(let i=0;i<UL.length;i+=3){const d=UL[i],tx=UL[i+1],mm=UL[i+2],m=d.mesh,sm=m.semi;if(soft&&(!sm||!tx))continue;if((d.lay||0)!==layN){layN=d.lay||0;if(layN){gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(-0.25*layN,-6*layN)}else gl.disable(gl.POLYGON_OFFSET_FILL)}
    if(mm){still=false;gl.uniformMatrix4fv(u.uModel,false,mm)}else if(!still){still=true;gl.uniformMatrix4fv(u.uModel,false,IDM)}
    if(tx){if(ST.tex!==tx){ST.tex=tx;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tx)}}else gl.uniform1i(u.uTexOn,0);
    {const s=X&&X.by.get(d.tex)||null;if(s!==lt){lt=s;const on=s&&s.L?s.on:0;gl.uniform1i(u.uLOn,on);if(on){for(const k of [0,1])if(on&(1<<k)){gl.activeTexture(gl.TEXTURE2+k);gl.bindTexture(gl.TEXTURE_2D,s.L[k].t)}gl.activeTexture(gl.TEXTURE0)}}}
    gl.bindVertexArray(m.vao);const n=sm?sm[0]/4:m.count;if(!soft&&n){setCut(0.4);gl.drawElements(gl.TRIANGLES,n,gl.UNSIGNED_INT,0)}if(sm){setCut(soft?-1:0.9);gl.drawElements(gl.TRIANGLES,sm[1],gl.UNSIGNED_INT,sm[0])}if(!tx)gl.uniform1i(u.uTexOn,1)}
  if(layN)gl.disable(gl.POLYGON_OFFSET_FILL);gl.useProgram(P.p)}
// the dark room is drawn on the screen, in VR, and in AR when the player wants it instead of his own room
const roomOn=()=>!XR.ar||!!PREF.arRoom&&!XR.placing;
function renderView(proj,view,ctrls,joints){
  // view: world -> eye. Everything is drawn in the table frame.
  const sh=shake[2]>0?M4.tr(shake[0]*Math.sin(G.t*80),shake[1]*Math.sin(G.t*90),0):IDM;
  const VT=M4.mul(view,M4.mul(TW,sh)),VP=M4.mul(proj,VT),iv=M4.inv(VT);
  const q=QUAL[PREF.quality];
  gl.useProgram(P.p);ST.mode=ST.on=-1;ST.tex=ST.uv=null;ST.id=false;
  gl.uniformMatrix4fv(U.uVP,false,VP);gl.uniform3f(U.uEye,iv[12],iv[13],iv[14]);
  gl.uniform3f(U.uCamR,VT[0],VT[4],VT[8]);gl.uniform3f(U.uCamU,VT[1],VT[5],VT[9]);
  gl.uniform1fv(U.uLamp,lamp);gl.uniform3fv(U.uLP,lightP);gl.uniform3fv(U.uLC,lightC);gl.uniform2f(U.uPF,W,L);
  gl.uniform1f(U.uAR,roomOn()?0:1);gl.uniform1f(U.uGI,giScale());{const t=TABLE.vpx&&TABLE.J&&TABLE.J.light;gl.uniform1f(U.uEA,t&&t.room?Math.min(0.2,0.3*t.day*(t.env||1)):0)}/* no lamps over the table, only the light of the room around it (Indiana Jones) */if(!TABLE.vpx)OWN.n=0;gl.uniform1i(U.uOwN,OWN.n);if(OWN.n){gl.uniform4fv(U.uOw,OWN.p);gl.uniform3fv(U.uOwC,OWN.c)}gl.uniform1f(U.uLO,TABLE.vpx?2.5:0);gl.uniform1f(U.uLS,TABLE.vpx?(2.1-giScale()*1.1)*0.32:1);  // lamps stand out more on a darker table
  gl.uniform1i(U.uQ,q.shadows);gl.uniform3f(U.uTint,1,1,1);
  const live=balls.filter(b=>b.live&&!b.hid).sort((a,b)=>(a.cap||a.aux?1:0)-(b.cap||b.aux?1:0)),bArr=new Float32Array(12),bz=b=>b.z+(b.ramp||b.cap?0:Math.max(b.fall>0?b.fall:0,b.air>0?b.air:0,b.lvl?b.lvl:0));  /* on an upper playfield, or still falling from one, the ball is drawn up there */live.slice(0,3).forEach((b,i)=>bArr.set([b.x,b.y,R+bz(b),R],i*4));  /* every ball is drawn (Ghostbusters keeps four captive ones); the first three, loose balls first, cast shadows */
  gl.uniform4fv(U.uBalls,bArr);gl.uniform1i(U.uNB,Math.min(3,live.length));gl.uniform1i(U.uBallOn,live.length?1:0);
  gl.uniform1i(U.uTex,0);gl.uniform1i(U.uLampTex,1);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,TX.lamp);
  gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);
  const W2T=M4.mul(TLi,M4.inv(ANCHOR)) /* world->table */,C2T=TLi;
  // a loaded table's parts go first and the playfield, cabinet and room after them, so what is hidden isn't worked out (where two are in the same place, the same one shows as before)
  if(!TABLE.vpx){if(roomOn()){holGlow(1);draw(MESH.floor,0,C2T,{tex:holFloor(),uvs:CARP});holGlow(0);if(HOL.mode!=='new year')draw(MESH.room,0,C2T)}
    draw(MESH.cabw,0,C2T);draw(MESH.cab,0);draw(MESH.side,0,null,{tex:TX.side});draw(MESH.pf,1,null,{tex:TX.pf})}
  const DOME=new Map(),DOMEP=new Map(),DPURE=new Set();if(TABLE.vpx&&SCR.lights)for(const Lt of SCR.lights){if(Lt.$cap===undefined)Lt.$cap=capPrim(Lt);if(Lt.dome&&(Lt.cur||0)>0.02){const c=Lt.color,m=Math.max(...c),pure=Lt.$cap&&m>0.2&&c.filter(v=>v<m*0.3).length===2;  /* a bulb in one pure color (Indiana Jones: red) colors the cap, whatever else shines there; else a bulb under a white cap looks white through it */
    if(pure){DPURE.add(Lt.dome);DOME.set(Lt.dome,c.map(v=>(v/m*0.9+0.03)*Lt.cur))}else if(!DPURE.has(Lt.dome))DOME.set(Lt.dome,c.map(v=>(Lt.$cap?0.65+v*0.35:v)*Lt.cur*(Lt.$cap?1.1:1.6)));if(Lt.$cap)DOMEP.set(Lt.dome,DPURE.has(Lt.dome)?[Lt.x,Lt.y,0,0.12]:[Lt.x,Lt.y,0,0.032])}}  /* a bumper cap glows from the bulb under its centre */
  gl.uniform1f(U.uPA,1);if(TABLE.vpx&&OPT.clear==='auto')seeUpdate([iv[12],iv[13],iv[14]],bz);const UL=[];if(TABLE.vpx){let layN=0;for(const d of TABLE.draws){const g=d.grp;if(g){if(g.all[0]===d)g.on=!(g.see&&OPT.clear==='clear')&&g.all.every(x=>!x.hidden&&!(g.see&&OPT.clear==='auto'&&x.seeK>0.02));if(g.on&&g.all[0]!==d)continue}if(d.alpha||d.trans||d.glow||d.ins>0||(d.see&&(OPT.clear==='clear'||(OPT.clear==='auto'&&d.seeK>0.02))))continue;let tx=d.tex;gl.uniform3fv(U.uEm,d.obj&&DOME.get(d.obj)||[0,0,0]);if(U.uEmP)gl.uniform4fv(U.uEmP,d.obj&&DOMEP.get(d.obj)||[0,0,0,0]);
    let sink=0;
    if(d.obj){const o=SCR.on&&SCR.objs?SCR.objs.get(d.obj):null;if(o){if(o.visible===false||o.visible===0)continue;
        // a drop target slides down into the playfield and back up when it is reset (about 1/8 s), instead of vanishing
        const now=performance.now(),dt=Math.min(0.1,(now-(o._dlt||now))/1000);o._dlt=now;const want=o.isdropped===true?1:0;
        if(o._dd===undefined)o._dd=want;else if(o._dd!==want)o._dd=want>o._dd?Math.min(1,o._dd+dt*8):Math.max(0,o._dd-dt*8);
        if(o._dd>=1)continue;sink=o._dd;
        const im=String(o.image||'').toLowerCase();if(im&&TABLE.swapTex&&im in TABLE.swapTex){tx=TABLE.swapTex[im]||tx;if(d.rep&&tx&&!tx.$rep)texRep(tx)}}else if(d.hidden)continue}
    if(d.obj&&!tx&&SCR.on&&SCR.objs){const o=SCR.objs.get(d.obj),g=o?Number(o.blenddisablelighting)||0:0;if(g>=2&&U.uEmP){const q=Math.min(4,g*0.7);gl.uniform3f(U.uEm,q,q,q);gl.uniform4f(U.uEmP,0,0,-9,1e4)}}  /* a part without a picture that the script makes shine by itself (Dark Chaos' line in the slot beside the plunger) */
    const mm=d.move?moveMatrix(d):d.ins&&TABLE.insUp?M4.tr(0,0,TABLE.insUp):null;if(d.unlit){UL.push(d,tx,sink?(mm?M4.mul(M4.tr(0,0,-sink*0.04),mm):M4.tr(0,0,-sink*0.04)):mm);continue}
    if((d.lay||0)!==layN){layN=d.lay||0;if(layN){gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(-0.25*layN,-6*layN)}else gl.disable(gl.POLYGON_OFFSET_FILL)}  /* on top of another part's surface in the same place */
    const dl=tx?partDL(d):0;if(dl)gl.uniform1f(U.uDL,dl);draw(g&&g.on?g.mesh:d.mesh,0,sink?(mm?M4.mul(M4.tr(0,0,-sink*0.04),mm):M4.tr(0,0,-sink*0.04)):mm,tx?{tex:tx}:null);if(dl)gl.uniform1f(U.uDL,0)}
    if(UL.length){drawBaked(UL,VP,false);layN=0}
    if(layN)gl.disable(gl.POLYGON_OFFSET_FILL);gl.uniform3f(U.uEm,0,0,0);if(U.uEmP)gl.uniform4f(U.uEmP,0,0,0,0);
    gl.depthFunc(gl.LEQUAL);if(!TABLE.lit||TABLE.J.playfield){if(TABLE.win)gl.uniform1f(U.uPA,-1);draw(MESH.pf,1,null,{tex:TX.pf});if(TABLE.win)gl.uniform1f(U.uPA,1)}insDraw();/* a baked table brings its own playfield, with what lies under its lights */if(MESH.skinA&&MESH.skinA.length){const k=[0.55,0.55,0.55];for(const q of MESH.skinA)draw(q.m,3,null,{tex:q.t,tint:k});for(const q of MESH.skinB)draw(q.m,3,C2T,{tex:q.t,tint:k})}else draw(MESH.side,3,null,{tex:TABLE.sideTex||TX.side,tint:[0.45,0.45,0.45]});gl.uniform3f(U.uTint,1,1,1);/* the art in its own colors, a little dimmed: the room's light hardly reaches the cabinet's sides */draw(MESH.cab,0);draw(MESH.cabw,0,C2T);
    if(roomOn()){if(HOL.mode!=='new year')draw(MESH.room,0,C2T);holGlow(1);draw(MESH.floor,0,C2T,{tex:holFloor(),uvs:CARP});holGlow(0)}gl.depthFunc(gl.LESS)}
  holSolid(C2T);
  gl.uniform3f(U.uEm,0,0,0);if(U.uEmP)gl.uniform4f(U.uEmP,0,0,0,0);
  if(!TABLE.vpx){draw(MESH.table,0);draw(MESH.ramp,0);draw(MESH.apron,0,null,{tex:TX.apron})}
  for(const f of flips){if(SCR.on&&SCR.objs&&f.name){const o=SCR.objs.get(f.name.toLowerCase());if(o&&(o.visible===false||o.visible===0))continue}  /* hidden by the script (Super Mario's flippers of its two bonus levels) */draw(f.mesh||MESH.flip,0,M4.mul(M4.tr(f.px,f.py,f.z||0),M4.rz(f.a)),f.tex?{tex:f.tex}:undefined);}
  const LTOP=TABLE.oldIns&&SCR.lights.some(l=>l.im)?new Map():null;if(LTOP)for(const l of SCR.lights)if(l.im){const q=LTOP.get(l.key);if(!q||(l.chg||0)>=(q.chg||0))LTOP.set(l.key,l)}
  /* big panels with their own pictures that lie in the same plane (The Beatles' black light and its colored overlay) flickered in stripes: a lit one lies over an unlit one, and of two alike the one switched last */
  const BIGL=LTOP&&TABLE.oldIns?SCR.lights.filter((l,i)=>l.big&&l.im&&l.tx&&TABLE.oldIns[i]&&LTOP.get(l.key)===l):[];const lit1=l=>(l.cur||0)>0.4?1:0;if(BIGL.length>1){BIGL.sort((a,b)=>lit1(a)-lit1(b)||(a.chg||0)-(b.chg||0));gl.enable(gl.POLYGON_OFFSET_FILL)}
  if(TABLE.oldIns)SCR.lights.forEach((Lt,i)=>{const m=TABLE.oldIns[i];if(!m)return;if(BIGL.length>1){const k=BIGL.indexOf(Lt);gl.polygonOffset(0,-12*(k<0?BIGL.length:k))}if(Lt.im&&Lt.tx){if(LTOP.get(Lt.key)!==Lt)return;if(Lt.rim){const q=Lt.bc;draw(Lt.rim,3,null,{tint:[q[0]*q[0]*0.8,q[1]*q[1]*0.8,q[2]*q[2]*0.8]})}const on=(Lt.cur||0)>0.4?1:0,t=Lt.tx[on];if(t){gl.uniform3f(U.uEm,on?0.1:0,on?0.1:0,on?0.1:0);draw(m,0,null,{tex:t});gl.uniform3f(U.uEm,0,0,0);return}if(Lt.big)return}const o=SCR.on&&SCR.objs?SCR.objs.get(Lt.name.toLowerCase()):null;if(o&&(o.visible===false||o.visible===0))return;if(Lt.rim){const q=Lt.bc;draw(Lt.rim,3,null,{tint:[q[0]*q[0]*0.8,q[1]*q[1]*0.8,q[2]*q[2]*0.8]})}const c=Lt.color||[1,1,1],k=(Lt.v9?0.04:0.22)+1.1*Math.min(1,Lt.cur||0);draw(m,3,null,{tint:[c[0]*c[0]*k,c[1]*c[1]*k,c[2]*c[2]*k]})});if(BIGL.length>1){gl.polygonOffset(0,0);gl.disable(gl.POLYGON_OFFSET_FILL)}
  if(TABLE.spinners)for(const sp of TABLE.spinners){const o=SCR.on&&SCR.objs?SCR.objs.get(sp.key):null;if(o?(o.visible===false||o.visible===0):!sp.vis)continue;
    const F=M4.mul(M4.tr(sp.x,sp.y,sp.z+sp.h),M4.rz(-sp.ra));if(sp.sup)draw(sp.sup,0,F);draw(sp.plate,0,M4.mul(F,M4.rx(sp.a)),sp.tex?{tex:sp.tex}:null)}
  if(TABLE.lit){draw(MESH.plunger,0,M4.tr(0,-PL.travel*PL.pull,0),{tint:[0.22,0.22,0.24]});gl.uniform3f(U.uTint,1,1,1)}  /* among parts with their light painted on (a dark room) it must not shine */else draw(MESH.plunger,0,M4.tr(0,-PL.travel*PL.pull,0));
  if(TABLE.comet)BUMPERS.forEach((b,i)=>draw(MESH.bring,0,M4.tr(b.x,b.y,0.022-bumpAnim[i]*0.01)));
  if(TABLE.comet)draw(MESH.gate,0,M4.mul(M4.tr(GATE_A[0],GATE_A[1],0.03),M4.mul(M4.rz(GATE_ANG),M4.rx(gateA))));
  if(TABLE.comet)TARGETS.forEach((t,i)=>draw(MESH.tgt[i],0,M4.tr(-TGN[0]*tgAnim[i]*0.003,-TGN[1]*tgAnim[i]*0.003,0)));
  if(ctrls)for(const c of ctrls)draw(MESH.ctrl,0,M4.mul(W2T,c));
  if(joints)for(const j of joints){const h=XR.hands[j[4]],mesh=XR.move?MESH.jointMove:h&&h.hold?MESH.jointHold:MESH.joint;draw(mesh,0,M4.mul(W2T,M4.mul(M4.tr(j[0],j[1],j[2]),M4.sc(j[3]))))}
  if(XR.ar&&XR.placing&&XR.reticle)draw(MESH.reticle,3,M4.mul(W2T,XR.reticle),{tint:[1,1,1]});
  {const auto=OPT.xray==='auto';  /* before the balls themselves are drawn, so a ball doesn't hide its own middle */
    if(auto){gl.colorMask(false,false,false,false);gl.depthMask(false);  /* auto: is the middle of the ball blocked from view? (a query, read a frame or two later) */
      for(const b of live){if(b.cap||b.aux){b.xHid=0;continue}
        if(b.xq&&gl.getQueryParameter(b.xq,gl.QUERY_RESULT_AVAILABLE)){const vis=gl.getQueryParameter(b.xq,gl.QUERY_RESULT);b.xHid=vis?Math.max(0,(b.xHid||0)-0.25):Math.min(1,(b.xHid||0)+0.25);b.xBusy=false}
        if(!b.xBusy){b.xq=b.xq||gl.createQuery();const z=bz(b);gl.beginQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE,b.xq);draw(MESH.ball,3,M4.mul(M4.tr(b.x,b.y,R+z),M4.sc(R*0.45)));gl.endQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE);b.xBusy=true}}
      gl.colorMask(true,true,true,true);gl.depthMask(true)}
  }
  const hb=HOL.mode==='christmas'?1:HOL.mode==='new year'?2:0;gl.uniform1i(U.uHol,hb);if(hb)gl.uniform1f(U.uHT,(performance.now()/1000)%3600);
  const cam=[iv[12]/iv[15],iv[13]/iv[15],iv[14]/iv[15]];gl.uniform1i(U.uFlat,TABLE.puck?1:0);
  if(TABLE.puck&&TABLE.puck.m){gl.uniform1i(U.uNB,0);/* not in the shadow of the ball it stands for */for(const b of live)if(!b.tiny)draw(TABLE.puck.m,0,M4.mul(M4.tr(b.x,b.y,bz(b)+0.0004),M4.sc(R)));gl.uniform1i(U.uNB,Math.min(3,live.length))}
  else if(TABLE.puck){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.uniform1f(U.uAlpha,1);
    for(const b of live)if(!b.tiny)draw(MESH.puck,8,puckM(b,bz,cam,1.1,0),{tex:TABLE.puck,tint:[1,1,1]});
    gl.disable(gl.BLEND);gl.uniform3f(U.uTint,1,1,1)}
  for(const b of live){if(TABLE.puck&&!b.tiny)continue;const z=bz(b);if(hb)gl.uniformMatrix3fv(U.uBR,true,holRoll(b));gl.uniform4f(U.uBall,b.x,b.y,R+z,R);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,TX.pf);ST.tex=TX.pf;draw(MESH.ball,2,M4.mul(M4.tr(b.x,b.y,(b.tiny?R*b.tiny:R)+z),M4.sc(b.tiny?R*b.tiny:R)))}
  draw(MESH.bg,3,C2T,{tex:pupTex(),tint:[1.25,1.25,1.25]});
  if(!TABLE.board||LOAD.on)drawDmd();fpsSign();if(XR.session)menuDraw(W2T);
  // transparent
  gl.enable(gl.BLEND);gl.depthMask(false);
  if(TABLE.lit&&UL.length){gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthFunc(gl.LEQUAL);drawBaked(UL,VP,true);gl.depthFunc(gl.LESS);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)}
  if(TABLE.vpx&&!XR.placing&&glowList(q.gmin).length){  /* baked lighting: the glow of each lamp on the parts round it, softly added (a part already bright takes less) */
    gl.blendFunc(gl.ONE_MINUS_DST_COLOR,gl.ONE);gl.depthFunc(gl.LEQUAL);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(-1,-2);gl.uniform1f(U.uAlpha,1);
    const u=GP.u;gl.useProgram(GP.p);gl.uniformMatrix4fv(u.uVP,false,VP);gl.uniform1i(u.uTex,0);gl.uniformMatrix4fv(u.uModel,false,IDM);let still=true,va=null;gl.activeTexture(gl.TEXTURE0);gl.uniform1f(u.uGm,ST.tex&&ST.tex.$gm||2.2);
    for(const g of glowList(q.gmin)){const m=g.d.mesh;if(g.mm){still=false;gl.uniformMatrix4fv(u.uModel,false,g.mm)}else if(!still){still=true;gl.uniformMatrix4fv(u.uModel,false,IDM)}
      if(ST.tex!==g.o.tex){ST.tex=g.o.tex;gl.bindTexture(gl.TEXTURE_2D,g.o.tex);gl.uniform1f(u.uGm,g.o.tex.$gm||2.2)}gl.uniform3fv(u.uTint,g.o.tint);if(va!==m.vao){va=m.vao;gl.bindVertexArray(va)}gl.drawElements(gl.TRIANGLES,g.n,gl.UNSIGNED_INT,m.off||0)}
    gl.useProgram(P.p);
    gl.disable(gl.POLYGON_OFFSET_FILL);gl.depthFunc(gl.LESS);gl.uniform3f(U.uTint,1,1,1)}
  if(TABLE.vpx){gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);for(const d of TABLE.draws){if(d.glow)continue;const ca=d.see&&OPT.clear==='clear'?Math.min(d.alpha||1,0.3):d.see&&OPT.clear==='auto'&&d.seeK>0.02?Math.min(d.alpha||1,1-0.7*d.seeK):d.alpha;if(!ca)continue;let cx=d.tex;if(d.obj){const o=SCR.on&&SCR.objs?SCR.objs.get(d.obj):null;if(o&&(o.visible===false||o.visible===0))continue;if(!o&&d.hidden)continue;/* with the picture the script has put on it: Bowie's settings card is blank while playing, and showed its first picture whenever a ball rolled under it */const im=o?String(o.image||'').toLowerCase():'';if(im&&TABLE.swapTex&&im in TABLE.swapTex)cx=TABLE.swapTex[im]||cx}gl.uniform1f(U.uPA,ca);draw(d.mesh,0,null,cx?{tex:cx}:null)}gl.uniform1f(U.uPA,1)
    for(const f of (TABLE.board?TABLE.flashers.filter(f=>!f.board).concat(TABLE.board.items):TABLE.flashers||[])){if(TABLE.look&&f.dark&&!TEST.on||f.key==='dmd'&&!f.tex&&!(SCR.on&&SCR.objs&&SCR.objs.get('dmd')&&SCR.objs.get('dmd').imagea)/* the author's score display with nothing on it */)continue;
      if(f.key!=='dmd'&&!f.tex&&/dmd/i.test(f.name)&&!TEST.on){const o=SCR.on&&SCR.objs?SCR.objs.get(f.key):null;if(!(o&&o.imagea)){if(/refl/i.test(f.name)||(o?(o.visible===false||o.visible===0):!f.vis))continue;gl.uniform1f(U.uAlpha,1);gl.disable(gl.BLEND);drawDmd(f.mesh,null);gl.enable(gl.BLEND);continue}}  /* the author's own place for the score display (Tommy's backbox): our display shows there, and not as a plain patch of color */
      const o=SCR.on&&SCR.objs?SCR.objs.get(f.key):null;  /* flashers: shown, faded and coloured as the script says */
      const tm=TEST.on?(f.test!==undefined?f.test:TEST.all):null,tOn=tm===1||(tm===2&&Math.floor(performance.now()/300)%2===1);  /* test mode can switch flashers too */
      if(tm===0||(tm===2&&!tOn))continue;if(TABLE.look&&f.add&&!tOn)continue;  /* a machine opened only to look at: its flashers wait for rules that don't run, so they are off (The Walking Dead) */
      if(!tOn&&(o?(o.visible===false||o.visible===0):!f.vis))continue;let op=(o?Number(o.opacity):f.op)/100*(o?Number(o.intensityscale):1);if(!f.add&&/maskfill|pf\w*shadow/i.test(f.name||''))op*=0.4;/* sheets of shade over the whole table, several on top of each other: Visual Pinball has far brighter lamps under them (Batman Dark Knight) */if(f.lmap&&!tOn){if(f.$la!==SCR.lights){f.$la=SCR.lights;f.$lt=(SCR.lights||[]).find(l=>String(l.name).toLowerCase()===f.lmap.toLowerCase())||null}if(f.$lt)op*=clamp(f.$lt.cur,0,1);else if(!SCR.on)op=0}  /* tied to a lamp: only as bright as that lamp is now */
      if(tOn)op=Math.max(op,Math.max(1,f.op/100));if(!(op>0.004))continue;let ftx=f.tex;if(o&&o.imagea&&TABLE.swapTex){const im=String(o.imagea).toLowerCase(),q=TABLE.swapTex[im];if(q)f.$last=q;ftx=q||(im in TABLE.swapTex&&f.$last)||ftx;if(!ftx&&im)continue}
      if(!ftx&&f.wait&&!tOn)continue;  /* a small screen the script gives its pictures to: nothing to show before the first one */
      if(f.board&&TABLE.board.bb!==MESH.bb)boardMesh();
      let col=f.col;if(o&&o.color!==undefined&&o.color!==f.$c0){const c=Number(o.color)|0;col=[(c&255)/255,((c>>8)&255)/255,((c>>16)&255)/255]}
      if(f.add&&!(col[0]>0||col[1]>0||col[2]>0))continue;  /* a black glow adds nothing, but painting it takes time (The Walking Dead has four over half the table) */
      let mm=f.board?C2T:null;if(o&&f.k&&!f.board){const dx=(Number(o.x)-f.cx)*f.k,dy=-(Number(o.y)-f.cy)*f.k,dz=(Number(o.height)-f.h0)*f.k;if(dx||dy||dz)mm=M4.tr(dx||0,dy||0,dz||0)}  /* a flasher the script moves (ball shadows follow the balls) */
      if(f.big===undefined){let a=1e9,b=-1e9;for(let i=1;i<f.v.length;i+=5){a=Math.min(a,f.v[i]);b=Math.max(b,f.v[i])}f.big=b-a>L*0.5}
      if(f.add&&!f.board&&!f.big&&!f.flat){if(!f.c){let x=0,y=0,z=0,n=f.v.length/5;for(let i=0;i<f.v.length;i+=5){x+=f.v[i];y+=f.v[i+1];z+=f.v[i+2]}f.c=[x/n,y/n,z/n]}  /* a glow is drawn 6 cm nearer the eye, so a model it lights (a toy, a bulb) doesn't hide it */
        const e=[iv[12]-f.c[0],iv[13]-f.c[1],iv[14]-f.c[2]],el=Math.hypot(...e)||1,sh=M4.tr(e[0]/el*0.06,e[1]/el*0.06,e[2]/el*0.06);mm=mm?M4.mul(sh,mm):sh}
      // Visual Pinball's "modulate vs add": such a glow multiplies the picture under it, and only the rest is added on top (done for the real machines' tables, whose glows are very strong)
      if(f.add&&f.mod>=0.5&&SCR.vpm&&!tOn){gl.blendFunc(gl.DST_COLOR,gl.ONE);for(let k=0,q=op*f.mod;k<3&&q>0.004;k++,q=q>4?(q-1)/4:0){gl.uniform1f(U.uAlpha,Math.min(1,q));draw(f.board?f.bmesh:f.mesh,12,mm,{tex:ftx,tint:col})}op=Math.min(1,op)*(1-f.mod);if(!(op>0.004))continue}
      gl.blendFunc(gl.SRC_ALPHA,f.add?gl.ONE:gl.ONE_MINUS_SRC_ALPHA);gl.uniform1f(U.uAlpha,Math.min(1,op));draw(f.board?f.bmesh:f.mesh,8,mm,{tex:ftx,tint:col})}
    gl.uniform3f(U.uTint,1,1,1);gl.uniform1f(U.uAlpha,0.85);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
    if(TABLE.billboards&&TABLE.billboards.length){gl.depthMask(true);gl.uniform1f(U.uAlpha,1);for(const bb of TABLE.billboards){const dx=iv[12]-bb.x,dy=iv[13]-bb.y,dl=Math.hypot(dx,dy)||1,f=bb.f||0,a=Math.atan2(dy,dx)-Math.PI/2;draw(bb.mesh,8,M4.mul(M4.tr(bb.x+dx/dl*f,bb.y+dy/dl*f,bb.z||0),M4.rz(a)),{tex:bb.tex,tint:[1,1,1]})}gl.depthMask(false);gl.uniform1f(U.uAlpha,0.85)}  /* standing pictures turn round to face the eye */
    gl.uniform1f(U.uPA,-1);for(const d of TABLE.draws){if(!d.trans)continue;const o=SCR.on&&SCR.objs?SCR.objs.get(d.obj):null;if(o?(o.visible===false||o.visible===0):d.hidden)continue;  /* see-through dome and bulb covers, over the glows behind them */
      let sx=d.tex;if(d.soft){const n=o?String(o.image||'').toLowerCase():'';if(n&&TABLE.swapTex&&n in TABLE.swapTex)sx=TABLE.swapTex[n];if(!sx)continue;gl.uniform3f(U.uEm,0.6,0.6,0.6);if(U.uEmP)gl.uniform4f(U.uEmP,0,0,-9,1e4);draw(d.mesh,0,null,{tex:sx});continue}  /* the painted light of a lamp, bright by itself */
      gl.uniform3fv(U.uEm,DOME.get(d.obj)||[0,0,0]);if(U.uEmP)gl.uniform4fv(U.uEmP,DOMEP.get(d.obj)||[0,0,0,0]);if(d.shade)gl.uniform1f(U.uPA,-1-d.shade);draw(d.mesh,0,d.move?moveMatrix(d):null,{tex:d.tex});if(d.shade)gl.uniform1f(U.uPA,-1)}
    gl.uniform1f(U.uPA,1);gl.uniform3f(U.uEm,0,0,0);if(U.uEmP)gl.uniform4f(U.uEmP,0,0,0,0)}  /* see-through ramps, after everything solid */
  if(OPT.xray!=='off'){  /* x-ray: the parts of a ball hidden behind or under something show through as a blue glow */
    const auto=OPT.xray==='auto';
    gl.blendFunc(gl.ONE,gl.ONE);gl.depthFunc(gl.GREATER);
    for(const b of live){if(b.cap||b.aux)continue;const k=auto?(b.xHid||0):1;if(k<0.02)continue;const z=bz(b);if(TABLE.puck&&TABLE.puck.m)draw(TABLE.puck.m,3,M4.mul(M4.tr(b.x,b.y,z),M4.sc(R*0.97)),{tint:[1.5*k,5*k,11*k]});else if(TABLE.puck)draw(MESH.disc,3,puckM(b,bz,cam,0.98,0.003),{tint:[0.12*k,0.42*k,0.9*k]});else draw(MESH.ball,3,M4.mul(M4.tr(b.x,b.y,R+z),M4.sc(R*0.98)),{tint:[0.12*k,0.42*k,0.9*k]})}
    gl.depthFunc(gl.LESS);gl.uniform3f(U.uTint,1,1,1)}
  stkDraw(bz);
  gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  draw(MESH.shadow,7,C2T,{tex:TX.shadow});gl.uniform1f(U.uAlpha,0.85);
  if(q.glow){gl.blendFunc(gl.ONE,gl.ONE);draw(MESH.glow,4)}
  if(q.glass){gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);draw(MESH.glass,6)}
  gl.depthMask(true);gl.disable(gl.BLEND);holSparks(VP,C2T,proj[5]);
}

// ---------------------------------------------------------------- desktop camera
const VIEWS=['Player','Overhead','Low','Close','Follow ball','Follow table','Free (mouse)','Whole machine','Visual Pinball'];const VLIST=[0,8,1,2,3,4,5,7];if(!VLIST.includes(PREF.view))PREF.view=0;  /* the views to choose from. Free and Fly of before 0.9.225 are gone: the sticks and the mouse fly from every view (the numbers stay, as they are saved) */
// 3D tilt, on anything with a motion sensor: every view follows a little as the device is tilted. The Overhead view on an upright screen is a window in the top of the cabinet. The sensor tells how the device is turned
// from the way it is usually held (that rest position follows slowly), and the eye moves the same way, so tall parts shift against the playfield.
const GYRO={ref:null,x:0,y:0,sx:0,sy:0,t:0,live:-1e9,ft:0,asked:false,told:false};
const phoneOn=()=>PREF.view%VIEWS.length===1&&cv.clientHeight*0.9>cv.clientWidth;
function gyroRead(e){if(e.alpha==null&&e.beta==null)return;const D=Math.PI/180,a=(e.alpha||0)*D,b=(e.beta||0)*D,g=(e.gamma||0)*D,cA=Math.cos(a),sA=Math.sin(a),cB=Math.cos(b),sB=Math.sin(b),cG=Math.cos(g),sG=Math.sin(g);
  const X=[cA*cG-sA*sB*sG,cG*sA+cA*sB*sG,-cB*sG],Y=[-cB*sA,cA*cB,sB],Z=[cA*sG+cG*sA*sB,sA*sG-cA*cG*sB,cB*cG];  // the device's right, top and face directions in the room
  const now=performance.now(),dt=Math.min(0.2,(now-GYRO.t)/1000);GYRO.t=GYRO.live=now;
  if(!GYRO.ref)GYRO.ref=Z.slice();else{const far=V3.dot(GYRO.ref,Z)<0.7,k=1-Math.exp(-dt/(far?0.4:9));GYRO.ref=V3.norm(GYRO.ref.map((v,i)=>v+(Z[i]-v)*k))}
  const vx=V3.dot(X,GYRO.ref),vy=V3.dot(Y,GYRO.ref),vz=Math.max(0.35,V3.dot(Z,GYRO.ref)),q=((screen.orientation&&screen.orientation.angle)||window.orientation||0)*D,c=Math.cos(q),n=Math.sin(q);
  GYRO.x=(vx*c-vy*n)/vz;GYRO.y=(vx*n+vy*c)/vz}
addEventListener('deviceorientation',gyroRead);
addEventListener('orientationchange',()=>{GYRO.ref=null});
// iPhones and iPads ask for permission, and only after a touch
function gyroAsk(say){if(OPT.tilt==='off'||XR.session)return;const E=window.DeviceOrientationEvent;
  if(!window.isSecureContext){if(say===true||(!GYRO.told&&!PREF.tiltTold)){GYRO.told=true;PREF.tiltTold=1;savePref();toast('The table can\'t follow the tilt here: browsers only share the motion sensor with https:// pages',7000)}return}
  if(!GYRO.asked&&E&&E.requestPermission){GYRO.asked=true;E.requestPermission().then(r=>{if(r!=='granted'&&performance.now()-GYRO.live>3000)toast('No motion sensor permission: the view stays still',4000)}).catch(()=>{GYRO.asked=false})}}
addEventListener('touchend',()=>gyroAsk(),{passive:true,capture:true});
// a PS4 or PS5 controller has the sensor too. Browsers leave it out of the gamepad data, but Chrome and Edge can read the controller itself (WebHID) once the user picked it.
// Only the pull of gravity is used (three numbers: right, up, towards the player), so the copies' differing scales don't matter
const PADTILT={dev:null,seen:0,ok:false,u:null,r0:0,a0:0,t:0};
function padGravity(id,d,ps5){const n=d.byteLength;let o=-1;if(id===1&&n>=40)o=ps5?21:18;else if(id===0x11&&n>=40)o=20;else if(id===0x31&&n>=40)o=22;return o<0?null:[d.getInt16(o,true),d.getInt16(o+2,true),d.getInt16(o+4,true)]}
function padTilt(id,d,ps5){const v=padGravity(id,d,ps5);if(!v)return;const l=Math.hypot(...v);PADTILT.seen++;if(l<500)return;
  const now=performance.now(),dt=Math.min(0.2,(now-PADTILT.t)/1000),fresh=!PADTILT.u||now-PADTILT.t>1500,k=fresh?1:1-Math.exp(-dt/0.05);PADTILT.t=now;PADTILT.ok=true;
  const q=v.map(x=>x/l);PADTILT.u=fresh?q:PADTILT.u.map((x,i)=>x+(q[i]-x)*k);const u=PADTILT.u,r=Math.atan2(u[0],Math.hypot(u[1],u[2])),a=Math.atan2(-u[2],u[1]),w=x=>Math.atan2(Math.sin(x),Math.cos(x));
  if(fresh){PADTILT.r0=r;PADTILT.a0=a}
  const far=Math.hypot(w(r-PADTILT.r0),w(a-PADTILT.a0))>0.8,c=1-Math.exp(-dt/(far?0.4:9));PADTILT.r0+=w(r-PADTILT.r0)*c;PADTILT.a0+=w(a-PADTILT.a0)*c;  /* how the pad is usually held counts as level */
  const T=x=>Math.tan(clamp(w(x),-1,1));GYRO.x=T(r-PADTILT.r0);GYRO.y=T(a-PADTILT.a0);GYRO.live=now}
const padTiltSign=()=>{const b=$('bPad');b.hidden=!navigator.hid;b.textContent='Controller tilt: '+(PADTILT.dev?'on':'off')};
async function padTiltOpen(dev,say){if(PADTILT.dev)return;PADTILT.dev=dev;try{if(!dev.opened)await dev.open();PADTILT.seen=0;PADTILT.ok=false;PADTILT.u=null;const ps5=dev.vendorId===0x054c&&(dev.productId===0x0ce6||dev.productId===0x0df2);
    dev.oninputreport=e=>padTilt(e.reportId,e.data,ps5);
    // over Bluetooth the pad sends only sticks and buttons until it is asked for its calibration
    for(const n of ps5?[5]:[2,5])if(dev.collections.some(c=>c.featureReports&&c.featureReports.some(f=>f.reportId===n)))try{await dev.receiveFeatureReport(n)}catch(_){}
    if(say)setTimeout(()=>{if(PADTILT.dev===dev)toast(PADTILT.ok?'Tilt the controller: the picture follows a little':'This controller doesn\'t send its tilt, so the picture stays still',5000)},1500)}
  catch(e){PADTILT.dev=null;if(say)toast('The browser could not open that controller. Another program (DS4Windows, Steam) may be using it',6000)}padTiltSign()}
async function padTiltAsk(){if(PADTILT.dev){const d=PADTILT.dev;PADTILT.dev=null;d.oninputreport=null;PREF.padTilt=0;savePref();padTiltSign();try{await d.close()}catch(_){}return}
  let l=[];try{l=await navigator.hid.requestDevice({filters:[{vendorId:0x054c},{usagePage:1,usage:5},{usagePage:1,usage:4}]})}catch(e){toast('The browser did not allow it: '+(e.message||e),5000);return}
  if(!l.length)return;if(OPT.tilt==='off'){OPT.tilt='slight';optSave();$('bTilt').textContent='3D tilt: slight'}
  PREF.padTilt=1;savePref();const d=l.find(q=>q.collections.some(c=>c.usagePage===1&&(c.usage===5||c.usage===4)))||l[0];padTiltOpen(d,true)}
setTimeout(()=>{const b=$('bPad');if(!b)return;b.onclick=padTiltAsk;padTiltSign();if(!navigator.hid)return;
  const mine=d=>d.collections.some(c=>c.usagePage===1&&(c.usage===5||c.usage===4)),again=()=>{if(PREF.padTilt&&!PADTILT.dev)navigator.hid.getDevices().then(l=>{const d=l.find(mine);if(d)padTiltOpen(d,false)}).catch(()=>{})};
  again();navigator.hid.addEventListener('connect',again);navigator.hid.addEventListener('disconnect',e=>{if(e.device===PADTILT.dev){PADTILT.dev=null;padTiltSign()}})},0);
// how far the eye moves aside, in metres, smoothed
function gyroEye(d){const now=performance.now(),dt=Math.min(0.1,(now-GYRO.ft)/1000),on=now-GYRO.live<1500,g=OPT.tilt==='off'?0:OPT.tilt==='strong'?1.9:1,k=1-Math.exp(-dt/0.09);GYRO.ft=now;
  GYRO.sx+=((on?GYRO.x:0)-GYRO.sx)*k;GYRO.sy+=((on?GYRO.y:0)-GYRO.sy)*k;
  const m=0.27*d*(g>1?1.4:1);return [Math.tanh(GYRO.sx*g*d/m)*m,Math.tanh(GYRO.sy*g*d/m)*m]}
// any other view: the eye slides sideways and the picture is pulled back by the same amount (a window standing where the view looks), so the table stays put and only its depth shifts
function tiltView(proj){const d=Math.hypot(...V3.sub(camCur.tgt,camCur.eye)),o=gyroEye(Math.min(d,1.6));return eyeView(proj,camCur.eye,camCur.tgt,camCur.up,o[0]*0.9,o[1]*0.7)}
// what the player changed in this view with the fingers: turn (y, p), distance (z), shift (a, b); kept for each view
const LOOK0={y:0,p:0,z:1,a:0,b:0};
const lookAdj=()=>(PREF.look&&PREF.look[PREF.view%VIEWS.length])||LOOK0;
function eyeView(proj,e,g,up,x,y,A){A=A||lookAdj();let f=V3.sub(e,g),d=Math.hypot(...f);if(d<0.01)return {proj,view:M4.look(e,g,up)};up=V3.norm(up);
  let n=V3.norm(f),r=V3.norm(V3.cross(up,n)),u=V3.cross(n,r);const cp=Math.cos(A.p);n=V3.norm(n.map((v,i)=>v*Math.cos(A.y)*cp+r[i]*Math.sin(A.y)*cp+u[i]*Math.sin(A.p)));
  const side=Math.abs(V3.dot(n,up)),tn=V3.dot(n,M4.dir(TL,[0,0,1]));r=V3.norm(V3.cross(up,n));u=V3.cross(n,r);d*=A.z;const al=A.t?M4.dir(TL,[0,A.t,0]):[0,0,0],c=g.map((v,i)=>v+r[i]*A.a+u[i]*A.b+al[i]),mv=q=>q.map((v,i)=>v+r[i]*x+u[i]*y);
  proj=proj.slice();proj[8]-=x*proj[0]/d;proj[9]-=y*proj[5]/d;let E=mv(c.map((v,i)=>v+n[i]*d)),C=mv(c);if(A.D){const q=droneCam(E,C,up,A);E=q.eye;C=q.tgt;up=q.up}if(TRK.w>0.001){const f=V3.norm(V3.sub(C,E)),b=V3.sub(TRK.p,E),l=Math.hypot(...b);if(l>0.06){let w=TRK.w;if(!A.D&&trkMode()==='gentle'&&flips.length){/* only as far as the flippers stay in the picture */const F=flips.reduce((p,q)=>q.py<p.py?q:p),q=V3.sub(M4.pt(TL,[F.px,F.py,0.01]),E),U=V3.norm(up),low=k=>{const h=V3.norm(f.map((v,i)=>v*(1-k)+b[i]/l*k)),r=V3.norm(V3.cross(h,U)),u=V3.cross(r,h),z=V3.dot(q,h);return z<0.01?-9:V3.dot(q,u)/z*proj[5]+proj[9]};
      if(low(w)<-0.86){let a=0,c=w;if(low(0)<-0.86)c=0;else for(let i=0;i<8;i++){const m=(a+c)/2;if(low(m)<-0.86)c=m;else a=m}w=c}}
      const h=f.map((v,i)=>v*(1-w)+b[i]/l*w);if(Math.hypot(...h)>0.05){const g=V3.norm(h);if(Math.abs(V3.dot(g,V3.norm(up)))<0.995)C=E.map((v,i)=>v+g[i])}}}
  return {proj,view:M4.look(E,C,up),eye:E,tgt:C,up,ok:side<0.985&&tn>0.1}}
// ball tracking while flying (Options, D-pad up): once the camera has left the place its view gives it, it aims at the ball by itself. "gentle" turns half the way, so the flippers stay in the picture
const TRK={w:0,p:[0,1,-0.5],t:0,seen:false},trkMode=()=>OPT.track==='gentle'||OPT.track==='off'?OPT.track:'full',trkFar=()=>{const D=lookAdj().D;return !!D&&Math.hypot(...D)>0.03},trkAim=()=>trkMode()==='full'&&TRK.w>0.6&&trkFar();
// in the views as well, without flying first (Options, Track the ball in). Not in the two that follow the ball already, nor in the phone's window view
const trkView=()=>OPT.trkV==='views'&&![4,5].includes(PREF.view%VIEWS.length)&&!phoneOn();
function trkTick(){const now=performance.now(),dt=Math.min(0.1,(now-TRK.t)/1000);TRK.t=now;const m=trkMode(),far=trkFar(),b=m==='off'||!far&&!trkView()?null:followBall(),w=b?(m==='full'?(far?1:0.8):(far?0.5:0.4)):0;
  if(b){const q=M4.pt(TL,[b.x,b.y,Math.max(b.z||0,b.floor||0)+R]);if(TRK.w<0.01)TRK.p=q;else{const k=1-Math.exp(-dt/(far?0.16:0.32));TRK.p=TRK.p.map((v,i)=>v+(q[i]-v)*k)}}
  TRK.w+=(w-TRK.w)*(1-Math.exp(-dt/0.35));if(!w&&TRK.w<0.004)TRK.w=0}
function trkNext(){OPT.track={off:'gentle',gentle:'full',full:'off'}[trkMode()];optSave();trkSign();toast({off:'Ball tracking: off',gentle:'Ball tracking: gentle, the camera turns part of the way',full:'Ball tracking: full, the camera aims at the ball'}[trkMode()],3000)}
const trkSign=()=>{$('bTrk').textContent='Ball tracking: '+trkMode();$('bTrkV').textContent='Track the ball in: '+(OPT.trkV==='views'?'every view':'flying only')};setTimeout(()=>{trkSign();$('bTrk').onclick=trkNext;
  $('bTrkV').onclick=()=>{OPT.trkV=OPT.trkV==='views'?'fly':'views';if(OPT.trkV==='views'&&trkMode()==='off')OPT.track='gentle';optSave();trkSign();toast(OPT.trkV==='views'?'The camera follows the ball in every view':'The camera follows the ball only when you fly it',3000)}},0);
// where the gamepad's sticks have flown the camera from the place this view gives it: D moved (metres, in the room), dy turned (right is more), dp tilted (up is more). The view under it goes on, so a follow view still follows
function droneCam(E,C,up,A){const l=Math.hypot(...V3.sub(C,E))||1,c=Math.cos(A.dy),s=Math.sin(A.dy),turn=q=>[q[0]*c-q[2]*s,q[1],q[2]*c+q[0]*s],flat=Math.abs(up[1])<0.99;let f=turn(V3.norm(V3.sub(C,E)));up=turn(up);
  let p=A.dp;if(!flat){const h=Math.asin(clamp(f[1],-1,1));p=clamp(h+p,-1.45,1.45)-h}const r=V3.norm(V3.cross(f,up)),u=V3.cross(r,f),cp=Math.cos(p),sp=Math.sin(p),g=f.map((v,i)=>v*cp+u[i]*sp);if(flat)up=u.map((v,i)=>v*cp-f[i]*sp);
  const eye=E.map((v,i)=>v+A.D[i]);return {eye,tgt:eye.map((v,i)=>v+g[i]*l),up}}
function phoneCamera(asp){
  const ov=TABLE&&TABLE.J&&TABLE.J.overhang||[0,0],x0=-ov[0]-0.012,x1=W+ov[1]+0.012,y0=-0.06,y1=L+0.01,ch=cv.clientHeight||innerHeight,pad=Math.min(0.2,(OPT.dmd==='off'?14:84)/ch),H=(y1-y0)/(1-pad);
  const hh=Math.max(H/2,(x1-x0)/2/asp),hw=hh*asp,cx=(x0+x1)/2,cy=y0-(2*hh-H)*0.35+hh,d=hh*2.7,o=gyroEye(d),ox=o[0],oy=o[1]-0.32*hh;  /* at rest the eye is a little on the player's side */
  const eye=M4.pt(TL,[cx,cy,d]),flat=M4.pt(TL,[cx,cy,0]),up=M4.dir(TL,[0,1,0]);camCur={eye:eye.slice(),tgt:flat.slice(),up:up.slice()};
  return eyeView(M4.persp(2*Math.atan(hh/d),asp,0.05,40),eye,flat,up,ox,oy)}
let camCur=null;
// the ball the follow views watch: only a moving one (not a ball held in a kicker, a lock or a captive-ball spot).
// Stay on it while it moves; when it stops or drains, take the moving ball nearest the flippers.
let followB=null;
function followBall(){
  for(const b of balls)if(b.live&&!b.cap&&(b.ramp?Math.abs(b.ramp.v||0)>0.02:Math.hypot(b.vx,b.vy)>0.05))b.movedT=PT;
  const moving=b=>b.live&&!b.cap&&!b.aux&&b.movedT!==undefined&&PT-b.movedT<0.7;  // moved in the last 0.7 s of play
  if(followB&&moving(followB))return followB;
  const m=balls.filter(moving).sort((a,c)=>a.y-c.y);
  if(m.length)return followB=m[0];
  if(!followB||!followB.live||(followB.cap&&!(followB.tun>0)&&PT-(followB.movedT||0)>1.2)){const w=balls.find(b=>b.live&&b!==followB&&Math.abs(b.x-PL.x)<PL.hw+0.02&&b.y<PL.rest+0.08);if(w)return followB=w}  // the last one is locked or gone, and a new ball waits on the plunger
  if(followB&&followB.live)return followB;  // nothing moving: stay on the last one (held in a kicker for a moment)
  return followB=balls.find(b=>b.live&&!b.cap)||null}
// the Visual Pinball view: the camera the table's author set, so a table looks as it does there. In the table's own units, from its lower left corner
const CAMS={k:'',c:null,busy:''};
function vpCam(){const J=TABLE&&TABLE.J;if(!J)return null;if(J.cam&&(J.cam.m===1||J.cam.m1!==undefined))return J.cam;const k=J.from&&(J.from.md5||(J.from.download||'')+'|'+J.from.file);if(!k||!TABLE.vpx)return null;if(CAMS.k===k)return CAMS.c;
  CAMS.k=k;CAMS.c=null;let o={};try{o=JSON.parse(localStorage.getItem('vpjs-cam2')||'{}')||{}}catch(_){}if(o[k])return CAMS.c=o[k];
  /* converted before 0.9.261: read it from the table's file once, when that is on the server */
  const F=J.from,say=()=>toast('This table was kept before its camera was: open its file again for the real Visual Pinball view',7000);if(!VER.url){say();return null}
  toast('Reading the table\'s own camera …',3000);(async()=>{const f=await lazyFile(VER.url);let u;if(/\.zip$/i.test(decodeURIComponent(VER.url))){const z=await ZIP.open(f),n=VER.now||z.names().find(n=>n.split('/').pop()===F.file);u=await z.bytes(n)}else u=new Uint8Array(await(f.arrayBuffer?f.arrayBuffer():f.slice(0,f.size).arrayBuffer()));
    const w=new Worker(URL.createObjectURL(new Blob([$('vpxw').textContent],{type:'text/javascript'}))),b=u.byteOffset||u.byteLength!==u.buffer.byteLength?u.slice().buffer:u.buffer;const r=await new Promise((y,n)=>{w.onmessage=e=>y(e.data);w.onerror=e=>n(new Error(e.message));w.postMessage({cam:b},[b])});w.terminate();if(!r.cam)throw new Error(r.error);
    o[k]=r.cam;try{localStorage.setItem('vpjs-cam2',JSON.stringify(o))}catch(_){}if(CAMS.k===k)CAMS.c=r.cam})().catch(e=>{console.log('camera: '+e.message);say()});return null}
function vpView(asp){const c=vpCam()||{m:0,inc:47,fov:45,x:0,y:0,z:-250,sx:1,sy:1,gl:300},K=0.00054,w=W/K,h=L/K,D=Math.PI/180;let t=Math.tan(clamp(c.fov,5,120)*D/2),e,g;
  if(c.m===1){e=[w/2+c.x,-c.y,Math.max(60,c.z)];g=[w/2,h*c.inc/100,0];if(asp<0.9)t*=0.9/asp}  /* a narrow phone screen: wider, so both sides stay in */
  else{const a=clamp(c.inc,0,88)*D,d=[0,Math.sin(a),-Math.cos(a)],u=[0,Math.cos(a),Math.sin(a)];let m1=c.m1||-1e9,m2=c.m2||-1e9,mx=-1e9;const P=[];for(const x of [-w/2,w/2])for(const y of [0,h])for(const z of [0,c.gl]){const p=[y*d[1]+z*d[2],y*u[1]+z*u[2],Math.abs(x)];P.push(p);m1=Math.max(m1,p[1]-t*p[0]);m2=Math.max(m2,-p[1]-t*p[0])}
    let A=-(m1+m2)/(2*t),B=(m1-m2)/2;for(const p of P)mx=Math.max(mx,p[2]/(t*asp)-p[0]);A=Math.min(A,-mx);  /* as near as it can be with all of the table in the picture */
    A-=c.z;B+=c.y;e=[w/2-c.x,A*d[1]+B*u[1],A*d[2]+B*u[2]];const q=e[2]/Math.max(0.05,Math.cos(a));g=e.map((v,i)=>v+d[i]*q)}
  const T=p=>M4.pt(TL,p.map(v=>v*K)),pr=M4.persp(2*Math.atan(t),asp,0.02,40);if(c.m!==1){pr[0]*=c.sx;pr[5]*=c.sy}
  return {eye:T(e),tgt:T(g),up:M4.dir(TL,c.m!==1&&c.inc<25?[0,1,0]:[0,0,1]),proj:pr}}
function deskCamera(asp){if(LOOKP)return look3Cam(asp);trkTick();
  const v=PREF.view%VIEWS.length;let eye,tgt,up=[0,1,0],fov=50*Math.PI/180;if(v===1&&asp<0.9)return phoneCamera(asp);
  const T=p=>M4.pt(TL,[p[0]*W/0.52,p[1]*L/1.08,p[2]]);let own=null;
  if(v===0){eye=[0,1.52,0.44];tgt=T([0.26,0.48,0])}
  else if(v===1){const f=Math.tan(fov/2),d=Math.max(0.68/f,0.31/(f*asp));eye=T([0.26,0.47,d]);tgt=T([0.26,0.47,0]);up=M4.dir(TL,[0,1,0])}
  else if(v===2){eye=[0,1.25,0.33];tgt=T([0.26,0.5,0])}
  else if(v===3){eye=[0,1.32,0.12];tgt=T([0.26,0.3,0])}
  else if(v===4){// follow the ball: stay a little behind and above it
    const b=followBall();const p=b?M4.pt(TL,[b.x,b.y,b.z]):T([0.26,0.4,0]);
    tgt=p;eye=[p[0]*0.6,p[1]+0.42,p[2]+0.5]}
  else if(v===5){// follow up and down the table: centred, a little closer than the player view
    const b=followBall();const by=b?clamp(b.y,L*0.2,L*0.85):L*0.4;const p=M4.pt(TL,[W/2,by,0]);
    tgt=p;eye=[p[0],p[1]+0.62,p[2]+0.52]}
  else if(v===8){own=vpView(asp);({eye,tgt,up}=own)}
  else if(v===7&&MESH.bb){// the whole machine, backglass and score screen included, from a step back
    const fr=T([0.26,0,0]),bb=MESH.bb,top=[0,bb.yb+bb.top,bb.zf];const f=Math.tan(fov/2);
    tgt=[0,(fr[1]+top[1])/2+0.01,(fr[2]+top[2])/2];const hgt=Math.hypot(top[1]-fr[1],top[2]-fr[2])/2+0.15,d=Math.max(hgt/f,(0.42/asp)/f);eye=[0,tgt[1]+d*0.42,tgt[2]+d*0.91]}
  else{eye=[0,1.52,0.44];tgt=T([0.26,0.48,0])}
  if(asp<0.9&&v===0&&true){eye=[0,1.75,0.35];tgt=T([0.26,0.5,0]);fov=72*Math.PI/180}
  if(!camCur)camCur={eye:eye.slice(),tgt:tgt.slice(),up:up.slice()};
  const k=v===4||v===5?0.06:0.12;for(const n of ['eye','tgt','up'])for(let i=0;i<3;i++)camCur[n][i]+=( {eye,tgt,up}[n][i]-camCur[n][i])*k;
  return tiltView(own?own.proj:M4.persp(fov,asp,0.02,40));
}

