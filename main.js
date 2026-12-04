const { app, BrowserWindow, Menu, shell, dialog, ipcMain } = require('electron');
const fs = require('fs');
const path = require('path');
const { autoUpdater } = require('electron-updater');

let win = null;
let manualCheck = false;
let downloaded = null, lastError = '', lastCheck = 0;
const logFile = () => path.join(app.getPath('userData'), 'update.log');
const log = m => { try { fs.appendFileSync(logFile(), new Date().toISOString() + ' ' + m + '\n'); } catch (e) {} };

function createWindow() {
  win = new BrowserWindow({
    width: 1500, height: 920, minWidth: 900, minHeight: 600,
    backgroundColor: '#05070c', title: 'Galaxy Forge', autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, preload: path.join(__dirname, 'preload.js') }
  });
  win.loadFile(path.join(__dirname, 'index.html'));
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
  win.on('closed', () => { win = null; });
}

function setupUpdater() {
  if (!app.isPackaged) return;
  autoUpdater.autoDownload = true;
  autoUpdater.logger = { info: m => log('info ' + m), warn: m => log('warn ' + m), error: m => log('error ' + m), debug: () => {} };
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.on('update-available', info => { if (manualCheck) dialog.showMessageBox(win, { message: `Version ${info.version} found — downloading it now.` }); });
  autoUpdater.on('update-not-available', () => { if (manualCheck) dialog.showMessageBox(win, { message: `You're on the latest version (${app.getVersion()}).` }); manualCheck = false; });
  autoUpdater.on('error', e => { lastError = String(e && e.message || e); log('error ' + lastError); if (manualCheck) dialog.showErrorBox('Update check failed', String(e && e.message || e)); manualCheck = false; });
  autoUpdater.on('update-downloaded', info => {
    manualCheck = false; downloaded = info.version;
    dialog.showMessageBox(win, { type: 'info', buttons: ['Restart now', 'Later'], defaultId: 0, cancelId: 1, title: 'Update ready',
      message: `Galaxy Forge ${info.version} has been downloaded.`, detail: 'Restart to install it. If you choose Later it installs next time you close the app.' })
      .then(r => { if (r.response === 0) autoUpdater.quitAndInstall(true, true); });
  });
  const check = () => { lastCheck = Date.now(); return autoUpdater.checkForUpdates().catch(e => log('check failed ' + e)); };
  check();
  app.on('browser-window-focus', () => { if (Date.now() - lastCheck > 30 * 60 * 1000) check(); });
  setInterval(check, 4 * 60 * 60 * 1000);
}

function buildMenu() {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'File', submenu: [{ role: 'reload' }, { role: 'quit' }] },
    { label: 'View', submenu: [{ role: 'togglefullscreen' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { role: 'resetZoom' }, { role: 'toggleDevTools' }] },
    { label: 'Help', submenu: [
      { label: 'Check for updates…', click: () => { if (!app.isPackaged) return dialog.showMessageBox(win, { message: 'Updates only work in the installed app.' }); manualCheck = true; autoUpdater.checkForUpdates().catch(() => {}); } },
      { label: 'Project page', click: () => shell.openExternal('https://github.com/bogey2711-web/galaxy-forge') },
      { type: 'separator' }, { label: `Version ${app.getVersion()}`, enabled: false }
    ] }
  ]));
}

ipcMain.handle('app-info', () => ({ version: app.getVersion(), packaged: app.isPackaged, downloaded, lastError, log: logFile() }));
ipcMain.handle('update-check', async () => {
  if (!app.isPackaged) return { status: 'dev' };
  try { lastError = ''; const r = await autoUpdater.checkForUpdates(); const v = r && r.updateInfo && r.updateInfo.version; return { status: downloaded ? 'ready' : (v && v !== app.getVersion() ? 'available' : 'none'), version: v || app.getVersion() }; }
  catch (e) { lastError = String(e && e.message || e); log('manual check failed ' + lastError); return { status: 'error', message: lastError }; }
});
ipcMain.handle('update-install', () => { if (downloaded) autoUpdater.quitAndInstall(true, true); return !!downloaded; });
ipcMain.handle('open-latest', () => shell.openExternal('https://github.com/bogey2711-web/galaxy-forge/releases/latest'));
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => { buildMenu(); createWindow(); setupUpdater(); });
  app.on('window-all-closed', () => app.quit());
}
