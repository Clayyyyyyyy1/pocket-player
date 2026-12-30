'use strict';
const { app, BrowserWindow, session, Menu } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
let win;
const player = path.join(__dirname, 'player.html');
const playerURL = pathToFileURL(player).href;
app.setName('Pocket Player');
function createWindow() {
  win = new BrowserWindow({
    title: 'Pocket Player', width: 1180, height: 760,
    minWidth: 650, minHeight: 500, backgroundColor: '#111214',
    autoHideMenuBar: true,
    webPreferences: { nodeIntegration: false, contextIsolation: true, sandbox: true, webSecurity: true, spellcheck: false }
  });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (event, url) => { if (url !== playerURL) event.preventDefault(); });
  win.webContents.on('will-attach-webview', event => event.preventDefault());
  win.on('closed', () => { win = null; });
  win.loadFile(player).catch(err => console.error('Could not load player:', err));
}
app.whenReady().then(() => {
  session.defaultSession.webRequest.onBeforeRequest({ urls: ['http://*/*','https://*/*','ws://*/*','wss://*/*'] }, (_details, callback) => callback({ cancel: true }));
  session.defaultSession.setPermissionRequestHandler((_wc, _permission, callback) => callback(false));
  session.defaultSession.setPermissionCheckHandler(() => false);
  if (process.platform === 'darwin') Menu.setApplicationMenu(Menu.buildFromTemplate([{role:'appMenu'},{role:'editMenu'},{role:'windowMenu'}]));
  else Menu.setApplicationMenu(null);
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
