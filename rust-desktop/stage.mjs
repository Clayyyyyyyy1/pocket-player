import { cpSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';
const here=dirname(fileURLToPath(import.meta.url)),repo=dirname(here),dist=join(here,'dist');
function replaceOnce(s,from,to){s=s.replace(/\r\n/g,'\n');if(s.split(from).length!==2)throw Error('Unexpected frontend anchor: '+from);return s.replace(from,to);}
rmSync(dist,{recursive:true,force:true});mkdirSync(dist,{recursive:true});
for(const name of ['index.html','css','js'])cpSync(join(repo,name),join(dist,name),{recursive:true});
const index=join(dist,'index.html'),adapter=join(dist,'js','folder-access.js');
writeFileSync(index,replaceOnce(readFileSync(index,'utf8'),'<script defer src="js/folder-access.js"></script>','<script defer src="js/tauri-bridge.js"></script><script defer src="js/folder-access.js"></script>'));
writeFileSync(adapter,replaceOnce(readFileSync(adapter,'utf8'),"mediaURL:'pocket-media://library/'+entry.id","mediaURL:native.mediaURL(entry.id)"));
cpSync(join(here,'bridge.js'),join(dist,'js','tauri-bridge.js'));
for(const name of ['native-audio.js','native-metadata.js'])cpSync(join(here,name),join(dist,'js',name));
writeFileSync(index,replaceOnce(readFileSync(index,'utf8'),'<script defer src="js/presentation.js"></script>','<script defer src="js/native-metadata.js"></script><script defer src="js/native-audio.js"></script><script defer src="js/presentation.js"></script>'));
writeFileSync(adapter,replaceOnce(readFileSync(adapter,'utf8'),'libraryPath:entry.path,mediaURL:', 'libraryPath:entry.path,nativeId:entry.id,mediaURL:'));
const app=join(dist,'js','app.js');
writeFileSync(app,replaceOnce(readFileSync(app,'utf8'),"const audio=$('audio');","const audio=createDesktopAudio($('audio'));"));
// Make native folder playback independent of platform-specific custom URL conversion.
writeFileSync(adapter,replaceOnce(readFileSync(adapter,'utf8'),'mediaURL:native.mediaURL(entry.id)',"mediaURL:'pocket-media://localhost/'+entry.id"));

// Desktop-only efficiency pass: preserve the original browser frontend.
const presentation=join(dist,'js','presentation.js');
let optimizedPresentation=readFileSync(presentation,'utf8');
optimizedPresentation=replaceOnce(optimizedPresentation,"while(running<3&&jobs.length)","while(running<2&&jobs.length)");
optimizedPresentation=replaceOnce(optimizedPresentation,"let result=null,url;","let result=null,url,im,c;");
optimizedPresentation=replaceOnce(optimizedPresentation,"const im=new Image();im.src=url;await im.decode();const c=document.createElement('canvas'),size=280","im=new Image();im.src=url;await im.decode();c=document.createElement('canvas');const size=224");
optimizedPresentation=replaceOnce(optimizedPresentation,"c.toDataURL('image/jpeg',.76)","c.toDataURL('image/jpeg',.72)");
optimizedPresentation=replaceOnce(optimizedPresentation,"finally{if(url)URL.revokeObjectURL(url);}","finally{if(c){c.width=0;c.height=0;}if(im)im.removeAttribute('src');if(url)URL.revokeObjectURL(url);}");
optimizedPresentation=replaceOnce(optimizedPresentation,"while(cache.size>180)","while(cache.size>64)");
optimizedPresentation=replaceOnce(optimizedPresentation,"{rootMargin:'100px'}","{rootMargin:'40px'}");
writeFileSync(presentation,optimizedPresentation);
let optimizedApp=readFileSync(app,'utf8');
optimizedApp=replaceOnce(optimizedApp,"function updatePlayer(next){","let playerRenderPending=false;\nfunction schedulePlayerRender(){if(playerRenderPending)return;playerRenderPending=true;requestAnimationFrame(()=>{playerRenderPending=false;render();});}\nfunction updatePlayer(next){");
optimizedApp=replaceOnce(optimizedApp,"  if(changed)setArtwork(state.track);\n  render();","  if(changed){setArtwork(state.track);schedulePlayerRender();}else if(view==='queue')schedulePlayerRender();");
optimizedApp=replaceOnce(optimizedApp,"UI.record(state.track);if(view==='home'&&!$('search').value.trim())render();","UI.record(state.track);if(view==='home'&&!$('search').value.trim())schedulePlayerRender();");
writeFileSync(app,optimizedApp);

// Temporary generic music-note system icon, not the Pocket Player brand.
const iconDir=join(here,'src-tauri','icons');mkdirSync(iconDir,{recursive:true});
function crc32(bytes){let c=0xffffffff;for(const b of bytes){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;}
function chunk(type,data){const name=Buffer.from(type),head=Buffer.alloc(4),tail=Buffer.alloc(4);head.writeUInt32BE(data.length);tail.writeUInt32BE(crc32(Buffer.concat([name,data])));return Buffer.concat([head,name,data,tail]);}
function segmentDistance(x,y,ax,ay,bx,by){
  const dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));
  return Math.hypot(x-ax-t*dx,y-ay-t*dy);
}
function insideTile(x,y){
  const qx=Math.max(Math.abs(x-16)-9,0),qy=Math.max(Math.abs(y-16)-9,0);
  return Math.hypot(qx,qy)<=6;
}
function insideNote(x,y){
  const head=((x-12)/4.2)**2+((y-22)/3.1)**2<=1;
  const stem=segmentDistance(x,y,15.2,21.7,15.2,8.6)<=1.45;
  const flag=segmentDistance(x,y,15.4,8.6,22.2,11.7)<=1.7;
  return head||stem||flag;
}
function makePng(size){
  const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(size,0);ihdr.writeUInt32BE(size,4);ihdr[8]=8;ihdr[9]=6;
  const data=Buffer.alloc(size*(1+size*4)),samples=4;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    let count=0,r=0,g=0,b=0;
    for(let sy=0;sy<samples;sy++)for(let sx=0;sx<samples;sx++){
      const px=(x+(sx+.5)/samples)*32/size,py=(y+(sy+.5)/samples)*32/size;
      if(!insideTile(px,py))continue;
      const rgb=insideNote(px,py)?[239,248,238]:[48,104,72];
      count++;r+=rgb[0];g+=rgb[1];b+=rgb[2];
    }
    if(count){const i=y*(size*4+1)+1+x*4;data[i]=Math.round(r/count);data[i+1]=Math.round(g/count);data[i+2]=Math.round(b/count);data[i+3]=Math.round(255*count/(samples*samples));}
  }
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ihdr),chunk('IDAT',deflateSync(data)),chunk('IEND',Buffer.alloc(0))]);
}
const png=makePng(32),large=makePng(256);
writeFileSync(join(iconDir,'icon.png'),png);
const ico=Buffer.alloc(38);ico.writeUInt16LE(1,2);ico.writeUInt16LE(2,4);
let offset=ico.length;
for(const [i,size,image] of [[0,32,png],[1,256,large]]){
  const p=6+i*16;ico[p]=size%256;ico[p+1]=size%256;ico.writeUInt16LE(1,p+4);ico.writeUInt16LE(32,p+6);
  ico.writeUInt32LE(image.length,p+8);ico.writeUInt32LE(offset,p+12);offset+=image.length;
}
writeFileSync(join(iconDir,'icon.ico'),Buffer.concat([ico,png,large]));
const icns=Buffer.alloc(16);icns.write('icns',0);icns.writeUInt32BE(16+large.length,4);icns.write('ic08',8);icns.writeUInt32BE(8+large.length,12);
writeFileSync(join(iconDir,'icon.icns'),Buffer.concat([icns,large]));
console.log('Staged desktop-only frontend; standalone HTML and Electron source untouched.');
