// ---------------------------------------------------------------- the VBScript converter (for code a script builds while it runs)
// VisualPinballJS – converts a table's VBScript into JavaScript (own code). The result runs on the
// game's small runtime ($rt): table objects, events and the VBScript built-in functions.
const VBS2JS=(()=>{
  // ---------------------------------------------------------------- words the converter knows
  const BUILTIN_F=new Set(('abs array asc atn cbool cbyte ccur cdate cdbl chr cint clng cos csng cstr date dateadd datediff datepart dateserial day eval exp filter fix formatcurrency formatdatetime formatnumber formatpercent getref hex hour inputbox instr instrrev int isarray isdate isempty isnull isnumeric isobject join lbound lcase left len log ltrim mid minute month monthname msgbox now oct replace rgb right rnd round rtrim second sgn sin space split sqr strcomp string strreverse tan time timer timeserial trim typename ubound ucase vartype weekday weekdayname year createobject getobject scriptengine setlocale getlocale typeof '+
    // Visual Pinball globals
    'playsound stopsound playmusic endmusic musicvolume gametime frameindex getballs getelements activeball loadvalue savevalue nudge getplayerhwnd addobject beginmodal endmodal getcustomparam gettextfile updatematerial getmaterial getserialdevices loadtexture materialcolor printdebug setupvpm debugprint').split(' '));
  const BUILTIN_C=new Set(('lightstateoff lightstateon lightstateblinking vbcrlf vbcr vblf vbnewline vbtab vbnullstring vbnullchar vbtrue vbfalse vbusedefault vbblack vbred vbgreen vbyellow vbblue vbmagenta vbcyan vbwhite vbbinarycompare vbtextcompare vbempty vbnull vbinteger vblong vbsingle vbdouble vbcurrency vbdate vbstring vbobject vberror vbboolean vbvariant vbbyte vbarray vbokonly vbokcancel vbyesno vbcritical vbquestion vbexclamation vbinformation vbsunday vbmonday err '+
    'leftflipperkey rightflipperkey leftstagedflipperkey rightstagedflipperkey plungerkey startgamekey addcreditkey addcreditkey2 lefttiltkey righttiltkey centertiltkey mechanicaltilt leftmagnasave rightmagnasave lockbarkey exitgame keyupperleft keyupperright keyfront keyrules rendermode renderingmode nightday version vpbuildversion showdt displaydmd tablesavedir userdirectory scriptsdirectory windowwidth windowheight ballsize ballmass shownudge'
    ).split(' '));
  // Visual Pinball light-sequence effects (numbers for LightSeq.Play)
  const SEQ=new Map();['seqblinking','seqrandom','seqalloff','seqallon','sequpon','sequpoff','seqdownon','seqdownoff','seqrighton','seqrightoff','seqlefton','seqleftoff',
    'seqdiaguprighton','seqdiaguprightoff','seqdiaguplefton','seqdiagupleftoff','seqdiagdownrighton','seqdiagdownrightoff','seqdiagdownlefton','seqdiagdownleftoff',
    'seqmiddleouthorizon','seqmiddleouthorizoff','seqmiddleinhorizon','seqmiddleinhorizoff','seqmiddleoutverton','seqmiddleoutvertoff','seqmiddleinverton','seqmiddleinvertoff',
    'seqstripe1horizon','seqstripe1horizoff','seqstripe2horizon','seqstripe2horizoff','seqstripe1verton','seqstripe1vertoff','seqstripe2verton','seqstripe2vertoff',
    'seqhatch1horizon','seqhatch1horizoff','seqhatch2horizon','seqhatch2horizoff','seqhatch1verton','seqhatch1vertoff','seqhatch2verton','seqhatch2vertoff',
    'seqcircleouton','seqcircleoutoff','seqcircleinon','seqcircleinoff','seqclockrighton','seqclockrightoff','seqclocklefton','seqclockleftoff',
    'seqradarrighton','seqradarrightoff','seqradarlefton','seqradarleftoff','seqwiperrighton','seqwiperrightoff','seqwiperlefton','seqwiperleftoff',
    'seqfanlefton','seqfanleftoff','seqfanrighton','seqfanrightoff','seqarcbottomlefton','seqarcbottomleftoff','seqarcbottomrighton','seqarcbottomrightoff',
    'seqarctoplefton','seqarctopleftoff','seqarctoprighton','seqarctoprightoff','seqscrewrighton','seqscrewrightoff','seqscrewlefton','seqscrewleftoff','seqlastdynamic'].forEach((n,i)=>SEQ.set(n,i));
  const KW=new Set('and as byref byval call case class const dim do each else elseif empty end eqv erase error exit explicit false for function get goto if imp in is let loop me mod new next not nothing null on option or preserve private property public redim rem resume select set step sub then to true until wend while with xor'.split(' '));
  // ---------------------------------------------------------------- lexer
  function lex(src){
    src=String(src).replace(/\r\n?/g,'\n');  // old Mac-style line breaks (a lone CR) also end a line
    const T=[],n=src.length;let i=0,line=1;
    const push=(t,v,x)=>T.push(Object.assign({t,v,line},x||{}));
    while(i<n){const c=src[i];
      if(c==='\r'){i++;continue}
      if(c==='\n'){push('nl');line++;i++;continue}
      if(c===' '||c==='\t'||c==='\f'||c==='\u00a0'){i++;continue}
      if(c==='_'){let j=i+1;while(src[j]===' '||src[j]==='\t')j++;if(src[j]==='\r')j++;if(src[j]==='\n'||j>=n){i=j+1;line++;continue}}
      if(c==="'"){while(i<n&&src[i]!=='\n')i++;continue}
      if(c===':'){push('nl',null,{colon:true});i++;continue}
      if(c==='"'){let s='';i++;while(i<n&&src[i]!=='\n'){if(src[i]==='"'){if(src[i+1]==='"'){s+='"';i+=2;continue}i++;break}s+=src[i++]}push('str',s);continue}
      if(c==='#'){const j=src.indexOf('#',i+1);if(j>0&&j-i<40&&!src.slice(i,j).includes('\n')){push('str',src.slice(i+1,j));i=j+1;continue}}
      if(/[0-9]/.test(c)||(c==='.'&&/[0-9]/.test(src[i+1]||'')&&!(T.length&&!/[ \t]/.test(src[i-1]||'')/* with a space before it, it is a number: RandomBump3 .1, 5 (Back to the Future) */&&(T[T.length-1].t==='id'||T[T.length-1].v===')')))){
        let j=i;while(j<n&&/[0-9.]/.test(src[j]))j++;if(/[eE]/.test(src[j]||'')&&/[-+0-9]/.test(src[j+1]||'')){j+=2;while(/[0-9]/.test(src[j]||''))j++}
        push('num',parseFloat(src.slice(i,j)));i=j;if(/[#!@&%]/.test(src[i]||'')&&!/[A-Za-z0-9_]/.test(src[i+1]||''))i++;continue}
      if(c==='&'&&/[hH]/.test(src[i+1]||'')&&/[0-9a-fA-F]/.test(src[i+2]||'')){let j=i+2;while(/[0-9a-fA-F]/.test(src[j]||''))j++;let s=src.slice(i+2,j),v=parseInt(s,16);
        if(src[j]==='&')j++;else if(s.length<=4&&v>=0x8000)v-=0x10000;push('num',v);i=j;continue}
      if(c==='&'&&/[oO]/.test(src[i+1]||'')&&/[0-7]/.test(src[i+2]||'')){let j=i+2;while(/[0-7]/.test(src[j]||''))j++;push('num',parseInt(src.slice(i+2,j),8));i=j;if(src[i]==='&')i++;continue}
      if(/[A-Za-z]/.test(c)){let j=i;while(j<n&&/[A-Za-z0-9_]/.test(src[j]))j++;const w=src.slice(i,j);if(/[$%&!#@]/.test(src[j]||'')&&!/[A-Za-z0-9_"]/.test(src[j+1]||'')&&src[j]!=='&')j++;
        if(w.toLowerCase()==='rem'&&(T.length===0||T[T.length-1].t==='nl')){while(i<n&&src[i]!=='\n')i++;continue}
        push('id',w.toLowerCase(),{raw:w});i=j;continue}
      if(c==='['){const j=src.indexOf(']',i);const w=src.slice(i+1,j);push('id',w.toLowerCase().replace(/\W/g,'_'),{raw:w});i=j+1;continue}
      const two=src.slice(i,i+2);if(two==='<>'||two==='<='||two==='>='||two==='=<'||two==='=>'){push('op',two==='=<'?'<=':two==='=>'?'>=':two);i+=2;continue}
      // "Case keyFrame  .Hidden = True": after a Case and a space, a dot starts the statement (a member of the With object)
      if(c==='.'&&/[ \t]/.test(src[i-1]||'')&&T.length&&['id','num','str'].includes(T[T.length-1].t)&&T[T.length-1].v!=='case'&&/^[ \t]*case\b[^\n]*$/i.test(src.slice(src.lastIndexOf('\n',i)+1,i))&&!T.slice(T.map(x=>x.v).lastIndexOf('case')).some(x=>x.t==='nl'))push('nl',null,{colon:true});
      if('&+-*/\\^=<>(),.;'.includes(c)){push('op',c);i++;continue}
      i++;
    }
    push('nl');push('eof');return T;
  }
  // ---------------------------------------------------------------- converter
  function convert(src,opts){
    opts=opts||{};
    const T=ownLines(lex(src)),notes=[];let p=0;
    const note=(line,msg)=>{if(notes.length<300)notes.push({line,msg})};
    const EOFT=T[T.length-1],peek=(k)=>T[p+(k||0)]||EOFT,next=()=>T[p++],isId=(v,k)=>{const t=T[p+(k||0)];return t&&t.t==='id'&&t.v===v},isOp=(v,k)=>{const t=T[p+(k||0)];return t&&t.t==='op'&&t.v===v};
    const expectOp=v=>{if(isOp(v)){p++;return true}note(peek().line,`expected "${v}"`);return false};
    const skipLine=()=>{while(peek().t!=='nl'&&peek().t!=='eof')p++};
    const N=s=>s+'_';                                     // a script name in JavaScript
    // first pass: procedures, classes, arrays, globals
    const procs=new Set(),classes=new Map(),globals=new Set(),arrays=new Set(),consts=new Set();
    {let cls=null,depth=0;
      for(let i=0;i<T.length;i++){const t=T[i],prevNl=i===0||T[i-1].t==='nl';if(!prevNl||t.t!=='id')continue;
        let j=i;while(T[j].t==='id'&&['public','private','default','static'].includes(T[j].v))j++;
        const w=T[j].v;
        if(w==='class'&&T[j+1].t==='id'){cls={name:T[j+1].v,vars:new Set(),methods:new Set(),props:new Set(),defaultName:null};classes.set(cls.name,cls);continue}
        if(w==='end'&&T[j+1]&&T[j+1].v==='class'){cls=null;continue}
        if(w==='end'&&T[j+1]&&['sub','function','property'].includes(T[j+1].v)){depth=0;continue}
        if((w==='sub'||w==='function')&&T[j+1].t==='id'){if(T.slice(i,j).some(x=>x.v==='default')&&cls)cls.defaultName=T[j+1].v;if(cls)cls.methods.add(T[j+1].v);else procs.add(T[j+1].v);depth=1;continue}
        if(w==='property'&&T[j+2]&&T[j+2].t==='id'){if(cls){cls.props.add(T[j+2].v);if(T.slice(i,j).some(x=>x.v==='default'))cls.defaultName=T[j+2].v}depth=1;continue}
        const isDecl=w==='dim'||(j>i&&T[j].t==='id'&&!['sub','function','property','const','class'].includes(w))||w==='const'||w==='redim';
        if(isDecl&&depth===0){let k=w==='dim'||w==='const'||w==='redim'?j+1:j;if(T[k]&&T[k].v==='preserve')k++;
          while(T[k]&&T[k].t==='id'){const nm=T[k].v;if(cls)cls.vars.add(nm);else{globals.add(nm);if(w==='const')consts.add(nm)}k++;
            if(T[k]&&T[k].v==='('){if(!cls)arrays.add(nm);let d=1;k++;while(d&&T[k].t!=='eof'){if(T[k].v==='(')d++;else if(T[k].v===')')d--;k++}}
            if(w==='const'&&T[k]&&T[k].v==='='){while(T[k]&&T[k].t!=='nl'&&T[k].v!==',')k++}
            if(T[k]&&T[k].v===',')k++;else break}}
        // implicit globals (assigned at the top level, never declared)
        if(depth===0&&!cls&&T[i].t==='id'&&!KW.has(T[i].v)&&T[i+1]&&T[i+1].v==='=')globals.add(T[i].v);
      }}
    // ByRef: for every Sub/Function, the parameters (not marked ByVal) that its body assigns to. A call that passes a plain
    // variable for one of them gets the new value back, as VBScript does (arguments are ByRef unless ByVal or in brackets).
    const OUTP=new Map();
    {let cls=null;
      for(let i=0;i<T.length;i++){const t=T[i];if(t.t!=='id')continue;const prevNl=i===0||T[i-1].t==='nl';
        if(prevNl&&t.v==='class'&&T[i+1]&&T[i+1].t==='id'){cls=T[i+1].v;continue}
        if(prevNl&&t.v==='end'&&T[i+1]&&T[i+1].v==='class'){cls=null;continue}
        if((t.v==='sub'||t.v==='function')&&T[i+1]&&T[i+1].t==='id'&&(i===0||T[i-1].t==='nl'||['public','private','default','static'].includes(T[i-1].v))&&!(T[i-1]&&T[i-1].v==='end')&&!(T[i-1]&&T[i-1].v==='exit')){
          const name=T[i+1].v,pm=new Map();let k=i+2,idx=0;
          if(T[k]&&T[k].v==='('){k++;let byval=false;while(T[k]&&T[k].v!==')'&&T[k].t!=='eof'&&T[k].t!=='nl'){const v=T[k].v;
              if(v==='byval'){byval=true;k++;continue}if(v==='byref'){k++;continue}
              if(v===','){idx++;byval=false;k++;continue}
              if(T[k].t==='id'&&!pm.has(v)&&!(T[k-1]&&T[k-1].t==='id'&&T[k-1].v!=='byval'&&T[k-1].v!=='byref'))pm.set(v,byval?-1:idx);k++}}
          const out=new Set();
          for(;k<T.length;k++){const u=T[k];if(u.t==='eof')break;if(u.t==='id'&&u.v==='end'&&T[k+1]&&(T[k+1].v==='sub'||T[k+1].v==='function'))break;
            if(u.t!=='id'||!pm.has(u.v)||pm.get(u.v)<0)continue;const pv=T[k-1];
            const atStart=pv.t==='nl'||(pv.t==='id'&&['then','else','set','let','redim','preserve'].includes(pv.v));
            if(atStart&&T[k+1]&&(T[k+1].v==='='||pv.v==='redim'||pv.v==='preserve'))out.add(pm.get(u.v))}
          if(out.size)OUTP.set((cls?cls+'.':'')+name,[...out].sort((a,b)=>a-b));i=k}}}
    const outOf=(n,inCls)=>OUTP.get(inCls&&cls?cls.name+'.'+n:n);
    // scopes
    let fn=null,cls=null,withN=0;const withStack=[];let resumeNext=false,tmpN=0;
    const local=n=>fn&&fn.locals.has(n),isClassVar=n=>cls&&(cls.vars.has(n)||cls.props.has(n)),isClassMethod=n=>cls&&cls.methods.has(n);
    const DYN=!!opts.dynamic;
    const kind=n=>{
      if(fn&&fn.name===n&&fn.isFunc)return 'ret';
      if(local(n))return 'var';
      if(DYN&&!isClassVar(n)&&!isClassMethod(n)&&!classes.has(n)){if(BUILTIN_C.has(n))return 'bconst';if(SEQ.has(n))return 'seq';if(BUILTIN_F.has(n))return 'bfunc';if(n==='me')return 'me';return 'obj'}
      if(isClassVar(n))return 'cvar';if(isClassMethod(n))return 'cmethod';
      if(globals.has(n))return 'var';if(procs.has(n))return 'proc';if(classes.has(n))return 'class';
      if(BUILTIN_C.has(n))return 'bconst';if(SEQ.has(n))return 'seq';if(BUILTIN_F.has(n))return 'bfunc';
      if(n==='me')return 'me';return 'obj';
    };
    // ------------------------------------------------ expressions (AST)
    function parseArgs(){const a=[];if(isOp(')')){p++;return a}
      for(;;){if(isOp(',')){a.push(null);p++;continue}if(isOp(')')){a.push(null);p++;break}a.push(parseExpr());if(isOp(',')){p++;if(isOp(')')){a.push(null);p++;break}continue}expectOp(')');break}
      return a}
    function parsePrimary(){
      const t=peek();
      if(t.t==='num'){p++;return {k:'lit',js:String(t.v)}}
      if(t.t==='str'){p++;return {k:'lit',js:JSON.stringify(t.v)}}
      if(t.t==='op'&&t.v==='('){p++;const e=parseExpr();expectOp(')');if(e.k==='name'&&isOp('(')&&kind(e.n)==='bfunc')return post(e);/* (int)(a / b), as Batman Dark Knight writes it */const pe={k:'paren',e};return isOp('(')||(isOp('.')&&peek(1).t==='id')?post(pe):pe}  /* (New Thing)(a, b): its default method */
      if(t.t==='op'&&t.v==='.'){p++;const m=next();return post({k:'mem',o:{k:'with'},n:m.v})}
      if(t.t==='id'){p++;
        switch(t.v){case 'true':return {k:'lit',js:'true'};case 'false':return {k:'lit',js:'false'};case 'nothing':case 'null':return {k:'lit',js:'null'};case 'empty':return {k:'lit',js:'undefined'};
          case 'me':return post({k:'me'});
          case 'new':{const c=next();return {k:'lit',js:classes.has(c.v)?`new $cl.${N(c.v)}()`:`$b.createobject(${JSON.stringify(c.raw||c.v)})`}}}
        return post({k:'name',n:t.v,line:t.line})}
      note(t.line,'could not read an expression near "'+(t.raw||t.v||t.t)+'"');p++;return {k:'lit',js:'undefined'};
    }
    function post(e){
      for(;;){
        if(isOp('(')){const at=p;p++;e={k:'call',f:e,args:parseArgs(),at};continue}
        if(isOp('.')&&peek(1).t==='id'){p++;e={k:'mem',o:e,n:next().v};continue}
        return e}
    }
    const BIN=[['imp'],['eqv'],['xor'],['or'],['and']];
    function parseExpr(){return parseImp()}
    function binLevel(names,sub,mk){let l=sub();for(;;){const t=peek();const v=t.t==='id'||t.t==='op'?t.v:null;if(!names.includes(v))return l;p++;const r=sub();l={k:'bin',op:v,l,r}}}
    const parseImp=()=>binLevel(['imp'],parseEqv),parseEqv=()=>binLevel(['eqv'],parseXor),parseXor=()=>binLevel(['xor'],parseOr),parseOr=()=>binLevel(['or'],parseAnd),parseAnd=()=>binLevel(['and'],parseNot);
    function parseNot(){if(isId('not')){p++;return {k:'un',op:'not',e:parseNot()}}return parseCmp()}
    const parseCmp=()=>binLevel(['=','<>','<','>','<=','>=','is'],parseCat),parseCat=()=>binLevel(['&'],parseAdd),parseAdd=()=>binLevel(['+','-'],parseMod),
      parseMod=()=>binLevel(['mod'],parseIdiv),parseIdiv=()=>binLevel(['\\'],parseMul),parseMul=()=>binLevel(['*','/'],parseUnary);
    function parseUnary(){if(isOp('-')){p++;return {k:'un',op:'neg',e:parseUnary()}}if(isOp('+')){p++;return parseUnary()}return parsePow()}
    function parsePow(){let l=parsePrimary();while(isOp('^')){p++;const r=isOp('-')?(p++,{k:'un',op:'neg',e:parsePrimary()}):parsePrimary();l={k:'bin',op:'^',l,r}}return l}
    // ------------------------------------------------ expressions -> JavaScript
    const withVar=()=>withStack.length?withStack[withStack.length-1]:(note(0,'"." used outside With'),'undefined');
    const args=a=>a.map(x=>x?ev(x):'undefined').join(',');
    // a call to a procedure that changes some of its parameters: copy the new values into the variables passed for them
    function byRef(js,outs,a){if(!outs)return js;const w=[];
      outs.forEach((ix,j)=>{const x=a[ix];if(!x||x.k!=='name')return;const k=kind(x.n);if(k!=='var'&&k!=='cvar'&&k!=='ret')return;w.push(assign(x,'$R['+j+']'))});
      return w.length?`$wb(${js},()=>{${w.join(';')}})`:js}
    function nameJS(n,callIt){const k=kind(n);
      switch(k){case 'ret':return N(n)+'$r';case 'var':return N(n);case 'cvar':return 'this.'+n;case 'cmethod':return callIt?`this.${n}()`:`this.${n}`;
        case 'seq':return String(SEQ.get(n));
        case 'proc':return callIt?N(n)+'()':N(n);case 'bconst':return '$b.'+n;case 'bfunc':return callIt?`$b.${n}()`:`$b.${n}`;case 'me':return 'this';case 'class':return N(n);
        default:return DYN&&callIt?`$ci($o.${n},[])`:'$o.'+n}}
    function ev(e){
      switch(e.k){
        case 'lit':return e.js;
        case 'paren':return '('+ev(e.e)+')';
        case 'me':return 'this';
        case 'with':return withVar();
        case 'name':return nameJS(e.n,true);
        case 'mem':return `$mg(${ev(e.o)},${JSON.stringify(e.n)})`;
        case 'call':{
          if(e.f.k==='name'){const n=e.f.n,k=kind(n);
            if(k==='proc')return byRef(`${N(n)}(${args(e.args)})`,outOf(n,false),e.args);
            if(k==='cmethod')return byRef(`this.${n}(${args(e.args)})`,outOf(n,true),e.args);
            if(k==='bfunc'){if(n==='getref')return `$b.getref(${args(e.args)},$P)`;return `$b.${n}(${args(e.args)})`}
            if(k==='ret')return `${N(n)}(${args(e.args)})`;
            return `$ci(${nameJS(n,false)},[${args(e.args)}])`}
          if(e.f.k==='mem')return `$mc(${ev(e.f.o)},${JSON.stringify(e.f.n)},[${args(e.args)}])`;
          return `$ci(${ev(e.f)},[${args(e.args)}])`}
        case 'un':return e.op==='neg'?`(-$n(${ev(e.e)}))`:`$not(${ev(e.e)})`;
        case 'bin':{const l=ev(e.l),r=ev(e.r);
          switch(e.op){case '+':return `$add(${l},${r})`;case '-':return `($n(${l})-$n(${r}))`;case '*':return `($n(${l})*$n(${r}))`;case '/':return `($n(${l})/$n(${r}))`;
            case '\\':return `$idiv(${l},${r})`;case 'mod':return `$mod(${l},${r})`;case '^':return `Math.pow($n(${l}),$n(${r}))`;case '&':return `$cat(${l},${r})`;
            case '=':return `$eq(${l},${r})`;case '<>':return `(!$eq(${l},${r}))`;case '<':return `$lt(${l},${r})`;case '>':return `$lt(${r},${l})`;case '<=':return `(!$lt(${r},${l}))`;case '>=':return `(!$lt(${l},${r}))`;
            case 'is':return `(${l}===${r})`;case 'and':return `$and(${l},${r})`;case 'or':return `$or(${l},${r})`;case 'xor':return `$xor(${l},${r})`;
            case 'eqv':return `$not($xor(${l},${r}))`;case 'imp':return `$or($not(${l}),${r})`}}}
      return 'undefined';
    }
    // ------------------------------------------------ statements
    const IND=d=>'  '.repeat(d);
    function atWords(ws){for(let i=0;i<ws.length;i++){const t=peek(i);if(!t||t.t!=='id'||t.v!==ws[i])return false}return true}
    function atEnd(enders){return enders.some(e=>atWords(e.split(' ')))}
    function block(enders,d){let out='';
      for(;;){while(peek().t==='nl')p++;if(peek().t==='eof'||atEnd(enders))return out;out+=stmt(d)}}
    // On Error Resume Next: carry on after an error. In tolerant mode every statement does that (and the error is reported once)
    const wrap=(js,d)=>resumeNext?`${IND(d)}try{${js.trim()}}catch($e){$err.set($e)}\n`:opts.tolerant?`${IND(d)}try{${js.trim()}}catch($e){$err.soft($e,${JSON.stringify(curName())})}\n`:js;
    const curName=()=>fn?fn.name:'(start)';
    const HC=new Map();  // VBScript knows its constants from the very first line, also those written further down (the flipper coils' numbers in wpc.vbs)
    function declList(d,isConst,isRedim){
      let out='';let preserve=false;if(isRedim&&isId('preserve')){p++;preserve=true}
      for(;;){const t=next();if(t.t!=='id')break;const n=t.v;let dims=null;
        if(isOp('(')){p++;dims=parseArgs()}
        if(fn&&!isRedim)fn.locals.add(n);
        const target=cls&&!fn?'this.'+n:nameJS(n,false);
        if(isConst){expectOp('=');const v=ev(parseExpr());out+=`${IND(d)}${target}=${v};\n`;if(!fn&&!cls&&!HC.has(target)&&/^(-?[\d.]+(e[+-]?\d+)?|"(?:[^"\\]|\\.)*"|true|false|\(-\$n\([\d.]+\)\))$/i.test(v))HC.set(target,v)}
        else if(dims&&dims.length&&dims.some(x=>x))out+=`${IND(d)}${target}=$dim([${args(dims)}],${isRedim&&preserve?target:'null'});\n`;
        else if(dims)out+=`${IND(d)}${target}=[];\n`;
        else if(fn&&!isRedim)out+=`${IND(d)}${target}=undefined;\n`;
        if(isOp(',')){p++;continue}break}
      return out}
    const HO=[];  // a Sub written inside an If at the top level belongs to the whole script (Voodoo's Carnival)
    function procedure(d,kindWord,isPublic){
      // Sub / Function / Property Get|Let|Set
      let propKind=null;if(kindWord==='property'){propKind=next().v}
      const nameT=next(),name=nameT.v,params=[];
      if(isOp('(')){p++;while(!isOp(')')&&peek().t!=='eof'){if(isId('byval')||isId('byref'))p++;const pt=next();if(pt.t==='id')params.push(pt.v);if(isOp('(')){p++;expectOp(')')}if(isOp(','))p++}expectOp(')')}
      skipLine();
      const saveFn=fn,saveRes=resumeNext;fn={name,isFunc:kindWord==='function'||(kindWord==='property'&&propKind==='get'),locals:new Set(params)};resumeNext=false;
      let body=block([kindWord==='property'?'end property':'end '+kindWord],d+1);p+=2;
      const locals=[...fn.locals].filter(x=>!params.includes(x));
      let head=locals.length?`${IND(d+1)}let ${locals.map(N).join(',')};\n`:'';if(fn.isFunc)head+=`${IND(d+1)}let ${N(name)}$r;\n`;
      let tail=fn.isFunc?`${IND(d+1)}return ${N(name)}$r;\n`:'';
      const ps=params.map(N).join(',');fn=saveFn;resumeNext=saveRes;
      const outs=!propKind&&OUTP.get((cls?cls.name+'.':'')+name);
      if(outs){const all=head+body+tail;head='';tail='';body=`${IND(d+1)}try{\n${all}${IND(d+1)}}finally{$R=[${outs.map(ix=>params[ix]?N(params[ix]):'undefined').join(',')}]}\n`}
      if(cls){
        if(propKind==='get'&&!params.length)return `${IND(d)}get ${name}(){\n${head}${body}${tail}${IND(d)}}\n`;
        if((propKind==='let'||propKind==='set')&&params.length===1)return `${IND(d)}set ${name}(${ps}){\n${head}${body}${IND(d)}}\n`;
        if(propKind)return `${IND(d)}${propKind==='get'?'':'$'+propKind+'_'}${name}(${ps}){\n${head}${body}${tail}${IND(d)}}\n`;
        return `${IND(d)}${name}(${ps}){\n${head}${body}${tail}${IND(d)}}\n`}
      const txt=`${IND(d)}function ${N(name)}(${ps}){\n${head}${body}${tail}${IND(d)}}\n`;if(d>1){HO.push(txt);return ''}return txt;
    }
    function classDef(d){
      const nameT=next(),c=classes.get(nameT.v);skipLine();const saveCls=cls;cls=c;
      let fields='',methods='';
      for(;;){while(peek().t==='nl')p++;if(peek().t==='eof'||atWords(['end','class']))break;
        let isPub=true;while(isId('public')||isId('private')||isId('default')){if(isId('private'))isPub=false;p++}
        if(isId('sub')||isId('function')||isId('property')){const w=next().v;methods+=procedure(d+1,w,isPub);continue}
        if(isId('dim')){p++}
        if(isId('const')){p++;fields+=declList(d+2,true);continue}
        if(peek().t==='id'){fields+=declList(d+2,false).replace(/^(\s*)this\.(\w+)=undefined;\n/gm,'$1this.$2=undefined;\n');
          // plain member declarations
          continue}
        note(peek().line,'skipped a line inside a class');skipLine()}
      p+=2;skipLine();cls=saveCls;
      const fieldInit=[...c.vars].map(v=>`${IND(d+2)}if(this.${v}===void 0)this.${v}=undefined;\n`).join('');
      return `${IND(d)}var ${N(c.name)}=$cl.${N(c.name)}=class ${N(c.name)}{\n${IND(d+1)}constructor(){\n${fields}${fieldInit}${IND(d+2)}if(this.class_initialize)this.class_initialize();\n${IND(d+1)}}\n${methods}${IND(d+1)}get $type(){return ${JSON.stringify(nameT.raw||c.name)}}
${c.defaultName?`${IND(d+1)}get $default(){return '${c.defaultName}'}\n`:''}${IND(d)}};\n`;
    }
    function assignOrCall(d,isSet){
      const startLine=peek().line;
      const lhs=parsePostfixOnly();
      if(isOp('=')){p++;const v=ev(parseExpr());return wrap(IND(d)+assign(lhs,v)+';\n',d)}
      if(isSet){note(startLine,'"Set" without "="');}
      // a call statement: name a, b   or   obj.method a, b   or   name(a)
      const a=[];
      // "Name (x), y" – the brackets belong to the first argument, not to the call
      // "Name (x) * y" – likewise all of it is the first argument (the Jetsons: AddScore (Ramps + Loops) * Multiplier)
      if(lhs.k==='call'&&lhs.args.length===1&&lhs.args[0]&&(['+','-','*','/','\\','^','&','<','>','<=','>=','<>'].some(o=>isOp(o))||['mod','and','or','xor'].some(o=>isId(o)))){p=lhs.at;
        for(;;){if(isOp(',')){a.push(null);p++;continue}a.push(parseExpr());if(isOp(',')){p++;continue}break}
        return wrap(IND(d)+callStmt(lhs.f,a)+';\n',d)}
      if(lhs.k==='call'&&lhs.args.length===1&&lhs.args[0]&&isOp(',')){a.push({k:'paren',e:lhs.args[0]});p++;
        for(;;){if(isOp(',')){a.push(null);p++;continue}a.push(parseExpr());if(isOp(',')){p++;continue}break}
        return wrap(IND(d)+callStmt(lhs.f,a)+';\n',d)}
      if(peek().t!=='nl'&&peek().t!=='eof'&&!(peek().t==='id'&&(peek().v==='else'||(peek().v==='end'&&isId('if',1))))){
        for(;;){if(isOp(',')){a.push(null);p++;continue}a.push(parseExpr());if(isOp(',')){p++;continue}break}}
      return wrap(IND(d)+callStmt(lhs,a)+';\n',d);
    }
    function parsePostfixOnly(){
      const t=peek();
      if(t.t==='op'&&t.v==='.'){p++;const m=next();return post({k:'mem',o:{k:'with'},n:m.v})}
      if(t.t==='id'){p++;if(t.v==='me')return post({k:'me'});return post({k:'name',n:t.v,line:t.line})}
      note(t.line,'could not read a statement starting with "'+(t.raw||t.v)+'"');skipLine();return {k:'lit',js:'undefined'};
    }
    function assign(l,v){
      if(l.k==='name'){const k=kind(l.n);
        if(k==='ret')return `${N(l.n)}$r=${v}`;if(k==='var')return `${N(l.n)}=${v}`;if(k==='cvar')return `this.${l.n}=${v}`;
        if(k==='obj'){if(DYN)return `$o.${l.n}=${v}`;if(fn){fn.locals.add(l.n);return `${N(l.n)}=${v}`}globals.add(l.n);return `${N(l.n)}=${v}`}
        return `${nameJS(l.n,false)}=${v}`}
      if(l.k==='mem')return `$ms(${ev(l.o)},${JSON.stringify(l.n)},${v})`;
      if(l.k==='call'){
        if(l.f.k==='name'){const k=kind(l.f.n);if(k==='cmethod')return `this.$let_${l.f.n}(${args(l.args)},${v})`;if(k==='cvar')return `$mia(this,${JSON.stringify(l.f.n)},[${args(l.args)}],${v})`;  /* an array of the class, or a Property Let with an index (vpmFlips' Flip(0) = x) */return `$ia(${nameJS(l.f.n,false)},[${args(l.args)}],${v})`}
        if(l.f.k==='mem')return `$mia(${ev(l.f.o)},${JSON.stringify(l.f.n)},[${args(l.args)}],${v})`;return `$ia(${ev(l.f)},[${args(l.args)}],${v})`}  /* an element of an array inside an array: q(i)(1) = x */
      return `/* could not assign */`;
    }
    function callStmt(l,extra){
      if(l.k==='name'){const k=kind(l.n),a=args(extra);
        if(k==='proc')return byRef(`${N(l.n)}(${a})`,outOf(l.n,false),extra);if(k==='cmethod')return byRef(`this.${l.n}(${a})`,outOf(l.n,true),extra);if(k==='bfunc')return `$b.${l.n}(${a})`;
        if(k==='var'||k==='cvar')return extra.length?`$ci(${nameJS(l.n,false)},[${a}])`:nameJS(l.n,false);
        return `$ci(${nameJS(l.n,false)},[${a}])`}
      if(l.k==='mem')return `$mc(${ev(l.o)},${JSON.stringify(l.n)},[${args(extra)}])`;
      if(l.k==='call'){if(extra.length){return `$ci(${ev(l)},[${args(extra)}])`}return ev(l)}
      return ev(l);
    }
    function stmt(d){
      const t=peek(),line=t.line;
      if(t.t!=='id'&&!(t.t==='op'&&t.v==='.')){note(line,'skipped "'+(t.raw||t.v||t.t)+'"');skipLine();return ''}
      let mods=false;while(isId('public')||isId('private')||isId('default')||isId('static')){p++;mods=true}
      const w=peek().v;
      switch(w){
        case 'option':skipLine();return '';
        case 'dim':p++;return declList(d);
        case 'const':p++;return declList(d,true);
        case 'redim':p++;return wrap(declList(d,false,true),d);
        case 'erase':{p++;const n=next();return `${IND(d)}${nameJS(n.v,false)}=$erase(${nameJS(n.v,false)});\n`}
        case 'sub':case 'function':case 'property':p++;return procedure(d,w);
        case 'class':p++;return classDef(d);
        case 'set':p++;return assignOrCall(d,true);
        case 'let':p++;return assignOrCall(d);
        case 'call':{p++;const e=parsePostfixOnly();if(e.k==='call')return wrap(IND(d)+callStmt(e.f.k?{...e.f}:e,e.args)+';\n',d);return wrap(IND(d)+callStmt(e,[])+';\n',d)}
        case 'randomize':p++;skipLine();return '';
        case 'executeglobal':case 'execute':{p++;const e=ev(parseExpr());note(line,'ExecuteGlobal / Execute run code at play time and cannot be converted (skipped)');return `${IND(d)}$b.executeglobal(${e});\n`}
        case 'on':{p++;if(isId('error')){p++;if(isId('resume')){p+=2;resumeNext=true;return `${IND(d)}$err.clear();\n`}if(isId('goto')){p+=2;resumeNext=false;return `${IND(d)}$err.clear();\n`}}note(line,'skipped On … statement');skipLine();return ''}
        case 'exit':{p++;const k=next().v;if(k==='sub'||k==='property')return `${IND(d)}return;\n`;if(k==='function')return `${IND(d)}return ${fn?N(fn.name)+'$r':''};\n`;if(k==='for'||k==='do')return `${IND(d)}break;\n`;return ''}
        case 'if':return ifStmt(d);
        case 'select':return selectStmt(d);
        case 'for':return forStmt(d);
        case 'do':return doStmt(d);
        case 'while':{p++;const c=ev(parseExpr());const b=block(['wend'],d+1);p++;const g=LOOPG();return `${IND(d)}${g[0]}while($t(${c})){${g[1]}\n${b}${IND(d)}}\n`}
        case 'with':{p++;const o=ev(parseExpr());const v='$w'+(++withN);withStack.push(v);const b=block(['end with'],d+1);p+=2;withStack.pop();return `${IND(d)}{const ${v}=${o};\n${b}${IND(d)}}\n`}
        case 'goto':case 'stop':skipLine();note(line,'skipped '+w);return '';
        case 'end':note(line,'stray "End"');skipLine();return '';
      }
      if(mods&&peek().t==='id'&&!KW.has(peek().v))return declList(d);
      return assignOrCall(d);
    }
    function inlineStmts(d,stopAtElse){let out='';
      for(;;){const t=peek();if(t.t==='eof'||(t.t==='nl'&&!t.colon))return out;if(t.t==='nl'){p++;continue}if(stopAtElse&&isId('else'))return out;if(isId('end')&&isId('if',1)){p+=2;return out}
        out+=stmt(d)}}
    function ifStmt(d){
      p++;const c=ev(parseExpr());if(!isId('then'))note(peek().line,'"If" without "Then"');else p++;
      if(peek().t!=='nl'||peek().colon){ // single-line If
        const a=inlineStmts(d+1,true);let b='';if(isId('else')){p++;b=inlineStmts(d+1,false)}
        return `${IND(d)}if($t(${c})){\n${a}${IND(d)}}${b?`else{\n${b}${IND(d)}}`:''}\n`}
      let out=`${IND(d)}if($t(${c})){\n${block(['elseif','else','end if'],d+1)}`;
      for(;;){if(isId('elseif')){p++;const c2=ev(parseExpr());if(isId('then'))p++;out+=`${IND(d)}}else if($t(${c2})){\n${block(['elseif','else','end if'],d+1)}`;continue}
        if(isId('else')){p++;out+=`${IND(d)}}else{\n${block(['end if'],d+1)}`;continue}
        if(atWords(['end','if'])){p+=2;break}break}
      return wrap(out+`${IND(d)}}\n`,d);
    }
    function selectStmt(d){
      p++;if(isId('case'))p++;const v='$s'+(++tmpN);let out=`${IND(d)}{const ${v}=${ev(parseExpr())};\n`;let first=true;
      for(;;){while(peek().t==='nl')p++;if(atWords(['end','select'])){p+=2;break}if(!isId('case')){note(peek().line,'expected Case');skipLine();if(peek().t==='eof')break;continue}p++;
        let cond;if(isId('else')){p++;cond='true'}
        else{const parts=[];for(;;){if(isId('is')){p++;const op=next().v,e=ev(parseExpr());parts.push(op==='='?`$eq(${v},${e})`:op==='<>'?`!$eq(${v},${e})`:op==='<'?`$lt(${v},${e})`:op==='>'?`$lt(${e},${v})`:op==='<='?`!$lt(${e},${v})`:`!$lt(${v},${e})`)}
            else{const a=ev(parseExpr());if(isId('to')){p++;const b=ev(parseExpr());parts.push(`(!$lt(${v},${a})&&!$lt(${b},${v}))`)}else parts.push(`$eq(${v},${a})`)}
            if(isOp(',')){p++;continue}break}cond=parts.join('||')}
        const b=block(['case','end select'],d+2);out+=`${IND(d+1)}${first?'':'else '}if(${cond}){\n${b}${IND(d+1)}}\n`;first=false}
      return wrap(out+`${IND(d)}}\n`,d);
    }
    function forStmt(d){
      p++;
      if(isId('each')){p++;const vt=next();if(fn)fn.locals.add(vt.v);if(!isId('in'))note(vt.line,'For Each without In');p++;const coll=ev(parseExpr());const b=block(['next'],d+1);p++;if(peek().t==='id'&&peek().v!=='nl')p++;
        const lv=nameJS(vt.v,false);return `${IND(d)}for(const $fe of $each(${coll})){${lv}=$fe;\n${b}${IND(d)}}\n`}
      const vt=next();if(fn&&!local(vt.v)&&!globals.has(vt.v)&&!isClassVar(vt.v))fn.locals.add(vt.v);expectOp('=');const a=ev(parseExpr());if(isId('to'))p++;const b2=ev(parseExpr());let st='1';if(isId('step')){p++;st=ev(parseExpr())}
      const body=block(['next'],d+1);p++;if(peek().t==='id')p++;
      const lv=nameJS(vt.v,false),k=++tmpN;
      return `${IND(d)}for(let $e${k}=$n(${b2}),$st${k}=$n(${st}),$i${k}=(${lv}=$n(${a}));$st${k}>=0?${lv}<=$e${k}:${lv}>=$e${k};${lv}=$n(${lv})+$st${k}){\n${body}${IND(d)}}\n`;
    }
    let loopN=0;const LOOPG=()=>{const v='$lp'+(++loopN);return [`let ${v}=0;`,`if(++${v}>2e5)throw new Error('a loop never ended (stopped after 200000 turns)');`]};
    function doStmt(d){
      p++;let pre=null,preNeg=false;if(isId('while')||isId('until')){preNeg=next().v==='until';pre=ev(parseExpr())}
      const b=block(['loop'],d+1);p++;let post2=null,postNeg=false;if(isId('while')||isId('until')){postNeg=next().v==='until';post2=ev(parseExpr())}
      const g=LOOPG();  /* a loop that never ends would freeze the page: it is stopped with an error after many turns */
      if(pre)return `${IND(d)}${g[0]}while(${preNeg?'!':''}$t(${pre})){${g[1]}\n${b}${IND(d)}}\n`;
      if(post2)return `${IND(d)}${g[0]}do{${g[1]}\n${b}${IND(d)}}while(${postNeg?'!':''}$t(${post2}));\n`;
      return `${IND(d)}${g[0]}for(;;){${g[1]}\n${b}${IND(d)}}\n`;
    }
    // ------------------------------------------------ whole script
    let defs='',code='';
    while(peek().t!=='eof'){
      while(peek().t==='nl')p++;if(peek().t==='eof')break;
      let q=p;while(T[q].t==='id'&&['public','private','default'].includes(T[q].v))q++;
      const w=T[q].v;const before=p;
      if(w==='sub'||w==='function'||w==='class'||(w==='property')){p=q;p++;defs+=(w==='class'?classDef(1):procedure(1,w))+'\n'}
      else{const s=stmt(1);code+=s}
      if(p===before)p++;
    }
    const gl=DYN?[]:[...globals].filter(g=>!procs.has(g)&&!classes.has(g));
    const names=[...procs];
    const js=`// ${opts.title||'Table script'} – converted from VBScript by the VisualPinballJS table tool${opts.tool?' '+opts.tool:''}.
// It runs on VisualPinballJS's script runtime. You can edit it; the game uses this file instead of the original script.
($rt)=>{
  const {$b,$o,$mg,$mc,$ms,$mia,$ci,$ia,$dim,$erase,$each,$cat,$add,$eq,$lt,$and,$or,$not,$xor,$idiv,$mod,$t,$n,$err}=$rt;
  let ${gl.length?gl.map(N).join(','):'$none'};
  let $R=null;const $cl={};const $wb=(v,f)=>{f();return v};  // ByRef parameters: new values come back in $R
${defs}${HO.join('')}
  // what the table runs when it starts
  function $init(){
${[...HC].map(([n,v])=>'    '+n+'='+v+';\n').join('')}${code}  }
  const $P={${names.map(n=>`${n}:${N(n)}`).join(',')}};
  // the script's global variables by name (for Eval)
  const $G={${gl.map(n=>`get ${n}(){return ${N(n)}},set ${n}($v){${N(n)}=$v}`).join(',')}};
  return {$init,procs:$P,G:$G};
}
`;
    return {js,notes,stats:{lines:src.split('\n').length,procs:procs.size,classes:classes.size,globals:gl.length}};
  }
  // a command may stand right behind 'Sub Name()', or 'End Sub' behind the last command: give each a line of its own (before 0.9.272 such a command was lost: Star Wars never stopped a timer)
  function ownLines(T){const o=[],word=(i,...w)=>T[i]&&T[i].t==='id'&&w.includes(T[i].v);for(let i=0;i<T.length;i++){const t=T[i],pv=T[i-1],nl=l=>o.push({...EN,line:l}),EN={t:'nl',v:null};
      if(word(i,'end')&&word(i+1,'sub','function','property')&&pv&&pv.t!=='nl')nl(t.line);
      if(word(i,'sub','function','property')&&T[i+1]&&T[i+1].t==='id'&&(!pv||pv.t==='nl'||word(i-1,'public','private','default','static'))){let k=i+(t.v==='property'?2:1);if(T[k+1]&&T[k+1].t==='op'&&T[k+1].v==='('){let d=0;k++;for(;k<T.length;k++){if(T[k].t==='nl'||T[k].t==='eof'){k=-1;break}if(T[k].t==='op'&&T[k].v==='(')d++;else if(T[k].t==='op'&&T[k].v===')'&&--d===0)break}}
        if(k>0&&T[k]&&T[k+1]&&T[k+1].t!=='nl'&&T[k+1].t!=='eof'){while(i<=k)o.push(T[i++]);nl(t.line);i--;continue}}
      o.push(t)}return o}
  return {convert,lex};
})();

