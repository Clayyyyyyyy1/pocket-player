'use strict';
window.MusicLibrary = {
  formats: {mp3:'audio/mpeg',flac:'audio/flac',m4a:'audio/mp4',m4b:'audio/mp4',aac:'audio/aac',wav:'audio/wav',ogg:'audio/ogg',oga:'audio/ogg',opus:'audio/ogg',webm:'audio/webm',mp4:'audio/mp4',aif:'audio/aiff',aiff:'audio/aiff',aifc:'audio/aiff',wma:'audio/x-ms-wma'},
  fromFiles(files) {
    const seen=new Set();
    return Array.from(files).filter(f=>Object.hasOwn(this.formats,f.name.split('.').pop().toLowerCase())&&f.name.includes('.')).map(file=>{
      const path=file.libraryPath||file.webkitRelativePath||file.name;
      const parts=path.split('/');
      return {file,path,id:JSON.stringify([path,file.size]),format:file.name.split('.').pop().toLowerCase(),title:file.name.replace(/\.[^.]+$/,''),artist:parts.length>3?parts[parts.length-3]:'Unknown artist',album:parts.length>2?parts[parts.length-2]:'Unknown album'};
    }).filter(t=>!seen.has(t.id)&&seen.add(t.id)).sort((a,b)=>a.path.localeCompare(b.path,undefined,{numeric:true}));
  },
  async enrich(tracks, progress, cancelled) {
    let index=0,done=0;
    async function worker(){
      while(!cancelled()&&index<tracks.length){
        const t=tracks[index++];
        Object.assign(t,await MusicMetadata.read(t.file));
        done++;
        if(done%40===0||done===tracks.length) progress(done);
      }
    }
    await Promise.all(Array.from({length:4},worker));
  },
  search(tracks,query){
    const terms=query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return tracks.filter(t=>{const hay=[t.title,t.artist,t.album,t.albumArtist,t.composer,t.genre,t.format,t.path].join(' ').toLowerCase();return terms.every(q=>hay.includes(q));});
  }
};
