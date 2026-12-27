/* Two original, procedural Lagos demo plates. No media is downloaded. */
'use strict';
const Scenes = (() => {
  function random(seed) {
    return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  }
  function paint(night) {
    const c=document.createElement('canvas');
    c.width=2560; c.height=1440;
    const d=c.getContext('2d');
    d.scale(2,2);
    const r=random(night?21:59);
    const W=1280, H=720, y0=474, sx=night?450:745, sy=night?236:315;
    function gradient(stops,a,b) {
      const g=d.createLinearGradient(0,a,0,b);
      stops.forEach(([p,col])=>g.addColorStop(p,col));
      return g;
    }
    function circle(x,y,rad,col) {
      d.fillStyle=col; d.beginPath(); d.arc(x,y,rad,0,Math.PI*2); d.fill();
    }
    function glow(x,y,rad,col) {
      const g=d.createRadialGradient(x,y,0,x,y,rad);
      g.addColorStop(0,col); g.addColorStop(1,col.slice(0,7)+'00');
      circle(x,y,rad,g);
    }
    function line(x,y,X,Y,color,w=1) {
      d.beginPath(); d.moveTo(x,y); d.lineTo(X,Y); d.lineWidth=w; d.strokeStyle=color; d.stroke();
    }
    d.fillStyle=gradient(night?[[0,'#040c27'],[.4,'#094b85'],[.82,'#24abc8'],[1,'#82ebe0']]:
      [[0,'#360f35'],[.31,'#b82d39'],[.60,'#ff6232'],[.85,'#ffa83c'],[1,'#ffcd84']],0,y0);
    d.fillRect(0,0,W,H);
    glow(sx,sy,455,night?'#2bf5ff5e':'#ffd3429d');
    if(night) for(let i=0;i<520;i++) circle(r()*W,r()*350,r()*.96,'#e9ffff88');
    glow(sx,sy,night?121:213,night?'#d2fffe88':'#fff06b99');
    circle(sx,sy,night?57:136,night?'#c9fffa':gradient([[0,'#fffdd3'],[.55,'#ffec8e'],[1,'#ffaf49']],185,445));
    for(let i=0;i<94;i++){
      const x=r()*W, y=r()*380, l=r()*265;
      d.fillStyle=night?'#1f508629':'#e757322b';
      d.beginPath(); d.ellipse(x,y,l,1+r()*6,-.026,0,Math.PI*2); d.fill();
    }
    for(let layer=0;layer<3;layer++) {
      const base=[y0-16,y0-8,y0][layer];
      const col=(night?['#145883','#0e395e','#081a39']:['#d45739','#862638','#32142e'])[layer];
      for(let x=-5;x<W;){
        const w=9+r()*38;
        let h=(22+Math.pow(r(),3)*125)*(1-.85*Math.exp(-Math.pow((x-sx)/207,2)));
        if(layer===2) h*=.45;
        if(x>895 && x<935 && layer===1)h=191;
        const y=base-h;
        d.fillStyle=col;
        d.fillRect(x,y,w+1,h+1);
        d.fillRect(x+w*.3,y-5,w*.4,6);
        if(r()<.2) line(x+w*.44,y,x+w*.44,y-24,col,1.3);
        for(let k=x+4;k<x+w-2;k+=4) for(let j=y+5;j<base-5;j+=6) {
          if(r()>(night?.45:.14))continue;
          d.fillStyle=night?(r()<.6?'#46eaff96':'#ffbd7eac'):'#ffc142c9';
          d.fillRect(k,j,2,2);
        }
        x+=w-.5;
      }
    }
    d.fillStyle=gradient(night?[[0,'#164979'],[1,'#05091e']]:[[0,'#d34e35'],[.54,'#711937'],[1,'#230f2e']],y0,H);
    d.fillRect(0,y0,W,H-y0);
    for(let i=0;i<5100;i++){
      const y=r(), x=r()*W, dev=(x-sx)/(50+y*102);
      const light=r()<Math.exp(-dev*dev);
      d.fillStyle=light?(night?'#62ebff99':'#ffc254ca'):(night?'#05113880':'#370d3199');
      d.fillRect(x,y0+y*(H-y0),r()*26+3,.4+y*1.9);
    }
    if(night) {
      for (const [x,h,span] of [[769,305,378],[296,163,194]]) {
        const y=430-h;
        const ink='#06132c';
        for(let i=0;i<18;i++) for(let dir of [-1,1]){
          const X=x+dir*(span*(i+2)/19);
          line(x,y+i*4,X,432,'#a3ffffa8',1.5);
          line(x,y+i*4+2,X,434,ink,.75);
        }
        line(x,y-14,x,545,ink,13); line(x-5,y-15,x-5,438,'#8bedee',2);
        line(x,y+73,x-40,432,ink,9);
        glow(x,y-15,23,'#ff656580');circle(x,y-15,3,'#ff816a');
      }
      d.fillStyle='#070f29';d.fillRect(0,430,W,16);
      for(let i=0;i<W;i+=102)d.fillRect(i,440,9,62);
      for(let i=10;i<W;i+=58){
        line(i,431,i,411,'#0c2953',2); glow(i,411,16,'#ff974186');circle(i,411,2.6,'#ffffc6');
        d.fillStyle='#ff964848';
        for(let k=0;k<9;k++)d.fillRect(i+r()*20-10,484+k*6,8,1.5);
      }
      line(0,430,W,430,'#ff9680',2.7);
      line(0,425,W,425,'#ffea8e',1.6);
    } else {
      // A small flock in the last sunlight.
      for (let i=0;i<10;i++) {
        const x=440+i*27+r()*14,y=230-35*Math.sin(i*.5)+r()*21,s=4+r()*8;
        d.strokeStyle='#491a2c'; d.lineWidth=1.75;
        d.beginPath();d.moveTo(x-s,y-3);d.quadraticCurveTo(x-3,y-3,x,y+1);
        d.quadraticCurveTo(x+4,y-5,x+s,y-6);d.stroke();
      }
    }
    function palm(x,y,h,lean) {
      const ink=night?'#030b1b':'#160e23';
      d.save();d.translate(x,y);d.scale(h/460,h/460);
      d.fillStyle=ink;
      d.beginPath(); d.moveTo(-19,0); d.quadraticCurveTo(lean*.92,-218,lean-5,-460);
      d.lineTo(lean+6,-460);d.quadraticCurveTo(lean+21,-197,20,0);d.fill();
      d.translate(lean,-460);
      for(let i=0;i<15;i++) {
        const side=(i%2)*2-1, dx=side*(60+r()*185),dy=-90+r()*245,bend=70+r()*102;
        for(let j=0;j<66;j++) {
          const p=j/66,q=(j+1)/66, fx=dx*p,fy=dy*p-bend*p*(1-p)*4;
          const l=(.22+Math.sin(p*Math.PI)*.74)*(.47+r()*.65)*68;
          line(fx,fy,dx*q,dy*q-4*bend*q*(1-q),ink,6*(1-p)+.8);
          d.beginPath(); d.moveTo(fx,fy); d.lineTo(fx+side*6,fy);
          d.quadraticCurveTo(fx+side*l*.55,fy+l*.18,fx+side*l*.54,fy+l);
          d.quadraticCurveTo(fx+side*l*.24,fy+l*.36,fx,fy); d.fill();
        }
      }
      d.restore();
    }
    if(night){palm(1283,744,494,-46);palm(1160,750,366,-32);}
    else {palm(30,785,568,133); palm(244,785,383,96); palm(1300,770,394,-84);}
    const vignette=d.createRadialGradient(640,320,278,640,320,755);
    vignette.addColorStop(0,'#08051100');vignette.addColorStop(1,'#060416ab');
    d.fillStyle=vignette;d.fillRect(0,0,W,H);
    return c;
  }
  const cache=[];
  function draw(d,i,t) {
    const c=cache[i] ||= paint(i);
    const {width:w,height:h}=d.canvas;
    const s=Math.max(w/c.width,h/c.height)*(1.035+.069*(i?1-t:t));
    const x=(w-c.width*s)*(i?.40+.15*t:.62-.20*t);
    d.drawImage(c,x,(h-c.height*s)*.56,c.width*s,c.height*s);
  }
  return {draw,random};
})();
