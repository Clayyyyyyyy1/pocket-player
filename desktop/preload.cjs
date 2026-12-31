'use strict';
const { contextBridge, ipcRenderer }=require('electron');
contextBridge.exposeInMainWorld('pocketFolder',Object.freeze({
  choose:()=>ipcRenderer.invoke('music:choose'),
  restore:()=>ipcRenderer.invoke('music:restore'),
  read:(id,start,length)=>ipcRenderer.invoke('music:read',id,start,length)
}));
