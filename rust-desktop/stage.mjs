import { cpSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';
const here=dirname(fileURLToPath(import.meta.url)),repo=dirname(here),dist=join(here,'dist');
function replaceOnce(s,from,to){if(s.split(from).length!==2)throw Error('Unexpected frontend anchor: '+from);return s.replace(from,to);}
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
// A transparent development-only system icon; no provisional Pocket Player branding.
const iconDir=join(here,'src-tauri','icons');mkdirSync(iconDir,{recursive:true});
function crc32(bytes){let c=0xffffffff;for(const b of bytes){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;}
function chunk(type,data){const name=Buffer.from(type),head=Buffer.alloc(4),tail=Buffer.alloc(4);head.writeUInt32BE(data.length);tail.writeUInt32BE(crc32(Buffer.concat([name,data])));return Buffer.concat([head,name,data,tail]);}
const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(32,0);ihdr.writeUInt32BE(32,4);ihdr[8]=8;ihdr[9]=6;
const png=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ihdr),chunk('IDAT',deflateSync(Buffer.alloc(32*(1+32*4)))),chunk('IEND',Buffer.alloc(0))]);
writeFileSync(join(iconDir,'icon.png'),png);
const ico=Buffer.alloc(22);ico.writeUInt16LE(1,2);ico.writeUInt16LE(1,4);ico[6]=32;ico[7]=32;ico.writeUInt16LE(1,10);ico.writeUInt16LE(32,12);ico.writeUInt32LE(png.length,14);ico.writeUInt32LE(22,18);
writeFileSync(join(iconDir,'icon.ico'),Buffer.concat([ico,png]));
// macOS development bundle icon: ICNS container wrapping the same PNG.
const icns=Buffer.alloc(16);icns.write('icns',0);icns.writeUInt32BE(16+png.length,4);icns.write('icp5',8);icns.writeUInt32BE(8+png.length,12);
writeFileSync(join(iconDir,'icon.icns'),Buffer.concat([icns,png]));
console.log('Staged desktop-only frontend; standalone HTML and Electron source untouched.');
