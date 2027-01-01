// ---------------------------------------------------------------- several tables in one zip: older versions, other editions (desktop, cabinet, VR room). The player chooses once, and can change it in the options
const VER={zip:'',z:null,url:'',list:[],now:'',best:'',done:null,was:false};
const verKept=()=>{try{return JSON.parse(localStorage.getItem('vpjs-versions')||'{}')||{}}catch(_){return {}}};
const verKeep=(zip,n)=>{const o=verKept();o[zip]=n;try{localStorage.setItem('vpjs-versions',JSON.stringify(o))}catch(_){}};
// the version number in a file's name: "Diablo v1.0.3-DOF" 1.0.3, "PF081" 81; null without one
// or in its folder's when the file's has none like 1.2: "(1.1)[source]/The Last of Us (TBA 2018)"
function verNum(n){const f=n.split('/').pop().replace(/\.vp(?:[xt]|js)$/i,''),D=/\d+(?:\.\d+)+[a-z]?(?![a-z0-9])/i,d=!D.test(f)&&D.exec(n.split('/').slice(-2,-1)[0]||''),m=d?[d[0]]:f.match(/\d+(?:\.\d+)*[a-z]?(?![a-z0-9])/gi);return m?m[m.length-1].toLowerCase().split('.').map(p=>[parseInt(p,10),p.replace(/^\d+/,'')]):null}
function verCmp(a,b){for(let i=0;i<Math.max(a.length,b.length);i++){const p=a[i]||[0,''],q=b[i]||[0,''];if(p[0]!==q[0])return p[0]-q[0];if(p[1]!==q[1])return p[1]<q[1]?-1:1}return 0}
const verFit=(zip,x)=>{const zn=zip.toLowerCase();let m=0;for(const p of x.split('/').slice(0,-1).filter(Boolean))if(zn.includes(p.toLowerCase()))m=Math.max(m,p.length);return m};
// the one to take without asking: its folder matches the zip's name, then the highest version number when all of them have one, then the last by name
function verBest(zip,L){const fit=x=>verFit(zip,x),V=new Map(L.map(n=>[n,verNum(n)])),all=L.every(n=>V.get(n));
  return L.reduce((a,x)=>{const f=fit(x)-fit(a),c=f||(all?verCmp(V.get(x),V.get(a)):0);return c>=0?x:a},L[0])}
// what each zip holds is kept, so a table opened from its converted copy (without reading the zip) still knows its other versions; 1 = only one table
const verHeld=()=>{try{return JSON.parse(localStorage.getItem('vpjs-zips')||'{}')||{}}catch(_){return {}}},verHold=(zip,v)=>{const o=verHeld();o[zip]=v;try{localStorage.setItem('vpjs-zips',JSON.stringify(o))}catch(_){}};
const verList=(z,L)=>L.map(n=>{const q=z.entries.get(n.toLowerCase())||{};return {n,size:q.size||0,date:q.date||''}});
// called while a zip is being opened
async function verChoose(zip,z,L){VER.z=z;const l=verList(z,L);verHold(zip,l);return verPick(zip,l)}
async function verPick(zip,list){const L=list.map(v=>v.n);VER.zip=zip;VER.best=verBest(zip,L);VER.list=list;VER.now='';const k=verKept()[zip];let n=L.includes(k)?k:null;
  const clear=L.every(x=>x===VER.best||verFit(zip,x)<verFit(zip,VER.best)||verNum(x)&&verNum(VER.best)&&verFit(zip,x)===verFit(zip,VER.best)&&verCmp(verNum(x),verNum(VER.best))<0);  /* only older versions besides it: the newest, without asking */
  if(!n&&!clear&&!XR.session){loadEnd();try{n=await verAsk(false)}finally{loadBegin(zip)}if(n)verKeep(zip,n)}  /* in a headset the page can't be seen: the best one */
  VER.now=n||VER.best;return VER.now}
// a zip on the server that was converted before: which of its tables is wanted. {nm,isize} or null when it holds only one
async function verServer(t){VER.list=[];VER.zip='';VER.z=null;VER.url=t.u;if(!/\.zip$/i.test(t.n))return null;let l=verHeld()[t.n];
  if(!l)try{const f=await lazyFile(t.u),z=await ZIP.open(f),L=z.names().filter(n=>/\.vp(?:[xt]|js)$/i.test(n)&&!/(^|\/)__MACOSX\//.test(n));VER.z=z;l=L.length>1?verList(z,L):1;verHold(t.n,l)}catch(_){return null}
  if(!Array.isArray(l))return null;const n=await verPick(t.n,l),v=l.find(v=>v.n===n);return {nm:n.split('/').pop(),isize:v.size}}
function verAsk(change){return new Promise(done=>{const E=$('verp'),B=$('vpL'),L=[...VER.list].sort((a,b)=>{const p=verNum(a.n),q=verNum(b.n);return (b.n===VER.best)-(a.n===VER.best)||(p&&q?verCmp(q,p):0)||(a.n<b.n?-1:1)}),names=L.map(v=>v.n.split('/').pop()),twins=new Set(names).size<names.length,dates=new Set(L.map(v=>v.date)).size>1;
  if(VER.done)VER.done(null);optsShow(false);$('tlist').hidden=true;VER.was=!!G.paused;G.paused=true;if(SND.out)SND.out.gain.value=0;
  VER.done=r=>{VER.done=null;E.hidden=true;G.paused=VER.was;if(SND.out)SND.out.gain.value=PREF.sound?0.9:0;if(document.activeElement&&E.contains(document.activeElement))document.activeElement.blur();done(r)};
  $('vpT').textContent='This zip holds '+L.length+' tables';$('vpN').textContent='Which one do you want to play? It is remembered; you can change it in Options, Table version.';B.textContent='';
  L.forEach((v,i)=>{const b=document.createElement('button'),t=document.createElement('strong'),s=document.createElement('small'),dir=v.n.split('/').slice(-2,-1)[0]||'';t.textContent=names[i].replace(/\.vp(?:[xt]|js)$/i,'');
    s.textContent=[v.n===VER.best?'suggested':'',change&&v.n===VER.now?'open now':'',dates?v.date:'',v.size?Math.max(1,Math.round(v.size/1e6))+' MB':''].filter(Boolean).join(' · ')+(twins&&dir?' · folder '+dir:'');const w=document.createElement('small');w.className='chg';w.hidden=true;b.append(t,s,w);if(v.n===VER.best)b.className='best';b.onclick=()=>VER.done&&VER.done(v.n);B.append(b)});
  $('vpW').hidden=false;$('vpW').disabled=false;$('vpW').textContent='What changed?';$('vpW').onclick=()=>verDiff(L,[...B.children].map(b=>b.lastChild));$('vpX').textContent=change?'Cancel':'Open the suggested one, ask me again next time';$('vpX').onclick=()=>VER.done&&VER.done(null);E.hidden=false;B.scrollTop=0;B.firstChild.focus()})}
// What changed?: each version against the one before it, from the author's own notes, the remarks at the top of its script, and by comparing scripts and parts
async function verDiff(L,out){const W=$('vpW'),my=VER.done,on=()=>VER.done===my&&!!my;W.disabled=true;const N=[],lines=t=>String(t||'').split(/\r?\n/).map(s=>s.trim()).filter(Boolean),say=(e,t)=>{e.textContent=t;e.hidden=!t};
  let w=null;try{w=new Worker(URL.createObjectURL(new Blob([$('vpxw').textContent],{type:'text/javascript'})));if(!VER.z){if(!VER.url)throw new Error('open the zip again with the Table button first');W.textContent='Reading ...';VER.z=await ZIP.open(await lazyFile(VER.url))}const z=VER.z;
    for(let i=0;i<L.length&&on();i++){W.textContent='Reading '+(i+1)+' of '+L.length+' ...';const u=await z.bytes(L[i].n),b=u.byteOffset||u.byteLength!==u.buffer.byteLength?u.slice().buffer:u.buffer;
      N[i]=await new Promise(r=>{w.onmessage=e=>r(e.data.notes||null);w.onerror=()=>r(null);w.postMessage({notes:b},[b])});
      if(i&&N[i-1])say(out[i-1],verTell(N[i-1],N[i],L[i].n))}
    if(on()&&N[L.length-1])say(out[L.length-1],verTell(N[L.length-1],null,''))}catch(e){if(on())toast('Could not compare them: '+e.message)}
  if(w)w.terminate();if(on()){W.hidden=true;$('vpX').focus()}
  function verTell(a,b,than){const d=lines(a.info.TableDescription),had=b?new Set(lines(b.info.TableDescription).map(x=>x.toLowerCase())):null,sA=lines(a.script),out=[];
    let neu=had?d.filter(x=>!had.has(x.toLowerCase())):[];if(!neu.length&&b){const hs=new Set(lines(b.script));neu=sA.slice(0,250).filter(x=>/^'/.test(x)&&!hs.has(x)&&/[a-z]{3}/i.test(x)).map(x=>x.replace(/^'+\s*/,''))}
    if(neu.length){out.push(...neu.slice(0,9).map(x=>x.length>170?x.slice(0,167)+'...':x));if(neu.length>9)out.push('... and '+(neu.length-9)+' more lines')}
    if(b){const hs=new Set(lines(b.script)),as=new Set(sA),pa=new Set(a.parts),pb=new Set(b.parts),n=sA.filter(x=>!hs.has(x)).length,m=lines(b.script).filter(x=>!as.has(x)).length,add=[...pa].filter(x=>!pb.has(x)).length,del=[...pb].filter(x=>!pa.has(x)).length,q=(k,w)=>k+' '+w+(k===1?'':'s');
      out.push('Compared with '+than.split('/').pop().replace(/\.vp(?:[xt]|js)$/i,'')+': '+(n||m?'script '+q(n,'line')+' new, '+m+' gone':'same script')+'; '+(add||del?'parts '+add+' new, '+del+' gone':'same parts')+'.')}
    else if(d.length)out.push('The oldest here.');
    return out.join('\n')}}
// Options, Table version
async function verChange(){if(!VER.list.length)return;const n=await verAsk(true);if(!n||n===VER.now)return;const zip=VER.zip;askThen(async()=>{verKeep(zip,n);await reopenTable();if(VER.now!==n)toast('For the other version, open '+zip+' once more with the Table button',8000)})}
const verMany=()=>VER.list.length>1&&!!TABLE.vpx&&!TABLE.gen&&!!TABLE.J&&!!TABLE.J.from;
setInterval(()=>{const b=$('bVer');if(b&&!$('opts').hidden){b.hidden=!verMany();if(!b.hidden)b.textContent='Table version ('+VER.list.length+')'}},300);
$('bVer').onclick=()=>verChange();
// its keys must not work the flippers behind it
addEventListener('keydown',e=>{if($('verp').hidden)return;const F=[...$('verp').querySelectorAll('button')],i=F.indexOf(document.activeElement);if(e.key==='Escape'){e.preventDefault();if(VER.done)VER.done(null)}else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();F[(i+(e.key==='ArrowDown'?1:F.length-1))%F.length].focus()}e.stopImmediatePropagation()},true);
addEventListener('keyup',e=>{if(!$('verp').hidden)e.stopImmediatePropagation()},true);
