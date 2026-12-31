// ---------------------------------------------------------------- the menus with a gamepad
// Share (Back, Select, View) opens the options, with the menu buttons above them; the D-pad or left stick moves, A (cross) chooses, B (circle) goes back.
// The game waits meanwhile, and the flippers and plunger rest. Y (triangle) and X (square) change the view at any time.
const PN={on:false,was:false,rel:false,el:null,key:'',box:null,root:null,dir:'',t:0,n:0,sony:false,last:{},opts:false};
function stepView(d){const n=VLIST.length;PREF.view=VLIST[(Math.max(0,VLIST.indexOf(PREF.view))+d+n)%n];savePref();toast(VIEWS[PREF.view]+' view')}
const pnShown=e=>{if(!e||e.hidden)return false;const r=e.getBoundingClientRect();return r.width>0&&r.height>0};
// the window on top, or null when none is open
function pnRoot(){for(const id of ['gfx','xrmsg','verp','need','ask','err','ngame','keys','deck','rep','how','store','help','tinfo'])if(pnShown($(id)))return $(id);if(PCHK.el)return PCHK.el;for(const id of ['tlist','opts','tpanel'])if(pnShown($(id)))return $(id);return null}
function pnItems(root){const L=[],add=(R,not)=>{for(const e of R.querySelectorAll('button,select,input[type=range],input[type=checkbox]'))if(!e.disabled&&!(not&&not.includes(e.id))&&pnShown(e)&&!L.includes(e))L.push(e)};add(root);if(root.id==='opts')add($('bar'),['bMenu','bOpts']);return L}
const pnKey=e=>e?e.id||e.textContent.trim().slice(0,60):'';
function pnMark(e){if(PN.el&&PN.el!==e)PN.el.classList.remove('pfoc');PN.el=e;PN.key=pnKey(e);if(!e)return;if(PN.root)PN.last[PN.root.id]=PN.key;e.classList.add('pfoc');e.scrollIntoView({block:'nearest',inline:'nearest'});if(e.onfocus)e.onfocus();PN.box=e.getBoundingClientRect()}
function pnFirst(root,L){const f=s=>{const e=root.querySelector(s);return e&&L.includes(e)?e:null};
  return (root.id==='opts'?f('#bQ'):root.id==='tlist'?f('.rows button.now')||f('.rows button'):root.id==='ask'?f('#asYes')||f('#asOk'):root.id==='store'||root.id==='how'?f('.rows button')||f('#hwB button'):null)||L[0]||null}
// the picked button may have been drawn anew (a list after a filter): the same one again, else the nearest to where it was
function pnKeep(root){const L=pnItems(root);if(PN.root!==root){PN.root=root;const k=root.id==='opts'&&PN.last.opts;pnMark(k&&L.find(q=>pnKey(q)===k)||pnFirst(root,L));return L}  /* the options open at what was picked there last */
  if(PN.el&&L.includes(PN.el))return L;let e=L.find(q=>PN.key&&pnKey(q)===PN.key);if(!e&&PN.box){let d=1e9;for(const q of L){const r=q.getBoundingClientRect(),s=Math.hypot(r.left-PN.box.left,(r.top-PN.box.top)*2);if(s<d){d=s;e=q}}}
  pnMark(e||L[0]||null);return L}
const pnScroller=root=>{let b=null,m=8;for(const e of [root,...root.querySelectorAll('div')]){const o=e.scrollHeight-e.clientHeight;if(o>m&&/auto|scroll/.test(getComputedStyle(e).overflowY)){m=o;b=e}}return b};
function pnMove(root,L,dir){const c=PN.el&&PN.el.getBoundingClientRect(),v=dir==='u'||dir==='d',s=dir==='u'||dir==='l'?-1:1;
  if(c&&!v&&PN.el.type==='range'){const e=PN.el,st=+e.dataset.step||+e.step||1;e.value=+e.value+s*st;for(const t of ['input','change'])e.dispatchEvent(new Event(t,{bubbles:true}));return}
  let best=null,bd=1e9;if(c)for(const e of L){if(e===PN.el)continue;const r=e.getBoundingClientRect(),ox=Math.max(0,Math.max(c.left,r.left)-Math.min(c.right,r.right)),oy=Math.max(0,Math.max(c.top,r.top)-Math.min(c.bottom,r.bottom));
    let d;if(v){const g=s>0?r.top-c.bottom:c.top-r.bottom;if(g<-6)continue;d=Math.max(0,g)+ox*0.6+Math.abs(r.left-c.left)*0.02}else{const g=s>0?r.left-c.right:c.left-r.right;if(g<-6||oy>0)continue;d=Math.max(0,g)}if(d<bd){bd=d;best=e}}
  const box=pnScroller(root),far=v&&box&&(!best||bd>box.clientHeight*0.7);  /* a page to read, such as the help: scroll it */
  if(far){const y=box.scrollTop;box.scrollTop+=s*110;if(box.scrollTop!==y)return}
  if(best)pnMark(best)}
// some things only open after a click, a tap or a key: the browser's rule, not ours
const PNMOUSE=/^(bFull|bScripts|ndZip|ndDir|tlFile|tlDir|bPad|bAR|bVR|tiDev)$/;
function pnPress(){const e=PN.el;if(!e||!e.isConnected)return;
  if(PNMOUSE.test(e.id)&&!(navigator.userActivation&&navigator.userActivation.isActive)){toast('“'+e.textContent.replace(/…$/,'')+'” needs a mouse click, a tap or a key: the browser asks for that',4500);return}
  if(e.tagName==='SELECT'){e.selectedIndex=(e.selectedIndex+1)%e.options.length;e.dispatchEvent(new Event('change',{bubbles:true}));return}
  if(e.type!=='range')e.click();
  if(/^(ngStart|ngReset|bBall|asStay|ndLook)$/.test(e.id))pnEnd(true)}  /* back to the game at once */
function pnBack(root,all){pnShut(root);if(!all&&PN.on&&PN.opts&&root.id!=='opts'){const r=pnRoot();if(!r||r.id==='tpanel'&&root.id!=='tpanel'){$('bar').classList.add('peek');optsShow(true)}}}  /* a window that came from the options goes back to them */
function pnShut(root){if(root.id==='how'&&pnShown($('hwBack'))){$('hwBack').click();return}if(root===PCHK.el){padCheck();return}if(root.id==='xrmsg'||root.id==='gfx'){root.remove();return}if(root.id==='verp'){if(VER.done)VER.done(null);return}if(root.id==='ask'){askStay();return}if(root.id==='need'){needHide();return}
  const b=[...root.querySelectorAll('button')].find(e=>/^(close|cancel)$/i.test(e.textContent.trim()));if(b)b.click();else root.hidden=true}
function pnStart(){if(LOAD.on||XR.session)return;const r=pnRoot();if(!r||r.id==='tpanel'){$('bar').classList.add('peek');optsShow(true);PN.opts=true}else PN.opts=r.id==='opts';PN.on=true;PN.was=!!G.paused;PN.root=null;PN.dir='';$('padHint').hidden=false;document.body.classList.add('padnav')}
function pnEnd(all){if(!PN.on)return;PN.on=false;PN.rel=true;if(all)for(let i=0;i<6;i++){const r=pnRoot();if(!r||r.id==='tpanel')break;pnBack(r,true)}if(PN.el)PN.el.classList.remove('pfoc');PN.el=PN.root=null;G.paused=PN.was;$('padHint').hidden=true;document.body.classList.remove('padnav');$('bar').classList.remove('peek')}
// once for every picture, after all pads were read. S: what is held down now, on any of them
function pnTick(S){if(!PN.on)return;const root=pnRoot();if(!root||LOAD.on||XR.session){pnEnd(false);return}
  G.paused=root.id==='tpanel'?PN.was:true;$('bar').classList.toggle('peek',root.id==='opts');const L=pnKeep(root),now=performance.now();
  $('padHint').textContent='D-pad: move'+(PN.el&&PN.el.type==='range'?', ◀ ▶ changes it':'')+'  ·  '+(PN.sony?'✕':'A')+': choose  ·  '+(PN.sony?'○':'B')+': '+(root.id==='opts'?'close':'back')+'  ·  '+(PN.sony?'Share':'Back')+': '+(root.id==='tpanel'?'play on':'back to the game');
  if(S.y2&&root!==PCHK.el){const b=pnScroller(root);if(b)b.scrollTop+=S.y2*16}
  const d=S.dir;if(d!==PN.dir){PN.dir=d;PN.t=now+380;if(d)pnMove(root,L,d)}else if(d&&now>PN.t){PN.t=now+95;pnMove(root,L,d)}}
