'use strict';
window.createMusicPlayer=function(audio,onChange,onError){
  let queue=[],index=-1,url=null,shuffle=false,repeat='off';
  let history=[],future=[];
  function release(){audio.pause();audio.removeAttribute('src');audio.load();if(url)URL.revokeObjectURL(url);url=null;}
  function notify(){onChange({queue:queue.slice(),index,track:queue[index]||null,shuffle,repeat});}
  function playAt(i,remember=true){
    if(i<0||i>=queue.length)return;
    if(remember&&index>=0&&index!==i)history.push(index);
    release();index=i;const t=queue[i],f=t.file;const mime=MusicLibrary.formats[t.format];if(f.mediaURL){audio.src=f.mediaURL;}else{url=URL.createObjectURL((mime&&(!f.type||f.type==='application/octet-stream'))?f.slice(0,f.size,mime):f);audio.src=url;}notify();
    audio.play().catch(e=>{if(e.name!=='AbortError')onError('Playback could not start. The browser may not support this audio codec, or the file may be damaged.');});
  }
  function rebuild(){future=queue.map((_,i)=>i).filter(i=>i!==index);for(let i=future.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[future[i],future[j]]=[future[j],future[i]];}}
  function start(tracks,i=0){queue=tracks.slice();index=-1;history=[];playAt(i,false);rebuild();}
  function clear(){release();queue=[];index=-1;history=[];future=[];notify();}
  // Keep the currently playing entry and its source untouched during refresh.
  function reconcile(tracks){
    const byId=new Map(tracks.map(t=>[t.id,t])), remap=new Map(), updated=[];
    for(let i=0;i<queue.length;i++){
      const t=i===index?queue[i]:byId.get(queue[i].id);
      if(t){remap.set(i,updated.length);updated.push(t);}
    }
    const mapIndices=a=>a.filter(i=>remap.has(i)).map(i=>remap.get(i));
    index=remap.has(index)?remap.get(index):-1;
    history=mapIndices(history);future=mapIndices(future);queue=updated;notify();
  }
  function append(track){queue.push(track);if(shuffle)future.push(queue.length-1);notify();}
  function next(auto=false){
    if(!queue.length)return;
    if(auto&&repeat==='one'&&index>=0){audio.currentTime=0;audio.play().catch(()=>{});return;}
    if(shuffle){
      if(!future.length&&repeat==='all')rebuild();
      if(future.length){playAt(future.pop());return;}
      if(repeat==='all'&&queue.length===1)playAt(0);
    }else if(index+1<queue.length){playAt(index+1);return;}
    else if(repeat==='all'){playAt(0);return;}
    notify();
  }
  function previous(){
    if(index<0)return;
    if(audio.currentTime>3){audio.currentTime=0;return;}
    if(shuffle&&history.length){future.push(index);playAt(history.pop(),false);}
    else if(index>0)playAt(index-1,false);
    else audio.currentTime=0;
  }
  function toggle(){if(index<0){if(queue.length)playAt(0);return;}if(audio.paused)audio.play().catch(()=>onError('Unable to play this track.'));else audio.pause();}
  function jump(i){future=future.filter(x=>x!==i);playAt(i);}
  function toggleShuffle(){shuffle=!shuffle;history=[];rebuild();notify();}
  function cycleRepeat(){repeat=({off:'all',all:'one',one:'off'})[repeat];notify();}
  audio.addEventListener('ended',()=>next(true));
  audio.addEventListener('error',()=>{if(audio.getAttribute('src'))onError('Could not play this audio file. Check the codec, file and USB connection; some formats require conversion.');});
  return {start,clear,reconcile,append,next,previous,toggle,jump,toggleShuffle,cycleRepeat};
};
