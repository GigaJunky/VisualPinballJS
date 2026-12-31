// ---------------------------------------------------------------- the pinball server (pinball-server.js in the game's folder): it keeps the table status of all devices together.
// Only when that server runs the page: live-server and web sites don't answer, and then everything stays in this browser as before
const CEN={on:false,id:'',sent:new Map(),game:0,told:false,others:[],busy:false};
const cenName=()=>{let d='';try{d=localStorage.getItem('vpjs-device')||''}catch(_){}const u=navigator.userAgent;return d||(/Quest|OculusBrowser/.test(u)?'Quest':/Android/.test(u)?(/Mobile/.test(u)?'Phone':'Tablet'):/iPhone/.test(u)?'iPhone':/iPad/.test(u)?'iPad':/Windows/.test(u)?'Windows PC':/Mac/.test(u)?'Mac':/Linux/.test(u)?'Linux PC':'Computer')};
function cenId(){let d='';try{d=localStorage.getItem('vpjs-devid')||''}catch(_){}if(!/^[a-z0-9]{6,20}$/.test(d)){d='';for(const b of crypto.getRandomValues(new Uint8Array(12)))d+='abcdefghijkmnpqrstuvwxyz23456789'[b&31];try{localStorage.setItem('vpjs-devid',d)}catch(_){}}return d}
const cenPost=(u,o,last)=>fetch(u,{method:'POST',headers:{'Content-Type':'application/json','X-Pinball':'1'},body:JSON.stringify({id:CEN.id,name:cenName(),browser:BROWSER,game:VERSION,...o}),keepalive:!!last}).then(async r=>{if(!r.ok)throw new Error((await r.json().catch(()=>({}))).error||r.status);return r.json()});
// only what changed since the last time
async function cenSend(last){if(!CEN.on||CEN.busy&&!last)return;const T={},H=[];for(const k in STATS){const e=STATS[k];if(!e||!e.loads)continue;const o={...e,fps:fpsLines(e).join(' | ')},h=JSON.stringify(o)+cenName();if(CEN.sent.get(k)!==h){T[k]=o;H.push([k,h])}}
  if(!H.length)return;CEN.busy=true;try{const r=await cenPost('/api/status',{tables:T},last);for(const [k,h] of H)CEN.sent.set(k,h);cenGame(r.game)}catch(e){console.log('pinball server: '+e.message)}finally{CEN.busy=false}}
// the game itself was replaced on the server: say so once, and never reload in the middle of a game
function cenGame(t){if(!t)return;if(!CEN.game)CEN.game=t;else if(t!==CEN.game&&!CEN.told){CEN.told=true;toast('There is a new version of the game: reload the page to get it',8000)}}
async function cenGet(){if(!CEN.on)return;try{CEN.others=((await(await fetch('/api/status',{cache:'no-store'})).json()).devices||[]).filter(d=>d.id!==CEN.id)}catch(_){}}
// what the other devices say about a table, one line each; by checksum, or by file name for a table not opened here yet
function cenLines(md5,file){const L=[];for(const d of CEN.others){const e=md5&&d.tables[md5]||!md5&&file&&Object.values(d.tables).filter(e=>e.file===file).sort((a,b)=>(b.lastT||0)-(a.lastT||0))[0];if(e)L.push(d.name+': '+[e.play||'no verdict yet',Math.round((e.secs||0)/60)+' min',e.best?'best '+Number(e.best).toLocaleString():'',e.fix||''].filter(Boolean).join(' · '))}return L}
const cenDebug=()=>{if(CEN.on)cenPost('/api/debug',{text:debugInfo()}).then(()=>toast('Copied, and saved in the saves folder',3000),()=>{})};
// high scores and favorites, the same on every device. All that one table saved is a group; a group goes up when it changed here since the last time and comes down when it is newer there. The server merges when both changed (pinball-server.js).
// The table on screen holds its scores in its own memory: what comes in for it waits until it is opened the next time
const SHR={used:new Set(),rev:0,now:null,old:false,off:()=>OPT.share==='off'||localStorage.getItem('vpjs-nosync')==='1'},LSJ=(k,d)=>{try{return JSON.parse(localStorage.getItem(k)||'')||d}catch(_){return d}},LSW=(k,v)=>{try{localStorage.setItem(k,typeof v==='string'?v:JSON.stringify(v))}catch(_){}};
function shrGroup(k){if(k==='pinjs-hi')return ['hi','hi'];if(k.startsWith('pinjs-nv-'))return ['nv:'+k.slice(9),'nv'];if(!k.startsWith('pinjs-val-'))return null;const r=k.slice(10),i=r.lastIndexOf('-');return i<1||/option|setting|volume|bright/i.test(r.slice(i+1))?null:['val:'+r.slice(0,i),r.slice(i+1)]}
const shrKey=(g,k)=>g==='hi'?'pinjs-hi':g.startsWith('nv:')?'pinjs-nv-'+g.slice(3):'pinjs-val-'+g.slice(4)+'-'+k,shrUse=k=>{const g=shrGroup(k);if(g)SHR.used.add(g[0])},shrHash=v=>{let h=5381;for(const k of Object.keys(v).sort())for(const c of k+'='+v[k]+'\n')h=(h*33^c.charCodeAt(0))>>>0;return h};
function shrLocal(){const G={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i),g=shrGroup(k);if(g)(G[g[0]]=G[g[0]]||{})[g[1]]=localStorage.getItem(k)}return G}
function shrPut(g,v){for(const k in v)LSW(shrKey(g,k),v[k]);if(g==='hi')G.hi=Math.max(G.hi,+v.hi||0)}
function shrSync(last){if(!CEN.on||SHR.old||SHR.off())return Promise.resolve();return SHR.now||(SHR.now=shrRun(last).catch(e=>console.log('shared scores: '+e.message)).finally(()=>{SHR.now=null}))}
async function shrRun(last){const st=LSJ('vpjs-sync',{});let wait=false;
  if(!last){const r=await fetch('/api/scores?since='+SHR.rev,{cache:'no-store'});if(r.status===404){SHR.old=true;$('bShare').textContent='Share scores: restart the server';return}if(!r.ok)throw new Error(r.status);const j=await r.json(),L=shrLocal();SHR.last=j.favs;
    for(const g in j.groups){const q=j.groups[g],s=st[g],l=L[g];if(s&&q.r<=s.r||l&&(!s||shrHash(l)!==s.h))continue;if(SHR.used.has(g)){wait=true;continue}shrPut(g,q.v);st[g]={r:q.r,h:shrHash({...l,...q.v})}}
    if(!wait)SHR.rev=j.rev}
  const L=shrLocal(),up={};let n=0;for(const g in L){const s=st[g],h=shrHash(L[g]);if(s&&(s.h===h||s.w===h&&SHR.used.has(g)))continue;up[g]={base:s?s.r:0,v:L[g]};n++}
  const was=new Set(LSJ('vpjs-favsync',[])),add=[...FAV].filter(x=>!was.has(x)),del=[...was].filter(x=>!FAV.has(x));
  if(n||add.length||del.length||!last&&!SHR.fav){const had=new Set(FAV),j=await cenPost('/api/scores',{groups:up,fav:{add,del}},last);SHR.fav=true;
    for(const g in j.groups||{}){const q=j.groups[g],h=shrHash(up[g].v);if(shrHash(q.v)===h)st[g]={r:q.r,h};else if(!SHR.used.has(g)){shrPut(g,q.v);st[g]={r:q.r,h:shrHash({...shrLocal()[g],...q.v})}}else st[g]={...(st[g]||{r:0,h:-1}),w:h}}
    shrFavs(j.favs,had)}
  else if(!last){const j=SHR.last;if(j)shrFavs(j,new Set(FAV))}
  LSW('vpjs-sync',st)}
// the server's list, with what was starred or unstarred here while it was on its way
function shrFavs(L,had){if(!Array.isArray(L))return;const S=new Set(L);for(const x of FAV)if(!had.has(x))S.add(x);for(const x of had)if(!FAV.has(x))S.delete(x);FAV.clear();for(const x of S)FAV.add(x);LSW(FAVK,[...FAV]);LSW('vpjs-favsync',L)}
// before a table starts: its newest scores, but never a long wait for them
const shrOpen=()=>{SHR.used.clear();return Promise.race([shrSync(),new Promise(r=>setTimeout(r,1500))])};
CEN.ready=(async()=>{if(!BESIDE)return;try{const r=await fetch('/api/pinball',{cache:'no-store'});if(!r.ok||!/json/.test(r.headers.get('content-type')||''))return;const j=await r.json();if(!j.pinball)return;
    CEN.id=cenId();CEN.on=true;cenGame(j.game);$('bCen').hidden=false;$('bShare').hidden=false;shrSign();await shrSync();await cenSend();await cenGet();
    setInterval(()=>{if(!document.hidden||XR.session)cenSend()},10000);setInterval(()=>{if(!document.hidden||XR.session){cenGet();shrSync()}},60000);
    addEventListener('pagehide',()=>{cenSend(true);shrSync(true)});document.addEventListener('visibilitychange',()=>{if(document.hidden){cenSend(true);shrSync(true)}else shrSync()})}catch(_){}})();
const shrSign=()=>{$('bShare').textContent='Share scores: '+(SHR.off()?'off':'on')};
$('bShare').onclick=()=>{if(SHR.old){toast('Stop pinball-server.js and start it again: the new version can share scores',6000);return}OPT.share=OPT.share==='off'?'on':'off';optSave();shrSign();toast(SHR.off()?'Scores and favorites stay on this device':'High scores and favorites are the same on all your devices',4000);shrSync()};
$('bCen').onclick=()=>CEN.on?window.open('/status','_blank','noopener'):cenHand();
// The game on a web site (https) may not send to a server at home (http), but it may open its page: the status goes along behind the # and is saved there with one press.
// The server's page of all devices has a link here with ?home=its address; that is remembered, and only addresses in a home network count
const cenHome=()=>{let h='';try{const q=new URLSearchParams(location.search).get('home'),ok=u=>{try{const x=new URL(u);return x.protocol==='http:'&&/^(localhost|127\.\d+\.\d+\.\d+|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|[a-z0-9-]+(\.local)?)$/i.test(x.hostname)?x.origin:''}catch(_){return ''}};
  if(q!==null){h=ok(q);if(h)localStorage.setItem('vpjs-home',h);const u=new URL(location.href);u.searchParams.delete('home');history.replaceState(null,'',u.pathname+u.search);if(h)setTimeout(()=>toast('Connected. Options, Send status to my PC sends the table status there',7000),1500)}
  h=ok(localStorage.getItem('vpjs-home')||'')}catch(_){}return h};
async function cenHand(){const h=cenHome();if(!h)return;const T={};for(const k in STATS){const e=STATS[k];if(e&&e.loads)T[k]={...e,fps:fpsLines(e).join(' | ')}}
  const z=new Uint8Array(await new Response(new Blob([JSON.stringify({id:cenId(),name:cenName()+' (web site)',browser:BROWSER,game:VERSION,tables:T})]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());let s='';for(const b of z)s+=String.fromCharCode(b);
  statSave();location.href=h+'/receive#'+btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
if(!BESIDE&&cenHome()){$('bCen').textContent='Send status to my PC';$('bCen').title='Hands the table status to your own pinball server at home';$('bCen').hidden=false}
