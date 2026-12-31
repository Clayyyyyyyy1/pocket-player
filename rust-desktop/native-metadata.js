'use strict';
// Staged desktop only. Browser files retain the original parser as fallback.
(()=>{
  const fallback=MusicMetadata.read;
  function mime(bytes){
    if(bytes[0]===0xff&&bytes[1]===0xd8)return 'image/jpeg';
    if(bytes[0]===0x89&&bytes[1]===0x50&&bytes[2]===0x4e&&bytes[3]===0x47)return 'image/png';
    const s=String.fromCharCode(...bytes.slice(0,12));
    if(s.startsWith('GIF87a')||s.startsWith('GIF89a'))return 'image/gif';
    if(s.startsWith('RIFF')&&s.slice(8,12)==='WEBP')return 'image/webp';
    return '';
  }
  MusicMetadata.read=async(file,artwork=false)=>{
    if(!file.nativeId)return fallback(file,artwork);
    try{
      if(!artwork)return await window.pocketFolder.tags(file.nativeId);
      const data=await window.pocketFolder.artwork(file.nativeId),type=mime(data);
      return type?{art:new Blob([data],{type})}:{};
    }catch{return fallback(file,artwork);}
  };
})();
