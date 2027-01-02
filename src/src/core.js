'use strict';
const SITE='https://gigajunky.github.io/ai';  /* the page where the latest version is posted; the help shows it when it is filled in */
// EDITP: this page is the Play window of the table editor (VisualPinballJS-Editor.html): it waits for the table from there and keeps nothing
const EDITP=/[?&]edit\b/.test(location.search)&&parent!==window;
// LOOKP: it is the editor's 3D window (look3d.js): to look at, not to play
const LOOKP=EDITP&&/[?&]look\b/.test(location.search);
const VERSION='1.16.0';
// may a Tables folder, a Scripts folder or a Scripts.zip lie beside the game? Not when it is opened as a file, nor on its own web site
const BESIDE=location.protocol!=='file:'&&!/\.github\.io$/i.test(location.hostname);
const $=id=>document.getElementById(id);
$('ver').textContent=VERSION;

// ---------------------------------------------------------------- errors
// the last lines the game logged, for "Copy debug info"
const LOGR=[],PROB=new Set();{const cl=console.log.bind(console);console.log=(...a)=>{try{const t=a.map(x=>typeof x==='string'?x:JSON.stringify(x)).join(' ').slice(0,400);if(/not supported|not available|does not have|not found|error|failed|stand-in/i.test(t)&&PROB.size<200)PROB.add(t.replace(/^script: /,''));LOGR.push(new Date().toTimeString().slice(0,8)+' '+t);if(LOGR.length>80)LOGR.shift()}catch(_){}cl(...a)}}
let lastErr='';
function hideErr(){const e=$('err');e.style.display='none';e.querySelector('.msg').textContent=''}
function showErr(msg){
  lastErr=msg;const e=$('err');e.style.display='block';e.querySelector('.msg').textContent='VisualPinballJS '+VERSION+' error:\n'+msg;
  console.log('ERR '+msg);
}
// copy text: the clipboard API where allowed, else the old way
function copyText(t){const done=()=>toast('Copied – paste it into the chat',2500);
  try{if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(t).then(done,()=>oldCopy());return}}catch(_){}oldCopy();
  function oldCopy(){const ta=document.createElement('textarea');ta.value=t;ta.style.cssText='position:fixed;left:-9999px;top:0';document.body.appendChild(ta);ta.select();
    let ok=false;try{ok=document.execCommand('copy')}catch(_){}ta.remove();if(ok)done();else{toast('Could not copy – the info is in the browser console (F12)',4000);console.info(t)}}}
// table status list, kept in this browser: times loaded, minutes played, best score, your verdict and notes; downloadable as a CSV
const STATK='vpjs-tablestats';let STATS={};try{STATS=JSON.parse(localStorage.getItem(STATK)||'{}')||{}}catch(_){}
const statSave=()=>{try{localStorage.setItem(STATK,JSON.stringify(STATS))}catch(_){}};
// the loading screen. While a table opens, the one before stands still and silent (it used to play on, and took half the power)
// The black box: what was going on and the last lines of the log, written down every few seconds, so that after a crash the next page can tell it in the debug report
const BOX={k:'vpjs-box',prev:null,sig:'',
  read(){try{const p=JSON.parse(localStorage.getItem(BOX.k)||'null');BOX.prev=p;if(p&&!p.ok)console.log('the page before this one stopped without closing (a crash?): '+p.what)}catch(_){}},
  what(){return (typeof TABLE!=='undefined'&&TABLE&&TABLE.name||'no table')+(LOAD.on?' · opening '+(document.getElementById('loadN')||{}).textContent+': '+LOAD.text+(LOAD.pct>=0?' '+LOAD.pct+'%':''):'')+(typeof XR!=='undefined'?XR.session?' · in '+(XR.ar?'AR':'VR')+', '+XR.frames+' pictures':XR.busy?' · starting AR or VR':'':'')+BOX.mem()},
  /* how full the memory was, in steps of 50 MB, and how many tables this page has opened: to tell a crash from a page that was closed */
  mem(){let t='';try{const m=performance.memory;if(m)t+=' · code memory '+Math.round(m.usedJSHeapSize/52428800)*50+' of '+Math.round(m.jsHeapSizeLimit/1048576)+' MB'}catch(_){}try{const n=new Set((TABLE.draws||[]).map(d=>d.tex).filter(Boolean));let p=0;for(const x of n)p+=(x.$w||0)*(x.$h||0)*4*1.33;t+=' · pictures '+Math.round(p/52428800)*50+' MB'}catch(_){}return t},
  write(ok){if(EDITP)return;/* the editor's windows are closed without a word */try{const w=BOX.what(),l=LOGR.slice(-25),sig=w+(l[l.length-1]||'')+l.length+!!ok;if(sig===BOX.sig)return;BOX.sig=sig;localStorage.setItem(BOX.k,JSON.stringify({v:VERSION,t:new Date().toTimeString().slice(0,8),ok:!!ok,what:w,log:l}))}catch(_){}},
  lines(){const p=BOX.prev;if(!p)return [];return p.ok?['The page before this one (version '+p.v+') was closed or reloaded at '+p.t+': '+p.what]:['The page before this one (version '+p.v+') STOPPED WITHOUT CLOSING, last seen '+p.t+': '+p.what,'  Its last lines:\n  '+p.log.join('\n  ')]}};
BOX.read();setInterval(()=>BOX.write(),2000);addEventListener('pagehide',()=>BOX.write(true));addEventListener('pageshow',()=>{BOX.sig='';BOX.write()});
const LOAD={on:false,id:null,stop:false,back:false,ac:null,kill:null,was:null,pb:true};
// Cancel: whatever is under way ends at its next step (loadChk). Until the new table is put together the one before is still there; after that the small built-in table is opened
function loadStop(by){if(!LOAD.on||LOAD.stop)return;console.log('loading canceled with '+(typeof by==='string'?by:'the button')+' at: '+LOAD.text);loadText('Canceling …');LOAD.stop=true;const b=document.getElementById('loadX');b.disabled=true;if(LOAD.ac)LOAD.ac.abort();if(LOAD.kill)LOAD.kill()}
function loadChk(){if(LOAD.stop)throw new Error('canceled')}
function loadBack(){try{localStorage.removeItem('vpjs-opening')}catch(_){}if(LOAD.back)return;LOAD.back=true;const w=LOAD.was;setTimeout(()=>{if(LOAD.on)return;lastErr='';if(w&&TABLE===w.T){CURMD5=w.md5;CURBLOB=w.blob;Object.assign(VER,w.ver);toast('Canceled',2500);return}console.log('loading canceled: the table before was already gone, so the built-in one opens');openLab()},0)}
// the table that is opened again after a reload: the one before, not the canceled one
function lastBack(prev,name){prev.then(o=>lastDB('readwrite',st=>o&&o.name!==name?st.put(o,'last'):st.delete('last'))).catch(()=>{})}
// B (circle) on a gamepad cancels too
// the controllers there are. A browser can refuse to tell (the game inside the editor, both opened as files): then there are none
function pads(){try{return navigator.getGamepads?navigator.getGamepads():[]}catch(_){return []}}
function loadPad(){let d=false;try{for(const p of pads())if(p&&p.connected&&p.buttons[1]&&p.buttons[1].pressed)d=true}catch(_){}if(d&&!LOAD.pb)loadStop('a gamepad');LOAD.pb=d}
addEventListener('keydown',e=>{if(LOAD.on&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();loadStop('Escape')}},true);
function loadBegin(name){if(LOAD.on)return;LOAD.on=true;LOAD.stop=LOAD.back=false;LOAD.ac=LOAD.kill=null;LOAD.pb=true;LOAD.was={T:TABLE,md5:CURMD5,blob:CURBLOB,ver:{...VER}};{const b=document.getElementById('loadX');b.disabled=false;b.onclick=loadStop}if(typeof howClose==='function')howClose();LOAD.id=null;const e=document.getElementById('load');document.getElementById('loadN').textContent=String(name).replace(/\.(zip|vp[xt]|vpgen)$/i,'');loadText('One moment …');e.hidden=false;
  try{tableSoundsStop();if(SND.out)SND.out.gain.value=0}catch(_){}}
function loadText(t){if(LOAD.stop)return;const m=/^(.*?)[:\s]*(\d+)\s?%$/.exec(t),b=document.getElementById('loadB');LOAD.text=m?m[1]:t;{const s=LOAD.text.replace(/[\d.]+/g,'');if(s!==LOAD.sg){LOAD.sg=s;BOX.write()}}LOAD.pct=m?+m[2]:-1;document.getElementById('loadT').textContent=t;b.className=m?'':'wait';b.style.width=m?m[2]+'%':'30%'}
function loadEnd(){if(!LOAD.on)return;LOAD.on=false;document.getElementById('load').hidden=true;if(G.msg&&G.msg.text==='LOADING')G.msg=null;if(SND.out)SND.out.gain.value=PREF.sound?0.9:0}
function statKey(){return TABLE&&TABLE.comet?'comet':TABLE&&TABLE.gen?'made':CURMD5}
function spdKey(){return typeof TABLE!=='undefined'&&TABLE?TABLE.comet?'comet':String(TABLE.name||'').toLowerCase()||null:null}
function spdOf(){const k=spdKey(),v=k&&OPT.spd&&OPT.spd[k];return v>=0.5&&v<=2?v:spdOwn()}
// the speed the table has in Visual Pinball, from its own gravity and slope (Hockey Pinball: half the usual gravity, its puck slides slowly). Everything runs slower or faster by the root of the difference, which keeps every shot's path
function spdOwn(){const J=typeof TABLE!=='undefined'&&TABLE&&TABLE.J;if(!J||J.gen||!(J.grav>0)||!(J.tilt>0))return 1;return Math.round(clamp(Math.sqrt(J.grav*5.4*Math.sin(J.tilt*Math.PI/180)/GY),0.5,1.5)*100)/100}
function statCur(){if(typeof TABLE==='undefined'||!TABLE||!TABLE.ready)return null;const k=statKey();if(!k)return null;return STATS[k]||(STATS[k]={loads:0,secs:0,best:0,play:'',fix:''})}
let statPend=false;function statHashReady(){if(statPend&&TABLE&&TABLE.ready){statPend=false;statLoaded()}}
function statLoaded(){const e=statCur();if(!e){statPend=true;return}statPend=false;const F=(TABLE.J&&TABLE.J.from)||{};e.loads++;e.last=new Date().toLocaleString();e.lastT=Date.now();e.name=(F.info&&F.info.TableName)||TABLE.name;e.file=F.download||F.file||'';e.vpx=F.vpxVersion||'';e.author=(F.info&&F.info.AuthorName)||'';e.ver=(F.info&&F.info.TableVersion)||'';e.date=(F.info&&F.info.ReleaseDate)||'';e.rom=F.rom||'';e.addons=(F.addons||[]).join('; ');e.md5=CURMD5||'';statSave()}
setInterval(()=>{const e=statCur();if(!e||document.hidden||G.paused||G.mode==='attract')return;e.secs++;
  let sc=0;try{if(SCR.on){const r=scriptScore();sc=r?(+r.score||0):0}else sc=G.score||0}catch(_){}  /* the script's score (a number), for the best score and the automatic status */if(sc>e.best)e.best=sc;
  const pr=new Set([...PROB].map(t=>t.replace(/\d+/g,'#'))).size,n=(TABLE.notes||[]).filter(t=>!/^helper scripts included/.test(t)).length;e.issues=pr+n;if(e.errV!==VERSION){e.errV=VERSION;e.err=''}  /* an error of an older version may be fixed */if(lastErr&&!/^Could not open /.test(lastErr))e.err=String(lastErr).slice(0,200);  /* another table that didn't open is not this one's problem */else if(/^Could not open /.test(e.err||''))e.err='';
  autoStatus(e,sc);
  if(e.secs%30===0)statSave()},1000);
// the status list fills in Playable and Needs fixing by itself from what happened in play, unless you chose them yourself
const AUTO={key:null};
function autoStatus(e,sc){if(!TABLE||!TABLE.vpx)return;const k=statKey();if(AUTO.key!==k){Object.assign(AUTO,{key:k,secs:0,launched:false,lane:0,noBall:0,sc0:null,up:false,hits:0,pt:PT,plunges:0,flips:0,maxBalls:0,shot:0,drains:0,waitNext:0,out:[]})}
  const dt=Math.max(0,Math.min(2,PT-(AUTO.pt??PT)));AUTO.pt=PT;  /* counted in game time, so a slowed or hidden page doesn't look like a stuck game */
  if(!SCR.on||!SCR.started||!dt)return;AUTO.secs+=dt;AUTO.hits=SCR.hitN||0;
  if(AUTO.sc0===null)AUTO.sc0=sc;else if(sc>AUTO.sc0)AUTO.up=true;
  const live=balls.filter(b=>b.live&&!b.aux);
  if(live.some(b=>!b.cap&&!laneBall(b)&&b.y>PL.rest+0.25))AUTO.launched=true;
  if(live.length===0)AUTO.noBall+=dt;else AUTO.noBall=0;
  /* balls played: each ball that leaves the plunger lane counts once; a played ball that is gone, or back in the lane, drained */
  AUTO.out=(AUTO.out||[]).filter(b=>{if(balls.includes(b)&&b.live&&!laneBall(b))return true;b.autoL=false;AUTO.drains++;AUTO.waitNext=0;return false});  /* gone, dead or back in the lane: drained */
  for(const b of balls){
    if(b.live&&!b.cap&&!laneBall(b)&&b.y>PL.rest+0.25&&!b.autoL&&b.autoSeenLane){b.autoL=true;AUTO.shot++;AUTO.out.push(b)}
    if(b.live&&laneBall(b))b.autoSeenLane=true;else if(!b.live)b.autoSeenLane=false}
  if(AUTO.drains>0&&AUTO.shot<=AUTO.drains&&!live.some(b=>!b.cap))AUTO.waitNext+=dt;else AUTO.waitNext=0;
  if(AUTO.shot>(e.shot||0)){e.shot=AUTO.shot;statSave()}
  const inPlay=live.filter(b=>!b.cap&&!laneBall(b)).length;if(inPlay>AUTO.maxBalls)AUTO.maxBalls=inPlay;
  if(AUTO.flips>(e.flips||0)){e.flips=AUTO.flips;statSave()}  /* kept per table: the most flipper hits and balls in play seen in one session */
  if(AUTO.maxBalls>(e.maxBalls||0)){e.maxBalls=AUTO.maxBalls;statSave()}
  if(!AUTO.launched&&live.some(b=>!b.cap&&laneBall(b)))AUTO.lane+=dt;
  if(NEED.m)return;  /* without its helper scripts: that says nothing about the table */
  let play=null,fix=null;
  if(AUTO.launched&&(AUTO.up||AUTO.hits>=5||AUTO.flips>=1))play=(lastErr||(SCR.errs&&SCR.errs.size))?'Partly':'Plays';
  else if(AUTO.launched&&AUTO.secs>60&&!AUTO.up&&AUTO.hits<2){play='Partly';fix='ball plays but nothing scores'}
  else if(!AUTO.launched&&(AUTO.plunges||0)>=3){play='Broken';fix="ball won't shoot (plunged "+AUTO.plunges+" times, it never left the plunger lane)"}
  else if(!AUTO.launched&&AUTO.noBall>40){play='Broken';fix='no ball comes out after starting a game'}
  if(play&&AUTO.shot<2&&AUTO.drains>=1&&AUTO.waitNext>30){play='Partly';fix='the ball drained but the next ball never came out'}
  if(play&&(!e.play||e.playAuto)){if(e.play!==play){e.play=play;e.playAuto=true;statSave()}}
  if(fix&&(!e.fix||e.fixAuto)){const t='(auto) '+fix;if(e.fix!==t){e.fix=t;e.fixAuto=true;statSave()}}
  else if(!fix&&e.fixAuto&&play==='Plays'){e.fix='';e.fixAuto=false;statSave()}}
addEventListener('pagehide',statSave);
const BROWSER=(u=>/OculusBrowser/.test(u)?'Quest Browser':/Edg\//.test(u)?'Edge':/Firefox\//.test(u)?'Firefox':/Chrome\//.test(u)?'Chrome':/Safari\//.test(u)?'Safari':'Browser')(navigator.userAgent);
function deviceName(ask){let d='';try{d=localStorage.getItem('vpjs-device')||''}catch(_){}if(!d||ask){const g=/Quest|OculusBrowser/.test(navigator.userAgent)?'Quest':/Android/.test(navigator.userAgent)?'Phone':/iPhone|iPad/.test(navigator.userAgent)?'iPhone':/Windows/.test(navigator.userAgent)?'PC':/Mac/.test(navigator.userAgent)?'Mac':'Computer';
  d=(prompt('A name for this computer, for the file name (a web page can\'t read the real one):',d||g)||d||g).trim().replace(/[^\w .-]+/g,'').slice(0,40)||g;try{localStorage.setItem('vpjs-device',d)}catch(_){}}return d}
function statCSV(){const dev=deviceName(),q=v=>{v=String(v==null?'':v).replace(/\r?\n/g,' ');return /[";]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};  // semicolons between columns, so commas in names and notes are safe
  const rows=[['Table','File','Saved by VPX','Author','Times loaded','Minutes played','Best score','Playable (your verdict)','Needs fixing (your notes)','Balls played (most in a session)','Flipper hits (most in a session)','Most balls in play at once','Problems logged','Last error','Add-ons','ROM','Last played','MD5','Device','Browser','Pictures a second','Measured with version']];
  for(const k in STATS){const e=STATS[k];rows.push([e.name||k,e.file,e.vpx,e.author,e.loads,Math.round((e.secs||0)/60),e.best||'',e.play,e.fix,e.shot||0,e.flips||0,e.maxBalls||0,e.issues||0,e.err||'',e.addons||'',e.rom||'',e.last||'',e.md5||(k==='comet'?'':k),dev,BROWSER,fpsLines(e).join(' | '),fpsLines(e).length?e.fpsV||'before 0.9.190':''])}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(q).join(';')).join('\r\n')],{type:'text/csv'}));a.download=('tables-status-'+dev+'-'+BROWSER+'.csv').replace(/\s+/g,'-');document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000)}
// the Table info panel: what the table file says about itself, what it needs, and a checksum of the file
// MD5 of the table file itself (the .vpx, even when it came in a zip): it names the table in the stats and shows duplicates
async function md5Async(file){let u8=null,co=0;  /* reads the file 4 MB at a time */const K=new Int32Array(64),S=[7,12,17,22,5,9,14,20,4,11,16,23,6,10,15,21];for(let i=0;i<64;i++)K[i]=Math.floor(Math.abs(Math.sin(i+1))*4294967296)|0;
  let a0=0x67452301,b0=0xefcdab89|0,c0=0x98badcfe|0,d0=0x10325476;const n=file.size,tot=((n+8>>6)+1)*64,W=new Int32Array(16);
  const byte=i=>i<n?u8[i-co]:i===n?0x80:(i>=tot-8?(i-(tot-8)<4?((n*8)>>>(8*(i-(tot-8))))&255:(i-(tot-8)===4?Math.floor(n/536870912)&255:0)):0);
  for(let off=0;off<tot;off+=64){if((off&0x3fffff)===0){co=off;u8=new Uint8Array(await file.slice(off,Math.min(n,off+0x400000)).arrayBuffer());await new Promise(r=>setTimeout(r,0))}if(off+64<=n){for(let j=0;j<16;j++){const p=off-co+j*4;W[j]=u8[p]|u8[p+1]<<8|u8[p+2]<<16|u8[p+3]<<24}}else for(let j=0;j<16;j++){const p=off+j*4;W[j]=byte(p)|byte(p+1)<<8|byte(p+2)<<16|byte(p+3)<<24}
    let A=a0,B=b0,C=c0,D=d0;
    for(let i=0;i<64;i++){let F,g;if(i<16){F=(B&C)|(~B&D);g=i}else if(i<32){F=(D&B)|(~D&C);g=(5*i+1)&15}else if(i<48){F=B^C^D;g=(3*i+5)&15}else{F=C^(B|~D);g=(7*i)&15}
      const s=S[(i>>4)*4+(i&3)],t=(A+F+K[i]+W[g])|0;A=D;D=C;C=B;B=(B+((t<<s)|(t>>>(32-s))))|0}
    a0=(a0+A)|0;b0=(b0+B)|0;c0=(c0+C)|0;d0=(d0+D)|0}
  return [a0,b0,c0,d0].map(x=>[0,8,16,24].map(s=>((x>>>s)&255).toString(16).padStart(2,'0')).join('')).join('')}
let CURBLOB=null,CURMD5=null;
// the average pictures a second of a table, for each quality, on the screen, in VR and in AR (kept with the table's other numbers)
const FSTAT={k:'',t:0};
function fpsStat(gap){if(gap>400||LOAD.on||G.paused||document.hidden&&!XR.session||XR.placing)return;const e=statCur();if(!e)return;const k=(XR.session?(XR.ar?'AR':'VR'):'screen')+' '+PREF.quality,id=k+'|'+statKey();if(FSTAT.id!==id){FSTAT.id=id;FSTAT.t=0}FSTAT.t+=gap;if(FSTAT.t<4000)return;  /* not the first moments after a change */
  if(e.fpsV!==VERSION){e.fpsV=VERSION;e.fps={}}  /* a new version may be faster: start counting again */const f=e.fps||(e.fps={}),q=f[k]||(f[k]=[0,0]);q[0]++;q[1]+=gap/1000;if(q[1]>600){q[0]/=2;q[1]/=2}}  /* about the last ten minutes count most */
function fpsLines(e){const by={};for(const k in (e&&e.fps)||{}){const [n,s]=e.fps[k],[m,q]=k.split(' ');if(s>=5)(by[m]||(by[m]={}))[q]=Math.round(n/s)}
  return Object.keys(by).map(m=>m+': '+['high','medium','low','auto'].filter(q=>by[m][q]).map(q=>q+' '+by[m][q]).join(', '))}
function tableInfoRows(){const J=typeof TABLE!=='undefined'&&TABLE&&TABLE.J,F=(J&&J.from)||{},I=F.info||{},v=F.vpxVersion||0;
  const rows=[['Table',I.TableName||(TABLE&&TABLE.name)||'–'],['Author',I.AuthorName],['Author e-mail',I.AuthorEmail],['Author web site',I.AuthorWebSite],['Table version',I.TableVersion],['Release date',I.ReleaseDate],['Last saved',I.TableSaveDate&&(I.TableSaveDate+(I.TableSaveRev?' (save '+I.TableSaveRev+')':''))],
    ['Saved by',v?('Visual Pinball '+Math.floor(v/100)+'.'+Math.floor(v%100/10)+' (VPX '+v+')'):(TABLE&&TABLE.comet?'built into VisualPinballJS':'–')],
    ['Helper scripts',F.helpers?((F.helpers.loaded.length?F.helpers.loaded.join(', '):'none')+(F.helpers.missing.length?' · missing: '+F.helpers.missing.join(', '):'')):'–'],
    ...(typeof SCR!=='undefined'&&SCR.vpm&&SCR.vpm.$M?[['ROM machine',(()=>{const q=SCR.vpm.$M.stat;return q?'on its own core: '+(q.ms/10/Math.max(0.1,q.sec)).toFixed(0)+' % busy, answers '+Math.round(q.late*1000)+' ms later, '+q.skip.toFixed(1)+' s left out of '+(q.sec/60).toFixed(1)+' min':'shared with the game'})()]]:[]),
    ['Status',(()=>{const n=(typeof TABLE!=='undefined'&&TABLE&&TABLE.notes)||[],pr=(()=>{const g=new Map();for(const t of PROB){const k=t.replace(/\d+/g,'#');const e=g.get(k);if(e)e.n++;else g.set(k,{t,n:1})}return [...g.values()].map(e=>e.n>1?e.t.replace(/\d+/g,'…')+' ('+e.n+' parts)':e.t)})();return (n.length+pr.length===0?'loaded with no problems reported':'')+(n.length?'When converting:\n• '+n.join('\n• '):'')+(pr.length?(n.length?'\n':'')+'While playing (so far):\n• '+pr.slice(0,40).join('\n• ')+(pr.length>40?'\n… and '+(pr.length-40)+' more':''):'')+(lastErr?'\nLast error: '+lastErr:'')})()],['Add-ons',[...new Set([...(F.addons||[]),...[...PROB].map(t=>(/CreateObject\("([^"]+)"\)/.exec(t)||[])[1]).filter(Boolean)])].map(a=>a+({'b2s.server':' (backglass: a stand-in shows its score)','ultradmd.dmdobject':' (UltraDMD: a stand-in shows its text)','flexdmd.flexdmd':' (FlexDMD: a stand-in shows its text)','vpinmame.controller':' (VPinMAME: not available)','scripting.filesystemobject':' (files: a do-nothing stand-in)','wscript.shell':' (Windows shell: not available)','pinupplayer.pindisplay':' (PinUP Popper videos: not available)','dof':' (feedback toys: ignored)'}[a.toLowerCase()]||'')).join('\n')||'none'],['Needs a ROM',F.rom?(SCR.vpm?'yes ('+F.rom+'): running from your own ROM file':'yes ('+F.rom+'): this machine can\'t run here yet'):'no'],['Pictures a second',fpsLines(statCur()).join('\n')],
    ['Played here',(()=>{const e=statCur();return e?e.loads+' times · '+Math.round(e.secs/60)+' min'+(e.best?' · best score '+Number(e.best).toLocaleString():'')+' · balls played '+(e.shot||0)+((e.shot||0)<2?' (next ball not seen yet)':'')+(e.flips?' · flipper hit the ball ('+e.flips+')':' · flipper never hit the ball yet')+' · most balls at once '+(e.maxBalls||0)+((e.maxBalls||0)<2?' (no multiball seen yet)':''):''})()],['On other devices',CURMD5?cenLines(CURMD5).join('\n'):''],['File',F.file],['File size',F.srcSize?(F.srcSize/1048576).toFixed(1)+' MB':''],['File date',F.srcTime?new Date(F.srcTime).toLocaleString():''],
    ['Checksum (MD5)',CURMD5||(CURBLOB?'working it out…':'–')],['Converted',(F.made||'')+(F.toolVersion?' with converter '+F.toolVersion:'')],['Description',I.TableBlurb||I.TableDescription],['Rules',I.TableRules]].filter(r=>r[1]);return rows}
async function tableInfo(){const esc=t=>String(t==null?'':t).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c])),rows=tableInfoRows();
  let el=$('tinfo');if(!el){el=document.createElement('div');el.id='tinfo';el.style.cssText='position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(680px,94vw);box-sizing:border-box;max-height:84vh;overflow:auto;background:#141024f2;color:#eee;border:1px solid #6a5a9a;border-radius:12px;padding:0 18px 16px;z-index:60;font:16px/1.45 system-ui,sans-serif';document.body.appendChild(el)}
  const e=statCur();let dev='';try{dev=localStorage.getItem('vpjs-device')||''}catch(_){}
  /* the player's own verdict comes first; what the table says about itself is below it */
  el.innerHTML='<div class="tiH"><b>Table info</b><button class="tiX">Close</button></div>'+(e?'<div class="tiV"><div class="tiB" role="group" aria-label="Does it play?"><span>Does it play?</span>'+['Plays','Partly','Broken'].map(v=>'<button data-v="'+v+'">'+v+'</button>').join('')+'<i id="tiAuto"></i></div><textarea id="tiFix" rows="2" aria-label="Notes" placeholder="Notes: what needs fixing?"></textarea><div class="tiB"><button id="tiCsv">Status list (CSV)</button><button id="tiDev">This device: '+esc(dev||'not named yet')+'</button></div></div>':'')+
    '<table>'+rows.map(r=>'<tr><td>'+esc(r[0])+'</td><td>'+esc(r[1])+'</td></tr>').join('')+'</table>';
  el.querySelector('.tiX').onclick=()=>el.remove();
  if(e){const fx=$('tiFix'),B=[...el.querySelectorAll('[data-v]')],show=()=>{for(const b of B)b.setAttribute('aria-pressed',e.play===b.dataset.v);$('tiAuto').textContent=e.play&&e.playAuto?'set by the game':''};show();fx.value=e.fix||'';
    /* that is the player's answer for this version: the question before the next table (askThen) isn't asked any more */
    for(const b of B)b.onclick=()=>{const same=e.play===b.dataset.v&&!e.playAuto;e.play=same?'':b.dataset.v;e.playAuto=false;e.askV=same?'':VERSION;statSave();show()};
    fx.oninput=()=>{e.fix=fx.value;e.fixAuto=false;if(fx.value.trim())e.askV=VERSION;statSave()};fx.onkeydown=ev=>ev.stopPropagation();$('tiCsv').onclick=statCSV;$('tiDev').onclick=()=>{deviceName(true);tableInfo()}}}
function debugInfo(){const L2=[];const f=v=>typeof v==='number'?+v.toFixed(3):v;
  try{L2.push('VisualPinballJS '+VERSION+(typeof CONVERTER!=='undefined'?' · converter '+CONVERTER:'')+' · '+new Date().toISOString());
    L2.push('Browser: '+navigator.userAgent);L2.push('Screen: '+innerWidth+'x'+innerHeight+' @'+devicePixelRatio+(typeof XR!=='undefined'&&XR.session?' · in VR/AR':''));
    if(typeof SCR!=='undefined'&&SCR.vpm&&SCR.vpm.$M){const q=SCR.vpm.$M.stat;L2.push('ROM machine: '+(q?'on its own core, '+(q.ms/10/Math.max(0.1,q.sec)).toFixed(0)+' % busy, answers '+Math.round(q.late*1000)+' ms later, '+q.skip.toFixed(1)+' s left out of '+q.sec.toFixed(0)+' s':'shared with the game')+' (option: '+(OPT.core||'auto')+(CORE.bad?', its own core failed before':'')+', '+(navigator.hardwareConcurrency||'?')+' cores told by the browser)')}
    if(typeof TABLE!=='undefined'){const J=TABLE.J||{};L2.push('Table: '+TABLE.name+(J.from?' · file '+(J.from.download||J.from.file)+' · VPX '+J.from.vpxVersion+' · converted with '+J.from.toolVersion:''));
      if(J.from){const I=J.from.info||{},F=J.from;L2.push('Table file: '+[I.TableVersion&&'version '+I.TableVersion,I.AuthorName&&'by '+I.AuthorName,F.srcSize&&(F.srcSize/1048576).toFixed(1)+' MB',F.srcTime&&'dated '+new Date(F.srcTime).toISOString().slice(0,10),CURMD5&&'MD5 '+CURMD5,F.rom&&'needs ROM '+F.rom].filter(Boolean).join(' · '))}
      if(TABLE.draws){const D=TABLE.draws,T=new Set(D.map(d=>d.tex).filter(Boolean)),gl2=D.filter(d=>d.glow),gm=(J.meshes||[]).filter(m=>m.glow),n=v=>Math.round(v/1000)+'k';L2.push('Drawing: '+D.length+' parts, '+n(D.reduce((s,d)=>s+d.mesh.count/3,0))+' triangles · '+gl2.length+' light parts, '+n(gl2.reduce((s,d)=>s+d.mesh.count/3,0))+' triangles left, '+n(gm.reduce((s,m)=>s+(m.triangles||0),0))+' as converted · '+T.size+' pictures, '+Math.round([...T].reduce((s,t)=>s+(t.$w||0)*(t.$h||0)*5.33,0)/1e6)+' MB · lamps on '+((typeof SCR!=='undefined'&&SCR.lights||[]).filter(l=>l.cur>0.02).length)+(J.from&&J.from.app?' · converted by '+J.from.app:'')+' · tables opened since the page started: '+(TABLE.nth||1))}
      if(TABLE.notes&&TABLE.notes.length)L2.push('Notes: '+TABLE.notes.join(' | '))}
    if(typeof G!=='undefined')L2.push('Game: mode '+G.mode+' · paused '+!!G.paused+(typeof SCR!=='undefined'?' · script '+(SCR.on?'running':'off'):'')+' · view '+(typeof VIEWS!=='undefined'?VIEWS[PREF.view%VIEWS.length]:''));
    if(typeof balls!=='undefined')balls.forEach((b,i)=>L2.push('Ball '+(i+1)+': '+(b.live?'live':'gone'+(b.lostWhy?' ('+b.lostWhy+')':''))+' x '+f(b.x)+' y '+f(b.y)+' z '+f(b.z||0)+' v '+f(b.vx)+','+f(b.vy)+(b.cap?' · held'+(b.capK&&b.capK.name?' in '+b.capK.name:''):'')+(b.ramp?' · on ramp '+(b.ramp.R&&b.ramp.R.name||''):'')+(b.floor?' · on raised floor':'')+(b.movedT!==undefined&&typeof PT!=='undefined'?' · last moved '+f(PT-b.movedT)+' s ago':'')));
    if(typeof SCR!=='undefined'&&SCR.errs&&SCR.errs.size)L2.push('Script errors:\n  '+[...SCR.errs].map(([k,n])=>k+(n>1?' (×'+n+')':'')).join('\n  '));
    try{const dbg=gl.getExtension('WEBGL_debug_renderer_info');L2.push('Graphics: '+(dbg?gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL):'?')+' · canvas '+cv.width+'x'+cv.height+' · quality '+PREF.quality)}catch(_){}
    if(typeof PERF!=='undefined')L2.push('Frames: '+PERF.n+' · slow (over 50 ms): '+PERF.slow+' · worst '+Math.round(PERF.worst)+' ms · average work '+PERF.work.toFixed(1)+' ms · lost the keyboard '+(PERF.blurs||0)+'×'+(PERF.last.length?'\n  slow frames: '+PERF.last.join('\n  '):''));
    {const e=statCur(),l=e?fpsLines(e):[];if(l.length)L2.push('Pictures a second (averages): '+l.join(' | ')+(e.fpsV?' · measured with '+e.fpsV:''))}
    if(typeof XR!=='undefined'&&XR.session)L2.push('In the headset now, for '+Math.round((performance.now()-XR.t0)/1000)+' s: '+xrState());
    if(typeof XLOG!=='undefined'&&XLOG.l.length)L2.push('In the headset, every 10 seconds:\n  '+XLOG.l.join('\n  '));
    if(lastErr)L2.push('Last error: '+lastErr);
    L2.push(...BOX.lines());L2.push('Log (last lines):\n  '+LOGR.slice(-40).join('\n  '))}catch(e){L2.push('(debug info stopped: '+e.message+')')}
  return L2.join('\n')}
// what to do when the 3D picture can't be drawn at all ('none'), or is drawn without the graphics card ('soft'): in plain words, not as an error
const GFX={none:false,soft:false};
function gfxNote(kind){if(kind==='none'){GFX.none=true;for(const i of ['bar','tip','hud'])$(i).style.display='none'}let e=$('gfx');if(e)e.remove();e=document.createElement('div');e.id='gfx';e.setAttribute('role','alertdialog');e.setAttribute('aria-label','3D graphics');
  const none=kind==='none',mob=/Android|iPhone|iPad|Quest|Mobile/i.test(navigator.userAgent);
  e.innerHTML='<b>'+(none?"This browser can't draw the 3D picture":'The game will be slow like this')+'</b><p>'+(none?'The game needs WebGL 2, and this browser has it switched off or doesn\'t have it.':'Your browser is drawing without the graphics card.')+' You can try:</p><ul>'+(mob?'<li>Update the browser, or try Chrome or Firefox.</li><li>Close other tabs and apps, then open this page again.</li>':
    '<li><b>Turn on graphics acceleration.</b> In Chrome or Edge: Settings, System, "Use graphics acceleration when available". In Firefox: Settings, General, Performance. Then close the browser and open it again.</li><li>Update the browser, or try another one (Chrome, Edge or Firefox).</li><li>Update the graphics card\'s driver.</li><li>A remote desktop or a virtual machine often has no 3D. Use the computer itself.</li>')+'</ul><div class="bt"><button id="gfA">'+(none?'Try again':'Play anyway')+'</button><button id="gfC">Copy details</button></div>';
  document.body.appendChild(e);$('gfA').onclick=()=>{if(none)location.reload();else{try{localStorage.setItem('vpjs-softok','1')}catch(_){}e.remove()}};$('gfC').onclick=()=>copyText(none?'VisualPinballJS '+VERSION+' · '+new Date().toISOString()+'\nBrowser: '+navigator.userAgent+'\nScreen: '+innerWidth+'x'+innerHeight+' @'+devicePixelRatio+'\nNo WebGL 2: the 3D picture could not start':debugInfo());for(const k of ['keydown','keyup'])e.addEventListener(k,ev=>{ev.stopPropagation();if(k==='keydown'&&ev.key==='Escape'&&!none)e.remove()});$('gfA').focus()}
window.addEventListener('error',e=>GFX.none||showErr((e.message||e)+' @ line '+(e.lineno||'?')));
window.addEventListener('unhandledrejection',e=>showErr(String(e.reason&&e.reason.message||e.reason)));

// ---------------------------------------------------------------- table constants (metres)
let W=0.52, L=1.08;const R=0.0135, SLOPE=6.5*Math.PI/180, GY0=9.81*Math.sin(SLOPE), H0=0.84;let GY=GY0,SPD=1;/* SPD: how fast the ball's world runs, per table (Options, Ball speed) */
const cS=Math.cos(SLOPE), sS=Math.sin(SLOPE);
const MX=x=>0.482-x;                       // mirror about the centre of the main area
const clamp=(v,a,b)=>v<a?a:v>b?b:v;

// ---------------------------------------------------------------- maths
const V3={
  sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],
  mul:(a,s)=>[a[0]*s,a[1]*s,a[2]*s], dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
  cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
  norm:a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return [a[0]/l,a[1]/l,a[2]/l]}
};
const M4={
  I(){return new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1])},
  mul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o},
  tr(x,y,z){const m=M4.I();m[12]=x;m[13]=y;m[14]=z;return m},
  sc(x,y,z){const m=M4.I();m[0]=x;m[5]=y===undefined?x:y;m[10]=z===undefined?x:z;return m},
  rz(a){const c=Math.cos(a),s=Math.sin(a),m=M4.I();m[0]=c;m[1]=s;m[4]=-s;m[5]=c;return m},
  ry(a){const c=Math.cos(a),s=Math.sin(a),m=M4.I();m[0]=c;m[2]=-s;m[8]=s;m[10]=c;return m},
  rx(a){const c=Math.cos(a),s=Math.sin(a),m=M4.I();m[5]=c;m[6]=s;m[9]=-s;m[10]=c;return m},
  persp(f,a,n,fa){const t=1/Math.tan(f/2);return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(fa+n)/(n-fa),-1,0,0,2*fa*n/(n-fa),0])},
  look(e,t,u){const z=V3.norm(V3.sub(e,t)),x=V3.norm(V3.cross(u,z)),y=V3.cross(z,x);
    return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-V3.dot(x,e),-V3.dot(y,e),-V3.dot(z,e),1])},
  pt(m,p){return [m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]]},
  dir(m,p){return [m[0]*p[0]+m[4]*p[1]+m[8]*p[2],m[1]*p[0]+m[5]*p[1]+m[9]*p[2],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]]},
  inv(m){const a=m,o=new Float32Array(16);
    const a00=a[0],a01=a[1],a02=a[2],a03=a[3],a10=a[4],a11=a[5],a12=a[6],a13=a[7],a20=a[8],a21=a[9],a22=a[10],a23=a[11],a30=a[12],a31=a[13],a32=a[14],a33=a[15];
    const b00=a00*a11-a01*a10,b01=a00*a12-a02*a10,b02=a00*a13-a03*a10,b03=a01*a12-a02*a11,b04=a01*a13-a03*a11,b05=a02*a13-a03*a12,
      b06=a20*a31-a21*a30,b07=a20*a32-a22*a30,b08=a20*a33-a23*a30,b09=a21*a32-a22*a31,b10=a21*a33-a23*a31,b11=a22*a33-a23*a32;
    let d=b00*b11-b01*b10+b02*b09+b03*b08-b04*b07+b05*b06;if(!d)return M4.I();d=1/d;
    o[0]=(a11*b11-a12*b10+a13*b09)*d;o[1]=(a02*b10-a01*b11-a03*b09)*d;o[2]=(a31*b05-a32*b04+a33*b03)*d;o[3]=(a22*b04-a21*b05-a23*b03)*d;
    o[4]=(a12*b08-a10*b11-a13*b07)*d;o[5]=(a00*b11-a02*b08+a03*b07)*d;o[6]=(a32*b02-a30*b05-a33*b01)*d;o[7]=(a20*b05-a22*b02+a23*b01)*d;
    o[8]=(a10*b10-a11*b08+a13*b06)*d;o[9]=(a01*b08-a00*b10-a03*b06)*d;o[10]=(a30*b04-a31*b02+a33*b00)*d;o[11]=(a21*b02-a20*b04-a23*b00)*d;
    o[12]=(a11*b07-a10*b09-a12*b06)*d;o[13]=(a00*b09-a01*b07+a02*b06)*d;o[14]=(a31*b01-a30*b03-a32*b00)*d;o[15]=(a20*b03-a21*b01+a22*b00)*d;return o}
};
function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

// table frame: table (x right, y up the playfield, z up from the surface) -> cabinet frame
// (metres, y up, cabinet front at z=0, player standing at +z)
let TL=new Float32Array([1,0,0,0, 0,sS,-cS,0, 0,cS,sS,0, -W/2,H0,-0.13,1]);
let TLi=M4.inv(TL);
let ANCHOR=M4.I();            // cabinet frame -> world (XR placement)
let TW=M4.mul(ANCHOR,TL);     // table -> world
function setAnchor(m){ANCHOR=m;TW=M4.mul(ANCHOR,TL)}
function setTL(){TL=new Float32Array([1,0,0,0, 0,sS,-cS,0, 0,cS,sS,0, -W/2,H0,-0.13,1]);TLi=M4.inv(TL);TW=M4.mul(ANCHOR,TL)}
let TABLE={comet:true,name:'JS Comet'};

