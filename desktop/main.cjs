'use strict';
const { app, BrowserWindow, session, Menu } = require('electron');
const path = require('node:path');
const musicFolder = require('./music-folder.cjs');
musicFolder.registerScheme();
const { pathToFileURL } = require('node:url');
let win;
const smoke = process.argv.includes('--smoke-test');
if (smoke) setTimeout(() => { console.error('Smoke test timed out'); app.exit(1); }, 30000).unref();
const player = path.join(__dirname, 'player.html');
const playerURL = pathToFileURL(player).href;
app.setName('Pocket Player');
function createWindow() {
  win = new BrowserWindow({
    show: !smoke, title: 'Pocket Player', width: 1180, height: 760,
    minWidth: 650, minHeight: 500, backgroundColor: '#edf2eb',
    autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), nodeIntegration: false, contextIsolation: true, sandbox: true, webSecurity: true, spellcheck: false }
  });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (event, url) => { if (url !== playerURL) event.preventDefault(); });
  win.webContents.on('will-attach-webview', event => event.preventDefault());
  win.on('closed', () => { win = null; });
  win.webContents.on('render-process-gone', (_event, details) => { console.error(details); if (smoke) app.exit(1); });
  const errors = [];
  win.webContents.on('console-message', (_event, details) => { if (details && typeof details === 'object' && details.level === 'error') errors.push(details.message); });
  win.loadFile(player).then(async () => {
    if (!smoke) return;
    const ok = await win.webContents.executeJavaScript("document.title.includes('Pocket Player') && typeof MusicLibrary === 'object' && typeof MusicMetadata === 'object' && typeof MusicCollections === 'object' && typeof createMusicPlayer === 'function' && !!document.getElementById('open-folder') && !!document.getElementById('appearance-mode') && document.getElementById('content').textContent.includes('Choose a music folder')");
    console.log('Player startup smoke test:', ok ? 'passed' : 'failed');
    if (errors.length) console.error(errors.join('\n'));
    app.exit(ok && !errors.length ? 0 : 1);
  }).catch(err => { console.error('Could not load player:', err); if (smoke) app.exit(1); });
}
app.whenReady().then(() => {
  musicFolder.install(() => win, playerURL, smoke);
  session.defaultSession.webRequest.onBeforeRequest({ urls: ['http://*/*','https://*/*','ws://*/*','wss://*/*'] }, (_details, callback) => callback({ cancel: true }));
  session.defaultSession.setPermissionRequestHandler((_wc, _permission, callback) => callback(false));
  session.defaultSession.setPermissionCheckHandler(() => false);
  if (process.platform === 'darwin') Menu.setApplicationMenu(Menu.buildFromTemplate([{role:'appMenu'},{role:'editMenu'},{role:'windowMenu'}]));
  else Menu.setApplicationMenu(null);
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
