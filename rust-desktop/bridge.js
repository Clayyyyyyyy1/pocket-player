'use strict';
// This adapter is included only in the staged Tauri frontend, not the browser edition.
(()=>{
  const core=window.__TAURI__?.core;
  if(!core)throw Error('Pocket Player desktop bridge is unavailable');
  window.pocketFolder=Object.freeze({
    choose:()=>core.invoke('choose_music_folder'),
    restore:()=>core.invoke('restore_music_folder'),
    read:async(id,start,length)=>{
      const bytes=await core.invoke('read_music_bytes',{id,start,length});
      if(bytes instanceof ArrayBuffer)return new Uint8Array(bytes);
      if(ArrayBuffer.isView(bytes))return new Uint8Array(bytes.buffer,bytes.byteOffset,bytes.byteLength);
      throw Error('Unexpected binary response');
    },
    tags:id=>core.invoke('music_tags',{id}),
    artwork:async id=>new Uint8Array(await core.invoke('music_artwork',{id})),
    audio:(action,id=null,value=null)=>core.invoke('audio_command',{action,id,value}),
    mediaURL:id=>{
      if(!/^[a-f0-9]{32}$/.test(id))throw Error('Invalid track token');
      return core.convertFileSrc(id,'pocket-media');
    }
  });
})();
