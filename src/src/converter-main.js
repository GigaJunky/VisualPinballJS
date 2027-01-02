function helpersFor(src){const order=[],missing=[],seen=new Set();
  const visit=(code)=>{const re=/GetTextFile\s*\(\s*"([^"]+\.vbs)"|^[ \t]*LoadV(?:PM|PMALT|BSFiles)\b[ \t]*(?:"[^"]*"[ \t]*,[ \t]*)?"([^"]+\.vbs)"/gim;let m;while((m=re.exec(code))){m[1]=m[1]||m[2];const n=m[1].split(/[\\/]/).pop().toLowerCase();if(seen.has(n))continue;seen.add(n);
      const h=HELPERS.get(n);if(!h){missing.push(m[1]);continue}visit(h);order.push(n)}};
  visit(src);return {order,missing}}
// a table for a real machine starts VPinMAME with the machine's ROM: LoadVPM "…", "WPC.VBS", … and Controller.GameName = cGameName (a real ROM name)
function romTable(s){if(!/^[ \t]*LoadVPM(ALT)?[ \t]*\(?[ \t]*"/im.test(s))return false;const g=/Const\s+cGameName\s*=\s*"([^"]*)"/i.exec(s);return !g?true:/^(demo|)$/i.test(g[1])?false:g[1]}
// helpers on threads of their own (this same code again), a few at a time
const SUBS={free:[],n:0,wait:[]};
function subWork(m){return new Promise((res,rej)=>{SUBS.wait.push([m,res,rej]);subNext()})}
function subNext(){while(SUBS.wait.length&&(SUBS.free.length||SUBS.n<(SUBS.max||Math.min(4,Math.max(2,(navigator.hardwareConcurrency||4)-1))))){let w=SUBS.free.pop();const [m,res,rej]=SUBS.wait.shift();if(!w)try{w=new Worker(self.location.href);SUBS.n++}catch(e){rej(e);continue}
  const end=()=>{if(SUBS.wait.length)SUBS.free.push(w);else{w.terminate();SUBS.n--}subNext()};
  w.onmessage=e=>{if(e.data.subErr){const x=new Error(e.data.subErr);x.exr=true;rej(x)}else res(e.data);end()};w.onerror=e=>{if(e.preventDefault)e.preventDefault();rej(new Error(e.message||'stopped'));w.terminate();SUBS.n--;subNext()};
  w.postMessage(m,m.data&&m.data.buffer?[m.data.buffer]:[])}}
// a phone or headset shows pictures no larger than this (getTex in packs.js), and unpacking the very large ones each time the table opens takes it seconds: they are kept at that size
async function shrinkOne(data,mime,max){const b=await createImageBitmap(new Blob([data],{type:mime})),k=max/Math.max(b.width,b.height);if(!(k<1)){b.close();return {same:true}}const w=Math.max(1,Math.round(b.width*k)),h=Math.max(1,Math.round(b.height*k)),cv=new OffscreenCanvas(w,h),g=cv.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(b,0,0,w,h);b.close();return {data:new Uint8Array(await (await cv.convertToBlob({type:'image/webp',quality:0.96})).arrayBuffer())}}
async function shrinkAll(json,files){const J=json,B=new Set((J.meshes||[]).filter(m=>m.unlit&&m.image).map(m=>m.image)),S=new Set((J.meshes||[]).filter(m=>m.glow&&m.image).map(m=>m.image)),K=J.keys||{},pfm=(J.meshes||[]).find(m=>m.unlit&&m.image&&/playfield/i.test(m.obj||'')),pfS=pfm&&pfm.image;
  await Promise.all(files.filter(f=>/^images\/.*\.(png|webp|jpe?g)$/i.test(f.name)&&f.data.length>1.5e6&&!K[f.name]).map(async f=>{const max=B.has(f.name)&&S.size?B.size>3&&f.name!==pfS?2896:4096:2048;try{const r=await subWork({job:'shrink',data:f.data.slice(),mime:'image/'+f.name.split('.').pop().toLowerCase().replace('jpg','jpeg'),max});if(r.data&&r.data.length<f.data.length)f.data=r.data}catch(e){console.log('smaller copy of '+f.name+': '+e.message)}}))}
// a light of the table itself whose brightness or size the user changed: what it was before goes along, so that more is always more (vpx-convert.js)
function lightMarks(I,ch){for(const n in ch){const c=ch[n],s=c.f&&c.f.set;if(!s||s.BWTH===undefined&&s.RADI===undefined)continue;const o=I[n]&&(I[n].NAME||'')===c.n?I[n]:I.find(i=>i.NAME===c.n);if(o&&o.type==='Light'&&!o.$own)s.$own=[o.BWTH===undefined?1:o.BWTH,o.RADI||50]}}
// lights put in with the editor, in a table it saved as .vpx: known by the way it writes them (editor.js, vpxOut)
function ownMarks(I){const k=I.some(i=>i.NAME==='EdScoreBox')?0.35:1;/* a whole table of the editor's own has them weaker */const fl=(i,k)=>{const b=(i.raw||{})[k];return b&&b.length>=4?new DataView(b.buffer,b.byteOffset).getFloat32(0,true):i[k]};for(const i of I){if(i.type!=='Light'||!i.BULT||!i.VCEN||/^GI[1-8]$/.test(i.NAME)||i.$own)continue;const P=i.pts||[],r=i.RADI||100;
  if(P.length===24&&P.every(p=>Math.abs(Math.hypot(p.x-i.VCEN[0],p.y-i.VCEN[1])-r)<r*0.002+0.05)){i.$own=1;i.BWTH=(i.BWTH||0)/k}
  else if(i.BHHI===2&&P.length===18&&fl(i,'FAPO')===2&&fl(i,'TRMS')===0.5){i.$own=1;i.BULT=false}}}
onmessage=async e=>{
  if(e.data.job){try{const d=e.data,r=d.job==='exr'?await exrWebp(d.data,d.N):await shrinkOne(d.data,d.mime,d.max);postMessage(r,r.data?[r.data.buffer]:[])}catch(x){postMessage({subErr:x.message||String(x)})}return}
  if(e.data.cam){try{postMessage({cam:VPX.cameraOf(e.data.cam)})}catch(x){postMessage({error:x.message})}return}
  if(e.data.notes){try{postMessage({notes:VPX.notes(e.data.notes)})}catch(x){postMessage({error:x.message})}return}
  let {buf,name,extra,helpers}=e.data;SUBS.max=extra&&extra.small?2:0;HELPERS=new Map(Object.entries(helpers||{}));
  try{
    postMessage({progress:0.02,stage:'reading'});
    const made=/^JSGEN\n([^\n]{1,40})/.exec(new TextDecoder().decode(new Uint8Array(buf,0,Math.min(60,buf.byteLength))));
    let T=made?await GEN.make(made[1]):VTAB.is(buf)?VTAB.read(buf):await VPX.read(buf,()=>{});const lost=[];if(T.ed&&!T.mod)for(const i of T.items)if(i.type==='Light'&&i.BULT&&!(i.BWTH===5&&/^GI[1-8]$/.test(i.NAME)))i.$own=1;/* lights put in with the editor */if(!T.ed&&!made)ownMarks(T.items);if(extra&&extra.mod){const M=VTAB.read(extra.mod);for(const i of M.add||[])if(i.type==='Light')i.$own=1;lightMarks(T.items,M.ch||{});const nm=(M.info||{}).TableName||extra.modName||'';T=VMOD.apply(T,M,lost);T.$mod={name:nm,by:(M.info||{}).AuthorName||'',of:(T.info||{}).TableName||M.base.name||'',miss:lost.slice(0,40)};if(nm)T.info={...T.info,TableName:nm};extra={...extra};delete extra.mod}if(T.ed){const locked=T.script&&/[\x00-\x08\x0e-\x1f]{2}/.test(T.script.slice(0,4000));if(!locked){T.script=VMOD.ruled(T);const tm=VMOD.timers(T);if(tm.length)T.items=T.items.concat(tm)}}buf=e.data.buf=null;
    postMessage({progress:0.1,stage:'building'});
    const r=await convert(T,name,{img:0,script:true,vbs:false,key:'game'},p=>postMessage({progress:0.1+p*0.85,stage:p<0.5?'building':'pictures'}),extra||{});
    const files=r.files.map(f=>({name:f.name,data:f.data instanceof Uint8Array?f.data:new Uint8Array(f.data)}));
    if(extra&&extra.small&&!made){postMessage({progress:0.97,stage:'smaller pictures'});SUBS.max=1;/* one of them can take 250 MB unpacked */await shrinkAll(r.json,files)}
    const hp=helpersFor(extra&&extra.vbs||T.script||'');
    postMessage({json:r.json,files,used:hp.order,missing:hp.missing,rom:romTable(extra&&extra.vbs||T.script||'')},files.map(f=>f.data.buffer).filter((b,i,a)=>a.indexOf(b)===i&&b.byteLength===files.find(x=>x.data.buffer===b).data.byteLength));
  }catch(err){postMessage({error:err&&err.message||String(err)})}
};
