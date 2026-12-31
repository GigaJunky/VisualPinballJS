// ---------------------------------------------------------------- color for the dot-matrix displays: the user's own files in Tables/roms/altcolor/<rom>/
// Stern's color ROMs are the normal ROM with a patch (.diff, the BSDIFF40 kind) and a list of palettes (pin2dmd.pal). The patch is worked in here, in memory; the ROM file stays as it is
const ALTC={
  // a bzip2 stream
  bunzip2(src){let p=0,bb=0,bn=0;const bits=n=>{let v=0;while(n>0){if(!bn){bb=src[p++]|0;bn=8}const k=Math.min(n,bn);v=v*(1<<k)+(bb>>bn-k&(1<<k)-1);bn-=k;n-=k}return v};
    if(bits(24)!==0x425a68)throw new Error('not a bzip2 stream');const max=(bits(8)-48)*100000,tt=new Uint32Array(max),out=[];let total=0,buf=new Uint8Array(1<<20),bp=0;
    const put=b=>{if(bp===buf.length){out.push(buf);buf=new Uint8Array(1<<20);bp=0}buf[bp++]=b;total++};
    for(;;){const h=bits(24),l=bits(24);bits(32);if(h===0x177245&&l===0x385090)break;if(h!==0x314159||l!==0x265359)throw new Error('damaged bzip2 stream');if(bits(1))throw new Error('old bzip2 stream');
      const orig=bits(24),u16=bits(16),sym=[];for(let i=0;i<16;i++)if(u16>>15-i&1){const m=bits(16);for(let j=0;j<16;j++)if(m>>15-j&1)sym.push(i*16+j)}
      const nG=bits(3),nS=bits(15),mt=[0,1,2,3,4,5],sel=new Uint8Array(nS),alpha=sym.length+2;for(let i=0;i<nS;i++){let j=0;while(bits(1))j++;const t=mt[j];mt.splice(j,1);mt.unshift(t);sel[i]=t}
      const T=[];for(let t=0;t<nG;t++){let len=bits(5);const L=new Uint8Array(alpha);for(let i=0;i<alpha;i++){while(bits(1))len+=bits(1)?-1:1;L[i]=len}
        const cnt=new Int32Array(22),lim=new Int32Array(22),base=new Int32Array(22),perm=[];for(const v of L)cnt[v]++;for(let v=1;v<=20;v++)for(let i=0;i<alpha;i++)if(L[i]===v)perm.push(i);let code=0,ix=0;for(let v=1;v<=20;v++){base[v]=ix-code;code+=cnt[v];lim[v]=code-1;ix+=cnt[v];code<<=1}T.push({lim,base,perm})}
      const mtf=sym.slice(),cf=new Int32Array(257);let n=0,gi=0,left=0,t=null,run=0,w=1;
      for(;;){if(!left){t=T[sel[gi++]];left=50}left--;let len=1,c=bits(1);while(c>t.lim[len]){c=c*2+bits(1);if(++len>20)throw new Error('damaged bzip2 stream')}const s=t.perm[c+t.base[len]];
        if(s<2){run+=w<<s;w<<=1;continue}if(run){const b=mtf[0];cf[b+1]+=run;while(run--)tt[n++]=b;run=0}w=1;if(s===alpha-1)break;const b=mtf[s-1];mtf.splice(s-1,1);mtf.unshift(b);cf[b+1]++;tt[n++]=b}
      for(let i=1;i<257;i++)cf[i]+=cf[i-1];for(let i=0;i<n;i++)tt[cf[tt[i]&255]++]|=i<<8;
      let q=tt[orig]>>>8,rep=0,last=-1;for(let i=0;i<n;i++){q=tt[q];const b=q&255;q>>>=8;if(rep===4){for(let k=0;k<b;k++)put(last);rep=0;last=-1;continue}if(b===last)rep++;else{rep=1;last=b}put(b)}}
    out.push(buf.subarray(0,bp));const r=new Uint8Array(total);let o=0;for(const c of out){r.set(c,o);o+=c.length}return r},
  // old file + patch = new file
  bspatch(old,d){const off=(b,i)=>{let v=b[i+7]&127;for(let k=6;k>=0;k--)v=v*256+b[i+k];return b[i+7]&128?-v:v};if(String.fromCharCode(...d.subarray(0,8))!=='BSDIFF40')throw new Error('not a patch of the usual kind');
    const c=off(d,8),f=off(d,16),size=off(d,24),C=ALTC.bunzip2(d.subarray(32,32+c)),D=ALTC.bunzip2(d.subarray(32+c,32+c+f)),E=ALTC.bunzip2(d.subarray(32+c+f)),out=new Uint8Array(size);let o=0,n=0,dp=0,ep=0,top=0;
    for(let i=0;i+24<=C.length;i+=24){const x=off(C,i),y=off(C,i+8),z=off(C,i+16);if(x<0||y<0||n+x+y>size)throw new Error('damaged patch');for(let k=0;k<x;k++)out[n+k]=D[dp+k]+(old[o+k]|0);n+=x;dp+=x;o+=x;if(o>top)top=o;out.set(E.subarray(ep,ep+y),n);n+=y;ep+=y;o+=z}if(n!==size)throw new Error('damaged patch');if(top>old.length)throw new Error('the color patch is for another version of the ROM');return out},
  crc(d){const T=ALTC.T||(ALTC.T=(()=>{const t=new Int32Array(256);for(let i=0;i<256;i++){let c=i;for(let j=0;j<8;j++)c=c&1?c>>>1^0xedb88320:c>>>1;t[i]=c}return t})());let c=~0;for(let i=0;i<d.length;i++)c=c>>>8^T[(c^d[i])&255];return (~c)>>>0},
  // pin2dmd.pal: version, number of palettes, then for each: its number, how many colors, its kind, the colors
  pal(d){const w=i=>d[i]<<8|d[i+1],P=new Map();let p=3;for(let n=w(1);n>0&&p+5<=d.length;n--){const id=w(p),k=w(p+2);P.set(id,{kind:d[p+4],rgb:d.slice(p+5,p+5+k*3)});p+=5+k*3}return P},
  // the patched ROM and its colors as one zip, for the user's own roms folder: with it neither the patch nor the normal ROM is needed
  async zip(set,rom,pal){const P=[],w=new ZIP.Writer(b=>{P.push(b)});await w.add((/^(mtl)_/.test(set)?set.replace('_',''):set)+'.bin',rom,true)/* the name PinMAME looks for, so the zip works there as well */;await w.add('pin2dmd.pal',pal);await w.finish();return new Blob(P,{type:'application/zip'})},
  async save(){const C=SCR.color,R=C&&SCR.roms.get(C.set);if(!R||ALTC.busy)return;ALTC.busy=true;ALTC.btn();try{toast('Making '+C.set+'.zip …',60000);await new Promise(r=>setTimeout(r,60));const b=await ALTC.zip(C.set,R.get('color.bin'),C.raw),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=C.set+'.zip';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},60000);toast(C.set+'.zip is in your downloads. Put it in your Tables/roms folder. It is for your own use: please do not share it',12000)}catch(e){toast('The zip could not be made: '+e.message,8000)}ALTC.busy=false;ALTC.btn()},
  btn(){const b=$('bCrom'),C=SCR.color;b.hidden=!(C&&C.made);b.disabled=!!ALTC.busy;b.textContent=ALTC.busy?'Making the zip …':'Save color ROM'},
  // the folders in Tables/roms/altcolor, each named after the ROM its colors are for
  async list(u){const r=await fetch(u,{cache:'no-store'});if(!r.ok||!/html/i.test(r.headers.get('content-type')||''))return [];const base=u.href.replace(/\/?$/,'/');return [...new DOMParser().parseFromString(await r.text(),'text/html').querySelectorAll('a[href]')].map(a=>new URL(a.getAttribute('href'),base)).filter(x=>x.origin===u.origin&&x.pathname.startsWith(new URL(base).pathname)&&x.pathname.length>new URL(base).pathname.length)},
  part(s){const m=/^([a-z0-9]+?)_(\d+)([a-z]*)$/.exec(String(s).toLowerCase());return m?{fam:m[1],ver:+m[2],kind:m[3].replace(/c$/,'')}:null},  // mtl_180hc: Metallica, 1.80, h (Limited Edition)
  // which ROM a patch is for, from its file name: acd_170hc_ByPinballMikeD.diff is for acd_170h
  meant(n){const m=/^([a-z0-9]+?)_?(\d{3})([a-z]*?)c?(?![a-z0-9])/.exec(String(n||'').split('/').pop().toLowerCase());if(!m)return null;const k=m[3]==='le'?'h':m[3]==='pro'?'':m[3];return {fam:m[1],ver:+m[2],kind:k,set:m[1]+'_'+m[2]+k}},
  async use(){SCR.color=null;if(OPT.dmc==='off'||!TLIST.roms||!TLIST.roms.size||!SCR.roms||!SCR.roms.size)return;
    try{const have=[...SCR.roms.keys()].find(k=>(VPM.family(k)||{}).sam),me=have&&ALTC.part(have);if(!me)return;
      const nm=u=>decodeURIComponent(u.pathname.replace(/\/$/,'').split('/').pop()),mine=TLIST.roms===MYF.roms,near=L=>L.map(q=>({...q,p:ALTC.part(q.n)})).filter(q=>q.p&&q.p.fam===me.fam&&q.p.kind===me.kind).sort((a,b)=>(a.p.ver===me.ver)-(b.p.ver===me.ver)||a.p.ver-b.p.ver).pop();
      const unzip=async(b,F,re)=>{const z=await ZIP.open(b);for(const q of z.names())if(re.test(q))F.set(q.split('/').pop().toLowerCase(),new Uint8Array(await z.bytes(q)))},get=(F,x)=>{const k=[...F.keys()].find(k=>k.endsWith(x));return k&&F.get(k)};
      const romOf=async k=>{const F=new Map();await unzip(await(await fetch(TLIST.roms.get(k))).blob(),F,/^(?!.*\.(txt|nv|pdf|pal|diff)$).*[^/]$/i);let r=null;for(const d of F.values())if(!r||d.length>r.length)r=d;return r};
      let set='',rom=null,pal=null,how='';
      // the color files in a folder of their own: on the server, or in the folder chosen in the page
      const dirs=mine?[...(MYF.color||new Map())].map(([n,files])=>({n,files})):(await ALTC.list(new URL('Tables/roms/altcolor/',location.href))).map(u=>({n:nm(u).toLowerCase(),u})),fit=near(dirs);
      if(fit){const F=new Map(),files=fit.files||(await ALTC.list(new URL(fit.u.href.replace(/\/?$/,'/')))).map(u=>({n:nm(u),u}));
        for(const f of files){const b=async()=>f.f||(await fetch(f.u)).blob();if(/\.zip$/i.test(f.n))await unzip(await b(),F,/\.(diff|pal)$/i);else if(/\.(diff|pal)$/i.test(f.n))F.set(f.n.toLowerCase(),new Uint8Array(await(await b()).arrayBuffer()))}
        pal=get(F,'.pal');const diff=get(F,'.diff');set=fit.n.replace(/c$/,'');const fo=ALTC.meant([...F.keys()].find(k=>k.endsWith('.diff')));if(diff&&fo&&fo.fam===me.fam){if(fo.kind!==me.kind)throw new Error('the patch is for '+fo.set+', another model of this machine');set=fo.set}  /* the patch decides which ROM it goes on, whatever its folder is called */
        if(!pal)console.log('colors for '+fit.n+': no .pal file in its folder (other kinds of color files are not supported)');
        else if(TLIST.roms.has(set+'c')){rom=await romOf(set+'c');how=set+'c'}
        else if(diff&&TLIST.roms.has(set)){loadText('Coloring the display …');rom=ALTC.bspatch(await romOf(set),diff);how=set+' with its color patch'}
        else{const w='The display colors need '+(diff?set:set+'c')+'.zip in the roms folder';console.log(w);toast(w,7000)}}
      // or all in one: a patched ROM (mtl_180hc.zip) with the .pal file in the same zip
      if(!rom){const q=near([...TLIST.roms.keys()].filter(k=>/\dh?c$|\d[a-z]+c$/.test(k)).map(n=>({n})));if(q){const F=new Map();await unzip(await(await fetch(TLIST.roms.get(q.n))).blob(),F,/\.pal$/i);pal=get(F,'.pal');if(pal){set=q.n.replace(/c$/,'');rom=await romOf(q.n);how=q.n}}}
      if(!rom||!pal)return;if(rom[3]>>4!==14||rom[7]>>4!==14)throw new Error('the patch does not fit '+set+'.zip');const P=ALTC.pal(pal);if(!P.size)throw new Error('no palettes in the .pal file');
      SCR.color={set:set+'c',pal:P,raw:pal,made:how!==set+'c'};SCR.roms.set(set+'c',new Map([['color.bin',rom]]));console.log('display colors: '+P.size+' palettes, ROM '+how)}
    catch(e){SCR.color=null;console.log('display colors: '+e.message);toast('The display colors could not be used: '+e.message,7000)}}
};
