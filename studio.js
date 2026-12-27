'use strict';
const $=id=>document.getElementById(id);
const all=selector=>[...document.querySelectorAll(selector)];
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function node(tag,value) {
  const el=document.createElement(tag);
  if(value!==undefined)el.textContent=value;
  return el;
}
function canvas(w,h,read=false) {
  const c=node('canvas');c.width=w;c.height=h;
  return c.getContext('2d',{willReadFrequently:read});
}
function cover(d,source) {
  const {width:w,height:h}=d.canvas;
  const a=source.videoWidth||source.naturalWidth||source.width;
  const b=source.videoHeight||source.naturalHeight||source.height;
  const scale=Math.max(w/a,h/b);
  d.fillStyle='black';d.fillRect(0,0,w,h);
  d.drawImage(source,(w-a*scale)/2,(h-b*scale)/2,a*scale,b*scale);
}
function pressed(el,on){el.setAttribute('aria-pressed',String(on));}
function sizeLabel(n) {
  let i=0;
  while(n>=1000&&i<4) {n/=1000;i++;}
  return n.toFixed(i?1:0)+' '+['B','KB','MB','GB','TB'][i];
}
let toastTimer;
function toast(text) {
  clearTimeout(toastTimer);
  $('notice').textContent=text;$('notice').hidden=false;
  toastTimer=setTimeout(()=>$('notice').hidden=true,7000);
}
const defaults=()=>({
  cut:{preset:2,power:88,frames:25},
  fx:{preset:0,power:100,frames:50,color:Motion.palette[0]}
});
const prefs=defaults();
let mode='cut',fps=25,position=.44,playing=false,bg='grid',bgImage=null;
let stage=canvas(960,540),A=canvas(960,540),B=canvas(960,540);
const view=$('viewer').getContext('2d');
const demos=()=>['Lagoon sunset','Night bridge'].map((name,index)=>({name,index}));
let clips=demos();
const settings=()=>prefs[mode];
const names=()=>mode==='cut'?Motion.transitions:Motion.overlays;
const dims=()=>$('size').value.split('x').map(Number);
const clock=f=>[Math.floor(f/fps/60),Math.floor(f/fps)%60,f%fps].map(x=>String(x).padStart(2,'0')).join(':');
function bar(el){el.style.setProperty('--fill',(el.value-el.min)/(el.max-el.min)*100+'%');}
function dispose(c) {
  if(c?.url) {
    if(c.video) {c.media.removeAttribute('src');c.media.load();}
    URL.revokeObjectURL(c.url);
  }
}
function after(el,event,action) {
  return new Promise((resolve,reject)=>{
    const cleanup=()=>{clearTimeout(timer);el.removeEventListener(event,ok);el.removeEventListener('error',fail);};
    const ok=()=>{cleanup();resolve();};
    const fail=()=>{cleanup();reject(Error('Unable to decode this file. Try a shorter H.264 MP4 or a JPG / PNG still.'));};
    const timer=setTimeout(fail,15000);
    el.addEventListener(event,ok,{once:true});el.addEventListener('error',fail,{once:true});
    try {action();}catch(e){cleanup();reject(e);}
  });
}
async function loadFile(file,slot) {
  const video=file.type.startsWith('video/')||/\.(mov|mp4|webm|m4v|mkv)$/i.test(file.name);
  if(slot===2&&video)throw Error('Choose an image for the preview background.');
  const media=video?node('video'):new Image(),url=URL.createObjectURL(file);
  if(video){media.muted=true;media.playsInline=true;media.preload='auto';}
  const clip={name:file.name,url,media,video};
  try {
    await after(media,video?'loadeddata':'load',()=>media.src=url);
    if(video&&(!media.videoWidth||!Number.isFinite(media.duration)||!media.duration))throw Error('This clip has no readable video track.');
  } catch(e){dispose(clip);throw e;}
  if(slot===2){dispose(bgImage);bgImage=clip;backdrop('custom');return;}
  dispose(clips[slot]);clips[slot]=clip;sourceLabels();refresh();
  if(video && media.duration<prefs.cut.frames/fps)toast('Short clip. The nearest end frame will be held where needed.');
}
async function frame(d,clip,index,t,frameIndex,count) {
  if(!clip.media){Scenes.draw(d,clip.index,t);return;}
  if(clip.video) {
    const v=clip.media;
    const target=index===0?v.duration-(count-frameIndex)/fps:frameIndex/fps;
    const time=Math.max(0,Math.min(target,v.duration-.001));
    if(Math.abs(v.currentTime-time)>.0001||v.seeking) {
      await after(v,'seeked',()=>v.currentTime=time);
      // A decoder can stay pinned at EOF after the last frame of a short MP4.
      // Reset it and verify the seek instead of writing a stale frame.
      if(Math.abs(v.currentTime-time)>.003) {
        await after(v,'loadeddata',()=>v.load());
        if(time>.0001)await after(v,'seeked',()=>v.currentTime=time);
        if(Math.abs(v.currentTime-time)>.003)throw Error('Frame seek failed. Try a constant-rate H.264 proxy.');
      }
    }
  }
  cover(d,clip.media);
}
function sourceLabels() {
  all('[data-clip]').forEach((el,i)=>{
    const clip=clips[i],d=el.querySelector('canvas').getContext('2d');
    el.querySelector('strong').textContent=clip.name;
    el.title='Replace '+clip.name;
    if(clip.media)cover(d,clip.media);else Scenes.draw(d,clip.index,.5);
  });
}
function drawBackdrop(d) {
  const {width:w,height:h}=d.canvas;
  if(bg==='custom'&&bgImage)return cover(d,bgImage.media);
  if(bg==='scene')return Scenes.draw(d,1,.5);
  d.fillStyle=bg==='dark'?'#000':'#36383e';d.fillRect(0,0,w,h);
  if(bg==='grid'){
    d.fillStyle='#292b30';
    for(let y=0;y<h;y+=19)for(let x=y%38?19:0;x<w;x+=38)d.fillRect(x,y,19,19);
  }
}
function backdrop(choice) {
  bg=choice;all('[data-bg]').forEach(el=>pressed(el,el.dataset.bg===bg));pressed($('ownBg'),bg==='custom');
  $('bgInfo').textContent=(choice==='custom'?bgImage.name+' · ':'')+'Only the effect exports. Place it above the picture on V2.';
  refresh();
}
async function paintFrame(d,first,second,i,cfg,tool) {
  const t=i/(cfg.frames-1);
  if(tool==='cut') {
    await Promise.all([frame(first,clips[0],0,t,i,cfg.frames),frame(second,clips[1],1,t,i,cfg.frames)]);
    Motion.transition(d,first.canvas,second.canvas,t,cfg.preset,cfg.power/100);
  } else {
    d.clearRect(0,0,d.canvas.width,d.canvas.height);
    Motion.overlay(d,t,cfg.preset,cfg.power/100,cfg.color,51);
  }
}
function resizePreview() {
  const [w,h]=dims(),ratio=960/Math.max(w,h),x=Math.round(w*ratio),y=Math.round(h*ratio);
  if(stage.canvas.width===x&&stage.canvas.height===y)return;
  stage=canvas(x,y);A=canvas(x,y);B=canvas(x,y);
  view.canvas.width=x;view.canvas.height=y;
}
let revision=0,previewing=false,previewTask=Promise.resolve();
function refresh() {
  revision++;
  if(previewing||mode==='org'||busy)return;
  previewing=true;
  previewTask=(async()=>{
    try{
      let id;
      do {
        id=revision;
        if(mode==='org'||busy)break;
        const cfg={...settings()},i=Math.round(position*(cfg.frames-1));
        await paintFrame(stage,A,B,i,cfg,mode);
        if(mode==='org'||busy)break;
        if(mode==='fx')drawBackdrop(view);
        view.drawImage(stage.canvas,0,0);
        $('tc').textContent=clock(i);$('scrub').value=position*1000;bar($('scrub'));
      }while(revision!==id);
    }catch(e){pause();toast(e.message);}
    finally{previewing=false;}
  })();
}
let loopToken=0;
function playIcon() {
  $('play').setAttribute('aria-label',playing?'Pause':'Play');
  $('play').querySelector('use').setAttribute('href',playing?'#i-pause':'#i-play');
}
function pause(){loopToken++;playing=false;playIcon();}
function play(restart=false) {
  if(playing&&!restart){pause();return;}
  if(restart||position>=.999)position=0;
  const token=++loopToken;
  playing=true;playIcon();
  let start=performance.now()-position*1000*settings().frames/fps,prev=-1;
  function tick(time) {
    if(token!==loopToken||!playing)return;
    const n=settings().frames,idx=Math.max(0,Math.floor((time-start)*fps/1000));
    if(idx>=n) {
      if($('loop').getAttribute('aria-pressed')!=='true'){position=1;refresh();pause();return;}
      if(idx>=n+Math.round(.35*fps)){start=time;prev=-1;}
      else if(prev!==n-1){position=1;prev=n-1;refresh();}
    } else if(idx!==prev) {prev=idx;position=idx/(n-1);refresh();}
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
function labels() {
  const cfg=settings(),cut=mode==='cut';
  $('length').max=cut?60:150;$('length').value=cfg.frames;
  $('power').value=cfg.power;bar($('power'));bar($('length'));
  $('powerOut').textContent=cfg.power+'%';
  $('lengthOut').textContent=cfg.frames+' fr · '+(cfg.frames/fps).toFixed(2)+' s';
  $('end').textContent=clock(cfg.frames);
  $('frameInfo').textContent=dims().join(' × ')+'   /   '+fps+' fps';
  $('render').querySelector('span').textContent=cut?'Export transition':'Export overlay';
  const f=$('format').value==='mov'?'MOV':'ZIP';
  $('renderNote').textContent=(cut?'Silent overlap':'Transparent alpha')+' · '+cfg.frames+' frames · '+f;
  all('.preset').forEach((el,i)=>pressed(el,i===cfg.preset));
  if(!cut){
    $('colour').value=cfg.color;
    all('#swatches button').forEach(el=>pressed(el,el.dataset.color===cfg.color));
  }
}
function buildPresets() {
  const first=canvas(320,180),second=canvas(320,180);
  Scenes.draw(first,0,.5);Scenes.draw(second,1,.5);
  $('presets').replaceChildren();
  names().forEach((name,i)=>{
    const el=node('button'),thumb=canvas(320,180);
    el.className='preset';
    if(mode==='cut')Motion.transition(thumb,first.canvas,second.canvas,[.47,.398,.46,.405][i],i,.95);
    else Motion.overlay(thumb,[.47,.65,.205,.4][i],i,1,Motion.palette[i],51);
    el.append(thumb.canvas,node('span',name));$('presets').append(el);
    el.onclick=()=>{
      const cfg=settings();cfg.preset=i;
      if(mode==='fx')cfg.color=Motion.palette[i];
      labels();play(true);
    };
  });
}
function switchTo(tool) {
  pause();mode=tool;
  all('nav button').forEach(el=>pressed(el,el.dataset.tool===mode));
  $('editor').hidden=mode==='org';$('org').hidden=mode!=='org';
  if(mode==='org')return;
  const cut=mode==='cut';
  $('sources').hidden=!cut;$('backdrops').hidden=cut;$('tint').hidden=cut;
  $('heading').textContent=cut?'Transition presets':'Overlay presets';
  position=cut?.44:.5;
  buildPresets();labels();refresh();
}
all('nav button').forEach(el=>el.onclick=()=>switchTo(el.dataset.tool));
$('scrub').oninput=()=>{pause();position=+$('scrub').value/1000;refresh();};
$('play').onclick=()=>play();
$('loop').onclick=()=>pressed($('loop'),$('loop').getAttribute('aria-pressed')!=='true');
$('reset').onclick=()=>{prefs[mode]=defaults()[mode];$('fps').value=25;fps=25;$('size').selectedIndex=0;$('format').selectedIndex=0;resizePreview();switchTo(mode);};
$('power').oninput=()=>{settings().power=+$('power').value;labels();refresh();};
$('length').oninput=()=>{pause();settings().frames=+$('length').value;labels();refresh();};
$('fps').onchange=()=>{pause();fps=+$('fps').value;labels();refresh();};
$('size').onchange=()=>{pause();resizePreview();labels();refresh();};
$('format').onchange=labels;
$('colour').oninput=()=>{settings().color=$('colour').value;labels();refresh();};
for(const color of [...Motion.palette,'#cf88ff','#78ffbb']) {
  const btn=node('button');btn.style.background=color;btn.dataset.color=color;
  btn.title='Tint '+color;btn.setAttribute('aria-label',btn.title);
  btn.onclick=()=>{settings().color=color;labels();refresh();};$('swatches').append(btn);
}
all('[data-bg]').forEach(el=>el.onclick=()=>backdrop(el.dataset.bg));
$('swap').onclick=async()=>{pause();await previewTask;clips.reverse();sourceLabels();refresh();};
$('demo').onclick=async()=>{pause();await previewTask;clips.forEach(dispose);clips=demos();sourceLabels();refresh();};
let uploadSlot=0;
function choose(slot) {
  pause();uploadSlot=slot;
  $('media').accept=slot===2?'image/*':'video/*,image/*';
  $('media').value='';$('media').click();
}
async function replace(file,slot) {
  if(!file||busy)return;
  pause();await previewTask;
  await runTask('Opening media',async()=>{await loadFile(file,slot);},false);
  refresh();
}
$('media').onchange=()=>replace($('media').files[0],uploadSlot);
$('ownBg').onclick=()=>choose(2);
all('[data-clip]').forEach((el,i)=>{
  el.onclick=()=>choose(i);
  el.ondragover=e=>{e.preventDefault();el.classList.add('drop');};
  el.ondragleave=()=>el.classList.remove('drop');
  el.ondrop=e=>{e.preventDefault();el.classList.remove('drop');replace(e.dataTransfer.files[0],i);};
});
document.addEventListener('keydown',e=>{
  if(mode==='org'||busy||$('guide').open||e.target.closest('input,select,button')||e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.code==='Space'){e.preventDefault();play();}
  if(['ArrowLeft','ArrowRight'].includes(e.code)){
    e.preventDefault();pause();const last=settings().frames-1;
    position=Math.max(0,Math.min(1,(Math.round(position*last)+(e.code==='ArrowLeft'?-1:1))/last));refresh();
  }
});
$('help').onclick=()=>{pause();$('guide').showModal();};
$('close').onclick=()=>$('guide').close();

// A modal keeps the render parameters stable for every frame in a job.
let busy=false,cancelled=false;
function progress(i,total,line) {
  if(cancelled)throw Error('Cancelled.');
  $('meter').value=100*i/total;$('detail').textContent=line;
}
async function runTask(title,work,cancellable=true) {
  if(busy)return;
  pause();busy=true;cancelled=false;
  $('taskTitle').textContent=title;$('meter').value=0;$('detail').textContent='Preparing…';
  $('stop').hidden=!cancellable;$('stop').disabled=false;$('busy').showModal();
  let message;
  try{message=await work();}
  catch(e){if(e.name!=='AbortError')message=e.message||'This operation could not finish.';}
  finally{busy=false;$('busy').close();if(message)toast(message);}
}
$('stop').onclick=()=>{cancelled=true;$('stop').disabled=true;$('detail').textContent='Stopping after the current file or frame…';};
$('busy').oncancel=e=>{e.preventDefault();if(!$('stop').hidden)$('stop').click();};
async function exportFrames() {
  await previewTask;
  const cfg={...settings()},[w,h]=dims(),n=cfg.frames;
  const name='SV-'+names()[cfg.preset].replaceAll(' ','-')+'-'+fps+'fps';
  const target=canvas(w,h,true),first=canvas(w,h),second=canvas(w,h);
  const mov=$('format').value==='mov',frames=[],zip=new Formats.Zip();
  let bytes=0;
  for(let i=0;i<n;i++) {
    progress(i,n,'Frame '+(i+1)+' of '+n+' · '+sizeLabel(bytes));
    await paintFrame(target,first,second,i,cfg,mode);
    if(mov){
      const encoded=Formats.animationFrame(target);
      frames.push(encoded);bytes+=encoded.size;
    }else{
      const png=await new Promise(resolve=>target.canvas.toBlob(resolve,'image/png'));
      if(!png)throw Error('Unable to encode a PNG frame. Try a smaller size.');
      await zip.add(name+'_'+String(i+1).padStart(5,'0')+'.png',png);
      bytes+=png.size;
    }
    if(bytes>1450000000)throw Error('This export exceeds the 1.45 GB working limit. Try a shorter duration or smaller frame.');
    await wait(0);
  }
  progress(n,n,'Finishing…');
  const file=mov?Formats.movie(frames,w,h,fps):zip.finish();
  Formats.save(file,name+(mov?'.mov':'.zip'));
  return 'Export ready · '+sizeLabel(file.size)+' · Check your downloads.';
}
$('render').onclick=()=>runTask('Rendering '+names()[settings().preset],exportFrames);

// Footage organiser. Search and paging affect review only.
let files=[],rows=[],sample=false,page=0;
const pageSize=80;
function showRows() {
  const q=$('search').value.toLowerCase();
  const results=rows.filter(row=>(row.source+' '+row.target).toLowerCase().includes(q));
  const from=page*pageSize;
  const fragment=document.createDocumentFragment();
  for(const row of results.slice(from,from+pageSize)){
    const tr=node('tr');
    for(const v of [row.source,row.target,sizeLabel(row.file.size)])tr.append(node('td',v));
    fragment.append(tr);
  }
  $('rows').replaceChildren(fragment);
  $('shown').textContent=results.length?(from+1)+'–'+Math.min(results.length,from+pageSize)+' of '+results.length:'No matches';
  $('prev').disabled=!page;$('next').disabled=from+pageSize>=results.length;
}
function plan() {
  const total=files.reduce((s,f)=>s+f.size,0);
  rows=Ingest.plan(files,$('keep').checked);
  $('summary').textContent=(sample?'Sample · ':'')+rows.length+' files · '+sizeLabel(total);
  $('sizeInfo').textContent=rows.filter(r=>r.renamed).length+' renamed in the copy. Review all bins before copying.';
  $('results').hidden=false;
  const bins=new Map();
  for(const row of rows)bins.set(row.bin,(bins.get(row.bin)||0)+1);
  $('binSummary').replaceChildren(...[...bins].sort().map(([bin,n])=>node('span',bin.slice(3)+' · '+n)));
  $('copy').disabled=sample||!window.showDirectoryPicker;
  $('pack').disabled=sample||total>500000000||files.length>65000;
  $('copyHint').textContent=sample?'Sample filenames only. Choose your media to copy or save a ZIP.':
    'Actions use all '+files.length+' files, including hidden search results. '+
    (!window.showDirectoryPicker?'Use desktop Chrome or Edge for disk copies. ':'Choose a destination outside your source. ')+
    ($('pack').disabled?'ZIP limit is 500 MB or 65,000 files.':'');
  page=0;$('search').value='';showRows();
}
$('example').onclick=()=>{
  sample=true;
  files=['Cam A/TAKE_01.MOV','Cam B/TAKE_01.MOV','Card 1/A001C002.mxf','Card 2/A001C002.mxf','DJI_003.MP4','TAKE_01_proxy.mov','Playback/Master.wav','Track.aep','Cover.jpg','Lights.png','TAKE_01.xmp','Call sheet.pdf'].map((p,i)=>({name:p.split('/').at(-1),webkitRelativePath:'Shoot/'+p,size:Math.round(170000000/(i+1))}));
  plan();
};
for(const [id,input] of [['chooseFolder','folderInput'],['chooseFiles','filesInput']]){
  $(id).onclick=()=>{$(input).value='';$(input).click();};
  $(input).onchange=()=>{
    if(!$(input).files.length)return;
    files=Array.from($(input).files);sample=false;plan();
  };
}
$('keep').onchange=plan;
$('search').oninput=()=>{page=0;showRows();};
$('prev').onclick=()=>{page--;showRows();};$('next').onclick=()=>{page++;showRows();};
$('csv').onclick=()=>Formats.save(Ingest.report(rows),sample?'sample.csv':'ingest.csv');
$('pack').onclick=()=>runTask('Packing media',async()=>{
  const zip=new Formats.Zip();
  for(const [i,r] of rows.entries()) {
    progress(i,rows.length,r.source);await zip.add(r.target,r.file);await wait(0);
  }
  progress(rows.length,rows.length,'Writing CSV…');
  await zip.add('ingest.csv',Ingest.report(rows));
  Formats.save(zip.finish(),'Stanz-media.zip');
  return 'Media archive ready. Check your downloads.';
});
$('copy').onclick=async()=>{
  let parent;
  try{parent=await window.showDirectoryPicker({mode:'readwrite'});}
  catch(e){if(e.name!=='AbortError')toast('Could not open that destination. Choose a writable folder in Chrome or Edge.');return;}
  await runTask('Copying media',async()=>{
    try {
      const name=await Ingest.copy(parent,rows,progress);
      return 'Copied '+rows.length+' files and a CSV to '+parent.name+' / '+name;
    }catch(e){throw Error(e.message+' Check the destination for a partial copy.');}
  });
};
sourceLabels();switchTo('cut');
