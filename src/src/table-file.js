// ---------------------------------------------------------------- our own table file (.vpjs)
// The table as the reader and the table maker hand it to the converter, kept in one file: the editor writes it, the game and the editor read it.
// 8 letters "VPJSTAB1", the length of the text part, the text (JSON), then the pictures, sounds and models as they are; {"$b":[where, bytes, kind]} in the text points at one of those.
const VTAB=(()=>{const MAGIC='VPJSTAB1',KINDS=[Uint8Array,Float32Array,Uint16Array,Uint32Array];
  function write(T){const parts=[],seen=new Map();let off=0;
    const js=JSON.stringify(T,(k,v)=>{if(v instanceof ArrayBuffer)v=new Uint8Array(v);if(!ArrayBuffer.isView(v))return v;const kind=Math.max(0,KINDS.findIndex(K=>v instanceof K)),u=new Uint8Array(v.buffer,v.byteOffset,v.byteLength);
      const l=seen.get(v.buffer)||[],o=l.find(q=>q[0]===v.byteOffset&&q[1]===v.byteLength);if(o)return {$b:[o[2],o[1],kind]};const at=off;l.push([v.byteOffset,v.byteLength,at]);seen.set(v.buffer,l);parts.push(u);off+=u.length;const pad=-off&7;if(pad){parts.push(new Uint8Array(pad));off+=pad}return {$b:[at,u.length,kind]}});
    const t=new TextEncoder().encode(js),h=new Uint8Array(16+t.length+(-t.length&7)).fill(32);h.set(new TextEncoder().encode(MAGIC));new DataView(h.buffer).setUint32(8,t.length,true);new DataView(h.buffer).setUint32(12,0,true);h.set(t,16);return [h,...parts]}
  const is=buf=>buf.byteLength>16&&new TextDecoder().decode(new Uint8Array(buf,0,8))===MAGIC;
  function read(buf){if(ArrayBuffer.isView(buf))buf=buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength);if(!is(buf))throw new Error('this is not a table made with the editor');const n=new DataView(buf).getUint32(8,true),B=16+n+(-n&7);if(B>buf.byteLength)throw new Error('this file is not complete');
    return JSON.parse(new TextDecoder().decode(new Uint8Array(buf,16,n)),(k,v)=>{if(!v||typeof v!=='object'||!Array.isArray(v.$b))return v;const [o,l,q]=v.$b,K=KINDS[q]||Uint8Array;if(!(o>=0&&l>=0&&B+o+l<=buf.byteLength))throw new Error('this file is not complete');return new K(buf,B+o,l/K.BYTES_PER_ELEMENT)})}
  return {write,read,is}})();

// ---------------------------------------------------------------- changes to someone's table, without the table (a mod)
// Only what was moved, changed, added, deleted or rewritten, and which table it belongs to. The original file is needed to play it, and is never changed.
// T.ed.rules: what the editor's own rules say about a part (points, sound, lamp ...), by its name in lower case; ruled() writes them into the script.
const VMOD=(()=>{
  const bin=v=>ArrayBuffer.isView(v),eq=(a,b)=>{if(a===b)return true;if(bin(a)||bin(b)){if(!bin(a)||!bin(b)||a.byteLength!==b.byteLength)return false;const x=new Uint8Array(a.buffer,a.byteOffset,a.byteLength),y=new Uint8Array(b.buffer,b.byteOffset,b.byteLength);for(let i=0;i<x.length;i++)if(x[i]!==y[i])return false;return true}
    if(!a||!b||typeof a!=='object'||typeof b!=='object')return a!==a&&b!==b;const k=Object.keys(a);return k.length===Object.keys(b).length&&k.every(q=>eq(a[q],b[q]))};
  // what differs in one record: {set:{field:value}, off:[fields that are gone]}
  function fields(a,b,skip){const set={},off=[];for(const k in b)if(!(skip&&skip.has(k))&&b[k]!==undefined&&!eq(a[k],b[k]))set[k]=b[k];for(const k in a)if(!(skip&&skip.has(k))&&a[k]!==undefined&&b[k]===undefined)off.push(k);return Object.keys(set).length||off.length?{set,off:off.length?off:undefined}:null}
  const put=(o,d)=>{const r=Object.assign({},o,d.set);for(const k of d.off||[])delete r[k];return r},SK=new Set(['raw','mesh','$i']);
  // the script: the lines that differ, as [first line, lines taken out, lines put in]. A longest common run of lines, found around the middle part that changed
  function lines(a,b){const A=a.split('\n'),B=b.split('\n');let s=0,e=0;while(s<A.length&&s<B.length&&A[s]===B[s])s++;while(e<A.length-s&&e<B.length-s&&A[A.length-1-e]===B[B.length-1-e])e++;const n=A.length-s-e,m=B.length-s-e;if(!n&&!m)return null;
    if(n*m>9e6||!n||!m)return [[s,n,B.slice(s,s+m)]];const w=m+1,D=new Uint16Array((n+1)*w);for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)D[i*w+j]=A[s+i]===B[s+j]?D[(i+1)*w+j+1]+1:Math.max(D[(i+1)*w+j],D[i*w+j+1]);
    const out=[];let i=0,j=0,h=null;while(i<n||j<m){if(i<n&&j<m&&A[s+i]===B[s+j]){h=null;i++;j++;continue}if(!h)out.push(h=[s+i,0,[]]);if(j<m&&(i>=n||D[i*w+j+1]>=D[(i+1)*w+j])){h[2].push(B[s+j]);j++}else{h[1]++;i++}}return out}
  const hash=t=>{let a=0x811c9dc5,b=5381;for(let i=0;i<t.length;i++){const c=t.charCodeAt(i);a=Math.imul(a^c,0x01000193);b=Math.imul(b,33)+c|0}return (a>>>0).toString(16)+(b>>>0).toString(16)+'-'+t.length};
  // T0: the table as it was read. T: as it is now (its parts from T0 carry $i, their place in T0). base: {file, vpx, size}
  function make(T0,T,base){const left=new Set(),ch={},add=[],nm=i=>T0.items[i].NAME||'';
    for(const it of T.items){if(it.$i===undefined){add.push(it);continue}left.add(it.$i);const o=T0.items[it.$i];if(o===it)continue;const f=fields(o,it,SK),r=fields(o.raw||{},it.raw||{});if(f||r)ch[it.$i]={n:nm(it.$i),f:f||undefined,r:r||undefined}}
    const del=[];T0.items.forEach((o,i)=>{if(!left.has(i))del.push([i,nm(i)])});const mats={},images={};for(const k in T.mats)if(!eq(T.mats[k],(T0.mats||{})[k]))mats[k]=T.mats[k];for(const k in T.images)if(T.images[k]!==T0.images[k])images[k]=T.images[k];const S0=new Set(T0.sounds||[]),sounds=(T.sounds||[]).filter(s=>!S0.has(s));
    return {mod:1,base:Object.assign({name:(T0.info||{}).TableName||'',author:(T0.info||{}).AuthorName||'',version:(T0.info||{}).TableVersion||'',items:T0.items.length,script:hash(T0.script||'')},base),info:T.modInfo||{},ed:T.ed,ch,add,del,mats,images,sounds:sounds.length?sounds:undefined,
      game:fields(T0.game||{},T.game||{})||undefined,script:lines(T0.script||'',T.script||'')||undefined}}
  const count=M=>Object.keys(M.ch||{}).length+(M.add||[]).length+(M.del||[]).length+(M.script||[]).length+Object.keys((M.ed||{}).rules||{}).length+((M.ed||{}).goals||[]).length+Object.keys(M.images||{}).length+(M.sounds||[]).length+((M.ed||{}).music?1:0)+(M.game?1:0);
  // puts the changes onto the table; miss gets what could not be placed (another version of the table)
  function apply(T,M,miss){miss=miss||[];const I=T.items.slice(),by=new Map(),same=I.length===M.base.items;I.forEach((o,i)=>{const k=(o.NAME||'').toLowerCase();if(k&&!by.has(k))by.set(k,i)});
    const at=(i,n)=>{const o=I[i];if(o&&(o.NAME||'')===n&&(n||same))return +i;return n&&by.has(n.toLowerCase())?by.get(n.toLowerCase()):-1};
    for(const i in M.ch||{}){const c=M.ch[i],k=at(i,c.n);if(k<0){miss.push(c.n||'part '+i);continue}const o=I[k];I[k]=Object.assign(c.f?put(o,c.f):Object.assign({},o),{raw:c.r?put(o.raw||{},c.r):o.raw})}
    const gone=new Set();for(const [i,n] of M.del||[]){const k=at(i,n);if(k<0)miss.push(n||'part '+i);else gone.add(k)}
    const R=Object.assign({},T,{items:I.map((o,i)=>gone.has(i)?null:o).filter(Boolean).concat(M.add||[]),mats:Object.assign({},T.mats,M.mats),images:Object.assign({},T.images,M.images),game:M.game?put(T.game,M.game):T.game,ed:M.ed});
    if(M.sounds&&M.sounds.length){const own=new Map(M.sounds.map(s=>[s.name.toLowerCase(),s]));R.sounds=(T.sounds||[]).filter(s=>!own.has(s.name.toLowerCase())).concat(M.sounds)}
    if(M.script){if(hash(T.script||'')===M.base.script){const L=(T.script||'').split('\n');for(const [s,n,a] of M.script.slice().reverse())L.splice(s,n,...a);R.script=L.join('\n')}else miss.push('the changed script')}
    return R}
  // ---- the editor's own rules
  // how this script counts points: 'Add n, 0' (the table maker), 'AddScore n' (most original tables), or nothing we know
  function scorer(s){s=s||'';if(/^[ \t]*(?:Public[ \t]+|Private[ \t]+)?Sub[ \t]+Add[ \t]*\([ \t]*n[ \t]*,[ \t]*b[ \t]*\)/im.test(s))return n=>'Add '+n+', 0';const m=/^[ \t]*(?:Public[ \t]+|Private[ \t]+)?Sub[ \t]+(Add_?Scores?|AddPoints?)[ \t]*\([ \t]*(?:By(?:Val|Ref)[ \t]+)?\w+[ \t]*\)/im.exec(s);return m?n=>m[1]+' '+n:null}
  const evOf=it=>it.type==='Spinner'?'Spin':it.type==='Wall'&&(it.pts||[]).some(p=>p.sling)?'Slingshot':/^(Bumper|HitTarget|Trigger|Kicker|Gate|Wall|Rubber|Primitive)$/.test(it.type)?'Hit':/^Ramp$/.test(it.type)?'UnHit':'';
  function into(s,sub,body){const re=new RegExp('^([ \\t]*(?:Public[ \\t]+|Private[ \\t]+)?Sub[ \\t]+'+sub+'\\b[ \\t]*(?:\\([^)\\n]*\\))?)([^\\n]*)$','im');if(!re.test(s))return s.replace(/\s*$/,'\n')+'Sub '+sub+'()\n'+body.map(l=>'  '+l).join('\n')+'\nEnd Sub\n';
    return s.replace(re,(m,h,r)=>h+'\n'+body.map(l=>'  '+l).join('\n')+(r.replace(/^[ \t]*:?[ \t]*/,'').trim()?'\n  '+r.replace(/^[ \t]*:?[ \t]*/,''):''))}
  // ---- the bigger rules (T.ed.goals): when a set of parts is hit, all of them, in order, or so many times, something is awarded
  // a goal: {name, how:'all'|'order'|'times', n, secs, parts:[{p:part, l:its light}], pts, snd, say, lamp, give:''|'ball'|'double'|'more', once}
  const hasSub=(s,n)=>new RegExp('^[ \\t]*(?:Public[ \\t]+|Private[ \\t]+)?Sub[ \\t]+'+n+'\\b','im').test(s||''),isDrop=i=>i.type==='HitTarget'&&[1,2,7].includes(i.TRTY);
  // which awards this table's script can give
  function gives(T){const s=T.script||'',own=!!(T.ed||{}).auto;return {say:own||/^[ \t]*Sub[ \t]+Say[ \t]*\([ \t]*a[ \t]*,[ \t]*b[ \t]*,[ \t]*ms[ \t]*\)/im.test(s),ball:own||/\bbAgain\b/i.test(s)&&/\bL_Again\b/i.test(s),double:own,more:own}}
  // the goals that can work in this table: only parts, lights that are there
  function goalsOf(T){const by=new Map();for(const i of T.items)if(i.NAME)by.set(i.NAME.toLowerCase(),i);const lt=n=>{const i=n&&by.get(n.toLowerCase());return i&&i.type==='Light'?i.NAME:''};
    return ((T.ed||{}).goals||[]).map((g,k)=>({g,k:k+1,P:(g.parts||[]).map(q=>({it:by.get((q.p||'').toLowerCase()),l:lt(q.l)})).filter(q=>q.it&&evOf(q.it)),lamp:lt(g.lamp)})).filter(q=>q.P.length)}
  // the timers the goals use: the award shows for a moment before the lights go off and the targets come back up
  const timers=T=>goalsOf(T).filter(q=>!T.items.some(i=>i.NAME==='EdG'+q.k+'Timer')).map(q=>({type:'Timer',pts:[],raw:{},NAME:'EdG'+q.k+'Timer',TMIN:1200,TMON:false}));
  function goaled(T,s,pts){const G=goalsOf(T),can=gives(T);if(!G.length)return s;const live=/\bbGameInPlay\b/i.test(s)&&/\bTilted\b/i.test(s),str=t=>String(t||'').replace(/["\r\n]/g,'').slice(0,24),snm=t=>String(t||'').replace(/["\r\n]/g,''),L=["' ---- the rules made in the table editor"],reset=[];
    for(const {g,k,P,lamp} of G){const n='EdG'+k,need=g.how==='times'?Math.max(1,Math.round(g.n||5)):P.length,once=!!g.once,up=P.filter(q=>isDrop(q.it)).map(q=>'  '+q.it.NAME+'.IsDropped = 0'),lights=[...new Set(P.map(q=>q.l).filter(Boolean))];
      L.push("' "+(str(g.name)||'Rule '+k),'Dim '+n+'On('+P.length+'), '+n+'N, '+n+'T, '+n+'Busy, '+n+'Won',n+'N = 0 : '+n+'T = 0 : '+n+'Busy = False : '+n+'Won = False',
        'Sub '+n+'_Lamp(i, st)','  Select Case i',...P.map((q,i)=>q.l?'    Case '+i+' : '+q.l+'.State = st':'').filter(Boolean),'  End Select','End Sub',
        'Sub '+n+'_Clear()','  Dim i','  For i = 0 To '+(P.length-1),'    '+n+'On(i) = False : '+n+'_Lamp i, 0','  Next','  '+n+'N = 0',...up,'End Sub',
        'Sub '+n+'_Part(i)',...(live?['  If Not bGameInPlay Or Tilted Then Exit Sub']:[]),'  If '+n+'Busy Or '+n+'Won Then Exit Sub',...(g.secs>0?['  If '+n+'N > 0 And GameTime - '+n+'T > '+Math.round(g.secs*1000)+' Then '+n+'_Clear']:[]),
        ...(g.how==='order'?['  If i <> '+n+'N Then','    '+n+'_Clear','    If i > 0 Then Exit Sub','  End If']:g.how==='times'?[]:['  If '+n+'On(i) Then Exit Sub']),'  If '+n+'N = 0 Then '+n+'T = GameTime','  '+n+'On(i) = True : '+n+'N = '+n+'N + 1 : '+n+'_Lamp i, 1','  If '+n+'N >= '+need+' Then '+n+'_Win','End Sub',
        'Sub '+n+'_Win()','  '+n+'Busy = True',...(g.pts&&pts?['  '+pts(Math.round(g.pts))]:[]),...(g.snd?['  PlaySound "'+snm(g.snd)+'"']:[]),...(can.say&&(g.say||g.name)?['  Say "'+(str(g.say)||str(g.name)).toUpperCase()+'", "'+(g.pts&&pts?Math.round(g.pts).toLocaleString('en-US'):'')+'", 1800']:[]),...lights.map(l=>'  '+l+'.State = 2'),...(lamp?['  '+lamp+'.State = 1']:[]),
        ...(g.give==='ball'&&can.ball?[(T.ed||{}).auto?'  EdExtra = EdExtra + 1':'  bAgain = True : L_Again.State = 1']:g.give==='double'&&can.double?['  EdTimes = 2 : EdUntil = GameTime + 20000']:g.give==='more'&&can.more?['  ServeTimer.Enabled = True']:[]),'  '+n+'Timer.Enabled = True','End Sub',
        'Sub '+n+'Timer_Timer()','  '+n+'Timer.Enabled = False : '+n+'Busy = False',...(once?['  '+n+'Won = True']:[]),'  '+n+'_Clear','End Sub');
      reset.push(n+'Timer.Enabled = False : '+n+'Busy = False : '+n+'Won = False',n+'_Clear',...(lamp?[lamp+'.State = 0']:[]));
      P.forEach((q,i)=>{s=into(s,q.it.NAME+'_'+evOf(q.it),[n+'_Part '+i])})}
    const ng=['StartGame','ResetForNewGame','ResetForGame','NewGame'].find(n=>hasSub(s,n));if(ng)s=into(s,ng,reset);  /* a new game starts the rules afresh */
    return s.replace(/\s*$/,'\n')+L.join('\n')+'\n'}
  // music during a game: only where the script says when a game starts and ends in the way we know
  const tunes=T=>!!(T.ed||{}).auto||hasSub(T.script,'StartGame')&&hasSub(T.script,'GameOver')&&!/\bPlayMusic\b/i.test(T.script);
  function ruled(T){const rules=(T.ed||{}).rules||{};let s=T.script||'';const pts=scorer(s);s=goaled(T,s,pts);
      if(T.ed&&T.ed.music&&tunes(T)){const m=T.ed.music.replace(/["\r\n]/g,'');s=into(into(s,'GameOver',['StopSound "'+m+'"']),'StartGame',['StopSound "'+m+'"','PlaySound "'+m+'", -1, 0.6'])}
      for(const it of T.items){const r=rules[(it.NAME||'').toLowerCase()],ev=r&&evOf(it);if(!ev||!it.NAME)continue;const b=[],n=it.NAME;
      if(r.pts&&pts)b.push(pts(Math.round(r.pts)));if(r.snd)b.push('PlaySound "'+r.snd+'"');if(r.lamp&&T.items.some(q=>(q.NAME||'').toLowerCase()===r.lamp.toLowerCase()))b.push(r.how==='flip'?'If '+r.lamp+'.State = 0 Then '+r.lamp+'.State = 1 Else '+r.lamp+'.State = 0':r.lamp+'.State = '+(r.how==='blink'?2:r.how==='off'?0:1));
      if(it.type==='Kicker'&&r.kick){b.push(n+'.TimerInterval = '+Math.round((r.wait===undefined?1:r.wait)*1000),n+'.TimerEnabled = True');s=into(s,n+'_Timer',[n+'.TimerEnabled = False','PlaySound "syn_kick"',n+'.Kick '+Math.round(r.ang||0)+', '+Math.round(r.kick)])}
      if(it.type==='HitTarget'&&r.drop)b.push(n+'.IsDropped = 1');if(it.type==='HitTarget'&&r.up){b.push(n+'.TimerInterval = '+Math.round(r.up*1000),n+'.TimerEnabled = True');s=into(s,n+'_Timer',[n+'.TimerEnabled = False',n+'.IsDropped = 0'])}
      if(b.length)s=into(s,n+'_'+ev,b)}return s}
  return {into,make,apply,count,gives,tunes,goalsOf,timers,ruled,scorer,evOf,hash,eq}})();
