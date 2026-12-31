// ---------------------------------------------------------------- Options, Choose keys: a key or controller button of the player's own for each thing the game does
// Every action has a key the game always knew ("code", what the rest of the game works with); a chosen key stands in for it. The usual keys go on working, unless one of them was given another job.
const KEYM={ask:null,down:new Map(),on:{},
  A:[['l','Left flipper','KeyZ',['ShiftLeft','KeyZ','ArrowLeft']],['r','Right flipper','Slash',['ShiftRight','Slash','ArrowRight']],['pl','Plunger (hold)','Enter',['Enter','ArrowDown','NumpadEnter']],['coin','Coin','Digit5',['Digit5']],['start','Start','Digit1',['Digit1']],
    ['nl','Nudge from the left','KeyA',['KeyA']],['nc','Nudge forward','Space',['Space']],['nr','Nudge from the right','KeyD',['KeyD']],['ml','Left MagnaSave','ControlLeft',['ControlLeft']],['mr','Right MagnaSave','ControlRight',['ControlRight']],
    ['view','Next view','KeyC',['KeyC']],['ball','Rescue ball','KeyB',['KeyB']],['pause','Pause','KeyP',['KeyP']]],
  // the pad's own buttons, for the list (buttons of a standard pad)
  P:{l:'left trigger',r:'right trigger',pl:'A',start:'Start',nl:'left shoulder',nr:'right shoulder',nc:'B',view:'Y',ball:'right stick click'},
  code(id){return KEYM.A.find(a=>a[0]===id)[2]},
  own(c){const k=OPT.keys;return k&&Object.hasOwn(k,c)?KEYM.code(k[c]):''},
  pads(){return OPT.padKeys||{}},
  // a player's own controller buttons work the same way as keys; the pad's usual job for that button is off
  pad(i,on){const id='pad'+i,was=!!KEYM.on[i];if(was===on)return;KEYM.on[i]=on;const c=KEYM.code(KEYM.pads()[i]);if(on){KEYM.down.set(id,c);keyDown(c,{})}else keyLift(id)},
  names:{ShiftLeft:'Left Shift',ShiftRight:'Right Shift',ControlLeft:'Left Ctrl',ControlRight:'Right Ctrl',AltLeft:'Left Alt',AltRight:'Right Alt',ArrowLeft:'←',ArrowRight:'→',ArrowUp:'↑',ArrowDown:'↓',Slash:'/',Backslash:'\\',Period:'.',Comma:',',Semicolon:';',Quote:"'",BracketLeft:'[',BracketRight:']',Minus:'-',Equal:'=',Backquote:'`',IntlBackslash:'< >',CapsLock:'Caps Lock',NumpadEnter:'Numpad Enter',NumpadAdd:'Numpad +',NumpadSubtract:'Numpad -',NumpadMultiply:'Numpad *',NumpadDivide:'Numpad /',NumpadDecimal:'Numpad .',PageUp:'Page Up',PageDown:'Page Down'},
  name(c){return KEYM.names[c]||c.replace(/^Key|^Digit/,'').replace(/^Numpad(\d)$/,'Numpad $1')},
  // the keys an action has now: the chosen one first
  list(id){const K=OPT.keys||{},a=KEYM.A.find(a=>a[0]===id);return [...Object.keys(K).filter(c=>K[c]===id),...a[3].filter(c=>!Object.hasOwn(K,c))]},
  set(id,c,pad){const F=pad?'padKeys':'keys',K=OPT[F]={...(OPT[F]||{})},a=KEYM.A.find(a=>a[0]===id);for(const k in K)if(K[k]===id)delete K[k];const lost=K[c]||(pad?'':(KEYM.A.find(q=>q[0]!==id&&q[3].includes(c))||[])[0]);delete K[c];if(pad||!a[3].includes(c))K[c]=id;optSave();
    const n=pad?'Controller button '+c:KEYM.name(c);$('kyN').textContent=n+' is now: '+a[1]+(lost&&lost!==id?'. It no longer does: '+KEYM.A.find(q=>q[0]===lost)[1]:'')},
  stop(){KEYM.ask=null;KEYM.draw()},
  draw(){const R=$('kyR');R.replaceChildren();const P=KEYM.pads();for(const [id,t] of KEYM.A){const r=document.createElement('div');r.className='r';const n=document.createElement('div');n.className='n';n.textContent=t;const s=document.createElement('small'),L=KEYM.list(id),pb=Object.keys(P).filter(i=>P[i]===id);
      s.textContent=(L.length?L.map(KEYM.name).join('  ·  '):'no key')+(pb.length?'  ·  controller button '+pb[0]:'');if(!L.length&&!pb.length)s.style.color='#ff8f8f';n.append(s);
      const b=document.createElement('button');b.dataset.id=id;const ask=KEYM.ask&&KEYM.ask.id===id;b.textContent=ask?'Press a key…':'Change';if(ask)b.classList.add('ask');b.onclick=()=>{if(ask){KEYM.stop();return}KEYM.ask={id,t:performance.now(),held:null};$('kyN').textContent=t+': press the key you want, or a controller button. Escape: leave it as it is';KEYM.draw()};r.append(n,b);R.append(r)}},
  show(on){KEYM.ask=null;$('keys').hidden=!on;if(on){$('kyN').textContent='';KEYM.draw()}},
  // while it asks, the first button pressed after they were all let go is the one (the A button that chose Change is still down)
  padAsk(b){const q=KEYM.ask,D=[];for(let i=0;i<32;i++)if(b(i))D.push(i);if(!q.held){if(!D.length&&performance.now()-q.t>200)q.held=true;return}if(!D.length)return;KEYM.on={};KEYM.on[D[0]]=true;KEYM.set(q.id,D[0],true);KEYM.stop();KEYM.eat=performance.now()}};
$('bKeys').onclick=()=>{optsShow(false);KEYM.show(true)};$('kyX').onclick=()=>KEYM.show(false);
$('kyD').onclick=()=>{delete OPT.keys;delete OPT.padKeys;optSave();KEYM.ask=null;KEYM.draw();$('kyN').textContent='The usual keys and buttons are back'};
$('keys').addEventListener('mousedown',e=>{if(e.target.closest('button'))e.preventDefault()});
for(const n of ['keydown','keyup'])addEventListener(n,e=>{if($('keys').hidden)return;const q=KEYM.ask;
  if(q){e.preventDefault();e.stopImmediatePropagation();if(n==='keyup'||e.repeat)return;if(e.code==='Escape'){KEYM.stop();$('kyN').textContent='';return}
    if(!e.code||/^(F\d+|Meta.*|OS.*|ContextMenu|Unidentified)$/.test(e.code)){$('kyN').textContent='That key belongs to the computer or the browser: choose another';return}KEYM.set(q.id,e.code);KEYM.stop();KEYM.eat2=e.code;return}
  if(e.code==='Tab'||['Enter','Space'].includes(e.code)&&e.target instanceof Element&&e.target.closest('#keys button')&&KEYM.eat2!==e.code){e.stopImmediatePropagation();return}
  if(n==='keyup'&&KEYM.eat2===e.code)KEYM.eat2=null;if(n==='keydown'&&e.key==='Escape')KEYM.show(false);e.stopImmediatePropagation();e.preventDefault()},true);  /* choosing keys must not work the table */
const keyOf=id=>{const c=KEYM.list(id)[0];return c?KEYM.name(c):'its button'};
