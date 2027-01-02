// ---------------------------------------------------------------- opening Visual Pinball tables directly (.vpx, or the .zip they were downloaded in)
// The table is read and converted on a background thread (so the page stays responsive) and the result is kept in the
// browser, so opening it again is quick. Helper scripts (core.vbs …) come from your Visual Pinball Scripts folder.
const CACHE_DB='pinjs-cache';
const cacheDB=(mode,fn)=>new Promise((res,rej)=>{const r=indexedDB.open(CACHE_DB,1);r.onupgradeneeded=()=>r.result.createObjectStore('t');r.onerror=()=>rej(r.error);
  r.onsuccess=()=>{const tx=r.result.transaction('t',mode),st=tx.objectStore('t'),q=fn(st);tx.oncomplete=()=>res(q&&q.result);tx.onerror=()=>rej(tx.error)}});
const toolDB=(mode,fn)=>new Promise((res,rej)=>{const r=indexedDB.open('pinjs-tool',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onerror=()=>rej(r.error);
  r.onsuccess=()=>{const tx=r.result.transaction('kv',mode),st=tx.objectStore('kv'),q=fn(st);tx.oncomplete=()=>res(q&&q.result);tx.onerror=()=>rej(tx.error)}});
// a converted table as one block in the browser's own file storage instead of the page's memory: Twilight Zone is 420 MB, too much for a phone to hold.
// Files are read out of it as they are needed, a few MB at a time
function blobPack(blob,idx){const m=new Map(idx.map(q=>[q[0].toLowerCase(),q])),CH=8388608;let at=-1,buf=null;
  const bytes=async n=>{const q=m.get(n.toLowerCase());if(!q)return null;const [,o,l]=q;if(l>CH/2)return new Uint8Array(await blob.slice(o,o+l).arrayBuffer());
    if(at<0||o<at||o+l>at+CH){at=o;buf=blob.slice(o,o+CH).arrayBuffer()}const a0=at,b=await buf;return new Uint8Array(b,o-a0,l)};
  return {has:n=>m.has(n.toLowerCase()),bytes,blobOf:async(n,type)=>{const q=m.get(n.toLowerCase());return q?blob.slice(q[1],q[1]+q[2],type||''):null},names:()=>[...m.keys()]}}
// joins the files into that block; the arrays are let go one by one
function toBlobPack(pack){if(!pack.files)return pack;const idx=[],parts=[];let o=0,run=[],n=0;const flush=()=>{if(run.length){parts.push(new Blob(run));run=[];n=0}};
  for(const f of pack.files){const d=f.data;if(!d)continue;idx.push([f.name,o,d.byteLength]);o+=d.byteLength;run.push(d);n+=d.byteLength;f.data=null;if(n>3e7)flush()}flush();
  pack.blob=new Blob(parts);pack.idx=idx;delete pack.files;return pack}
// looked for once, and kept: every miss would show as an error in the browser's console
const besideP={};
async function besideFiles(){const h={};for(const n of ['core.vbs','controller.vbs','b2s.vbs','ultradmd_options.vbs','vpmkeys.vbs'])try{const r=await fetch('Scripts/'+n);if(r.ok)h[n]=await r.text();else if(n==='core.vbs')break}catch(_){}return h}
async function besideZip(){const h={};for(const u of ['Scripts.zip','Tables/Scripts.zip'])try{const r=await fetch(u);if(!r.ok)continue;const z=await ZIP.open(await r.blob());for(const x of z.names())if(/\.vbs$/i.test(x)){const k=x.split('/').pop().toLowerCase();if(!h[k])h[k]=new TextDecoder('windows-1252').decode(await z.bytes(x))}break}catch(_){}return h}
async function helperScripts(){
  let h={};try{h=(await toolDB('readonly',st=>st.get('helpers')))||{}}catch(_){}
  // scripts copied next to the game (a "Scripts" folder, or a Scripts.zip there or in its Tables folder) also work – handy on the Quest. The ones chosen by the player come first
  if(BESIDE){h={...await(besideP.f||(besideP.f=besideFiles())),...h};if(!h['core.vbs'])h={...await(besideP.z||(besideP.z=besideZip())),...h}}
  return h;
}
let vpxWorker=null;
function workerConvert(buf,name,extra,onProgress){
  return new Promise((res,rej)=>{
    if(!vpxWorker)vpxWorker=new Worker(URL.createObjectURL(new Blob([$('vpxw').textContent],{type:'text/javascript'})));
    const w=vpxWorker,done=()=>{w.terminate();if(vpxWorker===w)vpxWorker=null;LOAD.kill=null};  /* the converter's memory is given back as soon as it is finished */
    LOAD.kill=()=>{done();rej(new Error('canceled'))};
    w.onmessage=e=>{const d=e.data;if(d.progress!==undefined)onProgress(d.progress,d.stage);else if(d.error){done();rej(new Error(d.error))}else{done();res(d)}};
    w.onerror=e=>{rej(new Error(e.message||'the converter stopped'));vpxWorker.terminate();vpxWorker=null};
    helperScripts().then(helpers=>{if(LOAD.stop)return;extra={...extra,small:POCKET};if(extra&&extra.helpers){Object.assign(helpers,extra.helpers);extra={...extra};delete extra.helpers}w.postMessage({buf,name,extra,helpers},[buf])});
  });
}
// the ROM sets (zips inside the table's zip): kept with the converted table, in this browser only
// a ROM file lying in the server's Tables/roms folder (or in Tables): the one the table asks for, else another version for the same machine
const romAt=set=>{const R=TLIST.roms,n=String(set||'').toLowerCase();if(!R||!R.size||!n)return null;if(R.has(n))return n;const p=n.split('_')[0],same=k=>{let i=0;while(i<k.length&&k[i]===n[i])i++;return i},model=k=>{const m=/_\d+(h?)[a-z]*$/.exec(k);return m?m[1]:'?'},sam=(VPM.family(n)||{}).sam,fits=k=>sam&&model(k)===model(n)?1:0;return [...R.keys()].filter(k=>k.split('_')[0]===p).sort((a,b)=>fits(a)-fits(b)||same(a)-same(b)||(a<b?-1:1)).pop()||null};  /* the most alike name: mtl_170hc takes mtl_170h (Limited Edition), not mtl_180 (Pro); on Stern S.A.M. the model comes before the version: twd_156h takes twd_160h, not twd_156 */
async function romHere(set){try{await TLIST.ready;const n=VPM.family(set)&&romAt(set);if(!n)return [];const get=async k=>{const r=await fetch(TLIST.roms.get(k));if(!r.ok)return [];const q=await ZIP.open(await r.blob()),out=[];for(const f of q.names())if(!f.endsWith('/'))out.push({name:'rom/'+n+'/'+f.split('/').pop(),data:new Uint8Array(await q.bytes(f))});return out};const out=await get(n);
  if(romHalf(set,out))for(const k of [...TLIST.roms.keys()].filter(k=>k!==n&&k.split('_')[0]===n.split('_')[0]).sort().reverse()){const more=(await get(k)).filter(f=>!/cpu|[bc]5/i.test(f.name.split('/').pop())&&!out.some(o=>o.name.toLowerCase()===f.name.toLowerCase()));if(!romHalf(set,[...out,...more])){out.push(...more);console.log('the other chips come from '+k+'.zip');break}}
  console.log('ROM '+n+'.zip taken from the roms folder');return out}catch(e){console.log('ROM '+set+': '+e.message);return []}}
async function romFiles(z,names){const out=[];for(const n of names){const m=/(?:^|\/)roms\/([^/]+)\.zip$/i.exec(n);if(!m)continue;try{const q=await ZIP.open(new Blob([await z.bytes(n)]));for(const f of q.names())if(!f.endsWith('/'))out.push({name:'rom/'+m[1].toLowerCase()+'/'+f.split('/').pop(),data:new Uint8Array(await q.bytes(f))})}catch(e){console.log('ROM set '+n+': '+e.message)}}
  for(const n of names){const m=/(?:^|\/)nvram\/([^/]+)\.nv$/i.exec(n);if(m)out.push({name:'rom/'+m[1].toLowerCase()+'/saved.nv',data:new Uint8Array(await z.bytes(n))})}  /* the settings and high scores saved by the machine */
  return out}
// a set can be just one new program chip (Star Wars 1.07 is a fan's update): without the display's chips the machine can't start. Those can come from another set of the same machine
const romHalf=(set,roms)=>{const fm=VPM.family(set)||roms.length&&VPM.family(roms[0].name.split('/')[1]);if(!fm||!fm.de||fm.se||fm.dmd!==2||!roms.length)return false;const c=VPM.chipsDe(new Map(roms.map(f=>[f.name.split('/').pop().toLowerCase(),f.data])));return !c.dmd||c.dmd.length<0x40000};
const romOK=(set,roms)=>roms.length&&!romHalf(set,roms)&&(VPM.family(set)||roms.some(f=>VPM.family(f.name.split('/')[1])));
// a real machine we can't run: its table still opens to look at, with free play (look.txt in the pack, startScript). The script stays in the pack but isn't started
const romWhy=(set,roms)=>{const nm=typeof set==='string'&&set?set:roms.length?roms[0].name.split('/')[1]:'',wpc=!!VPM.family(nm);if(romHalf(set,roms))return 'the ROM file '+roms[0].name.split('/')[1]+'.zip has only a part of the machine\'s chips (this one is an update of the main program). Put the complete ROM set, with the display and sound chips, in the Tables/roms folder as well';
  return wpc?'its rules are in the real machine\'s ROM chips: put the ROM file'+(nm?' ('+nm+'.zip)':'')+' in the Tables/roms folder (or in a "roms" folder inside the table\'s zip) to play it for real':'its rules are in the ROM chips of a kind of machine the game can\'t run yet'};
const fingerprint=async(b,key)=>{try{const h=await md5Async(b);if(key){const o=cidx();if(o[key]){o[key].md5=h;cidxSave(o)}}if(b===CURBLOB){CURMD5=h;statHashReady();if($('tinfo'))tableInfo()}}catch(_){}};  /* after the table is open, so it doesn't slow that down */
// the helper scripts are part of a kept table's key: choosing the Scripts folder later makes the table convert again with them
const packKey=async(name,size,time)=>{let hk='';try{hk=Object.keys((await helperScripts())||{}).sort().join(',')}catch(_){}return [name,size,time||0,CONVERTER,hk].join('|')};
async function openKept(key,name){NEED.key=key;let pack=null;try{pack=await cacheDB('readonly',st=>st.get(key))}catch(_){}loadChk();if(!pack)return false;
  /* converted before 0.9.311 with a glow picture that couldn't be read (Dark Chaos): again, once */
  if(pack.json&&!pack.json.exrV&&(pack.json.notes||[]).some(n=>/EXR pixel type/.test(n)))return false;
  /* converted before 0.9.322 without looking for its ROM, as its script has no space after LoadVPM (Fish Tales): again, once */
  {const j=pack.json;if(j&&!j.romV&&!j.gen&&j.from&&VPM.family(String(j.from.rom||''))&&!(pack.idx||[]).some(q=>/^rom\/|^look\.txt$/.test(q[0])))return false}
  /* converted before 1.2.0 with plastic inserts that are models: again, once, so they light up */
  {const j=pack.json;if(j&&!j.insV&&!j.gen&&(j.meshes||[]).filter(m=>m.glow).length<40&&(j.objects||[]).filter(o=>o.type==='Primitive'&&(/insert/i.test(o.img||'')||/^p\d+\w{0,4}$/i.test(o.name||''))).length>9)return false}
  /* converted before 1.1.0 with score wheels: again, once, for their pictures and places */
  {const j=pack.json;if(j&&!j.rlV&&!j.gen&&(j.objects||[]).some(o=>o.type==='DispReel'))return false}
  /* converted before 0.9.320: a metal part with a picture is as dark as its material says (R2-D2's head was too bright for his body) */
  {const j=pack.json;if(j&&!j.metV&&!j.gen&&j.from&&/^stwr_/i.test(String(j.from.rom||'')))return false}
  /* converted before 0.9.199 without a picture on its playfield: that may have been one that is kept as the table's screenshot, so convert this table again, once */
  /* opened only to look at by a version that couldn't run its machine: try again when this version may */
  {const j=pack.json;if(j&&j.lookV!==VERSION&&(pack.idx||[]).some(q=>q[0]==='look.txt')&&VPM.family(String(j.from&&j.from.rom||'')))return false}
  /* opened without its ROM before, and that lies in the roms folder now */
  if((pack.idx||[]).some(q=>q[0]==='look.txt')&&pack.json&&pack.json.from&&VPM.family(String(pack.json.from.rom||''))){try{await TLIST.ready}catch(_){}if(romAt(pack.json.from.rom))return false}
  /* kept with only a part of its machine's chips (0.9.281) */
  {const L=(pack.idx||[]).map(q=>q[0]).filter(n=>/^rom\//.test(n)&&!/\.(txt|nv)$/i.test(n)),fm=L.length&&VPM.family(L[0].split('/')[1]);if(fm&&fm.de&&!fm.se&&fm.dmd===2&&L.length<3)return false}
  /* converted before 0.9.261 with the light of its lamps cut off at white: again, once */
  {const j=pack.json;if(j&&j.hdrV!==2&&!j.gen&&(j.meshes||[]).some(m=>m.glow&&/\.webp$/i.test(m.image||'')))return false}
  {const j=pack.json;if(j&&!j.pfLook&&!j.playfield&&!j.gen&&!(j.meshes||[]).some(m=>m.unlit||m.glow))return false}
 
  /* converted before 0.9.203, with a number like .1 in its script taken for a part's name: convert this table again, once */
  {const j=pack.json;if(j&&!j.numV&&!j.gen&&pack.blob&&j.script&&j.script.file)try{if(/\$mg\([^"\n]{0,80}?,\d[\d.]*\)/.test(new TextDecoder().decode(await blobPack(pack.blob,pack.idx).bytes(j.script.file))))return false}catch(_){}}
  /* converted before 0.9.205 with a tunnel under its playfield: again, once, to find the pits that are open at the top */
  {const j=pack.json;if(j&&!j.pitV&&!j.gen&&j.physics&&j.physics.under&&(j.physics.kickers||[]).some(k=>k.sub))return false}
  /* converted before 0.9.207 with a lid over the plunger lane taken for its floor: again, once */
  {const j=pack.json,P=j&&j.physics,pl=P&&P.plunger;if(pl&&!j.lidV&&!j.gen&&(P.segments||[]).some(q=>q[12]>0.02&&Math.min(q[0],q[2])<pl.x-0.003&&Math.max(q[0],q[2])>pl.x+0.003&&Math.abs(Math.max(q[1],q[3])+0.002-pl.rest)<0.004))return false}
  /* converted before 0.9.208, when simple built-in shapes (thin hidden posts) and a raised playfield were not known: again, once */
  {const j=pack.json;if(j&&j.shpV!==12&&!j.gen&&j.physics){const on=new Set((j.physics.segments||[]).map(q=>q[10]));if((j.physics.floors||[]).some(f=>f.float)||(j.objects||[]).some((q,i)=>/^(pincab_|vr_)/i.test(q.name)||q.type==='Ramp'&&q.h&&(Math.max(q.h[0],q.h[1])<20||Math.abs(q.h[0]-q.h[1])<3&&q.h[0]<45)&&q.collidable!==false||q.type==='Wall'&&q.h&&q.h[0]<3&&q.h[1]>30&&q.h[1]<=45&&q.collidable!==false||q.type==='Primitive'&&q.vis!==false&&q.img&&q.x===0&&q.y===0&&Math.abs(q.z||0)<1&&!/^playfield_mesh$/i.test(q.name)||q.type==='Gate'&&!j.physics.gates||q.type==='Kicker'&&/shoot|launch|plung/i.test(q.name)&&j.physics.plunger&&j.physics.plunger.x<j.W*0.5||q.type==='Wall'&&j.from&&j.from.vpxVersion>=1000&&q.collidable!==false&&q.h&&q.h[1]>2&&q.h[0]<45&&!on.has(i)||q.type==='Primitive'&&!q.toy&&q.collidable!==false&&q.vis===false&&/^zcol/i.test(q.name)&&q.z>=0&&q.z<40&&!on.has(i))||(j.physics.flippers||[]).filter(f=>f.z>0.0108).length>=2)return false}}
  /* converted before 0.9.213 with a playfield model over a tunnel: again, once, for the holes cut into it */
  {const j=pack.json;if(j&&j.holV!==2&&!j.gen&&j.physics&&j.physics.under&&(j.objects||[]).some(q=>/^playfield_mesh$/i.test(q.name)))return false}
  /* converted before 0.9.212 with its author's cabinet: again, once, for the art on its sides */
  {const j=pack.json;if(j&&j.cabV!==3&&!j.gen&&(j.objects||[]).some(q=>q.type==='Primitive'&&(/pincab_cabinet$|^primary_cab |^vr_cab_bm$/i.test(q.name||'')||/(^|\/)(pin_?cab_?)?cabinet/i.test(q.img||''))))return false}
  /* converted before 0.9.216 with guide rails that are models: again, once, as a thin rail between posts let the ball through */
  {const j=pack.json;if(j&&!j.railV&&!j.gen&&(j.objects||[]).some(q=>q.type==='Primitive'&&q.collidable!==false&&!q.toy&&/^(?!.*ramp).*(lane|guide|rail|metal|wire)/i.test(q.name||'')))return false}
  /* converted before 0.9.223 with an upper playfield: again, once, for the walls, targets and bumpers on it */
  {const j=pack.json;if(j&&!j.upV&&!j.gen&&j.physics&&(j.physics.floors||[]).some(f=>f.float&&f.top>0.035))return false}
  /* converted before 0.9.238 by Visual Pinball 8 or 9: again, once, for its lights' pictures and the walls that come and go in groups */
  {const j=pack.json;if(j&&(j.cstV!==12||!j.grvV)&&!j.gen&&j.from&&j.from.vpxVersion<1000&&(j.from.vpxVersion<800||!j.grvV))return false}  /* and before 0.9.254, for its gravity and the picture of its ball */
  /* before 0.9.257: every table again, once, for its own gravity and slope */
  {const j=pack.json;if(j&&j.grvV!==2&&!j.gen)return false}
  /* before 0.9.276: a Visual Pinball 8 or 9 table with bumpers: again, once, for their lights */
  /* converted before 0.9.282 without the strength of its room light and its parts' "disable lighting": again, once */
  /* converted before 0.9.284 with an unseen ramp in its plunger lane that ends 45 to 60 units up: what it leads onto may be a floor */
  {const j=pack.json,ph=j&&j.physics;if(j&&!j.lanV&&!j.gen&&ph&&ph.plunger&&(ph.ramps||[]).some(r=>{const o=(j.objects||[])[r.obj],q=r.pts[r.pts.length-1];return o&&o.vis===false&&o.h&&o.h[1]>45&&o.h[1]<=60&&o.h[1]-o.h[0]>=20&&Math.abs(q[0]-ph.plunger.x)<0.025}))return false}
  {const j=pack.json;if(j&&!j.lgtV&&!j.gen&&j.from&&j.from.vpxVersion>=1000)return false}
  /* before 1.14.0: a mod whose own lights hardly shone */
  {const j=pack.json;if(j&&j.ownL!==4&&!j.gen&&(j.mod||/ mod\.vpx$/i.test(name||'')))return false}
  /* before 1.8.5: a table with bumpers: again, once, for their shape */
  {const j=pack.json;if(j&&!j.jetV&&!j.gen&&j.from&&j.from.vpxVersion>=800&&(j.objects||[]).some(o=>o.type==='Bumper'))return false}
  {const j=pack.json;if(j&&!j.bumV&&!j.gen&&j.from&&j.from.vpxVersion<800&&(j.objects||[]).some(o=>o.type==='Bumper'))return false}
  /* before 0.9.274: a Visual Pinball 8 or 9 table, or one with a picture on a ramp: again, once, for its labels, cards, flipper colors and ramp sides */
  {const j=pack.json;if(j&&!j.decV&&!j.gen&&j.from&&(j.from.vpxVersion<1000||(j.objects||[]).some(o=>o.type==='Ramp'&&o.img)))return false}
  /* before 0.9.272: every table with a script again, once: a command on the same line as its 'Sub' was lost */
  {const j=pack.json;if(j&&!j.subV&&!j.gen&&j.script&&j.script.file)return false}
  /* converted before 0.9.250 with a backglass file: again, once, for its numbers and lights */
  {const j=pack.json;if(j&&j.b2s===undefined&&!j.gen&&j.from&&(j.from.addons||[]).some(a=>/directb2s/.test(a)))return false}
  /* converted before 0.9.242, a Williams or Bally machine whose ramps are models: again, once (The Shadow) */
  {const j=pack.json,m=j&&j.from&&/^([a-z0-9]+)_/i.exec(String(j.from.rom||'')),f=m&&VPM.family(j.from.rom);if(m&&!j.m3V&&!j.gen&&!(j.physics&&j.physics.m3)&&f&&!f.de&&!f.se&&!/^(sttng|tz|taf|tafg|mm|totan|t2|ngg)$/i.test(m[1]))return false}
  /* converted before 0.9.238 with a machine's program: again, once, as its script's constants were empty until their own line */
  {const j=pack.json;if(j&&!(j.cstV>=2)&&!j.gen&&j.from&&j.from.rom)return false}
  toast('Opening '+name+' (converted before) …');if(pack.files){toBlobPack(pack);await cacheDB('readwrite',st=>st.put(pack,key)).catch(()=>{})}  /* kept by an earlier version: store it the new way */
  const md5=(cidx()[key]||{}).md5;cacheUsed(key,pack,md5);cacheTidy(10).catch(()=>{});CURMD5=md5||null;await packIn(pack,name);if(CURMD5)statHashReady();return true}
async function packIn(pack,name){await shrOpen();loadChk();await loadPack(blobPack(pack.blob,pack.idx),name.replace(/\.vpjs\.zip$|\.(vp(?:[xt]|js)|vpgen)$/i,''));
  // say which helper scripts the table used, and which it asked for but were not found
  const u=pack.used||[],m=pack.missing||[];{const d=TABLE.J&&TABLE.J.mod;if(d&&d.miss&&d.miss.length){toast(d.miss.length+' changes of this mod did not fit your version of the table: '+d.miss.slice(0,4).join(', '),9000);return}}if(TABLE.look)return;
  if(m.length&&!(await helperScripts())['core.vbs']){Object.assign(NEED,{m,J:TABLE.J,seen:false});if(!XR.session)return}  /* none at all: a card asks for them (input.js) */
  if(m.length)toast('Helper scripts missing: '+m.join(', ')+' – click Scripts… and choose your Visual Pinball Scripts folder',8000);
  else if(u.length)toast('Helper scripts used: '+u.join(', '),5000)}
async function openVpx(blob,name,extra){let roms=extra.roms||[];if(extra.roms){extra={...extra};delete extra.roms}CURBLOB=blob;CURMD5=null;PROB.clear();lastErr='';
  const b2t=extra.b2s||null;if('b2s' in extra){extra={...extra};delete extra.b2s}  /* the numbers and lights of its backglass file */
  LOAD.id={nm:name,isize:blob.size,time:extra.srcTime||0};const mod=MODS;if(mod)extra={...extra,mod:mod.data.slice(),modName:mod.name};if(mod)LOAD.id.nm=name.replace(/(\.\w+)$/,' + '+mod.name.replace(/\|/g,' ')+' '+mod.k+'$1');const key=await packKey(LOAD.id.nm,blob.size,extra.srcTime);if(await openKept(key,name)){if(!CURMD5&&!mod)fingerprint(blob,key);return}
  {let pack=null;if(POCKET)tsndDrop(false);  /* the sounds of the table before (2001: 324 MB unpacked) make room for the converter; what it still plays is unpacked again */
    const t0=performance.now();const mk=/\.vpgen$/i.test(name)||EDITP;toast(mk?'Building a new table …':'Converting '+name+' – the first time takes a moment …');
    const buf=await blob.arrayBuffer();loadChk();
    const r=await workerConvert(buf,name,extra,(p,s)=>toast((mk?'Building a new table':'Converting '+name)+': '+(s||'')+' '+Math.round(p*100)+'%'));
    r.json.b2s=0;if(b2t&&extra.preview)try{const bm=await createImageBitmap(extra.preview.blob);r.json.b2s=1;const bw=bm.width;bm.close();r.files.push({name:'backglass.xml',data:new TextEncoder().encode(await b2sShrink(b2t,bw)+'<!--width '+bw+'-->'),z:true})}catch(e){console.log('live backglass: '+e.message)}
    r.json.pfLook=1;r.json.exrV=1;r.json.metV=1;r.json.romV=1;r.json.rlV=1;r.json.insV=1;if(r.json.from)r.json.from.app=VERSION;r.json.cstV=12;r.json.grvV=2;r.json.subV=1;r.json.decV=1;r.json.bumV=1;r.json.jetV=1;r.json.ownL=4;r.json.lgtV=1;r.json.lanV=1;r.json.hdrV=2;r.json.m3V=1;r.json.numV=1;r.json.pitV=1;r.json.lidV=1;r.json.shpV=12;r.json.lookV=VERSION;pack={json:r.json,files:r.files,made:Date.now(),rom:r.rom,used:r.used,missing:r.missing};
    if(r.rom&&!roms.length)roms=await romHere(r.rom);
    if(r.rom&&!romOK(r.rom,roms))pack.files.push({name:'look.txt',data:new TextEncoder().encode(romWhy(r.rom,roms))});else for(const f of roms)pack.files.push(f);r.files=null;toBlobPack(pack);
    console.log('converted '+name+' in '+((performance.now()-t0)/1000).toFixed(1)+' s',r.json.notes);
    // keep it for next time, in the background: the table opens now, and a slow or stuck save cannot hold it up
    (async()=>{try{const total=pack.blob.size;const big=!/Quest|OculusBrowser|Mobile/i.test(navigator.userAgent)&&((navigator.storage&&navigator.storage.estimate?await navigator.storage.estimate().catch(()=>({})):{}).quota||0)>2e10/* an http:// page can't ask how much room there is */;if(!mk&&total<(big?1200:600)*1048576){  /* very large tables (Cyber Race) are kept on a computer with room for them */
      
      await cacheTidy(9);await cacheDB('readwrite',st=>st.put(pack,key));cacheUsed(key,pack,CURBLOB===blob?CURMD5:null)}}catch(e){console.log('could not keep the converted table: '+e.message)}})();
    await packIn(pack,name);if(!EDITP&&!mod)fingerprint(blob,key)}
}
const baseN=n=>n.split('/').pop().replace(/\.[^.]+$/,'').toLowerCase();
/* the last table opened is kept (the file itself), so reloading the page opens it again; ?comet in the address opens Comet instead */
const lastDB=(mode,fn)=>new Promise((res,rej)=>{const r=indexedDB.open('pinjs-last',1);r.onupgradeneeded=()=>r.result.createObjectStore('t');r.onerror=()=>rej(r.error);
  r.onsuccess=()=>{const db=r.result,tx=db.transaction('t',mode),q=fn(tx.objectStore('t'));tx.oncomplete=()=>{db.close();res(q&&q.result)};tx.onerror=()=>{db.close();rej(tx.error)}}});
// a set of changes (a mod, made with the editor) needs the table it was made from: the one in the Tables folder, or in the folder chosen on this device
let MODS=null;
async function modBase(M){await TLIST.ready.catch(()=>{});await MYF.ready;const w=[M.base.file,M.base.vpx].filter(Boolean).map(n=>n.toLowerCase()),t=(tlAll()||[]).find(t=>w.includes(t.n.toLowerCase()))||(tlAll()||[]).find(t=>w.includes(t.n.toLowerCase().replace(/\.zip$/,'')));
  const no=()=>new Error('it holds only changes to the table “'+(M.base.file||M.base.name)+'”. Put that table in the same Tables folder'+(M.base.author?' (it is by '+M.base.author+')':'')+', then open this again');if(!t)throw no();
  if(t.u){loadText('Loading '+t.n+' …');const r=await fetch(t.u);if(!r.ok)throw no();const b=await r.blob();return [new File([b],t.n,{lastModified:Date.parse(r.headers.get('last-modified')||'')||0}),t.u]}
  const r=await myFile(t,true).catch(()=>null);if(!r||!r.f)throw no();return [r.f,'']}
async function openTableFile(f,srv){loadBegin(f.name);try{await openTableFile2(f,srv)}finally{loadEnd()}}
async function openTableFile2(f,srv){if(EDITP)srv='';
  const prevLast=lastDB('readonly',st=>st.get('last')).catch(()=>null);if(!EDITP&&!MODS)lastDB('readwrite',st=>st.put(srv?{name:f.name,url:srv}:f.$h?{name:f.name,h:1}:f,'last')).catch(()=>{});
  if(/[?&]comet\b/i.test(location.search)||(/[?&]make=/i.test(location.search)&&!/\.vpgen$/i.test(f.name)))try{history.replaceState(null,'',location.pathname)}catch(_){}  /* so a reload opens this table again, not JS Comet */
  VER.list=[];VER.zip='';VER.z=null;VER.url=srv||'';
  const mine=()=>{NEED.f=srv?null:f};
  try{localStorage.setItem('vpjs-opening',f.name)}catch(_){}  /* cleared once the table is open: a table that crashes the page is not reopened on the next start */
  try{
    /* a table of our own: in one file, or as a zip with its pictures and sounds as files */
    let own=/\.vpjs$/i.test(f.name);if(own||/\.zip$/i.test(f.name)){const T=await VZIP.look(f);loadChk();if(T){const q=new File([new Blob(VTAB.write(T))],f.name,{lastModified:f.lastModified||0});if(f.$base)q.$base=f.$base;f=q;own=true}}
    if(own){mine();const buf=await f.arrayBuffer();if(!VTAB.is(buf))throw new Error('this is not a table made with the editor');const M=VTAB.read(buf);
      if(M.mod){const [bf,bu]=f.$base?[f.$base,'']:await modBase(M);loadChk();MODS={data:new Uint8Array(buf),name:VZIP.strip(f.name),k:VMOD.hash(JSON.stringify([M.ch,M.del,M.script,M.ed,(M.add||[]).length,f.size]))};
        try{return await openTableFile2(bf,bu)}finally{MODS=null}}
      return await openVpx(f,f.name,{srcSize:f.size,srcTime:f.lastModified||0})}
    if(/\.vpgen$/i.test(f.name)){await openVpx(f,f.name,{});madeNote();return}
    if(/\.vp(?:[xt]|js)$/i.test(f.name))mine();if(/\.vp(?:[xt]|js)$/i.test(f.name))return await openVpx(f,f.name,{srcSize:f.size,srcTime:f.lastModified||0});
    loadText('Unpacking …');const z=await ZIP.open(f);loadChk();
    if(z.has('table.json'))return await loadPack(z,f.name.replace(/(\.pinball)?\.zip$/i,''));
    const names=z.names().filter(n=>!n.endsWith('/')&&!/(^|\/)__MACOSX\//.test(n)),vpx=names.filter(n=>/\.vp(?:[xt]|js)$/i.test(n)).sort((a,c)=>a.replace(/\.vp(?:[xt]|js)$/i,'')<c.replace(/\.vp(?:[xt]|js)$/i,'')?-1:1);  /* v1.0.3 after v1.0 */
    if(!vpx.length||(names.some(n=>/(^|\/)blankTable\.vpx$/i.test(n))&&names.some(n=>/(^|\/)core\.vbs$/i.test(n)))){const vb=names.filter(x=>/\.vbs$/i.test(x));if(vb.length){const m={};for(const x of vb)m[x.split('/').pop().toLowerCase()]=new TextDecoder('windows-1252').decode(await z.bytes(x));let old={};try{old=(await toolDB('readonly',st=>st.get('helpers')))||{}}catch(_){}
        Object.assign(old,m);try{await toolDB('readwrite',st=>st.put(old,'helpers'))}catch(_){}try{localStorage.removeItem('vpjs-opening')}catch(_){}toast(vb.length+' helper scripts from '+f.name+' remembered');prevLast.then(o=>{if(o)lastDB('readwrite',st=>st.put(o,'last')).catch(()=>{})});showScripts(old);if(old['core.vbs'])needAgain();return}  /* a zip of helper scripts (like Visual Pinball's Scripts folder) */
      throw new Error(names.some(x=>/\.directb2s$/i.test(x))?'this zip is only a backglass. It is shown when you open its table: keep it in the Tables folder, with the same name as the table':'there is no table (.vpx) in this zip')}
    mine();PUP.local=srv?null:{n:f.name,z};  /* its movies stay in the file on the device */
    const roms=await romFiles(z,names);loadChk();
    // several tables in one zip: the player chooses (versions.js)
    if(vpx.length>1)try{localStorage.removeItem('vpjs-opening')}catch(_){}
    const n=vpx.length>1?await verChoose(f.name,z,vpx):vpx[0],b=baseN(n),pics=names.filter(x=>/\.(png|jpe?g|webp|gif)$/i.test(x)&&!/dmd[^/]*\//i.test(x)),vbs=names.filter(x=>/\.vbs$/i.test(x));
    if(vpx.length>1){toast('Opening '+n.split('/').pop()+' (1 of '+vpx.length+' in this zip)');try{localStorage.setItem('vpjs-opening',f.name)}catch(_){}}
    // converted before, and its checksum is known: no need to unpack the big file inside the zip again
    if(!MODS){const t=f.lastModified||0,nm=n.split('/').pop(),key=await packKey(nm,z.entries.get(n.toLowerCase()).size,t);if((cidx()[key]||{}).md5){CURBLOB={size:0};CURMD5=null;PROB.clear();lastErr='';LOAD.id={nm,isize:z.entries.get(n.toLowerCase()).size,time:t};if(await openKept(key,nm))return}}
    const pic=pics.find(p=>baseN(p)===b)||pics.find(p=>baseN(p).includes(b)||b.includes(baseN(p)))||(vpx.length===1?pics[0]:null);
    const sc=vbs.find(v=>baseN(v)===b)||(vpx.length===1&&vbs.length===1?vbs[0]:null);
    const extra={roms,from:f.name,srcSize:f.size,srcTime:f.lastModified||0};
    {const hv=vbs.filter(v=>v!==sc);if(hv.length){extra.helpers={};for(const v of hv)extra.helpers[v.split('/').pop().toLowerCase()]=new TextDecoder('windows-1252').decode(await z.bytes(v))}}  /* helper scripts that came with the table (its own "...Core.vbs") */
    // music the table plays with PlayMusic (Visual Pinball's Music folder): the download often brings it in a Music folder
    const mus=names.filter(x=>/(^|\/)music\/([^/]+\/)*[^/]+\.(mp3|ogg|wav)$/i.test(x)).slice(0,60);if(mus.length){extra.music=[];for(const m of mus)extra.music.push({name:m.split('/').pop(),data:await z.bytes(m)})}
    // rule sheets, cards and flyers, for How to play (from a server they are read when asked for)
    if(!srv){let sum=0;for(const x of names.filter(docGood).slice(0,40)){const q=z.entries.get(x.toLowerCase());if(!q||sum+q.size>1.5e7)continue;sum+=q.size;(extra.docs=extra.docs||[]).push({p:x.split('/').slice(-2).join('/'),data:await z.bytes(x)})}}
    // the table's own dot-matrix screen (FlexDMD): the pictures, animations and fonts in its DMD folder
    {const dm=names.map(x=>[x,/^(?:.*\/)?[^/]*dmd[^/]*\/(.+\.(?:gif|png|jpe?g|bmp|webp|fnt))$/i.exec(x)]).filter(q=>q[1]);if(dm.length&&dm.length<3000){extra.dmd=[];let sum=0;for(const [x,q] of dm){const data=await z.bytes(x);sum+=data.length;if(sum>2.5e8)break;extra.dmd.push({p:q[1].toLowerCase(),data})}}}
    // a B2S backglass (.directb2s) in the zip: its backglass picture goes in the backbox
    const b2s=names.filter(x=>/\.directb2s$/i.test(x)).sort((a,c)=>(baseN(c).includes(b)?1:0)-(baseN(a).includes(b)?1:0))[0];
    if(b2s)try{const tx=new TextDecoder().decode(await z.bytes(b2s)),pb=await b2sPicture(tx);if(pb){extra.preview={blob:pb,ext:pb.type==='image/png'?'png':'jpg'};extra.b2s=b2sTrim(tx)}}catch(e){console.log('backglass: '+e.message)}
    if(pic&&!extra.preview){const ext=pic.split('.').pop().toLowerCase();extra.preview={shot:true,blob:await z.blobOf(pic,{png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',gif:'image/gif'}[ext]),ext:ext==='jpeg'?'jpg':ext}}
    if(sc){extra.vbs=new TextDecoder('latin1').decode(await z.bytes(sc));extra.vbsName=sc}
    loadChk();const vb=await z.blobOf(n);loadChk();await openVpx(vb,n.split('/').pop(),extra);
  }catch(e){loadEnd();if(LOAD.stop){lastBack(prevLast,f.name);loadBack();return}{try{localStorage.removeItem('vpjs-opening')}catch(_){}prevLast.then(o=>{if(o)lastDB('readwrite',st=>st.put(o,'last')).catch(()=>{})})}  /* it can't be opened: a reload brings back the table before */showErr('Could not open '+f.name+': '+e.message)}
}

