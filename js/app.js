'use strict';
const $=id=>document.getElementById(id);
const audio=$('audio');
const UI=PocketPresentation;
let tracks=[],view='home',group=null,playlistIndex=-1,limit=150,generation=0,artGeneration=0,artURL=null,addTrack=null,scanText='';
let collections=MusicCollections.load(),state={queue:[],index:-1,track:null,shuffle:false,repeat:'off'};
const player=createMusicPlayer(audio,updatePlayer,message=>{$('status').textContent=message;});
const make=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const btn=(text,action,label,cls)=>{const b=make('button',text,cls);b.type='button';if(label){b.title=label;b.setAttribute('aria-label',label);}b.addEventListener('click',action);return b;};
function save(){if(!MusicCollections.save(collections))$('status').textContent='Browser storage is unavailable. Export collections to keep your changes.';}
function select(v,g=null,p=-1){view=v;group=g;playlistIndex=p;limit=150;$('search').value='';render();}
function favorite(t){if(!t)return;const i=collections.favorites.indexOf(t.id);if(i>=0)collections.favorites.splice(i,1);else collections.favorites.push(t.id);save();render();paintFavorite();}
function paintFavorite(){const liked=state.track&&collections.favorites.includes(state.track.id);$('favorite-now').replaceChildren(UI.icon(liked?'heartFill':'heart'));$('favorite-now').setAttribute('aria-pressed',String(Boolean(liked)));}
function key(t,v){return v==='albums'?JSON.stringify([t.album,t.albumArtist||t.artist]):t.artist;}
function base(){
  if(view==='queue')return state.queue;
  if(view==='recent')return UI.history(tracks);
  if(view==='added')return UI.latest(tracks);
  if(view==='favorites'){const ids=new Set(collections.favorites);return tracks.filter(t=>ids.has(t.id));}
  if(view==='playlist'){const byId=new Map(tracks.map(t=>[t.id,t]));return (collections.playlists[playlistIndex]?.tracks||[]).map(id=>byId.get(id)).filter(Boolean);}
  if(group!==null)return tracks.filter(t=>key(t,view)===group).sort((a,b)=>(parseInt(a.disc)||1)-(parseInt(b.disc)||1)||(parseInt(a.number)||0)-(parseInt(b.number)||0)||a.path.localeCompare(b.path,undefined,{numeric:true}));
  return tracks;
}
function visible(){return MusicLibrary.search(base(),$('search').value);}
function label(){if(view==='playlist')return collections.playlists[playlistIndex]?.name||'Playlist';if(group!==null)return view==='albums'?JSON.parse(group)[0]:group;return {home:'Welcome to Pocket Player',songs:'All songs',albums:'Albums',artists:'Artists',favorites:'Favorites',queue:'Play queue',recent:'Recently played',added:'Recently added'}[view];}
function renderNav(){
  for(const b of $('navigation').querySelectorAll('button')){if(b.dataset.view===view)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');}
  const frag=document.createDocumentFragment();
  collections.playlists.forEach((p,i)=>{const b=btn('♫  '+p.name,()=>select('playlist',null,i),p.name);if(view==='playlist'&&playlistIndex===i)b.setAttribute('aria-current','page');frag.append(b);});
  $('playlists').replaceChildren(frag);
}
function homeContent(){
  const root=make('div',undefined,'home-stack');
  if(!tracks.length){
    const empty=make('section',undefined,'welcome-empty');
    const title=make('h2','Your music, beautifully simple.');
    empty.append(title,make('p','Choose a music folder to see your albums, favorites and listening history. Everything stays on this device.'),btn('Choose music folder',()=>folderOperation('pick'),'Choose music folder','primary'));
    root.append(empty);return root;
  }
  const recent=UI.history(tracks),favorites=collections.favorites.map(id=>tracks.find(t=>t.id===id)).filter(Boolean),latest=UI.latest(tracks);
  const t=state.track&&tracks.some(x=>x.id===state.track.id)?state.track:recent[0]||latest[0];
  const album=tracks.filter(x=>key(x,'albums')===key(t,'albums')).sort((a,b)=>(parseInt(a.disc)||1)-(parseInt(b.disc)||1)||(parseInt(a.number)||0)-(parseInt(b.number)||0)||a.path.localeCompare(b.path,undefined,{numeric:true}));
  const feature=make('section',undefined,'feature'),back=make('div',undefined,'feature-back');back.setAttribute('aria-hidden','true');
  UI.getThumb(t).then(v=>{if(back.isConnected)UI.fill(back,v);});
  const copy=make('div',undefined,'feature-copy'),buttons=make('div',undefined,'feature-buttons');
  const play=btn(album.length>1?'Play album':'Play song',()=>player.start(album),'Play featured music','primary');play.prepend(UI.icon('play'));
  const browse=btn('View album',()=>select('albums',key(t,'albums')),'View album');
  const heart=btn('',()=>favorite(t),'Toggle favorite','icon');heart.append(UI.icon(collections.favorites.includes(t.id)?'heartFill':'heart'));heart.setAttribute('aria-pressed',String(collections.favorites.includes(t.id)));
  buttons.append(play,browse,heart);
  copy.append(make('span',state.track?.id===t.id?'NOW PLAYING':'FROM YOUR LIBRARY','eyebrow'),make('h2',t.album==='Unknown album'?t.title:t.album),make('p',(t.albumArtist||t.artist)+' · '+album.length+' '+(album.length===1?'track':'tracks')),buttons);
  feature.append(back,UI.art(t,'feature-art'),copy);root.append(feature);
  const grid=make('div',undefined,'home-grid');
  for(const [title,items,dest,ico,empty] of [['Recently played',recent,'recent','clock','Your listening history will appear here.'],['Favorites',favorites,'favorites','heart','Tap the heart on a song to add it here.'],['Recently added',latest,'added','plus','New music will appear here.']]){
    const section=make('section',undefined,'home-section'),head=make('div',undefined,'section-top'),heading=make('h2',title);heading.prepend(UI.icon(ico));head.append(heading,btn('See all',()=>select(dest),'See all '+title.toLowerCase()));section.append(head);
    if(items.length){const tiles=make('div',undefined,'tiles');for(const [i,track] of items.slice(0,4).entries()){const card=btn('',()=>player.start(items,i),'Play '+track.title,'tile');card.append(UI.art(track,'tile-art'),make('strong',track.title),make('small',track.artist));tiles.append(card);}section.append(tiles);}else section.append(make('p',empty,'home-empty'));
    grid.append(section);
  }
  root.append(grid);return root;
}
function render(){
  const list=visible(),grouped=(view==='albums'||view==='artists')&&group===null;
  $('heading').textContent=label();
  $('library-info').textContent=tracks.length.toLocaleString()+' songs · '+new Set(tracks.map(t=>key(t,'albums'))).size.toLocaleString()+' albums';
  const isHome=view==='home'&&!$('search').value.trim();$('library-actions').hidden=isHome;$('back').hidden=group===null;$('delete-playlist').hidden=view!=='playlist';
  $('play-all').disabled=!list.length;$('shuffle-all').disabled=!list.length;
  $('status').textContent=scanText||(!tracks.length?'Choose a folder to load your music collection.':tracks.length.toLocaleString()+' local audio tracks · offline');
  renderNav();const target=$('content'),frag=document.createDocumentFragment();UI.unobserve(target);
  if(isHome){$('more').hidden=true;target.replaceChildren(homeContent());return;}
  if(grouped){
    const groups=new Map();
    for(const t of list){const k=key(t,view);if(!groups.has(k))groups.set(k,{name:view==='albums'?t.album:t.artist,sub:view==='albums'?(t.albumArtist||t.artist):'',count:0,track:t});groups.get(k).count++;}
    const entries=Array.from(groups).sort((a,b)=>a[1].name.localeCompare(b[1].name));
    const grid=make('div',undefined,'groups');
    for(const [k,g] of entries.slice(0,limit)){const b=btn('',()=>select(view,k),g.name,'group');b.append(UI.art(g.track,'group-art'),make('strong',g.name),make('small',[g.sub,g.count+' tracks'].filter(Boolean).join(' · ')));grid.append(b);}
    frag.append(grid);$('count').textContent=entries.length+' '+view;$('more').hidden=entries.length<=limit;
  }else{
    const liked=new Set(collections.favorites);
    for(const [i,t] of list.slice(0,limit).entries()){
      const row=make('div',undefined,'track'+(state.track?.id===t.id?' active':''));
      const title=btn('',()=>{if(view==='queue'){const matchingIndices=state.queue.map((track,index)=>({track,index})).filter(entry=>MusicLibrary.search([entry.track],$('search').value).length);player.jump(matchingIndices[i].index);}else player.start(list,i);},'Play '+t.title,'track-main');
      const text=make('div',undefined,'track-text');text.append(make('strong',t.title),make('small',t.artist+(t.composer?' · '+t.composer:'')+' · '+t.format.toUpperCase()));title.append(UI.art(t,'track-art'),text);
      const heart=btn(liked.has(t.id)?'♥':'♡',()=>favorite(t),'Toggle favorite','icon'+(liked.has(t.id)?' liked':''));heart.setAttribute('aria-pressed',String(liked.has(t.id)));
      const extra=view==='playlist'?btn('−',()=>{collections.playlists[playlistIndex].tracks=collections.playlists[playlistIndex].tracks.filter(id=>id!==t.id);save();render();},'Remove from playlist','icon'):btn('＋',()=>openAdd(t),'Add to playlist','icon');
      row.append(make('span',String(i+1),'track-index'),title,make('span',t.album,'track-album'),heart,btn('≡+',()=>player.append(t),'Add to queue','icon'),extra);frag.append(row);
    }
    $('count').textContent=list.length+' tracks';$('more').hidden=list.length<=limit;
  }
  if(!list.length)frag.append(make('div',tracks.length?'No matching tracks.':'Your library is empty. Choose a music folder to get started.','empty'));
  target.replaceChildren(frag);
}
let scanning=false,folderAvailable=false,fallbackRefresh=false;
function controlsBusy(busy){
  scanning=busy;
  for(const id of ['open-folder','open-files'])$(id).disabled=busy;
  $('refresh-library').disabled=busy||!folderAvailable;
  $('refresh-library').setAttribute('aria-busy',String(busy));
}
async function loadFiles(files,{refresh=false,allowEmpty=false,note=''}={}){
  const incoming=MusicLibrary.fromFiles(files);
  if(!incoming.length&&!allowEmpty){scanText='No supported audio files found. Your existing library was not changed.';render();return;}
  const token=++generation,previous=new Map(tracks.map(t=>[t.id,t])),changed=[];
  const next=incoming.map(t=>{
    const prior=refresh?previous.get(t.id):null;
    if(prior&&prior.file.lastModified===t.file.lastModified&&prior.file.mediaURL===t.file.mediaURL)return prior;
    changed.push(t);return t;
  });
  scanText='Reading metadata · 0 / '+changed.length;render();
  await MusicLibrary.enrich(changed,n=>{if(token===generation){scanText='Reading metadata · '+n+' / '+changed.length;$('status').textContent=scanText;}},()=>token!==generation);
  if(token!==generation)return;
  tracks=next;UI.register(tracks);
  scanText=note||(!tracks.length?'Music folder is empty. Add audio files, then refresh.':'');
  if(refresh)player.reconcile(tracks);
  else{player.clear();select('home');}
  render();
}
async function folderOperation(action){
  if(scanning)return;
  controlsBusy(true);
  try{
    const result=await MusicFolder[action]();
    if(!result)return;
    if(result.fallback){
      fallbackRefresh=action==='refresh';
      $('folder').click();
      return;
    }
    folderAvailable=true;
    if(result.permission){scanText='Folder access needs confirmation. Select Refresh to reconnect.';render();return;}
    await loadFiles(result.files,{refresh:action==='refresh',allowEmpty:true,note:result.note||''});
  }catch{
    folderAvailable=action!=='pick'||folderAvailable;
    scanText='Music folder is unavailable. Reconnect the drive or choose a music folder again.';
    render();
  }finally{controlsBusy(false);}
}
function setArtwork(track){UI.nowArt($('cover'),track);}
function updatePlayer(next){
  const changed=next.track!==state.track;state=next;
  $('now-title').textContent=state.track?.title||'Nothing playing';$('now-artist').textContent=state.track?.artist||'Select a track';
  $('favorite-now').disabled=!state.track;paintFavorite();
  $('shuffle').setAttribute('aria-pressed',String(state.shuffle));
  $('repeat').replaceChildren(UI.icon('repeat'));if(state.repeat==='one')$('repeat').append(make('sup','1'));$('repeat').title='Repeat '+state.repeat;$('repeat').setAttribute('aria-label','Repeat '+state.repeat);$('repeat').setAttribute('aria-pressed',String(state.repeat!=='off'));
  if(changed)setArtwork(state.track);
  render();
}
function time(t){if(!Number.isFinite(t)||t<0)return '0:00';const n=Math.floor(t);return Math.floor(n/60)+':'+String(n%60).padStart(2,'0');}
function timeline(){const d=audio.duration,ok=Number.isFinite(d)&&d>0;$('seek').disabled=!ok;$('seek').value=ok?Math.round(audio.currentTime/d*1000):0;$('elapsed').textContent=time(audio.currentTime);$('duration').textContent=time(d);}
function paintPlay(){const playing=!audio.paused&&!audio.ended;$('play').replaceChildren(UI.icon(playing?'pause':'play'));$('play').setAttribute('aria-label',playing?'Pause':'Play');}
function createPlaylist(track=null){addTrack=track;$('playlist-name').value='';$('playlist-dialog').showModal();$('playlist-name').focus();}
function openAdd(t){
  addTrack=t;const target=$('playlist-options');target.replaceChildren();
  for(const p of collections.playlists){target.append(btn(p.name,()=>{if(!p.tracks.includes(t.id))p.tracks.push(t.id);save();$('add-dialog').close();render();},'Add to '+p.name));}
  target.append(btn('+ New playlist',()=>{$('add-dialog').close();createPlaylist(t);}));
  $('add-dialog').showModal();
}
$('navigation').addEventListener('click',e=>{const b=e.target.closest('button[data-view]');if(b)select(b.dataset.view);});
$('back').onclick=()=>select(view);
$('open-folder').onclick=()=>folderOperation('pick');
$('refresh-library').onclick=()=>folderOperation('refresh');
$('open-files').onclick=()=>$('files').click();
for(const id of ['folder','files'])$(id).addEventListener('change',async e=>{
  const chosen=Array.from(e.target.files);e.target.value='';
  if(scanning||!chosen.length)return;
  controlsBusy(true);
  try{
    if(id==='folder'){
      MusicFolder.useFallback();folderAvailable=true;
      const refresh=fallbackRefresh;fallbackRefresh=false;
      await loadFiles(chosen,{refresh,note:'Folder access is temporary in this browser. Refresh to select the folder again.'});
    }else{
      await loadFiles(chosen,{note:folderAvailable?'Temporary file selection · Refresh to return to your music folder.':''});
    }
  }catch{scanText='Unable to read the selected files. Your previous library was retained.';render();}
  finally{controlsBusy(false);}
});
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
audio.addEventListener('playing',()=>{UI.record(state.track);if(view==='home'&&!$('search').value.trim())render();});
$('queue-toggle').onclick=()=>select(view==='queue'?'home':'queue');
$('new-playlist').onclick=()=>createPlaylist();$('cancel-dialog').onclick=()=>$('playlist-dialog').close();$('close-add').onclick=()=>$('add-dialog').close();
$('playlist-form').onsubmit=e=>{e.preventDefault();const name=$('playlist-name').value.trim();if(!name)return;collections.playlists.push({name,tracks:addTrack?[addTrack.id]:[]});addTrack=null;save();$('playlist-dialog').close();select('playlist',null,collections.playlists.length-1);};
$('delete-playlist').onclick=()=>{if(confirm('Delete this playlist? Your music files will not be changed.')){collections.playlists.splice(playlistIndex,1);save();select('songs');}};
$('export').onclick=()=>MusicCollections.exportData(collections);$('import').onclick=()=>$('collection-file').click();
$('collection-file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const imported=await MusicCollections.importData(f);if(confirm('Replace current playlists and favorites with this backup?')){collections=imported;save();select('songs');paintFavorite();}}catch(err){$('status').textContent='Import failed: '+err.message;}};
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();$('search').focus();return;}if(e.code==='Space'&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.target.closest('input,textarea,button,select,dialog')&&!e.target.isContentEditable){e.preventDefault();$('play').click();}});
UI.hydrate();UI.initTheme();render();timeline();paintPlay();
folderOperation('restore');
