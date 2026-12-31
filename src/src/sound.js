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
    if(TABLE.ownSnd)tsndPreload();
  },
  pan(){const p=this.ac.createPanner();p.panningModel='HRTF';p.distanceModel='inverse';p.refDistance=0.6;p.rolloffFactor=0.5;return p},
  setPos(p,tp){const w=M4.pt(TW,tp);if(p.positionX){p.positionX.value=w[0];p.positionY.value=w[1];p.positionZ.value=w[2]}else p.setPosition(w[0],w[1],w[2])},
  listener(m){if(!this.ac)return;const L=this.ac.listener,p=[m[12],m[13],m[14]],f=[-m[8],-m[9],-m[10]],u=[m[4],m[5],m[6]];
    if(L.positionX){L.positionX.value=p[0];L.positionY.value=p[1];L.positionZ.value=p[2];L.forwardX.value=f[0];L.forwardY.value=f[1];L.forwardZ.value=f[2];L.upX.value=u[0];L.upY.value=u[1];L.upZ.value=u[2]}
    else{L.setPosition(...p);L.setOrientation(...f,...u)}},
  update(){if(!this.ac||!this.roll)return;if(TABLE.ownSnd&&SCR.on){this.roll.g.gain.setTargetAtTime(0,this.ac.currentTime,0.05);return}let sp=0,ball=balls[0];for(const b of balls)if(b.live&&!b.cap){const v=b.ramp?Math.abs(b.ramp.v)*1.3:Math.hypot(b.vx,b.vy);if(v>sp){sp=v;ball=b}}const t=this.ac.currentTime;
    this.roll.g.gain.setTargetAtTime(Math.min(0.55,sp*0.28),t,0.03);this.roll.f.frequency.setTargetAtTime(120+sp*380,t,0.03);this.setPos(this.roll.p,[ball.x,ball.y,0])},
  play(kind,tp,vol){
    if(!this.ac||!PREF.sound)return;if(TABLE.ownSnd&&SCR.on&&kind!=='nudge')return;vol=vol===undefined?1:vol;const ac=this.ac,t=ac.currentTime,p=this.pan();this.setPos(p,tp);p.connect(this.sfx);
    const out=ac.createGain();out.gain.value=Math.min(1.2,vol);out.connect(p);
    const noise=(f,q,dur,g,type,delay)=>{const s=ac.createBufferSource();s.buffer=this.nz;const fl=ac.createBiquadFilter();fl.type=type||'bandpass';fl.frequency.value=f;fl.Q.value=q;
      const e=ac.createGain(),t0=t+(delay||0);e.gain.setValueAtTime(0.0001,t);e.gain.setValueAtTime(g,t0);e.gain.exponentialRampToValueAtTime(0.0005,t0+dur);s.connect(fl);fl.connect(e);e.connect(out);s.start(t,Math.random()*1.5);s.stop(t0+dur+0.05)};
    const tone=(f0,f1,dur,g,type,delay)=>{const o=ac.createOscillator();o.type=type||'sine';const t0=t+(delay||0);o.frequency.setValueAtTime(f0,t0);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t0+dur);
      const e=ac.createGain();e.gain.setValueAtTime(0.0001,t);e.gain.setValueAtTime(g,t0);e.gain.exponentialRampToValueAtTime(0.0005,t0+dur);o.connect(e);e.connect(out);o.start(t);o.stop(t0+dur+0.05)};
    const bell=(f,g,dur,delay)=>{tone(f,f,dur,g,'sine',delay);tone(f*2.76,f*2.76,dur*0.5,g*0.35,'sine',delay);tone(f*5.4,f*5.4,dur*0.25,g*0.15,'sine',delay)};
    switch(kind){
      case 'flip':tone(110,45,0.07,0.9);noise(1800,1.2,0.03,0.5);noise(400,1,0.05,0.4);break;
      case 'flipdown':tone(80,40,0.05,0.35);noise(900,1,0.03,0.2);break;
      case 'bumper':tone(150,55,0.09,0.9);noise(700,1.5,0.08,0.9);tone(1300,1100,0.05,0.12,'square');noise(3000,2,0.04,0.3);break;
      case 'sling':tone(130,50,0.07,0.8);noise(1400,1.4,0.05,0.8);break;
      case 'rubber':noise(500,1,0.04,0.35*Math.min(1,vol));tone(180,90,0.04,0.25*Math.min(1,vol));break;
      case 'wood':noise(900,2,0.035,0.4*Math.min(1,vol));tone(260,180,0.04,0.3*Math.min(1,vol));break;
      case 'metal':tone(2300,2200,0.12,0.12*Math.min(1,vol));tone(3450,3400,0.08,0.07*Math.min(1,vol));noise(4000,3,0.02,0.2*Math.min(1,vol));break;
      case 'target':noise(3200,2,0.02,0.6);tone(950,700,0.03,0.3);noise(600,1,0.04,0.3);break;
      case 'roll':noise(5000,3,0.012,0.5,'highpass');tone(1600,1500,0.01,0.15,'square');break;
      case 'saucer':tone(90,50,0.12,0.7);noise(300,1,0.15,0.6);break;
      case 'kick':tone(140,50,0.1,1);noise(1000,1.3,0.06,0.9);break;
      case 'plunge':noise(1200,1,0.05,0.7);tone(200,80,0.06,0.5);break;
      case 'pull':noise(300,4,0.12,0.15,'bandpass');break;
      case 'drain':noise(250,0.8,0.35,0.6,'lowpass');tone(70,40,0.3,0.4);break;
      case 'chime1':bell(1318,0.25,0.9);break;case 'chime2':bell(988,0.28,1.1);break;case 'chime3':bell(659,0.32,1.4);break;
      case 'knock':tone(90,35,0.18,1.2);noise(500,0.8,0.12,1);break;
      case 'tilt':tone(120,118,0.5,0.4,'sawtooth');break;
      case 'clack':tone(2600,2400,0.03,0.25*Math.min(1,vol));noise(3500,2,0.02,0.4*Math.min(1,vol));break;
      case 'rampin':noise(1800,1.5,0.05,0.4);tone(700,500,0.04,0.2);break;
      case 'rampout':tone(1900,1800,0.15,0.12);noise(800,1,0.06,0.4);break;
      case 'plastic':noise(1400,2,0.04,0.35*Math.min(1,vol));tone(500,350,0.04,0.2*Math.min(1,vol));break;
      case 'nudge':tone(60,40,0.12,0.6);noise(200,1,0.1,0.5,'lowpass');break;
      case 'jack':[659,784,988,1318,1568].forEach((f,i)=>bell(f,0.22,0.8,i*0.08));break;
      case 'start':[523,659,784,1046].forEach((f,i)=>bell(f,0.22,0.9,i*0.11));break;
    }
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
  const pads=navigator.getGamepads?navigator.getGamepads():[];for(const p of pads){if(p&&p.vibrationActuator&&!XR.session)try{p.vibrationActuator.playEffect('dual-rumble',{duration:ms,strongMagnitude:s*0.6,weakMagnitude:s})}catch(_){}}
}
// no sound while the game stands still: when the page can't be seen (the browser stops drawing it then), and after P. Where it stopped it goes on. Not in a menu, where the volume is set by ear
const PAUSED={p:false,by:false};
function quiet(){return document.hidden&&!XR.session||PAUSED.p&&G.paused}
function quietTick(){const ac=SND.ac;if(!ac)return;{const m=TSND.mus,a=m&&m.src.a;if(a)if(quiet()){if(!a.paused){m.held=true;a.pause()}}else if(m.held){m.held=false;a.play().catch(()=>{})}}for(const set of TSND.inst.values())for(const i of set){const a=i.src.a;if(a)if(quiet()){if(!a.paused){i.held=true;a.pause()}}else if(i.held){i.held=false;a.play().catch(()=>{})}}if(quiet()){if(ac.state==='running'){PAUSED.by=true;ac.suspend().catch(()=>{})}}else if(PAUSED.by){PAUSED.by=false;if(ac.state!=='running')ac.resume().catch(()=>{})}if(!G.paused)PAUSED.p=false}
addEventListener('visibilitychange',quietTick);setInterval(quietTick,250);
