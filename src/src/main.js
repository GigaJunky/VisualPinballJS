// ---------------------------------------------------------------- main loop
function step(dt){
  if(LOAD.on){dmdUpdate(performance.now()/1000);return}  /* a table is opening */
  pollPads();if(TEST.on&&TEST.speed!==1)dt*=TEST.speed;  /* test mode: slow motion or pause */
  {const k=spdKey();if(k!==step.sk){step.sk=k;SPD=spdOf()}}  /* another table: its own ball speed */
  if(!G.paused){let acc=(step.acc||0)+dt*SPD,n=0;const h=1/1000;while(acc>=h&&n<90){physStep(h);acc-=h;n++}step.acc=n>=90?0:acc}
  if(!G.paused){scriptTick(dt);lsTick(dt)}
  gameUpdate(dt);lampsUpdate(dt,performance.now()/1000);setLights();fillGlows();dmdUpdate(performance.now()/1000);SND.update();overTick();
  {const st=(!SCR.on&&G.mode==='attract')||tableIdle(),ne=nameEntry(),lb=$('tlaunch');lb.style.display=st||ne||balls.some(b=>b.live&&laneBall(b))&&(G.mode==='play'||SCR.on)?'block':'none';const tx=ne?'Pick this letter':st?'Launch to start':'Hold to launch';if(lb.textContent!==tx)lb.textContent=tx;lb.classList.toggle('blink',OVER.on)}
}
function resize(){const d=Math.min(window.devicePixelRatio||1,QUAL[PREF.quality].dpr);cv.width=Math.round(innerWidth*d);cv.height=Math.round(innerHeight*d)}
addEventListener('resize',resize);resize();
let lastT=0;
// slow frames (the flippers can feel late): kept for "Copy debug info" (F9)
const PERF={n:0,slow:0,worst:0,last:[],work:0};
// pictures a second (Options, FPS): in a corner of the screen, and in VR on a small sign under the machine's score screen
const FPS={n:0,t:0,worst:0,a:'',b:''};
function fpsTick(gap,rate){fpsStat(gap);if(!OPT.fps||gap>1500){FPS.n=FPS.t=FPS.worst=0;return}FPS.n++;FPS.t+=gap;FPS.worst=Math.max(FPS.worst,gap);if(FPS.t<500)return;
  FPS.a=Math.round(FPS.n*1000/FPS.t)+(rate?'/'+Math.round(rate):'')+' fps · '+PREF.quality[0].toUpperCase()+PREF.quality.slice(1)+(XR.session&&PREF.quality==='auto'?' '+Math.round(QUAL.auto.scale*100)+'%':'');FPS.b='slowest '+Math.round(FPS.worst)+' ms'+(XR.session?' · code '+Math.round(XR.cpu||0)+' ms':'');FPS.n=FPS.t=FPS.worst=0;
  if(!XR.session){$('fps').textContent=FPS.a+' · '+FPS.b;return}
  if(!FPS.cv){[FPS.cv,FPS.g]=mk(352,64);FPS.tex=tex(FPS.cv)}const g=FPS.g;g.fillStyle='#0a0718';g.fillRect(0,0,352,64);g.textAlign='center';g.fillStyle='#8dffb0';g.font='bold 32px Arial,sans-serif';g.fillText(FPS.a,176,30,344);g.fillStyle='#d8d2f0';g.font='20px Arial,sans-serif';g.fillText(FPS.b,176,55,344);
  gl.bindTexture(gl.TEXTURE_2D,FPS.tex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,FPS.cv);gl.generateMipmap(gl.TEXTURE_2D);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false)}
function fpsSign(){if(!OPT.fps||!XR.session||!FPS.tex||!MESH.bb)return;const {yb,zf}=MESH.bb;if(FPS.bb!==MESH.bb){FPS.bb=MESH.bb;const g=new Geo(),z=zf+0.006,y0=yb+0.015,y1=yb+0.06;g.quad([-0.124,y0,z],[0.124,y0,z],[0.124,y1,z],[-0.124,y1,z],[1,1,1],MAT.plastic,[[0,0],[1,0],[1,1],[0,1]]);gpuFree(FPS.mesh);FPS.mesh=g.upload()}
  gl.uniform1f(U.uAlpha,1);draw(FPS.mesh,8,TLi,{tex:FPS.tex,tint:[1,1,1]});gl.uniform3f(U.uTint,1,1,1);gl.uniform1f(U.uAlpha,0.85)}
// on a phone or tablet that can't keep up, the picture quality goes down a step by itself (until the player picks one)
const AQ={t:0,n:0,rest:0,mob:isTouch&&(/Android|iPhone|iPad|Quest|Mobile/i.test(navigator.userAgent)||/Mac/.test(navigator.platform||''))};  /* many PCs have a touch screen too */
// on a computer the same happens only when it is really slow (under 26 pictures a second), and the player is told why
function autoQuality(gap){if(!AQ.mob&&!document.hasFocus()||PREF.qSet&&(AQ.mob||PREF.quality!=='low')||document.hidden||!TABLE.ready&&TABLE.vpx||gap>400){AQ.t=AQ.n=0;return}if(AQ.rest>0){AQ.rest-=gap;return}
  AQ.t+=gap;AQ.n++;if(AQ.t<5000)return;const ms=AQ.t/AQ.n;AQ.t=AQ.n=0;const L1=AQ.mob?25:38,L2=AQ.mob?38:45,to=PREF.quality==='high'&&ms>L1?'medium':PREF.quality==='medium'&&ms>L2?'low':'',why=PERF.work>ms*0.6?'This computer':'Your graphics card';
  if(!to){if(!AQ.mob&&PREF.quality==='low'&&ms>45&&!AQ.told){AQ.told=true;console.log('slow on low: '+Math.round(1000/ms)+' pictures a second');toast(why+' is too slow for this table ('+Math.round(1000/ms)+' pictures a second). Try a smaller table, close other programs, or make the window smaller',9000)}return}
  PREF.quality=to;savePref();qualLabel();resize();AQ.rest=3000;console.log('quality '+to+': '+Math.round(1000/ms)+' pictures a second');toast(AQ.mob?'Picture quality set to '+to+' so the game runs smoothly (Options, Quality changes it)':why+' is slow with this table, so the picture quality is '+to+' now (Options, Quality changes it)',AQ.mob?5000:8000)}
function frame(now){
  if(XR.session)return;
  requestAnimationFrame(frame);
  const gap=lastT?now-lastT:16,dt=lastT?Math.min(0.05,gap/1000):0.016;lastT=now;
  if(LOAD.on){loadPad();return}if(LOOKP&&LOOK3.hold)return;fpsTick(gap);const w0=performance.now();step(LOOKP?dt*LOOK3.slow:dt);if(LOOKP)look3Balls();S2.draw(w0);renderDesk();const work=performance.now()-w0;
  autoQuality(gap);
  PERF.n++;PERF.work=PERF.work*0.98+work*0.02;if(gap>50&&!document.hidden){PERF.slow++;PERF.worst=Math.max(PERF.worst,gap);PERF.last.push(new Date().toTimeString().slice(0,8)+' '+Math.round(gap)+' ms (this frame\'s work '+work.toFixed(1)+' ms)');if(PERF.last.length>12)PERF.last.shift()}
  if(SHOT.want){SHOT.want=false;cv.toBlob(b=>{if(!b)return;const a=document.createElement('a'),d=new Date(),p=n=>String(n).padStart(2,'0');
    a.href=URL.createObjectURL(b);a.download='Pinball '+(TABLE.name||'JS Comet').replace(/[\\/:*?"<>|]/g,'')+' '+d.getFullYear()+p(d.getMonth()+1)+p(d.getDate())+'-'+p(d.getHours())+p(d.getMinutes())+p(d.getSeconds())+'.png';
    document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000);toast('Screenshot saved to your Downloads folder')},'image/png')}
}
// a picture of the game (F8): taken right after a frame is drawn, saved as a .png in Downloads
const SHOT={want:false};
// the score screen as a panel beside the table, while the one on the cabinet can't be read from here
const DP={show:true,t:0};
function dmdPanel(proj,view){
  if(OPT.dmd==='off'||!MESH.bb||!MESH.dmd)return;const {yb,zf}=MESH.bb,dpr=cv.width/Math.max(1,cv.clientWidth||cv.width),now=performance.now();
  // is the cabinet's own screen fully in the picture, clear of the buttons, and big enough?
  {const VP=M4.mul(proj,M4.mul(view,TW)),bar=$('bar'),low=bar&&bar.style.display!=='none'&&!bar.classList.contains('closed')&&!document.body.classList.contains('playing')?bar.getBoundingClientRect().bottom:0;let ok=true,x0=1e9,x1=-1e9;
    for(const [x,y] of [[-0.2,0.07],[0.2,0.07],[0.2,0.17],[-0.2,0.17]]){const p=M4.pt(TLi,[x,yb+y,zf+0.003]),w=VP[3]*p[0]+VP[7]*p[1]+VP[11]*p[2]+VP[15];if(w<=0.01){ok=false;break}const X=(VP[0]*p[0]+VP[4]*p[1]+VP[8]*p[2]+VP[12])/w,Y=(VP[1]*p[0]+VP[5]*p[1]+VP[9]*p[2]+VP[13])/w;if(Math.abs(X)>1||Math.abs(Y)>1||(1-Y)/2*cv.clientHeight<low){ok=false;break}x0=Math.min(x0,X);x1=Math.max(x1,X)}
    const want=!(ok&&(x1-x0)/2*cv.clientWidth>=(DP.show?190:170));if(want===DP.show)DP.t=now;else if(now-DP.t>350){DP.show=want;DP.t=now}}
  const ph=phoneOn();  /* The upright Overhead view keeps a strip free for it above the table */
  if(!DP.show)return;
  if(S2.on&&S2.mode()!=='glass')return;  /* it is on the second screen */
  const B=TABLE.board,k=B?Math.min(0.41/B.w,0.17/B.h):0,hw=B?B.w*k/2+0.002:0.2,hh=B?B.h*k/2+0.002:0.05,cw=cv.clientWidth,ch=cv.clientHeight;
  const w=Math.round((ph?Math.min(cw*0.62,66*hw/hh,560):clamp(cw>ch?cw*0.27:cw*0.5,170,520))*dpr),h=Math.round(w*hh/hw),m=Math.round(12*dpr),b=Math.max(2,Math.round(2*dpr)),x=ph?Math.round((cv.width-w)/2):OPT.dmd==='right'?cv.width-w-m:m,y=cv.height-h-(ph?Math.round(9*dpr):Math.round((cw>ch?0.16*ch:76)*dpr)+m);
  gl.enable(gl.SCISSOR_TEST);gl.scissor(x-b,y-b,w+2*b,h+2*b);gl.clearColor(0.42,0.35,0.6,1);gl.clear(gl.COLOR_BUFFER_BIT);scoreBox(x,y,w,h)}
// the score screen alone, straight from the front, at a place of the picture
function scoreBox(x,y,w,h){const {yb,zf}=MESH.bb,B=TABLE.board,k=B?Math.min(0.41/B.w,0.17/B.h):0,hw=B?B.w*k/2+0.002:0.2,hh=B?B.h*k/2+0.002:0.05,yc=yb+(B?0.125:0.12);
  gl.enable(gl.SCISSOR_TEST);gl.scissor(x,y,w,h);gl.clearColor(0.01,0.008,0.012,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.viewport(x,y,w,h);
  gl.useProgram(P.p);const O=new Float32Array([1/hw,0,0,0,0,1/hh,0,0,0,0,-2,0,0,-yc/hh,2*zf,1]);gl.uniformMatrix4fv(U.uVP,false,M4.mul(O,M4.inv(TLi)));{const e=M4.pt(TLi,[0,yc,zf+3]);gl.uniform3f(U.uEye,e[0],e[1],e[2])}
  gl.disable(gl.DEPTH_TEST);gl.uniform1f(U.uAlpha,1);gl.uniform1i(U.uTex,0);
  if(!B)drawDmd();
  else{gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);if(B.bb!==MESH.bb)boardMesh();for(const f of B.items){const o=SCR.on&&SCR.objs?SCR.objs.get(f.key):null;if(o?(o.visible===false||o.visible===0):!f.vis)continue;const op=(o&&o.opacity!==undefined?Number(o.opacity)||0:f.op)/100;if(!(op>0.004))continue;
      let t=f.tex;if(o&&o.imagea&&TABLE.swapTex)t=TABLE.swapTex[String(o.imagea).toLowerCase()]||t;if(!t)continue;let c=f.col||[1,1,1];if(o&&o.color!==undefined&&Number(o.color)!==f.$c0){const v=Number(o.color)|0;c=[(v&255)/255,((v>>8)&255)/255,((v>>16)&255)/255]}gl.uniform1f(U.uAlpha,Math.min(1,op));draw(f.bmesh,8,TLi,{tex:t,tint:c})}
    gl.disable(gl.BLEND);gl.uniform1f(U.uAlpha,1)}
  gl.uniform3f(U.uTint,1,1,1);gl.enable(gl.DEPTH_TEST);gl.disable(gl.SCISSOR_TEST);gl.viewport(0,0,cv.width,cv.height)}
function renderDesk(){
  {const h=phoneOn()&&isTouch&&OPT.dmd!=='off';if(h!==renderDesk.h){renderDesk.h=h;document.body.classList.toggle('ph3',h)}}
  renderLamps();
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0.004,0.004,0.008,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const c=deskCamera(cv.width/cv.height);SND.listener(M4.mul(ANCHOR,M4.inv(c.view)));
  renderView(c.proj,c.view,null);stkLabel(c.proj,c.view);dmdPanel(c.proj,c.view);pupPanel(c.proj,c.view);
}
requestAnimationFrame(frame);

// for tests
window.PB={loadPack,SCR,followBall,TSND,get DYNCOL(){return DYNCOL},get SOLIDS(){return SOLIDS},get TABLE(){return TABLE},get W(){return W},get L(){return L},COLN:()=>COL.length,tw:p=>M4.pt(TW,p),anchorY:()=>ANCHOR[13],anchorYaw:()=>Math.atan2(ANCHOR[8],ANCHOR[10]),knobWorld:()=>M4.pt(TW,[PL.x,-0.19-PL.travel*PL.pull,0.008]),G,get ball(){return ball},get balls(){return balls},RAMP,flips,PL,game,physStep,release,lamp,COL,SENS,VERSION,renderDesk,step,PREF,
  sim(sec,ai){const h=1/1000;for(let i=0;i<sec*1000;i++){if(ai)ai();physStep(h);if(i%16===0){gameUpdate(0.016);lampsUpdate(0.016,i/1000)}}},
  flipAI(){const b=ball;for(const f of flips){const near=b.live&&b.y<0.2&&Math.abs(b.x-(f.px+(f.i?-0.04:0.04)))<0.06&&b.vy<0.3;if(near&&!f.on){f.on=true}else if(!near&&f.on&&!b.live){f.on=false}else if(f.on&&b.y>0.25)f.on=false}}};
