// ---------------------------------------------------------------- FlexDMD: a table's own dot-matrix screen (own code, from FlexDMD's public script interface)
// The script builds a stage of pictures, animated pictures, labels and frames; flexDraw() draws it on the cabinet's screen. Pictures and fonts come from the table's DMD folder in its zip.
// Two dot fonts of our own stand in for the ones built into the FlexDMD program: 5 x 7 (a row per character, base 32) and 3 x 5 (a row per digit)
const DOT7={A:'ehhvhhh',B:'uhhuhhu',C:'ehggghe',D:'uhhhhhu',E:'vgguggv',F:'vgguggg',G:'ehgnhhe',H:'hhhvhhh',I:'e44444e',J:'72222ic',K:'hikokih',L:'ggggggv',M:'hrllhhh',N:'hhpljhh',O:'ehhhhhe',P:'uhhuggg',Q:'ehhhlid',R:'uhhukih',S:'fgge11u',T:'v444444',U:'hhhhhhe',V:'hhhhha4',W:'hhhllla',X:'hha4ahh',Y:'hhha444',Z:'v1248gv',0:'ehjlphe',1:'4c4444e',2:'eh1248v',3:'v2421he',4:'26aiv22',5:'vgu11he',6:'68guhhe',7:'v124888',8:'ehhehhe',9:'ehhf12c','.':'00000cc',',':'0000c48',':':'0cc0cc0',';':'0cc0c48','!':'4444004','?':'eh12404','-':'000v000','+':'044v440','/':'01248g0','\\':'0g84210','%':'op248j3','<':'248g842','>':'8421248','=':'00v0v00','(':'2488842',')':'8422248',"'":'c480000','"':'aaa0000','#':'aavavaa','$':'4fke5u4','&':'cik8lid','*':'04lel40','_':'000000v','[':'e88888e',']':'e22222e','@':'eh1dlle','^':'4ah0000','|':'4444444'},
 DOT5={A:'25755',B:'65656',C:'34443',D:'65556',E:'74647',F:'74644',G:'34553',H:'55755',I:'72227',J:'11152',K:'55655',L:'44447',M:'57755',N:'65555',O:'25552',P:'65644',Q:'25563',R:'65655',S:'34216',T:'72222',U:'55557',V:'55552',W:'55775',X:'55255',Y:'55222',Z:'71247',0:'75557',1:'26227',2:'61247',3:'61216',4:'55711',5:'74616',6:'34757',7:'71222',8:'75757',9:'75716','.':'00002',',':'00024',':':'02020','!':'22202','?':'61202','-':'00700','+':'02720','/':'11244','%':'51245','<':'12421','>':'42124','=':'07070','(':'12221',')':'42224',"'":'22000','#':'57575','$':'36236','_':'00007'};
function flexNew(log){
  const D=TABLE.J.dmd||{},look=p=>{const q=String(p||'').replace(/\\/g,'/').replace(/^\.?\//,'').split('&')[0].toLowerCase();if(/^vpx\./.test(q))return (TABLE.J.swaps||{})[q.slice(4)]||null;  /* a picture kept in the table itself (Super Mario's letters) */return D[q]||D[q.split('/').pop()]||(k=>k&&D[k])(Object.keys(D).find(k=>k.endsWith('/'+q)))||null};
  const css=c=>{const v=vbNum(c)|0;return [v&255,(v>>8)&255,(v>>16)&255]},num=v=>{try{return Number(vbNum(v))||0}catch(e){return 0}},$q=v=>v===undefined||v===null?'':vbStr(v);
  const wrap=(o,name)=>new Proxy(o,{get:(t,k)=>k in t?t[k]:k==='$api'?false:typeof k==='symbol'?undefined:ghost(name+'.'+String(k)),set:(t,k,v)=>{t[k]=v;return true}});
  // fonts: a bitmap font file (.fnt) with its picture, or one of ours
  const fonts=new Map();
  const newFont=(path,tint,btint,bsize)=>{const key=[path,num(tint),num(btint),num(bsize)].join('|');if(fonts.has(key))return fonts.get(key);
    const F={$font:true,path:$q(path),t:css(tint),b:css(btint),bs:num(bsize),g:new Map(),ready:true,lh:8,kind:null},f=look(path);
    if(f){F.kind='bm';F.ready=false;(async()=>{try{const tx=new TextDecoder().decode(await TABLE.z.bytes(f)),at=(s,n)=>{const m=new RegExp('\\b'+n+'="?([^"\\s]+|[^"]*)"?','i').exec(s);return m?m[1]:''};F.lh=+at((/<?common[^\n]*/i.exec(tx)||[''])[0],'lineHeight')||12;
        const pages={};for(const m of tx.matchAll(/<?page\s[^\n]*/gi)){const fn=(/file="?([^"\r\n]+?)"?\s*(\/>)?\s*$/i.exec(m[0].trim())||[])[1]||at(m[0],'file'),dir=String(path).replace(/\\/g,'/').split('/').slice(0,-1).join('/'),pf=look((dir?dir+'/':'')+fn)||look(fn);if(pf)pages[at(m[0],'id')||0]=await createImageBitmap(await TABLE.z.blobOf(pf))}
        F.ch=new Map();for(const m of tx.matchAll(/<?char\s+id[^\n]*/gi)){const s=m[0],n=k=>+at(s,k)||0;F.ch.set(n('id'),{x:n('x'),y:n('y'),w:n('width'),h:n('height'),ox:n('xoffset'),oy:n('yoffset'),a:n('xadvance'),pg:pages[at(s,'page')||0]})}
        F.ready=true;F.rev=1}catch(e){console.log('DMD font '+path+': '+e.message);own(F)}})()}else own(F);
    fonts.set(key,F);return F};
  // [glyph set, columns per dot, height in dots, advance, bold]
  function own(F){const n=F.path.toLowerCase(),m=/(\d+)by(\d+)/.exec(n),h=m?+m[2]:+(/(\d+)(?:\.fnt)?$/.exec(n)||[0,8])[1];F.kind='own';F.ready=true;F.rev=1;
    F.o=m&&+m[1]===7&&h===5?{s:DOT5,cx:2,h:5,a:7}:h<=6?{s:DOT5,cx:1,h:5,a:4}:h<=9?{s:DOT7,cx:1,h:7,a:6}:h<=14?{s:DOT7,cx:1,h:11,a:/army|bold/.test(n)?8:6,bold:/army|bold/.test(n)}:{s:DOT7,cx:Math.max(2,Math.round(h/12)),h:Math.round(h*0.875),a:Math.max(2,Math.round(h/12))*6};F.lh=Math.max(F.o.h+(h>9?1:0),Math.min(h,F.o.h+2))}
  const glyph=(F,c)=>{const id=c.codePointAt(0);let g=F.g.get(id);if(g)return g;
    if(F.kind==='bm'){const q=F.ch.get(id)||F.ch.get(c.toUpperCase().codePointAt(0));if(!q)g={a:F.ch.get(32)?F.ch.get(32).a:3};else{g={a:q.a,ox:q.ox,oy:q.oy};if(q.pg&&q.w&&q.h){const [cv,x]=mk(q.w,q.h);x.drawImage(q.pg,q.x,q.y,q.w,q.h,0,0,q.w,q.h);x.globalCompositeOperation='multiply';x.fillStyle='rgb('+F.t+')';x.fillRect(0,0,q.w,q.h);x.globalCompositeOperation='destination-in';x.drawImage(q.pg,q.x,q.y,q.w,q.h,0,0,q.w,q.h);g.cv=cv}}}
    else{const o=F.o,s=o.s[c]||o.s[c.toUpperCase()],wide=o.s===DOT5?3:5;if(!s)g={a:o.a};else{const n=s.length,w=wide*o.cx+(o.bold?1:0),[cv,x]=mk(w,o.h);x.fillStyle='rgb('+F.t+')';for(let y=0;y<o.h;y++){const r=parseInt(s[Math.min(n-1,Math.floor((y+0.5)*n/o.h))],32);for(let k=0;k<wide;k++)if(r>>(wide-1-k)&1)x.fillRect(k*o.cx,y,o.cx+(o.bold?1:0),1)}g={a:o.a,ox:0,oy:0,cv}}}
    F.g.set(id,g);return g};
  const measure=(F,t)=>{if(!F||!F.ready)return [0,0];let w=0,mw=0,n=1;for(const c of t){if(c==='\n'){mw=Math.max(mw,w);w=0;n++;continue}if(c!=='\r')w+=glyph(F,c).a}return [Math.max(mw,w)-(F.kind==='own'?1:0),n*F.lh]};
  const text=(x,F,t,px,py)=>{const put=(dx,dy,col)=>{let cx=px,cy=py;for(const c of t){if(c==='\n'){cx=px;cy+=F.lh;continue}if(c==='\r')continue;const g=glyph(F,c);if(g.cv){let q=g.cv;if(col){q=g.bc;if(!q){const [cv,y]=mk(g.cv.width,g.cv.height);y.drawImage(g.cv,0,0);y.globalCompositeOperation='source-in';y.fillStyle='rgb('+F.b+')';y.fillRect(0,0,cv.width,cv.height);q=g.bc=cv}}x.drawImage(q,Math.floor(cx+0.01)+g.ox+dx,Math.floor(cy+0.01)+g.oy+dy)}cx+=g.a}};
    if(F.bs>0)for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)if(a||b)put(a,b,true);put(0,0,false)};
  const AL=(w,h,a)=>[a%3===0?0:a%3===1?w/2:w,a<3?0:a<6?h/2:h];
  // actions (fades, moves, blinking): each is a function of (time step) that says true when it is done
  const actF=A=>{const once=f=>({mk:()=>()=>{f();return true}}),seqOf=list=>{const o={list:list||[],mk:()=>{let i=0,c=null;return dt=>{while(i<o.list.length){c=c||o.list[i].mk();if(!c(dt))return false;c=null;i++;dt=0}return true}}};o.add=a=>{if(a&&a.mk)o.list.push(a);return o};return wrap(o,'Sequence')};
    return wrap({wait:s=>({mk:()=>{let t=0;return dt=>(t+=dt)>=num(s)}}),delayed:(s,a)=>seqOf([{mk:()=>{let t=0;return dt=>(t+=dt)>=num(s)}},a]),sequence:()=>seqOf(),
      parallel:()=>{const o={list:[],mk:()=>{const l=o.list.map(a=>a.mk()),d=l.map(()=>false);return dt=>{l.forEach((f,i)=>{if(!d[i])d[i]=f(dt)});return d.every(Boolean)}}};o.add=a=>{if(a&&a.mk)o.list.push(a);return o};return wrap(o,'Parallel')},
      repeat:(a,n)=>({mk:()=>{let c=null,k=0;const N=num(n);return dt=>{if(!a||!a.mk||(a.list&&!a.list.length))return true;c=c||a.mk();if(c(dt)){c=null;k++;if(N>=0&&k>=N)return true}return false}}}),
      blink:(on,off,n)=>({mk:()=>{let t=0;const a=num(on),b=num(off),N=num(n);return dt=>{t+=dt;const k=Math.floor(t/Math.max(0.02,a+b));if(N>=0&&k>=N){A.visible=true;return true}A.visible=t-k*(a+b)<a;return false}}}),
      show:v=>once(()=>{A.visible=$t(v)}),addto:g=>once(()=>g&&g.addactor&&g.addactor(A.$p)),removefromparent:()=>once(()=>A.remove()),addchild:c=>once(()=>A.addactor&&A.addactor(c)),removechild:c=>once(()=>A.removeactor&&A.removeactor(c)),seek:s=>once(()=>A.seek&&A.seek(s)),
      moveto:(x,y,d)=>{const o={ease:null,mk:()=>{let t=0,x0=null,y0=0;return dt=>{if(x0===null){x0=num(A.x);y0=num(A.y)}t+=dt;const k=num(d)>0?Math.min(1,t/num(d)):1;A.x=x0+(num(x)-x0)*k;A.y=y0+(num(y)-y0)*k;return k>=1}}};return wrap(o,'MoveTo')}},'ActionFactory')};
  const actor=(type,name,ext)=>{const A={$type:type,$kids:null,$acts:[],name:$q(name),x:0,y:0,width:0,height:0,visible:true,fillparent:false,clearbackground:false,parent:null,
      setbounds(x,y,w,h){A.x=num(x);A.y=num(y);A.width=num(w);A.height=num(h)},setposition(x,y){A.x=num(x);A.y=num(y)},setsize(w,h){A.width=num(w);A.height=num(h)},
      setalignedposition(x,y,a){const s=A.$size?A.$size():[num(A.width),num(A.height)],o=AL(s[0],s[1],num(a));A.$al=[num(x),num(y),num(a)];A.x=num(x)-o[0];A.y=num(y)-o[1]},
      remove(){if(A.parent&&A.parent.$kids){const i=A.parent.$kids.indexOf(A);if(i>=0)A.parent.$kids.splice(i,1);A.parent=null}},addaction(a){if(a&&a.mk)A.$acts.push(a.mk())},clearactions(){A.$acts=[]},pack(){}};
    if(ext)Object.defineProperties(A,Object.getOwnPropertyDescriptors(ext(A)));A.actionfactory=actF(A);A.$p=wrap(A,type);A.$self=A;return A.$p};
  const group=name=>actor('Group',name,A=>{const find=(g,n,t)=>{for(const k of g.$kids){if((!t||k.$type===t||(t==='AnimatedActor'&&k.$type==='Video'))&&k.name.toLowerCase()===n)return k;if(k.$kids){const q=find(k,n,t);if(q)return q}}return null},get=t=>n=>{const p=$q(n).toLowerCase().split('/').pop(),q=find(A,p,t);return q?q.$p:null};
    return {$kids:[],clip:false,addactor(a){const k=a&&a.$self;if(!k)return;k.remove();k.parent=A;A.$kids.push(k)},removeactor(a){if(a&&a.$self&&a.$self.parent===A)a.$self.remove()},removeall(){for(const k of A.$kids)k.parent=null;A.$kids=[]},hasactor:n=>!!find(A,$q(n).toLowerCase(),null),get childcount(){return A.$kids.length},
      get:get(null),getgroup:get('Group'),getlabel:get('Label'),getimage:get('Image'),getvideo:get('Video'),getframe:get('Frame')}});
  const PIC=new Map(),picture=A=>{const f=A.$file;if(!f||A.$im)return;let q=PIC.get(f);if(!q){q={im:null};PIC.set(f,q);(async()=>{try{q.im=await createImageBitmap(await TABLE.z.blobOf(f))}catch(e){q.bad=true}})()}if(q.im)A.$im=q.im;else if(q.bad)A.$file=null};
  // an animated picture: its frames are unpacked once, when it is first shown, at the size of the screen
  let kept=[];const anim=A=>{const f=A.$file;if(!f||A.$fr||A.$busy)return;A.$busy=true;const z=TABLE.z;(async()=>{try{if(typeof ImageDecoder==='undefined'||!/\.(gif|webp|apng|png)$/i.test(f)){A.$fr=[{im:await createImageBitmap(await z.blobOf(f)),t:0}];A.$len=0;return}
        const d=new ImageDecoder({data:await z.bytes(f),type:/\.gif$/i.test(f)?'image/gif':/\.webp$/i.test(f)?'image/webp':'image/png'});await d.tracks.ready;await d.completed;const n=Math.min(1500,d.tracks.selectedTrack.frameCount),fr=A.$fr=[];let t=0;const w=Math.max(1,Math.round(num(A.width)||X.$w)),h=Math.max(1,Math.round(num(A.height)||X.$h));A.$len=null;
        kept=kept.filter(a=>a!==A);kept.push(A);let sum=kept.reduce((s,a)=>s+(a.$fr||[]).length,0);while(sum>4000&&kept.length>1){const a=kept.shift();sum-=(a.$fr||[]).length;a.$fr=null}
        for(let i=0;i<n;i++){const q=(await d.decode({frameIndex:i})).image,du=Math.max(0.02,(q.duration||100000)/1e6);if(TABLE.z!==z){q.close();return}fr.push({im:await createImageBitmap(q,{resizeWidth:w,resizeHeight:h,resizeQuality:'medium'}),t});q.close();t+=du}A.$len=t;d.close()}catch(e){console.log('DMD animation '+f+': '+e.message);A.$fr=A.$fr&&A.$fr.length?A.$fr:null;A.$len=A.$len||0;if(!A.$fr)A.$file=null}finally{A.$busy=false}})()};
  const X={$type:'FlexDMD',$w:128,$h:32,gamename:'',run:false,show:true,color:0x2042ff,rendermode:2,clear:false,projectfolder:'',tablefile:'',version:1009,runtimeversion:1009,
    get width(){return X.$w},set width(v){X.$w=clamp(num(v)|0,16,512)},get height(){return X.$h},set height(v){X.$h=clamp(num(v)|0,8,256)},
    lockrenderthread(){},unlockrenderthread(){},get dmdpixels(){return undefined},get dmdcoloredpixels(){return undefined},segments:undefined,
    newgroup:n=>group(n),newfont:(p,t,b,s)=>newFont(p,t===undefined?0xffffff:t,b===undefined?0:b,s),
    newlabel:(n,f,t)=>actor('Label',n,A=>({font:f,text:$q(t),autopack:true,alignment:4,$size:()=>measure(A.font,$q(A.text))})),
    newframe:n=>actor('Frame',n,()=>({thickness:2,bordercolor:0xffffff,fill:false,fillcolor:0})),
    newimage:(n,p)=>actor('Image',n,A=>{A.$file=look(p);A.$add=/&add\b/i.test($q(p));if(A.$file)picture(A);return {scaling:4,alignment:4,$path:$q(p),
      /* a script swaps a picture by giving one image the bitmap of another */get bitmap(){return {$type:'Bitmap',$api:true,$file:A.$file,$add:A.$add}},set bitmap(v){if(!v||v.$type!=='Bitmap')return;if(A.$file!==v.$file){A.$file=v.$file;A.$im=null}A.$add=v.$add;if(A.$file)picture(A)}}}),
    newvideo:(n,p)=>actor('Video',n,A=>{A.$file=look(p);return {scaling:4,alignment:4,loop:true,paused:false,playspeed:1,$t:0,get length(){return A.$len||0},seek(s){A.$t=num(s)}}})};
  X.stage=group('Stage');const u=()=>X.$ultra;X.newultradmd=()=>u();
  // draws the stage; says how many things were shown
  X.$draw=(x,dt)=>{x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='source-over';x.fillStyle='#000';x.fillRect(0,0,X.$w,X.$h);let n=0;const st=X.stage.$self;
    const go=(A,ox,oy)=>{for(let i=0;i<A.$acts.length;i++){let done=true;try{done=A.$acts[i](dt)}catch(e){}if(done)A.$acts.splice(i--,1)}if(!$t(A.visible))return;const px=ox+num(A.x),py=oy+num(A.y),w=num(A.width),h=num(A.height);
      if(A.$kids){if(A.$kids.length)for(const k of A.$kids.slice())go(k,px,py);return}
      if(A.$type==='Label'){const F=A.font,t=$q(A.text);if(F&&F.$font&&F.ready&&t.trim()){if(A.$al&&F.rev!==A.$rev){A.$rev=F.rev;const s=measure(F,t),o=AL(s[0],s[1],A.$al[2]);A.x=A.$al[0]-o[0];A.y=A.$al[1]-o[1]}text(x,F,t,ox+num(A.x),oy+num(A.y));n++}}
      else if(A.$type==='Frame'){const k=Math.max(0,num(A.thickness));if($t(A.fill)){x.fillStyle='rgb('+css(A.fillcolor)+')';x.fillRect(px,py,w,h)}x.fillStyle='rgb('+css(A.bordercolor)+')';if(k>0){x.fillRect(px,py,w,Math.min(k,h));x.fillRect(px,py+h-Math.min(k,h),w,Math.min(k,h));x.fillRect(px,py,Math.min(k,w),h);x.fillRect(px+w-Math.min(k,w),py,Math.min(k,w),h)}n++}
      else if(A.$type==='Image'){picture(A);if(A.$im){if(A.$add)x.globalCompositeOperation='lighter';x.drawImage(A.$im,Math.round(px),Math.round(py),w||A.$im.width,h||A.$im.height);x.globalCompositeOperation='source-over';n++}}
      else if(A.$type==='Video'){anim(A);const fr=A.$fr;if(fr&&fr.length){if(!$t(A.paused))A.$t+=dt*(num(A.playspeed)||1);let t=A.$t;if(A.$len>0){if($t(A.loop))t%=A.$len;else t=Math.min(t,A.$len-0.001)}let i=A.$i||0;if(i>=fr.length||fr[i].t>t)i=0;while(i+1<fr.length&&fr[i+1].t<=t)i++;A.$i=i;x.drawImage(fr[i].im,Math.round(px),Math.round(py),w||X.$w,h||X.$h);n++}}};
    x.imageSmoothingEnabled=true;go(st,0,0);return n};
  return wrap(X,'FlexDMD')}
// draws the table's FlexDMD stage, about 30 times a second; true while it has something to show
const FLX={cv:null,g:null,tex:null,t:0,on:false,seen:-9};
function flexDraw(){if(SCR.vpm){SCR.vpm.$draw();return}FLX.vpm=FLX.rgb=false;const F=SCR.on&&SCR.flex;if(!F||!$t(F.run)||!$t(F.show)||!F.stage.childcount){FLX.on=false;return}
  const now=PT,dt=now-FLX.t;if(dt>=0&&dt<0.03)return;FLX.t=now;const w=F.$w,h=F.$h;
  if(!FLX.cv||FLX.cv.width!==w||FLX.cv.height!==h){[FLX.cv,FLX.g]=mk(w,h);if(FLX.tex)gl.deleteTexture(FLX.tex);FLX.tex=tex(FLX.cv,{nearest:true})}
  let n=0;try{n=F.$draw(FLX.g,clamp(dt,0,0.25))}catch(e){if(!FLX.err){FLX.err=1;console.log('DMD: '+(e.stack||e.message))}}
  if(n)FLX.seen=now;FLX.on=now-FLX.seen<3&&now>=FLX.seen;if(!FLX.on)return;
  gl.bindTexture(gl.TEXTURE_2D,FLX.tex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,FLX.cv);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false)}
SCR.flexDraw=flexDraw;SCR.FLX=FLX;
function scoreStandIn(nm){
  const wrap=(api,name)=>new Proxy(api,{get:(t,k)=>k in t?t[k]:k==='$api'?false:ghost(name+'.'+String(k)),set:(t,k,v)=>{t[k]=v;return true}});
  const udmd=()=>{let id=0;const S=SCR,str=v=>v===undefined||v===null?'':vbStr(v);
    // scenes queue up and each plays for its time, as in UltraDMD; the script asks IsRendering before it shows the scoreboard again
    const scene=(a,b,ms,sid)=>{(S.dq||(S.dq=[])).push({a:str(a),b:str(b),ms:Math.max(300,vbNum(ms)||1500),id:sid,t0:null})};
    const board=(n,hi,s1,s2,s3,s4,ll,lr)=>{S.board={n:vbNum(n)||1,hi:vbNum(hi)||1,s:[s1,s2,s3,s4].map(v=>vbNum(v)||0),ll:str(ll),lr:str(lr)}};
    return wrap({$type:'UltraDMD',init(){},uninit(){},getmajorversion:()=>1,getminorversion:()=>9999,getbuildnumber:()=>9999,setprojectfolder(){},setvideostretchmode(){},
      setscoreboardbackgroundimage(){},createanimationfromimages:()=>++id,createanimationfromimages2:()=>++id,setdisplayvisible(){},setvisiblevirtualdmd(){},
      displayscoreboard:board,displayscoreboard00:board,
      displayscene00(bg,t,tb,b,bb,ai,p){scene(t,b,p)},displayscene00ex(bg,t,tb,to,b,bb,bo,ai,p){scene(t,b,p)},
      displayscene00exwithid(i,c,bg,t,tb,to,b,bb,bo,ai,p){if($t(c))this.cancelrenderingwithid(i);scene(t,b,p,str(i))},displayscene01(i,bg,t,tb,to,ai,p){scene(t,'',p,str(i))},
      modifyscene00(i,t,b){const q=(S.dq||[]).find(x=>x.id===str(i));if(q){q.a=str(t);q.b=str(b)}},
      modifyscene00ex(i,t,b,p){const q=(S.dq||[]).find(x=>x.id===str(i));if(q){q.a=str(t);q.b=str(b);q.ms=Math.max(300,vbNum(p)||q.ms);q.t0=PT*1000}else scene(t,b,p,str(i))},
      displaytext(t){scene(t,'',2000)},scrollingcredits(bg,t,b,ai,p){scene(t,'',p)},
      isrendering:()=>!!dqHead(),cancelrendering(){S.dq=[]},cancelrenderingwithid(i){S.dq=(S.dq||[]).filter(x=>x.id!==str(i))},clear(){S.dq=[]}},'UltraDMD')};
  if(/^ultradmd\.dmdobject$/i.test(nm)){log('CreateObject("'+nm+'"): a simple stand-in shows its scores and text on the cabinet screen');return udmd()}
  if(/^flexdmd\.flexdmd$/i.test(nm)){log('CreateObject("'+nm+'"): a simple stand-in shows its UltraDMD scores and text on the cabinet screen');const F=flexNew(log);F.$ultra=udmd();SCR.flex=F;return F}
  if(/^vpinmame\.controller$/i.test(nm)||(/^b2s\.server$/i.test(nm)&&SCR.roms&&SCR.roms.size))return vpmController(log);
  if(/^b2s\.server$/i.test(nm)){const S=SCR,set=(p,v)=>{const B=S.board||(S.board={n:1,hi:1,s:[0,0,0,0],ll:'',lr:''});p=Math.max(1,Math.min(4,vbNum(p)||1));B.s[p-1]=vbNum(v)||0;B.n=Math.max(B.n,p)};
    const api={$type:'B2S',b2ssetscoreplayer:set,b2ssetballinplay(n){if(S.board)S.board.lr='BALL '+vbNum(n)},b2ssetplayerup(n){if(S.board)S.board.hi=vbNum(n)||1}};
    for(let i=1;i<=6;i++)api['b2ssetscoreplayer'+i]=v=>set(i,v);
    for(const k in B2SAPI){const own=api[k],to=B2SAPI[k];api[k]=own?(...a)=>{own.apply(api,a);to(...a)}:to}return wrap(api,'B2S.Server')}
  return null}
// what the cabinet screen shows for a scripted table: a scene the script sent, a text box it just wrote, its scoreboard, or its score
function scriptScore(){const g=SCR.G;if(!g)return null;const gv=n=>{try{return n in g?g[n]:undefined}catch(e){return undefined}};
  if(typeof gv('currentplayer')==='string'&&gv('playerstate')&&SCR.P.getplayerstate&&typeof gv('score')==='string'){  /* a table that keeps everything per player by name ("PLAYER 1": Cyber Race) */
    if(!gv('gamestarted'))return null;try{const v=SCR.P.getplayerstate(g.score);if(v!==undefined&&v!==null)return {score:vbNum(v)||0,label:String(g.currentplayer)}}catch(e){}return null}
  let cp=1;try{cp=vbNum(gv('currentplayer')??gv('player')??1)||1}catch(e){}let s;
  for(const n of ['score','playerscore','scores','totalscore','gamescore']){let v=gv(n);if(Array.isArray(v))v=v[cp]!==undefined?v[cp]:v[cp-1];if(typeof v==='number'||(typeof v==='string'&&/^\d+$/.test(v))){s=vbNum(v);break}}
  if(s===undefined)return null;
  const inPlay=gv('bgameinplay')??gv('gameinplay')??gv('bgameinprogress')??gv('ingame');if(inPlay===false&&!s)return null;
  const bn=gv('ball'),bm=gv('balls'),balls=(typeof bn==='number'&&typeof bm==='number'&&bn>0&&bn<=bm?bn:null)/* 'ball' is the one being played, 'balls' how many a game has (Alien) */??gv('balls')??gv('ballnumber')??gv('currentball')??gv('ballinplay'),np=vbNum(gv('playersplayinggame')??gv('players')??1);
  return {score:s,label:((np>1?'PLAYER '+cp+'   ':'')+(typeof balls==='number'&&balls>0?'BALL '+balls:'')).trim()}}
try{window.scriptScore=scriptScore}catch(_){}
// a text box the script wrote. Two that belong together (DMDText1 and DMDText2) are the two lines of one display. Such displays have letters of their own for a digit or letter with a comma after it (Star Wars: "À" is "0,");
// and a line that is blanked for a moment, to make the score blink, stays
// a lamp has a dim color and a full one, and scripts set them in either order: it shines in the brighter of the two
const lampCol=L=>{const s=c=>c?c[0]+c[1]+c[2]:-1;L.color=s(L.c2)>=s(L.c1)?L.c2:L.c1;L.nc=(L.nc||0)+1};
const TXB=new Map(),txtPlain=t=>t.replace(/[\u00c0-\u00c9]/g,c=>String.fromCharCode(c.charCodeAt(0)-144)+',');
function txtBox(name,t){t=txtPlain(t);const k=String(name||'').toLowerCase(),now=PT,o=TXB.get(k)||{t:'',at:-9};if(TXB.p!==SCR.P){TXB.clear();TXB.p=SCR.P}if(!t.trim()&&o.t.trim()&&now-o.at<0.5)t=o.t;else{o.t=t;o.at=now}TXB.set(k,o);
  const m=/^(.*?\D)([1-4])$/.exec(k),L=m?[1,2,3,4].map(i=>TXB.get(m[1]+i)).filter(Boolean):[];SCR.dmd=L.length>1?L.slice(0,2).map(q=>q.t.replace(/\r?\n/g,' ').trim().replace(/ {3,}/g,'   ')).join('\n'):t}
function dqHead(){const q=SCR.dq,now=PT*1000;  // the game's clock, the one the script's timers run on
  if(!q)return null;while(q.length){const h=q[0];if(h.t0===null)h.t0=now;if(now-h.t0>h.ms)q.shift();else return h}return null}
// a table with many little number boxes (Nova: spins, resources, high score): the last one written is a bare number, not the score. The script's own score counts then, or the box named after it
function numOnly(){if(!/^\s*[\d,.]+\s*$/.test(SCR.dmd))return false;if(scriptScore())return true;for(const [k,q] of TXB)if(/score/.test(k)&&!/high|best|hs|last|old/.test(k)&&/\d/.test(q.t)){SCR.dmd=q.t;break}return false}
function scrDisplay(){const S=SCR,now=performance.now();if(S.vpm)return {a:dmdName(),b:''};
  const h=dqHead();if(h&&(h.a.trim()||h.b.trim()))return {a:h.a.trim(),b:h.b.trim()};
  if(S.dmd&&S.dmd.trim()&&S.dmdT&&now-S.dmdT<2500&&!numOnly()){const l=S.dmd.split(/\r?\n/);return {a:l[0],b:l[1]||''}}
  const bt=b2sText()||reelsText();if(bt){if(OVER.on&&!bt.now&&PT%7<2.6)return {a:SCR.started&&OVER.was?'GAME OVER':dmdName(),b:document.body.classList.contains('touch')?'PRESS LAUNCH':wantsCoin()===false?'PRESS 1 TO START':'PRESS 5, THEN 1'};return bt}
  if(S.board){const B=S.board,i=Math.max(1,Math.min(4,B.hi))-1;return {a:fmt(B.s[i]||0),b:[B.n>1?'PLAYER '+(i+1):'',B.ll,B.lr].filter(Boolean).join('   '),big:true}}
  const sc=scriptScore();if(sc)return {a:fmt(sc.score),b:sc.label,big:true};
  if(S.dmd&&S.dmd.trim()){const l=S.dmd.split(/\r?\n/);return {a:l[0],b:l[1]||''}}
  return {a:dmdName(),b:TABLE.gen?'PRESS 1 TO START':'PRESS 5, THEN 1'}}
SCR.display=scrDisplay;SCR.ghost=n=>ghost(n);
function ghost(name){const gh=new Proxy(function(){},{get:(t,k)=>k==='$api'?false:k==='$ghost'?true:k==='name'?name:k==='$type'?'Object':k===Symbol.toPrimitive?(()=>0):k==='then'?undefined:ghost(name+'.'+String(k)),set:()=>true,apply:()=>gh});return gh}
  const objs=new Map();
  const timerTick=[];
  const COMMON={z:0,rotx:0,roty:0,rotz:0,transx:0,transy:0,transz:0,objrotx:0,objroty:0,objrotz:0,size_x:100,size_y:100,size_z:100,image:'',material:'',blenddisablelighting:0,blenddisablelightingfrombelow:0,
    opacity:100,color:16777215,sidevisible:true,topvisible:true,height:0,heightbottom:0,heighttop:0,disablelighting:false,reflectionenabled:true,depthbias:0,rotation:0,orientation:0,radius:0,
    hasheightevent:false,threshold:2,elasticity:0.3,friction:0.3,scatter:0,hashitevent:true,surface:'',rotandtra0:0,rotandtra1:0,rotandtra2:0,rotandtra3:0,rotandtra4:0,rotandtra5:0,rotandtra6:0,rotandtra7:0,rotandtra8:0,
    showframe(){const k=(this.name||'?')+'.showframe';if(!SCR.warned.has(k)){SCR.warned.add(k);console.log('script: not supported yet: '+k)}}/* a part's saved shapes: only the first is kept */,animate:false,damping:0,open:false,twoway:false,brightness:1,amount:1,modulatevsadd:1,videocapupdate:false,currentframe:0,dmd:false,imagea:'',imageb:'',isvisible:true};
  class Obj{constructor(m){Object.assign(this,COMMON);this.$api=true;this.$m=m;this.name=m.name;this.$type=m.type;this.uservalue=undefined;this.visible=m.vis!==false;if(m.img)this.image=m.img;if(m.dl)this.blenddisablelighting=m.dl;if(m.rt){[this.rotx,this.roty,this.rotz,this.transx,this.transy,this.transz,this.objrotx,this.objroty,this.objrotz]=m.rt}if(m.sz){[this.size_x,this.size_y,this.size_z]=m.sz}this.x=m.x||0;this.y=m.y||0;if(m.z!==undefined)this.z=m.z;if(m.off)this._en=false;if(m.collidable===false&&m.type==='Wall')this._col=false;this._te=!!m.timerOn;this._ti=m.timerInterval||100;this.$acc=0;if(this._te)timerTick.push(this)}
    get timerenabled(){return this._te}set timerenabled(v){this._te=$t(v);this.$acc=0;if(this._te&&!timerTick.includes(this))timerTick.push(this)}
    get timerinterval(){return this._ti}set timerinterval(v){this._ti=$n(v)}
    get enabled(){return this.$type==='Timer'?this._te:(this._en!==false)}set enabled(v){if(this.$type==='Timer')this.timerenabled=v;else this._en=$t(v)}
    get interval(){return this._ti}set interval(v){this._ti=$n(v)}
    get collidable(){return this._col!==false}set collidable(v){const was=this._col!==false;this._col=$t(v);if(was!==(this._col!==false))deckSync();if(!this._tog){this._tog=true;TABLE.pk=null}}
    /* a ramp made 0 wide is gone, and back when it gets a width again (animated plungers and flames made of ramps) */
    get widthbottom(){return this._wb===undefined?75:this._wb}set widthbottom(v){this._wb=$n(v);this.$wid()}get widthtop(){return this._wt===undefined?60:this._wt}set widthtop(v){this._wt=$n(v);this.$wid()}
    $wid(){const z=!(this.widthbottom>0||this.widthtop>0)||(this._wb===0&&this._wt===undefined);if(z&&!this._thin){this._thin=true;this._visW=this.visible;this.visible=false}else if(!z&&this._thin){this._thin=false;this.visible=this._visW}}
    get isdropped(){return !!this._drop}set isdropped(v){this._drop=$t(v);if(!this._tog){this._tog=true;TABLE.pk=null}}
  }
  let LCHG=0;  /* which of two lights in the same place changed last: that one is seen */
  const flipOf=new Map(),kickOf=new Map(),lightOf=new Map(),bumpOf=new Map(),sensOf=new Map();
  flips.forEach(f=>{if(f.name)flipOf.set(f.name.toLowerCase(),f)});(J.physics.kickers||[]).forEach(k=>{if(k.name)kickOf.set(k.name.toLowerCase(),TABLE.kickers.find(q=>q.name===k.name))});
  SCR.lights.forEach(L=>lightOf.set(L.name.toLowerCase(),L));(J.physics.bumpers||[]).forEach(b=>{if(b.name)bumpOf.set(b.name.toLowerCase(),b)});SENS.forEach(s=>{if(s.name)sensOf.set(s.name.toLowerCase(),s)});
  const defProps=(o,src)=>Object.defineProperties(o,Object.getOwnPropertyDescriptors(src));
  const deg=r=>r*180/Math.PI,vpAngle=(th,f)=>{const a=deg(Math.atan2(Math.cos(th),Math.sin(th)));return f&&f.am!==undefined?a+360*Math.round((f.am-a)/360):a};  /* am: the middle of the flipper's own two angles in the table; 240 to 290 there must not read -120 to -70 (Pirates' right flipper) */
  const LSEQ=[];SCR.lseq=LSEQ;
  for(const m of J.objects||[]){const key=m.name.toLowerCase();let o;
    switch(m.type){
      case 'Flipper':{const f=flipOf.get(key);o=new Obj(m);defProps(o,{rotatetoend(){if(f&&!G.tilted)f.on=true},rotatetostart(){if(f)f.on=false},get currentangle(){return f?vpAngle(f.a,f):0},get startangle(){return f?vpAngle(f.rest,f):0},set startangle(v){},
        get endangle(){return f?vpAngle(f.up,f):0},set endangle(v){},get length(){return f?f.len/VPXK:0},set length(v){},return:0.058,strength:2000,elasticity:0.8,returnstrength:0.06,rampup:0,eostorque:0.3,eostorqueangle:6,flipperradiusmin:0,mass:1});break}
      case 'Kicker':{const k=kickOf.get(key);o=new Obj(m);defProps(o,{
        createball(){if(!k)return null;const nb=mkBall(k.x,k.y);nb.cap=true;nb.capK=k;nb.z=(k.z||0)-0.004;if(!/rel|trough|drain|plung|eject|launch|serve/i.test(k.name||'')){nb.hx=k.x;nb.hy=k.y}  /* a hole up on a raised level makes the ball up there */if(k.ft){nb.cap=false;nb.capK=null;nb.z=0;nb.kickT=PT;nb.vy=-0.05}  /* a fall-through hole drops the new ball to the playfield below */nb.aux=!SCR.started;  /* made before anyone pressed Start: a trough ball, or a helper ball the script only watches (Munsters' shake sensor under the apron), until it reaches the plunger lane */balls.push(nb);if(!ball.live)ball=nb;return ballAPI(nb)},createsizedball(sz){const a=this.createball(),n=Number(sz);  /* a very small ball is an ornament (the bubbles of the spirit levels on Back to the Future's apron): it stays where it is made, small, and is no part of the game */
          if(a&&n>0&&n<12){const nb=balls[balls.length-1];nb.tiny=n/25;nb.aux=true;nb.cap=true;nb.capK={x:k.x,y:k.y,z:k.z||0,name:(k.name||'')+' (ornament)',under:false,to:'',tiny:true};if(ball===nb)ball=balls[0]}return a},createsizedballwithmass(sz){return this.createsizedball(sz)},
        kick(angle,speed,incl,hz){if(!k)return;const a=$n(angle)*Math.PI/180,v=Math.max(0.2,$n(speed)*0.055*(TABLE.old&&!(k.y<L*0.25&&Math.abs(k.x-PL.x)<0.1)/* not the kick that serves the ball into the lane: 1942's flew past the lane's gate, which then shut above it */?2.5:1));  /* old (VP5-7) tables kick harder for the same number (the Jetsons' Ramp9Kicker.Kick 300,5 sends the ball out past its dome) */for(const b of balls)if(b.cap&&b.capK===k&&!(b.tun>0)){b.cage=TABLE.cages&&TABLE.cages.has((k.name||'').toLowerCase())?{k,ux:Math.sin(a),uy:Math.cos(a),t:PT}:null;const zu=b.zo&&b.zo.k===k?Math.max(0,(b.zo.v-25-(TABLE.J.zBase||0))*VPXK):0;b.zo=null;  /* how high its script has lifted it out of the hole */
          {const inc=$n(incl)>1.6?$n(incl)*Math.PI/180:$n(incl);if(inc>0.7&&!($n(hz)>0)){  /* a popper: kicked nearly straight up (Star Trek TNG's sw41.Kick 255,50,1.4). If a ramp passes within its reach, the ball comes down on it */
            const top=(($n(speed)*0.054*Math.sin(inc))**2)/19.6;let hit=null;
            const over=Rp=>Rp.pts.some((p,i)=>{const q=Rp.pts[i+1];if(!q)return false;const dx=q[0]-p[0],dy=q[1]-p[1],u=clamp(((k.x-p[0])*dx+(k.y-p[1])*dy)/(dx*dx+dy*dy||1),0,1);return Math.hypot(p[0]+dx*u-k.x,p[1]+dy*u-k.y)<0.008});  /* one straight above the hole is a lid that turns the ball, not where it lands */
            for(let ps=0;ps<2&&!hit;ps++)for(let t=0;t<0.1&&!hit;t+=0.004){const px=k.x+Math.sin(a)*t,py=k.y+Math.cos(a)*t;let bd=0.016;for(const Rp of TABLE.ramps||[]){if(/cover|end/i.test(Rp.name||'')||Rp.pts[0][3]<0.005/* a single bent wire, not a track */||(!ps&&over(Rp)))continue;for(let i=0;i+1<Rp.pts.length;i++){const p=Rp.pts[i],q=Rp.pts[i+1],dx=q[0]-p[0],dy=q[1]-p[1],l2=dx*dx+dy*dy;if(l2<1e-10)continue;const u=clamp(((px-p[0])*dx+(py-p[1])*dy)/l2,0,1),z=p[2]+(q[2]-p[2])*u,d=Math.hypot(p[0]+dx*u-px,p[1]+dy*u-py);if(d<bd&&z>0.025&&z<top){bd=d;hit={R:Rp,s:clamp(Rp.len[i]+(Rp.len[i+1]-Rp.len[i])*u,0.003,Rp.total-0.003),v:(Math.sin(a)*dx+Math.cos(a)*dy)/Math.sqrt(l2)}}}}}
            if(!hit&&inc>1.3&&k.sub){let bd=0.11;const E=[];for(const Rp of TABLE.ramps||[]){E.push([Rp,Rp.pts[0],0.003]);E.push([Rp,Rp.pts[Rp.pts.length-1],Rp.total-0.003])}
              for(const [Rp,p,at] of E){const q=at<0.01?Rp.pts[Rp.pts.length-1]:Rp.pts[0],d=Math.hypot(p[0]-k.x,p[1]-k.y);if(d<bd&&p[2]>0.03&&p[2]<top&&p[2]>=q[2]&&!E.some(e=>e[0]!==Rp&&Math.hypot(e[1][0]-p[0],e[1][1]-p[1],e[1][2]-p[2])<0.015)){bd=d;hit={R:Rp,s:at,v:at<0.01?1:-1}}}}  /* shot straight up through a tube: it comes out at the open high end of the track beside it (Twilight Zone's gumball machine) */
            if(hit){b.cap=false;b.capK=null;b.z=0;b.kickT=PT;b.kickK=k;b.outK=k;b.vx=b.vy=0;b.ramp={R:hit.R,s:hit.s,v:hit.v*Math.max(0.15,v*Math.cos(inc))};b.lvl=b.floor=b.air=b.air0=b.vza=0;SND.play('kick',[k.x,k.y,0],0.8);scriptFire(m.name,'unhit',[],b);continue}
            /* thrown straight up out of the tunnel beside a raised platform with a hole of its own: a hood over the shaft turns the ball over the wall, onto that platform (Indiana Jones: the popper feeds the idol) */
            if(inc>1.3&&k.sub){let q=null,F=null,bd=0.11;for(const c of TABLE.kickers||[]){if(c===k||c.sub||c.drain||!(c.z>0.02&&c.z<top)||c.script&&c.script._en===false)continue;const d=Math.hypot(c.x-k.x,c.y-k.y);if(d>=bd)continue;const f=FLOORS.find(f=>f.float&&Math.abs(f.top-c.z)<0.006&&inPoly(f.p,c.x,c.y));if(f){q=c;F=f;bd=d}}
              if(q){const ux=(q.x-k.x)/bd,uy=(q.y-k.y)/bd;let t=0;while(t<bd&&!inPoly(F.p,k.x+ux*t,k.y+uy*t))t+=0.003;t=Math.min(bd,t+0.012);b.cap=false;b.capK=null;b.z=0;b.kickT=PT-1;b.kickK=null;b.outK=k;b.ramp=null;b.x=k.x+ux*t;b.y=k.y+uy*t;b.vx=ux*0.35;b.vy=uy*0.35;b.lvl=b.floor=b.air=b.air0=F.top;b.vza=0;SND.play('kick',[k.x,k.y,0],0.8);scriptFire(m.name,'unhit',[],b);continue}}
            /* thrown up into a wire loop that is a model (the Lord of the Rings' sw9): it flies, and the loop's own wires guide it over */
            if(TABLE.m3&&!k.sub){let up=false;const T3=TABLE.m3;for(let gx=-1;gx<2&&!up;gx++)for(let gy=-1;gy<2&&!up;gy++)for(const q of m3Cell(k.x+gx*0.02,k.y+gy*0.02)||[])if(T3.Z[q*2]>0.05&&T3.Z[q*2]<top&&m3Near(q,k.x,k.y,T3.Z[q*2])<0.03*0.03&&!m3Off(T3.own[q])){up=true;break}
              if(up){const v3=$n(speed)*0.054;b.cap=false;b.capK=null;b.kickT=PT;b.kickK=k;b.outK=k;b.ramp=null;b.x=k.x;b.y=k.y;b.vx=Math.sin(a)*v3*Math.cos(inc);b.vy=Math.cos(a)*v3*Math.cos(inc);m3Start(b,(k.z||0)+0.001,v3*Math.sin(inc));SND.play('kick',[k.x,k.y,0],0.8);scriptFire(m.name,'unhit',[],b);continue}}}}
          /* a hood in the hole: two short sheets on the same line, one curving up and the next one back over. The ball is turned round and thrown back over the hole (Metallica's scoop) */
          if(k.sub&&TABLE.under&&$n(speed)>15){const U=TABLE.under.ramps,E=r=>[r[0],r[r.length-1]],sa=Math.sin(a),ca=Math.cos(a);let h=null;for(let i=0;i<U.length&&!h;i++){const [p,q]=E(U[i]),l=Math.hypot(q[0]-p[0],q[1]-p[1]);if(l<0.015||l>0.06||p[2]>-0.03||Math.abs(p[2]-q[2])>0.004||Math.hypot(p[0]-k.x,p[1]-k.y)>0.05||((q[0]-p[0])*sa+(q[1]-p[1])*ca)/l<0.95)continue;for(let j=i+1;j<U.length;j++){const [p2,q2]=E(U[j]);if(Math.hypot(p2[0]-p[0],p2[1]-p[1])<0.002&&Math.hypot(q2[0]-q[0],q2[1]-q[1])<0.002){h=[p[0],p[1],0,q[0]-p[0],q[1]-p[1]];break}}}
            if(h){const v3=Math.sqrt(Math.max(0.6,v*v-1.6))*0.65,a3=Math.atan2(h[3],h[4])-0.1+(Math.random()-0.5)*0.06;/* measured: it comes to the end of the left flipper; 6 degrees wider it bounced off the slingshot straight back in */b.cap=false;b.capK=null;b.hx=b.hy=undefined;b.aux=false;b.ramp=null;b.z=0;b.x=h[0];b.y=h[1];b.vx=-Math.sin(a3)*v3;b.vy=-Math.cos(a3)*v3;b.lvl=0;b.air=b.air0=b.floor=0.02;b.vza=0;b.kickT=PT;b.kickK=k;b.outK=k;SND.play('kick',[k.x,k.y,0],0.8);scriptFire(m.name,'unhit',[],b);continue}}
          if(k.sub&&hz===undefined&&!(zu>0.008)){let q=null,qd=9;for(const c of TABLE.kickers){if(c===k||!c.sub)continue;const dx=c.x-k.x,dy=c.y-k.y,d=Math.hypot(dx,dy),dir=(dx*Math.sin(a)+dy*Math.cos(a))/(d||1);if(c.sub!==k.sub&&!(d<0.07&&dir>0.9&&c.z0<=k.z0+0.004&&!($n(speed)>25)))continue;  /* a deeper hole right in front of it, on a floor of its own (Addams Family: the swamp's release kicks to its lock-up) */if(dir>0.75&&d<qd){q=c;qd=d}}if(q){b.cap=false;b.capK=null;scriptFire(m.name,'unhit',[],b);b.uh=true;if(!(q.script&&q.script._en===false)){b.uh=false;tunnelTo(b,q,v);SND.play('kick',[k.x,k.y,0],0.5);continue}}}  /* its Unhit may have just switched that one off (Twilight Zone's slot machine) */  /* along the tunnel to its next hole */
          if(k.z>0.02&&!k.sub&&(k.rp||!FLOORS.some(f=>f.float&&Math.abs(f.top-k.z)<0.006&&inPoly(f.p,k.x,k.y)))){  /* a hole up on a ramp, kicked along it: the ball rolls on down that ramp (Alien's Kicker006 brings the ball back at the top of one) */
            let hit=null,bd=0.012;for(const Rp of TABLE.ramps||[])for(let i=0;i+1<Rp.pts.length;i++){const p=Rp.pts[i],q=Rp.pts[i+1],dx=q[0]-p[0],dy=q[1]-p[1],l2=dx*dx+dy*dy;if(l2<1e-10)continue;const u=clamp(((k.x-p[0])*dx+(k.y-p[1])*dy)/l2,0,1),d=Math.hypot(p[0]+dx*u-k.x,p[1]+dy*u-k.y);if(d>=bd||Math.abs(p[2]+(q[2]-p[2])*u-k.z)>0.012)continue;const c=(Math.sin(a)*dx+Math.cos(a)*dy)/Math.sqrt(l2);if(Math.abs(c)<0.6)continue;bd=d;hit={R:Rp,s:clamp(Rp.len[i]+(Rp.len[i+1]-Rp.len[i])*u,0.003,Rp.total-0.003),v:Math.sign(c)}}
            if(hit){b.cap=false;b.capK=null;b.z=0;b.kickT=PT;b.kickK=k;b.outK=k;b.vx=b.vy=0;b.lvl=b.floor=b.air=b.air0=b.vza=0;b.ramp={R:hit.R,s:hit.s,v:hit.v*Math.max(0.2,v)};SND.play('kick',[k.x,k.y,k.z],0.8);scriptFire(m.name,'unhit',[],b);continue}}
          b.cap=false;b.capK=null;b.z=k.z||0;if(k.z>0.015&&!k.sub){const f=FLOORS.find(f=>f.float&&Math.abs(f.top-k.z)<0.006&&inPoly(f.p,k.x,k.y)&&(TABLE.old||TABLE.gen||inPoly(f.p,k.x+Math.sin(a)*0.02,k.y+Math.cos(a)*0.02)));if(f){b.lvl=b.floor=b.air=b.air0=f.top;b.vza=0}}  /* kicked out up on a raised platform: it rolls on there */if(k.sub){const up=k.z0+$n(hz)*0.00054;b.z=0;if(up>0.012){b.air=b.air0=b.floor=up;b.vza=0}}  /* popped up out of the tunnel, up to a ramp or raised level if KickZ says so */if(zu>0.008){b.z=0;b.air=b.air0=b.floor=zu;b.vza=0}if(k.z){b.air=b.air0=k.z;b.vza=0}  /* from a hole up high the ball falls (clearing low walls), as in Visual Pinball */{const go=$n(speed)===0&&b.hx!==undefined&&!k.sub&&!k.z?0:1;let a2=a,v2=v;/* thrown out of the same tunnel hole a third time in a few seconds: it bounces straight back in, so another angle, wider each time (Addams Family's swamp) */if(k.sub&&go){if(b.rpK===k&&PT-b.rpT<9)b.rpN++;else b.rpN=0;b.rpK=k;b.rpT=PT;if(b.rpN>=2){a2+=(Math.random()<0.5?-1:1)*(0.12+Math.random()*0.18*Math.min(5,b.rpN-1));v2*=0.7+Math.random()*0.4}}b.x=k.x+Math.sin(a2)*0.006*go;b.y=k.y+Math.cos(a2)*0.006*go;b.vx=Math.sin(a2)*v2*go;b.vy=Math.cos(a2)*v2*go;if(!go&&!b.hid&&k.y>0.2)b.capt={x:k.x,y:k.y}}  /* Kick 0, 0 only lets go of a captive ball: it settles against its pegs (Tales of the Arabian Nights) */b.kickT=PT;b.kickK=k;b.outK=k;if(/trough|drain|rel|plung/i.test(k.name||'')||Math.abs(k.x-PL.x)<0.05)b.offD=b.onD=null;else{const f=FLOORS.find(f=>!f.float&&f.top>0.012&&f.x0<PL.x&&f.x1>PL.x);if(f&&!b.offD&&!(k.z>0.012)&&!($n(hz)>20)){b.offD=f;b.offT=PT-1}}  /* kicked out of a hole on the playfield: it can't climb onto the lane's deck either */  /* another hole won't catch it for 0.6 s */if(k.sub&&b.air>0){let R0=null,e0=0,d0=0.03;for(const Rp of TABLE.ramps||[])for(const e of [0,1]){const q=Rp.pts[e?Rp.pts.length-1:0],d=Math.hypot(q[0]-k.x,q[1]-k.y);if(d<d0&&Math.abs(q[2]-b.air)<0.012){R0=Rp;e0=e;d0=d}}
            if(R0){b.ramp={R:R0,s:e0?R0.total-0.002:0.002,v:(e0?-1:1)*Math.max(0.3,v)};b.lvl=b.floor=b.air=b.air0=b.vza=0}}  /* straight onto the ramp that starts there */
          SND.play('kick',[k.x,k.y,0],0.8);if(b.uh)b.uh=false;else scriptFire(m.name,'unhit',[],b)}},
        kickxyz(a,s){this.kick(a,s)},kickz(a,s,i,h){this.kick(a,s,i,h)},
        destroyball(){if(!k)return 0;let n=0;const held=balls.some(b=>b.live&&b.cap&&b.capK===k);  /* only the ball it caught, as in Visual Pinball: another one rolling in right behind it must still get its own Hit (Mars Attacks' multiball) */for(let i=balls.length-1;i>=0;i--){const b=balls[i];if(held?(b.live&&b.cap&&b.capK===k):(b.live&&!b.cap&&n===0&&SCR.active===b&&Math.hypot(b.x-k.x,b.y-k.y)<k.r)){b.live=false;b.lostWhy='removed by the script ('+(k.name||'kicker')+'.DestroyBall)';b.cap=false;n++;if(balls.length>1){balls.splice(i,1);if(b===ball)ball=balls[0]}}}return n},
        get lastcapturedball(){const b=balls.find(q=>q.cap&&q.capK===k);return b?ballAPI(b):null},ballcntover(){return balls.filter(b=>b.cap&&b.capK===k).length}});
        if(k)k.script=o;break}
      case 'Light':{const L=lightOf.get(key);o=new Obj(m);o.$L=L;defProps(o,{get state(){return L?L.state:0},set state(v){if(L){const q=$n(v);if(L.im&&q!==L.state)L.chg=++LCHG;L.state=q;L.t0=performance.now()}},get color(){return L?vbColor(L.color):0},set color(v){if(L){L.c1=fromVB(v);lampCol(L)}},
        get colorfull(){return L?vbColor(L.color):0},set colorfull(v){if(L){L.c2=fromVB(v);lampCol(L)}},get intensity(){return L?L.int*10:10},set intensity(v){if(L)L.int=Math.max(0,$n(v)/10)},get intensityscale(){return L&&L.is!==undefined?L.is:1},set intensityscale(v){if(L)L.is=$n(v)},
        get blinkpattern(){return L?L.blink:'10'},set blinkpattern(v){if(L)L.blink=vbStr(v)||'10'},get blinkinterval(){return L?L.blinkInterval:125},set blinkinterval(v){if(L)L.blinkInterval=$n(v)},falloff:100,falloffpower:2,fadespeedup:0.2,fadespeeddown:0.2,
        duration(a,ms,b){if(!L)return;L.state=$n(a);setTimeout(()=>{L.state=$n(b)},$n(ms))},getinplayintensity(){return L?L.cur*10:0},getinplaystate(){return L?L.state:0},getinplaystatebool(){return L?L.cur>0.5:false}});break}
      case 'Plunger':if(((J.physics&&J.physics.plungers2)||[]).some(q=>(q.name||'').toLowerCase()===key)){const q=J.physics.plungers2.find(q=>(q.name||'').toLowerCase()===key);o=new Obj(m);  /* a second plunger (a kickback): Fire knocks a ball resting on it up the table */
        let pb=-1;defProps(o,{pullback(){pb=PT},pullbackandretract(){pb=PT},fire(){const up=q.key&&pb>=0?0.45+Math.min(1,(PT-pb)*1.5)*3.95*clamp((q.spd||80)/80,0.6,1.4):3.2;pb=-1;for(const b of balls)if(b.live&&!b.cap&&Math.abs(b.x-q.x)<q.hw+0.01&&b.y>q.rest-0.03&&b.y<q.rest+0.06){b.vy=Math.max(b.vy,up);b.vx*=0.3}},position:0,mechplunger:false,autoplunger:false});break}
        o=new Obj(m);let pulled=false;defProps(o,{pullback(){pulled=true;if(PL.fireT<=0)PL.held=true},pullbackandretract(){this.pullback()},fire(){if((PL.autoPl||!pulled)&&PL.pull<0.9)PL.pull=0.9;  /* a script that fires it without ever pulling it back has an automatic plunger (Guns N' Roses' trigger) */release(PL.auto)},get position(){return PL.fireT>0?0:4.17+PL.pull*20.83}/* 0 is as far forward as it goes, 25 pulled right back, and it rests at a sixth */,set position(v){PL.pull=clamp(($n(v)-4.17)/20.83,0,1)},
        mechplunger:false,get autoplunger(){return !!PL.autoPl},set autoplunger(v){PL.autoPl=$t(v)},createball(){const nb=mkBall(PL.x,PL.rest+R+0.002);balls.push(nb);if(!ball.live)ball=nb;return ballAPI(nb)},motionDevice:0});break;
      case 'Textbox':o=new Obj(m);o._text=m.text||'';Object.defineProperty(o,'text',{get(){return this._text},set(v){this._text=vbStr(v);txtBox(m.name,this._text);SCR.dmdT=performance.now()}});break;
      case 'Gate':{const g=(TABLE.gates||[]).find(q=>q.n===key);o=new Obj(m);defProps(o,{get currentangle(){if(o._open)return 90;const t=g?PT-g.t:9;return t<0.9?70*(1-t/0.9)*Math.abs(Math.cos(t*9)):0},get open(){return !!o._open},set open(v){o._open=$t(v)},twoway:false});break}
      case 'Bumper':{const tb=(TABLE.bumpers||[]).find(q=>(q.name||'').toLowerCase()===key);o=new Obj(m);defProps(o,{get force(){return tb?tb.f:15},set force(v){if(tb)tb.f=$n(v)},threshold:1,scatter:0,hashitevent:true,playhit(){},disabled:false,state:m.state||0,blinkpattern:m.blink||'10',blinkinterval:m.blinkInterval||125});break}  /* VP9 bumpers have their own light (State) */  /* scripts that set a bumper's strength (an options menu) */
      case 'Spinner':{const sp=(TABLE.spinners||[]).find(q=>q.key===key);o=new Obj(m);defProps(o,{get currentangle(){return sp?((sp.a*180/Math.PI)%360+360)%360:0},angle:0,anglemax:0,anglemin:0,get damping(){return sp?sp.damp:0.9879},set damping(v){if(sp)sp.damp=clamp($n(v),0.5,0.9999)},elasticity:0.3});break}
      case 'Wall':o=new Obj(m);defProps(o,{disabled:false,slingshotstrength:4,slingshotthreshold:2});break;
      case 'Flasher':{const fl=(TABLE.flashers||[]).find(q=>q.key===key);o=new Obj(m);const c0=fl?Math.round(fl.col[0]*255)+Math.round(fl.col[1]*255)*256+Math.round(fl.col[2]*255)*65536:16777215;if(fl)fl.$c0=c0;
        defProps(o,{intensityscale:1,opacity:m.op===undefined?100:m.op,amount:100,color:c0,filter:'Overlay',modulatevsadd:1,displaytexture:false,get isvisible(){return !!this.visible},set isvisible(v){this.visible=$t(v)},get alpha(){return this.opacity*2.55},set alpha(v){this.opacity=vbNum(v)/2.55}/* the names Visual Pinball 9 had */,get addblend(){return fl?fl.add:false},set addblend(v){if(fl)fl.add=$t(v)},depthbias:0,height:m.fh===undefined?50:m.fh,imagea:m.img||'',imageb:m.imgb||''});break}  // gates swing in the physics; scripts that read the angle get 0
      case 'DispReel':o=new Obj(m);{let val=0;const q=m.reel||{rng:9,vis:true,n:5,w:30,h:40,sp:4,ut:50,st:2},c=a=>((a||[0,0,0])[0])|((a||[0,0,0])[1])<<8|((a||[0,0,0])[2])<<16;if(q.vis===false)o.visible=false;defProps(o,{  // score wheels: b2s.js draws them on the backglass
        setvalue(v){val=vbNum(v)},addvalue(v){val+=vbNum(v)},resettozero(){val=0},spinreel(){},updateinterval:q.ut,range:q.rng,steps:q.st,reels:q.n,digits:q.n,width:q.w,height:q.h,spacing:q.sp,backcolor:c(q.bc),istransparent:!!q.tr,isbackglass:true,sound:'',get value(){return val},set value(v){val=vbNum(v)}})}break;
      case 'LightSeq':o=new Obj(m);o.$name=m.name;LSEQ.push(o);defProps(o,{
        // Visual Pinball's light sequencer: animates the lights of a collection (attract modes, flashes), then hands them back
        play(seq,tail,rep,pause){const q=this.$q||(this.$q=[]);q.push({seq:vbNum(seq),tail:Math.max(0,vbNum(tail)||0),rep:Math.max(1,vbNum(rep)||1),pause:vbNum(pause)||0});if(!this.$run)lsNext(this)},
        stopplay(){this.$q=[];lsEnd(this,true)},updateinterval:m.upt||25,centerx:m.ctr?m.ctr[0]:0,centery:m.ctr?m.ctr[1]:0,collection:m.coll||''});break;
      case 'Trigger':{o=new Obj(m);const s=sensOf.get(key);if(s)s.script=o;o.ballcntover=()=>s?balls.filter(b=>b.live&&Math.hypot(b.x-s.x,b.y-s.y)<s.r).length:0;o.destroyball=()=>{/* takes the balls lying on it off the table, as a kicker does (Medieval Madness' drain is a trigger) */if(!s)return 0;const at=SENS.indexOf(s);let n=0;for(let i=balls.length-1;i>=0;i--){const b=balls[i];if(b.live&&!b.cap&&b.sin&&b.sin[at]){b.live=false;b.lostWhy='removed by the script ('+m.name+'.DestroyBall)';n++;if(balls.length>1){balls.splice(i,1);if(b===ball)ball=balls[0]}}}return n};break}
      default:o=new Obj(m);
    }
    objs.set(key,o)}
  // the table itself
  const tname=(J.tableName||'Table1').toLowerCase(),tobj=new Obj({name:J.tableName||'Table1',type:'Table'});
  Object.assign(tobj,{width:J.W/K,height:J.L/K,nudge(a,f){$b.nudge(a,f)},nudgegetcalibration(){},nudgesetcalibration(){},showdt:!!TABLE.reels/* its score wheels are on the picture a desktop shows */,showfss:false,filename:TABLE.name,version:10800,gi:true,playfieldreflectionstrength:0.2,
    nightday:50,ballfrontdecal:'',ballimage:'',defaultbulbintensityscale:1,tableheight:0,yieldtime:0,maxseparation:0,zpd:0,option(n,lo,hi,step,def){return def===undefined?vbNum(lo)||0:def},get options(){return 0}});
  objs.set(tname,tobj);
  // VBScript's Debug object (Visual Pinball's script debugger): Debug.Print goes to the log
  if(!objs.has('debug'))objs.set('debug',{$api:true,$type:'Debug',name:'Debug',print(...a){if((SCR.dbgN=(SCR.dbgN||0)+1)>400)return;const t=a.map(x=>vbStr(x)).join(' '),k=t.replace(/[\d.]+/g,'#'),M=SCR.dbg||(SCR.dbg=new Map()),n=(M.get(k)||0)+1;M.set(k,n);if(n<=2&&M.size<=30)console.log('script Debug.Print: '+t+(n===2?'  (more like this are left out)':''))}});
  for(const c of J.collections||[]){const items=c.items.map(n=>objs.get(n.toLowerCase())).filter(Boolean);
    const co={$api:true,name:c.name,$type:'Collection',$items:()=>items,get count(){return items.length},item(i){return items[Math.round($n(i))]},get $default(){return 'item'}};
    objs.set(c.name.toLowerCase(),co);items.forEach((o,i)=>{(o.$colls||(o.$colls=[])).push({c:c.name.toLowerCase(),i,ev:c.events})})}
  const $o=new Proxy({},{get:(_,k)=>{if(typeof k!=='string')return undefined;if(SCR.G&&k in SCR.G)return SCR.G[k];if(SCR.P&&SCR.P[k])return SCR.P[k];if(SCR.dyn&&k in SCR.dyn)return SCR.dyn[k];const o=objs.get(k);if(o)return o;if(k.startsWith('scriptengine')){const v={scriptenginemajorversion:5,scriptengineminorversion:8,scriptenginebuildversion:16384}[k];if(v)return v}if(SCR.roms&&SCR.roms.size){$err.number=500;$err.description="Variable is undefined: '"+k+"'"}  /* the machine scripts check for this error to see what a table has set */if(!SCR.warned.has(k)){SCR.warned.add(k);log('the script uses "'+k+'", which this table does not have')}if(SCR.roms&&SCR.roms.size)return undefined;const gh=ghost(k);objs.set(k,gh);return gh},
    set:(_,k,v)=>{if(SCR.G&&k in SCR.G)SCR.G[k]=v;else(SCR.dyn||(SCR.dyn={}))[k]=v;return true}});
  objs.set('activetable',tobj);
  SCR.objs=objs;deckSync();SCR.timerTick=timerTick;SCR.tname=tname;SCR.rt=null;
  const rt={$b,$o,$mg,$mc,$ms,$mia,$ci,$ia,$dim,$erase,$each,$cat,$add,$eq,$lt,$and,$or,$not,$xor,$idiv,$mod,$t,$n,$err};SCR.rt=rt;return rt;
}
// ExecuteGlobal / Execute: convert the code now and add what it defines to the running script
const dynCache=new Map();
function runDynamic(src){
  let f=dynCache.get(src);
  if(!f){const r=VBS2JS.convert(src,{dynamic:true,tolerant:true});try{f=new Function('return ('+r.js+')')()}catch(e){console.log('script: ExecuteGlobal code could not be converted: '+e.message+' – '+src.slice(0,60));f=null}dynCache.set(src,f)}
  if(!f||!SCR.rt)return;const S=f(SCR.rt);Object.assign(SCR.P,S.procs);S.$init();
}
// Scripting.Dictionary – a key/value table many scripts use
function makeDict(){
  const m=new Map(),key=k=>typeof k==='string'&&d.comparemode===1?k.toLowerCase():(typeof k==='number'?k:typeof k==='string'?k:k);
  const d={$api:true,$type:'Dictionary',name:'Dictionary',comparemode:0,get $default(){return 'item'},
    add(k,v){const kk=key(k);if(m.has(kk))throw new Error('This key is already associated with an element of this collection');m.set(kk,{k,v})},
    exists(k){return m.has(key(k))},item(k){const e=m.get(key(k));if(!e){m.set(key(k),{k,v:undefined});return undefined}return e.v},$let_item(k,v){const kk=key(k),e=m.get(kk);if(e)e.v=v;else m.set(kk,{k,v})},
    items(){return [...m.values()].map(e=>e.v)},keys(){return [...m.values()].map(e=>e.k)},remove(k){m.delete(key(k))},removeall(){m.clear()},get count(){return m.size},
    $let_key(k,nk){const e=m.get(key(k));if(e){m.delete(key(k));m.set(key(nk),{k:nk,v:e.v})}},$items(){return [...m.values()].map(e=>e.k)}};
  return d;
}
// a table opened only to look at: its script doesn't run, but two things are read out of it. The drawn flipper bats that follow a flipper (LFLogo.RotY = LeftFlipper.CurrentAngle), and which flash lamps it works: those stay dark (all lit at once they covered AC/DC in white)
function lookParts(code){const mv=new Map(),re=/\$ms\(\$o\.(\w+),"(rot[xyz]|objrot[xyz]|trans[xyz])",((?:[^;"]|"[^"]*"){1,140}?)\);/g,PR={rotx:0,roty:1,rotz:2,transx:3,transy:4,transz:5,objrotx:6,objroty:7,objrotz:8};let m;
  while((m=re.exec(code))){const q=/\$mg\(\$o\.(\w+),"currentangle"\)/.exec(m[3]);if(!q)continue;const f=flips.find(f=>(f.name||'').toLowerCase()===q[1]);if(!f)continue;
    const e=m[3].replace(q[0],'A').replace(/\$n\(/g,'(').replace(/\$add\(/g,'ADD(');if(!/^[-+*/().,\sA0-9D]+$/.test(e)||e.length>60)continue;let g;try{g=new Function('A','ADD','return '+e);if(!isFinite(g(1,(a,b)=>a+b)))continue}catch(_){continue}
    if(!mv.has(m[1]))mv.set(m[1],[]);const L=mv.get(m[1]);if(!L.some(v=>v.k===PR[m[2]]))L.push({k:PR[m[2]],f,g})}
  TABLE.lookMv=mv;for(const f of TABLE.flashers||[])f.dark=!!f.add||new RegExp('\\$o\\.'+f.key.replace(/\W/g,'\\$&')+'\\b').test(code)}
const ballObjs=new WeakMap();
function ballAPI(b){let a=ballObjs.get(b);if(a)return a;const K=VPXK,J=TABLE.J,org=J.origin||[0,J.L/K];
  a={$api:true,$type:'IBall',name:'ball',get x(){return b.x/K+org[0]},set x(v){b.x=(vbNum(v)-org[0])*K;b.scT=PT},get y(){return org[1]-b.y/K},set y(v){b.y=(org[1]-vbNum(v))*K;b.scT=PT},get z(){return b.cap&&b.zo&&b.zo.k===b.capK?b.zo.v:(b.z+R)/K+(J.zBase||0)},set z(v){if(b.cap)b.zo={k:b.capK,v:vbNum(v)}}/* a script that lifts a held ball step by step (Starship Troopers' upper hole) */,
    get velx(){return b.vx/K*0.01},set velx(v){b.vx=vbNum(v)*K*100},get vely(){return -b.vy/K*0.01},set vely(v){b.vy=-vbNum(v)*K*100},get velz(){return 0},set velz(v){},
    get id(){return balls.indexOf(b)},radius:25,mass:1,color:16777215,image:'',frontdecal:'',decalmode:false,uservalue:undefined,bulb_intensity_scale:1,playfieldreflectionscale:1,forcereflection:false,get visible(){return !b.hid},set visible(v){b.hid=!vbNum(v);if(b.hid)b.aux=true},
    get angmomx(){return 0},get angmomy(){return 0},get angmomz(){return 0},set angmomx(v){},set angmomy(v){},set angmomz(v){},destroyball(){b.live=false}};
  ballObjs.set(b,a);return a}
const vbColor=c=>(Math.round(c[0]*255)&255)|((Math.round(c[1]*255)&255)<<8)|((Math.round(c[2]*255)&255)<<16);
const fromVB=v=>{v=vbNum(v);return [(v&255)/255,((v>>8)&255)/255,((v>>16)&255)/255]};
const SNDMAP=[[/flip.*(down|release|dn)/i,'flipdown'],[/flip/i,'flip'],[/bumper|jet/i,'bumper'],[/sling/i,'sling'],[/drain/i,'drain'],[/plunger.*(pull)|pullback/i,'pull'],[/plunge|launch|autoplung/i,'plunge'],
  [/kick|saucer|ballrel|eject|popper/i,'kick'],[/knock/i,'knock'],[/chime|bell/i,'chime2'],[/target|drop/i,'target'],[/roll|lane|trigger|switch/i,'roll'],[/rubber|post|pin|sling/i,'rubber'],[/metal|gate|wire|rail|ramp/i,'metal'],[/wood|wall/i,'wood']];
// The table's own sounds (from its .vpx), played as Visual Pinball's PlaySound does: loop count (-1 = for ever), volume,
// pan (-1 left … 1 right), random pitch, pitch, and "use existing" (change the one already playing instead of starting another).
const TSND={want:new Map(),buf:new Map(),pend:new Map(),inst:new Map(),url:new Map(),size:0};
// Long songs are played from their file as they go: 2001's five minutes of music take 5 MB there and 121 MB unpacked
function tsndLong(n){if(TSND.url.has(n))return TSND.url.get(n);const f=tsndFile(n),z=TABLE.z,pr=(async()=>{try{const b=await z.blobOf(f);if(!b)return null;const wav=/\.wav$/i.test(f);if(b.size<(wav?4e6:3.5e5))return null;return URL.createObjectURL(new Blob([b],{type:wav?'audio/wav':/\.ogg$/i.test(f)?'audio/ogg':'audio/mpeg'}))}catch(e){return null}})();TSND.url.set(n,pr);return pr}
// everything unpacked goes (another table is coming; what is still wanted is unpacked again when it plays)
function tsndDrop(all){TSND.buf.clear();TSND.pend.clear();TSND.size=0;if(all){for(const p of TSND.url.values())Promise.resolve(p).then(u=>u&&URL.revokeObjectURL(u));TSND.url.clear()}}
function tsndStream(n,u,loops,vol,pan,rate,ac){const a=new Audio(),g=ac.createGain(),p=ac.createStereoPanner();a.preservesPitch=false;a.playbackRate=Math.max(0.25,Math.min(4,rate));a.src=u;g.gain.value=vol;p.pan.value=pan;ac.createMediaElementSource(a).connect(g);g.connect(p);
  p.connect(/roll|motor|hum|buzz/i.test(n)?SND.sfx:SND.mus);let left=loops;const src={a,onended:null,playbackRate:{setTargetAtTime:v=>{a.playbackRate=Math.max(0.25,Math.min(4,v))}},stop(){a.onended=null;a.pause();a.removeAttribute('src');a.load();p.disconnect();if(src.onended)src.onended()}};
  a.onended=()=>{if(left!==0){left--;a.currentTime=0;a.play().catch(()=>{})}else src.stop()};a.play().catch(()=>{});return {src,g,p}}
function tsndFile(n){const S=TABLE.J&&TABLE.J.sounds;return S?S[n]:null}
function tsndLoad(n){if(TSND.pend.has(n))return TSND.pend.get(n);
  const pr=(async()=>{try{const f=tsndFile(n),u=f&&await tsndLong(n);if(u){TSND.buf.set(n,{url:u,sampleRate:48000,duration:60});return TSND.buf.get(n)}const T=TABLE,b=f&&await TABLE.z.blobOf(f);if(!b||!SND.ac)return null;const ab=await SND.ac.decodeAudioData(await b.arrayBuffer());if(T!==TABLE)return null;TSND.size+=ab.length*ab.numberOfChannels*4;TSND.buf.set(n,ab);return ab}
    catch(e){console.log('table sound '+n+': '+e.message);return null}})();TSND.pend.set(n,pr);return pr}
function tsndPreload(){const mine=TABLE.J&&TABLE.J.mine;if(!TABLE.ownSnd&&!mine||!SND.ac)return;const S=TABLE.J.sounds;let k=0;
  // short sounds now (a few at a time), long ones (music) when first played
  const names=TABLE.ownSnd?Object.keys(S):mine.slice(),next=()=>{while(k<names.length&&!(POCKET&&TSND.size>6e7)/* a phone or headset: the rest when it is first played */){const n=names[k++];if(/^m_|music|song|theme|attract/i.test(n))continue;return tsndLoad(n).then(next)}};for(let i=0;i<4;i++)next()}
// many tables play their music as an ordinary sound: known by its name, or by being long
const isMusic=(n,b,loops)=>!/roll|motor|hum|buzz/i.test(n)&&(/^m_|^mu?s?_|music|song|theme|attract/i.test(n)||b.duration>=15||(loops<0&&b.duration>=5));
function tablePlay(name,loops,vol,pan,rnd,pitch,useEx,restart){
  const n=String(name).toLowerCase();if(!tsndFile(n)||!TABLE.ownSnd&&!(TABLE.J.mine||[]).includes(n))return false;
  SND.init();const ac=SND.ac;if(!ac||!PREF.sound)return true;
  const b=TSND.buf.get(n);if(!b){const t0=performance.now();TSND.want.set(n,t0);tsndLoad(n).then(bb=>{if(bb&&TSND.want.get(n)===t0&&(loops<0||performance.now()-t0<250))tablePlay(n,loops,vol,pan,rnd,pitch,useEx,restart)});return true}
  let set=TSND.inst.get(n);if(!set)TSND.inst.set(n,set=new Set());
  vol=Math.max(0,Math.min(2,vol));pan=Math.max(-1,Math.min(1,pan||0));let rate=Math.max(0.1,(b.sampleRate+(pitch||0))/b.sampleRate);if(rnd>0)rate*=1+(Math.random()*2-1)*Math.min(1,rnd)*0.1;
  if(useEx&&set.size){const t=ac.currentTime;for(const i of set){i.g.gain.setTargetAtTime(vol,t,0.02);i.p.pan.setTargetAtTime(pan,t,0.02);i.src.playbackRate.setTargetAtTime(rate,t,0.02)}if(!restart)return true}
  if(restart!==false&&useEx)for(const i of set)try{i.src.stop()}catch(e){}
  if(b.url){const it=tsndStream(n,b.url,loops,vol,pan,rate,ac);set.add(it);it.src.onended=()=>set.delete(it);TSND.played=(TSND.played||0)+1;TSND.last=n;return true}
  const src=ac.createBufferSource(),g=ac.createGain(),p=ac.createStereoPanner();src.buffer=b;src.playbackRate.value=rate;g.gain.value=vol;p.pan.value=pan;
  src.connect(g);g.connect(p);p.connect(isMusic(n,b,loops)?SND.mus:SND.sfx);
  if(loops<0)src.loop=true;src.start();if(loops>0)src.stop(ac.currentTime+b.duration/rate*(loops+1)),src.loop=true;
  const it={src,g,p};set.add(it);src.onended=()=>set.delete(it);TSND.played=(TSND.played||0)+1;TSND.last=n;return true}
// PlayMusic: a track from the Music folder that came with the table, or from Tables/Music on the server (Cyber Race opened as a bare .vpx); plays once, then the script hears MusicDone.
// Played from the file as it goes, never unpacked whole: four minutes of music take 90 MB that way, and a headset has no room for ten of them
function tableMusic(file,vol){const M=TABLE.J&&TABLE.J.music,p=String(file).split(/[\\/]+/).filter(q=>q&&q!=='.'&&q!=='..'),n=(p[p.length-1]||'').toLowerCase(),own=M&&M[n];if(!n)return;
  const miss=()=>{if(!SCR.warned.has('music '+n)){SCR.warned.add('music '+n);console.log('PlayMusic: "'+file+'" is not in the table\'s download, nor in the server\'s Tables/Music folder')}};if(!own&&!BESIDE){miss();return}
  SND.init();const ac=SND.ac;if(!ac)return;tableMusicStop();const tok=TSND.musTok=(TSND.musTok||0)+1;
  (async()=>{let ob=null;try{const L=own?[ob=URL.createObjectURL(await TABLE.z.blobOf(own,/\.ogg$/.test(n)?'audio/ogg':/\.wav$/.test(n)?'audio/wav':'audio/mpeg'))]:[...new Set([p.join('/'),p[p.length-1]])].map(q=>new URL('Tables/Music/'+q.split('/').map(encodeURIComponent).join('/'),location.href).href);
    const a=new Audio();a.preload='auto';let ok=false;for(const u of L){ok=await new Promise(r=>{a.oncanplay=()=>r(true);a.onerror=()=>r(false);a.src=u;a.load();setTimeout(()=>r(a.readyState>1),15000)});if(ok)break}
    const end=()=>{a.onended=a.onerror=a.oncanplay=null;a.pause();a.removeAttribute('src');a.load();if(ob){URL.revokeObjectURL(ob);ob=null}};
    if(!ok||tok!==TSND.musTok||!PREF.sound){end();if(!ok)miss();return}
    const g=ac.createGain();g.gain.value=Math.max(0,Math.min(1,vol));ac.createMediaElementSource(a).connect(g);g.connect(SND.mus);const src={a,stop(){end();g.disconnect()}};TSND.mus={src,g};
    a.onended=()=>{if(TSND.mus&&TSND.mus.src===src){TSND.mus=null;end();scriptFire(SCR.tname,'musicdone')}};a.onerror=null;await a.play()}catch(e){if(ob)URL.revokeObjectURL(ob);if(tok===TSND.musTok)console.log('PlayMusic '+file+': '+e.message)}})()}
function tableMusicStop(){TSND.musTok=(TSND.musTok||0)+1;const m=TSND.mus;TSND.mus=null;if(m)try{m.src.stop()}catch(e){}}
function tableStop(name){TSND.want.delete(String(name).toLowerCase());const set=TSND.inst.get(String(name).toLowerCase());if(set)for(const i of set)try{i.src.stop()}catch(e){}}
function tableSoundsStop(){TSND.want.clear();tableMusicStop();for(const set of TSND.inst.values())for(const i of set)try{i.src.stop()}catch(e){}TSND.inst.clear()}
function vpSound(name,loops){if(/^syn_/i.test(name)){const b=SCR.active;SND.play(String(name).slice(4).toLowerCase(),b?[b.x,b.y,0]:[W/2,L/2,0],0.9,true);return}/* asked for by name (the table editor's rules): also in a table with sounds of its own */if(loops===-1||/rolling|ballroll|fx_ballrolling|ramploop|motor/i.test(name))return;for(const [re,k] of SNDMAP)if(re.test(name)){SND.play(k,[TABLE.J?TABLE.J.W/2:0.26,0.2,0.02],0.8);return}}
function scriptCall(name,args,self){
  const f=SCR.P&&SCR.P[name];if(!f)return false;
  try{f.apply(self,args||[])}catch(e){const k=name+': '+e.message;const n=(SCR.errs.get(k)||0)+1;SCR.errs.set(k,n);if(n===1)console.log('script error in '+name+': '+e.message)}
  return true;
}
function scriptFire(objName,ev,args,b){if((ev==='hit'||ev==='unhit')&&SCR.objs){const q=SCR.objs.get(String(objName).toLowerCase());if(q&&q._en===false&&q.$type==='Trigger')return}  /* a trigger that is switched off */
  if(!SCR.on||!objName)return;const prev=SCR.active;if(b)SCR.active=b;if(ev==='hit'&&b&&!/drain/i.test(objName))SCR.hitN=(SCR.hitN||0)+1;
  const key=objName.toLowerCase(),o=SCR.objs.get(key);scriptCall(key+'_'+ev,args,o);
  if(o&&o.$colls)for(const c of o.$colls)if(c.ev!==false){const q=SCR.coll;SCR.coll=SCR.objs.get(c.c);try{scriptCall(c.c+'_'+ev,[c.i,...(args||[])],o)}finally{SCR.coll=q}}
  SCR.active=prev;
}
function scriptTick(dt){
  if(!SCR.on)return;SCR.frame=(SCR.frame||0)+1;
  for(const o of SCR.timerTick){if(!o._te)continue;const iv=o.$opm||(o.$opm=/^operator_?menu_?timer$/i.test(o.name)?-1:0)?Math.max(6000,o._ti):Math.max(1,o._ti);o.$acc+=dt*1000;if(o._ti<=0){o.$acc=0;scriptFire(o.name,'timer');continue}if(o.$acc<iv)continue;if(o.$opm){o.$acc=0;scriptFire(o.name,'timer');toast('The table\'s own settings: left flipper is next, right flipper chooses. Press Start to close it',9000);continue}
    /* Visual Pinball looks at its timers every millisecond, so one of 2 ms runs several times a picture (Indiana Jones 2008 raises the Ark that way). A costly one runs once */
    const n=Math.floor(o.$acc/iv);if(n<2){o.$acc-=iv;scriptFire(o.name,'timer');continue}
    const t0=performance.now(),N=o.$ms===undefined?1:Math.min(n,20,1+Math.floor(0.5/Math.max(o.$ms,0.004)));let k=0;for(;k<N&&o._te&&Math.max(1,o._ti)===iv;k++)scriptFire(o.name,'timer');const ms=(performance.now()-t0)/Math.max(1,k);o.$ms=o.$ms===undefined?ms:o.$ms*0.95+ms*0.05;o.$acc=o._te?Math.min(o.$acc-iv*n,iv):0}
  animTick();
}
// Visual Pinball 10.8's Animate events: LeftFlipper_Animate, Spinner1_Animate ... whenever the part has moved (and once at the start)
function animTick(){if(SCR.anP!==SCR.P){SCR.anP=SCR.P;SCR.an=[];for(const n in SCR.P)if(n.endsWith('_animate')){const o=SCR.objs.get(n.slice(0,-8));if(o)SCR.an.push({n,o,v:undefined})}}
  for(const a of SCR.an){const o=a.o;let v=0;if(o.$type==='Light')v=Math.round(Number(o.getinplayintensity())*100);else if(o.$type==='Flipper'||o.$type==='Spinner'||o.$type==='Gate')v=Math.round(Number(o.currentangle)*100);else v=o.isdropped?1:0;
    if(v!==a.v){a.v=v;scriptCall(a.n,[],o)}}}
// The table's own settings card (Bowie, Baseball: "Operator's Menu") lies over the flippers. It opens when the left flipper is held while no game is on, after 1.5 seconds: too easy to do by accident, so here it takes six (scriptTick).
// Start or a coin closes it without saving: the arrow goes on to its red cross, and that is chosen
function menuCard(){const o=SCR.objs&&SCR.objs.get('operatormenubackdrop');return !!o&&/^operator_?menu/i.test(String(o.image||''))}
function menuShut(){const kd=SCR.tname+'_keydown',ku=SCR.tname+'_keyup',tap=c=>{scriptCall(kd,[c]);if(SCR.P[ku])scriptCall(ku,[c])},red=()=>[...SCR.objs.values()].some(o=>/^operatoroption\d+$/i.test(o.name||'')&&/^redx$/i.test(String(o.image||'')));
  for(let i=0;i<16&&menuCard();i++)if(red()){tap(54);break}else tap(42)}
function scriptKey(down,code){if(!SCR.on)return false;if(down&&(code===2||code===6)&&menuCard())menuShut();if(!SCR.P[SCR.tname+(down?'_keydown':'_keyup')])return false;scriptFire(SCR.tname,down?'keydown':'keyup',[code]);return true}
async function startScript(z,J){
  tableSoundsStop();if(SND.ac)tsndPreload();
  for(const c of COL)c.api=null;
  if(SCR.vpm)SCR.vpm.stop();await VPM.load(z);
  SCR.on=false;SCR.started=false;XR.csT=-99;SCR.P=null;SCR.dyn={};dynCache.clear();SCR.errs.clear();SCR.warned.clear();SCR.dbgN=0;SCR.dbg=null;SCR.dmd='';SCR.dq=[];SCR.board=null;SCR.flex=null;SCR.t0=performance.now();SCR.pt0=PT;SCR.frame=0;
  TABLE.look='';TABLE.lookMv=null;if(z.has('look.txt')){TABLE.look=new TextDecoder().decode(await z.bytes('look.txt'));if(J.script&&z.has(J.script.file))try{lookParts(new TextDecoder().decode(await z.bytes(J.script.file)))}catch(e){console.log('look: '+e.message)}return false}
  if(!J.script||!z.has(J.script.file)){if(z.has('script.vbs'))setTimeout(()=>toast('This pack was made with an older Pinball-Tool and has no converted script – make the pack again with the current tool'),2500);return false}
  let code=new TextDecoder().decode(await z.bytes(J.script.file));
  SCR.coinKey=/addcreditkey/i.test(code);
  /* holes that only make balls: the script creates balls in them but has no Hit sub for them and never asks what they hold. Up on a ramp such a hole doesn't catch a ball that rolls by, as nothing would let it out (Alien's Kicker006) */
  {const M=TABLE.makers=new Set(),lc=code.toLowerCase();for(const m of lc.matchAll(/\$o\.([a-z_]\w*),"create(?:sized)?ball/g)){const n=m[1];if(!lc.includes('function '+n+'_hit_(')&&!lc.includes('$o.'+n+',"ballcntover"')&&!lc.includes('$o.'+n+',"lastcapturedball"'))M.add(n)}
    /* the hole beside the plunger lane that only serves balls: one that rolls back into it (Medieval Madness' multiball) may stay there for ever, so after 4 s it goes on to the lane */
    /* the holes of captive balls (core.vbs' cvpmCaptiveBall) */
    /* second plungers that the player's button works (FunHouse's left one) */
    {const kd=/function \w+_keydown_\([\s\S]{0,6000}/.exec(lc),t=kd&&kd[0].split(/\nfunction /)[0];TABLE.plung2=(J.physics&&J.physics.plungers2||[]).filter(q=>q.key=!!t&&t.includes('$o.'+(q.name||'').toLowerCase()+',"pullback"'))}
    TABLE.cages=new Set();for(const m of lc.matchAll(/"initcaptive",\[\$o\.\w+,\$o\.\w+,(\$b\.array\([^)]*\)|\$o\.\w+)/g))for(const q of m[1].matchAll(/\$o\.(\w+)/g))TABLE.cages.add(q[1]);
    const V=TABLE.serve=new Set();for(const n of [...M,...[...lc.matchAll(/"(?:initkick|initexit)",\[\$o\.([a-z_]\w*)/g)].map(m=>m[1])]){const k=(TABLE.kickers||[]).find(k=>(k.name||'').toLowerCase()===n);if(k&&!k.z&&!k.sub&&k.y<0.25&&Math.abs(k.x-PL.x)<0.09&&!lc.includes('function '+n+'_hit_(')&&!lc.includes('$o.'+n+',"ballcntover"')&&!lc.includes('$o.'+n+',"lastcapturedball"'))V.add(n)}}
  /* a variable alone on a line is a call when it holds a procedure (Set MotorCallback = GetRef("GameTimer"), then MotorCallback in core.vbs): that is how many tables of real machines turn their flipper bats, lamps and ball sounds on every tick (Tommy). Done here, so tables converted before get it too */
  code=code.replace(/^(\s*(?:try\{)?)([a-z]\w*_);(?=\}catch|\s*$)/gm,"$1if(typeof $2==='function')$2();");
  /* the game framework of many new original tables (GLF) works out the same few lamp colors over and over while it starts (Dark Chaos: most of its start): each is worked out once */
  if(/function adjusthexcolor_\(hexcolor_,percentage_\)\{/.test(code)&&/\$b\.mid\(hexcolor_,5,2\)/.test(code)&&/function fixrange_\(value_\)\{/.test(code)&&/\$R=\[percentage_\]/.test(code))code=code.replace('function adjusthexcolor_(hexcolor_,percentage_){',"function adjusthexcolor_(h,p){const M=adjusthexcolor_.$m||(adjusthexcolor_.$m=new Map());if(typeof h!=='string'||typeof p!=='number'&&typeof p!=='string')return adjusthexcolor_$o(h,p);const k=h+'|'+typeof p+p;let q=M.get(k);if(!q){const r=adjusthexcolor_$o(h,p);q=[r,$R[0]];if(M.size<5e4)M.set(k,q)}$R=[q[1]];return q[0]}\n  function adjusthexcolor_$o(hexcolor_,percentage_){");
  let factory;try{factory=new Function('return ('+code+')')()}catch(e){showErr('The table script could not be read: '+e.message);return false}
  const rt=makeRuntime(J);let S;try{S=factory(rt)}catch(e){showErr('The table script failed to start: '+e.message);return false}
  SCR.P=S.procs;SCR.G=S.G||{};SCR.on=true;
  for(const c of COL)c.api=c.obj?SCR.objs.get(c.obj.toLowerCase())||null:null;
  balls.forEach(b=>b.live=false);balls=[ball];
  try{S.$init()}catch(e){console.log('script error while starting: '+e.message)}
  for(const [k,o] of SCR.objs)if(k!==SCR.tname&&SCR.P[k+'_init'])scriptCall(k+'_init',[],o);
  scriptCall(SCR.tname+'_init',[],SCR.objs.get(SCR.tname));
  if(SCR.P[SCR.tname+'_optionevent'])scriptCall(SCR.tname+'_optionevent',[0],SCR.objs.get(SCR.tname));  /* the F12 table options (balls per game, music ...): their usual values */
  return true;
}


