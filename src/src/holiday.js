// ---------------------------------------------------------------- holidays: snow, a tree and presents at Christmas, fireworks at New Year
// by the player's own date (OPT.hol auto), or always: 'christmas', 'new year', 'off'. Everything moves in the shader, so it costs the processor nothing
const HOL={mode:'',day:-1,bb:null,solid:null,lights:null,snow:null,fw:null,floor:null,t0:performance.now()};
function holMode(){const o=OPT.hol||'auto';if(o!=='auto')return o==='off'?'':o;const d=new Date(),m=d.getMonth(),n=d.getDate();return m===11&&n===31||m===0&&n<=2?'new year':m===11?'christmas':''}
const HP=prog(`#version 300 es
layout(location=0) in vec4 aA;layout(location=1) in vec4 aB;
uniform mat4 uVP;uniform mat4 uC2T;uniform float uT;uniform float uPx;uniform int uKind;uniform vec4 uFoot;uniform float uFar;out vec4 vC;
float h1(float n){return fract(sin(n*127.1+3.7)*43758.5453);}
void main(){
  vec3 p;float r=0.004;vec4 c=vec4(1.);
  if(uKind==0){  // snow: aA = where in the room, how fast; aB = sway, size
    float fall=0.16+0.22*aA.w,y=3.1-mod(aA.y*3.1+uT*fall,3.1);
    p=vec3(aA.x*6.4-3.2+sin(uT*(0.4+aB.x)+aB.y*6.283)*0.09,y,aA.z*6.4-3.9+cos(uT*(0.3+aB.y)+aB.x*6.283)*0.09);
    r=0.0035+0.0055*aB.z*aB.z;c=vec4(0.93,0.96,1.,0.85)*vec4(1.,1.,1.,smoothstep(0.,0.12,y)*smoothstep(3.1,2.8,y));
    if(p.x>uFoot.x&&p.x<uFoot.y&&p.z>uFoot.z&&p.z<uFoot.w)c.a=0.;  // never over the playfield: it must not hide the ball
  }else if(uKind==1){  // fairy lights: aA = place, size; aB = color, phase
    p=aA.xyz;r=aA.w;float g=0.45+0.55*pow(0.5+0.5*sin(uT*2.2+aB.w*6.283),2.);c=vec4(aB.rgb*g*1.25,0.);
  }else{  // fireworks: aA = direction, speed; aB = shell, spark, twinkle, near (0) or far (1)
    float T=2.9+h1(aB.x)*1.5,q=uT/T+h1(aB.x+50.),n=floor(q),t=fract(q)*T,s=aB.x*17.3+n*3.1,up=0.75;
    vec3 o=aB.w<0.5?vec3((h1(s)<0.5?-1.:1.)*(0.85+h1(s+1.)*1.1),0.35+h1(s+2.)*1.45,0.15-h1(s+3.)*2.1):vec3(h1(s)*16.-8.,3.2+h1(s+2.)*4.,-6.5-h1(s+3.)*4.);
    float k=aB.w<0.5?1.:4.2,hue=h1(s+4.),tr=floor(aB.z),rz=fract(aB.z),e=t-up;if(e>0.)e=max(0.,e-tr*0.05*min(1.,e*4.));  // tr: the sparks of the trail come a little later
    vec3 col=clamp(abs(fract(vec3(hue)+vec3(0.,0.667,0.333))*6.-3.)-1.,0.,1.);col=mix(vec3(1.,0.82,0.5),col,0.25+0.75*step(0.25,h1(s+5.)));
    if(e<0.){float f=t/up,g=1.-(1.-f)*(1.-f);p=vec3(o.x+sin(t*20.+aB.x)*0.004*k,mix(aB.w<0.5?0.05:0.,o.y,g)-aB.y*0.10*k*(1.-f),o.z);c=vec4(vec3(1.,0.75,0.4)*(1.-aB.y)*(aB.y<0.35?1.:0.),0.);r=0.009*k;}
    else{float d=(1.-exp(-2.6*e))/2.6,ring=step(0.7,h1(s+6.));vec3 v=aA.xyz;if(ring>0.5)v=normalize(vec3(v.x,v.y*0.12,v.z));
      p=o+v*mix(aA.w,1.,ring)*1.35*k*d-vec3(0.,0.11*k*e*e,0.);float life=1.-smoothstep(0.55,1.8,e+tr*0.05+rz*0.35),tw=e>0.7?0.55+0.45*sin(uT*34.+rz*40.):1.;
      c=vec4(mix(vec3(1.),col,smoothstep(0.,0.22,e))*life*tw*1.7*pow(0.62,tr),0.);r=0.0115*k*(0.6+0.4*life)*(1.-0.17*tr);}
    if(aB.w>0.5&&uFar<0.5)c=vec4(0.);
    if(aB.w<0.5&&p.x>uFoot.x&&p.x<uFoot.y&&p.z>uFoot.z&&p.z<uFoot.w)c=vec4(0.);
  }
  gl_Position=uVP*(uC2T*vec4(p,1.));float w=gl_Position.w,s=2.*r*uPx/max(w,0.05);
  float dim=min(1.,s/1.6);gl_PointSize=clamp(s*(uKind==0?1.:3.2),1.6,uKind==0?26.:90.);
  if(uKind==0)c.a*=dim*smoothstep(0.25,0.7,w);else c.rgb*=dim;
  vC=c;if(c.a<=0.004&&dot(c.rgb,vec3(1.))<0.004||uKind==0&&c.a<=0.004)gl_Position=vec4(2.,2.,2.,1.);
}`,`#version 300 es
precision mediump float;in vec4 vC;uniform highp int uKind;out vec4 o;
void main(){float d=length(gl_PointCoord-0.5)*2.;if(d>1.)discard;
  if(uKind==0){float a=vC.a*(1.-smoothstep(0.25,1.,d));o=vec4(vC.rgb*a,a);}
  else{float a=exp(-d*d*26.)+0.22*exp(-d*d*5.)*(1.-d);o=vec4(min(mix(vC.rgb,vec3(dot(vC.rgb,vec3(0.4))),0.45*exp(-d*d*60.))*a*1.5,vec3(1.)),0.);}}`);
const holPts=a=>{const d=new Float32Array(a),vao=gl.createVertexArray(),vb=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);for(const i of [0,1]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,i*16)}gl.bindVertexArray(null);return {vao,vb,n:d.length/8}};
function holBuild(){
  gpuFree(HOL.solid);gpuFree(HOL.lights);HOL.bb=MESH.bb;const rnd=(s=>()=>{s=(s*16807)%2147483647;return s/2147483647})(20251225),g=new Geo(),M=MAT.rubber,lt=[],LC=[[1,0.12,0.08],[0.15,1,0.25],[0.2,0.45,1],[1,0.72,0.15],[1,0.25,0.85]];
  // the shading is worked out here once (a soft light from the front, above): the same on every table, however dark that is
  const sun=V3.norm([-0.35,0.75,0.6]),sh=(c,n,k)=>{const l=0.34+0.66*Math.max(0,n[0]*sun[0]+n[1]*sun[1]+n[2]*sun[2]);return c.map(v=>Math.min(1,v*Math.pow(l,0.6)*(k||1)))};
  const tri=(a,b,c,ca,cb,cc,out)=>{let n=V3.norm(V3.cross(V3.sub(b,a),V3.sub(c,a)));if(out&&n[0]*out[0]+n[1]*out[1]+n[2]*out[2]<0){n=n.map(v=>-v);[b,c]=[c,b];[cb,cc]=[cc||ca,cb||ca]}  /* its front must face out, or it shines like glass */const i=g.V(a,n,sh(ca,n),null,M),j=g.V(b,n,sh(cb||ca,n),null,M),k=g.V(c,n,sh(cc||ca,n),null,M);g.T(i,j,k)};
  const qd=(a,b,c,d,col,out)=>{tri(a,b,c,col,col,col,out);tri(a,c,d,col,col,col,out)};
  const ball=(x,y,z,r,c)=>{const N=8,K=5,p=(i,j)=>{const a=i/N*6.2832,b=j/K*Math.PI;return [Math.cos(a)*Math.sin(b),Math.cos(b),Math.sin(a)*Math.sin(b)]},v=n=>g.V([x+n[0]*r,y+n[1]*r,z+n[2]*r],n,sh(c,n,1.1),null,MAT.gloss);for(let i=0;i<N;i++)for(let j=0;j<K;j++){const a=v(p(i,j)),b=v(p(i+1,j)),d=v(p(i+1,j+1)),e=v(p(i,j+1));if(j)g.T(a,b,d);if(j<K-1)g.T(a,d,e)}};
  // the tree: skirts of branches, each with a jagged, drooping edge and snow on its tips
  const tx=1.12,tz=-1.75,TH=1.86,TI=12,snow=[0.93,0.96,1],balls=[[0.85,0.08,0.1],[0.95,0.7,0.15],[0.2,0.4,0.9],[0.8,0.82,0.88],[0.6,0.12,0.6]];
  {const c=[0.32,0.19,0.1];for(let i=0;i<10;i++){const a=i*0.62832,b=a+0.62832,p=(q,y,r)=>[tx+Math.cos(q)*r,y,tz+Math.sin(q)*r],o=[Math.cos(a+0.3),0,Math.sin(a+0.3)];qd(p(a,0,0.05),p(b,0,0.05),p(b,0.32,0.045),p(a,0.32,0.045),c,o);
    qd(p(a,0,0.15),p(b,0,0.15),p(b,0.17,0.19),p(a,0.17,0.19),[0.6,0.08,0.1],o);tri(p(a,0.17,0.19),p(b,0.17,0.19),[tx,0.17,tz],snow,snow,snow,[0,1,0])}}
  for(let k=0;k<TI;k++){const f=k/(TI-1),y0=0.27+f*1.32,r0=0.60*(1-f*0.86),h=0.30-0.08*f,N=2*Math.round(23-f*14),off=rnd()*6;const E=[];for(let i=0;i<N;i++){const a=off+i/N*6.2832,tip=i%2===0,r=r0*(tip?0.92+rnd()*0.16:0.76+rnd()*0.05);E.push({p:[tx+Math.cos(a)*r,y0-(tip?0.03+rnd()*0.025:-0.035),tz+Math.sin(a)*r],tip,a})}
    for(let i=0;i<N;i++){const A=E[i],B=E[(i+1)%N],am=(A.a+A.a+6.2832/N)/2,o=[Math.cos(am),0.5,Math.sin(am)],q=0.8+rnd()*0.35,gr=[0.04*q,0.31*q,0.10*q],dk=[0.01,0.12,0.04],tp=[tx+Math.cos(am)*0.025,y0+h,tz+Math.sin(am)*0.025];
      const m=(P,u)=>[P.p[0]+(tp[0]-P.p[0])*u,P.p[1]+(tp[1]-P.p[1])*u+0.004,P.p[2]+(tp[2]-P.p[2])*u];tri(A.p,B.p,tp,gr,gr,dk,o);
      tri(A.p,B.p,[tx,y0+0.05,tz],[0.04,0.2,0.08],[0.04,0.2,0.08],[0.02,0.08,0.04],[0,-1,0]);
      const T=A.tip?A:B,Q=A.tip?B:A;tri([T.p[0],T.p[1]+0.004,T.p[2]],m(Q,0.05),m(T,0.10),snow,[0.75,0.85,0.9],[0.8,0.88,0.95],o)}
    const nb=7-Math.floor(k*0.5);for(let i=0;i<nb;i++){const a=off+(i+0.5+rnd()*0.3)/nb*6.2832,r=r0*0.86;ball(tx+Math.cos(a)*r,y0-0.012,tz+Math.sin(a)*r,0.024-0.006*f,balls[(i+k*2)%5])}
  }
  for(let i=0;i<150;i++){const f=i/149,a=f*6.2832*7.5,y=0.26+f*1.45,r=0.05+0.56*(1-f);lt.push(tx+Math.cos(a)*r,y,tz+Math.sin(a)*r,0.0095,...LC[i%5],(i%5)/5+rnd()*0.1)}
  {const c=[1,0.82,0.25],y=TH-0.02,o=0.10,F=[];for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,r=i%2?o*0.42:o;F.push([tx+Math.cos(a)*r,y+Math.sin(a)*r,tz])}for(let i=0;i<10;i++){const A=F[i],B=F[(i+1)%10];tri(A,B,[tx,y,tz+0.025],c,c,[1,0.95,0.6],[0,0.2,1]);tri(A,B,[tx,y,tz-0.025],c,c,[1,0.95,0.6],[0,0.2,-1])}lt.push(tx,y,tz+0.03,0.05,1,0.75,0.3,0.2)}
  // presents: a box, a ribbon both ways and a bow
  const gift=(x,z,w,d,h,rot,c,rb,y=0.002)=>{const C=Math.cos(rot),S=Math.sin(rot),P=(a,b,e)=>[x+a*C+e*S,y+b,z-a*S+e*C],D=(a,b,e)=>[a*C+e*S,b,-a*S+e*C],bx=(x0,x1,y0,y1,z0,z1,k)=>{qd(P(x0,y0,z1),P(x1,y0,z1),P(x1,y1,z1),P(x0,y1,z1),k,D(0,0,1));qd(P(x0,y0,z0),P(x1,y0,z0),P(x1,y1,z0),P(x0,y1,z0),k,D(0,0,-1));qd(P(x0,y0,z0),P(x0,y0,z1),P(x0,y1,z1),P(x0,y1,z0),k,D(-1,0,0));qd(P(x1,y0,z0),P(x1,y0,z1),P(x1,y1,z1),P(x1,y1,z0),k,D(1,0,0));qd(P(x0,y1,z0),P(x1,y1,z0),P(x1,y1,z1),P(x0,y1,z1),k,[0,1,0])};
    const a=w/2,b=d/2,e=0.0035,s=Math.min(w,d)*0.09;bx(-a,a,0,h,-b,b,c);bx(-a-0.006,a+0.006,h*0.82,h+0.002,-b-0.006,b+0.006,c.map(v=>v*0.9));bx(-s,s,0,h+0.002+e,-b-0.006-e,b+0.006+e,rb);bx(-a-0.006-e,a+0.006+e,0,h+0.002+e,-s,s,rb);
    const u=Math.min(w,d)*0.34,t=h+0.004;for(const q of [-1,1]){const A=P(0,t,0),B=P(q*u,t+u*0.75,-s*1.3),E=P(q*u,t+u*0.75,s*1.3),F1=P(q*u*1.15,t+u*0.2,-s),G1=P(q*u*1.15,t+u*0.2,s);tri(A,B,E,rb,rb,rb,[0,1,0.3]);qd(B,E,G1,F1,rb,D(q,0,0));tri(A,F1,G1,rb,rb,rb,[0,1,0.5])}ball(...P(0,t+s*0.6,0),s*1.1,rb)};
  const red=[0.8,0.07,0.1],grn=[0.08,0.5,0.2],gold=[0.98,0.78,0.25],wh=[0.95,0.95,1],blu=[0.12,0.3,0.8],pur=[0.5,0.15,0.65];
  gift(0.80,-1.12,0.28,0.22,0.18,0.35,red,gold);gift(1.18,-0.98,0.34,0.26,0.14,-0.2,blu,wh);gift(1.15,-0.97,0.18,0.18,0.14,0.5,gold,red,0.146);gift(1.62,-1.20,0.22,0.22,0.27,-0.5,grn,red);gift(0.93,-0.76,0.16,0.16,0.11,0.9,wh,pur);gift(0.74,-1.50,0.20,0.20,0.26,0.1,pur,gold);
  gift(-0.80,-0.72,0.28,0.24,0.20,0.3,pur,gold);gift(-0.82,-0.73,0.16,0.14,0.10,-0.3,red,wh,0.206);gift(-1.10,-0.55,0.20,0.28,0.13,-0.5,grn,gold);gift(-0.76,-0.40,0.15,0.15,0.13,0.8,wh,red);
  // snow and fairy lights on the machine's head
  {const {yb,zf,top,hw}=MESH.bb,y=yb+top+0.008,NX=22,NZ=5,H=[];for(let i=0;i<=NX;i++){H[i]=[];for(let j=0;j<=NZ;j++){const u=i/NX,v=j/NZ,e=Math.min(1,Math.min(u,1-u)*7)*Math.min(1,Math.min(v,1-v)*4);H[i][j]=[(u*2-1)*(hw+0.008),y+0.004+e*(0.022+0.014*rnd()),zf-0.247+v*0.258]}}
    for(let i=0;i<NX;i++)for(let j=0;j<NZ;j++)qd(H[i][j],H[i+1][j],H[i+1][j+1],H[i][j+1],snow,[0,1,0]);
    for(let i=0;i<=NX;i++){const x=(i/NX*2-1)*(hw+0.004);lt.push(x,y-0.012-0.012*Math.abs(Math.sin(i*0.8)),zf+0.012,0.0062,...LC[i%5],(i%5)/5)}for(const s of [-1,1])for(let i=1;i<14;i++)lt.push(s*(hw+0.006),y-0.01-i/13*(top-0.05),zf+0.01,0.0062,...LC[(i+2)%5],(i%5)/5)}
  HOL.solid=g.upload();HOL.lights=holPts(lt);
}
function holFloor(){return HOL.mode==='christmas'?HOL.floor||(HOL.floor=(()=>{const [c,g]=mk(512,512);g.fillStyle='#c3cfe2';g.fillRect(0,0,512,512);for(let i=0;i<150;i++){const x=Math.random()*512,y=Math.random()*512,r=30+Math.random()*70,k=Math.random()<0.55;for(const dx of [-512,0,512])for(const dy of [-512,0,512]){if(x+dx+r<0||x+dx-r>512||y+dy+r<0||y+dy-r>512)continue;const q=g.createRadialGradient(x+dx,y+dy,0,x+dx,y+dy,r);q.addColorStop(0,k?'rgba(238,244,255,.35)':'rgba(140,158,190,.22)');q.addColorStop(1,k?'rgba(238,244,255,0)':'rgba(140,158,190,0)');g.fillStyle=q;g.fillRect(x+dx-r,y+dy-r,2*r,2*r)}}for(let i=0;i<900;i++){g.fillStyle='rgba(255,255,255,'+(0.2+Math.random()*0.7)+')';g.fillRect(Math.random()*512,Math.random()*512,1.4,1.4)}return tex(c,{repeat:true})})()):TX.carpet}
// once a picture, before it is drawn
function holTick(){const m=LOAD.on?HOL.mode:holMode();if(m!==HOL.mode){const was=HOL.mode;HOL.mode=m;if(!m){gpuFree(HOL.solid);gpuFree(HOL.lights);HOL.solid=HOL.lights=HOL.bb=null}else if(was==='christmas'&&m==='new year'&&(OPT.hol||'auto')==='auto'&&new Date().getMonth()===0)toast('Happy New Year!',6000)}
  if(m&&MESH.bb&&HOL.bb!==MESH.bb)holBuild();
  if(m==='new year'&&(OPT.hol||'auto')==='auto'){const y=new Date().getFullYear();if(HOL.y&&HOL.y!==y)toast('Happy New Year '+y+'!',8000);HOL.y=y}}
const holGlow=k=>{if(HOL.mode==='christmas'){gl.uniform3f(U.uEm,0.13*k,0.155*k,0.23*k);if(U.uEmP)gl.uniform4f(U.uEmP,0,0,0,0)}};  // moonlight on the snow
const holOn=()=>!!HOL.mode&&!!HOL.solid&&!(XR.ar&&XR.placing);
// how a ball lies after rolling here: turned about the axis across its way, by the way it went (rows of the table->ball matrix)
function holRoll(b){let m=b.hr;if(!m){m=b.hr=[1,0,0,0,1,0,0,0,1];b.hrx=b.x;b.hry=b.y}const dx=b.x-b.hrx,dy=b.y-b.hry,d=Math.hypot(dx,dy);if(d<1e-5)return m;b.hrx=b.x;b.hry=b.y;if(d>0.2)return m;
  const ux=-dy/d,uy=dx/d,a=-d/R,c=Math.cos(a),s=Math.sin(a),t=1-c,q=[t*ux*ux+c,t*ux*uy,s*uy,t*ux*uy,t*uy*uy+c,-s*ux,-s*uy,s*ux,c],r=[];  /* the turn back, applied before what was there */
  for(let i=0;i<3;i++)for(let j=0;j<3;j++)r.push(m[i*3]*q[j]+m[i*3+1]*q[3+j]+m[i*3+2]*q[6+j]);for(let i=0;i<3;i++){const l=Math.hypot(r[i*3],r[i*3+1],r[i*3+2])||1;for(let j=0;j<3;j++)r[i*3+j]/=l}return b.hr=r}
function holSolid(C2T){if(!holOn())return;gl.uniform3f(U.uTint,1,1,1);draw(HOL.solid,3,C2T);gl.uniform3f(U.uTint,1,1,1)}
function holSparks(VP,C2T,py){if(!holOn())return;const u=HP.u,t=((performance.now()-HOL.t0)/1000)%3600,lo=PREF.quality==='low',md=PREF.quality==='medium'||PREF.quality==='auto';
  gl.useProgram(HP.p);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.uniformMatrix4fv(u.uVP,false,VP);gl.uniformMatrix4fv(u.uC2T,false,C2T);gl.uniform1f(u.uT,t+20);gl.uniform1f(u.uPx,py*gl.getParameter(gl.VIEWPORT)[3]/2);
  const hw=Math.max(0.36,MESH.bb.hw)+0.03;gl.uniform4f(u.uFoot,-hw,hw,-1.62,0.30);gl.uniform1f(u.uFar,XR.ar&&!PREF.arRoom?0:1);
  const go=(m,k,n)=>{gl.uniform1i(u.uKind,k);gl.bindVertexArray(m.vao);gl.drawArrays(gl.POINTS,0,n||m.n)};go(HOL.lights,1);
  if(HOL.mode==='christmas'){if(!HOL.snow){const a=[];for(let i=0;i<1800*8;i++)a.push(Math.random());HOL.snow=holPts(a)}go(HOL.snow,0,lo?500:md?900:1800)}
  else{if(!HOL.fw){const a=[];for(let s=0;s<18;s++)for(let i=0;i<72;i++){const z=Math.random()*2-1,b=Math.random()*6.2832,q=Math.sqrt(1-z*z),v=0.72+Math.random()*0.28,r=Math.random()*0.99;for(let k=0;k<4;k++)a.push(q*Math.cos(b),z,q*Math.sin(b),v,s+1,(i+k/4)/72,r+k,s%2)}HOL.fw=holPts(a)}go(HOL.fw,2,288*(lo?8:18))}
  gl.bindVertexArray(null);gl.depthMask(true);gl.disable(gl.BLEND);gl.useProgram(P.p)}
