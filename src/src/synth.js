// ---------------------------------------------------------------- the game's own sounds, made from tones and noise
// ac: the sound system to play on, nz: two seconds of noise, out: where it goes. The table editor uses it too, to put these sounds into a .vpx
function synth(ac,nz,out,kind,vol){const t=ac.currentTime;
  const noise=(f,q,dur,g,type,delay)=>{const s=ac.createBufferSource();s.buffer=nz;const fl=ac.createBiquadFilter();fl.type=type||'bandpass';fl.frequency.value=f;fl.Q.value=q;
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
}
