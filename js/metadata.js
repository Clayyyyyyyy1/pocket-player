'use strict';
// ID3 v2.3/v2.4 (common uncompressed frames) and ID3v1 fallback.
// Read only the tag, not the audio payload.
window.MusicMetadata = (() => {
  const latin = new TextDecoder('windows-1252');
  const sync = (b,o) => (b[o]<<21)|(b[o+1]<<14)|(b[o+2]<<7)|b[o+3];
  const be = (b,o) => new DataView(b.buffer,b.byteOffset,b.byteLength).getUint32(o);
  function decode(b, enc) {
    try {
      let label = ['windows-1252','utf-16le','utf-16be','utf-8'][enc] || 'utf-8';
      if (enc===1 && b[0]===254 && b[1]===255) label='utf-16be';
      return new TextDecoder(label).decode(b).replace(/^\uFEFF/,'').replace(/\0.*$/s,'').trim();
    } catch { return ''; }
  }
  function terminator(b, start, enc) {
    if (enc===1 || enc===2) { for(let i=start;i+1<b.length;i+=2) if(!b[i]&&!b[i+1]) return i+2; }
    else { for(let i=start;i<b.length;i++) if(!b[i]) return i+1; }
    return b.length;
  }
  async function read(file, artwork=false) {
    const result={};
    try {
      const h=new Uint8Array(await file.slice(0,10).arrayBuffer());
      if(h.length===10 && latin.decode(h.slice(0,3))==='ID3' && [3,4].includes(h[3]) && !(h[5]&128)) {
        const version=h[3], size=sync(h,6);
        if(size>0 && size<=8*1024*1024 && size<=file.size-10) {
          const b=new Uint8Array(await file.slice(10,10+size).arrayBuffer());
          let p=0;
          if(h[5]&64) p=version===3?4+be(b,0):sync(b,0);
          const fields={TIT2:'title',TPE1:'artist',TALB:'album',TPE2:'albumArtist',TCOM:'composer',TRCK:'number',TPOS:'disc',TCON:'genre',TDRC:'year',TYER:'year'};
          while(p+10<=b.length) {
            const id=latin.decode(b.subarray(p,p+4));
            if(!/^[A-Z0-9]{4}$/.test(id)) break;
            const len=version===4?sync(b,p+4):be(b,p+4);
            if(len<=0 || p+10+len>b.length) break;
            const flags=b[p+9], offset=p+10, frame=b.subarray(offset,offset+len);
            if(!flags) {
              if(fields[id]) { const val=decode(frame.subarray(1),frame[0]); if(val) result[fields[id]]=val; }
              if(id==='APIC' && artwork && !result.art) {
                const end=frame.indexOf(0,1);
                if(end>0 && end+2<frame.length) {
                  const mime=latin.decode(frame.subarray(1,end));
                  const begin=terminator(frame,end+2,frame[0]);
                  if(/^image\/(jpeg|jpg|png|webp|gif)$/i.test(mime) && begin<frame.length)
                    result.art=file.slice(10+offset+begin,10+offset+len,mime);
                }
              }
            }
            p+=10+len;
          }
        }
      }
      if(file.size>=128 && (!result.title || !result.artist || !result.album)) {
        const tail=new Uint8Array(await file.slice(-128).arrayBuffer());
        if(latin.decode(tail.subarray(0,3))==='TAG') {
          for(const [key,a,z] of [['title',3,33],['artist',33,63],['album',63,93],['year',93,97]]) {
            if(!result[key]) result[key]=decode(tail.subarray(a,z),0);
          }
          if(!result.number && tail[125]===0 && tail[126]) result.number=String(tail[126]);
        }
      }
    } catch { /* malformed or inaccessible metadata; filename fallback */ }
    return result;
  }
  return {read};
})();
