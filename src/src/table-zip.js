// ---------------------------------------------------------------- our own table as a zip that other programs can open too
// vpjs-table.json: everything about the table as text. script.vbs: its script. images/, sounds/, music/: as they are. models/: as .obj. data/: the rest.
// In the text, {"$file":"images/x.png","bytes":n} points at a file of the zip ("as": how its bytes are read), {"$obj":"models/x.obj"} at a model, {"$text":"script.vbs"} at a text, {"$b64":"..."} holds a few bytes itself.
// Files may be changed, or replaced by another kind (.png for .webp), and zipped again, also with their folder around them.
const VZIP=(()=>{const MAIN='vpjs-table.json',KINDS=[Uint8Array,Float32Array,Uint16Array,Uint32Array],EXT={'image/webp':'webp','image/png':'png','image/jpeg':'jpg','image/bmp':'bmp','image/gif':'gif','image/x-exr':'exr','image/vnd.radiance':'hdr'},MIME={webp:'image/webp',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',bmp:'image/bmp',gif:'image/gif',exr:'image/x-exr',hdr:'image/vnd.radiance'};
  const kindOf=v=>Math.max(0,KINDS.findIndex(K=>v instanceof K)),bytes=v=>v instanceof ArrayBuffer?new Uint8Array(v):new Uint8Array(v.buffer,v.byteOffset,v.byteLength);
  // text with one part to a line where it fits
  function lay(v,ind){const one=JSON.stringify(v);if(one===undefined||v===null||typeof v!=='object'||one.length<=170-ind.length)return one;const q=ind+' ';
    if(Array.isArray(v))return '[\n'+v.map(x=>q+(lay(x,q)??'null')).join(',\n')+'\n'+ind+']';return '{\n'+Object.keys(v).filter(k=>v[k]!==undefined).map(k=>q+JSON.stringify(k)+': '+lay(v[k],q)).join(',\n')+'\n'+ind+'}'}
  const num=x=>{const s=String(+x.toPrecision(9));return Object.is(x,-0)?'-0':s};
  function objOf(m,n){const v=m.v,i=m.i,L=['# '+n.replace(/[\r\n]/g,' '),'# made by VisualPinballJS: x to the right, y to the player, z up, in Visual Pinball\'s units','o '+n.replace(/\s/g,'_')],N=v.length/8;for(let k=0;k<N;k++)L.push('v '+num(v[k*8])+' '+num(v[k*8+1])+' '+num(v[k*8+2]));for(let k=0;k<N;k++)L.push('vt '+num(v[k*8+6])+' '+num(v[k*8+7]));for(let k=0;k<N;k++)L.push('vn '+num(v[k*8+3])+' '+num(v[k*8+4])+' '+num(v[k*8+5]));
    for(let k=0;k<i.length;k+=3)L.push('f '+[i[k],i[k+1],i[k+2]].map(x=>(x+1)+'/'+(x+1)+'/'+(x+1)).join(' '));return L.join('\n')+'\n'}
  function objIn(t,K){const P=[],U=[],N=[],F=[];for(const l of t.split(/\r?\n/)){const a=l.trim().split(/\s+/),h=a[0];if(h==='v')P.push([+a[1],+a[2],+a[3]]);else if(h==='vt')U.push([+a[1],+(a[2]||0)]);else if(h==='vn')N.push([+a[1],+a[2],+a[3]]);else if(h==='f'){const c=a.slice(1).map(s=>{const q=s.split('/').map(x=>x?+x:0),f=(x,n)=>x<0?n+x:x-1;return [f(q[0],P.length),q[1]?f(q[1],U.length):-1,q[2]?f(q[2],N.length):-1]});for(let k=1;k+1<c.length;k++)F.push(c[0],c[k],c[k+1])}}
    if(!F.length)throw new Error('a model has no faces');if(F.some(c=>!P[c[0]]))throw new Error('a model points at a corner that is not there');
    const same=U.length===P.length&&N.length===P.length&&F.every(c=>c[0]===c[1]&&c[1]===c[2]),W=[],ix=[];if(same){P.forEach((p,k)=>W.push(...p,...N[k],...U[k]));for(const c of F)ix.push(c[0])}
    else{const M=new Map();for(let k=0;k<F.length;k++){const c=F[k],t3=F.slice(k-k%3,k-k%3+3).map(q=>P[q[0]]);let n=c[2]>=0&&N[c[2]],s=c.join();if(!n){const e=(a,b)=>[b[0]-a[0],b[1]-a[1],b[2]-a[2]],a=e(t3[0],t3[1]),b=e(t3[0],t3[2]);n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];const l=Math.hypot(...n)||1;n=n.map(x=>x/l);s+='f'+(k-k%3)}if(!M.has(s)){M.set(s,W.length/8);W.push(...P[c[0]],...n,...(c[1]>=0&&U[c[1]]||[0,0]))}ix.push(M.get(s))}}
    return {v:new Float32Array(W),i:new (W.length/8>65535?Uint32Array:K)(ix)}}
  async function write(T){const files=[],used=new Set([MAIN,'script.vbs']),seen=new Map();let nd=0;
    const name=(dir,n,ext)=>{n=String(n||'file').replace(/\.(wav|mp3|ogg|png|jpe?g|webp|bmp)$/i,'').replace(/[^\p{L}\p{N} ._()-]+/gu,'_').replace(/^[. ]+|[. ]+$/g,'').slice(0,80)||'file';let p,k=1;do{p=dir+'/'+n+(k>1?' ('+k+')':'')+'.'+ext;k++}while(used.has(p.toLowerCase()));used.add(p.toLowerCase());return p};
    const put=(v,dir,n,ext,zip)=>{const u=bytes(v),key=u.byteOffset+'|'+u.length+'|'+dir,l=seen.get(u.buffer)||new Map();if(l.has(key))return l.get(key);const r={$file:name(dir,n,ext),bytes:u.length};if(kindOf(v))r.as=kindOf(v);files.push([r.$file,u,zip]);l.set(key,r);seen.set(u.buffer,l);return r};
    const b64=u=>{let s='';for(const x of u)s+=String.fromCharCode(x);return btoa(s)};
    const go=(v,own,ctx)=>{if(v===null||typeof v!=='object')return v;if(v instanceof ArrayBuffer||ArrayBuffer.isView(v)){const u=bytes(v);
        if(own==='data'&&ctx){if(ctx.mime)return put(v,'images',ctx.name,EXT[ctx.mime]||'bin');if(ctx.ext)return put(v,'sounds',ctx.name,ctx.ext,/wav/i.test(ctx.ext));const m=/\.(wav|mp3|ogg)$/i.exec(ctx.name||'');if(m)return put(v,'music',ctx.name,m[1].toLowerCase(),true)}
        if(u.length<=300){const r={$b64:b64(u)};if(kindOf(v))r.as=kindOf(v);return r}return put(v,'data',(ctx&&(ctx.NAME||ctx.name)||'part '+ ++nd)+(own?' '+own:''),'bin',true)}
      if(Array.isArray(v))return v.map(x=>go(x,'',ctx));
      if(v.v instanceof Float32Array&&v.i&&ArrayBuffer.isView(v.i)&&Object.keys(v).length===2&&v.v.length&&v.v.length%8===0&&v.i.length%3===0&&v.v.every(Number.isFinite)&&v.i.every(x=>x<v.v.length/8)){let r=seen.get(v.v);if(!r){const n=ctx&&ctx.NAME||own||'model';r={$obj:name('models',n,'obj'),as:kindOf(v.i)};files.push([r.$obj,new TextEncoder().encode(objOf(v,n)),true]);seen.set(v.v,r)}return r}
      const o={};for(const k in v){const x=v[k];if(x===undefined||typeof x==='function')continue;o[k]=go(x,k,v.NAME||v.name||v.mime||v.ext?v:ctx)}return o};
    const J={_:'A table made with VisualPinballJS. The files beside this one can be changed; keep their names, or change them here too.',...go(T,'',null)};if(typeof T.script==='string'){J.script={$text:'script.vbs'};files.unshift(['script.vbs',new TextEncoder().encode(T.script),true])}
    const parts=[],W=new ZIP.Writer(b=>{parts.push(b)});await W.add(MAIN,new TextEncoder().encode(lay(J,'')+'\n'),true);for(const [n,u,z] of files)await W.add(n,u,!!z);await W.finish();return new Blob(parts,{type:'application/zip'})}
  const main=z=>z.names().filter(n=>(n.split('/').pop()||'').toLowerCase()===MAIN&&!/__MACOSX/.test(n)).sort((a,b)=>a.length-b.length)[0],has=z=>!!main(z);
  async function read(z){const m=main(z);if(!m)throw new Error('this is not a table made with the editor');const dir=m.slice(0,-MAIN.length),all=z.names();let J;try{J=JSON.parse(new TextDecoder().decode(await z.bytes(m)))}catch(e){throw new Error(MAIN+' can\'t be read: '+e.message)}delete J._;
    const stem=n=>n.toLowerCase().replace(/\.\w+$/,''),find=n=>{n=String(n).replace(/\\/g,'/');const w=(dir+n).toLowerCase();return all.find(x=>x.toLowerCase()===w)||all.find(x=>!x.endsWith('/')&&stem(x)===stem(w))},got=new Map(),load=async n=>{if(!got.has(n)){const f=find(n);if(!f)throw new Error('the zip has no '+n);got.set(n,{f,u:await z.bytes(f)})}return got.get(n)};
    const as=(u,k)=>{const K=KINDS[k]||Uint8Array;if(K===Uint8Array)return u;return new K(u.slice().buffer,0,Math.floor(u.length/K.BYTES_PER_ELEMENT))},changed=new Set();
    const go=async(v,ctx,key)=>{if(v===null||typeof v!=='object')return v;if(Array.isArray(v)){for(let i=0;i<v.length;i++)if(v[i]!==null&&typeof v[i]==='object')v[i]=await go(v[i],ctx);return v}
      if(typeof v.$b64==='string'){const s=atob(v.$b64),u=new Uint8Array(s.length);for(let i=0;i<u.length;i++)u[i]=s.charCodeAt(i);return as(u,v.as)}
      if(typeof v.$text==='string')return new TextDecoder().decode((await load(v.$text)).u);
      if(typeof v.$obj==='string'){const q=await load(v.$obj);try{return objIn(new TextDecoder().decode(q.u),KINDS[v.as]||Uint32Array)}catch(e){throw new Error(q.f+': '+e.message)}}
      if(typeof v.$file==='string'){const q=await load(v.$file),x=(/\.(\w+)$/.exec(q.f)||[])[1]||'';if(ctx&&key==='data'){if(ctx.mime&&(q.u.length!==v.bytes||MIME[x.toLowerCase()]&&MIME[x.toLowerCase()]!==ctx.mime)){ctx.mime=MIME[x.toLowerCase()]||ctx.mime;try{const b=await createImageBitmap(new Blob([q.u],{type:ctx.mime}));ctx.w=b.width;ctx.h=b.height;b.close()}catch(_){throw new Error(q.f+' is not a picture that can be read')}changed.add((ctx.name||'').toLowerCase())}else if(ctx.ext&&x)ctx.ext=x.toLowerCase()}return as(q.u,v.as)}
      for(const k of Object.keys(v))if(v[k]!==null&&typeof v[k]==='object')v[k]=await go(v[k],v,k);return v};
    const T=await go(J,null,'');
    // a playfield painted over by hand: the editor must not paint its own over it
    if(!T.mod&&T.ed&&T.game&&changed.has((T.game.IMAG||'').toLowerCase()))T.ed.ownPf=true;return T}
  // a file as it was opened: the table in it, or null when it is something else
  async function look(f){const h=new Uint8Array(await f.slice(0,4).arrayBuffer());if(h[0]!==0x50||h[1]!==0x4b)return null;const z=await ZIP.open(f);return has(z)?read(z):null}
  return {write,read,has,look,strip:n=>n.replace(/(\.vpjs)?\.zip$|\.vpjs$/i,'')}})();
