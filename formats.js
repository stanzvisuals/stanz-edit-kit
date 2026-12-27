/* Offline encoders. All QuickTime samples are independent, full-resolution frames.
   ZIP stores already-compressed PNGs or original media without recompression. */
'use strict';
const Formats = (() => {
  const four = s => new TextEncoder().encode(s);
  const zeros = n => new Uint8Array(n);
  const u16 = n => new Uint8Array([n >>> 8, n]);
  const u32 = n => new Uint8Array([n >>> 24, n >>> 16, n >>> 8, n]);
  const le16 = n => u16(n).reverse(), le32 = n => u32(n).reverse();
  const join = (...a) => new Blob(a);
  function atom(name, ...parts) {
    const data = join(...parts);
    return join(u32(8 + data.size), four(name), data);
  }
  function full(name, flags, ...parts) { return atom(name, u32(flags), ...parts); }

  // QuickTime Animation, ARGB, literal or repeated runs up to 127 pixels.
  function animationFrame(ctx) {
    const {width:w, height:h} = ctx.canvas;
    const data = ctx.getImageData(0, 0, w, h).data;
    const px = new Uint32Array(data.buffer);
    const bytes = zeros(6 + (5 * w + 2) * h);
    let p = 6;
    function argb(i) {
      const r = 4 * i;
      bytes[p++] = data[r+3]; bytes[p++] = data[r]; bytes[p++] = data[r+1]; bytes[p++] = data[r+2];
    }
    for (let y=0; y<h; y++) {
      bytes[p++] = 1;
      let i = y*w, end = i+w;
      while (i < end) {
        let j = i+1;
        while (j < end && j-i < 127 && px[j] === px[i]) j++;
        if (j-i >= 3) {
          bytes[p++] = i-j;
          argb(i);
          i = j;
        } else {
          const start = i++;
          while (i < end && i-start < 127 &&
              !(i+2 < end && px[i] === px[i+1] && px[i] === px[i+2])) i++;
          bytes[p++] = i-start;
          for (let k=start; k<i; k++) argb(k);
        }
      }
      bytes[p++] = 255;
    }
    bytes.set(u32(p), 0);
    return new Blob([bytes.subarray(0,p)]);
  }

  function movie(frames, w, h, fps) {
    const n = frames.length, matrix = join(...[65536,0,0,0,65536,0,0,0,1073741824].map(u32));
    const ftyp = atom('ftyp',four('qt  '),u32(0),four('qt  '));
    const mdat = atom('mdat',...frames);
    const mvhd = full('mvhd',0,zeros(8),u32(fps),u32(n),u32(65536),u16(256),
      zeros(10),matrix,zeros(24),u32(2));
    const tkhd = full('tkhd',7,zeros(8),u32(1),zeros(4),u32(n),zeros(16),matrix,u32(w*65536),u32(h*65536));
    const mdhd = full('mdhd',0,zeros(8),u32(fps),u32(n),zeros(4));
    const hdlr = full('hdlr',0,four('mhlrvide'),zeros(12),four('\x05Video'));
    const vmhd = full('vmhd',1,zeros(8));
    const dinf = atom('dinf',full('dref',0,u32(1),full('url ',1)));
    const desc = atom('rle ', zeros(6),u16(1),zeros(4),four('appl'),u32(0),u32(1024),
      u16(w),u16(h),u32(72*65536),u32(72*65536),u32(0),u16(1),
      four('\x09Animation'),zeros(22),u16(32),u16(65535));
    const stbl = atom('stbl',full('stsd',0,u32(1),desc),
      full('stts',0,u32(1),u32(n),u32(1)),
      full('stsc',0,u32(1),u32(1),u32(n),u32(1)),
      full('stsz',0,u32(0),u32(n),...frames.map(f=>u32(f.size))),
      full('stco',0,u32(1),u32(ftyp.size+8)));
    const mdia = atom('mdia',mdhd,hdlr,atom('minf',vmhd,dinf,stbl));
    const moov = atom('moov',mvhd,atom('trak',tkhd,mdia));
    return new Blob([ftyp,mdat,moov],{type:'video/quicktime'});
  }

  const table = Uint32Array.from({length:256},(_,v)=>{
    for (let k=0;k<8;k++) v = (v>>>1) ^ ((v&1) ? 0xedb88320 : 0);
    return v;
  });
  class Zip {
    constructor() { this.files=[]; this.directory=[]; this.offset=0; }
    async add(path, blob) {
      const name = four(path);
      if (name.length>65535 || this.directory.length>=65534 || this.offset + blob.size > 1900000000)
        throw Error('Archive too large. Choose a smaller batch or use Copy to folder.');
      let crc=-1;
      const reader = blob.stream().getReader();
      while (true) {
        const {done,value} = await reader.read();
        if (done) break;
        for (let k=0;k<value.length;k++) crc=(crc>>>8)^table[(crc^value[k])&255];
      }
      const fields=join(le16(20),le16(2048),le16(0),le16(0),le16(33),le32(~crc),
        le32(blob.size),le32(blob.size),le16(name.length),le16(0));
      const file=join(le32(0x04034b50),fields,name,blob);
      this.directory.push(join(le32(0x02014b50),le16(20),fields,zeros(10),le32(this.offset),name));
      this.files.push(file);
      this.offset+=file.size;
    }
    finish() {
      const dir = new Blob(this.directory), n = this.files.length;
      const end=join(le32(0x06054b50),zeros(4),le16(n),le16(n),le32(dir.size),le32(this.offset),le16(0));
      return new Blob([...this.files,dir,end],{type:'application/zip'});
    }
  }
  function save(blob, name) {
    const a=document.createElement('a');
    a.href=URL.createObjectURL(blob); a.download=name;
    document.body.append(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  }
  return {animationFrame,movie,Zip,save};
})();
