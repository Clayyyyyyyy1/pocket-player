'use strict';
window.PocketPresentation=(()=>{
  const icons={logo:'<path d="M6 4h7a6 6 0 0 1 0 12H9v4H6z"/><path d="m10 7 6 3-6 3z"/>',home:'<path d="m3 10 9-7 9 7v10H3z"/><path d="M9 20v-6h6v6"/>',music:'<path d="M9 18V5l11-2v13M9 8l11-2"/><ellipse cx="6" cy="18" rx="3" ry="2"/><ellipse cx="17" cy="16" rx="3" ry="2"/>',album:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2"/><path d="M12 6a6 6 0 0 1 6 6"/>',artist:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',heart:'<path d="M20.8 8.6c0 4-8.8 10-8.8 10s-8.8-6-8.8-10a4.7 4.7 0 0 1 8.8-2.3 4.7 4.7 0 0 1 8.8 2.3z"/>',heartFill:'<path fill="currentColor" d="M20.8 8.6c0 4-8.8 10-8.8 10s-8.8-6-8.8-10a4.7 4.7 0 0 1 8.8-2.3 4.7 4.7 0 0 1 8.8 2.3z"/>',queue:'<path d="M4 6h16M4 12h16M4 18h10"/>',folder:'<path d="M3 6h7l2 2h9v12H3z"/>',refresh:'<path d="M20 7v5h-5M4 17v-5h5"/><path d="M5 10a7 7 0 0 1 13-3l2 5M19 14a7 7 0 0 1-13 3l-2-5"/>',settings:'<circle cx="12" cy="12" r="3"/><path d="m10 3-1 3-3 1-3 3 2 2-2 2 3 3 3 1 1 3h4l1-3 3-1 3-3-2-2 2-2-3-3-3-1-1-3z"/>',search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',shuffle:'<path d="M3 6h3c5 0 7 12 12 12h3m-4-4 4 4-4 4M3 18h3c5 0 7-12 12-12h3m-4-4 4 4-4 4"/>',previous:'<path fill="currentColor" d="M18 5 7 12l11 7z"/><path d="M5 5v14"/>',next:'<path fill="currentColor" d="m6 5 11 7-11 7z"/><path d="M19 5v14"/>',play:'<path fill="currentColor" d="m8 5 12 7-12 7z"/>',pause:'<path d="M9 5v14m6-14v14" stroke-width="3.5"/>',repeat:'<path d="m17 3 4 4-4 4M3 11V9a2 2 0 0 1 2-2h16M7 21l-4-4 4-4m14 0v2a2 2 0 0 1-2 2H3"/>',volume:'<path d="M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/>',plus:'<path d="M12 5v14M5 12h14"/>'};
  function icon(name){const n=document.createElement('span');n.dataset.icon=name;n.setAttribute('aria-hidden','true');n.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+(icons[name]||icons.music)+'</svg>';return n;}
  function hydrate(root=document){for(const n of root.querySelectorAll('[data-icon]'))if(!n.firstChild)n.append(icon(n.dataset.icon).firstChild);}
  const get=(k,def)=>{try{return JSON.parse(localStorage.getItem(k)||'null')??def;}catch{return def;}};
  const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true;}catch{return false;}};
  const settingsKey='pocket-player-appearance-v1',activityKey='pocket-player-activity-v1';
  const defaults={mode:'system',light:'07:00',dark:'19:00'};
  function validTime(v){return typeof v==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(v);}
  function normalize(v){return {mode:['system','light','dark','schedule'].includes(v?.mode)?v.mode:'system',light:validTime(v?.light)?v.light:defaults.light,dark:validTime(v?.dark)?v.dark:defaults.dark};}
  function resolveTheme(s,now,systemDark){
    if(s.mode==='light'||s.mode==='dark')return s.mode;
    if(s.mode!=='schedule'||s.light===s.dark)return systemDark?'dark':'light';
    const mins=v=>Number(v.slice(0,2))*60+Number(v.slice(3,5));
    const n=now.getHours()*60+now.getMinutes(),l=mins(s.light),d=mins(s.dark);
    return (l<d?n>=l&&n<d:n>=l||n<d)?'light':'dark';
  }
  let settings=normalize(get(settingsKey,defaults));
  function initTheme(){
    const mq=matchMedia('(prefers-color-scheme: dark)'),$=id=>document.getElementById(id),apply=()=>{document.documentElement.dataset.theme=resolveTheme(settings,new Date(),mq.matches);};
    apply();if(mq.addEventListener)mq.addEventListener('change',apply);else mq.addListener(apply);
    setInterval(apply,15000);document.addEventListener('visibilitychange',apply);window.addEventListener('focus',apply);
    const dlg=$('appearance-dialog'),mode=$('appearance-mode'),light=$('light-at'),dark=$('dark-at'),sync=()=>{$('schedule-fields').hidden=mode.value!=='schedule';light.disabled=dark.disabled=mode.value!=='schedule';};
    $('theme-toggle').onclick=()=>{mode.value=settings.mode;light.value=settings.light;dark.value=settings.dark;$('appearance-error').textContent='';sync();dlg.showModal();};
    mode.onchange=sync;$('appearance-cancel').onclick=()=>dlg.close();
    $('appearance-form').onsubmit=e=>{e.preventDefault();if(mode.value==='schedule'&&(!validTime(light.value)||!validTime(dark.value)||light.value===dark.value)){$('appearance-error').textContent='Choose two different, valid times.';return;}
      settings=normalize({mode:mode.value,light:light.value,dark:dark.value});apply();if(!put(settingsKey,settings)){$('appearance-error').textContent='Storage unavailable. Theme will last for this session.';return;}dlg.close();};
  }
  const stored=get(activityKey,{recent:[],added:[]});
  const recent=Array.isArray(stored?.recent)?stored.recent.filter(x=>typeof x==='string').slice(0,300):[];
  const added=new Map(Array.isArray(stored?.added)?stored.added.filter(x=>Array.isArray(x)&&typeof x[0]==='string'&&Number.isFinite(x[1])).slice(0,20000):[]);
  function saveActivity(){put(activityKey,{recent,added:Array.from(added).slice(-20000)});}
  function register(tracks){let changed=false;const now=Date.now();for(const t of tracks)if(!added.has(t.id)){added.set(t.id,now);changed=true;}while(added.size>20000)added.delete(added.keys().next().value);if(changed)saveActivity();}
  function record(t){if(!t||recent[0]===t.id)return;const i=recent.indexOf(t.id);if(i>=0)recent.splice(i,1);recent.unshift(t.id);recent.length=Math.min(recent.length,300);saveActivity();}
  function history(tracks){const map=new Map(tracks.map(t=>[t.id,t]));return recent.map(id=>map.get(id)).filter(Boolean);}
  function latest(tracks){return tracks.slice().sort((a,b)=>(added.get(b.id)||0)-(added.get(a.id)||0)||(b.file.lastModified||0)-(a.file.lastModified||0));}
  const cache=new Map(),pending=new Map(),jobs=[];let running=0;
  const cacheKey=t=>JSON.stringify([t.id,t.file.lastModified||0]);
  function getThumb(t){
    const k=cacheKey(t);if(cache.has(k)){const v=cache.get(k);cache.delete(k);cache.set(k,v);return Promise.resolve(v);}
    if(pending.has(k))return pending.get(k);
    const p=new Promise(resolve=>{jobs.push({t,k,resolve});});pending.set(k,p);pump();return p;
  }
  function pump(){while(running<3&&jobs.length){const j=jobs.shift();running++;(async()=>{
    let result=null,url;
    try{const meta=await MusicMetadata.read(j.t.file,true);if(meta.art){url=URL.createObjectURL(meta.art);const im=new Image();im.src=url;await im.decode();const c=document.createElement('canvas'),size=280,scale=Math.min(1,size/Math.max(im.naturalWidth,im.naturalHeight));c.width=Math.max(1,Math.round(im.naturalWidth*scale));c.height=Math.max(1,Math.round(im.naturalHeight*scale));const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(im,0,0,c.width,c.height);const sample=ctx.getImageData(0,0,c.width,c.height).data;let red=0,green=0,blue=0,n=0;for(let i=0;i<sample.length;i+=64){if(sample[i+3]<128)continue;red+=sample[i];green+=sample[i+1];blue+=sample[i+2];n++;}result={src:c.toDataURL('image/jpeg',.76),rgb:n?[red,green,blue].map(x=>Math.round(x/n)).join(','):'118,153,119'};}}
    catch{}finally{if(url)URL.revokeObjectURL(url);}
    cache.set(j.k,result);while(cache.size>180)cache.delete(cache.keys().next().value);pending.delete(j.k);j.resolve(result);running--;pump();
  })();}}
  function placeholder(n,t){n.replaceChildren(icon('music'));let hue=0;for(const ch of (t?.album||t?.title||'Music'))hue=(hue*31+ch.charCodeAt(0))%360;n.style.setProperty('--hue',String(hue));}
  function fill(n,result){if(!result)return;const img=document.createElement('img');img.alt='';img.src=result.src;img.addEventListener('error',()=>{if(n.contains(img))img.remove();},{once:true});n.replaceChildren(img);}
  const targets=new WeakMap();
  const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){observer.unobserve(e.target);const t=targets.get(e.target);if(t)getThumb(t).then(v=>{if(e.target.isConnected)fill(e.target,v);});}},{rootMargin:'100px'}):null;
  function art(t,cls=''){const n=document.createElement('div');n.className='art '+cls;n.setAttribute('aria-hidden','true');placeholder(n,t);if(t){if(observer){targets.set(n,t);observer.observe(n);}else getThumb(t).then(v=>{if(n.isConnected)fill(n,v);});}return n;}
  function unobserve(root){if(observer)for(const n of root.querySelectorAll('.art'))observer.unobserve(n);}
  let active=0;
  async function nowArt(n,t){const token=++active;placeholder(n,t);document.documentElement.style.setProperty('--art-rgb','118,153,119');if(t){const v=await getThumb(t);if(token===active&&v){fill(n,v);document.documentElement.style.setProperty('--art-rgb',v.rgb);}}}
  return {icon,hydrate,initTheme,resolveTheme,normalize,register,record,history,latest,art,unobserve,nowArt,getThumb,fill};
})();
