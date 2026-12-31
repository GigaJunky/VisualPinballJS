// ---------------------------------------------------------------- the ROM machine on a processor core of its own
// The Quest and phones have several slow cores: with the machine in a worker, the picture and the ball no longer wait for it. (VPinMAME runs its machine beside Visual Pinball in the same way.)
// On this side stands a mirror: the same kind of machine, never run. Switches go into it and on to the worker, in order with the time that passes between them, so a switch the ball touches for a moment is really pressed.
// Back come the coils, each change with its time, and the lamps, display, sound and saved settings as they are. The coils are played one frame behind, at the pace they came, so no short pulse is lost.
const CORE={mobile:/Quest|OculusBrowser|Android|Mobile|iPhone|iPad/i.test(navigator.userAgent),url:'',
  // heavy: a Stern S.A.M. machine. The older ones take so little time that a core of their own gained nothing on the Quest 3 (Twilight Zone, shared: 65 of 72 pictures a second)
  // The Quest 3's browser did not get one under auto (its own report, 0.9.302), most likely because it tells of fewer than four cores: it is not asked for the number
  use(heavy){const v=OPT.core||'auto';return typeof Worker!=='undefined'&&!CORE.bad&&(v==='own'||v==='auto'&&heavy&&CORE.mobile&&(/Quest|OculusBrowser/i.test(navigator.userAgent)||(navigator.hardwareConcurrency||4)>=4))},
  src:()=>`const E=(${ROMEMU_SRC})(),SND={ac:{state:''}},VPM={ff:false};let M=null,snd=null,got=null,last='',fN=-1,ramW=0,flag=0,px=new Uint8Array(4096);
VPM.sndNode=async(r,d,g)=>{got=g;postMessage({sn:1});return {post:m=>postMessage({sp:m}),disconnect(){postMessage({sx:1})}}};const T0=()=>performance.now();
${vpmSound}
onmessage=e=>{const d=e.data;try{
  if(d.make){const q=d.make;M=E[q.kind](...q.args);if(q.kind==='sam'){M.setSound({read:()=>0,ready:()=>0,write(){},sync(){},reset(){}})}else{snd=vpmSound({cpu:1,2:1,u18:1},q.dcs);M.setSound(snd)}M.ram.set(q.ram);flag=q.flag;for(const [n,v] of q.sw)M.setSw(n,v);M.reset();return}
  if(d.got!==undefined){if(got)got(d.got);return}
  if(!M)return;VPM.ff=d.ff;SND.ac.state=d.ac;const t=T0(),ev=[],A=d.ops;let cyc=0;
  for(let i=0;i<A.length;i++){const q=A[i];if(q[0]===0){M.run(q[1]);cyc+=q[1];const s=[M.sol,M.sol2,M.ext|0,M.aux|0,M.io[0xe6],M.io[0xeb],flag?M.ram[flag]:0],k=s.join();if(k!==last){last=k;ev.push([q[2],s])}}else if(q[0]===1)M.setSw(q[1],q[2]);else if(q[0]===2)M.reset();else if(snd)snd.start()}
  const o={cyc,ev,ms:0,w0:d.w0,lamps:M.lamps.slice(),gi:Array.from(M.gi)},tr=[];if(M.lampV)o.lv=M.lampV.slice();
  if(M.frameNo!==fN){fN=M.frameNo;o.fn=fN;o.pal=M.palN;if(M.seg)o.seg=M.seg.slice();M.pixels(px);o.px=px.slice();tr.push(o.px.buffer)}
  if(M.pcm){if(!d.quiet&&M.pcm.length){o.pcm=Int32Array.from(M.pcm);o.vol=M.st().vol;tr.push(o.pcm.buffer)}M.pcm.length=0}
  if((ramW+=cyc)>4e6||d.ram){ramW=0;o.ram=M.ram.slice();tr.push(o.ram.buffer)}
  o.ms=T0()-t;postMessage(o,tr)}catch(x){postMessage({err:String(x&&x.stack||x).slice(0,400)})}};`,
  // kind, args: which machine and what it is made of; dcs: its sound board; flag: the place in its memory that says the flippers are live
  make(kind,args,sndRoms,dcs,flag){
    const [rom,o]=args,m=ROMEMU[kind](kind==='sam'?new Uint8Array(0):rom,o),w=new Worker(CORE.url||(CORE.url=URL.createObjectURL(new Blob([CORE.src()],{type:'text/javascript'}))));
    let ops=[],queued=false,out=0,W=0,w0=0,made=false,EV=[],D=0.016,node=null,making=false,over=false,vol=[1,1],quiet=false,px=new Uint8Array(4096),pre=[];const set0=m.setSw;
    const st=m.stat={ms:0,sec:0,skip:0,late:0,n:0};m.remote=true;m.pcm=m.pcm?[]:undefined;m.st=()=>({vol});m.clock=()=>W;
    const flush=()=>{queued=false;if(over||!made||!ops.length)return;w.postMessage({ops,w0,ff:VPM.ff,ac:SND.ac?SND.ac.state:'',quiet});ops=[];w0=W},add=q=>{ops.push(q);if(!queued){queued=true;queueMicrotask(flush)}};
    m.setSw=(n,v)=>{set0(n,v);if(made)add([1,n,!!v]);else pre.push([n,!!v]);if(m.onSw)m.onSw(n,!!v)};
    m.reset=()=>{if(!made){made=true;w0=W;w.postMessage({make:{kind,args,dcs,flag,ram:m.ram.slice(),sw:pre}});return}add([2])};
    // gives back whether the time was handed on: a worker that is far behind gets none, so the machine slows down in place of answering later and later
    m.run=(n,k,dt)=>{W+=dt;quiet=k>1;let g=EV.length;while(EV.length&&(EV[0][0]+D<=W||EV.length>40)){const s=EV.shift()[1];m.sol=s[0];m.sol2=s[1];m.ext=s[2];m.aux=s[3];m.io[0xe6]=s[4];m.io[0xeb]=s[5];if(flag)m.ram[flag]=s[6];if(g-EV.length>=1&&EV.length<=40)break}
      if(out>2e6*0.11*k){st.skip+=dt;return false}out+=n;add([0,n,W]);return true};
    m.startSound=()=>add([3]);m.pixels=x=>{x.set(px);return x};m.stop=()=>{over=true;w.terminate();if(node){node.disconnect();node=null}};
    w.onmessage=async e=>{const d=e.data;if(over)return;
      if(d.sp){if(node)node.post(d.sp);else if(making&&making.q)making.q.push(d.sp);return}
      if(d.sn){making={q:[]};try{const n=await VPM.sndNode(sndRoms,dcs,v=>{if(!over)w.postMessage({got:v})});if(over){if(n)n.disconnect();return}node=n;for(const p of making.q)n.post(p)}catch(x){console.log('machine sound: '+x.message)}making=null;return}
      if(d.sx){if(node){node.disconnect();node=null}return}
      if(d.err){console.log('machine on its own core: '+d.err);if(!CORE.bad){CORE.bad=true;toast('The machine stopped. Open the table again: it then runs the usual way',8000)}return}
      out-=d.cyc;st.n++;st.ms+=d.ms;st.sec+=d.cyc/2e6;const late=W-d.w0;st.late=st.late*0.95+late*0.05;D=clamp(Math.max(late,D-0.0006),0.004,0.12);for(const v of d.ev)EV.push(v);
      m.lamps.set(d.lamps);for(let i=0;i<d.gi.length;i++)m.gi[i]=d.gi[i];if(d.lv)m.lampV.set(d.lv);if(d.fn!==undefined){m.frameNo=d.fn;if(d.pal!==undefined)m.palN=d.pal;if(d.seg)m.seg.set(d.seg);px=d.px}
      if(d.pcm){vol=d.vol;const p=m.pcm;if(p.length>40000)p.length=0;for(let i=0;i<d.pcm.length;i++)p.push(d.pcm[i])}
      if(d.ram){const f=flag?m.ram[flag]:0;m.ram.set(d.ram);if(flag)m.ram[flag]=f}};
    w.onerror=e=>{console.log('machine on its own core: '+(e.message||'it did not start'));if(!CORE.bad){CORE.bad=true;toast('The machine did not start on its own core. Open the table again: it then runs the usual way',8000)}};
    return m}};
{const l=()=>{$('bCore').textContent='ROM machine: '+{auto:'auto',own:'own core',shared:'shared'}[OPT.core||'auto']};l();$('bCore').onclick=()=>{const k=['auto','own','shared'];OPT.core=k[(k.indexOf(OPT.core||'auto')+1)%3];optSave();l();if(SCR.vpm)toast('This counts from the next time a table is opened',4000)}}
