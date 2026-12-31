'use strict';
window.MusicFolder=(()=>{
  const native=window.pocketFolder;
  const supported=typeof window.showDirectoryPicker==='function';
  let handle=null, fallback=false;
  function db(){
    return new Promise((resolve,reject)=>{
      const request=indexedDB.open('pocket-player-folder',1);
      request.onupgradeneeded=()=>request.result.createObjectStore('settings');
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
      request.onblocked=()=>reject(Error('Folder storage is blocked.'));
    });
  }
  async function stored(write,value){
    const d=await db();
    try{return await new Promise((resolve,reject)=>{
      const tx=d.transaction('settings',write?'readwrite':'readonly');
      const store=tx.objectStore('settings');
      const req=write?store.put(value,'folder'):store.get('folder');
      let result;
      req.onsuccess=()=>{result=req.result;};
      tx.oncomplete=()=>resolve(result);
      tx.onabort=tx.onerror=()=>reject(tx.error||req.error);
    });}finally{d.close();}
  }
  function nativeFile(entry){
    const mime=MusicLibrary.formats[entry.name.split('.').pop().toLowerCase()]||'';
    function range(start,end,type){
      const length=end-start;
      const normalize=(v,def)=>{if(v===undefined)return def;v=Math.trunc(Number(v)||0);return v<0?Math.max(length+v,0):Math.min(v,length);};
      return {name:entry.name,size:length,type,lastModified:entry.lastModified,
        slice(a,b,t=''){const x=normalize(a,0),y=Math.max(x,normalize(b,length));return range(start+x,start+y,t);},
        async arrayBuffer(){const data=await native.read(entry.id,start,length);return data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength);}
      };
    }
    return Object.assign(range(0,entry.size,mime),{libraryPath:entry.path,mediaURL:'pocket-media://library/'+entry.id});
  }
  async function browserScan(directory){
    const files=[];
    async function walk(dir,prefix){
      for await(const child of dir.values()){
        if(child.kind==='directory')await walk(child,prefix+child.name+'/');
        else if(child.kind==='file'&&Object.hasOwn(MusicLibrary.formats,child.name.split('.').pop().toLowerCase())&&child.name.includes('.')){
          const f=await child.getFile();
          Object.defineProperty(f,'libraryPath',{value:prefix+child.name});
          files.push(f);
        }
      }
    }
    await walk(directory,directory.name+'/');
    return files;
  }
  async function pick(){
    if(native){const entries=await native.choose();return entries===null?null:{files:entries.map(nativeFile)};}
    if(!supported)return {fallback:true};
    try{
      const chosen=await window.showDirectoryPicker({mode:'read'});
      const files=await browserScan(chosen);
      handle=chosen;fallback=false;
      let note='';
      try{await stored(true,handle);}catch{note='This browser could not remember your folder between sessions.';}
      return {files,note};
    }catch(e){
      if(e.name==='AbortError')return null;
      if(e.name==='SecurityError'||e.name==='NotSupportedError')return {fallback:true};
      throw e;
    }
  }
  async function restore(){
    if(native){const entries=await native.restore();return entries===null?null:{files:entries.map(nativeFile)};}
    if(!supported)return null;
    try{handle=await stored(false);}catch{return null;}
    if(!handle)return null;
    if(await handle.queryPermission({mode:'read'})!=='granted')return {permission:true};
    return {files:await browserScan(handle)};
  }
  async function refresh(){
    if(native){const entries=await native.restore();return entries===null?await pick():{files:entries.map(nativeFile)};}
    if(fallback||!handle)return {fallback:true};
    if(await handle.queryPermission({mode:'read'})!=='granted'&&await handle.requestPermission({mode:'read'})!=='granted')return {permission:true};
    return {files:await browserScan(handle)};
  }
  function useFallback(){fallback=true;handle=null;stored(true,null).catch(()=>{});}
  return {pick,restore,refresh,useFallback};
})();
