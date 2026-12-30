'use strict';
const $=id=>document.getElementById(id);
const audio=$('audio');
let tracks=[],view='songs',group=null,playlistIndex=-1,limit=150,generation=0,artGeneration=0,artURL=null,addTrack=null,scanText='';
const icons={"music":"<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M9 18V5l12-2v13M9 9l12-2\"/><ellipse cx=\"6\" cy=\"18\" rx=\"3\" ry=\"2.5\"/><ellipse cx=\"18\" cy=\"16\" rx=\"3\" ry=\"2.5\"/></svg>","play":"<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path fill=\"currentColor\" stroke=\"none\" d=\"m9 5 12 7-12 7z\"/></svg>","pause":"<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path stroke-width=\"3\" d=\"M9 5v14M15 5v14\"/></svg>","repeat":"<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4m14-1v2a3 3 0 0 1-3 3H3\"/></svg>"};
let coverUrls=new Map(),artJobs=new Map(),libraryVersion=0,statsVersion=-1,albumObserver=null,albumPending=[],albumActive=0,albumBytes=0;
let collections=MusicCollections.load(),state={queue:[],index:-1,track:null,shuffle:false,repeat:'off'};
const player=createMusicPlayer(audio,updatePlayer,message=>{$('status').textContent=message;});
const make=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const btn=(text,action,label,cls)=>{const b=make('button',text,cls);b.type='button';if(label){b.title=label;b.setAttribute('aria-label',label);}b.addEventListener('click',action);return b;};
function save(){if(!MusicCollections.save(collections))$('status').textContent='Browser storage is unavailable. Export collections to keep your changes.';}
function select(v,g=null,p=-1){view=v;group=g;playlistIndex=p;limit=150;$('search').value='';render();}
function favorite(t){if(!t)return;const i=collections.favorites.indexOf(t.id);if(i>=0)collections.favorites.splice(i,1);else collections.favorites.push(t.id);save();render();paintFavorite();}
function paintFavorite(){const liked=state.track&&collections.favorites.includes(state.track.id);$('favorite-now').textContent=liked?'♥':'♡';$('favorite-now').setAttribute('aria-pressed',String(Boolean(liked)));}
function key(t,v){return v==='albums'?JSON.stringify([t.album,t.albumArtist||t.artist]):t.artist;}
function base(){
  if(view==='queue')return state.queue;
  if(view==='favorites'){const ids=new Set(collections.favorites);return tracks.filter(t=>ids.has(t.id));}
  if(view==='playlist'){const byId=new Map(tracks.map(t=>[t.id,t]));return (collections.playlists[playlistIndex]?.tracks||[]).map(id=>byId.get(id)).filter(Boolean);}
  if(group!==null)return tracks.filter(t=>key(t,view)===group).sort((a,b)=>(parseInt(a.disc)||1)-(parseInt(b.disc)||1)||(parseInt(a.number)||0)-(parseInt(b.number)||0)||a.path.localeCompare(b.path,undefined,{numeric:true}));
  return tracks;
}
function visible(){return MusicLibrary.search(base(),$('search').value);}
function label(){if(view==='playlist')return collections.playlists[playlistIndex]?.name||'Playlist';if(group!==null)return view==='albums'?JSON.parse(group)[0]:group;return {songs:'All songs',albums:'Albums',artists:'Artists',favorites:'Favorites',queue:'Play queue'}[view];}
function renderNav(){
  for(const b of $('navigation').querySelectorAll('button')){if(b.dataset.view===view)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');}
  const frag=document.createDocumentFragment();
  collections.playlists.forEach((p,i)=>{const b=btn('♫  '+p.name,()=>select('playlist',null,i),p.name);if(view==='playlist'&&playlistIndex===i)b.setAttribute('aria-current','page');frag.append(b);});
  $('playlists').replaceChildren(frag);
}
function updateStats(){if(statsVersion===libraryVersion)return;statsVersion=libraryVersion;$('stat-tracks').textContent=tracks.length.toLocaleString();$('stat-albums').textContent=new Set(tracks.map(t=>key(t,'albums'))).size.toLocaleString();$('stat-artists').textContent=new Set(tracks.map(t=>t.artist)).size.toLocaleString();}
function renderQueue(){$('queue-label').textContent=state.shuffle?'QUEUE ORDER · SHUFFLE ON':'UP NEXT';const frag=document.createDocumentFragment();const upcoming=state.queue.slice(state.index+1,state.index+5);if(!upcoming.length)frag.append(make('p',state.queue.length?'No tracks after this one.':'Your queue is empty.','muted'));else upcoming.forEach((t,i)=>{const b=btn('',()=>player.jump(state.index+1+i),'Play '+t.title);const copy=make('span');copy.append(make('strong',t.title),make('small',t.artist));b.append(make('span',String(i+1)),copy);frag.append(b);});$('up-next').replaceChildren(frag);}
function hue(s){let h=0;for(const c of s)h=(h*31+c.charCodeAt(0))|0;return Math.abs(h)%360;}
function pumpAlbumArt(){
  while(albumActive<4&&albumPending.length){
    const {t,element,version}=albumPending.shift();
    if(version!==libraryVersion||!element.isConnected)continue;
    const id=t.id;
    if(coverUrls.has(id)){const u=coverUrls.get(id);if(u)putArt(element,u);continue;}
    albumActive++;
    MusicMetadata.read(t.file,true).then(d=>{
      if(version!==libraryVersion||!element.isConnected)return;
      if(!d.art){coverUrls.set(id,null);return;}
      if(coverUrls.size>=200||albumBytes+d.art.size>64*1024*1024)return;
      const u=URL.createObjectURL(d.art);coverUrls.set(id,u);albumBytes+=d.art.size;putArt(element,u);
    }).catch(()=>{}).finally(()=>{albumActive--;pumpAlbumArt();});
  }
}
function albumArt(t,element){
  if(!t)return;
  if(coverUrls.has(t.id)){const u=coverUrls.get(t.id);if(u)putArt(element,u);return;}
  if(!albumObserver){
    albumObserver=new IntersectionObserver(entries=>{
      for(const entry of entries)if(entry.isIntersecting){albumObserver.unobserve(entry.target);const track=artJobs.get(entry.target);artJobs.delete(entry.target);if(track)albumPending.push({t:track,element:entry.target,version:libraryVersion});}
      pumpAlbumArt();
    },{rootMargin:'160px'});
  }
  artJobs.set(element,t);albumObserver.observe(element);
}
function putArt(el,url){const img=make('img');img.alt='';img.loading='lazy';img.src=url;img.addEventListener('error',()=>img.remove());el.replaceChildren(img);}
function render(){
  if(albumObserver)albumObserver.disconnect();artJobs.clear();albumPending=[];updateStats();const list=visible(),grouped=(view==='albums'||view==='artists')&&group===null;
  $('table-header').hidden=grouped||!list.length;$('heading').textContent=label();$('back').hidden=group===null;$('delete-playlist').hidden=view!=='playlist';
  $('play-all').disabled=!list.length;$('shuffle-all').disabled=!list.length;
  $('status').textContent=scanText||(!tracks.length?'Choose a folder to load your music collection.':tracks.length.toLocaleString()+' local audio tracks · offline');
  renderNav();const target=$('content'),frag=document.createDocumentFragment();
  if(grouped){
    const groups=new Map();
    for(const t of list){const k=key(t,view);if(!groups.has(k))groups.set(k,{name:view==='albums'?t.album:t.artist,sub:view==='albums'?(t.albumArtist||t.artist):'',count:0,track:t});groups.get(k).count++;}
    const entries=Array.from(groups).sort((a,b)=>a[1].name.localeCompare(b[1].name));
    const grid=make('div',undefined,'groups');
    for(const [k,g] of entries.slice(0,limit)){const b=btn('',()=>select(view,k),g.name,'group');const art=make('div',view==='albums'?'◉':'♫','group-art');art.style.setProperty('--hue',hue(k));b.append(art,make('strong',g.name),make('small',[g.sub,g.count+' tracks'].filter(Boolean).join(' · ')));grid.append(b);if(view==='albums')albumArt(g.track,art);}
    frag.append(grid);$('count').textContent=entries.length+' '+view;$('more').hidden=entries.length<=limit;
  }else{
    const liked=new Set(collections.favorites);
    for(const [i,t] of list.slice(0,limit).entries()){
      const row=make('div',undefined,'track'+(state.track===t?' active':''));
      const title=btn('',()=>{if(view==='queue'){const matchingIndices=state.queue.map((track,index)=>({track,index})).filter(entry=>MusicLibrary.search([entry.track],$('search').value).length);player.jump(matchingIndices[i].index);}else player.start(list,i);},'Play '+t.title,'track-main');
      title.append(make('strong',t.title),make('small',t.artist+(t.composer?' · '+t.composer:'')+' · '+t.format.toUpperCase()));
      const heart=btn(liked.has(t.id)?'♥':'♡',()=>favorite(t),'Toggle favorite','icon'+(liked.has(t.id)?' liked':''));heart.setAttribute('aria-pressed',String(liked.has(t.id)));
      const extra=view==='playlist'?btn('−',()=>{collections.playlists[playlistIndex].tracks=collections.playlists[playlistIndex].tracks.filter(id=>id!==t.id);save();render();},'Remove from playlist','icon'):btn('＋',()=>openAdd(t),'Add to playlist','icon');
      row.append(make('span',String(i+1),'track-index'),title,make('span',t.album,'track-album'),heart,btn('≡+',()=>player.append(t),'Add to queue','icon'),extra);frag.append(row);
    }
    $('count').textContent=list.length+' tracks';$('more').hidden=list.length<=limit;
  }
  if(!list.length){const empty=make('div',undefined,'empty');const mark=make('div');mark.innerHTML=icons.music;empty.append(mark,make('strong',tracks.length?'No matching tracks':'Your library is empty'),make('p',tracks.length?'Try another search or browse your songs.':'Open a folder of audio files to build your personal offline music collection.'));if(!tracks.length)empty.append(btn('Open music folder',()=>$('folder').click(),null,'primary'));frag.append(empty);}
  target.replaceChildren(frag);
}
async function loadFiles(files){
  const incoming=MusicLibrary.fromFiles(files);
  if(!incoming.length){$('status').textContent='No supported audio file extensions found. Your existing library was not changed.';return;}
  const token=++generation;for(const url of coverUrls.values())if(url)URL.revokeObjectURL(url);coverUrls.clear();albumBytes=0;artJobs.clear();libraryVersion++;tracks=incoming;player.clear();select('songs');scanText='Reading metadata · 0 / '+tracks.length;render();
  await MusicLibrary.enrich(incoming,n=>{if(token===generation){scanText='Reading metadata · '+n+' / '+incoming.length;$('status').textContent=scanText;}},()=>token!==generation);
  if(token===generation){scanText='';libraryVersion++;render();if(state.track){$('now-title').textContent=state.track.title;$('now-artist').textContent=state.track.artist;$('detail-title').textContent=state.track.title;$('detail-artist').textContent=state.track.artist;$('detail-album').textContent=state.track.album;renderQueue();}}
}
async function setArtwork(track){
  const token=++artGeneration;if(artURL)URL.revokeObjectURL(artURL);artURL=null;$('cover').innerHTML=icons.music;$('detail-cover').innerHTML=icons.music;
  if(!track)return;
  const data=await MusicMetadata.read(track.file,true).catch(()=>({}));
  if(token!==artGeneration||!data.art)return;
  artURL=URL.createObjectURL(data.art);putArt($('cover'),artURL);putArt($('detail-cover'),artURL);
}
function updatePlayer(next){
  const changed=next.track!==state.track;state=next;
  $('now-title').textContent=state.track?.title||'Nothing playing';$('now-artist').textContent=state.track?.artist||'Select a track';
  $('detail-title').textContent=state.track?.title||'Nothing playing';$('detail-artist').textContent=state.track?.artist||'Choose a track from your library';$('detail-album').textContent=state.track?.album||'';renderQueue();$('favorite-now').disabled=!state.track;paintFavorite();
  $('shuffle').setAttribute('aria-pressed',String(state.shuffle));
  $('repeat').innerHTML=icons.repeat+(state.repeat==='one'?'<sup>1</sup>':'');$('repeat').title='Repeat '+state.repeat;$('repeat').setAttribute('aria-label','Repeat '+state.repeat);$('repeat').setAttribute('aria-pressed',String(state.repeat!=='off'));
  if(changed)setArtwork(state.track);
  render();
}
function time(t){if(!Number.isFinite(t)||t<0)return '0:00';const n=Math.floor(t);return Math.floor(n/60)+':'+String(n%60).padStart(2,'0');}
function timeline(){const d=audio.duration,ok=Number.isFinite(d)&&d>0;$('seek').disabled=!ok;$('seek').value=ok?Math.round(audio.currentTime/d*1000):0;$('elapsed').textContent=time(audio.currentTime);$('duration').textContent=time(d);}
function paintPlay(){const playing=!audio.paused&&!audio.ended;$('play').innerHTML=playing?icons.pause:icons.play;$('play').setAttribute('aria-label',playing?'Pause':'Play');}
function createPlaylist(track=null){addTrack=track;$('playlist-name').value='';$('playlist-dialog').showModal();$('playlist-name').focus();}
function openAdd(t){
  addTrack=t;const target=$('playlist-options');target.replaceChildren();
  for(const p of collections.playlists){target.append(btn(p.name,()=>{if(!p.tracks.includes(t.id))p.tracks.push(t.id);save();$('add-dialog').close();render();},'Add to '+p.name));}
  target.append(btn('+ New playlist',()=>{$('add-dialog').close();createPlaylist(t);}));
  $('add-dialog').showModal();
}
$('navigation').addEventListener('click',e=>{const b=e.target.closest('button[data-view]');if(b)select(b.dataset.view);});
$('back').onclick=()=>select(view);$('show-queue').onclick=()=>select('queue');
$('open-folder').onclick=()=>$('folder').click();$('open-files').onclick=()=>$('files').click();
for(const id of ['folder','files'])$(id).addEventListener('change',e=>{const chosen=Array.from(e.target.files);e.target.value='';loadFiles(chosen);});
$('search').oninput=()=>{limit=150;render();};$('more').onclick=()=>{limit+=150;render();};
$('play-all').onclick=()=>{const list=visible();if(list.length)player.start(list);};
$('shuffle-all').onclick=()=>{const list=visible();if(list.length){if(!state.shuffle)player.toggleShuffle();player.start(list,Math.floor(Math.random()*list.length));}};
$('play').onclick=()=>{if(!state.queue.length&&visible().length)player.start(visible());else player.toggle();};
$('previous').onclick=player.previous;$('next').onclick=()=>player.next();$('shuffle').onclick=player.toggleShuffle;$('repeat').onclick=player.cycleRepeat;
$('favorite-now').onclick=()=>favorite(state.track);
$('seek').oninput=()=>{if(Number.isFinite(audio.duration))audio.currentTime=audio.duration*Number($('seek').value)/1000;};
audio.volume=Number($('volume').value);$('volume').oninput=()=>{audio.volume=Number($('volume').value);};
for(const event of ['loadedmetadata','durationchange','timeupdate','emptied'])audio.addEventListener(event,timeline);
for(const event of ['play','pause','ended'])audio.addEventListener(event,paintPlay);
$('new-playlist').onclick=()=>createPlaylist();$('cancel-dialog').onclick=()=>$('playlist-dialog').close();$('close-add').onclick=()=>$('add-dialog').close();
$('playlist-form').onsubmit=e=>{e.preventDefault();const name=$('playlist-name').value.trim();if(!name)return;collections.playlists.push({name,tracks:addTrack?[addTrack.id]:[]});addTrack=null;save();$('playlist-dialog').close();select('playlist',null,collections.playlists.length-1);};
$('delete-playlist').onclick=()=>{if(confirm('Delete this playlist? Your music files will not be changed.')){collections.playlists.splice(playlistIndex,1);save();select('songs');}};
$('export').onclick=()=>MusicCollections.exportData(collections);$('import').onclick=()=>$('collection-file').click();
$('collection-file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const imported=await MusicCollections.importData(f);if(confirm('Replace current playlists and favorites with this backup?')){collections=imported;save();select('songs');paintFavorite();}}catch(err){$('status').textContent='Import failed: '+err.message;}};
document.addEventListener('keydown',e=>{if(e.code==='Space'&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.target.closest('input,textarea,button,select,dialog')&&!e.target.isContentEditable){e.preventDefault();$('play').click();}});
render();timeline();paintPlay();
