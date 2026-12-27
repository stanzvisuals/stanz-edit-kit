/* Motion presets share the same renderer for preview and output.
   t is normalised from the first frame (0) through the last frame (1). */
'use strict';
const Motion = (() => {
  const clamp=x=>Math.min(1,Math.max(0,x));
  function ease(x) {x=clamp(x);return x*x*(3-2*x);}
  const bell=(x,spread)=>Math.exp(-x*x/(spread*spread));
  const tau=Math.PI*2;
  const transitions=['Prism whip','Crash zoom','Split shutter','Film burn'];
  const overlays=['Lens streak','Gold embers','Ink sparks','Film leak'];
  const palette=['#6dcfff','#ffab41','#fff6c8','#ff6533'];
  function glow(d,x,y,w,h,color,power=1,core=false) {
    if(power<=0||w<=0||h<=0)return;
    d.save();d.translate(x,y);d.scale(w,h);d.globalAlpha*=clamp(power);
    const g=d.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,core?'#ffffff':color);
    g.addColorStop(.16,color+'cb');
    g.addColorStop(.49,color+'42');
    g.addColorStop(1,color+'00');
    d.fillStyle=g;d.fillRect(-1,-1,2,2);d.restore();
  }
  function transition(d,A,B,t,which,strength) {
    const {width:w,height:h}=d.canvas;
    d.save();
    d.fillStyle='#07060a'; d.fillRect(0,0,w,h);
    if(t<=0||t>=1) {d.drawImage(t<=0?A:B,0,0,w,h);d.restore();return;}
    const peak=Math.sin(t*Math.PI)**2;
    if(which===0) {
      // Whip two abutting plates through a slanted gate with temporal samples.
      const pos=ease((t-.13)/.74), v=bell(t-.5,.173)*strength;
      function smear(shift,opacity) {
        d.save();d.globalAlpha=opacity;
        d.translate(w/2,h/2);d.transform(1,0,-.15*v*w/h*.5625,1,0,0);
        d.scale(1+.31*v,1+.17*v);
        const x=(-.5-pos+shift)*w;
        d.drawImage(A,x,-h/2,w+1,h);
        d.drawImage(B,x+w,-h/2,w,h);
        d.restore();
      }
      smear(0,1);
      for(let i=1;i<=7;i++)smear(((i%2)?1:-1)*i*.019*v,.72/(i+1));
      d.globalCompositeOperation='screen';
      const x=w*(1-pos);
      glow(d,x,h*.45,w*.34,h*1.6,'#ff623e',v*.65);
      glow(d,x+w*.09,h*.55,w*.13,h*1.2,'#5dbeff',v*.8);
      glow(d,x,h*.5,w*.016,h,'#ffebe0',v*.9,true);
    } else if(which===1) {
      const z=peak**2*strength, k=ease((t-.39)/.22);
      d.translate(w/2,h/2);
      for(let i=0;i<11;i++) {
        const s=1+z*(1.38-i*.09);
        d.save();d.rotate(z*(t-.5)*1.07+z*i*.006);d.scale(s,s);
        const opacity=i===0?1:.14*z;
        if(k<1){d.globalAlpha=opacity;d.drawImage(A,-w/2,-h/2,w,h);}
        if(k>0){d.globalAlpha=k*opacity;d.drawImage(B,-w/2,-h/2,w,h);}
        d.restore();
      }
      d.globalCompositeOperation='screen';
      glow(d,0,0,w*.9,h*1.1,'#c9efff',bell(t-.5,.085)*strength*.86,true);
    } else if(which===2) {
      d.drawImage(A,0,0,w,h);
      const count=7, skew=.17*w;
      for(let i=0;i<count;i++){
        const k=ease((t-.049*i)/.706), s=i%2?1:-1;
        const x=(w+skew)/count*i, step=(w+skew)/count, y=s*h*(1-k);
        d.save(); d.beginPath();
        d.moveTo(x,0);d.lineTo(x+step+1,0);d.lineTo(x+step+1-skew,h);d.lineTo(x-skew,h);d.closePath();d.clip();
        d.drawImage(B,0,y,w,h);
        if(k>0 && k<1) {
          d.globalAlpha=Math.sin(k*Math.PI)*strength;
          d.fillStyle='#ffcba3';d.fillRect(0,y+(s===1?0:h-5),w,h*.008);
          d.globalCompositeOperation='screen';
          glow(d,x+step/2-skew*.5,h*.5,step*.66,h,'#91a4ff',.51);
        }
        d.restore();
      }
    } else {
      d.drawImage(A,0,0,w,h);
      const x=(ease((t-.14)/.72)*1.8-.4)*w;
      const edge=y=>x+w*(.07*Math.sin(y*6+t*5)+.035*Math.cos(y*17)+.013*Math.cos(y*48+t*8));
      d.save();d.beginPath();d.moveTo(-1,0);
      for(let i=0;i<=100;i++) d.lineTo(edge(i/100),i*h/100);
      d.lineTo(-1,h);d.closePath();d.clip();d.drawImage(B,0,0,w,h);d.restore();
      d.globalCompositeOperation='screen';d.globalAlpha=peak*(.55+.45*strength);
      glow(d,x,h*.44,w*.72,h*1.5,'#ff3913',.96);
      for(let i=-2;i<=12;i++) {
        glow(d,edge(i*.1),i*h*.1,w*.25,h*.35,'#ff961b',.9,true);
        glow(d,edge(i*.1),i*h*.1,w*.066,h*.23,'#fff9bb',1,true);
      }
      glow(d,x,h*.52,w*1.2,h*1.7,'#fff8bf',bell(t-.5,.083)*strength,true);
    }
    d.restore();
  }
  function flare(d,t,col,rand) {
    const x=-250+1500*ease(t),y=300-70*t+12*Math.sin(t*tau);
    d.globalCompositeOperation='lighter';
    const b=.8+.2*Math.sin(27*t);
    glow(d,x,y,320,185,col,.34*b,true);
    glow(d,x,y,865,25,col,.38*b);
    glow(d,x,y,760,4.1,col,.89,true);
    glow(d,x,y,280,1.6,'#fcfcff',1,true);
    for (let i=0;i<19;i++){
      const z=(rand()-.5)*42;
      glow(d,x+rand()*600-300,y+z,65+rand()*400,rand()*1.4+.6,col,rand()*.32);
    }
    glow(d,x,y,34,66,col,.73,true);
    glow(d,x,y,100,17,'#e0faff',.94,true);
    glow(d,x,y,35,20,'#ffffff',1,true);
    for(let i=0;i<13;i++){
      const p=rand()*2.7-1.52, a=500+(x-500)*p, b=281+(y-281)*p;
      const s=4+rand()**2*57;
      glow(d,a,b,s*.74,s,i%4===0?'#ff9472':col,rand()*.37);
      if(i%3===0){
        d.save();d.strokeStyle=col+'42';d.lineWidth=1.2;
        d.beginPath();d.ellipse(a,b,s*.67,s,0,0,tau);d.stroke();d.restore();
      }
    }
  }
  function embers(d,t,col,rand) {
    d.globalCompositeOperation='lighter';
    for(let i=0;i<226;i++){
      const z=rand(), p=(rand()+t*(.29+z*.83))%1;
      const phase=rand()*tau;
      const x=rand()*1260-165+110*p+24*Math.cos(p*5+phase);
      const y=620-p*720+24*Math.sin(t*4+phase);
      const rad=.65+z**3*3.55;
      const a=(.46+.49*Math.sin(phase+t*(5+rand()*14))**2)*ease(p*8)*ease((1-p)*7);
      if(i%16===0) {
        glow(d,x,y,rad*10,rad*10,col,.28*a);
      } else {
        glow(d,x,y,rad*4.5,rad*4.5,col,.42*a);
        d.save();d.translate(x,y);d.rotate(.25+.32*Math.sin(phase+t*6));
        glow(d,0,0,rad*.71,rad*(i%4===0?4.5:1.65),col,a,true);
        d.restore();
      }
    }
  }
  function sparks(d,t,col,rand) {
    const aspectRatio=d.canvas.width/d.canvas.height*0.5625;
    d.lineJoin=d.lineCap='round';
    const groups=[[223,146,0],[772,329,.13],[737,114,.34],[310,413,.46],[518,252,.62]];
    for (const [x,y,start] of groups) {
      const p=clamp((t-start)/.38);
      for(let i=0;i<11;i++){
        const angle=tau*(i+.14*rand())/11, len=39+rand()*94;
        const a=14+len*ease((p-.24)*1.4),b=14+len*ease(p*2.6);
        const thick=2+rand()*6;
        const bend=(rand()-.5)*13;
        if (p<=0||p>=1||b-a<.5) continue;
        d.save();d.translate(x,y);d.scale(1,aspectRatio);d.rotate(angle);d.globalAlpha*=ease(p*8)*ease((1-p)*6);
        d.strokeStyle=col;d.lineWidth=thick*(1-.6*p);
        d.beginPath();d.moveTo(a,0);d.lineTo(a+.54*(b-a),bend*.42);d.lineTo(b,bend);
        d.stroke();d.restore();
      }
      if (p>0&&p<1) {
        d.save();d.translate(x,y);d.scale(1,aspectRatio);d.rotate(-.31+p*.63);d.scale(1,.92);
        d.globalAlpha*=ease(p*8)*ease((1-p)*4);
        d.beginPath();d.strokeStyle=col;d.lineWidth=4;
        const a=clamp((p-.37)/.63)*10,b=clamp(p*2.4)*10;
        for(let i=a;i<=b;i+=.045){
          const f=Math.floor(i);
          const pt=j=>[(j%2?16:39)*Math.sin(j*Math.PI/5),-(j%2?16:39)*Math.cos(j*Math.PI/5)];
          const u=pt(f),v=pt(f+1);
          d.lineTo(u[0]+(v[0]-u[0])*(i-f),u[1]+(v[1]-u[1])*(i-f));
        }
        d.stroke(); d.restore();
      }
    }
  }
  function leak(d,t,col,rand) {
    d.globalCompositeOperation='lighter';
    const x=50+903*ease(t),s=.75+.16*Math.sin(12*t)+.07*Math.cos(49*t);
    d.save();d.translate(x,281);d.rotate(-.135+.2*t);
    glow(d,0,75,483*s,760,col,.57);
    glow(d,-23,-183,193*s,665,col,.69,true);
    glow(d,-54,251,133*s,495,'#ffbf54',.62);
    glow(d,-70,12,18*s,677,'#ffefbe',.41);
    for(let i=0;i<32;i++){
      glow(d,rand()*260-148,rand()*700-350,rand()*2+.4,300+rand()*500,col,rand()*.09);
    }
    d.restore();
    for (let i=0;i<8;i++){
      glow(d,997,((i*104+t*332)%832)-116,54,36,col,.45);
    }
  }
  function overlay(d,t,which,strength,color,seed) {
    const w=d.canvas.width,h=d.canvas.height;
    d.save();
    d.scale(w/1000,h/562.5);
    d.globalAlpha=clamp(strength)*ease(t*9)*ease((1-t)*9);
    [flare,embers,sparks,leak][which](d,t,color,Scenes.random(seed));
    d.restore();
  }
  return {transition,overlay,transitions,overlays,palette};
})();
