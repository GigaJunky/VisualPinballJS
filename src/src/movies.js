// ---------------------------------------------------------------- a table's movies (PinUP Player): on the backglass, and in a corner while that is out of view
// Some tables' scripts pick movies for the screens of a cabinet: PuPlayer.PlayListPlayex screen, folder, file, volume, force. The movies lie as folders in the table's own zip; they are read
// from there one at a time when they are asked for (nothing is unpacked or kept). Only the backglass (screen 2) is shown; packs that work by a list of triggers (.pup files) are not supported
const PUP={on:false,files:new Map(),z:null,S:null,tex:null,cache:new Map(),snd:new Map(),n:0,panel:false,local:null,t:0};
function pupSet(v){OPT.pup=v;optSave();$('bPup').textContent='Movies: '+v;if(PUP.S&&PUP.S.cur&&!PUP.S.v&&v!=='off')pupStart(PUP.S.bg||PUP.S.cur)}
// off at first on phones and older headsets; a Quest 3 plays them well (the user, 12/25)
const pupOpt=()=>OPT.pup||(/Quest 3/i.test(navigator.userAgent)?'on':/Android|iPhone|iPad|Mobile|OculusBrowser|Quest/i.test(navigator.userAgent)||/Mac/.test(navigator.userAgent)&&navigator.maxTouchPoints>1?'off':'on');
const PUPFILE=/\.(mkv|mp4|webm|m4v)$/i;
function pupReset(){const S=PUP.S;PUP.S=null;PUP.on=false;PUP.z=null;PUP.files=new Map();PUP.cache.clear();PUP.snd.clear();PUP.n++;if(S)for(const v of [S.v,S.nv])pupDrop(v);if(PUP.tex){gl.deleteTexture(PUP.tex);PUP.tex=null}$('mov').hidden=true;PUP.panel=false}
function pupDrop(v){if(!v)return;try{pupHush(v);v.pause();if(v.$g)v.$g.disconnect();v.removeAttribute('src');v.load()}catch(_){}if(v.$u)URL.revokeObjectURL(v.$u);v.remove()}
// before the script starts: are there movies in the zip this table came from?
async function pupLoad(J){pupReset();const F=J.from||{};if(!(F.addons||[]).some(a=>/^pinupplayer\./i.test(a)))return;const my=PUP.n;
  try{let z=PUP.local&&PUP.local.n===F.download?PUP.local.z:null;if(!z){await TLIST.ready;const t=F.download&&TLIST.items&&TLIST.items.find(t=>t.n===F.download);if(!t||!/\.zip($|\?)/i.test(t.u))return;z=await ZIP.open(await lazyFile(t.u))}
    if(my!==PUP.n)return;const M=new Map();for(const n of z.names()){const p=n.split('/');if(p.length<2||!PUPFILE.test(n))continue;const d=p[p.length-2].toLowerCase();if(!M.has(d))M.set(d,[]);M.get(d).push(n)}
    if(!M.size)return;PUP.files=M;PUP.z=z;PUP.on=true;PUP.S={cur:null,next:null,bg:null,last:null,v:null,nv:null,vol:1,tok:0};let k=0;for(const a of M.values())k+=a.length;console.log('movies: '+k+' in the zip')}catch(e){console.log('movies: '+e.message)}}
function pupFind(dir,file){const a=PUP.files.get(dir.toLowerCase().split(/[\\/]/).pop());if(!a)return null;const f=file.toLowerCase().trim();if(!f)return a[Math.floor(Math.random()*a.length)];const b=n=>n.split('/').pop().toLowerCase();return a.find(n=>b(n)===f)||a.find(n=>b(n).replace(PUPFILE,'')===f.replace(PUPFILE,''))||null}
function pupPlay(dir,file,vol){const S=PUP.S,n=pupFind(dir,file);if(!n){const k=dir+'/'+file;if(!SCR.warned.has('pup '+k)){SCR.warned.add('pup '+k);console.log('movie not in the zip: '+k)}S.last=null;return}
  const e={n,vol:clamp(vol/100,0,1),t:performance.now(),bg:false};S.last=e;
  /* a short clip and the movie to come after it are often asked for in one go: the clip is shown first */if(S.cur&&!S.cur.bg&&S.cur.n!==n&&e.t-S.cur.t<250)S.next=e;else{S.next=null;pupStart(e)}}
async function pupStart(e){const S=PUP.S,my=PUP.n,tok=++S.tok;S.cur=e;if(pupOpt()==='off')return;
  try{let b=PUP.cache.get(e.n);if(!b){const x=e.n.split('.').pop().toLowerCase();b=await PUP.z.blobOf(e.n,x==='mp4'||x==='m4v'?'video/mp4':'video/webm');if(b.arrayBuffer&&!(b instanceof Blob))b=new Blob([await b.arrayBuffer()],{type:'video/webm'})}
    if(my!==PUP.n)return;PUP.cache.delete(e.n);PUP.cache.set(e.n,b);while(PUP.cache.size>5)PUP.cache.delete(PUP.cache.keys().next().value);pupVoice(e.n,b);if(tok!==S.tok)return;
    if(S.nv){pupDrop(S.nv);S.nv=null}const v=document.createElement('video');S.nv=v;v.playsInline=true;v.$e=e;v.$u=URL.createObjectURL(b);v.preload='auto';v.loop=e.bg;v.muted=true;v.src=v.$u;
    v.onended=()=>{if(my===PUP.n&&S.v===v)pupNext()};v.onerror=()=>{if(my!==PUP.n||S.nv!==v&&S.v!==v)return;const k='movie can\'t be played here: '+e.n.split('/').pop();if(!SCR.warned.has(k)){SCR.warned.add(k);console.log(k)}if(S.nv===v){S.nv=null;pupDrop(v);e.bad=true;if(!e.bg)pupNext()}};
    /* the movie before stays in the picture until this one has its first picture */v.onloadeddata=()=>{if(my!==PUP.n||S.nv!==v){pupDrop(v);return}S.nv=null;const o=S.v;S.v=v;$('mov').replaceChildren(v);pupDrop(o);pupSound(v);if(!G.paused)v.play().catch(()=>{})}
  }catch(x){if(my===PUP.n)console.log('movie '+e.n.split('/').pop()+': '+x.message)}}
function pupNext(){const S=PUP.S,e=S.next||(S.bg&&!S.bg.bad?S.bg:null);S.next=null;if(e){e.t=0;pupStart(e)}}
// movies with Dolby AC-3 sound, which most browsers don't play: ours (ac3.js) works in a worker of its own; the result is kept for the last few movies
const AC3={w:null,id:0,wait:new Map(),need:null};
function pupVoice(n,b){if(!/\.mkv$/i.test(n)||PUP.snd.has(n))return;if(AC3.need===null){const v=document.createElement('video');AC3.need=!v.canPlayType('audio/mp4; codecs="ac-3"')}if(!AC3.need)return;
  if(!AC3.w)try{AC3.w=new Worker(URL.createObjectURL(new Blob(['const A=('+ac3Lib+')();onmessage=async m=>{const {id,b}=m.data;let r={};try{const s=A.mkvSound(new Uint8Array(await b.arrayBuffer()));if(s&&s.codec==="A_AC3"&&(s.comp<0||s.comp===3)){const d=A.ac3Decode(s.data);let p=0;for(const c of [d.l,d.r])for(let i=0;i<c.length;i+=7)p=Math.max(p,Math.abs(c[i]));r=p>0.0005?{l:d.l,r:d.r,rate:d.rate,t0:s.t0}:{}}}catch(e){r={err:e.message}}postMessage({id,...r},r.l?[r.l.buffer,r.r.buffer]:[])}'],{type:'text/javascript'})));AC3.w.onmessage=m=>{const f=AC3.wait.get(m.data.id);AC3.wait.delete(m.data.id);if(f)f(m.data)}}catch(e){AC3.need=false;return}
  const my=PUP.n,id=++AC3.id;PUP.snd.set(n,null);while(PUP.snd.size>5){const k=PUP.snd.keys().next().value;PUP.snd.delete(k)}AC3.wait.set(id,r=>{if(my!==PUP.n||!PUP.snd.has(n))return;if(r.err)console.log('movie sound '+n.split('/').pop()+': '+r.err);if(r.l)PUP.snd.set(n,r)});AC3.w.postMessage({id,b})}
function pupHush(v){if(v.$q){try{v.$q.stop();v.$q.disconnect()}catch(_){}v.$q=null}}
function pupSpeak(v){const r=PUP.snd.get(v.$e.n);if(!r)return false;const ac=SND.ac,now=ac.currentTime;if(v.paused||v.seeking||v.ended||v.readyState<2){pupHush(v);return true}
  if(!r.buf){r.buf=ac.createBuffer(2,r.l.length,r.rate);r.buf.copyToChannel(r.l,0);r.buf.copyToChannel(r.r,1);r.l=r.r=null}
  if(!v.$h){v.$h=ac.createGain();v.$h.connect(SND.mus);v.$g=v.$h;v.$k=undefined}
  const at=v.currentTime-r.t0;if(v.$q&&Math.abs(now-v.$q0-at)>0.12&&now-v.$q1>0.4)pupHush(v);  /* out of step with the picture, or the movie began again */
  if(!v.$q&&at>=0&&at<r.buf.duration-0.05){const q=v.$q=ac.createBufferSource();q.buffer=r.buf;q.connect(v.$h);q.start(0,at);v.$q0=now-at;v.$q1=now}return true}
// its sound goes with the music (and its slider), once the browser allows sound
function pupSound(v){if(!v||!SND.ac||SND.ac.state!=='running')return;if(!pupSpeak(v)&&!v.$g&&!PUP.snd.has(v.$e.n))try{v.$g=SND.ac.createGain();SND.ac.createMediaElementSource(v).connect(v.$g);v.$g.connect(SND.mus);v.muted=false}catch(e){console.log('movie sound: '+e.message)}
  if(v.$g){const k=v.$e.vol*PUP.S.vol;if(v.$k!==k){v.$k=k;v.$g.gain.setTargetAtTime(k,SND.ac.currentTime,0.05)}}}
// the object the script gets from CreateObject("PinUpPlayer.PinDisplay")
function pupObject(){const BG=2,num=v=>vbNum(v)||0,is=s=>PUP.on&&num(s)===BG;const api={$type:'PinUpPlayer',init(){},setscreen(){},setscreenex(){},hide(){},show(){},playlistadd(){},
    playlistplayex(s,d,f,vol){if(is(s))pupPlay(vbStr(d),vbStr(f),num(vol))},playlistplay(s,d){if(is(s))pupPlay(vbStr(d),'',100)},
    setbackground(s,on){if(!is(s))return;const S=PUP.S;if(!num(on)){if(S.bg)S.bg.bg=false;S.bg=null;if(S.v)S.v.loop=false;return}const e=S.last;if(!e)return;if(S.bg&&S.bg!==e)S.bg.bg=false;e.bg=true;S.bg=e;for(const v of [S.v,S.nv])if(v&&v.$e===e)v.loop=true},
    playstop(s){if(!is(s))return;const S=PUP.S;S.next=null;if(S.cur&&!S.cur.bg)pupNext()},setvolume(s,v){if(is(s))PUP.S.vol=clamp(num(v)/100,0,1)},volumecurrent(s,v){this.setvolume(s,v)},
    sendmsg(m){let j;try{j=JSON.parse(vbStr(m))}catch(_){return}if(num(j.mt)===301&&is(j.SN)&&num(j.FN)===11){if(PUP.S.last)PUP.S.last.vol=clamp(num(j.VL)/100,0,1)}}};
  return new Proxy(api,{get:(t,k)=>k in t?t[k]:k==='$api'?false:SCR.ghost('PuPlayer.'+String(k)),set:()=>true})}
// once a picture: the movie's newest picture goes to the graphics card; pause with the game
function pupTick(){const S=PUP.S;if(!S||!S.v)return;const v=S.v,stop=G.paused||LOAD.on||pupOpt()==='off';if(stop!==v.paused&&!v.ended){if(stop)v.pause();else v.play().catch(()=>{})}pupSound(v);
  if(v.readyState<2||pupOpt()==='off'||v.$ct===v.currentTime&&PUP.tex)return;if(v.$e.bg&&XR.session&&performance.now()-PUP.t<30)return;v.$ct=v.currentTime;PUP.t=performance.now();
  gl.activeTexture(gl.TEXTURE0);if(!PUP.tex){PUP.tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,PUP.tex);for(const [a,b] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b)}else gl.bindTexture(gl.TEXTURE_2D,PUP.tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);try{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,v)}catch(_){}gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false)}
const pupTex=()=>PUP.tex&&PUP.S&&PUP.S.v&&pupOpt()!=='off'?PUP.tex:TX.bg;
// the corner screen, while the backglass isn't (nearly) whole in the picture or is small
function pupPanel(proj,view){const el=$('mov');const live=!(PUP.S&&PUP.S.v)&&BGL.on&&BGL.used;  /* no movie: a live backglass (b2s.js) shows there instead */
  if(!live&&(!PUP.S||!PUP.S.v)||(live?OPT.pup==='off'||OPT.pup==='backglass only'||document.body.classList.contains('touch'):pupOpt()!=='on')||LOAD.on||S2.on&&S2.mode()!=='score'||document.body.classList.contains('touch')&&innerWidth<innerHeight){if(!el.hidden)el.hidden=true;return}
  if(live&&el.firstChild!==BGL.cv){el.replaceChildren(BGL.cv);el.style.aspectRatio=BGL.cv.width+'/'+BGL.cv.height}else if(!live&&el.style.aspectRatio)el.style.aspectRatio='';
  const {yb,zf,top,hw}=MESH.bb,VP=M4.mul(proj,M4.mul(view,TW)),y0=yb+0.25,y1=yb+top-0.05;let ok=true,x0=9,x1=-9;for(const [x,y] of [[-hw+.04,y0],[hw-.04,y0],[hw-.04,y1],[-hw+.04,y1]]){const p=M4.pt(TLi,[x,y,zf]),w=VP[3]*p[0]+VP[7]*p[1]+VP[11]*p[2]+VP[15];if(w<=0.01){ok=false;break}const X=(VP[0]*p[0]+VP[4]*p[1]+VP[8]*p[2]+VP[12])/w,Y=(VP[1]*p[0]+VP[5]*p[1]+VP[9]*p[2]+VP[13])/w;if(Math.abs(X)>1.02||Math.abs(Y)>1.12){ok=false;break}x0=Math.min(x0,X);x1=Math.max(x1,X)}
  const now=performance.now(),want=!(ok&&(x1-x0)/2*innerWidth>200);if(want===!el.hidden)PUP.pt=now;else if(now-(PUP.pt||0)>350){el.hidden=!want;PUP.pt=now}el.classList.toggle('l',OPT.dmd==='right')}
addEventListener('visibilitychange',()=>{const v=PUP.S&&PUP.S.v;if(v&&document.hidden){v.pause();pupHush(v)}});
