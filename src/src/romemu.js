// ---------------------------------------------------------------- pinball machine emulator: Williams / Bally WPC (1990-1995, dot matrix)
// Runs the program out of a real machine's ROM chips, which the player supplies: no ROM comes with the game. Written for VisualPinballJS.
// How the boards work was learned from WPC-Emu by neophob (Apache License 2.0), PinMAME (its WPC board, HC-55516 and sound board files, BSD-3-Clause)
// and the FreeWPC project's hardware notes (their license notices are at the end of this file). The processor and the FM chip are our own, written from the chips' manuals.
const ROMEMU_SRC=()=>{
  // ---- Motorola 6809. rd(address) and wr(address,value) are the board's memory; run() does one instruction and returns its clock cycles
  const CY0=[6,2,2,6,6,2,6,6,6,6,6,2,6,6,3,6, 2,2,2,4,2,2,5,9,2,2,3,2,3,2,8,6, 3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3, 4,4,4,4,5,5,5,5,2,5,3,6,20,11,2,19,
    2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2, 2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2, 6,2,2,6,6,2,6,6,6,6,6,2,6,6,3,6, 7,2,2,7,7,2,7,7,7,7,7,2,7,7,4,7,
    2,2,2,4,2,2,2,2,2,2,2,2,4,7,3,2, 4,4,4,6,4,4,4,4,4,4,4,4,6,7,5,5, 4,4,4,6,4,4,4,4,4,4,4,4,6,7,5,5, 5,5,5,7,5,5,5,5,5,5,5,5,7,8,6,6,
    2,2,2,4,2,2,2,2,2,2,2,2,3,2,3,2, 4,4,4,6,4,4,4,4,4,4,4,4,5,5,5,5, 4,4,4,6,4,4,4,4,4,4,4,4,5,5,5,5, 5,5,5,7,5,5,5,5,5,5,5,5,6,6,6,6];
  function cpu6809(rd,wr){
    let A=0,B=0,X=0,Y=0,U=0,S=0,PC=0,DP=0,cy=0,wait=0;  // wait: 1 SYNC, 2 CWAI
    let cE=0,cF=1,cH=0,cI=1,cN=0,cZ=0,cV=0,cC=0;
    const c={irq:0,firq:0,nmi:0,holdFirq:false};
    const r16=a=>rd(a)<<8|rd(a+1&0xffff),w16=(a,v)=>{wr(a,v>>8&255);wr(a+1&0xffff,v&255)};
    const f8=()=>{const v=rd(PC);PC=PC+1&0xffff;return v},f16=()=>{const v=rd(PC)<<8|rd(PC+1&0xffff);PC=PC+2&0xffff;return v};
    const getCC=()=>cE<<7|cF<<6|cH<<5|cI<<4|cN<<3|cZ<<2|cV<<1|cC,setCC=v=>{cE=v>>7&1;cF=v>>6&1;cH=v>>5&1;cI=v>>4&1;cN=v>>3&1;cZ=v>>2&1;cV=v>>1&1;cC=v&1};
    const psh=(s,v)=>{s=s-1&0xffff;wr(s,v&255);return s};
    const nz8=v=>{cN=v>>7&1;cZ=v===0?1:0;cV=0;return v},nz16=v=>{cN=v>>15&1;cZ=v===0?1:0;cV=0;return v};
    const add=(a,b,k)=>{const t=a+b+k,r=t&255;cH=(a^b^r)>>4&1;cC=t>>8&1;cV=(a^r)&(b^r)&128?1:0;cN=r>>7;cZ=r===0?1:0;return r},
      sub=(a,b,k)=>{const t=a-b-k,r=t&255;cC=t<0?1:0;cV=(a^b)&(a^r)&128?1:0;cN=r>>7;cZ=r===0?1:0;return r},
      add16=(a,b)=>{const t=a+b,r=t&0xffff;cC=t>>16&1;cV=(a^r)&(b^r)&0x8000?1:0;cN=r>>15;cZ=r===0?1:0;return r},
      sub16=(a,b)=>{const t=a-b,r=t&0xffff;cC=t<0?1:0;cV=(a^b)&(a^r)&0x8000?1:0;cN=r>>15;cZ=r===0?1:0;return r};
    const s8=v=>v<<24>>24;
    function idx(){const p=f8(),q=p>>5&3;let r=q===0?X:q===1?Y:q===2?U:S,ea=0;const put=v=>{v&=0xffff;if(q===0)X=v;else if(q===1)Y=v;else if(q===2)U=v;else S=v};
      if(!(p&0x80)){cy+=1;return r+((p&31)<<27>>27)&0xffff}
      switch(p&15){case 0:ea=r;put(r+1);cy+=2;break;case 1:ea=r;put(r+2);cy+=3;break;case 2:ea=r-1;put(ea);cy+=2;break;case 3:ea=r-2;put(ea);cy+=3;break;case 4:ea=r;break;case 5:ea=r+s8(B);cy+=1;break;case 6:ea=r+s8(A);cy+=1;break;
        case 8:ea=r+s8(f8());cy+=1;break;case 9:ea=r+f16();cy+=4;break;case 11:ea=r+(A<<8|B);cy+=4;break;case 12:{const o=s8(f8());ea=PC+o;cy+=1;break}case 13:{const o=f16();ea=PC+o;cy+=5;break}case 15:ea=f16();cy+=2;break;default:ea=r}
      ea&=0xffff;if(p&16){ea=r16(ea);cy+=3}return ea}
    const cond=n=>{switch(n){case 0:return true;case 1:return false;case 2:return !(cC|cZ);case 3:return !!(cC|cZ);case 4:return !cC;case 5:return !!cC;case 6:return !cZ;case 7:return !!cZ;case 8:return !cV;case 9:return !!cV;case 10:return !cN;case 11:return !!cN;case 12:return cN===cV;case 13:return cN!==cV;case 14:return !cZ&&cN===cV;default:return !!cZ||cN!==cV}};
    function rmw(op,v){let r;switch(op){case 0:case 1:r=-v&255;cC=v?1:0;cV=v===128?1:0;cN=r>>7;cZ=r?0:1;return r;case 3:case 2:r=~v&255;nz8(r);cC=1;return r;case 4:cC=v&1;r=v>>1;cN=0;cZ=r?0:1;return r;case 6:r=v>>1|cC<<7;cC=v&1;cN=r>>7;cZ=r?0:1;return r;case 7:cC=v&1;r=v>>1|v&128;cN=r>>7;cZ=r?0:1;return r;
      case 8:cC=v>>7;r=v<<1&255;cV=(v^v<<1)>>7&1;cN=r>>7;cZ=r?0:1;return r;case 9:r=(v<<1|cC)&255;cV=(v^v<<1)>>7&1;cC=v>>7;cN=r>>7;cZ=r?0:1;return r;case 10:case 11:r=v-1&255;cV=v===128?1:0;cN=r>>7;cZ=r?0:1;return r;case 12:r=v+1&255;cV=v===127?1:0;cN=r>>7;cZ=r?0:1;return r;case 13:nz8(v);return v;case 15:cN=0;cZ=1;cV=0;cC=0;return 0}return v}
    const pshAll=()=>{S=psh(psh(S,PC),PC>>8);S=psh(psh(S,U),U>>8);S=psh(psh(S,Y),Y>>8);S=psh(psh(S,X),X>>8);S=psh(S,DP);S=psh(S,B);S=psh(S,A);cE=1;S=psh(S,getCC())};
    const rget=n=>{switch(n){case 0:return A<<8|B;case 1:return X;case 2:return Y;case 3:return U;case 4:return S;case 5:return PC;case 8:return A;case 9:return B;case 10:return getCC();case 11:return DP}return 0xffff},
      rset=(n,v)=>{switch(n){case 0:A=v>>8&255;B=v&255;break;case 1:X=v&0xffff;break;case 2:Y=v&0xffff;break;case 3:U=v&0xffff;break;case 4:S=v&0xffff;break;case 5:PC=v&0xffff;break;case 8:A=v&255;break;case 9:B=v&255;break;case 10:setCC(v);break;case 11:DP=v&255}};
    function pushm(st,m,o){let s=st;if(m&128){s=psh(psh(s,PC),PC>>8);cy+=2}if(m&64){s=psh(psh(s,o),o>>8);cy+=2}if(m&32){s=psh(psh(s,Y),Y>>8);cy+=2}if(m&16){s=psh(psh(s,X),X>>8);cy+=2}if(m&8){s=psh(s,DP);cy++}if(m&4){s=psh(s,B);cy++}if(m&2){s=psh(s,A);cy++}if(m&1){s=psh(s,getCC());cy++}return s}
    function pullm(s,m,isS){const p8=()=>{const v=rd(s);s=s+1&0xffff;cy++;return v},p16=()=>{const v=rd(s)<<8|rd(s+1&0xffff);s=s+2&0xffff;cy+=2;return v};let o=-1;if(m&1)setCC(p8());if(m&2)A=p8();if(m&4)B=p8();if(m&8)DP=p8();if(m&16)X=p16();if(m&32)Y=p16();if(m&64)o=p16();if(m&128)PC=p16();if(isS){S=s;if(o>=0)U=o}else{U=s;if(o>=0)S=o}}
    function intr(vec,full,f,i){if(wait===2){}else if(full)pshAll();else{S=psh(psh(S,PC),PC>>8);cE=0;S=psh(S,getCC())}wait=0;if(f)cF=1;if(i)cI=1;PC=r16(vec);cy+=full?19:10}
    // the 8-bit and 16-bit group 0x80-0xFF: m is the operand's address, or -1 when it stands in the code itself
    function alu(op,ea){const lo=op&15,b=op>=0xc0;if(lo===3||lo>=12){
        switch(op&0x4f){case 0x03:{const v=r16(ea),r=sub16(A<<8|B,v);A=r>>8;B=r&255;return}case 0x0c:sub16(X,r16(ea));return;case 0x0e:X=nz16(r16(ea));return;case 0x0f:nz16(X);w16(ea,X);return;case 0x43:{const r=add16(A<<8|B,r16(ea));A=r>>8;B=r&255;return}case 0x4c:{const v=nz16(r16(ea));A=v>>8;B=v&255;return}case 0x4d:nz16(A<<8|B);wr(ea,A);wr(ea+1&0xffff,B);return;case 0x4e:U=nz16(r16(ea));return;case 0x4f:nz16(U);w16(ea,U);return}return}
      let r=b?B:A;if(lo===7){nz8(r);wr(ea,r);return}const v=rd(ea);switch(lo){case 0:r=sub(r,v,0);break;case 1:sub(r,v,0);return;case 2:r=sub(r,v,cC);break;case 4:r=nz8(r&v);break;case 5:nz8(r&v);return;case 6:r=nz8(v);break;case 8:r=nz8(r^v);break;case 9:r=add(r,v,cC);break;case 10:r=nz8(r|v);break;case 11:r=add(r,v,0)}if(b)B=r;else A=r}
    c.run=()=>{cy=0;
      if(c.nmi){c.nmi=0;intr(0xfffc,true,1,1);return cy}
      if(c.firq){if(wait===1)wait=0;if(!cF){if(c.holdFirq)c.firq=0;intr(0xfff6,false,1,1);return cy}}
      if(c.irq){if(wait===1)wait=0;if(!cI){if(c.holdIrq)c.irq=0;intr(0xfff8,true,0,1);return cy}}
      if(wait)return 4;
      const op=f8();cy=CY0[op];
      if(op>=0x80){const m=op>>4&3;if(op===0x8d){const o=s8(f8());S=psh(psh(S,PC),PC>>8);PC=PC+o&0xffff;return cy}let ea;if(m===0){ea=PC;const lo=op&15;PC=PC+(lo===3||lo===12||lo===14?2:1)&0xffff}else ea=m===1?DP<<8|f8():m===2?idx():f16();if((op&0x4f)===0x0d){S=psh(psh(S,PC),PC>>8);PC=ea;return cy}alu(op,ea);return cy}
      const hi=op>>4;
      if(hi===2){const o=s8(f8());if(cond(op&15))PC=PC+o&0xffff;return cy}
      if(hi===4){A=rmw(op&15,A);return cy}if(hi===5){B=rmw(op&15,B);return cy}
      if(hi===0||hi===6||hi===7){const ea=hi===0?DP<<8|f8():hi===6?idx():f16(),lo=op&15;if(lo===14){PC=ea;return cy}const v=lo===15?0:rd(ea),r=rmw(lo,v);if(lo!==13)wr(ea,r);return cy}
      switch(op){
        case 0x12:break;case 0x13:wait=1;break;case 0x16:{const o=f16();PC=PC+o&0xffff;break}case 0x17:{const o=f16();S=psh(psh(S,PC),PC>>8);PC=PC+o&0xffff;break}
        case 0x19:{let a=0;const h=A&0xf0,l=A&15;if(l>9||cH)a|=6;if(h>0x80&&l>9)a|=0x60;if(h>0x90||cC)a|=0x60;const t=A+a;if(t&0x100)cC=1;A=t&255;cN=A>>7;cZ=A?0:1;cV=0;break}
        case 0x1a:setCC(getCC()|f8());break;case 0x1c:setCC(getCC()&f8());break;case 0x1d:A=B&128?255:0;{const d=A<<8|B;cN=d>>15;cZ=d?0:1}break;
        case 0x1e:{const p=f8(),a=rget(p>>4),b=rget(p&15);rset(p>>4,(p&15)>7&&(p>>4)<8?0xff00|b:b);rset(p&15,(p>>4)>7&&(p&15)<8?0xff00|a:a);break}case 0x1f:{const p=f8(),a=rget(p>>4);rset(p&15,(p>>4)>7&&(p&15)<8?0xff00|a:a);break}
        case 0x30:X=idx();cZ=X?0:1;break;case 0x31:Y=idx();cZ=Y?0:1;break;case 0x32:S=idx();break;case 0x33:U=idx();break;
        case 0x34:S=pushm(S,f8(),U);break;case 0x35:pullm(S,f8(),true);break;case 0x36:U=pushm(U,f8(),S);break;case 0x37:pullm(U,f8(),false);break;
        case 0x39:PC=r16(S);S=S+2&0xffff;break;case 0x3a:X=X+B&0xffff;break;case 0x3b:setCC(rd(S));S=S+1&0xffff;if(cE){cy=15;A=rd(S);B=rd(S+1&0xffff);DP=rd(S+2&0xffff);X=r16(S+3&0xffff);Y=r16(S+5&0xffff);U=r16(S+7&0xffff);S=S+9&0xffff}PC=r16(S);S=S+2&0xffff;break;
        case 0x3c:setCC(getCC()&f8());pshAll();wait=2;break;case 0x3d:{const d=A*B;A=d>>8;B=d&255;cZ=d?0:1;cC=B>>7;break}case 0x3f:pshAll();cF=cI=1;PC=r16(0xfffa);break;
        case 0x10:{const o2=f8();if((o2&0xf0)===0x20){const o=f16();cy=5;if(cond(o2&15)){PC=PC+o&0xffff;cy=6}break}if(o2===0x3f){pshAll();cy=20;PC=r16(0xfff4);break}
          const m=o2>>4&3;let ea;cy=m===0?(((o2&15)===14)?4:5):(o2&15)===14||(o2&15)===15?(m===3?7:6):(m===3?8:7);if(m===0){ea=PC;PC=PC+2&0xffff}else ea=m===1?DP<<8|f8():m===2?idx():f16();
          switch(o2&0x4f){case 0x03:sub16(A<<8|B,r16(ea));break;case 0x0c:sub16(Y,r16(ea));break;case 0x0e:Y=nz16(r16(ea));break;case 0x0f:nz16(Y);w16(ea,Y);break;case 0x4e:S=nz16(r16(ea));break;case 0x4f:nz16(S);w16(ea,S)}break}
        case 0x11:{const o2=f8();if(o2===0x3f){pshAll();cy=20;PC=r16(0xfff2);break}const m=o2>>4&3;let ea;cy=m===0?5:m===3?8:7;if(m===0){ea=PC;PC=PC+2&0xffff}else ea=m===1?DP<<8|f8():m===2?idx():f16();if((o2&0x4f)===3)sub16(U,r16(ea));else if((o2&0x4f)===12)sub16(S,r16(ea));break}
      }
      return cy};
    c.reset=()=>{DP=0;cF=cI=1;wait=0;c.irq=c.firq=c.nmi=0;PC=r16(0xfffe)};
    c.regs=()=>({A,B,X,Y,U,S,PC,DP,CC:getCC()});return c}

  // ---- the security chip of the WPC-S and WPC-95 boards: it reads the switches for the game and answers with numbers made from the machine's model number
  function pic(model){const g=(model+' 123456 12345 123').split('').map(c=>c===' '?-16:c.charCodeAt(0)-48),s=new Uint8Array(16),k=new Uint8Array(3);s[10]=0x12;s[2]=0x34;
    let t=100*g[1]+10*g[8]+g[5]+5*s[10];t=t*0x1bcd+0x1f3f0;s[1]=t>>16;s[11]=t>>8;s[9]=t;t=10000*g[2]+1000*g[18]+100*g[0]+10*g[9]+g[7]+2*s[10]+s[2];t=t*0x107f+0x71e259;s[7]=t/16777216;s[12]=t>>16;s[0]=t>>8;s[8]=t;t=1000*g[19]+100*g[4]+10*g[6]+g[17]+s[2];t=t*0x245+0x3d74;s[3]=t>>16;s[14]=t>>8;s[6]=t;
    t=10000*(9-g[15])+1000*(9-g[14])+100*(9-g[13])+10*(9-g[12])+(9-g[11]);s[15]=t>>8;s[4]=t;const o=s.slice();let last=0xff,cnt=0x20,scr=0xa5,unl=0;void k;
    return {reset(){s.set(o);last=0xff;cnt=0x20;unl=0},w(d){last=d;if(unl>0){unl--;return}if(d===0){scr=0xa5;s[5]=s[0]^s[15];s[13]=s[2]^s[12];cnt=0x20}else if(d===0x20)unl=3;else if(d===0x0d)cnt=cnt-1&0x1f},
      r(sw){if(last===0x0d)return cnt;if(last>=0x16&&last<=0x1f)return sw[last-0x15];if((last&0xf0)===0x70){const v=s[last&15];scr=(scr>>4|last<<4)&255;s[5]=(s[5]^scr)+s[13];s[13]=s[13]+scr^s[5];return v}return 0}}}

  // ---- the game board. rom: the game program (128 KB to 1 MB). opt: pic (model number when the machine has the security chip), wpc95, snd (the sound chips' ROMs)
  function wpc(rom,opt){opt=opt||{};const ram=new Uint8Array(0x4000),io=new Uint8Array(256),dmd=new Uint8Array(0x2000),sw=new Uint8Array(13),inv=opt.inv||[],pages=[0,0,0,0,0,0],mask=(rom.length>>14)-1,sys=rom.length-0x8000,PIC=opt.pic?pic(opt.pic):null;
    let bank=0,prot=0,row=0,dmdF=0,hiF=0,hiT=0,zc=0,tIrq=0,tRow=0,tZc=0,tSm=0,cyc=0,snd=null;
    const m={ram,sw,dmd,sol:0,sol2:0,lamps:new Uint8Array(8),gi:null,frames:[new Uint8Array(512),new Uint8Array(512),new Uint8Array(512)],fr:0,frameNo:0,led:0,resets:0,irqs:0,firqs:0},solA=[0,0,0,0],sol2A=[0,0,0,0],lampA=new Uint8Array(8),lampB=new Uint8Array(8);const giT=new Int32Array(5).fill(-1);m.gi=new Uint8Array(5);const segA=opt.alpha?new Uint16Array(32):null;if(segA)m.seg=new Uint16Array(32);let sgN=0;let sNow=0,s2Now=0,sOr=0,s2Or=0,smN=0;
    // sw is the state of the switch wires; a light-beam switch (inv) is on when nothing is in it. setSw and getSw turn that round, as scripts expect
    for(let i=0;i<13;i++)sw[i]=inv[i]||0;sw[2]|=8;  // switch 24 is always closed
    const upd=()=>{if(dmdF|hiF){cpu.firq=1}else cpu.firq=0},setSol=()=>{sNow=(io[0xe1]|io[0xe3]<<8|io[0xe2]<<16|(io[0xe0]&15)<<24)>>>0;sOr=(sOr|sNow)>>>0;s2Or|=(io[0xe0]>>4)<<12},
      lampW=()=>{const c=io[0xe5],r=io[0xe4];if(c&&r)for(let i=0;i<8;i++)if(c>>i&1)lampA[i]|=r};
    function rdIO(a){const o=a&255;if(a<0x3c00){const p=(a-0x3000)>>9;return dmd[pages[p]*512+(a&511)]}if(a<0x3fb0)return ram[a];
      switch(o){case 0xb8:case 0xb9:case 0xba:case 0xbb:case 0xbc:case 0xbe:return 0;case 0xbd:return dmdF?0x80:0;case 0xd4:return opt.wpc95?io[o]:~sw[11]&255;case 0xef:return opt.wpc95?~sw[11]&255:io[o];case 0xc0:return 0;
        case 0xdc:return snd?snd.read():0;case 0xdd:return snd?snd.ready():0;case 0xe7:return opt.dip||0;case 0xe8:return sw[0];
        case 0xe9:{if(opt.col9&&io[0xeb]&0x80)return sw[12];if(PIC)return PIC.r(sw);const c=io[0xea];let v=0;for(let i=0;i<8;i++)if(c>>i&1)v|=sw[i+1];return v}
        case 0xf4:return io[0xf4]+(io[0xf5]+(io[0xf6]>>3)>>8)&255;case 0xf5:return io[0xf5]+(io[0xf6]>>3)&255;case 0xf6:case 0xf7:return 1<<(io[o]&7);case 0xf8:return hiF?0x80:0;
        case 0xfa:{const d=new Date(),q=[d.getFullYear()>>8,d.getFullYear()&255,d.getMonth()+1,d.getDate(),d.getDay()+1,0,1];let s=0xffff;q.forEach((v,i)=>{ram[0x1800+i]=v;s-=v});ram[0x1807]=s>>8&255;ram[0x1808]=s&255;return d.getHours()}case 0xfb:return new Date().getMinutes();
        case 0xff:{const v=zc<<7|io[o]&0x7f;zc=0;return v}}return io[o]}
    function wrIO(a,v){if(a<0x3c00){dmd[pages[(a-0x3000)>>9]*512+(a&511)]=v;return}if(a<0x3fb0){ram[a]=v;return}const o=a&255;
      switch(o){case 0xb9:pages[0]=v&15;break;case 0xb8:pages[1]=v&15;break;case 0xbb:pages[2]=v&15;break;case 0xba:pages[3]=v&15;break;case 0xbe:pages[4]=v&15;break;case 0xbc:pages[5]=v&15;break;case 0xbd:if(dmdF){dmdF=0;upd()}break;
        case 0xd4:if(!opt.wpc95){s2Now=~v&255;s2Or|=s2Now}break;case 0xdc:if(snd)snd.write(v);break;case 0xdd:if(snd)snd.reset();break;
        /* the letter displays: a place (0-15) in EB, then the lit segments of the upper row (EC, ED) and the lower one (EE, EF); period and comma sit the other way round than on Data East's */
        case 0xec:case 0xed:case 0xee:case 0xef:if(segA){const i=(io[0xeb]&15)+(o>=0xee?16:0);segA[i]|=o&1?(v&127)<<8|(v&128):(v&127)|(v&128)<<8;break}if(o===0xee&&opt.wpc95){s2Now=v;s2Or|=v}break;
        case 0xe0:case 0xe1:case 0xe2:case 0xe3:io[o]=v;setSol();return;case 0xe4:case 0xe5:io[o]=v;lampW();return;case 0xe6:if(opt.wpc95)v|=0x18;for(let i=0;i<5;i++)if(v>>i&1&&giT[i]<0)giT[i]=tZc;break;case 0xea:if(PIC)PIC.w(v);break;case 0xf2:m.led^=v&128;break;
        case 0xf8:if(hiF){hiF=0;upd()}hiT=v?Math.round(v*2e6/32768):0;break;case 0xfc:bank=(v&mask)<<14;break;case 0xfe:if(io[0xfd]===0xb4)prot=([0,8,4,12,2,10,6,14,1,9,5,13,3,11,7,15][v&15]+(v&0xf0)+0x10<<8)&0xffff;break;case 0xff:if(v&0x80)cpu.irq=0;break}
      io[o]=v}
    const rd=a=>a>=0x8000?rom[sys+a-0x8000]:a>=0x4000?rom[bank+a-0x4000]:a<0x3000?ram[a]:rdIO(a),wr=(a,v)=>{if(a<0x3000){if(io[0xfd]===0xb4||(a&prot)!==prot||!prot)ram[a]=v}else if(a<0x4000)wrIO(a,v)};
    const cpu=cpu6809(rd,wr);cpu.holdIrq=cpu.holdFirq=true;
    function hsync(){row=row+1&31;if(row===0){const p=(io[0xbf]&15)*512;m.fr=(m.fr+1)%3;m.frames[m.fr].set(dmd.subarray(p,p+512));m.frameNo++}if(row===io[0xbd]&&!dmdF){dmdF=1;m.firqs++;upd()}}
    // outputs are gathered over a few hundredths of a second: the program drives coils and lamps in short pulses
    function smooth(){smN=smN+1&3;solA[smN]=(sOr|sNow)>>>0;sol2A[smN]=s2Or|s2Now|(io[0xe0]>>4)<<12;sOr=0;s2Or=0;  /* bits 12-15: the four extra coils of the later boards, 37-40, which scripts also know as 41-44 */
      m.sol=(solA[0]|solA[1]|solA[2]|solA[3])>>>0;m.sol2=sol2A[0]|sol2A[1]|sol2A[2]|sol2A[3];if(smN&1){for(let i=0;i<8;i++){m.lamps[i]=lampA[i]|lampB[i];lampB[i]=lampA[i];lampA[i]=0}}}
    m.run=n=>{const end=cyc+n;while(cyc<end){const k=cpu.run();cyc+=k;if((tIrq+=k)>=2048){tIrq-=2048;if(io[0xff]&0x14){cpu.irq=1;m.irqs++}}if((tRow+=k)>=512){tRow-=512;hsync()}if((tZc+=k)>=16667){tZc-=16667;zc=1;for(let i=0;i<5;i++){m.gi[i]=giT[i]<0?0:Math.min(8,Math.max(0,Math.round(8*(1-giT[i]/16667))));giT[i]=io[0xe6]>>i&1?0:-1}}if(hiT>0&&(hiT-=k)<=0){hiF=1;upd()}if((tSm+=k)>=16667){tSm-=16667;smooth();if(segA&&++sgN&1){let c=0;for(let i=0;i<32;i++){if(m.seg[i]!==segA[i]){m.seg[i]=segA[i];c=1}segA[i]=0}if(c)m.frameNo++}}if(snd)snd.sync(k)}};
    m.reset=()=>{io.fill(0);bank=0;io[0xbd]=0xff;prot=0;dmdF=hiF=0;hiT=0;if(PIC)PIC.reset();cpu.reset();if(snd)snd.reset()};
    m.setSw=(n,on)=>{const c=Math.floor(n/10),b=n%10-1;if(c<0||c>12||b<0||b>7)return;if(!!on!==!!((inv[c]||0)>>b&1))sw[c]|=1<<b;else sw[c]&=~(1<<b);sw[2]|=8};m.getSw=n=>{const c=Math.floor(n/10),b=n%10-1;return !!((sw[c]^(inv[c]||0))>>b&1)};
    // the picture: each dot's brightness 0-3, from the last three frames the board showed
    m.pixels=out=>{const [a,b,c]=m.frames;for(let i=0;i<512;i++)for(let k=0;k<8;k++)out[i*8+k]=(a[i]>>k&1)+(b[i]>>k&1)+(c[i]>>k&1);return out};
    m.cpu=cpu;m.io=io;m.setSound=s=>{snd=s;m.snd=s};return m}

  // ---- Yamaha YM2151, the FM music chip: 8 voices of 4 operators each. step() makes one sample (clock/64 = 55930 a second) into out[0], out[1]
  const SINE=new Uint16Array(256),EXPT=new Uint16Array(256);for(let i=0;i<256;i++){SINE[i]=Math.round(-Math.log2(Math.sin((i+0.5)*Math.PI/512))*256);EXPT[i]=Math.round(Math.pow(2,-(i+1)/256)*2048)<<2}
  const DT1=[[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,1,1,1,1,1,1,1,1,2,2,2,2,2,3,3,3,4,4,4,5,5,6,6,7,8,8,8,8],[1,1,1,1,2,2,2,2,2,3,3,3,4,4,4,5,5,6,6,7,8,8,9,10,11,12,13,14,16,16,16,16],[2,2,2,2,2,3,3,3,4,4,4,5,5,6,6,7,8,8,9,10,11,12,13,14,16,17,19,20,22,22,22,22]],DT2=[0,384,500,608];
  const EGT=['01010101','01011101','01110111','01111111','11111111','11121112','12121212','12221222'].map(t=>[...t].map(Number));
  function ym2151(irq){const reg=new Uint8Array(256),out=new Int32Array(2);
    // operators in the chip's register order: slot = group*8+voice, groups M1 M2 C1 C2
    const ph=new Uint32Array(32),inc=new Uint32Array(32),att=new Int32Array(32).fill(1023),st=new Uint8Array(32).fill(4),key=new Uint8Array(32),tl=new Int32Array(32),rate=[0,0,0,0,0].map(()=>new Uint8Array(32)),sl=new Int32Array(32),fb0=new Int32Array(8),fb1=new Int32Array(8);
    let egc=0,eg3=0,lfo=0,lfoAm=0,lfoPm=0,amd=0,pmd=0,noise=1,nT=0,nBit=0,tA=0,tB=0,stat=0,addr=0,late=-1,lfoN=0;
    const setPitch=ch=>{const kc=reg[0x28+ch]&127,kf=reg[0x30+ch]>>2,pms=reg[0x38+ch]>>4&7;let pm=0;if(pms&&lfoPm)pm=pms<6?lfoPm>>(6-pms):lfoPm<<(pms-5);
      for(let g=0;g<4;g++){const o=g*8+ch,dt2=DT2[reg[0xc0+o]>>6],n=(kc>>4)*12+(kc&15)-(kc>>2&3);const pt=n*64+kf+dt2+pm,hz=440*Math.pow(2,(pt/64-56)/12);let v=Math.round(hz/55930.39*1048576);const code=Math.min(31,kc>>2),d=reg[0x40+o]>>4&7,dt=DT1[d&3][code];v+=d&4?-dt:dt;const mul=reg[0x40+o]&15;inc[o]=(mul?v*mul:v>>1)>>>0}},
      setRate=o=>{const ch=o&7,ks=(reg[0x28+ch]&127)>>2>>(3-(reg[0x80+o]>>6)),f=x=>x?Math.min(63,x*2+ks):0;rate[0][o]=f(reg[0x80+o]&31);rate[1][o]=f(reg[0xa0+o]&31);rate[2][o]=f(reg[0xc0+o]&31);rate[3][o]=Math.min(63,(reg[0xe0+o]&15)*4+2+ks);const d=reg[0xe0+o]>>4;sl[o]=(d===15?31:d)<<5},
      keyOn=o=>{ph[o]=0;st[o]=0;if(rate[0][o]>=62)att[o]=0},setKey=(o,b)=>{if(b&&!key[o]){key[o]=1;keyOn(o)}else if(!b&&key[o]){key[o]=0;if(st[o]<3)st[o]=3}},
      chkIrq=()=>irq((stat&1&&reg[0x14]&4)||(stat&2&&reg[0x14]&8)?1:0);
    function write(a,v){if(a===0x14&&v===0x15){late=1;return}put(a,v)}  // the real chip needs a moment here, and the sound program counts on it
    function put(a,v){const was=reg[a];reg[a]=v;
      if(a===8){const c=v&7;setKey(c,v&8);setKey(16+c,v&16);setKey(8+c,v&32);setKey(24+c,v&64)}
      else if(a===0x14){if(v&16)stat&=~1;if(v&32)stat&=~2;if(v&1&&!(was&1))tA=0;if(v&2&&!(was&2))tB=0;chkIrq()}
      else if(a===0x19){if(v&128)pmd=v&127;else amd=v&127}else if(a>=0x28&&a<0x40){setPitch(a&7);if(a<0x30)for(let g=0;g<4;g++)setRate(g*8+(a&7))}else if(a>=0x40&&a<0x60)setPitch(a&7);else if(a>=0x60&&a<0x80)tl[a&31]=(v&127)<<3;else if(a>=0x80){setRate(a&31);if(a>=0xc0&&a<0xe0)setPitch(a&7)}}
    const op=(o,mod,am)=>{let e=att[o]+tl[o]+(reg[0xa0+o]&128?am:0);if(e>=1023)return 0;const p=(ph[o]>>>10)+mod;const i=p&256?~p&255:p&255,x=SINE[i]+(e<<2),k=x>>8;if(k>12)return 0;const v=EXPT[x&255]>>k;return p&512?-v:v};
    function eg(){egc++;for(let o=0;o<32;o++){const s=st[o];if(s===4)continue;const rt=rate[s][o];if(!rt&&s<3)continue;const sh=11-(rt>>2);let k;if(sh>0){if(egc&(1<<sh)-1)continue;k=EGT[rt&3][egc>>sh&7]}else{k=rt<48?EGT[rt&3][egc&7]:rt>=60?8:EGT[4+(rt&3)][egc&7]<<((rt>>2)-12)}
        if(!k)continue;if(s===0){if(rt<62)att[o]+=(~att[o]*k)>>4;if(att[o]<=0){att[o]=0;st[o]=1}}else{att[o]+=k;if(s===1&&att[o]>=sl[o])st[o]=2;if(att[o]>=1023){att[o]=1023;if(s===3)st[o]=4}}}}
    function step(){if(late>=0&&late--===0)put(0x14,0x15);
      const c=reg[0x14];if(c&1){if(++tA>=1024-(reg[0x10]<<2|reg[0x11]&3)){tA=0;if(c&4){stat|=1;chkIrq()}if(c&128)for(let o=0;o<32;o++)if(!key[o])keyOn(o)}}if(c&2){if(++tB>=16*(256-reg[0x12])){tB=0;if(c&8){stat|=2;chkIrq()}}}
      if(++eg3===3){eg3=0;eg()}
      const nf=reg[0x0f]&31;if((nT+=1)>=(32-nf)/2){nT=0;noise=noise>>1|((noise^noise>>3)&1)<<16;nBit=noise&1}
      if(reg[1]&2)lfo=0;else lfo=(lfo+((16+(reg[0x18]&15))<<(reg[0x18]>>4)))%1073741824;
      if((++lfoN&31)===0){const p=lfo>>>22,w=reg[0x1b]&3;let a,m;if(w===0){a=255-p;m=p<128?p:p-256}else if(w===1){a=p<128?255:0;m=p<128?127:-128}else if(w===2){a=p<128?255-p*2:(p-128)*2;const t=p+64&255;m=t<128?t*2-128:127-(t-128)*2}else{a=noise&255;m=a-128}lfoAm=a*amd>>7;const q=m*pmd>>7;if(q!==lfoPm){lfoPm=q;for(let ch=0;ch<8;ch++)if(reg[0x38+ch]>>4&7)setPitch(ch)}}
      let L=0,R=0;for(let ch=0;ch<8;ch++){if(st[ch]===4&&st[ch+8]===4&&st[ch+16]===4&&st[ch+24]===4)continue;const rl=reg[0x20+ch],con=rl&7,fb=rl>>3&7,ams=reg[0x38+ch]&3,am=ams?lfoAm<<(ams-1):0,m1=op(ch,fb?fb0[ch]+fb1[ch]>>(10-fb):0,am);let v;fb0[ch]=fb1[ch];fb1[ch]=m1;
        const O=ch+16,P=ch+8,Q=ch+24,nz=ch===7&&reg[0x0f]&128,last=m=>{if(nz){const e=att[Q]+tl[Q];return e>=1023?0:(nBit?1:-1)*((1023-e)<<1)}return op(Q,m>>1,am)};
        switch(con){case 0:v=last(op(P,op(O,m1>>1,am)>>1,am));break;case 1:v=last(op(P,m1+op(O,0,am)>>1,am));break;case 2:v=last(m1+op(P,op(O,0,am)>>1,am));break;case 3:v=last(op(O,m1>>1,am)+op(P,0,am));break;
          case 4:v=op(O,m1>>1,am)+last(op(P,0,am));break;case 5:v=op(O,m1>>1,am)+op(P,m1>>1,am)+last(m1);break;case 6:v=op(O,m1>>1,am)+op(P,0,am)+last(0);break;default:v=m1+op(O,0,am)+op(P,0,am)+last(0)}
        if(rl&64)L+=v;if(rl&128)R+=v}
      for(let o=0;o<32;o++)ph[o]+=inc[o];out[0]=L<-32768?-32768:L>32767?32767:L;out[1]=R<-32768?-32768:R>32767?32767:R}
    for(let c=0;c<8;c++)setPitch(c);for(let o=0;o<32;o++)setRate(o);
    return {addr:v=>{addr=v},data:v=>write(addr,v),status:()=>stat,step,out,reg,reset(){for(let i=0;i<256;i++)put(i,0);att.fill(1023);st.fill(4);stat=0;chkIrq()}}}

  // ---- the sound board of the 1990-1993 machines (before DCS): a second 6809 with the FM chip, a speech chip (HC-55516, one bit at a time) and a plain 8-bit output.
  // roms: {u18,u15,u14}, 128 to 512 KB each. render(n) makes n samples at 55930 a second
  function wpcSound(roms,reply){const ram=new Uint8Array(0x2000),chips=[roms.u18,roms.u15,roms.u14].map(r=>r&&r.length?r:new Uint8Array(0x8000).fill(255));let chip=chips[0],off=0,vol=127,latch=0,q=[],dig=0,sh=0,syl=0,intg=0,dac=128,f1=0,f2=0,dc=0,acc=0,h=0,replyV=0;const u18=chips[0],top=u18.length-0x4000;
    const cpu=cpu6809(a=>a>=0xc000?u18[top+a-0xc000]:a>=0x4000?chip[off+a-0x4000]:a<0x2000?ram[a]:(a&0xfc00)===0x2400?ym.status():(a&0xfc00)===0x3000?(cpu.irq=0,latch):255,
      (a,v)=>{if(a<0x2000){ram[a]=v;return}switch(a&0xfc00){case 0x2000:{const s=~v&0xe0,c=s===0x80?0:s===0x40?1:s===0x20?2:-1;if(c>=0){chip=chips[c];off=((v&15)*0x8000)%chip.length}break}case 0x2400:if(a&1)ym.data(v);else ym.addr(v);break;case 0x2800:dac=v;break;
        case 0x2c00:sh=(sh<<1|dig)&7;intg=(intg+(dig?1:-1)*0.060586937*syl)*0.939413063;syl=syl*0.984496437+0.015503563*(sh===0||sh===7?1.7:0);break;case 0x3400:dig=v&1;break;case 0x3800:if(v&1){if(v&2)vol=Math.max(0,vol-1);else vol=Math.min(255,vol+1)}break;case 0x3c00:replyV=v;if(reply)reply(v)}});
    const ym=ym2151(on=>{cpu.firq=on});const b={cpu,ram,ym,out:new Float32Array(2)};
    b.reset=()=>{q=[];cpu.reset();ym.reset();vol=127};b.command=v=>{q.push(v)};b.volume=()=>vol;
    // one sample. The mix follows the board's own amplifier: speech 100, effects 70, music 16
    b.step=()=>{acc+=35.75882;while(acc>0)acc-=cpu.run();if(!cpu.irq&&q.length&&--h<0){latch=q.shift();cpu.irq=1;h=6}
      ym.step();f1+=(intg-f1)*0.32;f2+=(f1-f2)*0.32;const d=(dac-128)/128;dc+=(d-dc)*0.0002;const s=f2/1.6+(d-dc)*0.7,g=vol/127;b.out[0]=(s+ym.out[0]/32768*0.2)*g;b.out[1]=(s+ym.out[1]/32768*0.2)*g};
    return b}
  // ---- Analog Devices ADSP-2105, the signal processor of the digital (DCS) sound boards, 10 million instructions a second. Follows the ADSP-21xx core of
  // MAME and PinMAME by Aaron Giles (BSD-3-Clause). rd/wr: data memory, prd/pwr: the program-memory port at 0x3000. pm: 24-bit program words
  function adsp2105(rd,wr,prd,pwr,tx){const pm=new Uint32Array(0x4000),I=new Int32Array(8),M=new Int32Array(8),Ln=new Int32Array(8),LM=new Int32Array(8).fill(0x3fff),BA=new Int32Array(8),REV=new Uint16Array(0x4000);
    for(let i=0;i<0x4000;i++){let v=0;for(let k=0;k<14;k++)if(i>>k&1)v|=1<<(13-k);REV[i]=v}
    const lmask=v=>{v&=0x3fff;if(v>0x2000)return 0;for(let k=13;k>0;k--)if(v>(1<<(k-1)))return 0x3fff&~((1<<k)-1);return 0x3fff};
    const COND=new Uint8Array(4096);for(let i=0;i<256;i++){const z=i&1,n=i>>1&1,v=i>>2&1,c=i>>3&1,s=i>>4&1,mv=i>>6&1;[z,z^1,((n^v)|z)^1,(n^v)|z,n^v,(n^v)^1,v,v^1,c,c^1,s,s^1,mv,mv^1,0,1].forEach((r,k)=>COND[k<<8|i]=r)}
    // the two register banks. D: ax0 ax1 mx0 mx1 ay0 ay1 my0 my1 si se ar; the multiplier's 40-bit result and the shifter's 32-bit one are kept whole
    let D=new Int32Array(11),D2=new Int32Array(11),af=0,mf=0,mr=0,sr=0,sb=0,af2=0,mf2=0,mr2=0,sr2=0,sb2=0;
    let pc=0,ppc=0,loop=0xffff,lcond=0,cntr=0,astat=0,mstat=0,sstat=0x55,clr=~15,px=0,imask=0,icntl=0,sleep=0,lastpc=0,since=0;
    const pcs=new Int32Array(16),cs=new Int32Array(4),ls=new Int32Array(4),ss=[[0,0,0],[0,0,0],[0,0,0],[0,0,0]];let psp=0,csp=0,lsp=0,ssp=0;const st=new Uint8Array(5),la=new Uint8Array(5);
    const c={pm,I,M,L:Ln,n:0};
    const setM=v=>{if((v^mstat)&1){let t=D;D=D2;D2=t;t=af;af=af2;af2=t;t=mf;mf=mf2;mf2=t;t=mr;mr=mr2;mr2=t;t=sr;sr=sr2;sr2=t;t=sb;sb=sb2;sb2=t}clr=v&4?~11:~15;mstat=v},
      push=()=>{if(psp<16){pcs[psp++]=pc;sstat&=~1}else sstat|=2},popv=()=>{if(psp>0&&--psp===0)sstat|=1;return pcs[psp]},cpop=()=>{if(csp>0&&--csp===0)sstat|=4;cntr=cs[csp]},
      lpop=()=>{if(lsp>0){if(--lsp===0){loop=0xffff;lcond=0;sstat|=0x40}else{loop=ls[lsp-1]>>4;lcond=ls[lsp-1]&15}}},
      spush=()=>{if(ssp<4){const q=ss[ssp++];q[0]=mstat;q[1]=imask;q[2]=astat;sstat&=~0x10}else sstat|=0x20},spop=()=>{if(ssp>0&&--ssp===0)sstat|=0x10;const q=ss[ssp];setM(q[0]);imask=q[1];astat=q[2];chk()};
    const gen=(w,x)=>{if(!(imask&0x20>>x))return false;la[w]=0;push();spush();pc=4+x*4;sleep=0;imask&=icntl&0x10?~(0x3f>>x):~0x3f;return true};
    const chk=()=>{if((icntl&4?la[2]:st[2])&&gen(2,0))return;if(la[4]&&gen(4,1))return;if(la[3]&&gen(3,2))return;if((icntl&2?la[1]:st[1])&&gen(1,3))return;if((icntl&1?la[0]:st[0])&&gen(0,4))return};
    c.irq=(n,on)=>{if(on&&!st[n])la[n]=1;st[n]=on;if(on)chk()};c.wake=()=>{sleep=0};
    const cond=k=>{if(k!==14)return COND[k<<8|astat];if(--cntr>0)return 1;cpop();return 0};
    const rd0=r=>{switch(r){case 11:return mr<<16>>16;case 12:return (mr|0)>>16;case 13:return Math.floor(mr/4294967296);case 14:return sr<<16>>16;case 15:return sr>>16}return D[r]},
      wr0=(r,v)=>{switch(r){case 9:D[9]=v<<24>>24;return;case 11:mr=Math.floor(mr/65536)*65536+(v&0xffff);return;case 12:mr=(v<<16>>16)*65536+(mr&0xffff);return;case 13:mr=(v<<24>>24)*4294967296+(mr>>>0);return;case 14:sr=sr&~0xffff|v&0xffff;return;case 15:sr=v<<16|sr&0xffff;return}D[r]=v<<16>>16};
    const wrI=(i,r,v)=>{if(r<4){I[i+r]=v&0x3fff;BA[i+r]=v&LM[i+r]}else if(r<8)M[i+r-4]=v<<18>>18;else if(r<12){r-=8;Ln[i+r]=v&0x3fff;LM[i+r]=lmask(v);BA[i+r]=I[i+r]&LM[i+r]}},rdI=(i,r)=>r<4?I[i+r]:r<8?M[i+r-4]:r<12?Ln[i+r-8]:0;
    const wreg=(g,r,v)=>{if(g===0)return wr0(r,v);if(g===1)return wrI(0,r,v);if(g===2)return wrI(4,r,v);switch(r){case 0:astat=v&255;break;case 1:setM(v&0x7f);break;case 3:imask=v&0x3f;chk();break;case 4:icntl=v&0x1f;chk();break;
          case 5:if(csp<4){cs[csp++]=cntr;sstat&=~4}else sstat|=8;cntr=v&0x3fff;break;case 6:sb=v<<27>>27;break;case 7:px=v&255;break;case 11:tx(v);break;
          case 12:if(v&2)la[0]=0;if(v&4)la[1]=0;if(v&8)la[3]=0;if(v&16)la[4]=0;if(v&32)la[2]=0;if(v&0x80)la[0]=1;if(v&0x100)la[1]=1;if(v&0x200)la[3]=1;if(v&0x400)la[4]=1;if(v&0x800)la[2]=1;chk();break;case 13:cntr=v&0x3fff;break;case 15:if(psp<16){pcs[psp++]=v&0x3fff;sstat&=~1}else sstat|=2}},
      rreg=(g,r)=>{if(g===0)return rd0(r);if(g===1)return rdI(0,r);if(g===2)return rdI(4,r);switch(r){case 0:return astat;case 1:return mstat;case 2:return sstat;case 3:return imask;case 4:return icntl;case 5:return cntr;case 6:return sb;case 7:return px;case 15:return popv()}return 0};
    const adv=(i,m)=>{let a=I[i]+M[m]&0x3fff;const b=BA[i],l=Ln[i];if(a<b)a+=l;else if(a>=b+l)a-=l;I[i]=a};
    const d1r=op=>{const i=op>>2&3,a=I[i],v=rd(mstat&2?REV[a&0x3fff]:a);adv(i,op&3);return v},d1w=(op,v)=>{const i=op>>2&3,a=I[i];wr(mstat&2?REV[a&0x3fff]:a,v&0xffff);adv(i,op&3)},
      d2r=op=>{const i=4+(op>>2&3),v=rd(I[i]);adv(i,4+(op&3));return v},d2w=(op,v)=>{const i=4+(op>>2&3);wr(I[i],v&0xffff);adv(i,4+(op&3))},
      pr=op=>{const i=4+(op>>2&3),a=I[i]&0x3fff,v=prd&&a===0x3000?prd()<<8:pm[a];px=v&255;adv(i,4+(op&3));return v>>8},pw=(op,v)=>{const i=4+(op>>2&3),a=I[i]&0x3fff;if(pwr&&a===0x3000)pwr(v&255);pm[a]=(v<<8|px)&0xffffff;adv(i,4+(op&3))};
    const xr=x=>{switch(x){case 0:return D[0];case 1:return D[1];case 2:return D[10];case 3:return mr<<16>>16;case 4:return (mr|0)>>16;case 5:return Math.floor(mr/4294967296);case 6:return sr<<16>>16}return sr>>16};
    function alu(op){const x=xr(op>>8&7)&0xffff,yi=op>>11&3,y=(yi===0?D[4]:yi===1?D[5]:yi===2?af:0)&0xffff;let r,a,b,k=0;const cy=astat>>3&1;
      switch(op>>13&15){case 0:r=y;break;case 1:r=y+1;k=3;break;case 2:a=x;b=y+cy;r=a+b;k=1;break;case 3:a=x;b=y;r=a+b;k=1;break;case 4:r=y^0xffff;break;case 5:r=-y;k=4;break;case 6:a=x;b=y;r=x-y+cy-1;k=2;break;case 7:a=x;b=y;r=x-y;k=2;break;case 8:r=y-1;k=5;break;
        case 9:a=y;b=x;r=y-x;k=2;break;case 10:a=y;b=x;r=y-x+cy-1;k=2;break;case 11:r=x^0xffff;break;case 12:r=x&y;break;case 13:r=x|y;break;case 14:r=x^y;break;default:r=x&0x8000?-x:x;astat=astat&clr&~16|(x===0?1:0)|(x===0x8000?6:0)|(x&0x8000?16:0);return r}
      let f=astat&clr|r>>14&2|((r&0xffff)===0?1:0);if(k===1)f|=(a^b^r^r>>1)>>13&4|r>>13&8;else if(k===2)f|=(a^b^r^r>>1)>>13&4|~r>>13&8;else if(k===3)f|=y===0x7fff?4:y===0xffff?8:0;else if(k===4)f|=y===0x8000?4:y===0?8:0;else if(k===5)f|=y===0x8000?4:y===0?8:0;astat=f;return r}
    const aAR=op=>{let r=alu(op);if(mstat&8&&astat&4)r=astat&8?-32768:32767;D[10]=r<<16>>16},aAF=op=>{af=alu(op)<<16>>16};
    function mac(op){const k=op>>13&15,xi=op>>8&7,yi=op>>11&3;let x=xi===0?D[2]:xi===1?D[3]:xr(xi),y=yi===0?D[6]:yi===1?D[7]:yi===2?mf:0;const sh=mstat&16?0:1;if(k>=4){const s=k&3;if(s&2)x&=0xffff;if(s&1)y&=0xffff}
      const t=Math.imul(x,y)<<sh;if(k<4){let r=k===1?t:k===2?mr+t:mr-t;r+=0x8000;if((t&0xffff)===0x8000&&r&0x10000)r-=0x10000;return r}return k<8?t:k<12?mr+t:mr-t}
    const mMR=op=>{if(!(op>>13&15))return;let r=mac(op);if(r>=549755813888)r-=1099511627776;else if(r<-549755813888)r+=1099511627776;mr=r;if(r>2147483647||r<-2147483648)astat|=64;else astat&=~64},mMF=op=>{if(op>>13&15)mf=(mac(op)|0)>>16};
    const sx=x=>x<2?D[8]:xr(x),lsh=(v,s)=>s>0?(s<32?v<<s:0):s>-32?v>>>-s:0,ash=(v,s)=>s>0?(s<32?v<<s:0):s>-32?v>>-s:v>>31;
    function shift(op,s){const k=op>>11&15,x=sx(op>>8&7);let r;switch(k){case 0:sr=lsh(x<<16,s)|0;return;case 1:sr|=lsh(x<<16,s);return;case 2:sr=lsh(x&0xffff,s)|0;return;case 3:sr|=lsh(x&0xffff,s);return;case 4:sr=ash(x<<16,s);return;case 5:sr|=ash(x<<16,s);return;case 6:sr=ash(x,s);return;case 7:sr|=ash(x,s);return;
        case 8:case 9:if(s>0)r=((x<<16)>>>1|(astat&8)<<28)>>(s>32?31:s-1);else r=s>-32?x<<16<<-s:0;sr=k===8?r:sr|r;return;case 10:case 11:r=s>0?(s<32?(x&0xffff)>>>s:0):s>-32?(x&0xffff)<<-s:0;sr=k===10?r:sr|r;return;
        case 12:case 13:if(k===13&&astat&4){D[9]=1;if(x<0)astat&=~128;else astat|=128;return}if(x<0)astat|=128;else astat&=~128;D[9]=-expo(x);return;
        case 14:if(D[9]===-15){r=15;let v=x;if(astat&128){while(v&0x8000){r++;v<<=1}}else{v=v<<1|1;while(!(v&0x10000)){r++;v<<=1}}D[9]=-r}return;case 15:r=expo(x);if(r<-sb)sb=-r}}
    const expo=x=>{let v=x<<16,r=0;if(v<0)while(v&0x40000000){r++;v<<=1}else{v|=0x8000;while(!(v&0x40000000)){r++;v<<=1}}return r};
    c.run=n=>{if(sleep)return;let ex=0;while(n-->0){ppc=pc;const op=pm[pc];ex++;
        // the program waits for the output buffer in a small loop that begins with AR = I7: once round it without news, sleep until something happens
        if(op===0x0d02a3){if(lastpc===pc){if(since<10){sleep=1;lastpc=0;c.n+=ex;return}}else lastpc=pc;since=0}else since++;
        if(pc!==loop)pc=pc+1&0x3fff;else if(cond(lcond))pc=pcs[psp>0?psp-1:0];else{lpop();popv();pc=pc+1&0x3fff}
        const h=op>>>16;switch(h>>4){
          case 0:switch(h){case 0:break;case 2:if(op&0x8000){sleep=1;c.n+=ex;return}break;case 3:{const fl=0;if((op&2?fl:!fl)){if(op&1)push();pc=op>>4&0xfff|op<<10&0x3000}break}
              case 4:if(op&16)popv();if(op&8)lpop();if(op&4)cpop();if(op&2){if(op&1)spop();else spush()}break;case 5:if(astat&64)mr=Math.floor(mr/4294967296)&0x80?-2147483648:2147483647;break;
              case 6:{const x=xr(op>>8&7)&0xffff,yi=op>>11&3,y=(yi===0?D[4]:yi===1?D[5]:yi===2?af:0)&0xffff,t=x^y;astat=astat&~32|t>>10&32;const a0=D[4]&0xffff;af=(y<<1|a0>>15)<<16>>16;D[4]=(a0<<1|t>>15)<<16>>16;break}
              case 7:{const x=xr(op>>8&7)&0xffff,q=af&0xffff,r=astat&32?q+x:q-x,t=r^x;astat=astat&~32|t>>10&32;const a0=D[4]&0xffff;af=(r<<1|a0>>15)<<16>>16;D[4]=(a0<<1|~t>>15&1)<<16>>16;break}
              case 9:{const t=op>>2&4;adv(t+(op>>2&3),t+(op&3));break}case 10:if(cond(op&15)){pc=popv();if(op&16)spop()}break;case 11:if(cond(op&15)){if(op&16)push();pc=I[4+(op>>6&3)]&0x3fff}break;
              case 12:{let t=mstat;if(op&8)t=t&~0x40|op<<5&0x40;if(op&0x2000)t=t&~0x10|op>>8&0x10;if(op&0x8000)t=t&~0x20|op>>9&0x20;if(op&0x20)t=t&~1|op>>4&1;if(op&0x80)t=t&~2|op>>5&2;if(op&0x200)t=t&~4|op>>6&4;if(op&0x800)t=t&~8|op>>7&8;setM(t);break}
              case 13:wreg(op>>10&3,op>>4&15,rreg(op>>8&3,op&15));break;case 14:if(cond(op&15))shift(op,D[9]);break;case 15:shift(op,op<<24>>24)}break;
          case 1:if(h>=0x1c){if(cond(op&15)){push();pc=op>>4&0x3fff}}else if(h>=0x18){if(cond(op&15)){pc=op>>4&0x3fff;if(pc===ppc){c.n+=ex;return}}}else if(h>=0x14){const v=op&0x3ffff;if(lsp<4){ls[lsp++]=v;loop=v>>4;lcond=v&15;sstat&=~0x40}else sstat|=0x80;push()}
            else if(h===0x10){shift(op,D[9]);wr0(op>>4&15,rd0(op&15))}else if(op&0x8000){const v=rd0(op>>4&15);if(h===0x11)pw(op,v);else if(h===0x12)d1w(op,v);else d2w(op,v);shift(op,D[9])}else{shift(op,D[9]);wr0(op>>4&15,h===0x11?pr(op):h===0x12?d1r(op):d2r(op))}break;
          case 2:if(h<0x28){if(cond(op&15))switch(h>>1&3){case 0:mMR(op);break;case 1:aAR(op);break;case 2:mMF(op);break;default:aAF(op)}}else{const t=rd0(op&15);switch(h>>1&3){case 0:mMR(op);break;case 1:aAR(op);break;case 2:mMF(op);break;default:aAF(op)}wr0(op>>4&15,t)}break;
          case 3:wreg(h>>2&3,op&15,op<<14>>18);break;case 4:wr0(op&15,op>>4&0xffff);break;
          case 5:case 6:case 7:{const g=h>>4;let v=0;if(h&8){v=rd0(op>>4&15);if(g===5)pw(op,v);else if(g===6)d1w(op,v);else d2w(op,v)}switch(h>>1&3){case 0:mMR(op);break;case 1:aAR(op);break;case 2:mMF(op);break;default:aAF(op)}if(!(h&8))wr0(op>>4&15,g===5?pr(op):g===6?d1r(op):d2r(op));break}
          case 8:wreg(h>>2&3,op&15,rd(op>>4&0x3fff));break;case 9:wr(op>>4&0x3fff,rreg(h>>2&3,op&15)&0xffff);break;case 10:d1w(op,op>>4&0xffff);break;case 11:d2w(op,op>>4&0xffff);break;
          default:{if(h&2)aAR(op);else mMR(op);const v=d1r(op),w=pr(op>>4);D[h>>2&3]=v<<16>>16;D[4+(h>>4&3)]=w<<16>>16}}}c.n+=ex};
    c.reset=()=>{for(let i=0;i<8;i++){LM[i]=lmask(Ln[i]);BA[i]=I[i]&LM[i]}pc=0;loop=0xffff;lcond=0;setM(0);sstat=0x55;psp=csp=ssp=lsp=0;imask=0;st.fill(0);la.fill(0);sleep=0;lastpc=0};
    c.pc=()=>pc;c.asleep=()=>sleep;return c}

  // ---- the digital sound board (DCS) of the machines from late 1993 on. roms: the sound chips U2 to U9 by number. dcs95: the board built into the WPC-95 machines. 31250 samples a second
  function dcsSound(roms,reply,dcs95){const rom=new Uint8Array(0x800000).fill(255);for(const u in roms){const d=roms[u],o=(u-2)*0x100000;if(o<0||o>=0x800000)continue;for(let p=0;p<0x100000;p+=d.length)rom.set(d.length>0x100000?d.subarray(0,0x100000):d,o+p)}
    const dm=new Uint16Array(0x4000),bk=new Uint16Array(0x1000),ctl=new Uint16Array(32);let b1=0,b2=0,rb=0,base=0,latch=0,q=[],busy=0,gap=0,auto=null,fifo=[],fp=0,last=0;
    const rebank=()=>{base=dcs95?((b2&0x1c)<<18)+((b2&1)<<19)+((b1&0xff)<<11):(b1&0x7ff)<<12};
    const rdL=()=>{cpu.irq(2,0);busy=0;gap=3;return latch},wrL=v=>{if(reply)reply(v&255)};
    const rd=dcs95?a=>a<0x800?rom[base+a&0x7fffff]:a>=0x2000&&a<0x3000&&rb&8?bk[a-0x2000]:a===0x3200?rb:a===0x3300?rdL():dm[a]:a=>a>=0x2000&&a<0x3000?rom[base+a-0x2000&0x7fffff]:dm[a];
    const wr=(a,v)=>{if(a>=0x3fe0){ctl[a&31]=v;if((a&31)===31){if(v&0x200){boot(1);ctl[31]&=~0x200}if(!(v&0x800))auto=null}else if((a&31)===15&&!(v&2))auto=null;return}
      if(dcs95){if(a<0x800)return;if(a>=0x2000&&a<0x3000&&rb&8){bk[a-0x2000]=v;return}if(a===0x3000){b1=v;rebank();return}if(a===0x3100){b2=v;rebank();return}if(a===0x3200){rb=v;return}if(a===0x3300){wrL(v);return}}
      else{if(a>=0x2000&&a<0x3000)return;if(a===0x3000){b1=v;rebank();return}}dm[a]=v};
    // the output: the processor fills a ring in its memory, and the board sends it out by itself, a quarter at a time
    const quarter=()=>{const A=auto;if(A.k<4)A.k++;else{A.k=1;A.last=0;cpu.irq(1,1);cpu.irq(1,0)}cpu.wake();const nx=Math.floor(A.n*A.k/4)*A.step;cpu.I[A.i]=A.start+nx%A.size;for(let p=A.last;p<nx;p+=A.step)fifo.push(dm[A.start+p&0x3fff]<<16>>16);A.last=nx;A.left=A.n/4},
      tx=()=>{auto=null;if(!(ctl[31]&0x800)||!(ctl[15]&2))return;const i=ctl[15]>>9&7,m=ctl[15]>>7&3|i&4,step=cpu.M[m],size=cpu.L[i];if(step<=0||!size)return;auto={i,step,size,start:cpu.I[i]-step,n:Math.floor(size/step),k:0,last:0,left:0};quarter()};
    const cpu=adsp2105(rd,wr,dcs95?null:rdL,dcs95?null:wrL,tx);
    function boot(soft){cpu.reset();auto=null;const o=soft?(b1&0xff)<<12:0,n=8*(rom[o+3]+1);for(let i=0;i<n;i++)cpu.pm[i]=rom[o+i*4]<<16|rom[o+i*4+1]<<8|rom[o+i*4+2]}
    const b={cpu,rate:31250,out:new Float32Array(2),dm,reset(){q=[];busy=0;fifo=[];fp=0;b1=b2=0;rebank();boot(0)},command:v=>{q.push(v)},
      step(){if(!busy&&q.length&&--gap<0){latch=q.shift();busy=1;cpu.irq(2,1)}cpu.run(320);if(auto&&--auto.left<=0)quarter();if(fp<fifo.length){last=fifo[fp++];if(fp>4096){fifo=fifo.slice(fp);fp=0}}else last*=0.99;b.out[0]=b.out[1]=last/32768}};
    return b}
  // ==== Data East (1989-1992): the main board (6808), the 128 x 16 dot display board (Z80) and two sound boards (6809 with FM music, or with the BSMT2000 sample chip).
  // How these boards work was learned from PinMAME (its Data East board files, BSD-3-Clause); the processors are our own, written from the chips' manuals.
  // ---- Motorola 6808 (the 6800's instructions)
  const C68=[2,2,2,2,2,2,2,2,4,4,2,2,2,2,2,2, 2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2, 4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4, 4,4,4,4,4,4,4,4,2,5,2,10,2,2,9,12,
    2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2, 2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2, 7,2,2,7,7,2,7,7,7,7,7,2,7,7,4,7, 6,2,2,6,6,2,6,6,6,6,6,2,6,6,3,6,
    2,2,2,2,2,2,2,2,2,2,2,2,3,8,3,2, 3,3,3,2,3,3,3,4,3,3,3,3,4,2,4,5, 5,5,5,2,5,5,5,6,5,5,5,5,6,8,6,7, 4,4,4,2,4,4,4,5,4,4,4,4,5,9,5,6,
    2,2,2,2,2,2,2,2,2,2,2,2,2,2,3,2, 3,3,3,2,3,3,3,4,3,3,3,3,2,2,4,5, 5,5,5,2,5,5,5,6,5,5,5,5,2,2,6,7, 4,4,4,2,4,4,4,5,4,4,4,4,2,2,5,6];
  function cpu6808(rd,wr){let A=0,B=0,X=0,S=0,PC=0,cH=0,cI=1,cN=0,cZ=0,cV=0,cC=0,wai=0;const c={irq:0,nmi:0};
    const f8=()=>{const v=rd(PC);PC=PC+1&0xffff;return v},f16=()=>{const v=rd(PC)<<8|rd(PC+1&0xffff);PC=PC+2&0xffff;return v},r16=a=>rd(a)<<8|rd(a+1&0xffff);
    const psh=v=>{wr(S,v&255);S=S-1&0xffff},pul=()=>{S=S+1&0xffff;return rd(S)},cc=()=>0xc0|cH<<5|cI<<4|cN<<3|cZ<<2|cV<<1|cC,setCC=v=>{cH=v>>5&1;cI=v>>4&1;cN=v>>3&1;cZ=v>>2&1;cV=v>>1&1;cC=v&1};
    const nz=v=>{cN=v>>7&1;cZ=v?0:1;cV=0;return v},nz16=v=>{cN=v>>15&1;cZ=v?0:1;cV=0;return v};
    const add=(a,b,k)=>{const t=a+b+k,r=t&255;cH=(a^b^r)>>4&1;cC=t>>8&1;cV=(a^r)&(b^r)&128?1:0;cN=r>>7;cZ=r?0:1;return r},sub=(a,b,k)=>{const t=a-b-k,r=t&255;cC=t<0?1:0;cV=(a^b)&(a^r)&128?1:0;cN=r>>7;cZ=r?0:1;return r};
    const all=()=>{psh(PC);psh(PC>>8);psh(X);psh(X>>8);psh(A);psh(B);psh(cc())};
    const rmw=(op,v)=>{let r;switch(op){case 0:r=-v&255;cC=v?1:0;cV=v===128?1:0;cN=r>>7;cZ=r?0:1;return r;case 3:r=nz(~v&255);cC=1;return r;case 4:cC=v&1;r=v>>1;break;case 6:r=v>>1|cC<<7;cC=v&1;break;case 7:cC=v&1;r=v>>1|v&128;break;case 8:cC=v>>7;r=v<<1&255;break;case 9:r=(v<<1|cC)&255;cC=v>>7;break;
      case 10:r=v-1&255;cN=r>>7;cZ=r?0:1;cV=v===128?1:0;return r;case 12:r=v+1&255;cN=r>>7;cZ=r?0:1;cV=v===127?1:0;return r;case 13:nz(v);cC=0;return -1;case 15:cN=cV=cC=0;cZ=1;return 0;default:return -1}cN=r>>7;cZ=r?0:1;cV=cN^cC;return r};
    c.reset=()=>{cI=1;wai=0;PC=r16(0xfffe)};c.pc=()=>PC;c.state=()=>({A,B,X,S,PC,cc:cc()});
    c.run=()=>{if(c.nmi){c.nmi=0;if(!wai)all();wai=0;cI=1;PC=r16(0xfffc);return 12}if(c.irq&&!cI){if(!wai)all();wai=0;cI=1;PC=r16(0xfff8);return 12}if(wai)return 2;
      const op=f8();let cy=C68[op];
      if(op>=0x80){const lo=op&15,m=op>>4&3,b=op>=0xc0;
        if(op===0x8d){const d=f8()<<24>>24;psh(PC);psh(PC>>8);PC=PC+d&0xffff;return cy}
        const two=lo===12||lo===14;let ea=0,v=0;if(m===0){if(two){v=f16()}else v=f8()}else{ea=m===1?f8():m===2?X+f8()&0xffff:f16();if(lo===7||lo===15||lo===13);else v=two?r16(ea):rd(ea)}
        switch(lo){case 0:if(b)B=sub(B,v,0);else A=sub(A,v,0);break;case 1:sub(b?B:A,v,0);break;case 2:if(b)B=sub(B,v,cC);else A=sub(A,v,cC);break;case 4:if(b)B=nz(B&v);else A=nz(A&v);break;case 5:nz((b?B:A)&v);break;case 6:if(b)B=nz(v);else A=nz(v);break;
          case 7:if(m)wr(ea,nz(b?B:A));break;case 8:if(b)B=nz(B^v);else A=nz(A^v);break;case 9:if(b)B=add(B,v,cC);else A=add(A,v,cC);break;case 10:if(b)B=nz(B|v);else A=nz(A|v);break;case 11:if(b)B=add(B,v,0);else A=add(A,v,0);break;
          case 12:if(!b){const r=X-v&0xffff;cN=r>>15;cZ=r?0:1;cV=(X^v)&(X^r)&0x8000?1:0}break;case 13:if(!b&&m>1){psh(PC);psh(PC>>8);PC=ea}break;case 14:if(b)X=nz16(v);else S=nz16(v);break;case 15:if(m){const q=b?X:S;nz16(q);wr(ea,q>>8);wr(ea+1&0xffff,q&255)}break}
        return cy}
      if(op>=0x40){const lo=op&15,g=op>>4&3;if(g===0){const r=rmw(lo,A);if(r>=0)A=r}else if(g===1){const r=rmw(lo,B);if(r>=0)B=r}else{const ea=g===2?X+f8()&0xffff:f16();if(lo===14)PC=ea;else{const r=rmw(lo,lo===15?0:rd(ea));if(r>=0)wr(ea,r)}}return cy}
      if((op&0xf0)===0x20){const d=f8()<<24>>24;let t;switch(op&15){case 0:t=1;break;case 1:t=0;break;case 2:t=!(cC|cZ);break;case 3:t=cC|cZ;break;case 4:t=!cC;break;case 5:t=cC;break;case 6:t=!cZ;break;case 7:t=cZ;break;case 8:t=!cV;break;case 9:t=cV;break;case 10:t=!cN;break;case 11:t=cN;break;case 12:t=cN===cV;break;case 13:t=cN!==cV;break;case 14:t=!cZ&&cN===cV;break;default:t=cZ||cN!==cV}if(t)PC=PC+d&0xffff;return cy}
      switch(op){case 6:setCC(A);break;case 7:A=cc();break;case 8:X=X+1&0xffff;cZ=X?0:1;break;case 9:X=X-1&0xffff;cZ=X?0:1;break;case 10:cV=0;break;case 11:cV=1;break;case 12:cC=0;break;case 13:cC=1;break;case 14:cI=0;break;case 15:cI=1;break;
        case 0x10:A=sub(A,B,0);break;case 0x11:sub(A,B,0);break;case 0x16:B=nz(A);break;case 0x17:A=nz(B);break;case 0x19:{let k=0;const h=A>>4,l=A&15;if(cH||l>9)k|=6;if(cC||h>9||(h>8&&l>9))k|=0x60;const t=A+k;if(t>255)cC=1;A=nz(t&255);break}case 0x1b:A=add(A,B,0);break;
        case 0x30:X=S+1&0xffff;break;case 0x31:S=S+1&0xffff;break;case 0x32:A=pul();break;case 0x33:B=pul();break;case 0x34:S=S-1&0xffff;break;case 0x35:S=X-1&0xffff;break;case 0x36:psh(A);break;case 0x37:psh(B);break;case 0x39:PC=pul()<<8;PC|=pul();break;
        case 0x3b:setCC(pul());B=pul();A=pul();X=pul()<<8;X|=pul();PC=pul()<<8;PC|=pul();break;case 0x3e:all();wai=1;break;case 0x3f:all();cI=1;PC=r16(0xfffa);break}
      return cy};return c}
  // ---- 6821 PIA. h: {ra,rb: what the pins read, oa,ob: a port was written, ca2,cb2: a control pin changed}
  function pia6821(h){let oa=0,da=0,ca=0,ob=0,db=0,cb=0,a1=0,a2=0,b1=0,b2=0,ca1=1,cb1=1,ca2=1,cb2=1;const p={irq:0,why:0},upd=()=>{const a=(a1&&ca&1)||(a2&&(ca&0x28)===8),b=(b1&&cb&1)||(b2&&(cb&0x28)===8);p.why=(a?1:0)|(b?2:0);p.irq=p.why?1:0};
    const A2=v=>{ca2=v;if(h.ca2)h.ca2(v)},B2=v=>{cb2=v;if(h.cb2)h.cb2(v)};
    p.reset=()=>{oa=da=ca=ob=db=cb=a1=a2=b1=b2=0;ca2=cb2=1;p.irq=0};
    p.read=r=>{if(r===0){if(!(ca&4))return da;a1=a2=0;upd();if((ca&0x38)===0x20)A2(0);else if((ca&0x38)===0x28){A2(0);A2(1)}return ((h.ra?h.ra():255)&~da|oa&da)&255}if(r===1)return ca&63|a1<<7|a2<<6;if(r===2){if(!(cb&4))return db;b1=b2=0;upd();return ((h.rb?h.rb():255)&~db|ob&db)&255}return cb&63|b1<<7|b2<<6};
    p.write=(r,v)=>{if(r===0){if(ca&4){oa=v;if(h.oa)h.oa(oa&da)}else if(da!==v){da=v;if(h.oa&&da)h.oa(oa&da)}}else if(r===1){ca=v&63;if((v&0x30)===0x30&&ca2!==(v>>3&1))A2(v>>3&1);else if((v&0x30)===0x20&&!ca2)A2(1);upd()}
      else if(r===2){if(cb&4){ob=v;if(h.ob)h.ob(ob&db);if((cb&0x38)===0x20)B2(0);else if((cb&0x38)===0x28){B2(0);B2(1)}}else if(db!==v){db=v;if(h.ob&&db)h.ob(ob&db)}}else{cb=v&63;if((v&0x30)===0x30&&cb2!==(v>>3&1))B2(v>>3&1);else if((v&0x30)===0x20&&!cb2)B2(1);upd()}};
    p.ca1=v=>{if(v===ca1)return;ca1=v;if(v===(ca>>1&1)){a1=1;if((ca&0x38)===0x20&&!ca2)A2(1);upd()}};p.cb1=v=>{if(v===cb1)return;cb1=v;if(v===(cb>>1&1)){b1=1;if((cb&0x38)===0x20&&!cb2)B2(1);upd()}};return p}
  // ---- Zilog Z80. inp(port), outp(port,value)
  const Z0=[4,10,7,6,4,4,7,4,4,11,7,6,4,4,7,4, 8,10,7,6,4,4,7,4,12,11,7,6,4,4,7,4, 7,10,16,6,4,4,7,4,7,11,16,6,4,4,7,4, 7,10,13,6,11,11,10,4,7,11,13,6,4,4,7,4],
    Z3=[5,10,10,10,10,11,7,11,5,10,10,0,10,17,7,11, 5,10,10,11,10,11,7,11,5,4,10,11,10,0,7,11, 5,10,10,19,10,11,7,11,5,4,10,4,10,0,7,11, 5,10,10,4,10,11,7,11,5,6,10,4,10,0,7,11];
  function cpuZ80(rd,wr,inp,outp){let A=0,F=0,B=0,C=0,D=0,E=0,H=0,L=0,PC=0,SP=0xffff,I=0,Rr=0,if1=0,if2=0,im=0,halt=0,ei=0,cy=0,ix=0;const X=[0,0,0],alt=new Uint8Array(8),c={irq:0,nmi:0};
    const PT=new Uint8Array(256);for(let i=0;i<256;i++){let n=i,p=1;while(n){p^=n&1;n>>=1}PT[i]=p?4:0}const SZ=new Uint8Array(256);for(let i=0;i<256;i++)SZ[i]=i&128|(i?0:64);
    const f8=()=>{const v=rd(PC);PC=PC+1&0xffff;return v},f16=()=>{const v=rd(PC)|rd(PC+1&0xffff)<<8;PC=PC+2&0xffff;return v},s8=v=>v<<24>>24,r16=a=>rd(a)|rd(a+1&0xffff)<<8,w16=(a,v)=>{wr(a,v&255);wr(a+1&0xffff,v>>8&255)},push=v=>{SP=SP-2&0xffff;w16(SP,v)},pop=()=>{const v=r16(SP);SP=SP+2&0xffff;return v};
    const HL=()=>ix?X[ix]:H<<8|L,setHL=v=>{if(ix)X[ix]=v;else{H=v>>8;L=v&255}};let mem=-1;
    const adr=()=>{if(mem<0){if(ix){mem=X[ix]+s8(f8())&0xffff;cy+=8}else mem=H<<8|L}return mem};
    const get=(n,pl)=>{switch(n){case 0:return B;case 1:return C;case 2:return D;case 3:return E;case 4:return ix&&!pl?X[ix]>>8:H;case 5:return ix&&!pl?X[ix]&255:L;case 6:return rd(adr());default:return A}},set=(n,v,pl)=>{switch(n){case 0:B=v;break;case 1:C=v;break;case 2:D=v;break;case 3:E=v;break;case 4:if(ix&&!pl)X[ix]=X[ix]&255|v<<8;else H=v;break;case 5:if(ix&&!pl)X[ix]=X[ix]&0xff00|v;else L=v;break;case 6:wr(adr(),v);break;default:A=v}};
    const rp=p=>p===0?B<<8|C:p===1?D<<8|E:p===2?HL():SP,srp=(p,v)=>{v&=0xffff;if(p===0){B=v>>8;C=v&255}else if(p===1){D=v>>8;E=v&255}else if(p===2)setHL(v);else SP=v};
    const cond=y=>{const t=y>>1===0?F&64:y>>1===1?F&1:y>>1===2?F&4:F&128;return y&1?!!t:!t};
    const alu=(y,v)=>{let t,r;switch(y){case 0:case 1:t=A+v+(y===1?F&1:0);r=t&255;F=SZ[r]|(A^v^r)&16|((A^r)&(v^r)&128?4:0)|t>>8&1;A=r;break;case 2:case 3:case 7:t=A-v-(y===3?F&1:0);r=t&255;F=SZ[r]|(A^v^r)&16|((A^v)&(A^r)&128?4:0)|2|(t<0?1:0);if(y!==7)A=r;break;case 4:A&=v;F=SZ[A]|16|PT[A];break;case 5:A^=v;F=SZ[A]|PT[A];break;case 6:A|=v;F=SZ[A]|PT[A]}};
    const rot=(y,v)=>{let k,r;switch(y){case 0:k=v>>7;r=v<<1&255|k;break;case 1:k=v&1;r=v>>1|k<<7;break;case 2:k=v>>7;r=v<<1&255|F&1;break;case 3:k=v&1;r=v>>1|(F&1)<<7;break;case 4:k=v>>7;r=v<<1&255;break;case 5:k=v&1;r=v>>1|v&128;break;case 6:k=v>>7;r=v<<1&255|1;break;default:k=v&1;r=v>>1}F=SZ[r]|PT[r]|k;return r};
    const cb=()=>{let q;if(ix){adr();q=f8();cy+=15}else{q=f8();cy+=8;if((q&7)===6)cy+=q>>6===1?4:7}const x=q>>6,y=q>>3&7,z=q&7,v=ix?rd(mem):get(z,1);if(x===1){const t=v&1<<y;F=F&1|16|(t?t&128:68);return}const r=x===0?rot(y,v):x===2?v&~(1<<y):v|1<<y;if(ix){wr(mem,r);if(z!==6)set(z,r,1)}else set(z,r,1)};
    const ed=()=>{const q=f8(),x=q>>6,y=q>>3&7,z=q&7,p=y>>1;if(x===2&&y>=4&&z<4){cy+=16;const d=y&1?-1:1,h=H<<8|L;let rep=false;
        if(z===0){const v=rd(h),e=D<<8|E;wr(e,v);srp(1,e+d);srp(2,h+d);const n=(B<<8|C)-1&0xffff;srp(0,n);F=F&0xc1|(n?4:0);rep=n!==0}else if(z===1){const v=rd(h),r=A-v&255;srp(2,h+d);const n=(B<<8|C)-1&0xffff;srp(0,n);F=SZ[r]|(A^v^r)&16|(n?4:0)|2|F&1;rep=n!==0&&r!==0}
        else if(z===2){wr(h,inp(C|B<<8));B=B-1&255;srp(2,h+d);F=SZ[B]|2|F&1;rep=B!==0}else{const v=rd(h);B=B-1&255;outp(C|B<<8,v);srp(2,h+d);F=SZ[B]|2|F&1;rep=B!==0}if(y>=6&&rep){PC=PC-2&0xffff;cy+=5}return}
      if(x!==1){cy+=8;return}
      switch(z){case 0:{cy+=12;const v=inp(C|B<<8);if(y!==6)set(y,v,1);F=SZ[v]|PT[v]|F&1;break}case 1:cy+=12;outp(C|B<<8,y===6?0:get(y,1));break;
        case 2:{cy+=15;const h=H<<8|L,v=rp(p),k=F&1;let t,r;if(y&1){t=h+v+k;r=t&0xffff;F=((h^r)&(v^r)&0x8000?4:0)|(t>0xffff?1:0)}else{t=h-v-k;r=t&0xffff;F=((h^v)&(h^r)&0x8000?4:0)|2|(t<0?1:0)}F|=r>>8&128|(r?0:64)|(h^v^r)>>8&16;H=r>>8;L=r&255;break}
        case 3:{cy+=20;const a=f16();if(y&1)srp(p,r16(a));else w16(a,rp(p));break}case 4:{cy+=8;const v=A;A=0;alu(2,v);break}case 5:cy+=14;PC=pop();if1=if2;break;case 6:cy+=8;im=[0,0,1,2][y&3];break;
        default:if(y===0){cy+=9;I=A}else if(y===1){cy+=9;Rr=A}else if(y===2||y===3){cy+=9;A=y===2?I:Rr;F=SZ[A]|(if2?4:0)|F&1}else if(y===4){cy+=18;const h=H<<8|L,v=rd(h);wr(h,(v>>4|A<<4)&255);A=A&240|v&15;F=SZ[A]|PT[A]|F&1}else if(y===5){cy+=18;const h=H<<8|L,v=rd(h);wr(h,(v<<4|A&15)&255);A=A&240|v>>4;F=SZ[A]|PT[A]|F&1}else cy+=8}};
    c.reset=()=>{PC=0;I=Rr=0;if1=if2=im=halt=ei=0;SP=0xffff;c.nmi=0};c.pc=()=>PC;
    c.run=()=>{cy=0;if(c.nmi){c.nmi=0;halt=0;if1=0;push(PC);PC=0x66;return 11}if(c.irq&&if1&&!ei){halt=0;if1=if2=0;push(PC);PC=im===2?r16(I<<8|255):0x38;return im===2?19:13}ei=0;if(halt)return 4;
      let q=f8();ix=0;mem=-1;Rr=Rr&128|Rr+1&127;while(q===0xdd||q===0xfd){ix=q===0xdd?1:2;cy+=4;q=f8()}
      const x=q>>6,y=q>>3&7,z=q&7,p=y>>1;
      if(x===1){if(q===0x76){halt=1;return cy+4}cy+=z===6||y===6?7:4;const pl=z===6||y===6;const v=get(z,pl);set(y,v,pl);return cy}
      if(x===2){cy+=z===6?7:4;alu(y,get(z));return cy}
      if(x===0){cy+=Z0[q];switch(z){case 0:if(y===0);else if(y===1){let t=A;A=alt[7];alt[7]=t;t=F;F=alt[6];alt[6]=t}else if(y===2){const d=s8(f8());B=B-1&255;if(B){PC=PC+d&0xffff;cy+=5}}else{const d=s8(f8());if(y===3)PC=PC+d&0xffff;else if(cond(y-4)){PC=PC+d&0xffff;cy+=5}}break;
          case 1:if(y&1){const a=HL(),v=rp(p),t=a+v;F=F&0xc4|(a^v^t)>>8&16|(t>0xffff?1:0);setHL(t&0xffff)}else srp(p,f16());break;
          case 2:switch(y){case 0:wr(B<<8|C,A);break;case 1:A=rd(B<<8|C);break;case 2:wr(D<<8|E,A);break;case 3:A=rd(D<<8|E);break;case 4:w16(f16(),HL());break;case 5:setHL(r16(f16()));break;case 6:wr(f16(),A);break;default:A=rd(f16())}break;
          case 3:srp(p,rp(p)+(y&1?-1:1));break;case 4:{const v=get(y),r=v+1&255;F=SZ[r]|((v&15)===15?16:0)|(v===127?4:0)|F&1;set(y,r);break}case 5:{const v=get(y),r=v-1&255;F=SZ[r]|((v&15)===0?16:0)|(v===128?4:0)|2|F&1;set(y,r);break}
          case 6:if(y===6){const a=adr();wr(a,f8())}else set(y,f8());break;
          default:switch(y){case 0:{const k=A>>7;A=A<<1&255|k;F=F&0xc4|k;break}case 1:{const k=A&1;A=A>>1|k<<7;F=F&0xc4|k;break}case 2:{const k=A>>7;A=A<<1&255|F&1;F=F&0xc4|k;break}case 3:{const k=A&1;A=A>>1|(F&1)<<7;F=F&0xc4|k;break}
            case 4:{let k=0,cc=F&1;if(F&16||(A&15)>9)k=6;if(cc||A>0x99){k|=0x60;cc=1}const a=A,r=F&2?A-k&255:A+k&255;F=SZ[r]|PT[r]|(a^r)&16|F&2|cc;A=r;break}case 5:A=~A&255;F|=18;break;case 6:F=F&0xc4|1;break;default:F=F&0xc4|(F&1?16:0)|(F&1^1)}}return cy}
      cy+=Z3[q&63];switch(z){case 0:if(cond(y)){PC=pop();cy+=6}break;case 1:if(!(y&1)){const v=pop();if(p===3){A=v>>8;F=v&0xd7}else srp(p,v)}else if(p===0)PC=pop();else if(p===1){const t=[B,C,D,E,H,L];[B,C,D,E,H,L]=alt;for(let i=0;i<6;i++)alt[i]=t[i]}else if(p===2)PC=HL();else SP=HL();break;
        case 2:{const a=f16();if(cond(y))PC=a;break}case 3:switch(y){case 0:PC=f16();break;case 1:cb();break;case 2:outp(f8()|A<<8,A);break;case 3:A=inp(f8()|A<<8);break;case 4:{const v=r16(SP);w16(SP,HL());setHL(v);break}case 5:{const t=D<<8|E,h=H<<8|L;srp(1,h);H=t>>8;L=t&255;break}case 6:if1=if2=0;break;default:if1=if2=1;ei=1}break;
        case 4:{const a=f16();if(cond(y)){push(PC);PC=a;cy+=7}break}case 5:if(!(y&1))push(p===3?A<<8|F:rp(p));else if(p===0){const a=f16();push(PC);PC=a}else if(p===2)ed();break;case 6:alu(y,f8());break;default:push(PC);PC=y*8}
      return cy};return c}
  // ---- the display board with 128 x 16 dots (Checkpoint to Hook): its own processor draws the picture dot by dot
  function deDmd16(rom){const ram=new Uint8Array(0x2000),fr=[new Uint8Array(2048),new Uint8Array(2048)],top=rom.length-0x4000;let bank=0,blnk=0,rdat=0,rclk=0,row=0,last=0,test=1,hi=0,lo=0,lh=0,ll=0,ncmd=0,cmd=0,ctrl=0,cyc=0,tN=512;const d={busy:0,status:0,frameNo:0,pic:new Uint8Array(2048)};
    const setB=(b,v)=>{bank=bank&~b|(v?b:0);off=((bank&7)*0x4000)%rom.length};let off=0;const bsy=v=>{d.busy=v;cpu.irq=v};
    const line=()=>{if(!blnk)return;if(row){let n=31-Math.clz32(row);const y=n>>1,o=y*128+(n&1)*64,put=f=>{for(let i=0;i<32;i++){f[o+i]=lh>>>(31-i)&1;f[o+32+i]=ll>>>(31-i)&1}};if(last!==row)put(fr[1]);put(fr[0]);last=row}else{for(let i=0;i<2048;i++)d.pic[i]=fr[0][i]+fr[1][i]*2;d.frameNo++}};
    const cpu=cpuZ80(a=>a<0x4000?rom[top+a]:a<0x8000?rom[off+a-0x4000]:a<0xa000?ram[a-0x8000]:255,(a,v)=>{if(a>=0x8000&&a<0xa000)ram[a-0x8000]=v},p=>{if((p&0x84)===0x80){bsy(0);return cmd}return 255},(p,v)=>{p&=255;
      switch(p&0x84){case 0:v=v>>((p&3)*2)&3;hi=hi<<2|lo>>>30;lo=lo<<2|v;break;case 4:lh=hi;ll=lo;line();break;case 0x84:v&=1;switch(p&0xdc){case 0x84:setB(1,!v);break;case 0x8c:setB(2,!v);break;case 0x94:setB(4,!v);break;case 0x9c:blnk=v;line();break;case 0xc4:d.status=v;break;case 0xcc:rdat=v;break;case 0xd4:if(rclk&&!v)row=row<<1|rdat;rclk=v;line();break;case 0xdc:test=v;if(!v)bsy(1)}}});
    d.reset=()=>{setB(7,1);blnk=d.status=rdat=rclk=row=last=0;hi=lo=lh=ll=0;test=1;bsy(0);tN=512;cpu.reset()};
    d.data=v=>{ncmd=v};d.ctrl=v=>{if(v&~ctrl&1){cmd=ncmd;bsy(1)}if(ctrl&~v&2)d.reset();ctrl=v};d.cpu=cpu;
    d.run=n=>{cyc+=n;while(cyc>0){const k=cpu.run();cyc-=k;if((tN-=k)<=0){tN+=2048;cpu.nmi=1}}};d.reset();return d}
  // ---- the display board of 1992 to 1994 (Star Wars to Guns N' Roses): 128 x 32 dots, a 6809 at 2 MHz with 32 KB of memory and a 6845 that shows two pictures by turns, the first for twice as long as the second
  function deDmd32(rom){const ram=new Uint8Array(0x8000),reg=new Uint8Array(32),top=rom.length-0x8000;let rb=0,off=0,adr=0,ncmd=0,cmd=0,ctrl=0,cyc=0,tN=0;const d={busy:0,status:0,frameNo:0,pic:new Uint8Array(4096),tall:true,clk:2};
    const bank=v=>{rb=(v>>5)*0x1000;off=((v&31)*0x4000)%rom.length};
    const cpu=cpu6809(a=>{if(a>=0x8000)return rom[top+a-0x8000];if(a>=0x4000)return rom[off+a-0x4000];if(a<0x2000)return ram[0x6000+a];/* the program's own memory is the last 8 KB */if(a<0x3000)return ram[rb+a-0x2000];if(a&2){d.busy=0;cpu.irq=0;return cmd}return a&1?reg[adr]:0},
      (a,v)=>{if(a>=0x8000)return;if(a>=0x4000){d.status=v&15;return}if(a<0x2000)ram[0x6000+a]=v;else if(a<0x3000)ram[rb+a-0x2000]=v;else switch(a&3){case 0:adr=v&31;break;case 1:reg[adr]=v;break;case 2:bank(v)}});cpu.holdFirq=true;
    const show=()=>{const base=reg[12]<<8|reg[13],p=rb+(base<<2&0x7c00)&0x7c00;let n=0,ch=0;for(let i=0;i<512;i++){const x=ram[p+i],y=ram[p+512+i];for(let k=7;k>=0;k--){const v=(x>>k&1)*2+(y>>k&1);if(d.pic[n]!==v){d.pic[n]=v;ch=1}n++}}if(ch)d.frameNo++;if(reg[14]|reg[15])cpu.firq=1};
    d.reset=()=>{bank(0);d.busy=d.status=0;cpu.reset()};d.cpu=cpu;d.ram=ram;d.reg=reg;
    d.data=v=>{ncmd=v};d.ctrl=v=>{if(v&~ctrl&1){cmd=ncmd;d.busy=1;cpu.irq=1}if(ctrl&~v&2)d.reset();ctrl=v};
    d.run=n=>{cyc+=n;while(cyc>0){const k=cpu.run();cyc-=k;if((tN+=k)>=25620){tN-=25620;show()}}};d.reset();return d}
  // ---- the whole machine. rom: 64 KB, the program at 4000-FFFF; o.dmd: the display board's ROM, else two rows of 16 characters of 16 segments
  function dataEast(rom,o){const ram=new Uint8Array(0x2000),sw=new Uint8Array(9),io=new Uint8Array(256),m={ram,io,lamps:new Uint8Array(8),gi:[0,0,0,0,0],sol:0,sol2:0,frameNo:0,de:true,seg:new Uint16Array(32)},dmd=o.dmd?(o.dmd.length>=0x40000?deDmd32:deDmd16)(o.dmd):null,tall=!!(dmd&&dmd.tall);m.ext=0;let snd=null,xN=0,xOr=0,x1=0;
    let row=0,col=0,lastL=0,cyc=0,lampA=new Uint8Array(8),lampB=new Uint8Array(8),bits1=0,bits2=0,ssOn=0,ssEn=0,sNow=0,sOr=0,s1=0,swCol=0,dig=0,sCmd=0,btn=0,tI=0,tV=0,vb=0,sA=new Uint16Array(32),sB=new Uint16Array(32),irqT=0;
    const lampTo=()=>{if(cyc-lastL>60)for(let c=0;c<8;c++)if(col>>c&1)lampA[c]|=row;lastL=cyc};
    const sols=()=>{let v=bits1|bits2<<8;if(v&0x200)v=v&0xff00|(v&255)<<24;if(ssEn)v|=1<<22|ssOn<<16;sNow=v>>>0;sOr=(sOr|sNow)>>>0},ss=(n,v)=>{if(v)ssOn&=~(1<<n);else ssOn|=1<<n;sols()};
    let pend=null;const seg=(i,hi,v)=>{if(pend){const p=pend;pend=null;if(!(p[0]===i&&p[1]===hi&&v===0&&cyc-p[2]<=16))sA[p[0]]|=p[1]?0xff00:0xff}if(v===255)pend=[i,hi,cyc];else sA[i]|=hi?v<<8:v};  /* all segments on for an instant is a slip of the program that a real display doesn't show */
    const P=[pia6821({ob:v=>{bits2=v;sols()},cb2:v=>{ssEn=v?0:1;sols()}}),
      pia6821({oa:v=>{lampTo();row=~v&255},ob:v=>{lampTo();col=v},ca2:v=>ss(3,v),cb2:v=>ss(4,v)}),
      pia6821({ra:()=>0,oa:v=>{v&=15;if(v!==dig){sB[dig]=sA[dig];sB[16+dig]=sA[16+dig];dig=v;sA[v]=sA[16+v]=0}},ob:v=>{if(tall){xN=v;xOr|=v}  /* the printer's lines work extra coils (Guns N' Roses' magnets) */else if(!dmd)seg(16+dig,0,v)}}),
      dmd?pia6821({rb:()=>tall?dmd.busy<<7|dmd.status<<3:255,oa:v=>dmd.data(v),ob:v=>dmd.ctrl(v),ca2:v=>ss(5,v),cb2:v=>ss(1,v)}):pia6821({oa:v=>seg(dig,1,v),ob:v=>seg(dig,0,v),ca2:v=>ss(5,v),cb2:v=>ss(1,v)}),
      pia6821({ra:()=>{for(let c=0;c<8;c++)if(swCol>>c&1)return sw[c];return 0},ob:v=>{swCol=v},ca2:v=>ss(0,v),cb2:v=>ss(2,v)}),
      pia6821({ra:()=>dmd&&!tall?dmd.busy|dmd.status<<1:0,oa:v=>{if(!dmd)seg(16+dig,1,v)},ob:v=>{sCmd=v},cb2:v=>{if(!v&&snd)snd.write(sCmd)}})];
    const pi=a=>a>=0x2100&&a<0x2104?0:a>=0x2400&&a<0x3404&&!(a&0x3fc)?(a-0x2000>>10):-1;m.P=P;
    const rd=a=>a>=0x4000?rom[a]:a<0x2000?ram[a]:(a=a|0,pi(a)>=0?P[pi(a)].read(a&3):255),wr=(a,v)=>{if(a<0x2000)ram[a]=v;else if(a===0x2200){bits1=v;sols()}else{const n=pi(a);if(n>=0)P[n].write(a&3,v)}};
    const cpu=cpu6808(rd,wr);m.cpu=cpu;m.dmd=dmd;
    const frame=()=>{vb^=1;const f=ssEn?btn:0;m.sol2=(f&1?3:0)|(f&2?12:0)|(f&4?0x30:0)|(f&8?0xc0:0);m.sol=(sOr|s1)>>>0;s1=sOr;sOr=sNow;m.ext=xOr|x1;x1=xOr;xOr=xN;if(vb){lampTo();for(let i=0;i<8;i++){m.lamps[i]=lampA[i];lampA[i]=0}if(!dmd){let ch=0;for(let i=0;i<32;i++)if(sB[i]!==m.seg[i]){m.seg[i]=sB[i];ch=1}if(ch)m.frameNo++}}if(dmd)m.frameNo=dmd.frameNo};
    m.run=n=>{let left=n/2;while(left>0){let k=0;while(k<24){cpu.irq=irqT>0||P[0].irq|P[1].irq|P[2].irq|P[3].irq|P[4].irq|P[5].irq?1:0;const q=cpu.run();k+=q;cyc+=q;if(irqT>0&&(irqT-=q)<=0){P[2].ca1(1);P[2].cb1(1)}if((tI+=q)>=928){tI-=928;irqT=32;P[2].ca1(sw[8]&1?0:1);P[2].cb1(sw[8]>>1&1)}}
      if(dmd)dmd.run(k*(dmd.clk||4));if((tV+=k)>=16667){tV-=16667;frame()}left-=k;if(snd)snd.sync(k*2)}};
    m.reset=()=>{for(const p of P)p.reset();bits1=bits2=ssOn=ssEn=0;sols();cpu.reset();if(dmd)dmd.reset();if(snd)snd.reset()};
    // switches 1-64; -7 and -6 the black and the green button inside the coin door; the flipper buttons (82 right, 84 left, 86 and 88 upper) also press the machine's own flipper switches
    m.setSw=(n,on)=>{if(n===-7||n===-6){const b=n===-7?1:2;if(on)sw[8]|=b;else sw[8]&=~b;return}if(n>=81&&n<=88){const b={82:1,84:2,86:4,88:8}[n];if(!b)return;if(on)btn|=b;else btn&=~b;const q=o.flip||[15,16];if(b<3)m.setSw(q[b===2?0:1],on);return}if(n<1||n>64)return;n--;if(on)sw[n>>3]|=1<<(n&7);else sw[n>>3]&=~(1<<(n&7))};
    m.getSw=n=>n===-7?!!(sw[8]&1):n===-6?!!(sw[8]&2):n>=81&&n<=88?!!(btn&({82:1,84:2,86:4,88:8}[n]||0)):n>0&&n<65?!!(sw[n-1>>3]>>(n-1&7)&1):false;
    m.pixels=out=>{out.fill(0);if(dmd)out.set(dmd.pic,tall?0:1024);return out};
    m.setSound=s=>{snd=s;m.snd=s};return m}
  // ==== Williams and Bally, 1986-1990 ("System 11"): the board that Data East's was modeled on, so its parts are the same with other wiring. Learned from PinMAME (s11.c, wmssnd.c, BSD-3-Clause); our own code.
  // rom: 64 KB, the program at 4000-FFFF. o.mux: the coil whose relay turns coils 1-8 into the flashers 25-32; o.rk: Road Kings' own set of those; o.ss: the switches that fire the special coils 17-22 by themselves;
  // o.low: the lower display row has 16 segments too, o.inv: its lines are inverted; o.lay: where the digits stand (LAY11); o.sw2: switch 2 tells the relay's place; o.fans: coils on the sound lines (Whirlwind); o.dly: sound commands dropped at the start
  const RG=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i),LAY11={7:[...RG(1,7),...RG(9,15),...RG(17,23),...RG(25,31),0,8,16,24],taxi:[...RG(0,31),...RG(81,87)],polic:[...RG(80,87),...RG(0,31)],rvrbt:[...RG(81,87),...RG(92,95),...RG(0,15)]};  // the order the display's characters are counted in; 64 and up: the upper half of a character's 16 lines
  function sys11(rom,o){const ram=new Uint8Array(0x2000),sw=new Uint8Array(9),io=new Uint8Array(256),m={ram,io,lamps:new Uint8Array(8),gi:[0,0,0,0,0],sol:0,sol2:0,ext:0,frameNo:0,de:true,s11:true,lay:o.lay,seg:new Uint16Array((LAY11[o.lay]||{length:32}).length)};let snd=null,xN=0,xOr=0,x1=0,drop=o.dly||0;
    let row=0,col=0,lastL=0,cyc=0,bits1=0,bits2=0,ssOn=0,ssEn=0,sNow=0,sOr=0,s1=0,swCol=0,dig=0,sCmd=0,sCmd0=0,btn=0,tI=0,tV=0,vb=0,irqT=0;const lampA=new Uint8Array(8),sA=new Uint16Array(32),sB=new Uint16Array(32),lay=LAY11[o.lay]||null,mux=o.mux?1<<o.mux-1:0,own=(o.ss||[]).map(n=>n||0);
    const lampTo=()=>{if(cyc-lastL>60)for(let c=0;c<8;c++)if(col>>c&1)lampA[c]|=row;lastL=cyc};
    const sols=()=>{let v=bits1|bits2<<8;if(v&mux)v=o.rk?v&0x8fef|(v&0x10)<<20|(v&0x7000)<<13:v&0xff00|(v&255)<<24;if(ssEn)v|=1<<22|ssOn<<16;sNow=v>>>0;sOr=(sOr|sNow)>>>0},ss=(n,v)=>{if(v)ssOn&=~(1<<n);else ssOn|=1<<n;sols()};
    let pend=null;const inv=o.inv?255:0,seg=(i,hi,v)=>{v^=inv;if(pend){const p=pend;pend=null;if(!(p[0]===i&&p[1]===hi&&v===0&&cyc-p[2]<=16))sA[p[0]]|=p[1]?0xff00:0xff}if(v===255)pend=[i,hi,cyc];else sA[i]|=hi?v<<8:v},com=(i,v)=>{if(v)sA[i]|=0x80};
    const P=[pia6821({oa:v=>{sCmd0=v},ob:v=>{bits2=v;sols()},ca2:v=>{if(!v&&snd)snd.write(256|sCmd0)},cb2:v=>{ssEn=v?0:1;sols()}}),
      pia6821({oa:v=>{lampTo();row=~v&255},ob:v=>{lampTo();col=v},ca2:v=>ss(5,v),cb2:v=>ss(4,v)}),
      pia6821({ra:()=>0,oa:v=>{v&=15;if(v!==dig){sB[dig]=sA[dig];sB[16+dig]=sA[16+dig];dig=v;sA[v]=sA[16+v]=0}},ob:v=>seg(16+dig,0,v),ca2:v=>com(16+dig,v),cb2:v=>com(dig,v)}),
      pia6821({oa:v=>seg(dig,1,v),ob:v=>seg(dig,0,v),ca2:v=>ss(1,v),cb2:v=>ss(2,v)}),
      pia6821({ra:()=>{let q=0;for(let c=0;c<8;c++)if(swCol>>c&1)q|=sw[c];return q},ob:v=>{swCol=v},ca2:v=>ss(0,v),cb2:v=>ss(3,v)}),
      pia6821({rb:()=>snd?snd.read():0,oa:v=>{if(o.low)seg(16+dig,1,v)},ob:v=>{sCmd=v},cb2:v=>{if(v)return;if(o.fans&&!(sCmd&0xe0)){xN=~sCmd&31;xOr|=xN}else if(drop)drop--;else if(snd)snd.write(sCmd)}})];
    const pi=a=>a>=0x2100&&a<0x2104?0:a>=0x2400&&a<0x3404&&!(a&0x3fc)?(a-0x2000>>10):-1;m.P=P;
    const rd=a=>a>=0x4000?rom[a]:a<0x2000?ram[a]:pi(a)>=0?P[pi(a)].read(a&3):255,wr=(a,v)=>{if(a<0x2000)ram[a]=v;else if(a===0x2200){bits1=v;sols()}else{const n=pi(a);if(n>=0)P[n].write(a&3,v)}};
    const cpu=cpu6808(rd,wr);m.cpu=cpu;
    const frame=()=>{vb^=1;const f=ssEn?btn:0;m.sol2=(f&1?3:0)|(f&2?12:0)|(f&4?0x30:0)|(f&8?0xc0:0);if(ssEn)for(let i=0;i<own.length;i++)if(own[i]&&m.getSw(own[i]))sOr|=1<<16+i;m.sol=(sOr|s1)>>>0;s1=sOr;sOr=sNow;m.ext=xOr|x1;x1=xOr;xOr=xN;if(o.sw2)m.setSw(2,!!(m.sol&mux));
      if(vb){lampTo();for(let i=0;i<8;i++){m.lamps[i]=lampA[i];lampA[i]=0}let ch=0;for(let i=0;i<m.seg.length;i++){const q=lay?lay[i]:i,v=q>63?sB[q-64]>>8:sB[q];if(v!==m.seg[i]){m.seg[i]=v;ch=1}}if(ch)m.frameNo++}};
    m.run=n=>{let left=n/2;while(left>0){let k=0;while(k<24){cpu.irq=irqT>0||P[0].irq|P[1].irq|P[2].irq|P[3].irq|P[4].irq|P[5].irq?1:0;const q=cpu.run();k+=q;cyc+=q;if(irqT>0&&(irqT-=q)<=0){P[2].ca1(0);P[2].cb1(0)}if((tI+=q)>=928){tI-=928;irqT=32;P[2].ca1(sw[8]&1);P[2].cb1(sw[8]>>1&1)}}
      if((tV+=k)>=16667){tV-=16667;frame()}left-=k;if(snd)snd.sync(k*2)}};
    m.reset=()=>{for(const p of P)p.reset();bits1=bits2=ssOn=ssEn=0;drop=o.dly||0;sols();cpu.reset();if(snd)snd.reset()};
    // switches 1-64; -7 the "advance" button, -6 the up/down one inside the coin door; the flipper buttons (82 right, 84 left) also press the machine's own flipper switches
    m.setSw=(n,on)=>{if(n===-7||n===-6){const b=n===-7?1:2;if(on)sw[8]|=b;else sw[8]&=~b;return}if(n>=81&&n<=88){const b={82:1,84:2,86:4,88:8}[n];if(!b)return;if(on)btn|=b;else btn&=~b;const q=o.flip||[58,57];if(b<3)m.setSw(q[b===2?0:1],on);return}if(n<1||n>64)return;n--;if(on)sw[n>>3]|=1<<(n&7);else sw[n>>3]&=~(1<<(n&7))};
    m.getSw=n=>n===-7?!!(sw[8]&1):n===-6?!!(sw[8]&2):n>=81&&n<=88?!!(btn&({82:1,84:2,86:4,88:8}[n]||0)):n>0&&n<65?!!(sw[n-1>>3]>>(n-1&7)&1):false;
    m.pixels=out=>{out.fill(0);return out};m.setSound=s=>{snd=s;m.snd=s};return m}
  // ==== Williams, 1977-1984 ("System 3" to "System 7"): the forerunner of System 11, with plain numbers of 7 bars for the scores and one small sound board. Learned from PinMAME (s4.c, s6.c, s7.c, wmssnd.c, BSD-3-Clause); our own code.
  // rom: 64 KB, the program in its upper half (the address line A15 isn't connected). o.sys: 4 (also 3), 6 or 7; o.ss: the switches that fire the special coils from 17 on by themselves; o.sb: how the sound lines are wired on the first ones; o.s6snd: System 7 with a System 6 sound board
  const LAYO={w6:[...RG(0,5),...RG(8,13),...RG(20,25),...RG(28,33),14,15,6,7],w7:[...RG(1,7),...RG(9,15),...RG(21,27),...RG(29,35),0,8,20,28],w7b:[...RG(21,27),...RG(29,35),...RG(1,7),...RG(9,15),0,8,20,28],wf:[...RG(0,13),...RG(20,33),34,35,14,15]},BCD7=[63,6,91,79,102,109,125,7,127,111,0,0,0,0,0,0];
  function sysOld(rom,o){const S7=o.sys===7,ram=new Uint8Array(0x2000),sw=new Uint8Array(9),io=new Uint8Array(256),lay=LAYO[o.lay]||LAYO.w6,m={ram,io,lamps:new Uint8Array(8),gi:[0,0,0,0,0],sol:0,sol2:0,ext:0,frameNo:0,de:true,s11:true,lay:o.lay,seg:new Uint16Array(lay.length)};let snd=null,dip0=o.dip===undefined?2:o.dip&7;
    let row=0,col=0,lastL=0,cyc=0,bits1=0,bits2=0,ssOn=0,ssEn=0,sNow=0,sOr=0,s1=0,swCol=0,dig=0,btn=0,tI=0,tV=0,vb=0,irqT=0,sCmd=-1,bA=0;const lampA=new Uint8Array(8),sA=new Uint16Array(40),sB=new Uint16Array(40),cA=new Uint8Array(40),own=(o.ss||[]).map(n=>n||0),sb=o.sb||0;
    const lampTo=()=>{if(cyc-lastL>60)for(let c=0;c<8;c++)if(col>>c&1)lampA[c]|=row;lastL=cyc};
    const sols=()=>{let v=bits1|bits2<<8;if(ssEn)v|=1<<(S7?24:22)|(ssOn&(S7?255:63))<<16;sNow=v>>>0;sOr=(sOr|sNow)>>>0},ss=(n,v)=>{if(v)ssOn&=~(1<<n);else ssOn|=1<<n;sols()};
    // the sound lines hold a number for a while: only a change of it is handed on
    const say=d=>{let v;if(sb&2){v=0x30|d&15|(d&16)<<3|(dip0&2?0:0x40);if(sb&4)v=v&0xef|(d&0x40)>>2;if(sb&8)v=v&0xdf|bA&0x20;if(sb&16)v=v&0x7f|bA&0x80}else v=d&31|dip0<<5;v&=255;if(v===sCmd)return;sCmd=v;if(snd)snd.write(v)};
    const digit=v=>{v&=15;if(v===dig)return;sB[dig]=sA[dig];sB[20+dig]=sA[20+dig];dig=v;sA[v]=sA[20+v]=0},bcd=v=>{sA[dig]|=BCD7[v>>4];sA[20+dig]|=BCD7[v&15]};
    const P=[pia6821({ra:()=>255,oa:digit,ob:bcd,cb2:v=>ss(5,v)}),
      pia6821({ra:()=>{let q=0;for(let c=0;c<8;c++)if(swCol>>c&1)q|=sw[c];return q},ob:v=>{swCol=v},ca2:v=>ss(3,v),cb2:v=>ss(2,v)}),
      pia6821({oa:v=>{lampTo();row=~v&255},ob:v=>{lampTo();col=v},ca2:v=>ss(1,v),cb2:v=>ss(0,v)}),
      pia6821({oa:v=>{bits1=v;sols();if(sb&24){bA=sb&8?(~v&0x40)>>1:(~v&0x10)<<3;say(~bits2&255)}},ob:v=>{bits2=v;sols();if(!S7||o.s6snd)say(~v&255)},ca2:v=>ss(4,v),cb2:v=>{ssEn=v?1:0;sols()}}),
      pia6821({ra:()=>255,rb:()=>0x3f,oa:v=>{if(!o.s6snd)say(v)},ob:v=>{if(v&0x80)cA[1+dig]=1;if(v&0x40)cA[21+dig]=1},ca2:v=>ss(7,v),cb2:v=>ss(6,v)})];m.P=P;
    const pi=a=>a&0x3fc?-1:(a>>10)===10&&a<0x2804?0:a>=0x3000&&a<0x3004?1:a>=0x2400&&a<0x2404?2:-1,pin=a=>a>=0x2200&&a<0x2204?3:S7&&a>=0x2100&&a<0x2104?4:pi(a);
    // the settings are kept in a memory of 4 bits a byte: the upper ones read as set
    const at=a=>S7&&a<0x100?a+0x1000:a;
    const rd=a=>{if(a&0x8000||a>=0x5000)return rom[a|0x8000];if(a<0x200)return ram[at(a)];if(S7&&a>=0x1000&&a<0x1400)return ram[a];const n=pin(a);return n>=0?P[n].read(a&3):255},wr=(a,v)=>{if(a<0x100)ram[at(a)]=v;else if(a<0x200)ram[a]=v|0xf0;else if(S7&&a>=0x1000&&a<0x1400)ram[a]=v;else{const n=pin(a);if(n>=0)P[n].write(a&3,v)}};
    const cpu=cpu6808(rd,wr);m.cpu=cpu;
    const frame=()=>{vb^=1;const f=ssEn?btn:0;m.sol2=(f&1?3:0)|(f&2?12:0)|(f&4?0x30:0)|(f&8?0xc0:0);if(ssEn)for(let i=0;i<own.length;i++)if(own[i]&&m.getSw(own[i]))sOr|=1<<16+i;m.sol=(sOr|s1)>>>0;s1=sOr;sOr=sNow;
      if(vb){lampTo();for(let i=0;i<8;i++){m.lamps[i]=lampA[i];lampA[i]=0}let ch=0;for(let i=0;i<lay.length;i++){const q=lay[i],v=sB[q]?sB[q]|(cA[q]?128:0):0;if(v!==m.seg[i]){m.seg[i]=v;ch=1}}cA.fill(0);if(ch)m.frameNo++}};
    m.run=n=>{let left=n/2;const T1=o.sys===4?969:928;while(left>0){let k=0;while(k<24){cpu.irq=irqT>0||o.sys!==4&&(P[0].irq|P[1].irq|P[2].irq|P[3].irq|P[4].irq)?1:0;const q=cpu.run();k+=q;cyc+=q;if(irqT>0&&(irqT-=q)<=0){P[0].ca1(0);P[0].cb1(0)}if((tI+=q)>=T1){tI-=T1;irqT=32;P[0].ca1(sw[8]&1);P[0].cb1(sw[8]>>1&1)}}
      /* the processor runs at 0.895 MHz here, not at the 1 MHz the rest of the program counts in */if((tV+=k)>=14915){tV-=14915;frame()}left-=k*1.11746;if(snd)snd.sync(k*2.23492)}};
    m.reset=()=>{P[0].ca1(0);P[0].cb1(0);for(const p of P)p.reset();/* in this order: a change on those lines after it would count as the advance button, and the machine starts with its tests */bits1=bits2=ssOn=ssEn=dig=0;sCmd=-1;sA.fill(0);sB.fill(0);sols();cpu.reset();if(snd)snd.reset()};
    // switches 1-64; -7 the "advance" button, -6 auto/manual; the flipper buttons (82 right, 84 left) also press the machine's own flipper switches where it has them
    m.setSw=(n,on)=>{if(n===-7||n===-6){const b=n===-7?1:2;if(on)sw[8]|=b;else sw[8]&=~b;return}if(n>=81&&n<=88){const b={82:1,84:2,86:4,88:8}[n];if(!b)return;if(on)btn|=b;else btn&=~b;const q=o.flip||[0,0];if(b<3)m.setSw(q[b===2?0:1],on);return}if(n<1||n>64)return;n--;if(on)sw[n>>3]|=1<<(n&7);else sw[n>>3]&=~(1<<(n&7))};
    m.getSw=n=>n===-7?!!(sw[8]&1):n===-6?!!(sw[8]&2):n>=81&&n<=88?!!(btn&({82:1,84:2,86:4,88:8}[n]||0)):n>0&&n<65?!!(sw[n-1>>3]>>(n-1&7)&1):false;
    m.pixels=out=>{out.fill(0);return out};m.setSound=s=>{snd=s;m.snd=s};return m}
  // its sound board: a 6808 with 128 bytes of memory, one 8-bit output and, on some, a voice. roms: {cpu,s7,s5,s6,s4}, idle: the number on the lines when nothing is asked
  function oldSound(roms){const V=cvsd(),b={rate:55930.39,out:new Float32Array(2)},R=new Uint8Array(0x8000).fill(255),ram=new Uint8Array(128),mask=roms.sb&2?0xbf:0x1f;for(let p=0x7000;p<0x8000;p+=roms.cpu.length)R.set(roms.cpu.subarray(0,0x8000-p),p);for(const [k,a] of [['s7',0x3000],['s5',0x4000],['s6',0x5000],['s4',0x6000]])if(roms[k])R.set(roms[k].subarray(0,0x1000),a);
    let lat=255,dac=128,q=[],h=0,acc=0,f1=0,f2=0,dc=0,g=0;const p=pia6821({rb:()=>lat,oa:v=>{dac=v},ca2:v=>V.set(v),cb2:v=>{if(v)V.clk()}});
    const c=cpu6808(a=>{a&=0x7fff;return a<128?ram[a]:a>=0x400&&a<0x404?p.read(a&3):a>=0x3000?R[a]:255},(a,v)=>{a&=0x7fff;if(a<128)ram[a]=v;else if(a>=0x400&&a<0x404)p.write(a&3,v)});
    const put=v=>{lat=v;p.cb1((v&mask)===mask?0:1)};b.cpu=c;b.reset=()=>{q=[];p.reset();put(255);c.reset()};b.command=v=>{q.push(v)};
    // one sample; a number stays on the lines for at least two thousandths of a second
    b.step=()=>{if(h>0)h--;else if(q.length){put(q.shift());h=112}acc+=16;while(acc>0){c.irq=p.irq;acc-=c.run()}f1+=(V.out()-f1)*0.32;f2+=(f1-f2)*0.32;g+=((dac-128)/128*0.3-g)*0.5;const d=f2*0.9+g;dc+=(d-dc)*0.0011;b.out[0]=b.out[1]=d-dc};return b}
  // the speech chip HC-55516: one bit at a time makes the voice. bit(v): the next bit is clocked in
  function cvsd(){let dig=0,sh=0,syl=0,q=0;return {set:v=>{dig=v?1:0},clk(){sh=(sh<<1|dig)&7;q=(q+(dig?1:-1)*0.060586937*syl)*0.939413063;syl=syl*0.984496437+0.015503563*(sh===0||sh===7?1.7:0)},out:()=>q}}
  // ---- the two sound boards of System 11, both at once. c: 6809 with FM music, speech and a plain 8-bit output (u4,u19,u20); p: a 6808 on the main board with speech and an 8-bit output (u21,u22), told apart by bit 8 of the command
  function s11Sound(roms,reply){const ym=ym2151(on=>pc.ca1(on?0:1)),V=cvsd(),W=cvsd(),b={ym,rate:55930.39,out:new Float32Array(2)};let latC=0,latP=0,dacC=128,dacP=128,ck=0,rep=0,qC=[],qP=[],hC=0,hP=0,aC=0,aP=0,f1=0,f2=0,g1=0,g2=0,dc=0;
    const C=new Uint8Array(0x40000).fill(255);[roms.u4,roms.u19,roms.u20].forEach((r,k)=>{if(r&&r.length)for(let p=0;p<0x10000;p+=r.length)C.set(r.subarray(0,0x10000-p),k*0x10000+p)});let off=0;const hasC=!!roms.u4,rc=new Uint8Array(0x2000);
    const pc=pia6821({rb:()=>latC,oa:v=>{dacC=v},ob:v=>{rep=v},ca2:v=>{if(!v)ym.reset()},cb2:v=>{if(!v&&reply)reply(rep)}});
    const cc=cpu6809(a=>a>=0x8000?C[off+a-0x8000]:a<0x2000?rc[a]:a>=0x4000&&a<0x5000?pc.read(a&3):a>=0x2000&&a<0x3000&&a&1?ym.status():255,
      (a,v)=>{if(a<0x2000)rc[a]=v;else if(a<0x3000){if(a&1)ym.data(v);else ym.addr(v)}else if(a>=0x4000&&a<0x5000)pc.write(a&3,v);else if(a>=0x6000&&a<0x6800){V.set(v&1);ck=0}else if(a>=0x6800&&a<0x7000){if(!ck)V.clk();ck=1}else if(a>=0x7800&&a<0x8000)off=((v&3)+((v&8)>>1))%4*0x10000+(v&4?0x8000:0)});
    const M=new Uint8Array(0x10000).fill(255);if(roms.u21){const u=roms.u21;M.set(u.subarray(0,0x8000),u.length<0x8000?0x4000:0)}if(roms.u22){const u=roms.u22;if(u.length<0x8000){M.set(u,0x8000);M.set(u,0xc000)}else M.set(u.subarray(0,0x8000),0x8000)}if(!roms.u21&&roms.u22){M.set(roms.u22.subarray(0,0x4000),0x4000)}
    const hasP=!!(roms.u22||roms.u21),rp=new Uint8Array(0x1000);let b0=0xc000,b1=0x4000;const pp=pia6821({ra:()=>latP,ob:v=>{dacP=v},ca2:v=>{if(v)W.clk()},cb2:v=>W.set(v)});
    const cp=cpu6808(a=>a>=0xc000?M[b1+a-0xc000]:a>=0x8000?M[b0+a-0x8000]:a<0x1000?rp[a]:a>=0x2000&&a<0x2004?pp.read(a&3):255,(a,v)=>{if(a<0x1000)rp[a]=v;else if(a===0x1000){b0=0x8000+((v&1)<<14);b1=(v&2)<<13}else if(a>=0x2000&&a<0x2004)pp.write(a&3,v)});
    let nmiL=0;b.cpu=cc;b.cpu2=cp;b.reset=()=>{qC=[];qP=[];off=0;b0=0xc000;b1=0x4000;pc.reset();pp.reset();ym.reset();cc.reset();cp.reset();nmiL=0};b.command=v=>{(v&256?qP:qC).push(v&255)};
    // one sample. The boards' own mix: speech 100, the 8-bit outputs less, music least
    b.step=()=>{if(qC.length&&--hC<0){latC=qC.shift();pc.cb1(1);pc.cb1(0);hC=40}if(qP.length&&--hP<0){latP=qP.shift();pp.ca1(1);pp.ca1(0);hP=40}
      if(hasC){aC+=35.75882;while(aC>0){const p=pc.irq,k=pc.why;cc.firq=p&&k&1?1:0;const n=p&&k&2?1:0;if(n&&!nmiL)cc.nmi=1;nmiL=n;aC-=cc.run()}ym.step()}
      if(hasP){aP+=17.87941;while(aP>0){cp.irq=pp.irq;aP-=cp.run()}}
      f1+=(V.out()-f1)*0.32;f2+=(f1-f2)*0.32;g1+=(W.out()-g1)*0.32;g2+=(g1-g2)*0.32;const d=(f2+g2)*0.9+(dacC-128)/128*0.38+(dacP-128)/128*0.26;dc+=(d-dc)*0.0004;/* the voice chip keeps its last level when it stops talking: only changes are heard */const s=d-dc;b.out[0]=s+ym.out[0]/32768*0.16;b.out[1]=s+ym.out[1]/32768*0.16};return b}
  // ==== Sega and Stern, 1995-2005 (the "Whitestar" board): one 6809 at 2 MHz, the display board above, and the BSMT2000 sound board. Learned from PinMAME (BSD-3-Clause); our own code.
  // rom: 128 KB, seen 16 KB at a time at 4000, its last 32 KB at 8000. o.dmd: the display's ROM; o.ff: where the program keeps "the flippers are live"; o.led: the ring lights' board of The Lord of the Rings; o.aux: three more coils
  function whitestar(rom,o){const ram=new Uint8Array(0x2000),sw=new Uint8Array(9),io=new Uint8Array(256),NL=o.led?13:10,m={ram,io,lamps:new Uint8Array(NL),gi:[0,0,0,0,0],sol:0,sol2:0,aux:0,frameNo:0,de:true,se:true},dmd=deDmd32(o.dmd),top=rom.length-0x8000,on=new Uint32Array(NL*8);
    let off=0,snd=null,row=0,col=0,cyc=0,lastL=0,swCol=0,btn=0,sNow=0,sOr=0,s1=0,fNow=0,fOr=0,auxD=0,gx=0xff,ledA=0,ledB=0,tI=0,tV=0,vb=0;
    const rev=v=>{v=(v&0x55)<<1|v>>1&0x55;v=(v&0x33)<<2|v>>2&0x33;return (v<<4|v>>4)&255};
    const lampTo=()=>{const t=cyc-lastL;lastL=cyc;if(row&&col)for(let c=0;c<10;c++)if(col>>c&1)for(let r=0;r<8;r++)if(row>>r&1)on[c*8+r]+=t;if(o.led){if((ledB&0xc0)===0x40){for(let r=0;r<8;r++){if(ledA>>r&1)on[80+r]+=t;if(r<3&&ledB>>r&1)on[96+r]+=t}}else if((ledB&0xc0)===0x80)for(let r=0;r<8;r++)if(ledA>>r&1)on[88+r]+=t}};
    const rd=a=>{if(a>=0x8000)return rom[top+a-0x8000];if(a>=0x4000)return rom[off+a-0x4000];if(a<0x2000)return ram[a];
      switch(a){case 0x2000:return sNow>>>8&0x3f|(fNow&1)<<7|(fNow&4)<<4;case 0x2001:return sNow&255;case 0x2002:return sNow>>>16&255;case 0x2003:return sNow>>>24;case 0x2007:return gx&0x20?auxD:0x40;case 0x2008:return col&255;case 0x2009:return col>>8&255;case 0x200a:return rev(row);
        case 0x3000:return ~((btn&2?1:0)|(btn&1?4:0)|(btn&12?16:0)|(sw[8]&0xe0))&255;  /* the flipper buttons, and the buttons inside the coin door */case 0x3100:return 255;case 0x3400:for(let c=0;c<8;c++)if(swCol>>c&1)return ~sw[c]&255;return 255;case 0x3700:return dmd.busy<<7|dmd.status<<3}return 0};
    const wr=(a,v)=>{if(a<0x2000){ram[a]=v;return}if(a>=0x4000)return;switch(a){
      case 0x2000:fNow=(v>>7&1)|(v>>4&4);fOr|=fNow;sNow=(sNow&~0xff00|(v&0x3f)<<8)>>>0;sOr=(sOr|sNow)>>>0;break;case 0x2001:sNow=(sNow&~0xff|v)>>>0;sOr=(sOr|sNow)>>>0;break;case 0x2002:sNow=(sNow&~0xff0000|v<<16)>>>0;sOr=(sOr|sNow)>>>0;break;case 0x2003:sNow=(sNow&0xffffff|v<<24)>>>0;sOr=(sOr|sNow)>>>0;break;
      case 0x2006:case 0x2007:auxD=v;break;case 0x2008:lampTo();col=col&0xff00|v;break;case 0x2009:lampTo();col=col&255|v<<8;break;case 0x200a:lampTo();row=rev(v);break;
      case 0x200b:m.gi[0]=v&1?0:8;if(o.aux&&v&~gx&0x40)m.aux=auxD&7;if(o.led&&(v^gx)&0x80){lampTo();if(v&0x80)ledB=auxD;else ledA=auxD}gx=v;break;
      case 0x3200:off=(v&31)*0x4000%rom.length;break;case 0x3300:swCol=v;break;case 0x3600:dmd.data(v);dmd.ctrl(0);dmd.ctrl(1);break;case 0x3601:dmd.ctrl(v?2:0);break;case 0x3800:if(snd)snd.write(v)}};
    const cpu=cpu6809(rd,wr);cpu.holdFirq=true;m.cpu=cpu;m.dmd=dmd;m.on=on;
    const frame=()=>{vb^=1;m.sol2=(fOr&1?3:0)|(fOr&4?12:0);fOr=fNow;m.sol=((sOr|s1)&~0x4000)>>>0;if(ram[o.ff||0]>0)m.sol|=0x4000;m.sol>>>=0;s1=sOr;sOr=sNow;if(vb){lampTo();for(let c=0;c<NL;c++){let q=0;for(let r=0;r<8;r++){if(on[c*8+r]>(c>9?9000:2600))q|=1<<r;on[c*8+r]=0}m.lamps[c]=q}}m.frameNo=dmd.frameNo};
    m.run=n=>{let left=n;while(left>0){let k=0;while(k<48){const q=cpu.run();k+=q;cyc+=q;if((tI+=q)>=2049){tI-=2049;cpu.firq=1}}dmd.run(k);if((tV+=k)>=33333){tV-=33333;frame()}left-=k;if(snd)snd.sync(k)}};
    m.reset=()=>{off=0;sNow=sOr=s1=fNow=fOr=row=col=m.aux=0;gx=255;cpu.reset();dmd.reset();if(snd)snd.reset()};
    // switches 1-64; 0, -1 and -2 the black, green and red button inside the coin door; the flipper buttons 82 right, 84 left, 86 and 88 upper
    m.setSw=(n,v)=>{if(n<=0&&n>=-3){const b=128>>-n;if(v)sw[8]|=b;else sw[8]&=~b;return}if(n>=81&&n<=88){const b={82:1,84:2,86:4,88:8}[n];if(b)btn=v?btn|b:btn&~b;return}if(n<1||n>64)return;n--;if(v)sw[n>>3]|=1<<(n&7);else sw[n>>3]&=~(1<<(n&7))};
    m.getSw=n=>n<=0&&n>=-3?!!(sw[8]&128>>-n):n>=81&&n<=88?!!(btn&({82:1,84:2,86:4,88:8}[n]||0)):n>0&&n<65?!!(sw[n-1>>3]>>(n-1&7)&1):false;
    m.pixels=out=>{out.set(dmd.pic);return out};m.setSound=s=>{snd=s;m.snd=s};return m}
  // ---- sound board 1 (to 1991): 6809, YM2151 music and MSM5205 speech. roms: {cpu,a,b}. One step is one sample of the FM chip (55930 a second)
  const OKS=[];for(let i=0;i<49;i++)OKS.push(Math.floor(16*Math.pow(1.1,i)));const OKI=[-1,-1,-1,-1,2,4,6,8];
  function deSound1(roms,reply){const ram=new Uint8Array(0x2000),R0=roms.cpu,chips=[roms.a,roms.b].map(r=>r&&r.length?r:new Uint8Array(0x10000).fill(255));let chip=chips[0],off=0,latch=0,q=[],h=0,acc=0,data=0,odd=0,nmi=0,rst=1,div=96,mt=0,sig=0,stp=0,msm=0,f1=0;
    const cpu=cpu6809(a=>a>=0x8000?R0[(a-0x8000)%R0.length]:a>=0x4000?chip[(off+a-0x4000)%chip.length]:a<0x2000?ram[a]:a===0x2001?ym.status():a===0x2400?(cpu.firq=0,latch):255,
      (a,v)=>{if(a<0x2000){ram[a]=v;return}switch(a){case 0x2000:ym.addr(v);break;case 0x2001:ym.data(v);break;case 0x2800:chip=chips[v>>2&1];off=(v&1)*0x4000+(v>>1&1)*0x8000+(v>>3&1)*0x10000;div=[96,48,64,0][v>>4&3];rst=v&0x40;if(rst){sig=stp=0}nmi=~v&0x80;break;case 0x3000:data=v;odd=0}});
    const ym=ym2151(on=>{cpu.irq=on}),b={cpu,ram,ym,rate:55930.39,out:new Float32Array(2)};b.reset=()=>{q=[];cpu.reset();ym.reset();rst=1};b.command=v=>{q.push(v)};
    const vck=()=>{if(!rst){const n=data>>4&15,s=OKS[stp];let d=s>>3;if(n&1)d+=s>>2;if(n&2)d+=s>>1;if(n&4)d+=s;sig+=n&8?-d:d;sig=sig>2047?2047:sig<-2048?-2048:sig;stp+=OKI[n&7];stp=stp<0?0:stp>48?48:stp}else sig=0;data=data<<4&255;if(odd&&nmi)cpu.nmi=1;odd^=1};
    b.step=()=>{acc+=35.75882;while(acc>0)acc-=cpu.run();if(!cpu.firq&&q.length&&--h<0){latch=q.shift();cpu.firq=1;h=60}if(div){mt+=384000/55930.39;if(mt>=div){mt-=div;vck()}}ym.step();f1+=(sig/2048-f1)*0.35;b.out[0]=f1*0.55+ym.out[0]/32768*0.5;b.out[1]=f1*0.55+ym.out[1]/32768*0.5};return b}
  // ---- sound board 2 (from Batman on): 6809 and the BSMT2000, which plays 11 samples at a time and one stream of packed speech. roms: {cpu,a,b}: U7, U17, U21. 23952 samples a second
  function deSound2(roms){const ram=new Uint8Array(0x2000),R0=roms.cpu,mem=new Int8Array(0x400000);[roms.a,roms.b,roms.c,roms.d].forEach((r,k)=>{if(r&&r.length)for(let p=0;p<0x100000;p+=r.length)mem.set(new Int8Array(r.buffer,r.byteOffset,Math.min(r.length,0x100000)),k*0x100000+p)});
    const pos=new Uint16Array(12),frac=new Uint16Array(12),rate=new Uint16Array(12),end=new Uint16Array(12),beg=new Uint16Array(12),bank=new Uint8Array(12).fill(255),rv=new Uint16Array(12),lv=new Uint16Array(12);let mod=0,m5=0,lastR=1,hiB=0,rstL=0,latch=0,q=[],hold=0,reads=0,acc=0,tF=0,cur=0,dn=10,d0=10;
    const DT=[154,154,128,102,77,58,58,58,58,58,58,58,77,102,128,154],bk=v=>v&7|(v&0x18)<<1|(v&0x20)>>2,clear=()=>{for(const a of [pos,frac,rate,end,beg,rv,lv])a.fill(0);bank.fill(255);mod=0;d0=10};
    const reg=(r,v)=>{lastR=r;if(r===0x77){mod=v<<16>>16;return}if(m5){  /* the later chips' other program (2001 on): twelve samples at a time, no packed speech */if(r>=0x6d)return;const g=r>=0x60?6:r>=0x54?5:r>=0x3c?4:r>=0x30?3:r>=0x24?2:r>=0x18?1:0,i=r-[0,0x18,0x24,0x30,0x3c,0x54,0x60][g];if(i>11)return;if(g===4)bank[i]=bk(v);else [pos,rate,end,beg,0,rv,lv][g][i]=v;return}if(r<0x6d){const g=r>=0x4d?6:r>=0x42?5:r>=0x37?4:r>=0x2c?3:r>=0x21?2:r>=0x16?1:0,i=r-[0,0x16,0x21,0x2c,0x37,0x42,0x4d][g];if(i>10)return;if(g===4)bank[i]=bk(v);else [pos,rate,end,beg,0,rv,lv][g][i]=v;return}
      switch(r){case 0x6d:end[11]=v;break;case 0x6f:bank[11]=bk(v);break;case 0x73:rate[11]=v;if(v){cur=0;dn=d0}break;case 0x76:d0=v;break;case 0x6e:case 0x74:rv[11]=v;break;case 0x75:pos[11]=v;frac[11]=0;break;case 0x70:case 0x78:lv[11]=v}};
    const cpu=cpu6809(a=>a>=0x4000&&R0.length>0x8000?R0[a]/* a program of 64 KB (1992 on) shows from 4000 up */:a>=0x8000?R0[(a-0x8000)%R0.length]:a<0x2000?ram[a]:a===0x2002||a===0x2003?(reads++,latch):a===0x2006||a===0x2007?0x80:255,
      (a,v)=>{if(a<0x2000)ram[a]=v;else if(a<0x2002){if(rstL&0x80&&!(v&0x80)){clear();if(lastR===5)m5=1;else if(lastR===1)m5=0}rstL=v}  /* the chip picks its program by the register that was touched last before its reset */else if(a===0x6000)hiB=v;else if(a>=0xa000&&a<0xa100)reg(~a&255,hiB<<8|v)});
    const b={cpu,ram,rate:23952.1,out:new Float32Array(2),reg:()=>({pos,rate,end,bank,rv,lv,m5})};b.reset=()=>{q=[];clear();cpu.reset()};b.command=v=>{q.push(v)};
    b.step=()=>{acc+=83.5;while(acc>0){const k=cpu.run();acc-=k;tF+=k;if(tF>=4090){tF-=4090;cpu.firq=1;cpu.holdFirq=true}}if(q.length&&reads>=3&&++hold>60){latch=q.shift();reads=hold=0}
      let l=0,r=0,m1=0;const md=m5?0:mod;for(let j=0;j<(m5?12:11);j++){const i=md&&j<2?1-j:j;if(bank[i]>63)continue;const v=mem[bank[i]*0x10000+pos[i]]<<8;l+=v*lv[i];r+=v*rv[i];const d=(pos[i]-end[i])<<16>>16;if(d>0||d===0&&frac[i])pos[i]+=beg[i]-end[i];let f=frac[i]+rate[i];if(md&&i===1)m1=v;if(md&&i===0)f+=((m1*md>>16)*(rate[0]<<16>>16)>>16)*32;pos[i]+=f>>11;frac[i]=f&0x7ff}
      if(!m5&&rate[11]&&bank[11]<64){l+=cur*lv[11]*2;r+=cur*rv[11]*2;if(++frac[11]===6){frac[11]=0;pos[11]++}if(frac[11]===1||frac[11]===4){if(pos[11]>=end[11])rate[11]=0;else{let v=mem[bank[11]*0x10000+pos[11]];if(frac[11]===1)v>>=4;v=v<<28>>28;let d=dn*v;d+=v>0?dn>>1:-(dn+1>>1);cur+=d;cur=cur>32767?32767:cur<-32768?-32768:cur;dn=dn*DT[v+8]>>6;dn=dn>2000?2000:dn<1?1:dn}}}
      l=l/65536;r=r/65536;b.out[0]=(l>32767?32767:l<-32768?-32768:l)/32768;b.out[1]=(r>32767?32767:r<-32768?-32768:r)/32768};return b}
  // ==== ARM7TDMI (the processor of Stern's sound board from The Lord of the Rings on), written from ARM's architecture manual.
  // ram: the memory at address 0 (seen as bytes, halves and words); everything else goes through io. c.irq: an interrupt waits. c.run(n) does about n cycles; it stops early in a loop that only waits (c.idle)
  function arm7(buf,io){const B=new Uint8Array(buf),H=new Uint16Array(buf),I=new Int32Array(buf),RM=io.rmap,WM=io.wmap,CPI=io.cpi||1.5,SZ=RM?0x100000:buf.byteLength,r=new Int32Array(16),bank={},snap=new Int32Array(16);let fN=0,fZ=1,fC=0,fV=0,irqOff=1,fiqOff=1,T=0,mode=0x13,spsr=0,pc=0,wrN=0,left=0,idT=-1,idW=0;
    const c={irq:0,fiq:0,idle:false,r};for(const m of [0x10,0x11,0x12,0x13,0x17,0x1b])bank[m]={a:0,b:0,s:0};const hi=new Int32Array(5),hiF=new Int32Array(5);const bk=m=>m===0x1f?0x10:bank[m]?m:0x10;
    const cpsr=()=>(fN<0?0x80000000:0)|(fZ===0?0x40000000:0)|(fC?0x20000000:0)|(fV?0x10000000:0)|(irqOff?128:0)|(fiqOff?64:0)|(T?32:0)|mode;
    const setMode=m=>{const o=bk(mode),n=bk(m);if(o!==n){bank[o].a=r[13];bank[o].b=r[14];bank[o].s=spsr;r[13]=bank[n].a;r[14]=bank[n].b;spsr=bank[n].s;if(o===0x11)for(let i=0;i<5;i++){hiF[i]=r[8+i];r[8+i]=hi[i]}if(n===0x11)for(let i=0;i<5;i++){hi[i]=r[8+i];r[8+i]=hiF[i]}}mode=m};
    const flags=v=>{fN=v;fZ=v&0x40000000?0:1;fC=v>>>29&1;fV=v>>>28&1},setCpsr=v=>{flags(v);irqOff=v>>>7&1;fiqOff=v>>>6&1;T=v>>>5&1;setMode(v&31|16)};
    const exc=(m,vec,ret)=>{const s=cpsr();setMode(m);spsr=s;r[14]=ret;T=0;irqOff=1;if(m===0x11)fiqOff=1;pc=vec};
    const l8=a=>{a>>>=0;if(a<SZ)return B[a];if(RM){const o=RM[a>>>12];if(o>=0)return B[o+(a&4095)]}return io.r8(a)},l16=a=>{a>>>=0;if(a<SZ)return H[a>>>1];if(RM){const o=RM[a>>>12];if(o>=0)return H[o+(a&4095)>>>1]}return io.r16((a&~1)>>>0)},l32=a=>{a>>>=0;const v=w32r(a),k=(a&3)*8;return k?v>>>k|v<<32-k:v},w32r=a=>{a>>>=0;if(a<SZ)return I[a>>>2];if(RM){const o=RM[a>>>12];if(o>=0)return I[o+(a&4095)>>>2]}return io.r32((a&~3)>>>0)};
    const s8=(a,v)=>{a>>>=0;wrN++;if(a<SZ){B[a]=v;if(CW[a>>>2])drop()}else{if(WM){const o=WM[a>>>12];if(o>=0){const p=o+(a&4095);B[p]=v;if(CW[p>>>2])drop();return}}io.w8(a,v&255)}},s16=(a,v)=>{a>>>=0;wrN++;if(a<SZ){H[a>>>1]=v;if(CW[a>>>2])drop()}else{if(WM){const o=WM[a>>>12];if(o>=0){const p=o+(a&4095);H[p>>>1]=v;if(CW[p>>>2])drop();return}}io.w16((a&~1)>>>0,v&0xffff)}},s32=(a,v)=>{a>>>=0;wrN++;if(a<SZ){I[a>>>2]=v;if(CW[a>>>2])drop()}else{if(WM){const o=WM[a>>>12];if(o>=0){const p=o+(a&4095);I[p>>>2]=v;if(CW[p>>>2])drop();return}}io.w32((a&~3)>>>0,v)}};
    const cond=n=>{switch(n){case 0:return fZ===0;case 1:return fZ!==0;case 2:return fC!==0;case 3:return fC===0;case 4:return fN<0;case 5:return fN>=0;case 6:return fV!==0;case 7:return fV===0;case 8:return fC!==0&&fZ!==0;case 9:return fC===0||fZ===0;case 10:return fN<0===(fV!==0);case 11:return fN<0!==(fV!==0);case 12:return fZ!==0&&fN<0===(fV!==0);case 13:return fZ===0||fN<0!==(fV!==0);case 14:return true}return false};
    const add=(a,b)=>{const t=a+b|0;fN=fZ=t;fC=t>>>0<a>>>0?1:0;fV=((a^t)&(b^t))<0?1:0;return t},sub=(a,b)=>{const t=a-b|0;fN=fZ=t;fC=a>>>0>=b>>>0?1:0;fV=((a^b)&(a^t))<0?1:0;return t},adc=(a,b)=>{const q=(a>>>0)+(b>>>0)+fC,t=q|0;fN=fZ=t;fC=q>4294967295?1:0;fV=((a^t)&(b^t))<0?1:0;return t},sbc=(a,b)=>{const q=(a>>>0)-(b>>>0)-1+fC,t=q|0;fN=fZ=t;fC=q>=0?1:0;fV=((a^b)&(a^t))<0?1:0;return t};
    let sc=0;const shift=(ty,v,n)=>{  /* by a register's value n (0-255); sc: the bit shifted out */if(n===0){sc=fC;return v}switch(ty){case 0:if(n<32){sc=v>>>32-n&1;return v<<n}sc=n===32?v&1:0;return 0;case 1:if(n<32){sc=v>>>n-1&1;return v>>>n|0}sc=n===32?v>>>31:0;return 0;case 2:if(n<32){sc=v>>>n-1&1;return v>>n}sc=v>>>31;return v>>31;default:n&=31;if(!n){sc=v>>>31;return v}sc=v>>>n-1&1;return v>>>n|v<<32-n}};
    const shiftI=(ty,v,n)=>{if(n)return shift(ty,v,n);switch(ty){case 0:sc=fC;return v;case 1:sc=v>>>31;return 0;case 2:sc=v>>>31;return v>>31;default:sc=v&1;return v>>>1|fC<<31}};
    const mulh=(a,b)=>{const al=a&0xffff,ah=a>>>16,bl=b&0xffff,bh=b>>>16,p1=ah*bl+(al*bl>>>16),p2=al*bh+(p1&0xffff);return ah*bh+(p1>>>16)+(p2>>>16)|0},mulhs=(a,b)=>mulh(a,b)-(a<0?b:0)-(b<0?a:0)|0;
    // a jump back to a place where nothing has changed since the last time: the program is waiting for an interrupt
    const back=t=>{if(idT===t&&idW===wrN){let i=0;while(i<15&&snap[i]===r[i])i++;if(i===15&&!io.busy()){c.idle=true;left=0;return}}idT=t;idW=wrN;snap.set(r)};
    const block=(op,rn,list,load,pre,up,wb,s)=>{let n=0;for(let i=0;i<16;i++)if(list>>i&1)n++;const base=r[rn],nb=!list?(up?base+64:base-64):up?base+n*4:base-n*4;let a=up?base:nb;if(up===pre)a+=4;  /* lowest address first */if(!list){if(load){pc=w32r(a)&~3}else s32(a,pc+4);if(wb)r[rn]=nb;return}
      const usr=s&&!(load&&list&0x8000),m0=mode;if(usr)setMode(0x1f);let first=true;left-=n;
      if(load){if(wb&&!usr)r[rn]=nb;for(let i=0;i<15;i++)if(list>>i&1){r[i]=w32r(a);a+=4}if(list&0x8000){const v=w32r(a);if(s){setCpsr(spsr);pc=T?v&~1:v&~3}else pc=v&~3}}
      else{for(let i=0;i<16;i++)if(list>>i&1){s32(a,i===15?pc+(T?2:8):r[i]);a+=4;if(first){first=false;if(wb&&!usr)r[rn]=nb}}}
      if(usr){setMode(m0);if(wb)r[rn]=nb}};
    function arm(op){const at=pc-4;if(op>>>28!==14&&!cond(op>>>28))return;r[15]=pc+4;
      switch(op>>>25&7){
        case 0:if((op&0x90)===0x90){const rd=op>>>12&15,rn=op>>>16&15,rm=op&15,k=op>>>5&3;
            if(k===0){if(op&0x1000000){const a=r[rn],v=r[rm];if(op&0x400000){const q=l8(a);s8(a,v);r[rd]=q}else{const q=l32(a);s32(a,v);r[rd]=q}left-=2;return}
              const rs=op>>>8&15;left-=2;if(!(op&0x800000)){let v=Math.imul(r[rm],r[rs]);if(op&0x200000)v=v+r[rd]|0;r[rn]=v;if(op&0x100000)fN=fZ=v;return}
              const a=r[rm],b=r[rs];let lo=Math.imul(a,b),h=op&0x400000?mulhs(a,b):mulh(a,b);if(op&0x200000){const q=(lo>>>0)+(r[rd]>>>0);lo=q|0;h=h+r[rn]+(q>4294967295?1:0)|0}r[rd]=lo;r[rn]=h;if(op&0x100000){fN=h;fZ=lo|h}return}
            const of=op&0x400000?op>>>4&0xf0|op&15:r[rm],up=op&0x800000,a0=r[rn],a1=up?a0+of|0:a0-of|0,pre=op&0x1000000,a=pre?a1:a0;left-=1;
            if(op&0x100000){const v=k===1?l16(a):k===2?l8(a)<<24>>24:l16(a)<<16>>16;if(!pre||op&0x200000)r[rn]=a1;if(rd===15)pc=v&~3;else r[rd]=v}else{s16(a,rd===15?pc+8:r[rd]);if(!pre||op&0x200000)r[rn]=a1}return}
          if((op&0x1900000)===0x1000000){if((op&0xffffff0)===0x12fff10){const v=r[op&15];if(v&1){T=1;pc=v&~1}else pc=v&~3;if(pc>>>0<at>>>0)back(pc);return}
            if(op&0x200000){const v=r[op&15],s=op&0x400000,w=(op&0x80000?0xf0000000:0)|(op&0x10000?0xff:0);if(s)spsr=spsr&~w|v&w;else if(mode===0x10)setCpsr(cpsr()&0xfffffff|v&w&0xf0000000|(op&0x80000?0:cpsr()&0xf0000000));else{const t=cpsr();setCpsr(t&~w&~0x20|v&w&~0x20)}return}
            r[op>>>12&15]=op&0x400000?spsr:cpsr();return}
          if(op&16){left-=1;const rm=op&15,rn=op>>>16&15,v=shift(op>>>5&3,rm===15?pc+8:r[rm],r[op>>>8&15]&255);if(rn===15)r[15]=pc+8;dp(op,v);return}dp(op,shiftI(op>>>5&3,r[op&15],op>>>7&31));return;
        case 1:{if((op&0x1900000)===0x1000000){if(op&0x200000){const n=op>>>7&30,v=(op&255)>>>n|(n?(op&255)<<32-n:0),s=op&0x400000,w=(op&0x80000?0xf0000000:0)|(op&0x10000?0xff:0);if(s)spsr=spsr&~w|v&w;else{const t=cpsr(),u=mode===0x10?w&0xf0000000:w;setCpsr(t&~(u&~0x20)|v&u&~0x20)}}return}
            const n=op>>>7&30;let v=op&255;if(n){v=v>>>n|v<<32-n;sc=v>>>31}else sc=fC;dp(op,v);return}
        case 2:mem(op,op&0xfff);return;case 3:if(op&16){exc(0x1b,4,pc);return}mem(op,shiftI(op>>>5&3,r[op&15],op>>>7&31));return;
        case 4:block(op,op>>>16&15,op&0xffff,!!(op&0x100000),!!(op&0x1000000),!!(op&0x800000),!!(op&0x200000),!!(op&0x400000));return;
        case 5:{const t=pc+4+(op<<8>>6)|0;if(op&0x1000000)r[14]=pc;else if(t<pc)back(t);pc=t;left-=2;return}
        case 7:if(op&0x1000000){exc(0x13,8,pc);return}}}
    function dp(op,b){const S=op&0x100000,rd=op>>>12&15,a=r[op>>>16&15];let v;if(S&&rd!==15){switch(op>>>21&15){case 0:v=a&b;break;case 1:v=a^b;break;case 2:r[rd]=sub(a,b);return;case 3:r[rd]=sub(b,a);return;case 4:r[rd]=add(a,b);return;case 5:r[rd]=adc(a,b);return;case 6:r[rd]=sbc(a,b);return;case 7:r[rd]=sbc(b,a);return;case 8:v=a&b;fN=fZ=v;fC=sc;return;case 9:v=a^b;fN=fZ=v;fC=sc;return;case 10:sub(a,b);return;case 11:add(a,b);return;case 12:v=a|b;break;case 13:v=b;break;case 14:v=a&~b;break;default:v=~b}r[rd]=v;fN=fZ=v;fC=sc;return}
      switch(op>>>21&15){case 0:v=a&b;break;case 1:v=a^b;break;case 2:v=a-b;break;case 3:v=b-a;break;case 4:v=a+b;break;case 5:v=a+b+fC;break;case 6:v=a-b-1+fC;break;case 7:v=b-a-1+fC;break;case 12:v=a|b;break;case 13:v=b;break;case 14:v=a&~b;break;case 15:v=~b;break;case 8:fN=fZ=a&b;fC=sc;return;case 9:fN=fZ=a^b;fC=sc;return;case 10:sub(a,b);return;default:add(a,b);return}
      if(rd===15){v|=0;if(S){setCpsr(spsr);pc=T?v&~1:v&~3}else pc=v&~3;left-=2}else r[rd]=v}
    function mem(op,of){const rn=op>>>16&15,rd=op>>>12&15,a0=r[rn],a1=op&0x800000?a0+of|0:a0-of|0,pre=op&0x1000000,a=pre?a1:a0,wb=!pre||op&0x200000;left-=1;
      if(op&0x100000){const v=op&0x400000?l8(a):l32(a);if(wb)r[rn]=a1;if(rd===15){pc=v&~3;left-=2}else r[rd]=v}else{const v=rd===15?pc+8:r[rd];if(op&0x400000)s8(a,v);else s32(a,v);if(wb)r[rn]=a1}}
    function thumb(op){r[15]=pc+2;const rd=op&7,rs=op>>>3&7;switch(op>>>12){
        case 0:case 1:{const k=op>>>11&3;if(k<3){const v=shiftI(k,r[rs],op>>>6&31);r[rd]=v;fN=fZ=v;fC=sc;return}const b=op&0x400?op>>>6&7:r[op>>>6&7];r[rd]=op&0x200?sub(r[rs],b):add(r[rs],b);return}
        case 2:case 3:{const d=op>>>8&7,b=op&255;switch(op>>>11&3){case 0:r[d]=b;fN=fZ=b;return;case 1:sub(r[d],b);return;case 2:r[d]=add(r[d],b);return;default:r[d]=sub(r[d],b);return}}
        case 4:if(op&0x800){r[op>>>8&7]=w32r((r[15]&~3)+(op&255)*4);left-=1;return}
          if(op&0x400){const d=op&7|op>>>4&8,s=op>>>3&15,b=r[s];switch(op>>>8&3){case 0:{const v=r[d]+b|0;if(d===15)pc=v&~1;else r[d]=v;return}case 1:sub(r[d],b);return;case 2:if(d===15)pc=b&~1;else r[d]=b;return;default:if(b&1)pc=b&~1;else{T=0;pc=b&~3}return}}
          {const a=r[rd],b=r[rs];let v;switch(op>>>6&15){case 0:v=a&b;break;case 1:v=a^b;break;case 2:v=shift(0,a,b&255);fC=sc;break;case 3:v=shift(1,a,b&255);fC=sc;break;case 4:v=shift(2,a,b&255);fC=sc;break;case 5:r[rd]=adc(a,b);return;case 6:r[rd]=sbc(a,b);return;case 7:v=shift(3,a,b&255);fC=sc;break;case 8:fN=fZ=a&b;return;case 9:r[rd]=sub(0,b);return;case 10:sub(a,b);return;case 11:add(a,b);return;case 12:v=a|b;break;case 13:v=Math.imul(a,b);left-=2;break;case 14:v=a&~b;break;default:v=~b}r[rd]=v;fN=fZ=v;return}
        case 5:{const a=r[rs]+r[op>>>6&7]|0;left-=1;switch(op>>>9&7){case 0:s32(a,r[rd]);return;case 1:s16(a,r[rd]);return;case 2:s8(a,r[rd]);return;case 3:r[rd]=l8(a)<<24>>24;return;case 4:r[rd]=l32(a);return;case 5:r[rd]=l16(a);return;case 6:r[rd]=l8(a);return;default:r[rd]=l16(a)<<16>>16;return}}
        case 6:{const a=r[rs]+(op>>>4&0x7c)|0;left-=1;if(op&0x800)r[rd]=l32(a);else s32(a,r[rd]);return}case 7:{const a=r[rs]+(op>>>6&31)|0;left-=1;if(op&0x800)r[rd]=l8(a);else s8(a,r[rd]);return}
        case 8:{const a=r[rs]+(op>>>5&0x3e)|0;left-=1;if(op&0x800)r[rd]=l16(a);else s16(a,r[rd]);return}case 9:{const a=r[13]+(op&255)*4|0,d=op>>>8&7;left-=1;if(op&0x800)r[d]=l32(a);else s32(a,r[d]);return}
        case 10:r[op>>>8&7]=(op&0x800?r[13]:r[15]&~3)+(op&255)*4;return;
        case 11:if((op&0xf00)===0){r[13]+=op&128?-(op&127)*4:(op&127)*4;return}if((op&0x600)===0x400){let n=0;const pop=op&0x800;for(let i=0;i<9;i++)n+=op>>i&1;left-=n;let a=pop?r[13]:r[13]-n*4;r[13]=pop?a+n*4:a;for(let i=0;i<8;i++)if(op>>i&1){if(pop)r[i]=w32r(a);else s32(a,r[i]);a+=4}if(op&0x100){if(pop)pc=w32r(a)&~1;else s32(a,r[14])}return}exc(0x1b,4,pc);return;
        case 12:{const n=op>>>8&7;block(op,n,op&255,!!(op&0x800),false,true,!(op&0x800&&op>>n&1),false);return}
        case 13:{const k=op>>>8&15;if(k===15){exc(0x13,8,pc);return}if(cond(k)){const t=pc+2+(op<<24>>23)|0;if(t<pc)back(t);pc=t;left-=2}return}
        case 14:{const t=pc+2+(op<<21>>20)|0;if(t<pc)back(t);pc=t;left-=2;return}
        default:if(op&0x800){const t=r[14]+(op&0x7ff)*2|0;r[14]=pc|1;pc=t&~1;left-=2}else r[14]=pc+2+(op<<21>>9)|0}}
    // the translator: a run of instructions that is used often becomes one JavaScript function (registers and flags as its own variables). It leaves rare instructions to the code above. F: flags on the way in and out, [4] the time used
    const F=new Int32Array(8),N4=buf.byteLength>>>2,J=RM?null:new Array(N4).fill(undefined),JP=[],heat=new Uint8Array(N4),CW=new Uint8Array(N4),RT=new Float64Array(2);let jit=typeof c.noJit==='undefined',marks=[];const drop=()=>{for(const i of marks){if(J)J[i]=undefined;else if(JP[i>>>12])JP[i>>>12][i&4095]=undefined;CW[i]=0;heat[i]=0}marks=[]};
    const inv=a=>{if(CW[a>>>2])drop()},SH=(ty,v,n)=>shift(ty,v,n&255),HL={r,F,RT,K:c,B,H,I,SZ,RM,WM,CW,inv,l8,l16,l32,W:w32r,s8,s16,s32,SH,MH:mulh,MS:mulhs};
    const CN=['z===0','z!==0','c!==0','c===0','n<0','n>=0','v!==0','v===0','(c!==0&&z!==0)','(c===0||z===0)','(n<0)===(v!==0)','(n<0)!==(v!==0)','(z!==0&&(n<0)===(v!==0))','(z===0||(n<0)!==(v!==0))'];
    const compile=(p0,D=0)=>{  /* D: how far the real place in the buffer lies from the address the program uses */const used=new Set(),dirty=new Set();let out='',fl=false,cost=0,p=p0,k=0,open=true,stores=false;const R=n=>{used.add(n);return 'r'+n},Wr=n=>{used.add(n);dirty.add(n);return 'r'+n};
      let loop=false,lS=false,D9=[];const exit=(t,d)=>'\x01'+JSON.stringify([[...d],stores,cost])+'\x02return '+t+';';  /* what it leaves behind is written in at the end, when the whole block is known */
      const addF=(a,b,d)=>'{const x='+a+',y='+b+',t=x+y|0;n=z=t;c=t>>>0<x>>>0?1:0;v=((x^t)&(y^t))<0?1:0;'+(d?d+'=t;':'')+'}',subF=(a,b,d)=>'{const x='+a+',y='+b+',t=x-y|0;n=z=t;c=x>>>0>=y>>>0?1:0;v=((x^y)&(x^t))<0?1:0;'+(d?d+'=t;':'')+'}';
      const ld=RM?(d,a,by)=>'{const a='+a+'>>>0,o=RM[a>>>12];'+(by?d+'=o>=0?B[o+(a&4095)]:l8(a)}':d+'=o>=0&&(a&3)===0?I[o+(a&4095)>>>2]:l32(a)}'):(d,a,by)=>by?'{const a='+a+'>>>0;'+d+'=a<SZ?B[a]:l8(a)}':'{const a='+a+'|0;'+d+'=(a&3)===0&&a>>>0<SZ?I[a>>>2]:l32(a)}',st=RM?(a,x,by)=>'{const a='+a+'>>>0,o=WM[a>>>12];if(o>=0){const p=o+(a&4095);'+(by?'B[p]=':'I[p>>>2]=')+x+';if(CW[p>>>2])inv(p)}else '+(by?'s8':'s32')+'(a,'+x+')}':(a,x,by)=>by?'{const a='+a+'>>>0;if(a<SZ){B[a]='+x+';if(CW[a>>>2])inv(a)}else s8(a,'+x+')}':'{const a='+a+'>>>0;if(a<SZ){I[a>>>2]='+x+';if(CW[a>>>2])inv(a)}else s32(a,'+x+')}';
      const seen=new Set(),ret=[],go=q=>(RM?q<0x1100000&&RM[q>>>12]-(q&~4095)===D:q<SZ)&&!seen.has(q);  /* calls and jumps to a known place are followed, and a routine's way back too */
      while(open&&k<160&&!seen.has(p)&&(RM?RM[p>>>12]-(p&~4095)===D:p<SZ)){const op=I[p+D>>>2],cc=op>>>28,here=p,m=op>>>25&7,rn=op>>>16&15,rd=op>>>12&15,rm=op&15;let t=null,end=false,ex=0,next=0;const PC=(here+8)|0,G=n=>n===15?'('+PC+')':R(n);if(cc===15)break;seen.add(here);const d0=new Set(dirty),f0=fl,s0=stores;
        if(m===5){const to=(here+8+(op<<8>>6))|0;cost+=3.5;if(cc===14&&to!==p0&&to>=0&&k<120&&go(to)){if(op&0x1000000){out+=Wr(14)+'='+(here+4)+';\n';ret.push(here+4)}p=to;k++;continue}const d1=new Set(dirty);let e='';if(op&0x1000000){used.add(14);e='r14='+(here+4)+';';d1.add(14)}else if(to===p0){loop=true;lS=stores;D9=[...d1];e='\x03'+cost+'\x04'}  /* a loop back to its own start stays inside */e+=exit(to,d1);if(cc===14){out+=e+'\n';open=false}else{fl=true;out+='if('+CN[cc]+'){'+e+'}\n';cost-=2}p+=4;k++;continue}
        const dp2=()=>{const S=op&0x100000,o=op>>>21&15,test=o>7&&o<12;if(test&&!S)return null;if(S&&rd===15&&!test)return null;let b,sc=null;
          if(m===1){const q=op>>>7&30;let v=op&255;if(q){v=v>>>q|v<<32-q;sc=String(v>>>31)}b='('+v+')'}
          else if(op&16){if(rn===15||rm===15)return null;if(S&&(o<2||o===8||o===9||o>11))return null;b='SH('+(op>>>5&3)+','+R(rm)+','+R(op>>>8&15)+')';ex=1}
          else{const n=op>>>7&31,ty=op>>>5&3,x=G(rm);if(!n&&ty===0)b=x;else if(ty===0){b='('+x+'<<'+n+')';sc=x+'>>>'+(32-n)+'&1'}else if(ty===1){b=n?'('+x+'>>>'+n+'|0)':'0';sc=n?x+'>>>'+(n-1)+'&1':x+'>>>31'}else if(ty===2){b='('+x+'>>'+(n||31)+')';sc=n?x+'>>>'+(n-1)+'&1':x+'>>>31'}else if(n){b='('+x+'>>>'+n+'|'+x+'<<'+(32-n)+')';sc=x+'>>>'+(n-1)+'&1'}else{fl=true;b='('+x+'>>>1|c<<31)';sc=x+'&1'}}
          if(o===5||o===6||o===7)fl=true;
          if(S){fl=true;const a=o===13||o===15?'':G(rn);switch(o){case 2:return subF(a,b,Wr(rd));case 3:return subF(b,a,Wr(rd));case 4:return addF(a,b,Wr(rd));case 10:return subF(a,b);case 11:return addF(a,b);
              case 5:return '{const x='+a+',y='+b+',q=(x>>>0)+(y>>>0)+c,t=q|0;n=z=t;c=q>4294967295?1:0;v=((x^t)&(y^t))<0?1:0;'+Wr(rd)+'=t}';case 6:case 7:return '{const x='+(o===6?a:b)+',y='+(o===6?b:a)+',q=(x>>>0)-(y>>>0)-1+c,t=q|0;n=z=t;c=q>=0?1:0;v=((x^y)&(x^t))<0?1:0;'+Wr(rd)+'=t}'}
            const e={0:a+'&'+b,8:a+'&'+b,1:a+'^'+b,9:a+'^'+b,12:a+'|'+b,13:b,14:a+'&~'+b,15:'~'+b}[o];return '{const t='+e+';'+(sc!==null?'c='+sc+';':'')+'n=z=t;'+(test?'':Wr(rd)+'=t')+'}'}
          const a=o===13||o===15?'':G(rn),e={0:a+'&'+b,1:a+'^'+b,2:a+'-'+b+'|0',3:b+'-'+a+'|0',4:a+'+'+b+'|0',5:a+'+'+b+'+c|0',6:a+'-'+b+'-1+c|0',7:b+'-'+a+'-1+c|0',12:a+'|'+b,13:b,14:a+'&~'+b,15:'~'+b}[o];if(rd===15){end=true;ex+=2;return 'EXIT('+e+')&~3'}return Wr(rd)+'='+e+';'};
        if(m===1){if((op&0x1900000)!==0x1000000)t=dp2()}
        else if(m===0){if((op&0x90)===0x90){const q=op>>>5&3;if(q===0){if(!(op&0x1000000)){const rs=op>>>8&15;ex=2;if([rn,rd,rs,rm].includes(15)&&(op&0xa00000));else if(rn===15||rs===15||rm===15)t=null;else if(!(op&0x800000)){t=(()=>{const e='Math.imul('+R(rm)+','+R(rs)+')'+(op&0x200000?'+'+R(rd)+'|0':'');return op&0x100000?(fl=true,'{const t='+e+';n=z=t;'+Wr(rn)+'=t}'):Wr(rn)+'='+e+';'})()}else if(!(op&0x100000)&&rd!==15)t='{const x='+R(rm)+',y='+R(rs)+',h='+(op&0x400000?'MS':'MH')+'(x,y);'+(op&0x200000?'const q=(Math.imul(x,y)>>>0)+('+R(rd)+'>>>0);'+'const g='+R(rn)+';'+Wr(rd)+'=q|0;'+Wr(rn)+'=h+g+(q>4294967295?1:0)|0}':Wr(rd)+'=Math.imul(x,y);'+Wr(rn)+'=h}')}}
            else if(rd!==15&&rm!==15&&!(rn===15&&(!(op&0x1000000)||op&0x200000))){ex=1;const of=op&0x400000?String(op>>>4&0xf0|op&15):R(rm),a1='('+G(rn)+(op&0x800000?'+':'-')+of+'|0)',pre=op&0x1000000,wb=!pre||op&0x200000;
              if(op&0x100000){const e=q===1?'l16(a)':q===2?'l8(a)<<24>>24':'l16(a)<<16>>16';t='{const u='+a1+',a='+(pre?'u':G(rn))+',t='+e+';'+(wb?Wr(rn)+'=u;':'')+Wr(rd)+'=t}'}else if(q===1){stores=true;t='{const u='+a1+',a='+(pre?'u':G(rn))+';'+(RM?'const o=WM[a>>>12];if(o>=0){const p=o+(a&4095);H[p>>>1]='+R(rd)+';if(CW[p>>>2])inv(p)}else s16(a,'+R(rd)+');':'if(a>>>0<SZ){H[a>>>1]='+R(rd)+';if(CW[a>>>2])inv(a)}else s16(a,'+R(rd)+');')+(wb?Wr(rn)+'=u;':'')+'}'}}}
          else if((op&0x1900000)===0x1000000){if((op&0xffffff0)===0x12fff10&&rm!==15){end=true;t='EXIT('+R(rm)+')'}}else t=dp2()}
        else if(m===2||m===3&&!(op&16)){const pre=op&0x1000000,wb=!pre||op&0x200000,L=op&0x100000;if(!(wb&&rn===15)&&!(m===3&&rm===15)&&!(rd===15&&!L)){ex=1;let of;if(m===2)of=String(op&0xfff);else{const n=op>>>7&31,ty=op>>>5&3,x=R(rm);if(ty===3&&!n)of=null;else of=ty===0?(n?'('+x+'<<'+n+')':x):ty===1?(n?'('+x+'>>>'+n+')':'0'):ty===2?'('+x+'>>'+(n||31)+')':'('+x+'>>>'+n+'|'+x+'<<'+(32-n)+')'}
            if(of!==null){const a1='('+G(rn)+(op&0x800000?'+':'-')+of+'|0)',by=op&0x400000;if(L){if(rd===15){ex+=2;end=true;t='{const u='+a1+',w='+(pre?'u':G(rn))+';let t;'+ld('t','w',by)+(wb?Wr(rn)+'=u;':'')+'EXIT(t)&~3}'}else t=wb?'{const u='+a1+',w='+(pre?'u':G(rn))+';let t;'+ld('t','w',by)+Wr(rn)+'=u;'+Wr(rd)+'=t}':ld(Wr(rd),a1,by)}else{stores=true;t=wb?'{const u='+a1+',w='+(pre?'u':G(rn))+';'+st('w',R(rd),by)+Wr(rn)+'=u}':st(a1,R(rd),by)}}}}
        else if(m===4&&!(op&0x400000)&&rn!==15&&(op&0xffff)){const list=op&0xffff,L=op&0x100000,pre=!!(op&0x1000000),up=!!(op&0x800000),wb=op&0x200000;let n=0;for(let i=0;i<16;i++)n+=list>>i&1;if(!(wb&&list>>rn&1)&&!(!L&&list&0x8000)){const lo=(up?0:-n*4)+(up===pre?4:0);ex=n;let e='{const g='+R(rn)+'+'+lo+'>>>0,'+(RM?'o='+(L?'RM':'WM')+'[g>>>12],i=o+(g&4095)>>>2,q=o>=0&&(g&4095)+'+n*4+'<=4096;':'i=g>>>2,q=g+'+n*4+'<=SZ;')+(wb?Wr(rn)+'='+R(rn)+(up?'+':'-')+n*4+'|0;':''),j=0,w='';
            if(L){let a='',b='';for(let i=0;i<16;i++)if(list>>i&1){const d=i===15?'w':Wr(i);a+=d+'=I[i+'+j+'];';b+=d+'=W(g+'+j*4+');';j++}e+=(list&0x8000?'let w;':'')+'if(q){'+a+'}else{'+b+'}';if(list&0x8000){end=true;e+='EXIT(w)&~3'}e+='}'}
            else{stores=true;let a='',b='';for(let i=0;i<16;i++)if(list>>i&1){a+='I[i+'+j+']='+(i===rn&&wb?'r'+i:R(i))+';if(CW[i+'+j+'])inv('+(RM?'(i+'+j+')*4':'g+'+j*4)+');';b+='s32(g+'+j*4+','+R(i)+');';j++}e+='if(q){'+a+'}else{'+b+'}}'}t=e}}
        if(t===null){seen.delete(here);dirty.clear();for(const x of d0)dirty.add(x);fl=f0;stores=s0;break}
        cost+=CPI+ex;if(end){const i=t.indexOf('EXIT('),q=t.slice(i+5),bal=(()=>{let n=1,j=0;while(n){if(q[j]==='(')n++;else if(q[j]===')')n--;j++}return j})(),val=q.slice(0,bal-1),rest=q.slice(bal),tail=rest.endsWith('}')?'}':'',mk=rest.startsWith('&~3')?'&~3':'',bk=cc===14&&ret.length&&go(ret[ret.length-1])?ret.pop():0;t=t.slice(0,i)+'const E=('+val+')'+mk+';'+(bk?'if(E!=='+bk+'){'+exit('E',dirty)+'}':exit('E',dirty))+tail;if(bk)next=bk;if(!tail)t='{'+t+'}'}
        if(cc!==14){fl=true;t='if('+CN[cc]+'){'+t+'}'}else if(end&&!next)open=false;out+=t+'\n';p=next||p+4;k++}
      if(!k)return null;if(open)out+=exit(p,dirty);
      out=out.replace(/\x01(.*?)\x02/g,(_,j)=>{const [d,s,co]=JSON.parse(j);return (loop?[...new Set([...D9,...d])]:d).map(n=>'r['+n+']=r'+n+';').join('')+(fl?'F[0]=n;F[1]=z;F[2]=c;F[3]=v;':'')+(s||lS?'F[5]=1;':'')+'RT[0]='+(loop?'C+':'')+co+';'}).replace(/\x03(.*?)\x04/g,(_,co)=>'if(C+'+co+'<RT[1]'+(lS?'&&!K.irq&&!K.fiq':D9.length?'&&('+D9.map(n=>'r'+n+'!==p'+n).join('||')+')':'&&false')+'){C+='+co+';continue}');
      if(loop)out='let C=0;for(;;){'+(lS?'':D9.map(n=>'const p'+n+'=r'+n+';').join(''))+'\n'+out+'}';
      const src='const {r,F,RT,K,B,H,I,SZ,RM,WM,CW,inv,l8,l16,l32,W,s8,s16,s32,SH,MH,MS}=q;return ()=>{'+(used.size?'let '+[...used].map(n=>'r'+n+'=r['+n+']').join()+';':'')+(fl?'let n=F[0],z=F[1],c=F[2],v=F[3];':'')+'\n'+out+'}';let f;try{f=new Function('q',src)(HL)}catch(e){if(c.debug)throw new Error(e.message+'\n'+src);if(/unsafe-eval|Content Security/i.test(e.message))jit=false;return null}
      for(const a of seen){const i=a+D>>>2;CW[i]=1;marks.push(i)}return f};
    c.jit=v=>{jit=v;drop()};c.stat=()=>({blocks:J?J.filter(f=>f).length:JP.reduce((n,q)=>n+(q?q.filter(f=>f).length:0),0),jit});
    c.reset=()=>{drop();r.fill(0);T=0;fN=0;fZ=1;fC=fV=0;irqOff=fiqOff=1;mode=0x13;spsr=0;pc=0;c.irq=c.fiq=0;c.idle=false;idT=-1};
    c.run=n=>{left=n;c.idle=false;while(left>0){if(c.fiq&&!fiqOff){c.fiq=0;exc(0x11,0x1c,pc+4);idT=-1}else if(c.irq&&!irqOff){exc(0x12,0x18,pc+4);idT=-1}
        if(RM&&jit&&T===0){const p=pc>>>0,o=RM[p>>>12];if(o>=0){const q=o+(p&4095)>>>2,P=JP[q>>>12]||(JP[q>>>12]=new Array(4096).fill(undefined)),k=q&4095;let f=P[k];if(f&&f.$v!==p){f=P[k]=undefined;heat[q]=20}  /* the same place seen at another address (the banks) */
            if(f===undefined&&++heat[q]>30){f=P[k]=compile(p,o-(p&~4095)|0);if(f===null)marks.push(q);else f.$v=p}
            if(f){F[0]=fN;F[1]=fZ;F[2]=fC;F[3]=fV;F[5]=0;RT[1]=left;const t=f();fN=F[0];fZ=F[1];fC=F[2];fV=F[3];left-=RT[0];if(t&1){T=1;pc=t&~1}else{pc=t;if(F[5])wrN++;else if(t>>>0<=p&&p-t<400)back(t)}continue}}}
        else if(jit&&T===0){const p=pc>>>0;if(p<SZ){let f=J[p>>>2];if(f===undefined&&++heat[p>>>2]>30){f=J[p>>>2]=compile(p);if(f===null)marks.push(p>>>2)}
            if(f){F[0]=fN;F[1]=fZ;F[2]=fC;F[3]=fV;F[5]=0;RT[1]=left;const t=f();fN=F[0];fZ=F[1];fC=F[2];fV=F[3];left-=RT[0];if(t&1){T=1;pc=t&~1}else{pc=t;if(F[5])wrN++;else if(t>>>0<=p&&p-t<400)back(t)}continue}}}
        if(T){const p=pc>>>0,o=p<SZ?H[p>>>1]:l16(p);pc=pc+2|0;thumb(o)}else{const p=pc>>>0,o=p<SZ?I[p>>>2]:w32r(p);pc=pc+4|0;arm(o)}left-=CPI}return -left};
    c.pc=()=>pc>>>0;c.setPc=v=>{pc=v};c.cpsr=cpsr;c.setCpsr=setCpsr;c.remapped=()=>{idT=-1;drop()};return c}
  // ---- sound board 3 (Stern, from The Lord of the Rings on): an AT91 (ARM7 at 40 MHz) that mixes everything in software, about 24242 times a second. Its built-in timers, interrupt controller and pins as PinMAME (BSD-3-Clause) describes them. roms: {bios: U8, cpu: U7, a,b,c,d: U17 U21 U36 U37}
  function deSound3(roms){const lowB=new ArrayBuffer(0x100000),low=new Uint8Array(lowB),ram=new Uint8Array(0x100000),bios=roms.bios,u7=roms.cpu,chips=[roms.d,roms.b,roms.c,roms.a];
    let q=[],lastC=-1,cur=0,oL=[],oR=[],L=0,Rr=0,pend=0,mask=0,act=0,stack=[],spur=0,smr,vec,pio=0,pioOut=0,pioEn=0x1ffffff,power=0x17c;const tc=[0,1,2].map(()=>({on:0,run:0,mode:0,rc:0,im:0,st:0,per:0,t:0,div:2}));
    const top=()=>{let b=0,p=-1;const w=pend&mask;for(let i=1;i<32;i++)if(w>>>i&1&&(smr[i]&7)>p){p=smr[i]&7;b=i}return b},raise=()=>{const b=top();if(b&&(!act||(smr[b]&7)>(smr[act]&7)))cpu.irq=1},fire=i=>{pend|=1<<i;raise()};
    const per=a=>{const o=a&0xfff,g=a>>>12&255;if(g===0xe0){const n=o>>6&3,t=tc[n];if(n===3)return 0;switch(o&0x3f){case 4:return t.mode;case 0x10:return t.run&&t.per?Math.floor((t.per-t.t)/t.div)&0xffff:0;case 0x1c:return t.rc;case 0x20:{const v=t.st|(t.on?0x10000:0);t.st=0;return v}case 0x2c:return t.im}return 0}
      if(g===0xff)switch(o){case 0x100:{const b=top();stack.push(act);if(stack.length>32)stack.shift();cpu.irq=0;if(!b)return spur;act=b;pend&=~(1<<b);return vec[b]}case 0x104:return vec[0];case 0x108:return act;case 0x10c:return pend;case 0x110:return mask;case 0x114:return cpu.irq<<1;default:return o<0x80?smr[o>>2]:o<0x100?vec[o-0x80>>2]:0}
      if(g===0xf0)switch(o){case 8:return pioEn;case 0x18:return pioOut;case 0x38:case 0x3c:return pio}if(g===0xf4&&o===12)return power;if((g===0xcc||g===0xd0)&&(o&255)===0x14)return 0x202;return 0};
    const perW=(a,v)=>{const o=a&0xfff,g=a>>>12&255;if(g===0){if(o===0x20&&v&1){low.set(ram);  /* the program starts by blinking its status light for seconds, with one waiting routine called every third instruction: those calls are left out */const M=new Int32Array(lowB),T=i=>(M[i]<<8>>8)+i;for(let i=0;i<0x7000;i++){if(M[i]>>>24!==0xeb)continue;let n=1;while(n<12&&M[i+n*3]>>>24===0xeb&&T(i+n*3)===T(i))n++;if(n>7)for(let k=0;k<n;k++)M[i+k*3]=0xe1a00000|0;i+=n>7?n*3:0}cpu.remapped()}return}
      if(g===0xe0){const n=o>>6&3,t=tc[n];if(n===3)return;switch(o&0x3f){case 0:t.st=0;if(v&1){t.on=1;t.run=0}if(v&2){t.on=0;t.run=0;t.per=0}if(v&4&&t.on){t.run=1;t.per=t.mode&0x4000&&t.im&0x10&&t.rc?t.div*t.rc:0;t.t=t.per}break;case 4:t.mode=v;t.div=[2,8,32,128,1024,2,2,2][v&7];break;case 0x1c:t.rc=v&0xffff;break;case 0x24:t.im|=v;break;case 0x28:t.im&=~v}return}
      if(g===0xf0)switch(o){case 0:pioEn|=v;break;case 4:pioEn&=~(v&~0x18f0000);break;case 0x10:pioOut|=v;break;case 0x14:pioOut&=~v;break;case 0x30:pio|=v&pioOut&pioEn;break;case 0x34:pio&=~(v&pioOut&pioEn)}
      else if(g===0xf4){if(o===4)power|=v;else if(o===8)power&=~v}
      else if(g===0xff){if(o<0x80)smr[o>>2]=v;else if(o<0x100)vec[o-0x80>>2]=v;else switch(o){case 0x120:mask|=v;raise();break;case 0x124:mask&=~v;break;case 0x128:pend&=~v;break;case 0x12c:pend|=v;raise();break;case 0x130:if(stack.length){act=stack.pop();raise()}break;case 0x134:spur=v}}};
    const r8=a=>{if(a>=0xffc00000)return per(a)>>>(a&3)*8&255;if(a>=0x300000&&a<0x400000)return ram[a-0x300000];if(a>=0x400000&&a<0x600000)return bios[(a-0x400000)%bios.length];if(a>=0x10000000&&a<0x10200000)return bios[(a-0x10000000)%bios.length];
        if(a>=0x20000000&&a<0x20800000){if(a<0x20000004){if(a&3)return 0;if(q.length)cur=q.shift();return cur}const k=chips[a>>>20&2|a&1];return k?k[(a>>>1&0xfffff)%k.length]:255}if(a>=0x40000000&&a<0x40010000)return u7[(a-0x40000000)%u7.length];return 0},
      w8=(a,v)=>{if(a>=0xffc00000){perW(a&~3,v);return}if(a>=0x300000&&a<0x400000)ram[a-0x300000]=v};
    const r16=a=>a>=0xffc00000?per(a&~3)>>>(a&2)*8&0xffff:a===0x20000000?r8(a):r8(a)|r8(a+1)<<8,r32=a=>a>=0xffc00000?per(a)|0:a===0x20000000?r8(a):r8(a)|r8(a+1)<<8|r8(a+2)<<16|r8(a+3)<<24;
    const cpu=arm7(lowB,{r8,r16,r32,w8,w16:(a,v)=>{if(a>=0xffc00000)perW(a&~3,v);else if((a&~3)===0x20400000){if(oL.length<4000)(a&2?oL:oR).push(v<<16>>16)}else{w8(a,v&255);w8(a+1,v>>>8)}},w32:(a,v)=>{if(a>=0xffc00000)perW(a,v);else if(a===0x20400000){if(oL.length<4000){oL.push(v>>16);oR.push(v<<16>>16)}}else{w8(a,v&255);w8(a+1,v>>>8&255);w8(a+2,v>>>16&255);w8(a+3,v>>>24)}},busy:()=>q.length>0});
    const b={cpu,ram:low,rate:24242.42,out:new Float32Array(2),st:()=>({oL:oL.length,oR:oR.length,mask,pend,act,tc,pio,q:q.length,cur})};
    b.reset=()=>{low.fill(0);low.set(bios.subarray(0,Math.min(bios.length,0x100000)));ram.fill(0);q=[];lastC=-1;cur=0;oL=[];oR=[];L=Rr=pend=mask=act=pio=pioOut=0;stack=[];smr=new Int32Array(32);vec=new Int32Array(32);for(const t of tc)Object.assign(t,{on:0,run:0,mode:0,rc:0,im:0,st:0,per:0,t:0,div:2});cpu.reset();acc=0};
    b.command=v=>{if(v===lastC)return;lastC=v;q.push(v);if(q.length>256)q.shift()};let acc=0;
    b.step=()=>{acc+=1650;while(acc>0){let n=acc;for(const t of tc)if(t.per&&t.t<n)n=t.t;if(n<1)n=1;const ov=cpu.run(n),k=cpu.idle?n:n+ov;acc-=k;for(let i=0;i<3;i++){const t=tc[i];if(t.per&&t.run&&(t.t-=k)<=0){t.t+=t.per;t.st|=0x10;fire(4+i)}}}
      if(oL.length)L=oL.shift();if(oR.length)Rr=oR.shift();const l=L/10900,r=Rr/10900;b.out[0]=l>1?1:l<-1?-1:l;b.out[1]=r>1?1:r<-1?-1:r};return b}  /* three times as loud as it comes, like the other machines */
  // ==== Stern S.A.M. (2006-2014): one AT91 (ARM7 at 40 MHz) runs the rules, draws the display and mixes the sound. How the board is wired was learned from PinMAME (sam.c, at91.c, BSD-3-Clause); the processor is our own.
  // rom: the game's file, 16 to 128 MB. m.run(n): n half-microseconds, as with the other machines. m.pcm: the sound made so far, left and right, 24000 a second
  function sam(rom,o){const boot=rom.slice(0,0x100000);  /* the whole file (100 MB) need not be kept */const FL=0x400000,big=Math.ceil(rom.length/0x800000)*0x800000,buf=new ArrayBuffer(FL+big),B=new Uint8Array(buf);B.fill(255,FL);B.set(rom,FL);
    // the buffer: 0 memory at address 0; 1 MB the work memory; 2 MB the memory that takes its place at 0 after the start; 3 MB the saved settings (128 KB); 4 MB the game's file
    const RM=new Int32Array(1<<20).fill(-1),WM=new Int32Array(1<<20).fill(-1),map=(a,n,to,w)=>{for(let i=0;i<n>>>12;i++){RM[(a>>>12)+i]=to+(i<<12);if(w)WM[(a>>>12)+i]=to+(i<<12)}};
    map(0,0x100000,0,1);map(0x300000,0x100000,0x200000,1);map(0x1000000,0x9f000,0x100000,1);map(0x109f000,0x61000,0x19f000,0);map(0x2100000,0x20000,0x300000,1);map(0x3000000,0x1000,0x320000,1);for(const a of [0x4000000,0x5000000,0x6000000,0x7000000])map(a,0x800000,FL,0);
    // the upper half of each window shows one of the file's 8 MB pieces. The sound program changes it 50000 times a second (a different one for each voice), so nothing is mapped at the change: a 4 KB page gets its place when it is first read, and the next change forgets the few pages used
    let bankN=0;const seen=[],bank=n=>{if(n===bankN)return;bankN=n;for(let i=0;i<seen.length;i++)RM[seen[i]]=-1;seen.length=0},banked=a=>{const at=FL+bankN*0x800000+(a&0x7ff000);if(at>=FL+big)return -1;RM[a>>>12]=at;seen.push(a>>>12);return at+(a&4095)},win=a=>a>=0x4800000&&a<0x8000000&&(a&0x800000)!==0;
    const m={sam:true,ram:B.subarray(0x300000,0x320000),lamps:new Uint8Array(o.cols||10),gi:[0,0,0,0,0],sol:0,sol2:0,aux:0,ext:0,frameNo:0,pcm:[],io:new Uint8Array(256),log:null,bank:()=>bankN},sw=new Uint8Array(12),pic=new Uint8Array(4096),litT=new Float64Array(80);let btn=0,dip=o.dip||0,door=1,stb=0,zc=0,vp=[0,0],colL=0,rowL=0,auxD=0,auxS=0,sNow=0,sOr=0,s1=0,R0=0,now=0,vol=[1,1],pcmP=16,pcmV=0;
    // ---- the processor's own peripherals: timers, interrupt controller, pins, two serial ports
    let pend=0,mask=0,act=0,stack=[],spur=0,smr=new Int32Array(32),vec=new Int32Array(32),pio=0,pioOut=0,pioEn=0x1ffffff,power=0x17c;const tc=[0,1,2].map(()=>({})),us=[{},{}];
    const top=()=>{let b=0,p=-1;const w=pend&mask;for(let i=1;i<32;i++)if(w>>>i&1&&(smr[i]&7)>p){p=smr[i]&7;b=i}return b},raise=()=>{const b=top();if(b&&(!act||(smr[b]&7)>(smr[act]&7)))cpu.irq=1},fire=i=>{pend|=1<<i;raise()};
    const per=a=>{const q=a&0xfff,g=a>>>12&255;switch(g){
      case 0xe0:{const n=q>>6&3,t=tc[n];if(n===3)return 0;switch(q&0x3f){case 4:return t.mode;case 0x10:return t.run&&t.per?Math.floor((t.per-t.t)/t.div)&0xffff:t.run?Math.floor((now-t.t0)/t.div)&0xffff:0;case 0x1c:return t.rc;case 0x20:{const v=t.st|(t.on?0x10000:0);t.st=0;return v}case 0x2c:return t.im}return 0}
      case 0xff:switch(q){case 0x100:{const b=top();stack.push(act);if(stack.length>32)stack.shift();cpu.irq=0;if(!b)return spur;act=b;pend&=~(1<<b);return vec[b]}case 0x104:return vec[0];case 0x108:return act;case 0x10c:return pend;case 0x110:return mask;case 0x114:return cpu.irq<<1;default:return q<0x80?smr[q>>2]:q<0x100?vec[q-0x80>>2]:0}
      case 0xf0:switch(q){case 8:return pioEn;case 0x18:return pioOut;case 0x38:return pio;case 0x3c:return pio&pioOut|0xc00}return 0;case 0xf4:return q===12?power:0;
      case 0xcc:case 0xd0:{const u=us[g===0xcc?0:1];switch(q&255){case 0x10:return u.im;case 0x14:return u.st;case 0x18:{const v=u.rx.shift()||0;if(!u.rx.length)u.st&=~1;return v}case 0x30:return u.rp;case 0x34:return u.rc;case 0x38:return u.tp;case 0x3c:return u.tc}return 0}}return 0};
    const perW=(a,v)=>{const q=a&0xfff,g=a>>>12&255;switch(g){
      case 0:if(q===0x20&&v&1){B.copyWithin(0,0x200000,0x300000);cpu.remapped()}return;
      case 0xe0:{const n=q>>6&3,t=tc[n];if(n===3)return;switch(q&0x3f){case 0:t.st=0;if(v&1){t.on=1;t.run=0}if(v&2){t.on=0;t.run=0;t.per=0}if(v&4&&t.on){t.run=1;t.t0=now;t.per=t.mode&0x4000&&t.im&0x10&&t.rc?t.div*t.rc:0;t.t=t.per}break;case 4:t.mode=v;t.div=[2,8,32,128,1024,2,2,2][v&7];break;case 0x1c:t.rc=v&0xffff;break;case 0x24:t.im|=v;break;case 0x28:t.im&=~v}return}
      case 0xf0:switch(q){case 0:pioEn|=v;break;case 4:pioEn&=~(v&~0x18f0000);break;case 0x10:pioOut|=v;break;case 0x14:pioOut&=~v;break;case 0x30:v&=pioOut&pioEn;if(v){pio|=v;pins(pio&pioOut)}break;case 0x34:v&=pioOut&pioEn;if(v){pio&=~v;pins(pio&pioOut)}}return;
      case 0xf4:if(q===4)power|=v;else if(q===8)power&=~v;return;
      case 0xcc:case 0xd0:{const u=us[g===0xcc?0:1];switch(q&255){case 0:if(v&0x100)u.st&=~0xe0;break;case 8:u.im|=v;if(u.im&u.st&0x212)fire(g===0xcc?3:2);break;case 0xc:u.im&=~v;break;case 0x1c:if(m.tx)m.tx(g===0xcc?0:1,v&255);if(u.im&0x202)fire(g===0xcc?3:2);break;case 0x20:u.br=v;break;case 0x30:u.rp=v;break;case 0x34:u.rc=v&0xffff;u.st&=~8;break;case 0x38:u.tp=v;break;
          case 0x3c:u.tc=v&0xffff;if(u.tc){if(m.tx)for(let i=0;i<u.tc;i++)m.tx(g===0xcc?0:1,rd8(u.tp+i));u.st&=~0x10;u.at=now+u.tc*Math.max(400,(u.br||20)*160)}}return}
      case 0xff:if(q<0x80)smr[q>>2]=v;else if(q<0x100)vec[q-0x80>>2]=v;else switch(q){case 0x120:mask|=v;raise();break;case 0x124:mask&=~v;break;case 0x128:pend&=~v;break;case 0x12c:pend|=v;raise();break;case 0x130:if(stack.length){act=stack.pop();raise()}break;case 0x134:spur=v}}};
    // the volume goes to the sound chip bit by bit over three pins
    const pins=v=>{if(v&0x10&&pcmP>=0)pcmV|=(v>>5&1)<<pcmP--;if(v&8){const r=pcmV>>8,d=pcmV&255;if(r===0x10||r===0x11)vol[r-0x10]=d>0x80?(d&127)/127:0;else if(r===0x12||r===0x13)m.mute=d&3;pcmP=16;pcmV=0}};
    const rd8=a=>{const p=RM[a>>>12];return p>=0?B[p+(a&4095)]:r8(a)};
    const flip=()=>((btn&1?0xc00:0)|(btn&2?0x300:0)|(btn&4?0xc000:0)|(btn&8?0x3000:0));  /* right, left, upper right, upper left: button and end switch together */
    let dBusy=0;  /* the display board is still showing the last picture: the program waits with the next one. Always answering 'free' let Indiana Jones 2008 draw hundreds of pictures a second, with no time left for the game */
    const in16=a=>{switch(a){case 0x1100028:return dBusy;case 0x1100000:return ~(stb<4?sw[2+stb*2]<<8|sw[1+stb*2]:0)&0xffff;case 0x1100002:return ~(flip()|sw[9])&0xffff;case 0x1100004:return ~(dip<<8|sw[0])&0xffff;case 0x1180000:return bankN|0x10}return a>=0x1100000&&a<0x1200000?0:0};
    const io8=a=>{switch(a&255){case 0x25:return 0x38|zc<<2|(door?3:0)}return 0};
    const r8=a=>{if(win(a)){const p=banked(a);return p<0?0:B[p]}return io8r(a)},r16=a=>{if(win(a)){const p=banked(a);return p<0?0:B[p&~1]|B[p|1]<<8}return io16r(a)},r32=a=>{if(win(a)){const p=banked(a)&~3;return p<0?0:B[p]|B[p+1]<<8|B[p+2]<<16|B[p+3]<<24}return io32r(a)};
    const io8r=a=>a>=0xffc00000?per(a&~3)>>>(a&3)*8&255:a>=0x1100000&&a<0x1200000?in16(a&~1)>>(a&1)*8&255:a>=0x2400000&&a<0x2400100?io8(a):0,io16r=a=>a>=0xffc00000?per(a&~3)>>>(a&2)*8&0xffff:a>=0x1100000&&a<0x1200000?in16(a):io8r(a)|io8r(a+1)<<8,io32r=a=>a>=0xffc00000?per(a)|0:io16r(a)|io16r(a+2)<<16;
    // lamps are lit one column at a time: how long each has been on since the last picture
    const lampOut=()=>{const c=colL&0x3ff;if(!c||!rowL)return;for(let i=0;i<10;i++)if(c>>i&1)for(let r=0;r<8;r++)if(rowL>>r&1)litT[i*8+r]=now};
    const out8=(a,v)=>{if(a>0x24000ff){if(a===0x2580000)bank(v&(big>0x2000000?15:3));return}const k=a&255;m.io[k]=v;switch(k){
        case 0x20:sNow=sNow&~0xff00|v<<8;break;case 0x21:sNow=sNow&~0xff|v;break;case 0x22:sNow=sNow&~0xff0000|v<<16;break;case 0x23:sNow=sNow&0xffffff|v<<24;break;case 0x26:auxD=v;if(o.ij)m.ext=v>>3&7;break;
        case 0x28:colL=colL&0x300|v;lampOut();return;case 0x29:colL=colL&255|(v&3)<<8;lampOut();return;case 0x2a:{let r=0;for(let i=0;i<8;i++)if(v>>i&1)r|=128>>i;rowL=r;lampOut();return}
        case 0x2b:m.gi[0]=v&1?0:8;if(auxS&~v&0xf8&&m.strobe)m.strobe(auxS&~v,auxD);auxS=v;return}sOr|=sNow};
    const w8=(a,v)=>{if(a>=0xffc00000)perW(a&~3,v);else if(a>=0x2400000&&a<0x3000000)out8(a,v)};
    const w16=(a,v)=>{if(a>=0xffc00000)perW(a&~3,v);else if(a>=0x109f000&&a<0x1100000){if(a&2){if(m.pcm.length<96000)m.pcm.push(v<<16>>16,R0)}else R0=v<<16>>16}else if(a>=0x1100000&&a<0x2000000){if(a===0x1100008){stb=v&&!(v&v-1)?31-Math.clz32(v):0}else if(a===0x1100020){vp[0]=v&31;dBusy=1}else if(a===0x1100022){vp[1]=v&31;dBusy=1}}
        else if(a>=0x2400000&&a<0x3000000){if(a===0x2400028){colL=v&0x3ff;lampOut()}else{out8(a,v&255);if(a<0x2400100)out8(a+1,v>>>8)}}};
    const w32=(a,v)=>{if(a>=0xffc00000)perW(a,v);else if(a>=0x109f000&&a<0x1100000){R0=v<<16>>16;if(m.pcm.length<96000)m.pcm.push(v>>16,R0)}else{w16(a,v&0xffff);if(a<0x2400100)w16(a+2,v>>>16)}};
    const cpu=arm7(buf,{cpi:1,rmap:RM,wmap:WM,r8,r16,r32,w8,w16,w32,busy:()=>false});m.cpu=cpu;m.buf=B;m.st=()=>({pend,mask,act,tc,us,pio,stb,vp:[...vp],now,door,vol:[...vol]});
    // the display: a byte for each dot, the low four bits its light, the high four let the picture behind it show through
    const shade=[];for(let i=0;i<16;i++)shade.push(((i&1)+(i>>1&1)*2+(i>>2&1)*4+(i>>3&1)*5)/12);m.shade=shade;
    const show=()=>{const a=0x180000+(vp[0]<<12),b=0x180000+(vp[1]<<12);let ch=false;for(let i=0;i<4096;i++){const p=B[a+i],x=p>>4,v=B[b+i]&x|p&~x&15;if(v!==pic[i]){pic[i]=v;ch=true}}if(palP>=0&&(ch||now-palT>2e6)){m.palN=palP;palP=-1;ch=true}if(ch)m.frameNo++};
    let palP=-1,palT=0,palS='';m.palN=-1;  /* a color ROM names its palette on the second serial port, 'P' and two hex digits, just before the picture it is for */
    let tF=0,tZ=0,tD=0,tS=0,lag=0;const FQ=40e6/4008,ZQ=40e6/120,DQ=40e6/62.67,SQ=40e6/60;
    m.run=n=>{let left=n*20+lag;while(left>0){let k=Math.min(left,FQ-tF);for(const t of tc)if(t.per&&t.t<k)k=t.t;if(k<1)k=1;const ov=cpu.run(k),d=cpu.idle?k:k+ov;m.idleT=(m.idleT||0)+(cpu.idle?1:0);now+=d;left-=d;
        for(let i=0;i<3;i++){const t=tc[i];if(t.per&&t.run&&(t.t-=d)<=0){t.t+=t.per;t.st|=0x10;fire(4+i)}}
        if((tF+=d)>=FQ){tF-=FQ;cpu.fiq=1}if((tZ+=d)>=ZQ){tZ-=ZQ;zc^=1}if((tD+=d)>=DQ){tD-=DQ;show();dBusy=0}
        for(let i=0;i<2;i++){const u=us[i];if(u.q.length&&now>=u.qt){u.qt=now+4000;const v=u.q.shift();if(u.rc>0){B[RM[u.rp>>>12]+(u.rp&4095)]=v;u.rp++;if(!--u.rc){u.st|=8;if(u.im&8)fire(i?2:3)}}else{u.rx.push(v);u.st|=1;if(u.im&1)fire(i?2:3)}}if(u.tc&&now>=u.at){u.tp+=u.tc;u.tc=0;u.st|=0x10;if(u.im&0x10)fire(i?2:3)}}
        if((tS+=d)>=SQ){tS-=SQ;m.sol=(sOr|s1)>>>0;s1=sOr;sOr=sNow;for(let c=0;c<10;c++){let q=0;for(let r=0;r<8;r++)if(litT[c*8+r]&&now-litT[c*8+r]<1.4e6)q|=1<<r;m.lamps[c]=q}if(o.mag&&!(auxS&8))m.ext=m.ext&~0xc0|(auxD>>7&1)<<6|(auxD>>6&1)<<7;m.sol2=o.ff&&B[0x100000+(o.ff&0xfffff)]===1?1:0}}
      lag=left};
    m.reset=()=>{B.fill(0,0,0x300000);B.set(boot,0);B.fill(0,0x320000,0x321000);bank(0);pend=mask=act=spur=pio=pioOut=0;pioEn=0x1ffffff;power=0x17c;stack=[];smr.fill(0);vec.fill(0);for(const t of tc)Object.assign(t,{on:0,run:0,mode:0,rc:0,im:0,st:0,per:0,t:0,t0:0,div:2});for(const u of us)Object.assign(u,{im:0,st:0x202|0x10,rx:[],q:[],qt:0,rp:0,rc:0,tp:0,tc:0,br:0,at:0});
      stb=zc=colL=rowL=auxD=auxS=sNow=sOr=s1=now=lag=0;litT.fill(0);vp=[0,0];pcmP=16;pcmV=0;vol=[1,1];m.pcm=[];pic.fill(0);cpu.reset();if(m.snd)m.snd.reset()};
    // switches 1-64; 65-72 coins; 0 to -7 tilt, slam tilt and the buttons in the coin door; flipper buttons 82 right, 84 left, 86 and 88 upper right and left
    m.door=v=>{door=v?1:0};m.setSw=(n,v)=>{if(n>=81&&n<=88){const b={82:1,84:2,86:4,88:8}[n];if(b)btn=v?btn|b:btn&~b;return}const q=n+7;if(q<0||q>79)return;if(v)sw[q>>3]|=1<<(q&7);else sw[q>>3]&=~(1<<(q&7))};
    m.getSw=n=>{if(n>=81&&n<=88)return !!(btn&({82:1,84:2,86:4,88:8}[n]||0));const q=n+7;return q>=0&&q<80?!!(sw[q>>3]>>(q&7)&1):false};
    // the light boards of the later games hang on the first serial port. lampV: how bright lamps 81 and up are, 0 to 255
    const LV=m.lampV=new Uint8Array(300),bus=o.bus,led=(n,v)=>{if(n>80&&n<300)LV[n]=v};let msg=[],ans=[];const NB={};
    const flush=nd=>{const u=us[0];if(nd){if(bus==='twd')ans.push(-ans.reduce((s,v)=>s+v,0)&255);ans.push(128)}u.q.push(...ans);ans=[];u.qt=now+20000};
    if(bus==='simple')m.tx=(p,v)=>{if(p)return;msg.push(v);if(msg.length<(msg[0]===0x80?50:2))return;if(msg[0]===0x80)for(let i=0;i<48;i++)led(81+i,Math.min(255,msg[2+i]*2.55));else if((msg[0]&0xf0)===0x90)led(130+(msg[0]&15)*2,Math.min(255,msg[1]*5.1));msg=[]};
    else if(bus)m.tx=(p,v)=>{if(p)return;msg.push(v);if(msg.length<2||msg.length<(msg[0]&128?3:2)+msg[1])return;const q=msg;msg=[];if(!(q[0]&128)){if(q[0]===3){ans=[0,bus==='twd'?0x0d:8,5];flush(0)}else if(q[0]===5){ans=[128];flush(0)}return}
      const ad=q[0]&15,nb=NB[ad]||(NB[ad]={n:0,st:1}),c=q[2],pay=q[1];nb.n++;const num=bus==='twd'?i=>(ad===3?82:117)+(i>31?i+38:i):bus==='st'?i=>81+(ad-5)*65+i:i=>81+i;
      if((c&0xc0)===0x80){const at=c&63;if(bus!=='twd')for(let i=0;i<pay-1;i++)led(num(at+i),q[3+i]);else if(q[3]===255)for(let i=0;i<(pay-3>>1);i++)led(num(at+i),q[5+i*2]);else for(let i=0;i<pay-3;i++)led(num(at+i),q[4+i]);return}
      const d32=v=>{ans.push(v&255,v>>>8&255,v>>>16&255,v>>>24&255)};if(c===0xf1){nb.n=0;nb.st=4;for(let i=0;i<64;i++)led(num(i),0)}else if(c===0xf2){ans=[4];flush(1)}else if(c===0xf8){d32(1);flush(1)}else if(c===0xfe){ans=[ad,0,bus==='twd'?0x0d:8,5];d32(0x042d502b);ans.push(0,5);flush(1)}else if(c===0xff){if(bus==='twd'){if(ad===8){d32(nb.n);d32(nb.st)}}else if(bus==='mt'){d32(nb.n-1);ans.push(nb.st,0)}flush(1);nb.st=0}};
    {const tx=m.tx;m.tx=(p,v)=>{if(p!==1){if(tx)tx(p,v);return}if(v!==10&&v!==13){if(palS.length<80)palS+=String.fromCharCode(v);return}const q=/^P([0-9A-F]{2})$/i.exec(palS);palS='';if(q){palP=parseInt(q[1],16);palT=now}}}
    // boards on the auxiliary connector: more coils (51 and up, in m.ext) and a few lamps. st: the strobe lines that just fell
    m.strobe=(st,d)=>{const put=(k,n)=>{m.ext=(m.ext&~(((1<<n)-1)<<k)|(d&(1<<n)-1)<<k)>>>0};if(o.led3&&st&(o.led3===1?8:16))for(let i=0;i<3;i++)led(86+i,d>>(2-i)&1?255:0);if(o.aux8&&st&(o.aux8===1?16:32))put(0,8);if(o.aux6&&st&32)put(0,6);if(o.aux12){if(st&16)put(8,6);if(st&32)put(0,6)}if(o.flames&&st&8)for(let i=0;i<8;i++)led(151+i,d>>i&1?255:0);
      if(o.tron){if(st&16)for(let i=0;i<3;i++)led(101+i,d>>(3+i)&1?255:0);if(st&32)for(let i=0;i<3;i++)led(104+i,d>>(3+i)&1?255:0)}if(o.fg&&st&128){fgL.unshift(d);fgL.length=4;const c=fgL[0]&128?0:fgL[3];for(let g=0;g<2;g++)if(c>>g&1)for(const [k,w,n] of [[2,0,4],[1,8,4],[0,16,5]])for(let i=0;i<n;i++)led(81+g*24+w+i,fgL[k]>>i&1?255:0)}};const fgL=[0,0,0,0];
    m.pixels=out=>{for(let i=0;i<4096;i++)out[i]=pic[i];return out};m.setSound=s=>{m.snd=s};return m}
  return {cpu6809,wpc,pic,ym2151,wpcSound,adsp2105,dcsSound,cpu6808,cpuZ80,dataEast,sys11,s11Sound,sysOld,oldSound,whitestar,arm7,deSound1,deSound2,deSound3,sam}};
const ROMEMU=ROMEMU_SRC();
/* Notices for the parts that follow other projects' code (the security chip, the speech chip's filter, the signal processor):
   PinMAME, wpc.c, hc55516.c and adsp2100.c: BSD-3-Clause, copyright (C) 1999-2026 PinMAME development team and contributors, and Aaron Giles. Redistribution and use in source and binary forms, with or without
   modification, are permitted provided that the following conditions are met: 1. Redistributions of source code must retain the above copyright notice,
   this list of conditions and the following disclaimer. 2. Redistributions in binary form must reproduce the above copyright notice, this list of
   conditions and the following disclaimer in the documentation and/or other materials provided with the distribution. 3. Neither the name of the
   copyright holder nor the names of its contributors may be used to endorse or promote products derived from this software without specific prior
   written permission. THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT
   NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER
   OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO,
   PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY,
   WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF
   ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
   WPC-Emu: copyright 2018 Michael Vogt (neophob), Apache License 2.0, http://www.apache.org/licenses/LICENSE-2.0 */
