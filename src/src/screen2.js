// ---------------------------------------------------------------- Options, Second screen: the backglass and the score display in a window of their own, for a second monitor or a cabinet
// The graphics card draws them into a corner of the game's own canvas just before the table, and that corner is copied to the other window. So it shows whatever the machine's head shows: the art, a live backglass, movies, the score display in color
const S2={w:null,cv:null,g:null,t:0,asked:false,get on(){return !!(S2.w&&!S2.w.closed&&S2.cv)},mode:()=>/^(both|glass|score)$/.test(OPT.s2)?OPT.s2:'both',
  MODES:{both:'Backglass and score',glass:'Backglass only',score:'Score only'},
  label(){$('bScr2').textContent='Second screen: '+(S2.on?'on':'off')},
  async open(){let at='',other=null;
    if('getScreenDetails' in window&&screen.isExtended)try{const D=await getScreenDetails();other=D.screens.find(s=>s!==D.currentScreen)||null}catch(_){}
    if(other)at=',left='+Math.round(other.availLeft)+',top='+Math.round(other.availTop)+',width='+Math.round(other.availWidth)+',height='+Math.round(other.availHeight);else at=',width='+Math.min(960,Math.round(screen.availWidth*0.6))+',height='+Math.min(860,Math.round(screen.availHeight*0.75));
    const w=window.open('','pinjs-screen2','popup'+at);if(!w){toast('The browser did not open the window. Allow pop-ups for this page, then press Second screen again',7000);return}
    S2.w=w;try{S2.build(w.document)}catch(e){console.log('second screen: '+e.message);S2.close();toast('The second window could not be used. Close it and press Second screen again',7000);return}S2.label();toast(other?'Double-click the new window for full screen. Escape closes it':'Drag the new window to your other screen, then double-click it for full screen',7000)},
  build(d){const w=S2.w;d.title='Pinball backglass';d.documentElement.lang='en';d.head.querySelectorAll('style').forEach(e=>e.remove());const st=d.createElement('style');
    st.textContent='html,body{margin:0;height:100%;background:#000;overflow:hidden;font:600 16px system-ui,sans-serif;color:#eee;-webkit-user-select:none;user-select:none}canvas{position:fixed;inset:0;width:100%;height:100%;display:block}#b{position:fixed;left:0;right:0;top:12px;display:flex;gap:8px;justify-content:center;flex-wrap:wrap;transition:opacity .3s}#b button{background:rgba(20,16,40,.88);color:#eee;border:1px solid #6a5a9a;border-radius:8px;padding:9px 14px;font:inherit;cursor:pointer}#b button:hover{background:#46388a}body.q{cursor:none}body.q #b{opacity:0;pointer-events:none}';
    d.head.append(st);const c=d.createElement('canvas'),b=d.createElement('div'),m=d.createElement('button'),f=d.createElement('button'),x=d.createElement('button');b.id='b';d.body.replaceChildren(c,b);b.append(m,f,x);x.textContent='Close';x.onclick=()=>S2.close();S2.far=false;S2.cv=c;S2.g=c.getContext('2d',{alpha:false});S2.t=0;
    const lab=()=>{m.textContent=S2.MODES[S2.mode()]};lab();m.title='What this window shows';f.textContent='Full screen';
    const full=()=>{if(d.fullscreenElement)d.exitFullscreen();else d.documentElement.requestFullscreen().catch(()=>{})};
    m.onclick=()=>{const k=Object.keys(S2.MODES);OPT.s2=k[(k.indexOf(S2.mode())+1)%k.length];optSave();lab();S2.t=0};f.onclick=full;c.ondblclick=full;
    let h=0;const wake=()=>{d.body.classList.remove('q');clearTimeout(h);h=setTimeout(()=>d.body.classList.add('q'),2500)};d.addEventListener('mousemove',wake);wake();
    for(const e of [m,f,x])e.addEventListener('mousedown',e=>e.preventDefault());
    // the keys work the table from this window too: after a click here it has the keyboard
    for(const n of ['keydown','keyup'])w.addEventListener(n,e=>{if(/^F\d/.test(e.code))return;if(e.code==='Escape'){if(n==='keydown'&&!d.fullscreenElement)S2.close();return}e.preventDefault();window.dispatchEvent(new KeyboardEvent(n,{key:e.key,code:e.code,location:e.location,repeat:e.repeat,shiftKey:e.shiftKey,ctrlKey:e.ctrlKey,altKey:e.altKey,metaKey:e.metaKey,modifierCapsLock:false,cancelable:true}))});
    w.addEventListener('blur',()=>keysUp());w.addEventListener('pagehide',()=>setTimeout(()=>{if(S2.w===w&&w.closed){S2.w=S2.cv=S2.g=null}S2.label()},300))},
  prog(){if(S2.pr)return S2.pr;const mkS=(k,t)=>{const h=gl.createShader(k);gl.shaderSource(h,'#version 300 es\nprecision highp float;'+t);gl.compileShader(h);return h},p=gl.createProgram();
    gl.attachShader(p,mkS(gl.VERTEX_SHADER,'uniform vec2 c;out vec2 u;void main(){vec2 q=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);u=c+q*(1.-2.*c);gl_Position=vec4(q*2.-1.,0.,1.);}'));
    gl.attachShader(p,mkS(gl.FRAGMENT_SHADER,'uniform sampler2D t;in vec2 u;out vec4 o;void main(){o=vec4(texture(t,u).rgb,1.);}'));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))console.log('second screen: '+gl.getProgramInfoLog(p));
    return S2.pr={p,t:gl.getUniformLocation(p,'t'),c:gl.getUniformLocation(p,'c'),v:gl.createVertexArray()}},
  // the other screen was unplugged: its window now lies over the game, perhaps in full screen with nothing to move it by, so it closes
  look(){const w=S2.w;if(!w||w.closed)return;let same=true;try{const a=w.screen,b=window.screen;same=a.availLeft===b.availLeft&&a.availTop===b.availTop&&a.width===b.width&&a.height===b.height}catch(_){}
    const ext=window.screen.isExtended;if(!same||ext===true){S2.far=true;return}if(S2.far&&(ext===false||document.hidden)){S2.close();toast('The second screen is gone, so its window was closed',6000)}},
  close(){const w=S2.w;S2.w=S2.cv=S2.g=null;if(w&&!w.closed)w.close();S2.label()},
  // the places: x, y from the bottom left corner
  places(W,H){const m=S2.mode(),B=TABLE.board,bb=MESH.bb,bk=B?Math.min(0.41/B.w,0.17/B.h):0,da=B?(B.w*bk+0.004)/(B.h*bk+0.004):4,ga=bb.hx*2/bb.bgH,fit=(a,x,y,w,h)=>{const q=Math.min(w,h*a);return [Math.round(x+(w-q)/2),Math.round(y+(h-q/a)/2),Math.round(q),Math.round(q/a)]};
    if(m==='glass')return {g:fit(ga,0,0,W,H)};if(m==='score')return {d:fit(da,W*0.02,H*0.02,W*0.96,H*0.96)};
    const p=Math.round(Math.min(W,H)*0.015),dh=Math.min(H*0.3,(W-2*p)/da),dw=dh*da;return {d:[Math.round((W-dw)/2),p,Math.round(dw),Math.round(dh)],g:fit(ga,0,dh+2*p,W,H-dh-2*p)}},
  // a window that was reloaded or shows an error page is no longer ours to look into (the browser then throws at every touch, which stopped the game's own picture)
  ok(){try{return S2.w.document===S2.cv.ownerDocument&&S2.cv.isConnected}catch(_){return false}},
  draw(now){if(!S2.w)return;if(S2.w.closed||!S2.ok()){S2.close();return}if(now-S2.t<30||!MESH.bb||!MESH.bg||!S2.g||S2.w.document.hidden)return;S2.t=now;
    const r=S2.w.devicePixelRatio||1,PW=Math.round(S2.w.innerWidth*r),PH=Math.round(S2.w.innerHeight*r);if(PW<40||PH<40)return;const k=Math.min(1,cv.width/PW,cv.height/PH),W=Math.round(PW*k),H=Math.round(PH*k),L=S2.places(W,H);
    if(S2.cv.width!==W||S2.cv.height!==H){S2.cv.width=W;S2.cv.height=H}
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.disable(gl.SCISSOR_TEST);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.depthMask(true);gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    if(L.g){const t=pupTex(),q=t===TX.bg?18/1400:0,[x,y,w,h]=L.g;  /* the picture as it is, without the thin frame drawn round it */
      gl.viewport(x,y,w,h);gl.disable(gl.DEPTH_TEST);const p=S2.prog();gl.useProgram(p.p);gl.uniform1i(p.t,0);gl.uniform2f(p.c,q,q*MESH.bb.hx*2/MESH.bb.bgH);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.bindVertexArray(p.v);gl.drawArrays(gl.TRIANGLES,0,3);gl.bindVertexArray(null);ST.tex=null}
    gl.useProgram(P.p);ST.mode=ST.on=-1;ST.tex=ST.uv=null;ST.id=false;gl.uniform1i(U.uTex,0);if(L.d)scoreBox(...L.d);
    gl.uniform3f(U.uTint,1,1,1);gl.enable(gl.DEPTH_TEST);gl.viewport(0,0,cv.width,cv.height);
    try{S2.g.drawImage(cv,0,cv.height-H,W,H,0,0,W,H)}catch(_){}}};
$('bScr2').onclick=()=>{if(S2.on)S2.close();else S2.open()};S2.label();
if(isTouch&&!matchMedia('(pointer:fine)').matches||/Quest|OculusBrowser|Mobile/i.test(navigator.userAgent))$('bScr2').hidden=true;
setInterval(()=>S2.look(),700);
addEventListener('pagehide',()=>{if(S2.w&&!S2.w.closed)S2.w.close()});
