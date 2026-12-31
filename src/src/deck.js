// ---------------------------------------------------------------- Options, Steam Deck: whether the game sees its controls, how to set it up, and what every button does
// In Gaming Mode Steam shows its controls to the browser as an Xbox pad (28de:11ff); without Steam they come as they are (28de:1205, the order of Linux' own hid-steam driver), back buttons included
const DECK={re:/28de.*(11ff|1205)/i,t:0,CMD:'flatpak --user override --filesystem=/run/udev:ro com.google.Chrome',
  pad(){for(const p of navigator.getGamepads?navigator.getGamepads():[])if(p&&p.connected&&DECK.re.test(p.id||''))return p;return null},
  linux:/Linux/.test(navigator.userAgent)&&!/Android|Quest|OculusBrowser/.test(navigator.userAgent),
  url(){return !SITE||/^http/.test(location.protocol)&&!/^(localhost|127\.|\[::1)/.test(location.host)?location.origin+location.pathname:SITE.replace(/\/$/,'')+'/VisualPinballJS.html'},
  show(on){clearInterval(DECK.t);$('deck').hidden=!on;if(!on)return;DECK.draw();DECK.t=setInterval(DECK.state,300)},
  state(){const p=DECK.pad(),any=p||[...(navigator.getGamepads?navigator.getGamepads():[])].find(q=>q&&q.connected),e=$('dkS'),t=p?'The game sees the Steam Deck\'s controls. You are ready to play.':any?'The game sees a controller, but it is not the Steam Deck\'s own.':'No controls seen yet. Press A. If nothing changes here, Steam is using them as a mouse and keyboard: see below.';if(e.textContent!==t){e.textContent=t;e.className=p?'ok':''}},
  draw(){DECK.state();const s=OPT.padFlip==='shoulder',R=[[s?'L1 / R1':'L2 / R2','flippers'],[s?'L2 / R2':'L1 / R1','nudge from that side'],['A (hold)','plunger'],['B','nudge forward'],['☰ (right small button)','coin and start'],['⧉ (left small button)','options and menu'],['Y / X','next view, the view before'],['Sticks','fly the camera; click the left one to put the view back'],['Click the right stick','rescue a stuck ball'],['D-pad up','ball tracking']];
    $('dkF').textContent='Flippers: '+(s?'L1 / R1':'L2 / R2');$('dkT').replaceChildren(...R.map(([a,b])=>{const r=document.createElement('tr'),x=document.createElement('td'),y=document.createElement('td'),k=document.createElement('kbd');k.textContent=a;x.append(k);y.textContent=b;r.append(x,y);return r}));$('dkM').textContent='Triggers as mouse buttons: '+(OPT.mflip?'on':'off');$('dkC').textContent=DECK.CMD;$('dkU').textContent='--kiosk "'+DECK.url()+'"'}};
$('bDeck').onclick=()=>{optsShow(false);DECK.show(true)};$('dkX').onclick=()=>DECK.show(false);$('dkF').onclick=()=>{OPT.padFlip=OPT.padFlip==='shoulder'?'trigger':'shoulder';optSave();DECK.draw()};
$('dkM').onclick=()=>{OPT.mflip=!OPT.mflip;optSave();DECK.draw()};
// mouse buttons as flippers: in Steam's desktop layout the Deck's right trigger is the left button and its left trigger the right one
cv.addEventListener('mousedown',e=>{if(!OPT.mflip||e.button===1||XR.session||document.body.classList.contains('bytouch'))return;e.preventDefault();SND.init();const c=e.button===2?'KeyZ':'Slash';KEYM.down.set('mouse'+e.button,c);keyDown(c,{})});addEventListener('mouseup',e=>keyLift('mouse'+e.button));
$('dkC1').onclick=()=>copyText(DECK.CMD);$('dkC2').onclick=()=>copyText($('dkU').textContent);$('dkK').onclick=()=>{DECK.show(false);KEYM.show(true)};
$('deck').addEventListener('mousedown',e=>{if(e.target.closest('button'))e.preventDefault()});
addEventListener('keydown',e=>{if(!$('deck').hidden&&e.key==='Escape')DECK.show(false)});
$('bDeck').hidden=!DECK.linux;addEventListener('gamepadconnected',e=>{if(DECK.re.test(e.gamepad.id||''))$('bDeck').hidden=false});
