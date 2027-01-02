// ---------------------------------------------------------------- WebGL setup
const cv=$('gl');
const gl=cv.getContext('webgl2',{antialias:true,alpha:true,xrCompatible:true,powerPreference:'high-performance'});
if(!gl){gfxNote('none');throw new Error('no webgl2')}
/* a browser can also draw with the processor alone, many times slower */
try{const x=gl.getExtension('WEBGL_debug_renderer_info'),r=String(x?gl.getParameter(x.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER));if(/swiftshader|llvmpipe|softpipe|software|basic render/i.test(r)){GFX.soft=true;console.log('drawing without a graphics card: '+r);if(!localStorage.getItem('vpjs-softok'))gfxNote('soft')}}catch(_){}
const anisoExt=gl.getExtension('EXT_texture_filter_anisotropic');
const VS=`#version 300 es
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec3 aC;layout(location=3) in vec2 aUV;layout(location=4) in vec3 aM;
uniform mat4 uVP;uniform mat4 uModel;uniform int uMode;uniform vec3 uCamR;uniform vec3 uCamU;uniform float uLamp[32];
invariant gl_Position;out vec3 vP;out vec3 vN;out vec3 vC;out vec2 vUV;out vec3 vM;out float vLI;
void main(){
  vec4 wp;
  if(uMode==4){wp=vec4(aP+(uCamR*aUV.x+uCamU*aUV.y)*aM.x,1.);vN=vec3(0.,0.,1.);}
  else{wp=uModel*vec4(aP,1.);vN=mat3(uModel)*aN;}
  vP=wp.xyz;vC=pow(max(aC,vec3(0.)),vec3(2.2));vUV=aUV;vM=aM;
  vLI=aM.z>=0.?uLamp[int(aM.z+0.5)]:0.;
  gl_Position=uVP*wp;
}`;
const FS=`#version 300 es
precision highp float;precision highp int;
in vec3 vP;in vec3 vN;in vec3 vC;in vec2 vUV;in vec3 vM;in float vLI;
uniform int uMode;uniform sampler2D uTex;uniform sampler2D uLampTex;uniform bool uTexOn;
uniform vec3 uEye;uniform vec4 uBall;uniform bool uBallOn;uniform bool uFlat;uniform vec4 uBalls[3];uniform int uNB;
uniform vec3 uLP[12];uniform vec3 uLC[12];
uniform vec2 uPF;uniform vec3 uTint;uniform float uAlpha;uniform float uAR;uniform vec2 uUVS;uniform int uQ;uniform float uGI;uniform float uLO;uniform float uLS;uniform vec3 uEm;uniform vec4 uEmP;uniform float uPA;uniform float uUnl;uniform float uDL;uniform float uEA;uniform vec3 uDG;uniform int uHol;uniform mat3 uBR;uniform float uHT;uniform int uOwN;uniform vec4 uOw[16];uniform vec3 uOwC[16];
// room lights put in with the editor: real lights over the table, each fading out towards its edge
vec3 ownLit(vec3 p,vec3 n){vec3 s=vec3(0.);for(int i=0;i<16;i++){if(i>=uOwN)break;vec2 d=(p.xy-uOw[i].xy)/uOw[i].z;float f=max(0.,1.-dot(d,d));s+=uOwC[i]*f*f;}return s*(0.35+0.65*max(n.z,0.));}
out vec4 o;
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
vec3 env(vec3 R){
  vec3 c=mix(vec3(0.008,0.008,0.013),vec3(0.03,0.026,0.04),clamp(R.z*0.6+0.4,0.,1.));
  float bb=max(dot(R,normalize(vec3(0.,0.72,0.69))),0.);
  c+=vec3(1.,0.6,0.4)*0.45*smoothstep(0.95,0.99,bb);
  c+=vec3(0.10,0.11,0.14)*smoothstep(-0.3,0.4,R.z);
  vec3 r2=normalize(vec3(R.x,R.y*0.22,R.z));
  float s1=smoothstep(0.80,0.985,dot(R,normalize(vec3(0.,0.25,1.))));
  c+=vec3(1.,0.95,0.9)*s1*s1*0.55*step(0.,R.z);
  c+=vec3(0.07,0.025,0.1)*smoothstep(0.5,0.95,abs(R.x))*(1.-smoothstep(0.2,0.6,R.z));
  return c*(1.+uAR*1.8)*uGI;
}
float shadowB(vec3 P,vec3 Lp){
  vec3 d=Lp-P;float dl=length(d);d/=dl;float s=1.;
  for(int i=0;i<3;i++){if(i>=uNB)break;vec4 B=uBalls[i];vec3 pb=B.xyz-P;float t=dot(pb,d);
    if(t<=0.||t>dl)continue;
    float dist=length(pb-d*t),pen=0.0015+0.035*t/max(dl-t,0.02);
    s*=mix(0.2,1.,smoothstep(B.w-pen,B.w+pen,dist));}
  return s;
}
vec3 lightAll(vec3 P,vec3 N,vec3 V,vec3 base,float gloss,float metal,bool shad){
  vec3 diff=vec3(0.),spec=vec3(0.);
  float sp=mix(6.,700.,gloss*gloss);
  for(int i=0;i<12;i++){
    if(i>3&&uLC[i]==vec3(0.))continue;  // a lamp that is off costs nothing
    vec3 Ld=uLP[i]-P;float d2=dot(Ld,Ld);vec3 L=Ld*inversesqrt(d2);
    float att=1./(1.+d2*12.),nl=max(dot(N,L),0.);
    float sh=(shad&&i<4&&uQ>0)?shadowB(P,uLP[i]):1.;
    vec3 H=normalize(L+V);
    diff+=uLC[i]*nl*att*sh;
    spec+=uLC[i]*pow(max(dot(N,H),0.),sp)*(sp+8.)/25.*att*sh*nl;
  }
  vec3 F0=mix(vec3(0.04),base,metal);
  float nv=max(dot(N,V),0.);vec3 F=F0+(1.-F0)*pow(1.-nv,5.)*gloss;
  vec3 amb=vec3(0.045,0.04,0.055)*(0.7+0.3*N.z)*(1.+uAR*2.)*uGI+vec3(uEA)*(0.75+0.25*N.z);
  vec3 R=reflect(-V,N);
  float dk=metal>0.5&&N.z>0.85&&P.y>0.&&P.x>0.&&P.x<uPF.x?mix(1.,0.1,clamp((1.-uGI)*2.8,0.,1.)):1.;
  return base*(1.-metal)*(diff+amb)+spec*F0*(0.3+gloss)*dk+env(R)*F*mix(gloss,1.,metal)*(metal>0.5?1.6*dk/* a flat metal ramp on a dark table is nearly black in Visual Pinball (Alien) */:1.);
}
vec3 tone(vec3 c){c=c*(2.51*c+0.03)/(c*(2.43*c+0.59)+0.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 a=vec4(0.,1.,57.,58.)+dot(i,vec3(1.,57.,113.));vec4 u=fract(sin(a)*43758.5453),w=fract(sin(a+113.)*43758.5453);vec4 m=mix(u,w,f.z);return mix(mix(m.x,m.y,f.x),mix(m.z,m.w,f.x),f.y);}
// the holiday balls (holiday.js): uBR turns with the ball as it rolls
vec3 snowBall(vec3 N,vec3 V){vec3 q=uBR*N;float e=0.12,h=n3(q*4.+9.)+0.45*n3(q*10.+3.);vec3 g=vec3(n3((q+vec3(e,0.,0.))*4.+9.),n3((q+vec3(0.,e,0.))*4.+9.),n3((q+vec3(0.,0.,e))*4.+9.))-n3(q*4.+9.);
  vec3 M=normalize(N-(g*uBR)*2.2);float l=0.5+0.5*dot(M,normalize(vec3(-0.35,-0.25,0.9)));vec3 b=mix(vec3(0.30,0.40,0.62),vec3(1.,1.,1.05),l*l)*(0.66+0.42*h);
  float s=n3(q*42.);b*=mix(vec3(0.34,0.42,0.6),vec3(1.),smoothstep(0.,0.6,dot(N,V)));return b*(0.95+0.25*max(dot(M,V),0.))+vec3(1.1)*smoothstep(0.93,0.98,s)*l;}
vec3 crystalBall(vec3 N,vec3 V){vec3 q=uBR*N;float rows=7.,la=acos(clamp(q.z,-1.,1.))/3.14159*rows,r=floor(la),c=max(3.,floor(14.*sin((r+0.5)/rows*3.14159))),lo=(atan(q.y,q.x)/6.28318+0.5)*c+0.5*mod(r,2.),k=floor(lo),u=fract(lo),v=fract(la),t=step(1.-v,u);
  float id=k+r*19.+t*7.3,h=fract(sin(id*91.7)*4375.85),e=min(min(min(u,1.-u),min(v,1.-v)),abs(u+v-1.)*0.7);vec3 P=normalize(N+(vec3(h,fract(h*17.3),fract(h*53.1))-0.5)*0.75);
  float hu=fract(uHT*0.07+q.z*0.22+h*0.16);vec3 col=clamp(abs(fract(vec3(hu)+vec3(0.,0.667,0.333))*6.-3.)-1.,0.,1.);col=mix(vec3(1.),col,0.72);
  float f=pow(max(dot(reflect(-V,P),normalize(vec3(0.1,0.35,0.93))),0.),7.),w=0.5+0.5*sin(uHT*(2.+5.*h)+h*40.);
  return (col*(0.16+0.55*w*h+0.35*max(dot(P,V),0.))+vec3(2.4)*f+env(reflect(-V,P))*1.2)*mix(0.22,1.,smoothstep(0.02,0.1,e));}
void main(){
  vec3 N=normalize(vN),V=normalize(uEye-vP);
  if(!gl_FrontFacing&&uMode!=4)N=-N;
  if(uMode==0&&dot(N,V)<-0.35)N=-N;  // a model whose normals point away from its visible side (Munsters' apron cards): light the side that is seen
  vec3 col;float a=1.;
  if(uMode==0){
    vec3 base=vC;float ta=1.,bL=uLO>0.&&vM.z>=0.?1.:0.;if(uTexOn){vec4 tx=texture(uTex,vUV*uUVS);if(tx.a<(uPA<0.?0.03:uPA<0.999?0.12:0.4))discard;base*=lin(tx.rgb);ta=tx.a;}
    if(bL>0.)base*=mix(0.16,1.,vLI);  // the cap of an old table's bumper, lit or dark
    if(uEmP.w>0.1&&uEmP.w<1.)base*=mix(vec3(1.),uEm,0.8);  // a cap over a bulb of one pure color takes that color
    if(uUnl<=0.)col=lightAll(vP,N,V,base,vM.x,vM.y,true)+(bL>0.?base*vLI*0.45:vC*vLI*2.2)+(uEmP.w>0.?uEm*base*pow(clamp(1.-length(vP.xy-uEmP.xy)/uEmP.w,0.,1.),1.2)*1.4*step(uEmP.z,vP.z):uEm*(base*0.6+0.4));  // a lit dome or bulb model glows
    if(uDL>0.&&uUnl<=0.)col=mix(col,base,uDL);  // "disable lighting": this much of its picture shows as it is, whatever the light
    // lamps light the parts just above them (posts, plastics, rubbers), fading with height
    if(uLO>0.){vec2 lu=vP.xy/uPF;if(lu.x>0.&&lu.x<1.&&lu.y>0.&&lu.y<1.)col+=base*texture(uLampTex,lu).rgb*uLO*exp(-max(vP.z,0.)*30.)*(0.4+0.6*max(N.z,0.));}
    if(uUnl>0.){col=base*uUnl;if(vP.z<0.004&&N.z>0.5){vec2 lu=vP.xy/uPF;if(lu.x>0.&&lu.x<1.&&lu.y>0.&&lu.y<1.)col+=texture(uLampTex,lu).rgb*(base*9.+0.35)*uLS;}}  // a part whose picture has its light painted in
    if(uOwN>0)col+=base*ownLit(vP,N);
    if(uPA<-1.){a=ta*(-1.-uPA);col=vec3(0.);}  // a painted shadow, as strong as its author made it; no lamp makes it shine
    else if(uPA<0.)a=clamp(ta*1.15,0.,1.);  // a see-through dome or bulb cover: its picture's own alpha
    else if(uPA<0.999){float F=pow(1.-max(dot(N,V),0.),3.);a=uPA+(1.-uPA)*F*0.6;}  // see-through plastic (a ramp with a clear material)
  }else if(uMode==1){
    if(uPA<0.&&texture(uTex,vUV).a<0.4)discard;  // a window onto a smaller playfield below (AC/DC)
    vec3 base=lin(texture(uTex,vUV).rgb);
    col=lightAll(vP,N,V,base,0.55,0.,true);
    // a lit insert brightens the art under it (its own colour, as in Visual Pinball) instead of painting it white
    {vec3 lt=texture(uLampTex,vUV).rgb;col+=uLO>0.?lt*(base*9.+0.35)*uLS:lt*5.*uLS;}
    if(uOwN>0)col+=base*ownLit(vP,N);
    for(int i=0;i<3;i++){if(i>=uNB)break;vec4 B=uBalls[i];
      float dd=length(vP.xy-B.xy),lift=clamp((B.z-B.w)/0.02,0.,1.);
      col*=1.-0.65*(1.-smoothstep(0.,B.w*1.25,dd))*(1.-lift);
      vec3 Rr=reflect(-V,N),oc=vP-B.xyz;float b=dot(oc,Rr),c=dot(oc,oc)-B.w*B.w,h=b*b-c;
      if(h>0.&&b<0.&&!uFlat){vec3 hp=vP+Rr*(-b-sqrt(h));vec3 bn=normalize(hp-B.xyz);
        float F=0.06+0.5*pow(1.-max(dot(N,V),0.),5.);
        col=mix(col,vec3(0.32,0.3,0.34)+env(reflect(Rr,bn))*0.8,F*2.);}
    }
  }else if(uMode==2&&uHol>0){
    col=uHol==1?snowBall(N,V):crystalBall(N,V);
  }else if(uMode==2){
    vec3 R=reflect(-V,N),c;
    if(R.z<0.){float t=-vP.z/min(R.z,-1e-4);vec2 h=vP.xy+R.xy*t;
      if(h.x>0.&&h.x<uPF.x&&h.y>-0.04&&h.y<uPF.y){vec2 uv=h/uPF;c=lin(texture(uTex,uv).rgb)*0.9*uGI+texture(uLampTex,uv).rgb*4.*uLS;
        c*=mix(0.18,1.,smoothstep(uBall.w*0.7,uBall.w*2.6,length(h-uBall.xy)));}
      else c=vec3(0.02,0.015,0.03);
      c=mix(c,env(R)*2.2,smoothstep(-0.12,0.,R.z));
    }else c=env(R)*2.2+vec3(0.05,0.05,0.06);
    for(int i=0;i<12;i++){if(i>3&&uLC[i]==vec3(0.))continue;vec3 Ld=uLP[i]-vP;vec3 L=normalize(Ld);c+=uLC[i]*pow(max(dot(R,L),0.),700.)*10./(1.+dot(Ld,Ld)*4.);}
    float F=0.62+0.38*pow(1.-max(dot(N,V),0.),5.);
    col=c*F*vec3(0.93,0.94,1.);
  }else if(uMode==3){
    vec3 base=uTexOn?lin(texture(uTex,vUV).rgb):vec3(1.);
    col=base*vC*uTint;
    float F=0.03+0.97*pow(1.-max(dot(N,V),0.),5.);col+=env(reflect(-V,N))*F*0.6;
  }else if(uMode==4){
    float d=length(vUV);a=exp(-d*d*4.5)*(1.-smoothstep(0.75,1.,d));o=vec4(tone(vC*a),0.);return;
  }else if(uMode==5){
    vec2 g=vUV*uDG.xy,cell=floor(g),f=fract(g)-0.5;
    vec3 dc=texture(uTex,(cell+0.5)/uDG.xy).rgb;float l=dc.r;
    float dotm=1.-smoothstep(0.28,0.46,length(f)),fw=max(fwidth(g.x),fwidth(g.y)),far=smoothstep(0.3,0.9,fw);
    if(far>0.){vec2 o=dFdx(g)*0.3,p=dFdy(g)*0.3;vec3 av=vec3(0.);for(int i=0;i<4;i++){vec2 q=g+(i<2?o:-o)+((i&1)==0?p:-p)-0.5,b=floor(q),h=q-b;av+=mix(mix(texelFetch(uTex,ivec2(clamp(b,vec2(0.),uDG.xy-1.)),0).rgb,texelFetch(uTex,ivec2(clamp(b+vec2(1.,0.),vec2(0.),uDG.xy-1.)),0).rgb,h.x),mix(texelFetch(uTex,ivec2(clamp(b+vec2(0.,1.),vec2(0.),uDG.xy-1.)),0).rgb,texelFetch(uTex,ivec2(clamp(b+1.,vec2(0.),uDG.xy-1.)),0).rgb,h.x),h.y);}dc=mix(dc,av*0.25,far);l=dc.r;dotm=mix(dotm,0.62,far);}  // seen from far away the dots run together, without shimmering
    col=mix(vec3(0.05,0.012,0.),vec3(1.,0.42,0.07)*2.2,l)*dotm;
    if(uDG.z>0.5)col=(vec3(0.012)+(uDG.z>1.5?dot(dc,vec3(0.3,0.6,0.1))*uTint:pow(dc,vec3(1.8)))*2.4)*dotm;  // the table's own screen, in its colours
    float F=0.03+0.97*pow(1.-max(dot(N,V),0.),5.);col+=env(reflect(-V,N))*F*0.5;
  }else if(uMode==6){
    float nv=max(dot(N,V),0.),F=0.025+0.975*pow(1.-nv,5.);
    vec3 R=reflect(-V,N);col=env(R)*1.4;
    for(int i=0;i<4;i++){vec3 L=normalize(uLP[i]-vP);col+=uLC[i]*pow(max(dot(R,L),0.),400.)*3.;}
    a=clamp(F*1.3+0.025,0.,0.5);
  }else if(uMode==12){  // a glow that brightens what is under it (multiplied with the picture so far)
    vec4 t=uTexOn?texture(uTex,vUV):vec4(1.);o=vec4(min(t.rgb*uTint*t.a*uAlpha,vec3(1.)),1.);return;
  }else if(uMode==8){  // a flasher: its picture (or plain colour) times its colour, faded by its opacity
    vec4 t=uTexOn?texture(uTex,vUV):vec4(1.);if(t.a*uAlpha<0.03)discard;o=vec4(tone(lin(t.rgb)*uTint*1.15),t.a*uAlpha);return;
  }else{
    a=texture(uTex,vUV).a*uAlpha;o=vec4(0.,0.,0.,a);return;
  }
  o=vec4(tone(col),a);
}`;
const LVS=`#version 300 es
layout(location=0) in vec3 aP;layout(location=3) in vec2 aUV;layout(location=4) in vec3 aM;
uniform float uLamp[32];out vec2 vUV;out float vI;
void main(){vUV=aUV;vI=uLamp[int(aM.z+0.5)];gl_Position=vec4(aUV*2.-1.,0.,1.);}`;
const LFS=`#version 300 es
precision highp float;in vec2 vUV;in float vI;uniform sampler2D uLit;out vec4 o;
void main(){o=vec4(pow(texture(uLit,vUV).rgb,vec3(2.2))*vI,1.);}`;
function prog(vs,fs){
  const p=gl.createProgram();
  for(const [t,s] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const sh=gl.createShader(t);gl.shaderSource(sh,s);gl.compileShader(sh);
    if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw new Error('Shader: '+gl.getShaderInfoLog(sh));gl.attachShader(p,sh)}
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error('Link: '+gl.getProgramInfoLog(p));
  const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);
  for(let i=0;i<n;i++){const nm=gl.getActiveUniform(p,i).name.replace(/\[0\]$/,'');u[nm]=gl.getUniformLocation(p,nm)}
  return {p,u};
}
// two small programs of their own for the bulk of a table with baked lighting (Twilight Zone): parts whose picture has its light painted in, and the lamps' glows. The big one above costs a headset several times as much
const SV=`#version 300 es
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec3 aC;layout(location=3) in vec2 aUV;
uniform mat4 uVP;uniform mat4 uModel;invariant gl_Position;out highp vec3 vP;out vec4 vC;out highp vec2 vUV;
void main(){vec4 wp=uModel*vec4(aP,1.);vP=wp.xyz;vC=vec4(pow(max(aC,vec3(0.)),vec3(2.2)),abs((mat3(uModel)*aN).z));vUV=aUV;gl_Position=uVP*wp;}`;
const UP=prog(SV,`#version 300 es
precision mediump float;in highp vec3 vP;in vec4 vC;in highp vec2 vUV;uniform sampler2D uTex;uniform sampler2D uLampTex;uniform bool uTexOn;uniform highp vec2 uPF;uniform float uLS;uniform sampler2D uL1;uniform sampler2D uL2;uniform int uLOn;uniform float uCut;out vec4 o;
vec3 lit(sampler2D s){vec4 t=texture(s,vUV);return t.a<0.02?vec3(0.):min(t.rgb/t.a,vec3(1.));}  // the sheet's alpha says where there is a part at all, so the edge of a piece doesn't fade into the empty space round it
vec3 tone(vec3 c){c=c*(2.51*c+0.03)/(c*(2.43*c+0.59)+0.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
void main(){vec3 base=vC.rgb;float al=1.;if(uTexOn){vec4 t=texture(uTex,vUV);if(uCut<0.){if(t.a>=0.9)discard;al=t.a<0.02?0.:t.a;}else if(t.a<uCut)discard;base*=pow(t.rgb,vec3(2.2));}
  vec3 col=base*0.78;if(vP.z<0.004&&vC.a>0.5){highp vec2 lu=vP.xy/uPF;if(lu.x>0.&&lu.x<1.&&lu.y>0.&&lu.y<1.)col+=texture(uLampTex,lu).rgb*(base*9.+0.35)*uLS;}
  col=tone(min(col,vec3(60.)))*al;if((uLOn&1)!=0)col+=(1.-col)*lit(uL1);if((uLOn&2)!=0)col+=(1.-col)*lit(uL2);o=vec4(col,al);}`);  // the glow on clear plastic or glass is as bright as on anything else (blended with its color already times its alpha)
// draws the lamps' glows onto a light sheet, laid out like the picture of the parts they shine on (lightSheets in view.js)
const SHP=prog(`#version 300 es
layout(location=0) in vec4 aT;uniform float uZ;out highp vec2 vUV;void main(){vUV=aT.zw;gl_Position=vec4(aT.xy*2.-1.,uZ,1.);}`,`#version 300 es
precision mediump float;in highp vec2 vUV;uniform sampler2D uTex;uniform vec3 uTint;uniform float uGm;out vec4 o;
vec3 tone(vec3 c){c=c*(2.51*c+0.03)/(c*(2.43*c+0.59)+0.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
void main(){vec4 t=texture(uTex,vUV);o=vec4(tone(pow(t.rgb,vec3(uGm))*uTint*1.15)*step(0.03,t.a),1.);}`);
const GP=prog(`#version 300 es
layout(location=0) in vec3 aP;layout(location=3) in vec2 aUV;uniform mat4 uVP;uniform mat4 uModel;invariant gl_Position;out highp vec2 vUV;
void main(){vUV=aUV;vec4 wp=uModel*vec4(aP,1.);gl_Position=uVP*wp;}`,`#version 300 es
precision mediump float;in highp vec2 vUV;uniform sampler2D uTex;uniform vec3 uTint;uniform float uGm;out vec4 o;
vec3 tone(vec3 c){c=c*(2.51*c+0.03)/(c*(2.43*c+0.59)+0.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
void main(){vec4 t=texture(uTex,vUV);o=vec4(tone(pow(t.rgb,vec3(uGm))*uTint*1.15),t.a)*step(0.03,t.a);}`);
const P=prog(VS,FS),LP=prog(LVS,LFS);
// The big program above does every kind of part, and a headset's chip pays for all of it at every point it paints. So each kind (mode) gets a cut-down copy of its own with the rest left out; the picture is the same.
// The settings (uniforms) belong to a program, so they are kept here (VARI.u) and handed to a copy when it is next used, only those that changed.
const OWN={n:0,p:new Float32Array(64).fill(1),c:new Float32Array(48)};  // the room lights of the editor's user (lights.js)
const VARI={on:true,m:new Map(),cur:null,tick:1,u:{},
  raw:{},
  // mode, picture on it, may the picture have holes. Kinds without holes have no "discard", so the chip can skip what is hidden behind them
  get(mode,tex,holes){if(!VARI.on||mode===5||mode===6)return VARI.full;const hol=mode===2&&!!HOL.mode,own=mode<2&&OWN.n>0,k=mode*8+(tex?1:0)+(holes?2:0)+(hol?4:0)+(own?1000:0);let v=VARI.m.get(k);if(v===undefined){v=VARI.make(mode,tex,holes,hol,own);VARI.m.set(k,v)}return v||VARI.full},
  make(mode,tex,holes,hol,own){try{const cut=(s,a,b)=>{if(!s.includes(a))throw new Error('not found: '+a);return s.replace(a,b)};
    const V=cut(VS,'uniform int uMode;','const int uMode='+mode+';');let F=cut(cut(FS,'uniform int uMode;','const int uMode='+mode+';'),'uniform bool uTexOn;','const bool uTexOn='+!!tex+';');
    if(!own)F=cut(F,'uniform int uOwN;','const int uOwN=0;');if(!hol)F=cut(F,'uniform int uHol;','const int uHol=0;');if(mode===0&&!holes)F=cut(F,'if(tx.a<(uPA<0.?0.03:uPA<0.999?0.12:0.4))discard;','');
    if(mode===8||mode===12){F=cut(cut(F,'precision highp float;','precision mediump float;'),'in vec2 vUV;','in highp vec2 vUV;');if(mode===8)F=cut(F,'lin(t.rgb)*uTint*1.15','min(lin(t.rgb)*uTint*1.15,vec3(60.))')}  /* large see-through glows: half precision is enough, and a headset does it twice as fast */
    return VARI.wrap(prog(V,F))}catch(e){console.log('small paint program '+mode+': '+e.message);return null}},
  wrap(q){return {p:q.p,at:0,l:Object.keys(q.u).filter(n=>VARI.u[n]).map(n=>({h:VARI.u[n],loc:q.u[n],t:-1}))}},
  use(v){if(VARI.cur!==v){VARI.cur=v;VARI.raw.useProgram(v.p);v.at=0}if(v.at===VARI.tick)return;v.at=VARI.tick;for(const e of v.l){const h=e.h;if(e.t===h.t||!h.f)continue;e.t=h.t;const a=h.a;if(h.mat)VARI.raw[h.f](e.loc,false,a);else if(h.arr)VARI.raw[h.f](e.loc,a);else VARI.raw[h.f](e.loc,...a)}}};
for(const n in P.u)P.u[n]=VARI.u[n]={kept:1,t:0,f:'',a:[],arr:false,mat:false};
{const same=(a,b)=>{if(a.length!==b.length)return false;for(let i=0;i<b.length;i++)if(a[i]!==b[i])return false;return true},R=VARI.raw;
  const put=(h,f,b,arr,mat)=>{if(h.f===f&&same(h.a,b))return;h.f=f;h.arr=arr;h.mat=mat;if(h.a.length===b.length)for(let i=0;i<b.length;i++)h.a[i]=b[i];else h.a=b instanceof Float32Array?b.slice():Array.from(b);h.t=++VARI.tick};
  for(const f of ['uniform1i','uniform1f','uniform2f','uniform3f','uniform4f']){const o=R[f]=gl[f].bind(gl);gl[f]=(h,...a)=>{if(h&&h.kept)put(h,f,a,false,false);else o(h,...a)}}
  for(const f of ['uniform1fv','uniform2fv','uniform3fv','uniform4fv']){const o=R[f]=gl[f].bind(gl);gl[f]=(h,a)=>{if(h&&h.kept)put(h,f,a,true,false);else o(h,a)}}
  for(const f of ['uniformMatrix4fv','uniformMatrix3fv']){const o=R[f]=gl[f].bind(gl);gl[f]=(h,t,a)=>{if(!(h&&h.kept)){o(h,t,a);return}if(t)a=[a[0],a[3],a[6],a[1],a[4],a[7],a[2],a[5],a[8]];put(h,f,a,true,true)}}
  const o=R.useProgram=gl.useProgram.bind(gl);gl.useProgram=p=>{if(p===P.p)return;VARI.cur=null;o(p)};  /* the big one is only put in place when something is drawn with it (draw in view.js) */
  {const u={},n=gl.getProgramParameter(P.p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const nm=gl.getActiveUniform(P.p,i).name.replace(/\[0\]$/,'');u[nm]=gl.getUniformLocation(P.p,nm)}VARI.full=VARI.wrap({p:P.p,u})}}

// ---------------------------------------------------------------- geometry builder
const MAT={chrome:[0.95,1],plastic:[0.62,0],rubber:[0.12,0],wood:[0.35,0],paint:[0.5,0],dark:[0.55,0.7],gloss:[0.8,0]};
class Geo{
  constructor(){this.v=[];this.ix=[]}
  V(p,n,c,uv,m,lid){this.v.push(p[0],p[1],p[2],n[0],n[1],n[2],c[0],c[1],c[2],uv?uv[0]:0,uv?uv[1]:0,m[0],m[1],lid===undefined?-1:lid);return this.v.length/14-1}
  T(a,b,c){this.ix.push(a,b,c)}
  get mark(){return this.v.length/14}
  quad(p0,p1,p2,p3,c,m,uv,lid){const n=V3.norm(V3.cross(V3.sub(p1,p0),V3.sub(p2,p0))),u=uv||[[0,0],[1,0],[1,1],[0,1]];
    const a=this.V(p0,n,c,u[0],m,lid),b=this.V(p1,n,c,u[1],m,lid),d=this.V(p2,n,c,u[2],m,lid),e=this.V(p3,n,c,u[3],m,lid);this.T(a,b,d);this.T(a,d,e)}
  box(x0,y0,z0,x1,y1,z1,c,m,lid,noBottom){const Q=(a,b,d,e)=>this.quad(a,b,d,e,c,m,null,lid);
    Q([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]);if(!noBottom)Q([x0,y1,z0],[x1,y1,z0],[x1,y0,z0],[x0,y0,z0]);
    Q([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]);Q([x1,y1,z0],[x0,y1,z0],[x0,y1,z1],[x1,y1,z1]);
    Q([x0,y1,z0],[x0,y0,z0],[x0,y0,z1],[x0,y1,z1]);Q([x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1])}
  prism(pts,z0,z1,cs,m,ct,mt,smooth,lid,lidTop){
    const n=pts.length,en=[];
    for(let i=0;i<n;i++){const p=pts[i],q=pts[(i+1)%n];en.push(V3.norm([q[1]-p[1],-(q[0]-p[0]),0]))}
    for(let i=0;i<n;i++){const p=pts[i],q=pts[(i+1)%n];
      if(smooth){const n0=V3.norm(V3.add(en[(i+n-1)%n],en[i])),n1=V3.norm(V3.add(en[i],en[(i+1)%n]));
        const a=this.V([p[0],p[1],z0],n0,cs,null,m,lid),b=this.V([q[0],q[1],z0],n1,cs,null,m,lid),c=this.V([q[0],q[1],z1],n1,cs,null,m,lid),d=this.V([p[0],p[1],z1],n0,cs,null,m,lid);this.T(a,b,c);this.T(a,c,d)}
      else this.quad([p[0],p[1],z0],[q[0],q[1],z0],[q[0],q[1],z1],[p[0],p[1],z1],cs,m,null,lid)}
    const s=this.mark;for(const p of pts)this.V([p[0],p[1],z1],[0,0,1],ct||cs,null,mt||m,lidTop===undefined?lid:lidTop);
    for(let i=1;i<n-1;i++)this.T(s,s+i,s+i+1);
  }
  wall(ax,ay,bx,by,t,z0,z1,c,m,ct){const dx=bx-ax,dy=by-ay,l=Math.hypot(dx,dy),ux=dx/l,uy=dy/l,nx=-uy*t/2,ny=ux*t/2;
    this.prism([[ax+nx,ay+ny],[ax-nx,ay-ny],[bx-nx,by-ny],[bx+nx,by+ny]].reverse(),z0,z1,c,m,ct)}
  cyl(cx,cy,z0,z1,r,seg,c,m,top,ct,mt,lid,lidTop){const pts=[];for(let i=0;i<seg;i++){const a=i/seg*Math.PI*2;pts.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r])}
    if(top)this.prism(pts,z0,z1,c,m,ct,mt,true,lid,lidTop);
    else{const n=seg;for(let i=0;i<n;i++){const p=pts[i],q=pts[(i+1)%n],n0=V3.norm([p[0]-cx,p[1]-cy,0]),n1=V3.norm([q[0]-cx,q[1]-cy,0]);
      const a=this.V([p[0],p[1],z0],n0,c,null,m,lid),b=this.V([q[0],q[1],z0],n1,c,null,m,lid),d=this.V([q[0],q[1],z1],n1,c,null,m,lid),e=this.V([p[0],p[1],z1],n0,c,null,m,lid);this.T(a,b,d);this.T(a,d,e)}}}
  // a bumper in the shape and sizes of Visual Pinball's: a skirt disc, a stem, a metal ring and a wide cut cap. r its radius, H its height, o its colors (left out: that part isn't shown), lid its lamp
  jet(x,y,z,r,H,o,lid){const g=this,at=(q,a,h)=>[x+Math.cos(a)*q*r,y+Math.sin(a)*q*r,z+h*H],T=Math.PI*2,tri=(a,b,c,C,m)=>{let n=V3.norm(V3.cross(V3.sub(b,a),V3.sub(c,a)));const s=[a,b,c].map(p=>g.V(p,n,C,null,m,lid));g.T(s[0],s[1],s[2])};
    if(o.skirt){g.cyl(x,y,z,z+0.075*H,r*1.16,32,o.skirt,MAT.plastic,true);g.cyl(x,y,z+0.075*H,z+0.11*H,r*0.86,28,o.skirt,MAT.plastic,true)}
    if(o.base){g.cyl(x,y,z,z+0.012*H,r*1.24,32,o.base,MAT.plastic,true);g.cyl(x,y,z+0.02*H,z+0.72*H,r*0.36,20,o.base,MAT.plastic,true);for(let i=0;i<6;i++){const a=(i+0.5)/6*T;g.cyl(x+Math.cos(a)*r*0.6,y+Math.sin(a)*r*0.6,z+0.02*H,z+0.72*H,r*0.085,8,o.base,MAT.plastic,false)}}
    if(o.ring){g.cyl(x,y,z+0.54*H,z+0.6*H,r*1.22,32,o.ring,MAT.chrome,false);g.ring(x,y,z+0.6*H,r*0.8,r*1.22,32,o.ring,MAT.chrome)}
    if(o.cap){const c=o.cap,n=32,m=MAT.gloss;for(let i=0;i<n;i++){const a=i/n*T,b=(i+1)/n*T;g.quad(at(1.6,a,0.68),at(1.6,b,0.68),at(1.61,b,0.735),at(1.61,a,0.735),c,m,null,lid)}
      for(let i=0;i<16;i++){const a=i/16*T,b=(i+1)/16*T,w=(a+b)/2,f=k=>k%2?[1.2,0.915]:[1.12,0.895],p=at(f(i)[0],a,f(i)[1]),q=at(f(i+1)[0],b,f(i+1)[1]),A=at(1.61,a,0.735),B=at(1.61,b,0.735),M=at(1.61,w,0.735);tri(A,M,p,c,m);tri(M,B,q,c,m);tri(M,q,p,c,m);
        const s=at(0.96,a,0.957),t=at(0.96,b,0.957);tri(p,q,t,c,m);tri(p,t,s,c,m);tri(s,t,at(0.92,b,1),c,m);tri(s,at(0.92,b,1),at(0.92,a,1),c,m);const C=c.map(v=>Math.min(1,v*0.82+0.06));tri(at(0.92,a,1),at(0.92,b,1),at(0,0,1.015),i%2?C:c,m)}}}
  ring(cx,cy,z,r0,r1,seg,c,m){for(let i=0;i<seg;i++){const a=i/seg*Math.PI*2,b=(i+1)/seg*Math.PI*2;
    this.quad([cx+Math.cos(a)*r0,cy+Math.sin(a)*r0,z],[cx+Math.cos(a)*r1,cy+Math.sin(a)*r1,z],[cx+Math.cos(b)*r1,cy+Math.sin(b)*r1,z],[cx+Math.cos(b)*r0,cy+Math.sin(b)*r0,z],c,m)}}
  sphere(r,seg,c,m){const s=this.mark;for(let j=0;j<=seg;j++){const v=j/seg*Math.PI;for(let i=0;i<=seg*2;i++){const u=i/(seg*2)*Math.PI*2;
      const n=[Math.sin(v)*Math.cos(u),Math.sin(v)*Math.sin(u),Math.cos(v)];this.V(V3.mul(n,r),n,c,[i/(seg*2),j/seg],m)}}
    const w=seg*2+1;for(let j=0;j<seg;j++)for(let i=0;i<seg*2;i++){const a=s+j*w+i;this.T(a,a+w,a+1);this.T(a+1,a+w,a+w+1)}}
  xf(start,M){const N=M;for(let i=start;i<this.mark;i++){const o=i*14,p=M4.pt(M,[this.v[o],this.v[o+1],this.v[o+2]]),n=V3.norm(M4.dir(N,[this.v[o+3],this.v[o+4],this.v[o+5]]));
    this.v[o]=p[0];this.v[o+1]=p[1];this.v[o+2]=p[2];this.v[o+3]=n[0];this.v[o+4]=n[1];this.v[o+5]=n[2]}}
  upload(dynamic){
    const vao=gl.createVertexArray();gl.bindVertexArray(vao);
    const vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(this.v),dynamic?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);
    const st=56;[[0,3,0],[1,3,12],[2,3,24],[3,2,36],[4,3,44]].forEach(([l,n,o])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,st,o)});
    let ib=null,count=this.v.length/14;
    if(this.ix.length){ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(this.ix),gl.STATIC_DRAW);count=this.ix.length}
    gl.bindVertexArray(null);return {vao,vb,ib,count};
  }
}
const KNOB_Y=-0.19;  // the middle of the plunger's knob, in front of the cabinet
function buildCabinet(){
  // cabinet (table frame)
  let g=new Geo();const zb=-0.32,zt=0.10,SK=TABLE&&TABLE.vpx&&TABLE.skin||null,CC=TABLE&&TABLE.vpx?[0.02,0.02,0.025]:C.cab;
  g.quad([0,-0.12,0],[W,-0.12,0],[W,L,0],[0,L,0],[1,1,1],MAT.gloss,[[0,-0.12/L],[1,-0.12/L],[1,1],[0,1]]);MESH.pf=g.upload();g=new Geo();
  // a table whose parts reach past its sides (wire ramps over the side walls) gets a cabinet that much wider
  const ov=TABLE&&TABLE.J&&TABLE.J.overhang||[0,0],hair=TABLE&&TABLE.vpx?0.0025:0,a=-ov[0]-hair,e=W+ov[1]+hair,Lb=L+(ov[2]>0.004?ov[2]+0.01:hair);  /* hair: many tables have side panels standing exactly on the playfield's edge; a cabinet wall on the same spot flickers through them */
   /* Lb: the back wall stands behind the table's parts that reach past the playfield's end */
  if(a<-0.001)g.box(a,-0.12,-0.004,0,(Lb+0.04),0,C.dark,MAT.paint);if(e>W+0.001)g.box(W,-0.12,-0.004,e,(Lb+0.04),0,C.dark,MAT.paint);
  const gB=TABLE&&TABLE.vpx&&TABLE.glassB>0.0985?TABLE.glassB:0.098,ztB=zt+(gB-0.098)*(Lb+0.16)/(Lb+0.13),H=y=>zt+(ztB-zt)*(y+0.12)/(Lb+0.16);  /* the cabinet's top edge and the glass slope up to the back as far as the table's tallest parts need */
  const sbox=(x0,y0,x1,y1,b0,b1,t0,t1,c,m)=>{const A=[x0,y0,b0],B=[x1,y0,b0],Cc=[x1,y1,b1],D=[x0,y1,b1],E=[x0,y0,t0],F=[x1,y0,t0],G2=[x1,y1,t1],H2=[x0,y1,t1];g.quad(E,F,G2,H2,c,m);g.quad(D,Cc,B,A,c,m);g.quad(A,B,F,E,c,m);g.quad(Cc,D,H2,G2,c,m);g.quad(B,Cc,G2,F,c,m);g.quad(D,A,E,H2,c,m)};
  sbox(a-0.032,-0.12,a,(Lb+0.04),zb,zb,zt,ztB,CC,MAT.paint);sbox(e,-0.12,e+0.032,(Lb+0.04),zb,zb,zt,ztB,CC,MAT.paint);
  g.box(a-0.032,-0.135,zb,e+0.032,-0.11,0.085,CC,MAT.paint);
  g.box(a,Lb,zb,e,(Lb+0.04),ztB,C.dark,MAT.paint);if(Lb>L)g.box(a,L,zb,e,Lb,-0.06,C.dark,MAT.paint);  /* a low floor behind the playfield's end */
  g.box(a-0.032,-0.135,zb-0.02,e+0.032,(Lb+0.04),zb,C.dark,MAT.paint);
  sbox(a-0.036,-0.12,a-0.024,(Lb+0.04),zt,ztB,zt+0.006,ztB+0.006,C.trim,MAT.chrome);sbox(e+0.024,-0.12,e+0.036,(Lb+0.04),zt,ztB,zt+0.006,ztB+0.006,C.trim,MAT.chrome);
  sbox(a-0.024,-0.12,a,(Lb+0.04),zt,ztB,zt+0.004,ztB+0.004,[0.05,0.03,0.08],MAT.paint);sbox(e,-0.12,e+0.024,(Lb+0.04),zt,ztB,zt+0.004,ztB+0.004,[0.05,0.03,0.08],MAT.paint);
  g.box(a-0.036,-0.15,0.085,e+0.036,-0.075,0.112,C.trim,MAT.chrome);
  // the area under the apron and the plunger lane floor
  if(TABLE.comet)g.box(LANEWALL_X,-0.12,-0.02,W,0.0,0.0,[0.1,0.08,0.15],MAT.paint,-1,true);
  // coin door
  const fy=-0.1355;g.box(0.17,fy-0.004,-0.27,0.35,fy,-0.07,[0.12,0.12,0.14],MAT.dark);
  for(const x of [0.215,0.305]){g.box(x-0.022,fy-0.008,-0.15,x+0.022,fy-0.004,-0.09,C.trim,MAT.chrome);g.box(x-0.014,fy-0.011,-0.139,x+0.014,fy-0.008,-0.101,[1,0.15,0.1],MAT.gloss,LAMP.coin)}
  let s=g.mark;g.cyl(0,0,0,0.012,0.011,20,[1,0.15,0.1],MAT.gloss,true,[1,0.3,0.2],MAT.gloss,LAMP.start,LAMP.start);g.xf(s,M4.mul(M4.tr(0.06,fy,0.02),M4.rx(Math.PI/2)));
  // plunger housing
  s=g.mark;g.cyl(0,0,0,0.006,0.02,24,C.trim,MAT.chrome,true);g.xf(s,M4.mul(M4.tr(PL.x,fy,0.008),M4.rx(Math.PI/2)));
  MESH.cab=g.upload();
  // the plunger: its tip where this table's ball rests, its knob always sticking out of the front (where a hand grabs it, KNOB_Y), however far apart those are
  g=new Geo();{const y1=Math.max(PL.rest-0.01,-0.1),cy=(y0,len,r,n,c,m)=>{const s=g.mark;g.cyl(0,0,0,len,r,n,c,m,true);g.xf(s,M4.mul(M4.tr(PL.x,y0,0.008),M4.rx(-Math.PI/2)))};
    cy(KNOB_Y,y1-KNOB_Y,0.0035,12,C.trim,MAT.chrome);cy(PL.rest-0.012,0.012,0.0085,16,[0.2,0.2,0.22],MAT.rubber);cy(KNOB_Y+0.008,0.012,0.0075,16,C.trim,MAT.chrome);
    const s=g.mark;g.sphere(0.0145,12,[0.9,0.15,0.15],MAT.gloss);g.xf(s,M4.tr(PL.x,KNOB_Y,0.008))}
  if(MESH.plunger){gl.deleteVertexArray(MESH.plunger.vao);gl.deleteBuffer(MESH.plunger.vb);if(MESH.plunger.ib)gl.deleteBuffer(MESH.plunger.ib)}MESH.plunger=g.upload();
  // side art (textured)
  g=new Geo();
  g.quad([a-0.0322,(Lb+0.04),zb],[a-0.0322,-0.12,zb],[a-0.0322,-0.12,zt],[a-0.0322,(Lb+0.04),ztB],[1,1,1],MAT.gloss,[[0,0],[1,0],[1,1],[0,1]]);
  g.quad([e+0.0322,-0.12,zb],[e+0.0322,(Lb+0.04),zb],[e+0.0322,(Lb+0.04),ztB],[e+0.0322,-0.12,zt],[1,1,1],MAT.gloss,[[0,0],[1,0],[1,1],[0,1]]);
  MESH.side=g.upload();
  // a table's own cabinet art (J.cab): its author's panels, stretched over ours
  for(const q of MESH.skin||[]){gl.deleteVertexArray(q.m.vao);gl.deleteBuffer(q.m.vb);if(q.m.ib)gl.deleteBuffer(q.m.ib)}MESH.skin=[];MESH.skinB=[];
  const panel=(f,at,n,list)=>{const t=f&&SK.tex[f.img];if(!t)return;const q=new Geo(),v=f.v;for(let i=0;i<v.length;i+=4)q.V(at(v[i],v[i+1]),n,[1,1,1],[v[i+2],1-v[i+3]],MAT.gloss);for(let i=0;i<v.length/4;i+=3)q.T(i,i+1,i+2);const e={m:q.upload(),t};MESH.skin.push(e);list.push(e)},LS=[];
  if(SK){const yy=t=>-0.12+t*(Lb+0.16);panel(SK.l,(s,t)=>[a-0.0326,yy(s),zb+t*(H(yy(s))-zb)],[-1,0,0],LS);panel(SK.r,(s,t)=>[e+0.0326,yy(s),zb+t*(H(yy(s))-zb)],[1,0,0],LS);panel(SK.f,(s,t)=>[a-0.032+s*(e-a+0.064),-0.1353,zb+t*(0.085-zb)],[0,-1,0],LS)}
  MESH.skinA=LS;
  // glass
  g=new Geo();{const gz=0.098+(gB-0.098)*(Lb+0.13)/(Lb+0.13);g.quad([0,-0.11,0.098],[W,-0.11,0.098],[W,Lb+0.02,gz],[0,Lb+0.02,gz],[1,1,1],[1,0])}MESH.glass=g.upload();
  // cabinet-frame parts: legs, backbox, room
  g=new Geo();
  for(const [x,y] of [[-0.02,-0.11],[W+0.02,-0.11],[-0.02,Lb+0.02],[W+0.02,Lb+0.02]]){const p=M4.pt(TL,[x,y,zb-0.02]);
    g.box(p[0]-0.022,0,p[2]-0.022,p[0]+0.022,p[1],p[2]+0.022,C.trim,MAT.chrome);
    g.cyl(0,0,0,0.02,0.018,16,C.black,MAT.rubber,true);g.xf(g.mark-16*4-16,M4.mul(M4.tr(p[0],0,p[2]),M4.rx(-Math.PI/2)))}
  const bt=M4.pt(TL,[W/2,(Lb+0.04),ztB]);const yb=bt[1]-0.03,zf=bt[2]+(TABLE&&TABLE.vpx?0.035:0.1);  // a Visual Pinball table's back-wall art stands at the very end of the playfield: the head sits behind it
  // the backglass takes the shape of its picture: nearly square (5:4) as on old machines, up to wide-screen (16:9), as most .directb2s files are now
  const bgA=clamp((TABLE&&TABLE.bgA)||1.25,1.25,1.8),hx=0.30+0.05*(bgA-1.25)/0.55,bgH=2*hx/bgA,ht=0.25+bgH+0.05,hw=hx+0.04;MESH.bb={yb,zf,top:ht,hw,hx,bgH};
  g.box(-hw,yb,zf-0.24,hw,yb+ht,zf,CC,MAT.paint);
  g.box(-hw-0.005,yb+ht-0.005,zf-0.245,hw+0.005,yb+ht+0.01,zf+0.005,C.trim,MAT.chrome);
  g.box(-0.30,yb+0.03,zf,-0.215,yb+0.21,zf+0.004,[0.05,0.05,0.06],MAT.rubber);g.box(0.215,yb+0.03,zf,0.30,yb+0.21,zf+0.004,[0.05,0.05,0.06],MAT.rubber);
  for(const x of [-0.2575,0.2575])for(let k=0;k<3;k++)g.box(x-0.03,yb+0.06+k*0.05,zf+0.004,x+0.03,yb+0.065+k*0.05,zf+0.006,C.trim,MAT.chrome);
  g.box(-hw,yb-0.06,zf-0.24,hw,yb,zf-0.08,C.dark,MAT.paint);
  if(SK){panel(SK.bl,(s,t)=>[-hw-0.0006,yb+t*ht,zf-0.24*s],[-1,0,0],MESH.skinB);panel(SK.br,(s,t)=>[hw+0.0006,yb+t*ht,zf-0.24*s],[1,0,0],MESH.skinB)}
  MESH.cabw=g.upload();
  g=new Geo();g.quad([-hx,yb+0.25,zf+0.001],[hx,yb+0.25,zf+0.001],[hx,yb+0.25+bgH,zf+0.001],[-hx,yb+0.25+bgH,zf+0.001],[1,1,1],[1,0]);MESH.bg=g.upload();
  g=new Geo();g.quad([-0.2,yb+0.07,zf+0.002],[0.2,yb+0.07,zf+0.002],[0.2,yb+0.17,zf+0.002],[-0.2,yb+0.17,zf+0.002],[1,1,1],[1,0]);MESH.dmd=g.upload();
  // floor shadow
  g=new Geo();g.quad([-W/2-0.24,0.002,0.2],[W/2+0.24,0.002,0.2],[W/2+0.24,0.002,-L-0.42],[-W/2-0.24,0.002,-L-0.42],[1,1,1],[0,0]);MESH.shadow=g.upload();
}
function hullOf(pts){pts=pts.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
  const lo=[],up=[];for(const p of pts){while(lo.length>=2&&cr(lo[lo.length-2],lo[lo.length-1],p)<=0)lo.pop();lo.push(p)}
  for(let i=pts.length-1;i>=0;i--){const p=pts[i];while(up.length>=2&&cr(up[up.length-2],up[up.length-1],p)<=0)up.pop();up.push(p)}
  up.pop();lo.pop();return lo.concat(up)}
function flipOutline(r1,r2,len,n){const p=[];for(let i=0;i<n;i++){const a=i/n*Math.PI*2;p.push([Math.cos(a)*r1,Math.sin(a)*r1]);p.push([len+Math.cos(a)*r2,Math.sin(a)*r2])}return hullOf(p)}
function offsetTri(t,d){const c=[(t[0][0]+t[1][0]+t[2][0])/3,(t[0][1]+t[1][1]+t[2][1])/3];return t.map(p=>{const v=[p[0]-c[0],p[1]-c[1]],l=Math.hypot(v[0],v[1]);return [p[0]+v[0]/l*d,p[1]+v[1]/l*d]})}
function ccw(p){let a=0;for(let i=0;i<p.length;i++){const q=p[i],r=p[(i+1)%p.length];a+=q[0]*r[1]-r[0]*q[1]}return a>0?p:p.slice().reverse()}

