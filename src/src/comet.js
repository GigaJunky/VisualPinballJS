// ---------------------------------------------------------------- game rules
const G={mode:'attract',score:0,ball:0,balls:3,bonus:0,bx:1,lanes:[0,0,0],tg:[0,0,0,0,0],jl:false,jc:0,xl:false,extra:0,
  save:0,saveArmed:false,bob:0,warn:0,tilted:false,skill:-1,inLane:false,msg:null,hi:+(localStorage.getItem('pinjs-hi')||50000),last:0,
  timers:[],t:0,flash:new Float32Array(32),bonusLeft:0,bonusT:0,paused:false,attractT:0,ramps:0,mbl:false,mb:false,mbSave:0};
function after(s,fn){G.timers.push({t:G.t+s,fn})}
function msg(text,sub,dur){G.msg={text,sub:sub||'',until:G.t+(dur||2)}}
function addScore(n){if(G.mode!=='play'||G.tilted)return;const before=G.score;G.score+=n;
  const c=n>=1000?'chime3':n>=100?'chime2':'chime1';SND.play(c,[0.26,1.1,0.4],0.6);
  if(Math.floor(before/250000)<Math.floor(G.score/250000)){G.extra++;msg('REPLAY','EXTRA BALL',2.5);SND.play('knock',[0.26,0,-0.2],1)}}
const game={
  start(){
    if(G.mode==='play')return;
    SND.init();Object.assign(G,{mode:'play',score:0,ball:1,extra:0,bx:1,lanes:[0,0,0],tg:[0,0,0,0,0],jl:false,jc:0,xl:false,timers:[],ramps:0,mbl:false,mb:false});
    SND.play('start',[0.26,1.1,0.4],1);msg('JS COMET','BALL 1',1.6);this.newBall();
  },
  newBall(auto){
    ball=balls[0]||ball;balls=[ball];Object.assign(ball,{x:PL.x,y:PL.rest+R+0.001,z:0,vx:0,vy:0,live:true,cap:false,still:0,ramp:null,sin:{},drained:false,lvl:0,floor:0,air:0,fall:0});G.mb=false;
    if(TABLE.vpx){const F=flips.filter(f=>f.py<L*0.25),up=F.length&&F.every(f=>(f.z||0)>0.03)?FLOORS.filter(f=>f.float&&f.top>0.03&&inPoly(f.p,PL.x,PL.rest+0.02)).sort((a,b)=>a.top-b.top)[0]:null;TABLE.base=up?up.top:0;if(up)ball.lvl=ball.floor=up.top}  /* the whole playfield lies on a raised floor, over a small one (Street Fighter II) */
    Object.assign(G,{bonus:0,inLane:true,saveArmed:!auto,save:auto?0:G.save,bob:0,warn:0,tilted:false,skill:auto?-1:Math.floor(Math.random()*3)});
    if(!auto){G.bx=1;G.save=0}
    if(auto){PL.auto=1;after(0.7,()=>{PL.pull=0.75;PL.held=false;release(true)})}
  },
  sensor(s,b){
    switch(s.kind){
      case 'trigger':SND.play('roll',[s.x,s.y,0],1);if(!laneBall(b))addScore(100);break;
      case 'lane':{
        SND.play('roll',[s.x,s.y,0],1);
        if(G.mode!=='play')return;
        if(G.skill>=0){if(s.id===G.skill){addScore(10000);msg('SKILL SHOT','10,000',2);SND.play('jack',[s.x,s.y,0],0.8)}G.skill=-1}
        if(!G.lanes[s.id]){G.lanes[s.id]=1;G.bonus+=1000;addScore(1000)}else addScore(200);
        if(G.lanes.every(v=>v)){G.lanes=[0,0,0];if(G.bx<5){G.bx++;msg('BONUS '+G.bx+'X','',1.6)}else{addScore(10000);msg('LANES','10,000',1.5)}addScore(5000);
          G.flash[LAMP.lane]=G.flash[LAMP.lane+1]=G.flash[LAMP.lane+2]=1}
        break}
      case 'inlane':SND.play('roll',[s.x,s.y,0],1);addScore(500);G.bonus+=500;break;
      case 'outlane':SND.play('roll',[s.x,s.y,0],1);addScore(2000);break;
      case 'exit':if(b.vy>0)gateKick=1;if(b.vy>0&&G.inLane){G.inLane=false;gateKick=1;if(G.saveArmed&&G.mode==='play'){G.save=10;G.saveArmed=false}}break;
    }
  },
  bumper(i){if(TABLE.vpx){const b=TABLE.bumpers[i];b.hitT=performance.now();SND.play('bumper',[b.x,b.y,0.03],1);addScore(100);return}SND.play('bumper',[BUMPERS[i].x,BUMPERS[i].y,0.03],1);G.flash[LAMP.bump+i]=1;bumpAnim[i]=1;G.skill=-1;addScore(G.bx>=3?500:100)},
  sling(i){const s=i?SLING_R:SLING_L;SND.play('sling',[s[2][0],s[2][1],0.02],1);G.flash[i?LAMP.slR:LAMP.slL]=1;slingAnim[i]=1;addScore(10);
    haptic(i?'right':'left',0.4,20)},
  target(i,sp){if(TABLE.vpx){SND.play('target',[0.26,0.5,0.02],Math.min(1,sp));addScore(100);return}SND.play('target',[TARGETS[i].c[0],TARGETS[i].c[1],0.02],Math.min(1,sp));tgAnim[i]=1;
    if(G.mode!=='play')return;
    if(!G.tg[i]){G.tg[i]=1;G.bonus+=1000;addScore(500)}else addScore(100);
    if(G.tg.every(v=>v)&&!G.jl){G.jl=true;msg('JACKPOT','IS LIT',2);SND.play('jack',[0.05,0.5,0.02],0.7);after(1.2,()=>{G.tg=[0,0,0,0,0]})}},
  saucer(cb){
    SND.play('saucer',[SAU.x,SAU.y,0],1);
    let hold=1.1;
    if(G.mode==='play'&&!G.tilted){
      addScore(2500);G.bonus+=2000;
      if(G.jl){const v=25000+5000*G.jc;G.jl=false;G.jc++;addScore(v);msg('JACKPOT',v.toLocaleString('en-US'),2.5);SND.play('jack',[SAU.x,SAU.y,0],1);hold=2.2;
        if(G.jc%2===0){G.xl=true;after(2.3,()=>msg('EXTRA BALL','IS LIT',2))}}
      else if(G.xl){G.xl=false;G.extra++;msg('EXTRA BALL','',2.5);SND.play('knock',[0.26,0,-0.2],1);hold=2.2}
      if(G.mbl&&!G.mb){G.mbl=false;hold=Math.max(hold,2.6);after(0.3,()=>this.multiball())}
    }
    after(hold,()=>{const b=cb||balls.find(o=>o.cap);if(!b||!b.cap)return;b.cap=false;b.z=0;const a=Math.PI*0.80+(Math.random()-0.5)*0.12,v=1.55+Math.random()*0.2;
      b.x=SAU.x+Math.cos(a)*0.004;b.y=SAU.y+Math.sin(a)*0.004;b.vx=Math.cos(a)*v;b.vy=Math.sin(a)*v;
      SND.play('kick',[SAU.x,SAU.y,0],1);G.flash[31]=1;flashLight=[SAU.x,SAU.y,0.05,1]});
  },
  drain(){
    SND.play('drain',[0.24,0.0,0],1);
    if(G.mode!=='play'){if(G.mode==='attract')after(1.5,()=>{});return}
    if(G.save>0&&!G.tilted){G.save=0;msg('BALL SAVED','',2);after(0.9,()=>this.newBall(true));return}
    G.mode='bonus';G.bonusLeft=G.tilted?0:G.bonus;G.bonusT=G.t+0.8;
    msg('BONUS',(G.bonus*G.bx).toLocaleString('en-US'),2);
  },
  bonusStep(){
    if(G.bonusLeft>0){const s=Math.min(1000,G.bonusLeft);G.bonusLeft-=s;G.score+=s*G.bx;SND.play('chime2',[0.26,1.1,0.4],0.5);
      msg('BONUS '+(G.bx>1?G.bx+'X':''),(G.bonusLeft*G.bx).toLocaleString('en-US'),0.5);G.bonusT=G.t+0.07;return}
    G.mode='play';G.tilted=false;
    if(G.extra>0){G.extra--;msg('SHOOT AGAIN','',2);this.newBall();return}
    G.ball++;
    if(G.ball>G.balls){this.over();return}
    msg('BALL '+G.ball,'',1.5);this.newBall();
  },
  over(){
    G.mode='attract';G.last=G.score;balls.forEach(b=>b.live=false);G.mb=false;
    if(G.score>G.hi){G.hi=G.score;try{localStorage.setItem('pinjs-hi',G.hi)}catch(_){}msg('HIGH SCORE',G.score.toLocaleString('en-US'),4);SND.play('knock',[0.26,0,-0.2],1)}
    else msg('GAME OVER',G.score.toLocaleString('en-US'),3);
  },
  nudge(dx,dy){nudgeN++;
    SND.play('nudge',[0.26,0.0,-0.1],1);shake=[dx*0.004,dy*0.004,0.12];
    if(balls.some(b=>b.live&&!b.cap&&!b.ramp))nudgeQ.push([dx*0.22+(Math.random()-0.5)*0.04,dy*0.22]);
    if(G.mode!=='play'||G.tilted)return;
    G.bob+=1;
    if(G.bob>3.6){G.tilted=true;msg('TILT','',3);SND.play('tilt',[0.26,1.1,0.4],1);flips.forEach(f=>f.on=false)}
    else if(G.bob>2.4){G.warn++;msg('DANGER','',1.2);SND.play('tilt',[0.26,1.1,0.4],0.4)}
  },
  kicker(b,k){SND.play('saucer',[k.x,k.y,0],1);addScore(500);
    after(1.0,()=>{if(!b.cap)return;b.cap=false;b.capK=null;b.z=0;let a=Math.PI/2+(Math.random()-0.5)*0.3,v=1.6;
      if(TABLE.vpx){const n=b.hcN=b.hcT!==undefined&&PT-b.hcT<4.5&&Math.hypot(b.hcX-k.x,b.hcY-k.y)<0.06?b.hcN+1:0;b.hcT=PT;b.hcX=k.x;b.hcY=k.y;  /* a Visual Pinball table to look at: fell straight back in? Another direction; and when none leads out (AC/DC's bell needs its magnet), back to the plunger */
        if(n>8){b.hcN=0;b.hcT=undefined;b.kickK=null;b.ramp=null;b.x=PL.x;b.y=PL.rest+R+0.004;b.vx=b.vy=0;b.lvl=b.floor=b.air=0;toast('That hole only lets the ball go under its own rules: back to the plunger');return}
        if(n){a=Math.atan2(L*0.3-k.y,W/2-k.x)+[0,0.7,-0.7,1.4,-1.4,2.1,-2.1,3.1][(n-1)%8];v=1.3}b.kickK=k;b.kickT=PT}b.x=k.x+Math.cos(a)*0.004;b.y=k.y+Math.sin(a)*0.004;b.vx=Math.cos(a)*v;b.vy=Math.sin(a)*v;SND.play('kick',[k.x,k.y,0],1)})},
  ramp(b){
    G.flash[LAMP.ramp]=1;
    if(G.mode!=='play'||G.tilted)return;
    if(G.mb){addScore(25000);msg('SUPER JACKPOT','25,000',1.8);SND.play('jack',[0.06,0.4,0],1);return}
    addScore(5000);G.bonus+=2000;
    if(!G.mbl){G.ramps++;if(G.ramps>=3){G.ramps=0;G.mbl=true;msg('MULTIBALL','IS LIT',2.2);SND.play('jack',[0.06,0.4,0],0.8)}else msg('RAMP',G.ramps+' OF 3',1.3)}
    else msg('RAMP','5,000',1)},
  rampMiss(){SND.play('plastic',[0.33,0.56,0],0.6)},
  multiball(){
    G.mb=true;msg('MULTIBALL','',2.5);SND.play('knock',[0.26,0,-0.2],1);G.mbSave=G.t+12;
    for(let k=0;k<2;k++)after(0.8+k*1.6,()=>this.addBall())},
  addBall(){
    if(G.mode!=='play')return;
    if(balls.some(o=>o.live&&laneBall(o))){after(0.5,()=>this.addBall());return}
    const nb=mkBall(PL.x,PL.rest+R+0.001);balls.push(nb);SND.play('kick',[PL.x,0.05,0],0.8);
    after(0.45,()=>{PL.pull=0.7+Math.random()*0.1;PL.held=false;release(true)})},
  ballLost(left){
    if(G.mb&&G.t<G.mbSave&&!G.tilted){msg('BALL SAVED','',1.5);after(0.6,()=>this.addBall());return}
    if(left<=1&&G.mb){G.mb=false;msg('MULTIBALL','OVER',1.5)}},
  flipPress(i){
    if(G.mode==='play'&&!G.tilted){if(i===0)G.lanes.push(G.lanes.shift());else G.lanes.unshift(G.lanes.pop());
      if(G.skill>=0&&G.inLane)G.skill=(G.skill+(i?1:2))%3}
  }
};
function release(auto){
  if(PL.fireT>0)return;
  const face=PL.rest-PL.travel*PL.pull,reach=PL.rest+R+(auto?0.035:0.02),  /* it hits only a ball it can touch: one lying in the lane, or that close to its tip. A ball just coming out of the trough 5 cm further up was shot off before it reached the lane's switch, and Dark Chaos waited for it for ever */
    b=balls.filter(o=>o.live&&!o.ramp&&!o.cap&&laneBall(o)&&(o.y<reach||Math.hypot(o.vx,o.vy)<0.12&&(o.movedT===undefined||PT-o.movedT>0.15))).sort((p,q)=>p.y-q.y)[0];
  if(b){b.vy=Math.max(b.vy,0.45+PL.pull*3.95*(TABLE.vpx&&PL.spd||1)+(Math.random()-0.5)*0.06);/* a script's own launcher may have shot it already (Indiana Jones 2008) */b.vx=0;if(PL.pull>0.3&&typeof AUTO!=='undefined')AUTO.plunges=(AUTO.plunges||0)+1}
  if(PL.pull>0.05)SND.play('plunge',[PL.x,0.02,0],0.4+PL.pull*0.6);
  PL.fireT=0.06;PL.held=false;PL.grab=null;
}
function gameUpdate(dt){
  if(G.paused)return;
  G.t+=dt;
  for(let i=G.timers.length-1;i>=0;i--)if(G.t>=G.timers[i].t){const f=G.timers[i].fn;G.timers.splice(i,1);f()}
  if(G.save>0)G.save=Math.max(0,G.save-dt);
  G.bob=Math.max(0,G.bob-dt*0.8);
  if(G.mode==='bonus'&&G.t>=G.bonusT)game.bonusStep();
  if(G.msg&&G.t>G.msg.until)G.msg=null;
}

// ---------------------------------------------------------------- lamps
const lamp=new Float32Array(32),lampTarget=new Float32Array(32);
let bumpAnim=[0,0,0],slingAnim=[0,0],tgAnim=[0,0,0,0,0],gateKick=0,gateA=0,shake=[0,0,0],flashLight=[0,0,0,0];
function lampsUpdate(dt,t){
  const T=lampTarget,bl=f=>(Math.sin(t*Math.PI*2*f)>0?1:0);T.fill(0);
  if(G.mode==='attract'){
    const ph=t*1.2;
    INSERTS.forEach(s=>{const k=Math.sin(ph*3-s.y*14+s.x*6);T[s.id]=k>0.55?1:0});
    T[LAMP.start]=bl(1.5);
  }else{
    for(let i=0;i<3;i++)T[LAMP.lane+i]=G.lanes[i]?1:(G.skill===i?bl(4):0);
    for(let i=0;i<5;i++)T[LAMP.tg+i]=G.tg[i]?1:(G.jl?bl(3):0);
    T[LAMP.jackpot]=G.jl?bl(3):0;
    for(let i=0;i<4;i++)T[LAMP.bx+i]=G.bx>=i+2?1:0;
    T[LAMP.extra]=G.xl?bl(2):0;
    T[LAMP.ramp]=G.mb?bl(5):G.mbl?1:bl(1.2)*0.9;T[LAMP.mb]=G.mbl?bl(3):G.mb?1:0;
    T[LAMP.again]=G.extra>0?1:G.save>0?bl(G.save<3?6:2):0;
    const sp=G.jl?9:3,k=Math.floor(t*sp)%7;for(let i=0;i<5;i++)T[LAMP.chase+i]=(i===k||i===k-1)?1:0;
    T[LAMP.start]=0.3;
  }
  for(let i=0;i<3;i++)T[LAMP.bump+i]=0.18;
  T[LAMP.coin]=1;T[LAMP.neon]=1;
  if(OVER.on){const b=OVER.blink()?3.5:0.05;T[LAMP.start]=OVER.start?b:0.05;T[LAMP.coin]=OVER.coin?b:0.05}  /* the game is over: what to press blinks */
  for(let i=0;i<32;i++){
    G.flash[i]=Math.max(0,G.flash[i]-dt*6);
    const tg=Math.max(T[i],G.flash[i]);
    const k=1-Math.exp(-dt*(tg>lamp[i]?40:16));lamp[i]+=(tg-lamp[i])*k;
  }
  for(let i=0;i<3;i++)bumpAnim[i]=Math.max(0,bumpAnim[i]-dt*12);
  for(let i=0;i<2;i++)slingAnim[i]=Math.max(0,slingAnim[i]-dt*14);
  for(let i=0;i<5;i++)tgAnim[i]=Math.max(0,tgAnim[i]-dt*10);
  if(gateKick>0){gateA=Math.min(1.3,gateA+dt*30);gateKick=Math.max(0,gateKick-dt*6)}else gateA=Math.max(0,gateA-dt*4);
  if(shake[2]>0)shake[2]-=dt;
  flashLight[3]=Math.max(0,flashLight[3]-dt*5);
}

