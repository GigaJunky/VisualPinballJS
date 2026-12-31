// ---------------------------------------------------------------- canvases (all original art)
const S=1024/W,ART_H=Math.round(L*S);
const AX=x=>x*S,AY=y=>(L-y)*S;
function mk(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return [c,c.getContext('2d')]}
function insertPath(g,s){
  g.save();g.translate(AX(s.x),AY(s.y));g.rotate(-(s.rot||0));g.beginPath();
  const w=(s.w||0)*S,h=(s.h||0)*S;
  if(s.shape==='circle')g.arc(0,0,s.r*S,0,Math.PI*2);
  else if(s.shape==='rect'){const r=4;g.moveTo(-w/2+r,-h/2);g.arcTo(w/2,-h/2,w/2,h/2,r);g.arcTo(w/2,h/2,-w/2,h/2,r);g.arcTo(-w/2,h/2,-w/2,-h/2,r);g.arcTo(-w/2,-h/2,w/2,-h/2,r);g.closePath()}
  else if(s.shape==='tri'){g.moveTo(0,-h/2);g.lineTo(w/2,h/2);g.lineTo(-w/2,h/2);g.closePath()}
  else if(s.shape==='arrow'){g.moveTo(0,-h/2);g.lineTo(w/2,-h/2+w*0.6);g.lineTo(w*0.25,-h/2+w*0.6);g.lineTo(w*0.25,h/2);g.lineTo(-w*0.25,h/2);g.lineTo(-w*0.25,-h/2+w*0.6);g.lineTo(-w/2,-h/2+w*0.6);g.closePath()}
  g.restore();
}
function insertLabel(g,s,col){if(!s.label||s.label.length>3&&s.shape!=='arrow')return;
  g.save();g.translate(AX(s.x),AY(s.y));g.rotate(-(s.rot||0));g.fillStyle=col;g.textAlign='center';g.textBaseline='middle';
  const big=s.label.length<=2;g.font=`900 ${big?Math.round((s.r||0.01)*S*1.15):13}px Arial,sans-serif`;
  if(s.shape==='arrow'){g.rotate(-Math.PI/2);g.font='900 12px Arial,sans-serif';g.fillText(s.label,-4,0)}else g.fillText(s.label,0,1);g.restore()}
function makeArt(){
  const [cv,g]=mk(1024,ART_H),[lc,lg]=mk(1024,ART_H),rnd=mulberry(11);
  let gr=g.createLinearGradient(0,0,0,ART_H);gr.addColorStop(0,'#2b0c47');gr.addColorStop(0.45,'#15164c');gr.addColorStop(1,'#061235');
  g.fillStyle=gr;g.fillRect(0,0,1024,ART_H);
  const neb=['255,60,170','60,200,255','150,80,255','255,140,60','40,255,200'];
  for(let i=0;i<16;i++){const x=rnd()*1024,y=rnd()*ART_H,r=140+rnd()*360,c=neb[i%5],rg=g.createRadialGradient(x,y,0,x,y,r);
    rg.addColorStop(0,`rgba(${c},0.2)`);rg.addColorStop(1,`rgba(${c},0)`);g.fillStyle=rg;g.fillRect(x-r,y-r,2*r,2*r)}
  for(let i=0;i<1100;i++){const x=rnd()*1024,y=rnd()*ART_H,big=rnd()<0.05,r=big?1.4+rnd()*1.8:0.4+rnd()*1.1;
    g.fillStyle=`rgba(${220+rnd()*35|0},${220+rnd()*35|0},255,${0.35+rnd()*0.65})`;g.beginPath();g.arc(x,y,r,0,7);g.fill();
    if(big){g.strokeStyle='rgba(255,255,255,0.35)';g.lineWidth=0.8;g.beginPath();g.moveTo(x-r*4,y);g.lineTo(x+r*4,y);g.moveTo(x,y-r*4);g.lineTo(x,y+r*4);g.stroke()}}
  // the comet
  const H=[AX(0.33),AY(0.44)],T=[AX(0.04),AY(1.0)],dx=T[0]-H[0],dy=T[1]-H[1],l=Math.hypot(dx,dy),px=-dy/l,py=dx/l;
  for(const [w0,w1,a,c] of [[34,210,0.22,'120,170,255'],[22,120,0.3,'170,230,255'],[10,45,0.45,'230,250,255']]){
    const lgd=g.createLinearGradient(H[0],H[1],T[0],T[1]);lgd.addColorStop(0,`rgba(${c},${a})`);lgd.addColorStop(1,`rgba(${c},0)`);
    g.fillStyle=lgd;g.beginPath();g.moveTo(H[0]+px*w0,H[1]+py*w0);g.quadraticCurveTo(H[0]+dx*0.5+px*w1*0.8,H[1]+dy*0.5+py*w1*0.8,T[0]+px*w1,T[1]+py*w1);
    g.lineTo(T[0]-px*w1,T[1]-py*w1);g.quadraticCurveTo(H[0]+dx*0.5-px*w1*0.6,H[1]+dy*0.5-py*w1*0.6,H[0]-px*w0,H[1]-py*w0);g.closePath();g.fill()}
  let rg=g.createRadialGradient(H[0],H[1],0,H[0],H[1],80);rg.addColorStop(0,'rgba(255,255,255,0.9)');rg.addColorStop(0.25,'rgba(180,240,255,0.55)');rg.addColorStop(1,'rgba(80,160,255,0)');
  g.fillStyle=rg;g.fillRect(H[0]-80,H[1]-80,160,160);
  // ringed planet
  {const x=AX(0.241),y=AY(0.215),r=0.052*S;g.save();g.translate(x,y);g.rotate(-0.35);
   g.strokeStyle='rgba(255,210,150,0.55)';g.lineWidth=9;g.beginPath();g.ellipse(0,0,r*1.9,r*0.45,0,Math.PI,Math.PI*2);g.stroke();
   const pg=g.createRadialGradient(-r*0.4,-r*0.4,r*0.1,0,0,r);pg.addColorStop(0,'#ffd28a');pg.addColorStop(0.6,'#e8703a');pg.addColorStop(1,'#5a1830');
   g.fillStyle=pg;g.beginPath();g.arc(0,0,r,0,7);g.fill();
   g.strokeStyle='rgba(120,40,30,0.35)';g.lineWidth=5;for(let k=-2;k<=2;k++){g.beginPath();g.ellipse(0,k*r*0.32,r*0.97*Math.sqrt(1-(k*0.32)**2),r*0.08,0,0,Math.PI*2);g.stroke()}
   g.strokeStyle='rgba(255,220,170,0.75)';g.lineWidth=9;g.beginPath();g.ellipse(0,0,r*1.9,r*0.45,0,0,Math.PI);g.stroke();g.restore()}
  // dark outside the arch and the shooter lane
  g.fillStyle='#07050f';g.beginPath();g.moveTo(0,0);g.lineTo(1024,0);g.lineTo(1024,AY(ARC_C[1]));
  for(let i=0;i<=48;i++){const a=i/48*Math.PI;g.lineTo(AX(ARC_C[0]+Math.cos(a)*ARC_R),AY(ARC_C[1]+Math.sin(a)*ARC_R))}g.lineTo(0,0);g.fill();
  gr=g.createLinearGradient(AX(LANEWALL_X),0,1024,0);gr.addColorStop(0,'#1a1030');gr.addColorStop(1,'#2c2050');g.fillStyle=gr;g.fillRect(AX(LANEWALL_X),AY(0.77),1024-AX(LANEWALL_X),AY(-0.1)-AY(0.77));
  g.fillStyle='rgba(255,200,90,0.8)';for(let i=0;i<6;i++){const y=AY(0.2+i*0.09),x=AX(PL.x);g.beginPath();g.moveTo(x,y-12);g.lineTo(x+9,y+4);g.lineTo(x-9,y+4);g.fill()}
  // top lanes
  LANES.forEach(x=>{g.fillStyle='rgba(255,255,255,0.08)';g.fillRect(AX(x)-24,AY(LANE_Y1+0.01),48,(LANE_Y1-LANE_Y0+0.03)*S);
    g.fillStyle='#000';g.fillRect(AX(x)-2,AY(ROLL_Y)-15,4,30)});
  // logo
  g.save();g.textAlign='center';g.textBaseline='middle';g.font='italic 900 78px "Arial Black",Impact,Arial,sans-serif';
  gr=g.createLinearGradient(0,AY(1.04),0,AY(0.96));gr.addColorStop(0,'#fff6c8');gr.addColorStop(0.5,'#ffb020');gr.addColorStop(1,'#ff4e10');
  g.shadowColor='rgba(255,120,40,0.9)';g.shadowBlur=24;g.lineWidth=10;g.strokeStyle='#250420';g.strokeText('JS COMET',AX(0.26),AY(1.0));
  g.fillStyle=gr;g.fillText('JS COMET',AX(0.26),AY(1.0));g.restore();
  // texts
  const txt=(t,x,y,sz,c,rot)=>{g.save();g.translate(AX(x),AY(y));if(rot)g.rotate(rot);g.font=`800 ${sz}px Arial,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillStyle=c||'#fff';g.fillText(t,0,0);g.restore()};
  txt('BONUS',0.241,0.372,22,'#bfe8ff');txt('SHOOT AGAIN',0.241,0.026,16,'#ffb0b0');txt('EXTRA BALL',0.437,0.428,14,'#ffd08a');
  txt('2000',0.019,0.31,13,'#ffd',Math.PI/2);txt('2000',MX(0.019),0.31,13,'#ffd',Math.PI/2);
  txt('500',0.0625,0.31,15,'#dff');txt('500',MX(0.0625),0.31,15,'#dff');
  txt('LIGHTS JACKPOT',0.115,0.53,14,'#ffe38a',-Math.atan2(TGD[0],TGD[1])-Math.PI/2+Math.PI);
  // lane guide markings near inlanes
  g.strokeStyle='rgba(255,255,255,0.5)';g.lineWidth=3;
  [GUIDE_L,GUIDE_R].forEach(p=>{g.beginPath();g.moveTo(AX(p[1][0]+(p===GUIDE_L?0.012:-0.012)),AY(p[1][1]));g.lineTo(AX(p[2][0]+(p===GUIDE_L?0.004:-0.004)),AY(p[2][1]+0.018));g.stroke()});
  // saucer hole
  rg=g.createRadialGradient(AX(SAU.x),AY(SAU.y),0,AX(SAU.x),AY(SAU.y),SAU.r*S*1.3);rg.addColorStop(0,'#000');rg.addColorStop(0.75,'#000');rg.addColorStop(1,'rgba(0,0,0,0)');
  g.fillStyle=rg;g.beginPath();g.arc(AX(SAU.x),AY(SAU.y),SAU.r*S*1.3,0,7);g.fill();
  // baked contact shadows
  g.save();g.filter='blur(7px)';g.fillStyle='rgba(0,0,0,0.6)';g.strokeStyle='rgba(0,0,0,0.6)';g.lineCap='round';
  const sh=(x,y)=>[AX(x)+4,AY(y)-6];
  BUMPERS.forEach(b=>{const [x,y]=sh(b.x,b.y);g.beginPath();g.arc(x,y,BUMP_R*S*1.25,0,7);g.fill()});
  [SLING_L,SLING_R].forEach(s=>{g.beginPath();offsetTri(s,0.01).forEach((p,i)=>{const [x,y]=sh(p[0],p[1]);i?g.lineTo(x,y):g.moveTo(x,y)});g.fill()});
  g.beginPath();BANK.forEach((p,i)=>{const [x,y]=sh(p[0],p[1]);i?g.lineTo(x,y):g.moveTo(x,y)});g.fill();
  g.lineWidth=12;[GUIDE_L,GUIDE_R].forEach(p=>{g.beginPath();p.forEach((q,i)=>{const [x,y]=sh(q[0],q[1]);i?g.lineTo(x,y):g.moveTo(x,y)});g.stroke()});
  for(let i=0;i<4;i++){g.beginPath();g.moveTo(...sh(LANE_X[i],LANE_Y0));g.lineTo(...sh(LANE_X[i],LANE_Y1));g.stroke()}
  g.lineWidth=16;g.beginPath();g.moveTo(...sh(LANEWALL_X,0));g.lineTo(...sh(LANEWALL_X,0.76));g.stroke();
  g.lineWidth=26;g.beginPath();g.moveTo(AX(0)+2,AY(-0.05));g.lineTo(AX(0)+2,AY(0.82));
  for(let i=0;i<=40;i++){const a=Math.PI-i/40*Math.PI;g.lineTo(AX(ARC_C[0]+Math.cos(a)*(ARC_R-0.003)),AY(ARC_C[1]+Math.sin(a)*(ARC_R-0.003)))}
  g.lineTo(AX(W)-2,AY(-0.05));g.stroke();g.restore();
  // inserts (off and lit)
  lg.fillStyle='#000';lg.fillRect(0,0,1024,ART_H);
  for(const s of INSERTS){
    const [r,gg,b]=hex(s.col).map(v=>v*255|0);
    g.save();insertPath(g,s);g.fillStyle=`rgb(${r*0.28|0},${gg*0.28|0},${b*0.28|0})`;g.fill();g.lineWidth=3;g.strokeStyle='rgba(0,0,0,0.85)';g.stroke();
    g.clip();const cx=AX(s.x),cy=AY(s.y),rr=Math.max(s.r||0,s.w||0,s.h||0)*S;
    let q=g.createRadialGradient(cx-rr*0.3,cy-rr*0.4,0,cx,cy,rr);q.addColorStop(0,'rgba(255,255,255,0.35)');q.addColorStop(0.4,'rgba(255,255,255,0.05)');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(cx-rr,cy-rr,rr*2,rr*2);g.restore();
    insertLabel(g,s,'rgba(0,0,0,0.75)');
    lg.save();insertPath(lg,s);lg.clip();
    q=lg.createRadialGradient(cx,cy,0,cx,cy,rr*0.9);q.addColorStop(0,'#fff');q.addColorStop(0.45,s.col);q.addColorStop(1,`rgb(${r*0.6|0},${gg*0.6|0},${b*0.6|0})`);
    lg.fillStyle=q;lg.fillRect(cx-rr*1.5,cy-rr*1.5,rr*3,rr*3);lg.restore();insertLabel(lg,s,'rgba(0,0,0,0.85)');
  }
  return {base:cv,lit:lc};
}
function makeBackglass(){
  const [c,g]=mk(1024,820),rnd=mulberry(5);
  let gr=g.createLinearGradient(0,0,0,820);gr.addColorStop(0,'#1a0636');gr.addColorStop(1,'#04102e');g.fillStyle=gr;g.fillRect(0,0,1024,820);
  for(let i=0;i<10;i++){const x=rnd()*1024,y=rnd()*820,r=150+rnd()*300,cc=['255,70,180','70,200,255','160,90,255'][i%3],q=g.createRadialGradient(x,y,0,x,y,r);
    q.addColorStop(0,`rgba(${cc},0.28)`);q.addColorStop(1,`rgba(${cc},0)`);g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2)}
  for(let i=0;i<700;i++){g.fillStyle=`rgba(255,255,255,${0.3+rnd()*0.7})`;g.beginPath();g.arc(rnd()*1024,rnd()*820,0.4+rnd()*1.6,0,7);g.fill()}
  // big planet
  let q=g.createRadialGradient(780,600,30,830,650,300);q.addColorStop(0,'#ffd590');q.addColorStop(0.5,'#e0602c');q.addColorStop(1,'#3a0c2a');g.fillStyle=q;g.beginPath();g.arc(830,660,270,0,7);g.fill();
  // comet streak
  for(const [w,a] of [[90,0.35],[45,0.55],[16,0.9]]){const lgd=g.createLinearGradient(640,330,40,40);lgd.addColorStop(0,`rgba(200,240,255,${a})`);lgd.addColorStop(1,'rgba(90,140,255,0)');
    g.fillStyle=lgd;g.beginPath();g.moveTo(640,330-w*0.2);g.lineTo(40,40-w);g.lineTo(40,40+w);g.lineTo(640,330+w*0.2);g.fill()}
  q=g.createRadialGradient(645,332,0,645,332,110);q.addColorStop(0,'#fff');q.addColorStop(0.2,'rgba(190,240,255,0.95)');q.addColorStop(1,'rgba(80,150,255,0)');g.fillStyle=q;g.fillRect(500,200,300,300);
  // logo
  g.save();g.textAlign='center';g.textBaseline='middle';g.font='italic 900 158px "Arial Black",Impact,Arial,sans-serif';
  gr=g.createLinearGradient(0,330,0,560);gr.addColorStop(0,'#fffbe0');gr.addColorStop(0.45,'#ffc030');gr.addColorStop(0.55,'#ff7a10');gr.addColorStop(1,'#ff2a6a');
  g.shadowColor='rgba(255,110,40,0.95)';g.shadowBlur=40;g.lineWidth=16;g.strokeStyle='#1a0218';g.strokeText('JS COMET',512,470);g.fillStyle=gr;g.fillText('JS COMET',512,470);
  g.shadowBlur=0;g.font='700 44px Arial,sans-serif';g.fillStyle='#bfe8ff';g.fillText('P I N B A L L',512,640);g.restore();
  g.strokeStyle='#ffb347';g.lineWidth=10;g.strokeRect(14,14,996,792);g.strokeStyle='rgba(255,255,255,0.25)';g.lineWidth=2;g.strokeRect(30,30,964,760);
  return c;
}
function makeSideArt(){
  const [c,g]=mk(1024,384),rnd=mulberry(9);
  let gr=g.createLinearGradient(0,0,1024,0);gr.addColorStop(0,'#09051a');gr.addColorStop(1,'#1d0838');g.fillStyle=gr;g.fillRect(0,0,1024,384);
  for(let i=0;i<300;i++){g.fillStyle=`rgba(255,255,255,${rnd()*0.8})`;g.fillRect(rnd()*1024,rnd()*384,1.5,1.5)}
  for(const [w,a] of [[60,0.35],[26,0.6],[8,0.95]]){const lgd=g.createLinearGradient(900,120,80,330);lgd.addColorStop(0,`rgba(200,240,255,${a})`);lgd.addColorStop(1,'rgba(90,140,255,0)');
    g.fillStyle=lgd;g.beginPath();g.moveTo(900,120-w*0.15);g.lineTo(80,330-w);g.lineTo(80,330+w);g.lineTo(900,120+w*0.15);g.fill()}
  const q=g.createRadialGradient(905,118,0,905,118,70);q.addColorStop(0,'#fff');q.addColorStop(1,'rgba(120,180,255,0)');g.fillStyle=q;g.fillRect(830,40,150,150);
  g.font='italic 900 120px "Arial Black",Impact,Arial,sans-serif';g.textBaseline='middle';
  gr=g.createLinearGradient(0,150,0,290);gr.addColorStop(0,'#ffe9a0');gr.addColorStop(1,'#ff5a14');g.fillStyle=gr;g.fillText('JS COMET',60,240);
  g.fillStyle='#ffb347';g.fillRect(0,0,1024,10);g.fillRect(0,374,1024,10);
  return c;
}
// the sides of the cabinet for a loaded table without cabinet art of its own
function makeSideFor(name,pic){const w=1400,h=560,[c,g]=mk(w,h);g.fillStyle='#07060f';g.fillRect(0,0,w,h);
  if(pic){const [s,q]=mk(140,56),k=Math.max(140/pic.width,56/pic.height);q.imageSmoothingQuality='high';q.drawImage(pic,70-pic.width*k/2,28-pic.height*k/2,pic.width*k,pic.height*k);g.imageSmoothingQuality='high';g.globalAlpha=0.75;g.drawImage(s,0,0,w,h);g.globalAlpha=1}
  let gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'rgba(0,0,0,.15)');gr.addColorStop(0.5,'rgba(0,0,0,.45)');gr.addColorStop(1,'rgba(0,0,0,.75)');g.fillStyle=gr;g.fillRect(0,0,w,h);
  const words=String(name||'').replace(/\s*[([].*$/,'').trim().toUpperCase().split(/\s+/).slice(0,9),F=z=>'italic 900 '+z+'px "Arial Black",Impact,Arial,sans-serif';let best=null;
  for(let n=1;n<=3&&n<=words.length;n++){const per=words.join(' ').length/n,L=[''];for(const x of words){if(L[L.length-1]&&(L[L.length-1]+' '+x).length>per*1.25&&L.length<n)L.push(x);else L[L.length-1]=(L[L.length-1]+' '+x).trim()}g.font=F(100);const z=Math.min(190,(w-150)/Math.max(...L.map(l=>g.measureText(l).width))*100,(h-120)/L.length/1.05);if(!best||z>best.z)best={z,L}}
  if(best){g.font=F(best.z);g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';best.L.forEach((l,i)=>{const y=h/2+(i-(best.L.length-1)/2)*best.z*1.05;g.strokeStyle='#000';g.lineWidth=best.z*0.16;g.strokeText(l,w/2,y);const q=g.createLinearGradient(0,y-best.z/2,0,y+best.z/2);q.addColorStop(0,'#fff3c4');q.addColorStop(1,'#ff9a2e');g.fillStyle=q;g.fillText(l,w/2,y)})}
  return c}
function makeApron(){
  const [c,g]=mk(1024,256);
  let gr=g.createLinearGradient(0,0,0,256);gr.addColorStop(0,'#3a2a5a');gr.addColorStop(1,'#140c26');g.fillStyle=gr;g.fillRect(0,0,1024,256);
  const card=(x,lines)=>{g.fillStyle='#f4efe2';g.fillRect(x,40,300,170);g.strokeStyle='#ffb347';g.lineWidth=4;g.strokeRect(x,40,300,170);
    g.fillStyle='#222';g.textAlign='left';lines.forEach((t,i)=>{g.font=(i?'600 15px':'900 19px')+' Arial,sans-serif';g.fillText(t,x+14,70+i*24)})};
  card(40,['JS COMET – HOW TO PLAY','C-O-M-E-T lights the JACKPOT','Top lanes raise the BONUS (5X)','Flippers move the lit lanes','2 jackpots light EXTRA BALL','Skill shot: flashing top lane']);
  card(684,['3 BALLS PER GAME','Ball save on every ball','Replay every 250,000','Nudge gently – it tilts!','Made by GigaJunky & Claude']);
  g.textAlign='center';g.font='italic 900 46px "Arial Black",Impact,Arial,sans-serif';gr=g.createLinearGradient(0,90,0,170);gr.addColorStop(0,'#ffe9a0');gr.addColorStop(1,'#ff5a14');
  g.fillStyle=gr;g.fillText('JS COMET',512,140);g.font='600 18px Arial,sans-serif';g.fillStyle='#bfe8ff';g.fillText('PINBALL',512,182);
  return c;
}
function makeCarpet(){
  const [c,g]=mk(512,512),rnd=mulberry(3);g.fillStyle='#07060c';g.fillRect(0,0,512,512);
  const cols=['#ff3fa8','#35e0ff','#ffd23a','#8a5cff','#2bff9a'];
  for(let i=0;i<70;i++){g.strokeStyle=g.fillStyle=cols[i%5];g.globalAlpha=0.55;g.lineWidth=3;const x=rnd()*512,y=rnd()*512,s=8+rnd()*18,k=i%4;
    for(const ox of [-512,0,512])for(const oy of [-512,0,512]){g.beginPath();
      if(k===0){g.arc(x+ox,y+oy,s,0,7);g.stroke()}else if(k===1){g.moveTo(x+ox,y+oy-s);g.lineTo(x+ox+s,y+oy+s);g.lineTo(x+ox-s,y+oy+s);g.closePath();g.stroke()}
      else if(k===2){g.moveTo(x+ox-s,y+oy);for(let j=0;j<4;j++)g.quadraticCurveTo(x+ox-s+j*s*0.5+s*0.25,y+oy+(j%2?s:-s)*0.6,x+ox-s+(j+1)*s*0.5,y+oy);g.stroke()}
      else{g.arc(x+ox,y+oy,s*0.25,0,7);g.fill()}}}
  g.globalAlpha=1;return c;
}
function makeShadow(){const [c,g]=mk(256,256);const id=g.createImageData(256,256);
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){const u=Math.abs(x/128-1),v=Math.abs(y/128-1),d=Math.max(u,v);const a=Math.pow(clamp((1-d)/0.45,0,1),1.6);id.data[(y*256+x)*4+3]=a*255}
  g.putImageData(id,0,0);return c}
function tex(canvas,o){
  o=o||{};const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
  if(o.nearest){gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST)}
  else{gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    if(anisoExt)gl.texParameterf(gl.TEXTURE_2D,anisoExt.TEXTURE_MAX_ANISOTROPY_EXT,8)}
  const wrap=o.repeat?gl.REPEAT:gl.CLAMP_TO_EDGE;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap);
  return t;
}
const art=makeArt();
const TX={pf:tex(art.base),lit:tex(art.lit),bg:tex(makeBackglass()),side:tex(makeSideArt()),apron:tex(makeApron()),carpet:tex(makeCarpet(),{repeat:true}),shadow:tex(makeShadow())};
const [dmdCv,dmdG]=mk(128,32);TX.dmd=tex(dmdCv,{nearest:true});
// lamp light texture (inserts glowing, drawn each frame)
const LAMP_W=256,LAMP_H=Math.round(256*L/W);
TX.lamp=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,TX.lamp);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,LAMP_W,LAMP_H,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
const lampFB=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,lampFB);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,TX.lamp,0);gl.bindFramebuffer(gl.FRAMEBUFFER,null);

