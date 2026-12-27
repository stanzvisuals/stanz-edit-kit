/* Classify whole files by extension and common production naming conventions. */
'use strict';
const Ingest = (() => {
  const kinds = [
    ['01 Footage', 'mov mp4 mxf m4v mpg mpeg 3gp avi r3d braw crm ari mts m2ts webm mkv rsv insv cine'],
    ['02 Audio', 'wav aif aiff mp3 flac aac m4a ogg wma opus bwf'],
    ['03 Stills', 'jpg jpeg heic heif webp tif tiff dng cr2 cr3 nef raf arw rw2 bmp avif'],
    ['04 Graphics', 'png gif psd psb ai svg eps exr dpx tga mogrt'],
    ['05 Projects', 'prproj aep aepx drp dra fcpxml edl otio aaf sesx'],
    ['06 Sidecars', 'xml xmp thm lrv srt vtt sidecar cpi mpl bdm cube look'],
    ['07 Documents', 'pdf doc docx xlsx csv txt md rtf']
  ];
  const extMap = new Map(kinds.flatMap(([kind,exts])=>exts.split(' ').map(e=>[e,kind])));
  function safe(s) {
    s=s.normalize('NFC').replace(/[\x00-\x1f<>:"\\|?*\/]/g,'_').replace(/[ .]+$/g,'');
    if (/^(con|prn|aux|nul|com[0-9]|lpt[0-9])(\.|$)/i.test(s)) s='_'+s;
    return s || '_';
  }
  function classify(parts) {
    const filename=parts.at(-1);
    const ext=filename.includes('.')?filename.split('.').pop().toLowerCase():'';
    const bin=extMap.get(ext)||'08 Other';
    const hint=parts.join('/');
    if (bin==='01 Footage') {
      if (/(^|[\W_])(proxy|proxies|lq)([\W_]|$)/i.test(hint)) return bin+'/Proxies';
      if (/(^|[\W_])(dji|drone|aerial)([\W_]|\d|$)/i.test(hint)) return bin+'/Drone';
      const camera=hint.match(/(?:^|[\W_])(?:cam(?:era)?[ _-]*([a-d])|([a-d])[ _-]*cam(?:era)?)(?=$|[\W_]|\d)/i);
      const card=filename.match(/^([a-d])\d{3,4}[_-]?c\d+/i);
      const letter=camera?.[1]||camera?.[2]||card?.[1];
      return bin+(letter?'/Camera '+letter.toUpperCase():'/Unassigned');
    }
    return bin;
  }
  function plan(files,keep=true) {
    const used=new Set(), dirs=new Set();
    const key=s=>s.normalize('NFC').toLowerCase();
    const rows = Array.from(files,f=>{
      const source=f.webkitRelativePath||f.name;
      const raw=source.split('/');
      const root=f.webkitRelativePath && raw.length>1?raw.shift():null;
      let bin=classify(raw);
      if(root && bin==='01 Footage/Unassigned')bin=classify([root,...raw]);
      const name=safe(raw.pop());
      const dir=[bin,...(keep?raw.map(safe):[])].join('/');
      for(let parent=dir;parent;parent=parent.includes('/')?parent.slice(0,parent.lastIndexOf('/')):'') dirs.add(key(parent));
      return {file:f,source,bin,dir,name};
    }).sort((a,b)=>a.source.localeCompare(b.source,'en',{numeric:true}));
    for(const row of rows) {
      const {dir,name}=row;
      const dot=name.lastIndexOf('.');
      const base=dot>0?name.slice(0,dot):name, ext=dot>0?name.slice(dot):'';
      let target=dir+'/'+name, n=1;
      while(used.has(key(target))||dirs.has(key(target))) target=dir+'/'+base+'_'+(++n)+ext;
      row.target=target;
      used.add(key(target));
      row.renamed=target.split('/').at(-1)!==row.file.name;
    }
    return rows;
  }
  function report(rows) {
    const cell=v=>{
      const value=String(v);
      return '"'+(/^\s*[=+@\-\t\r]/.test(value)?"'":'')+value.replace(/"/g,'""')+'"';
    };
    return new Blob(['\ufeffSource,Bin,Destination,Bytes,Renamed\r\n',...rows.map(r=>
      [r.source,r.bin,r.target,r.file.size,r.renamed?'yes':'no'].map(cell).join(',')+'\r\n'
    )],{type:'text/csv;charset=utf-8'});
  }
  async function exists(parent,name) {
    try {await parent.getFileHandle(name); return true;}
    catch(e){ if(e.name==='TypeMismatchError') return true; if(e.name==='NotFoundError') return false; throw e; }
  }
  async function write(parent,name,file) {
    if(await exists(parent,name)) throw Error('Destination already exists. Stopped at '+name);
    const handle=await parent.getFileHandle(name,{create:true});
    const out=await handle.createWritable();
    await file.stream().pipeTo(out);
    const saved=await handle.getFile();
    if(saved.size!==file.size) throw Error('Size check failed for '+name);
  }
  async function copy(parent,rows,progress) {
    const name='Stanz-'+new Date().toISOString().slice(0,19).replace(/[:T]/g,'-')+'-'+crypto.randomUUID().slice(0,8);
    if(await exists(parent,name)) throw Error('This destination already exists. Choose a different folder.');
    const root=await parent.getDirectoryHandle(name,{create:true});
    const dirs=new Map([['',root]]);
    for (const [i,row] of rows.entries()) {
      progress(i,rows.length,row.source);
      let path='', dir=root;
      for(const part of row.dir.split('/')) {
        path+='/'+part;
        if(!dirs.has(path)) dirs.set(path,await dir.getDirectoryHandle(part,{create:true}));
        dir=dirs.get(path);
      }
      await write(dir,row.target.split('/').at(-1),row.file);
    }
    await write(root,'ingest.csv',report(rows));
    return name;
  }
  return {plan,report,copy};
})();
