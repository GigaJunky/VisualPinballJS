// ---------------------------------------------------------------- tables on this computer, remembered
// A page never learns a file's path. But Chrome and Edge can give it a "handle" to a file or folder the player chose, which can be kept: later the game opens the same file without the file window, if it is still there.
// The browser may ask once more whether the page may read it. Elsewhere (Firefox, Safari, phones) the file window opens as before
const MYF={files:{},dir:null,list:[],b2s:new Map(),roms:new Map(),scanned:false,sess:null,sessN:'',plainF:0,plainD:0};
// the browser refuses some places by its own rule ("contains system files": all of Downloads, Desktop, Documents or the home folder, and system folders), and only tells the page that nothing was chosen.
// After that the same button opens the ordinary window, which has no such rule, but whose files can't be remembered
// Ubuntu's file window shows network shares opened in the Files app, but hands nothing over when a file there is chosen. Dragging the same file does work
const myDesk=!/Android|iPhone|iPad|Quest|Mobile/i.test(navigator.userAgent),myLinux=myDesk&&/Linux|X11/.test(navigator.userAgent)&&!/CrOS/.test(navigator.userAgent),myHint=()=>myLinux?' Is it on a network share? Then drag it from the Files app onto the game instead: that works.':'';
const myRefused=t=>performance.now()-t<180000&&t>0,myAgain=(what,place)=>{$('tlist').hidden=false;tableRows();toast('Nothing was chosen. If the browser refused that '+what+', press the button again: the game then opens it another way.'+place+myHint(),12000)};
const myCan=()=>typeof window.showOpenFilePicker==='function',myCanDir=()=>typeof window.showDirectoryPicker==='function';
MYF.ready=(async()=>{await 0;try{MYF.files=(await toolDB('readonly',st=>st.get('myfiles')))||{};const d=await toolDB('readonly',st=>st.get('myfolder'));if(d&&d.h){MYF.dir=d.h;MYF.list=d.list||[]}}catch(_){}if(MYF.dir)try{if(await MYF.dir.queryPermission({mode:'read'})==='granted')await myScan()}catch(_){}})();
const mySave=(k,v)=>toolDB('readwrite',st=>v?st.put(v,k):st.delete(k)).catch(e=>console.log('could not remember the '+(k==='myfiles'?'file':'folder')+': '+e.message));
async function myKeep(h){MYF.files[h.name]=h;await mySave('myfiles',MYF.files)}
async function myForget(n){if(!MYF.files[n])return;delete MYF.files[n];await mySave('myfiles',MYF.files)}
const TABFILE=/\.(vpx|vpt|vpjs|zip)$/i;
// what is in the chosen folder: its tables, the ones in folders of their own (.vpx and .vpt), backglasses, and the machines' ROMs in a roms folder
const myKind=(n,p)=>{const R=p.length===1&&/^roms$/i.test(p[0]);if(/\.directb2s$/i.test(n))return {b:1};if(!TABFILE.test(n)||/^scripts\.zip$/i.test(n))return null;
  const m=/^([a-z][a-z0-9]{1,9}(?:_[a-z0-9]{1,8})?)\.zip$/i.exec(n);if(m&&(R||(!p.length&&m[1].includes('_')&&VPM.family(m[1]))))return {m:m[1].toLowerCase()};return p.length&&!R&&/\.zip$/i.test(n)?null:{t:1,rom:R}};
async function myScan(){const L=[],b2s=new Map(),roms=new Map(),seen=new Set(),color=new Map();
  const walk=async(d,p)=>{for await(const e of d.values()){if(e.kind==='directory'){if(!p.length)await walk(e,[e.name]).catch(()=>{});else if(/^roms$/i.test(p[0])&&/^altcolor$/i.test(e.name))for await(const c of e.values()){if(c.kind!=='directory')continue;const A=[];for await(const f of c.values())if(f.kind==='file')A.push({n:f.name,f:await f.getFile()});color.set(c.name.toLowerCase(),A)}/* the color files of the displays, a folder for each ROM */continue}const n=e.name,k=myKind(n,p);if(!k)continue;const f=await e.getFile();
      if(k.b)b2s.set(b2sKey(n),URL.createObjectURL(f));else if(k.m)roms.set(k.m,URL.createObjectURL(f));else if(!seen.has(n)){seen.add(n);L.push({n,p:p.concat(n),size:f.size,date:f.lastModified||0,rom:k.rom})}}};
  await walk(MYF.dir,[]);for(const u of [...MYF.b2s.values(),...MYF.roms.values()])URL.revokeObjectURL(u);Object.assign(MYF,{list:L,b2s,roms,color,scanned:true});mySave('myfolder',{h:MYF.dir,list:L});myUse()}
// a folder from the ordinary window: its files are at hand until the page is closed
async function myTake(files){await myTakeAll([...files].map(f=>({f,p:(f.webkitRelativePath||f.name).split('/')})))}
async function myTakeAll(all){const sess=new Map(),L=[],b2s=new Map(),roms=new Map(),color=new Map();let top='';
  const under=all.some(q=>q.p.length===2&&TABFILE.test(q.f.name))?1:all.some(q=>q.p.length===3&&/^Tables$/i.test(q.p[1]))?2:1;
  for(const {f,p} of all){top=top||p[under-1]||'';if(under===2&&!/^Tables$/i.test(p[1]||''))continue;const d=p.slice(under,-1);if(d.length===3&&/^roms$/i.test(d[0])&&/^altcolor$/i.test(d[1])){const c=d[2].toLowerCase();if(!color.has(c))color.set(c,[]);color.get(c).push({n:f.name,f});continue}if(d.length>1||p.length<=under)continue;const k=myKind(f.name,d);if(!k)continue;
    if(k.b)b2s.set(b2sKey(f.name),URL.createObjectURL(f));else if(k.m)roms.set(k.m,URL.createObjectURL(f));else if(!sess.has(f.name)){sess.set(f.name,f);L.push({n:f.name,p:[],size:f.size,date:f.lastModified||0,rom:k.rom})}}
  if(!L.length){toast('No tables (.vpx, .vpt or .zip) in that folder',5000);$('tlist').hidden=false;return}
  Object.assign(MYF,{sess,sessN:under===2?'Tables':top,list:L,b2s,roms,color,dir:null,plainD:0});await mySave('myfolder');await tlRead();$('tlist').hidden=false;tableRows();toast(L.length+' tables in '+MYF.sessN+', until this page is closed'+(!myLinux&&myCanDir()?'. To have a folder remembered, use Choose a folder…':''),8000)}
for(const id of ['fTable','fDir'])$(id).addEventListener('cancel',()=>{if(myLinux)toast('Nothing was chosen.'+myHint(),9000)});
// can the browser really read it? A file on a share that has gone, or that the browser is kept away from, fails only here
async function myReads(f){try{await f.slice(0,4).arrayBuffer();return true}catch(_){toast('The browser is not allowed to read '+f.name+'.'+(myLinux?' If it is on a network share, drag it from the Files app onto the game, or copy it to this computer first.':' Copy it to a folder on this computer first.'),10000);return false}}
// dropped on the page: one table opens; several tables, or a whole folder, go in the list.
// Only a single file is asked to be remembered: for a folder or several files the browser may refuse that with its own "contains system files" message, though it reads them without trouble
async function myDrop(dt){const it=[...(dt.items||[])].filter(i=>i.kind==='file'),ent=it.map(i=>i.webkitGetAsEntry?i.webkitGetAsEntry():null).filter(Boolean),files=[...(dt.files||[])],dirs=ent.filter(e=>e.isDirectory),T=files.filter(f=>TABFILE.test(f.name)&&!dirs.some(d=>d.name===f.name));
  const h1=!dirs.length&&files.length===1&&T.length===1&&it.length===1&&it[0].getAsFileSystemHandle?it[0].getAsFileSystemHandle().catch(()=>null):null;
  if(dirs.length){if(TLIST.items){toast('The list shows the server\'s Tables folder here. Drop a single table to open it',6000);return}
    toast('Reading the folder …',20000);const all=T.map(f=>({f,p:[dirs[0].name,f.name]}));for(const d of dirs)for(const q of await myWalk(d))all.push(dirs.length>1?{f:q.f,p:[dirs[0].name,...q.p.slice(1)]}:q);
    if(!all.length){toast('Nothing could be read from that folder. Open it in the Files app, select the tables in it, and drag those instead',9000);return}await myTakeAll(all);return}
  if(!T.length){if(files.length)toast('That is not a table: drop a .vpx, .vpt or .zip file, or a folder of them',6000);return}
  if(T.length===1||TLIST.items){const f=T[0],h=h1&&await h1;if(!await myReads(f))return;askThen(()=>h&&h.kind==='file'?openRemembered(h,f):openTableFile(f));return}
  await myTakeAll(T.map(f=>({f,p:['Dropped files',f.name]})))}
// "Drop your tables here", over the whole page while files are dragged across it. The browser keeps sending dragover meanwhile: when that stops, the drag is over
let dropT=0;function dropSign(on){clearTimeout(dropT);const e=$('dropS');if(on){$('dropS2').textContent=TLIST.items?'Let go anywhere on this page to open the table':'Let go anywhere on this page. One table opens at once; several, or a whole folder, go in your table list';dropT=setTimeout(()=>dropSign(false),900)}e.hidden=!on}
// the files of a dropped folder, and of the folders in it
async function myWalk(root){const out=[],all=async d=>{const rd=d.createReader(),L=[];for(;;){const a=await new Promise((res,rej)=>rd.readEntries(res,rej));if(!a.length)return L;L.push(...a)}};
  const go=async(d,p)=>{for(const e of await all(d).catch(()=>[])){if(e.isDirectory){if(p.length<3||p.length<6&&(/^altcolor$/i.test(e.name)||p.some(x=>/^altcolor$/i.test(x))))await go(e,p.concat(e.name))}else if(/\.(vpx|vpt|zip|directb2s|diff|pal)$/i.test(e.name))try{out.push({f:await new Promise((res,rej)=>e.file(res,rej)),p:p.concat(e.name)})}catch(_){}}};
  await go(root,[root.name]);return out}
$('fDir').onchange=e=>{const f=e.target.files;if(f&&f.length)myTake(f).finally(()=>{e.target.value=''})};
function myUse(){if(TLIST.items||!MYF.dir&&!MYF.sess)return;TLIST.b2s=MYF.b2s;TLIST.roms=MYF.roms}
async function chooseDir(){if(!myCanDir()||myRefused(MYF.plainD)){$('fDir').click();return}let h;try{h=await window.showDirectoryPicker({id:'tables',mode:'read'})}catch(e){MYF.plainD=performance.now();myAgain('folder',' It refuses all of Downloads, Desktop or Documents, but a folder inside them is fine.');return}
  MYF.plainD=0;
  await myDir(h)}
// lists a folder and remembers it
async function myDir(h){const was=MYF.dir;MYF.dir=h;try{await myScan();if(!MYF.list.length){let t=null;try{t=await h.getDirectoryHandle('Tables')}catch(_){}if(t){MYF.dir=t;await myScan()}}}catch(e){MYF.dir=was;toast('The folder could not be read.'+myHint(),7000);return false}
  MYF.sess=null;await tlRead();$('tlist').hidden=false;tableRows();toast(MYF.list.length?MYF.list.length+' tables in '+MYF.dir.name:'No tables (.vpx, .vpt or .zip) in '+MYF.dir.name,5000);return true}
async function chooseFile(){if(myCan()&&!myRefused(MYF.plainF)){let h=null;try{h=(await window.showOpenFilePicker({id:'tables',types:[{description:'Pinball tables',accept:{'application/zip':['.zip'],'application/octet-stream':['.vpx','.vpt']}}]}))[0]}catch(e){MYF.plainF=performance.now();myAgain('file','');return}
    if(h){let f=null;try{f=await h.getFile()}catch(_){toast('The browser is not allowed to read '+h.name+'.'+myHint(),9000);return}if(await myReads(f))askThen(()=>openRemembered(h,f));return}}
  $('fTable').click()}
// opens it and remembers it, if it really was a table
async function openRemembered(h,f){await myKeep(h);f.$h=true;await openTableFile(f);const F=TABLE.J&&TABLE.J.from;if(lastErr||!F||(F.download||F.file)!==f.name)await myForget(f.name)}
// the file of a table in the list: {f} when it can be read, {no:reason} otherwise. quiet: don't let the browser ask
async function myFile(t,quiet){if(t.fh==='sess'){const f=MYF.sess&&MYF.sess.get(t.n);return f?{f:new File([f],f.name,{lastModified:f.lastModified}),s:1}:{no:'none'}}
  const d=t.fh==='dir',h=d?MYF.dir:MYF.files[t.n];if(!h)return {no:'none'};
  try{let p=await h.queryPermission({mode:'read'});if(p!=='granted'){if(quiet)return {no:'ask'};p=await h.requestPermission({mode:'read'});if(p!=='granted')return {no:'denied'}}
    if(!d)return {f:await h.getFile()};if(!MYF.scanned)await myScan();const q=MYF.list.find(q=>q.n===t.n);if(!q)return {no:'gone'};let at=h;for(const s of q.p.slice(0,-1))at=await at.getDirectoryHandle(s);return {f:await(await at.getFileHandle(q.p[q.p.length-1])).getFile()}}
  catch(e){return {no:e.name==='NotFoundError'?'gone':e.name==='SecurityError'||e.name==='NotAllowedError'?'click':'error',e}}}
// a table of the list without a server: from its remembered file, else from the converted copy, else the file window
async function openSaved(t,start){$('tlist').hidden=true;let r=await myFile(t,!!t.key||start||!!XR.session);
  if(r.f){if(!r.s)r.f.$h=true;await openTableFile(r.f);return}
  if(r.no==='gone'&&t.fh==='file')await myForget(t.n);
  if(t.key&&await openKeptCopy(t)){if(r.no==='gone')toast('The file '+t.n+' is gone from this computer: opened the game\'s own copy',6000);return}
  if(t.key&&!start&&!XR.session){t.key='';r=await myFile(t,false);if(r.f){r.f.$h=true;await openTableFile(r.f);return}}
  if(start){toast('To go on with '+t.n+', press Table and choose it',8000);return}
  if(XR.session){toast('This table needs its file: open it outside VR/AR first',5000);return}
  if(r.no==='denied'){toast('The browser was not allowed to read '+t.n,5000);return}
  if(navigator.userActivation&&!navigator.userActivation.isActive){toast('This table needs its file: press Table and choose it with the mouse, a tap or a key ('+t.n+')',8000);return}
  toast((r.no==='gone'?'It is not there any more. ':'')+'Choose the file '+t.n,8000);await chooseFile()}
async function openKeptCopy(t){VER.list=[];loadBegin(t.n);let ok=false;try{lastErr='';if(/[?&](comet\b|make=|table=)/i.test(location.search))history.replaceState(null,'',location.pathname);
    try{localStorage.setItem('vpjs-opening',t.n)}catch(_){}CURBLOB={size:0};CURMD5=null;PROB.clear();ok=await openKept(t.key,t.key.split('|')[0]);if(ok)lastDB('readwrite',st=>st.put({name:t.n,key:t.key},'last')).catch(()=>{});else try{localStorage.removeItem('vpjs-opening')}catch(_){}
  }catch(e){ok=true;if(LOAD.stop){loadEnd();loadBack()}else showErr('Could not load '+t.n+': '+e.message)}finally{loadEnd()}return ok}
// after a reload, or Reset table
async function openAgain(l,start){await MYF.ready;const t=((await savedList())||[]).find(t=>t.n===l.name)||{n:l.name,key:l.key||'',local:true};if(!t.key&&l.key)t.key=l.key;await openSaved(t,start)}
