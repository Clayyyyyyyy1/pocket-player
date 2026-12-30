'use strict';
window.MusicCollections=(()=>{
  const key='usb-music-player-v1';
  function clean(value){
    const valid=a=>Array.isArray(a)?Array.from(new Set(a.filter(x=>typeof x==='string'&&x.length<8192))).slice(0,50000):[];
    return {favorites:valid(value?.favorites),playlists:(Array.isArray(value?.playlists)?value.playlists:[]).filter(p=>p&&typeof p.name==='string'&&p.name.trim()).slice(0,500).map(p=>({name:p.name.trim().slice(0,100),tracks:valid(p.tracks)}))};
  }
  function load(){try{return clean(JSON.parse(localStorage.getItem(key)||'{}'));}catch{return clean({});}}
  function save(data){try{localStorage.setItem(key,JSON.stringify(data));return true;}catch{return false;}}
  function exportData(data){const blob=new Blob([JSON.stringify({version:1,...clean(data)},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='music-library.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);}
  async function importData(file){if(file.size>10*1024*1024)throw Error('Collection file too large.');const data=JSON.parse(await file.text());if(data.version!==1||!Array.isArray(data.favorites)||!Array.isArray(data.playlists))throw Error('Unsupported collection file.');return clean(data);}
  return {load,save,exportData,importData};
})();
