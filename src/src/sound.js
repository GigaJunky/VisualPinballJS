// ---------------------------------------------------------------- sound (all synthesised)
const SND={ac:null,out:null,nz:null,roll:null,
  init(){
    if(this.ac){if(this.ac.state==='suspended'&&!quiet())this.ac.resume();return}
    const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
    const ac=this.ac=new AC(),comp=ac.createDynamicsCompressor(),g=this.out=ac.createGain();g.gain.value=PREF.sound?0.9:0;g.connect(comp);comp.connect(ac.destination);
    this.sfx=ac.createGain();this.mus=ac.createGain();this.sfx.connect(g);this.mus.connect(g);volSet();  /* two ways in: sounds and music, each with its own volume */
    const b=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;this.nz=b;
    const src=ac.createBufferSource();src.buffer=b;src.loop=true;const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=300;f.Q.value=0.7;
    const f2=ac.createBiquadFilter();f2.type='highpass';f2.frequency.value=60;const rg=ac.createGain();rg.gain.value=0;const p=this.pan();
    src.connect(f);f.connect(f2);f2.connect(rg);rg.connect(p);p.connect(this.sfx);src.start();this.roll={f,g:rg,p};
    tsndPreload();
  },
  pan(){const p=this.ac.createPanner();p.panningModel='HRTF';p.distanceModel='inverse';p.refDistance=0.6;p.rolloffFactor=0.5;return p},
  setPos(p,tp){const w=M4.pt(TW,tp);if(p.positionX){p.positionX.value=w[0];p.positionY.value=w[1];p.positionZ.value=w[2]}else p.setPosition(w[0],w[1],w[2])},
  listener(m){if(!this.ac)return;const L=this.ac.listener,p=[m[12],m[13],m[14]],f=[-m[8],-m[9],-m[10]],u=[m[4],m[5],m[6]];
    if(L.positionX){L.positionX.value=p[0];L.positionY.value=p[1];L.positionZ.value=p[2];L.forwardX.value=f[0];L.forwardY.value=f[1];L.forwardZ.value=f[2];L.upX.value=u[0];L.upY.value=u[1];L.upZ.value=u[2]}
    else{L.setPosition(...p);L.setOrientation(...f,...u)}},
  update(){if(!this.ac||!this.roll)return;if(TABLE.ownSnd&&SCR.on){this.roll.g.gain.setTargetAtTime(0,this.ac.currentTime,0.05);return}let sp=0,ball=balls[0];for(const b of balls)if(b.live&&!b.cap){const v=b.ramp?Math.abs(b.ramp.v)*1.3:Math.hypot(b.vx,b.vy);if(v>sp){sp=v;ball=b}}const t=this.ac.currentTime;
    this.roll.g.gain.setTargetAtTime(Math.min(0.55,sp*0.28),t,0.03);this.roll.f.frequency.setTargetAtTime(120+sp*380,t,0.03);this.setPos(this.roll.p,[ball.x,ball.y,0])},
  play(kind,tp,vol,own){
    if(!this.ac||!PREF.sound)return;if(TABLE.ownSnd&&SCR.on&&kind!=='nudge'&&!own)return;vol=vol===undefined?1:vol;const ac=this.ac,t=ac.currentTime,p=this.pan();this.setPos(p,tp);p.connect(this.sfx);
    const out=ac.createGain();out.gain.value=Math.min(1.2,vol);out.connect(p);
    synth(ac,this.nz,out,kind,vol);
    setTimeout(()=>{try{p.disconnect()}catch(_){}},3000);
  }
};
// the two volumes, 0 to 1.5 (PREF.volS, PREF.volM): squared, as the ear hears it, and gliding so a moving slider doesn't crackle
const VOLS=[['volS','Sounds'],['volM','Music']],volOf=k=>PREF[k]===undefined?1:PREF[k];
function volSet(k,v){if(k)PREF[k]=clamp(Math.round(v*20)/20,0,1.5);
  if(SND.sfx){const t=SND.ac.currentTime;SND.sfx.gain.setTargetAtTime(volOf('volS')**2,t,0.03);SND.mus.gain.setTargetAtTime(volOf('volM')**2,t,0.03)}
  for(const [q] of VOLS){const e=$(q);if(!e)continue;const p=Math.round(volOf(q)*100);if(+e.value!==p)e.value=p;$(q+'T').textContent=p+'%'}}
for(const [q] of VOLS){const e=$(q);e.oninput=()=>{SND.init();volSet(q,e.value/100)};e.onchange=()=>{savePref();if(q==='volS')SND.play('bumper',[W/2,L/2,0],0.8)};e.onpointerup=()=>setTimeout(()=>e.blur(),0);
  for(const n of ['keydown','keyup'])e.addEventListener(n,ev=>{if(/^(Arrow|Home|End|Page)/.test(ev.key))ev.stopPropagation()})}  /* the arrow keys move the slider then, not the flippers */
volSet();
function setSound(on){PREF.sound=on;savePref();$('bSnd').textContent=on?'Sound on':'Sound off';if(SND.out)SND.out.gain.value=on?0.9:0}

// ---------------------------------------------------------------- haptics
function haptic(side,s,ms){
  if(XR.session)for(const src of XR.session.inputSources){if(src.handedness!==side||!src.gamepad)continue;const h=src.gamepad.hapticActuators&&src.gamepad.hapticActuators[0];
    if(h)try{h.pulse(s,ms)}catch(_){}}
  for(const p of pads()){if(p&&p.vibrationActuator&&!XR.session)try{p.vibrationActuator.playEffect('dual-rumble',{duration:ms,strongMagnitude:s*0.6,weakMagnitude:s})}catch(_){}}
}
// no sound while the game stands still: when the page can't be seen (the browser stops drawing it then), and after P. Where it stopped it goes on. Not in a menu, where the volume is set by ear
const PAUSED={p:false,by:false};
function quiet(){return document.hidden&&!XR.session||PAUSED.p&&G.paused}
function quietTick(){const ac=SND.ac;if(!ac)return;{const m=TSND.mus,a=m&&m.src.a;if(a)if(quiet()){if(!a.paused){m.held=true;a.pause()}}else if(m.held){m.held=false;a.play().catch(()=>{})}}for(const set of TSND.inst.values())for(const i of set){const a=i.src.a;if(a)if(quiet()){if(!a.paused){i.held=true;a.pause()}}else if(i.held){i.held=false;a.play().catch(()=>{})}}if(quiet()){if(ac.state==='running'){PAUSED.by=true;ac.suspend().catch(()=>{})}}else if(PAUSED.by){PAUSED.by=false;if(ac.state!=='running')ac.resume().catch(()=>{})}if(!G.paused)PAUSED.p=false}
addEventListener('visibilitychange',quietTick);setInterval(quietTick,250);
