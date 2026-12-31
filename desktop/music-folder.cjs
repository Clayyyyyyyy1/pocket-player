'use strict';
const { app, dialog, ipcMain, protocol }=require('electron');
const fs=require('node:fs/promises');
const path=require('node:path');
const {randomBytes}=require('node:crypto');
const {Readable}=require('node:stream');
const types={mp3:'audio/mpeg',flac:'audio/flac',m4a:'audio/mp4',m4b:'audio/mp4',aac:'audio/aac',wav:'audio/wav',ogg:'audio/ogg',oga:'audio/ogg',opus:'audio/ogg',webm:'audio/webm',mp4:'audio/mp4',aif:'audio/aiff',aiff:'audio/aiff',aifc:'audio/aiff',wma:'audio/x-ms-wma'};
let root=null,entries=new Map(),busy=false;
function registerScheme(){
  protocol.registerSchemesAsPrivileged([{scheme:'pocket-media',privileges:{standard:true,secure:true,stream:true}}]);
}
function inside(base,target){
  const rel=path.relative(base,target);
  return rel!==''&&rel!=='..'&&!rel.startsWith('..'+path.sep)&&!path.isAbsolute(rel);
}
function prefs(){return path.join(app.getPath('userData'),'music-folder.json');}
async function saveRoot(value){
  const dest=prefs(),temp=dest+'.'+randomBytes(8).toString('hex')+'.tmp';
  await fs.mkdir(path.dirname(dest),{recursive:true});
  try{await fs.writeFile(temp,JSON.stringify({folder:value}),{mode:0o600,flag:'wx'});await fs.rename(temp,dest);}
  finally{await fs.unlink(temp).catch(()=>{});}
}
async function scan(base,persist=false){
  const canonical=await fs.realpath(base);
  if(canonical!==base||!(await fs.stat(canonical)).isDirectory())throw Error('Folder unavailable');
  const newEntries=new Map(),previous=new Map(Array.from(entries.values(),e=>[e.absolute,e]));
  const name=path.basename(base)||base.replace(/[^a-z0-9]/gi,'')||'Music';
  async function walk(dir,prefix){
    for(const item of await fs.readdir(dir,{withFileTypes:true})){
      if(item.isSymbolicLink())continue;
      const absolute=path.join(dir,item.name),relative=prefix+item.name;
      if(item.isDirectory()){await walk(absolute,relative+'/');continue;}
      const ext=path.extname(item.name).slice(1).toLowerCase();
      if(!item.isFile()||!Object.hasOwn(types,ext))continue;
      const st=await fs.stat(absolute);
      if(!st.isFile())continue;
      const prior=base===root?previous.get(absolute):null;
      const id=prior&&prior.size===st.size&&prior.lastModified===st.mtimeMs?prior.id:randomBytes(24).toString('hex');
      newEntries.set(id,{id,name:item.name,path:relative,absolute,size:st.size,lastModified:st.mtimeMs,type:types[ext]});
    }
  }
  await walk(base,name+'/');
  if(persist)await saveRoot(base);
  root=base;entries=newEntries;
  return Array.from(entries.values(),({id,name,path,size,lastModified})=>({id,name,path,size,lastModified}));
}
async function exclusive(fn){
  if(busy)throw Error('Scan in progress');
  busy=true;try{return await fn();}finally{busy=false;}
}
async function openEntry(id){
  const entry=entries.get(id);
  if(!entry||!root||!inside(root,entry.absolute)||await fs.realpath(root)!==root||await fs.realpath(entry.absolute)!==entry.absolute)throw Error('File unavailable');
  const file=await fs.open(entry.absolute,'r');
  try{
    const st=await file.stat();
    if(!st.isFile()||st.size!==entry.size||st.mtimeMs!==entry.lastModified)throw Error('File changed; refresh the library.');
    return {entry,file};
  }catch(e){await file.close();throw e;}
}
function install(getWindow,playerURL,smoke){
  function trusted(event){
    const win=getWindow();
    if(!win||event.sender!==win.webContents||event.senderFrame?.url!==playerURL||event.senderFrame!==win.webContents.mainFrame)throw Error('Untrusted renderer');
  }
  ipcMain.handle('music:choose',(event)=>{trusted(event);return exclusive(async()=>{
    const result=await dialog.showOpenDialog(getWindow(),{title:'Choose your music folder',properties:['openDirectory']});
    if(result.canceled||!result.filePaths.length)return null;
    return scan(await fs.realpath(result.filePaths[0]),true);
  });});
  ipcMain.handle('music:restore',(event)=>{trusted(event);return exclusive(async()=>{
    if(smoke)return null;
    if(!root){
      let data;
      try{data=JSON.parse(await fs.readFile(prefs(),'utf8'));}catch(e){if(e.code==='ENOENT')return null;throw e;}
      if(typeof data.folder!=='string'||!path.isAbsolute(data.folder))throw Error('Invalid saved folder');
      root=data.folder;
    }
    return scan(root);
  });});
  ipcMain.handle('music:read',async(event,id,start,length)=>{
    trusted(event);
    if(typeof id!=='string'||!Number.isSafeInteger(start)||!Number.isSafeInteger(length)||start<0||length<0||length>8*1024*1024)throw Error('Invalid read');
    const {entry,file}=await openEntry(id);
    try{
      if(start>entry.size||length>entry.size-start)throw Error('Invalid range');
      const buffer=Buffer.alloc(length);
      let offset=0;
      while(offset<length){
        const {bytesRead}=await file.read(buffer,offset,length-offset,start+offset);
        if(!bytesRead)break;offset+=bytesRead;
      }
      return Uint8Array.from(buffer.subarray(0,offset));
    }finally{await file.close();}
  });
  protocol.handle('pocket-media',async request=>{
    let file;
    try{
      const url=new URL(request.url);
      if(url.hostname!=='library'||url.search||url.hash||!/^\/[a-f0-9]{48}$/.test(url.pathname)||!['GET','HEAD'].includes(request.method))return new Response(null,{status:404});
      const opened=await openEntry(url.pathname.slice(1));file=opened.file;const {entry}=opened;
      const headers={'Content-Type':entry.type,'Accept-Ranges':'bytes','Cache-Control':'no-store'};
      let start=0,end=entry.size-1,status=200;
      const range=request.headers.get('range');
      if(range){
        const match=/^bytes=(\d*)-(\d*)$/.exec(range);
        if(!match||(!match[1]&&!match[2])){await file.close();return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+entry.size}});}
        if(match[1]){start=Number(match[1]);if(match[2])end=Math.min(Number(match[2]),end);}
        else start=Math.max(0,entry.size-Number(match[2]));
        if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>end||start>=entry.size){await file.close();return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+entry.size}});}
        status=206;headers['Content-Range']='bytes '+start+'-'+end+'/'+entry.size;
      }
      headers['Content-Length']=String(Math.max(0,end-start+1));
      if(request.method==='HEAD'||entry.size===0){await file.close();return new Response(null,{status,headers});}
      const stream=file.createReadStream({start,end,autoClose:true});
      return new Response(Readable.toWeb(stream),{status,headers});
    }catch{if(file)await file.close().catch(()=>{});return new Response(null,{status:404});}
  });
}
module.exports={registerScheme,install};
