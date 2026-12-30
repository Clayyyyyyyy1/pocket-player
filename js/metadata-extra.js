'use strict';
// Bounded local metadata parsing. Audio decoding is provided by the browser.
(() => {
  const id3=MusicMetadata.read;
  const MAX=8*1024*1024, utf=new TextDecoder('utf-8'), latin=new TextDecoder('windows-1252');
  const ascii=(b,a,z)=>String.fromCharCode(...b.subarray(a,z));
  const text=(b,decoder=utf)=>decoder.decode(b).replace(/\0+$/,'').trim();
  const u32=(b,p,little=false)=>new DataView(b.buffer,b.byteOffset,b.byteLength).getUint32(p,little);
  const u16=(b,p,little=false)=>new DataView(b.buffer,b.byteOffset,b.byteLength).getUint16(p,little);
  const bytes=async(f,a,z)=>new Uint8Array(await f.slice(a,z).arrayBuffer());
  const image=(b,mime)=>{if(!/^image\/(jpeg|jpg|png|gif|webp)$/i.test(mime)||!b.length||b.length>MAX)return;return new Blob([b],{type:mime==='image/jpg'?'image/jpeg':mime});};
  const fields={TITLE:'title',ARTIST:'artist',ALBUM:'album',ALBUMARTIST:'albumArtist','ALBUM ARTIST':'albumArtist',COMPOSER:'composer',TRACKNUMBER:'number',DISCNUMBER:'disc',GENRE:'genre',DATE:'year',YEAR:'year'};
  function picture(b){
    try{let p=4;const m=u32(b,p);p+=4;if(m>128||p+m>b.length)return;const mime=ascii(b,p,p+m);p+=m;const desc=u32(b,p);p+=4+desc+16;const len=u32(b,p);p+=4;if(p+len<=b.length)return image(b.subarray(p,p+len),mime);}catch{}
  }
  function comments(b,out,artwork){
    try{
      let p=0;const vendor=u32(b,p,true);p+=4+vendor;const count=u32(b,p,true);p+=4;
      for(let i=0;i<Math.min(count,10000)&&p+4<=b.length;i++){
        const len=u32(b,p,true);p+=4;if(p+len>b.length)break;
        const s=text(b.subarray(p,p+len));p+=len;const eq=s.indexOf('=');if(eq<0)continue;
        const k=s.slice(0,eq).toUpperCase(),v=s.slice(eq+1).trim();
        if(fields[k]&&v&&!out[fields[k]])out[fields[k]]=v;
        if(artwork&&k==='METADATA_BLOCK_PICTURE'&&!out.art&&v.length<=MAX){
          try{out.art=picture(Uint8Array.from(atob(v),c=>c.charCodeAt(0)));}catch{}
        }
      }
    }catch{}
  }
  async function flac(f,out,artwork){
    let p=4,read=0;
    for(let i=0;i<256&&p+4<=f.size;i++){
      const h=await bytes(f,p,p+4),type=h[0]&127,len=(h[1]<<16)|(h[2]<<8)|h[3];p+=4;
      if(p+len>f.size)break;
      if((type===4||(type===6&&artwork))&&len<=MAX-read){
        const b=await bytes(f,p,p+len);read+=len;
        if(type===4)comments(b,out,artwork);else if(!out.art)out.art=picture(b);
      }
      p+=len;if(h[0]&128)break;
    }
  }
  async function ogg(f,out,artwork){
    const b=await bytes(f,0,Math.min(f.size,MAX));let p=0,parts=[],length=0,serial=null;
    while(p+27<=b.length&&ascii(b,p,p+4)==='OggS'){
      const count=b[p+26],s=u32(b,p+14,true),table=p+27;let data=table+count;
      if(data>b.length)break;
      if(serial===null)serial=s;
      for(let i=0;i<count;i++){
        const n=b[table+i];if(data+n>b.length)return;
        if(s===serial){parts.push(b.subarray(data,data+n));length+=n;
          if(n<255){const packet=new Uint8Array(length);let pos=0;for(const part of parts){packet.set(part,pos);pos+=part.length;}parts=[];length=0;
            if(ascii(packet,0,8)==='OpusTags'){comments(packet.subarray(8),out,artwork);return;}
            if(packet[0]===3&&ascii(packet,1,7)==='vorbis'){comments(packet.subarray(7),out,artwork);return;}
          }
        }
        data+=n;
      }
      p=data;
    }
  }
  // MP4/M4A metadata: walk atom headers without loading large mdat audio payloads.
  function atoms(b,start,end,callback){
    for(let p=start;p+8<=end;){let len=u32(b,p),head=8;const type=ascii(b,p+4,p+8);
      if(len===1){if(p+16>end)break;len=u32(b,p+8)*4294967296+u32(b,p+12);head=16;}
      if(len===0)len=end-p;
      if(len<head||!Number.isSafeInteger(len)||p+len>end)break;
      callback(type,p+head,p+len);p+=len;
    }
  }
  function mp4Tags(b,out,artwork){
    const map={'©nam':'title','©ART':'artist','aART':'albumArtist','©alb':'album','©wrt':'composer','©gen':'genre','©day':'year'};
    function walk(start,end,depth){
      if(depth>6)return;
      atoms(b,start,end,(type,a,z)=>{
        if(type==='moov'||type==='udta')walk(a,z,depth+1);
        else if(type==='meta'&&a+4<=z)walk(a+4,z,depth+1);
        else if(type==='ilst')atoms(b,a,z,(tag,x,y)=>{
          atoms(b,x,y,(kind,d,e)=>{
            if(kind!=='data'||d+8>e)return;
            const format=u32(b,d)&0xffffff,v=b.subarray(d+8,e);
            if(map[tag]&&!out[map[tag]]&&(format===1||format===2))out[map[tag]]=text(v,format===2?new TextDecoder('utf-16be'):utf);
            else if((tag==='trkn'||tag==='disk')&&v.length>=4)out[tag==='trkn'?'number':'disc']=String(u16(v,2));
            else if(tag==='covr'&&artwork&&!out.art){const mime={13:'image/jpeg',14:'image/png',12:'image/gif',27:'image/webp'}[format];if(mime)out.art=image(v,mime);}
          });
        });
      });
    }
    walk(0,b.length,0);
  }
  async function mp4(f,out,artwork){
    for(let p=0,i=0;p+8<=f.size&&i<512;i++){
      const h=await bytes(f,p,Math.min(f.size,p+16));let len=u32(h,0),head=8;const type=ascii(h,4,8);
      if(len===1){if(h.length<16)break;len=u32(h,8)*4294967296+u32(h,12);head=16;}
      if(len===0)len=f.size-p;
      if(!Number.isSafeInteger(len)||len<head||p+len>f.size)break;
      if(type==='moov'){
        if(len<=MAX)mp4Tags(await bytes(f,p,p+len),out,artwork);
        return;
      }
      p+=len;
    }
  }
  async function riff(f,out,artwork,aiff){
    let p=12;
    const map=aiff?{NAME:'title',AUTH:'artist',ANNO:'comment'}:{INAM:'title',IART:'artist',IPRD:'album',IGNR:'genre',ICRD:'year',ITRK:'number',IMUS:'composer'};
    for(let i=0;i<512&&p+8<=f.size;i++){
      const h=await bytes(f,p,p+8),type=ascii(h,0,4),len=u32(h,4,!aiff);p+=8;
      if(p+len>f.size)break;
      if((type==='ID3 '||type==='id3 ')&&len<=MAX)Object.assign(out,await id3(f.slice(p,p+len),artwork));
      else if(!aiff&&type==='LIST'&&len>=4&&len<=MAX){
        const b=await bytes(f,p,p+len);
        if(ascii(b,0,4)==='INFO')for(let q=4;q+8<=b.length;){
          const t=ascii(b,q,q+4),n=u32(b,q+4,true);q+=8;if(q+n>b.length)break;
          if(map[t]&&!out[map[t]])out[map[t]]=text(b.subarray(q,q+n),latin);q+=n+(n%2);
        }
      }else if(aiff&&map[type]&&len<=65536&&!out[map[type]])out[map[type]]=text(await bytes(f,p,p+len),latin);
      p+=len+(len%2);
    }
  }
  MusicMetadata.read=async function(f,artwork=false){
    const out={};
    try{
      const b=await bytes(f,0,Math.min(f.size,12));
      if(ascii(b,0,4)==='fLaC')await flac(f,out,artwork);
      else if(ascii(b,0,4)==='OggS')await ogg(f,out,artwork);
      else if(b.length>=8&&ascii(b,4,8)==='ftyp'||/\.(m4a|mp4|m4b)$/i.test(f.name||''))await mp4(f,out,artwork);
      else if(ascii(b,0,4)==='RIFF'&&ascii(b,8,12)==='WAVE')await riff(f,out,artwork,false);
      else if(ascii(b,0,4)==='FORM'&&['AIFF','AIFC'].includes(ascii(b,8,12)))await riff(f,out,artwork,true);
      else if(ascii(b,0,3)==='ID3'||/\.mp3$/i.test(f.name||''))return await id3(f,artwork);
    }catch{/* unsupported or malformed tag; preserve filename fallback */}
    return out;
  };
})();
