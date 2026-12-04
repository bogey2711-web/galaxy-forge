const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('galaxyApp', {
  info: () => ipcRenderer.invoke('app-info'),
  checkUpdate: () => ipcRenderer.invoke('update-check'),
  installUpdate: () => ipcRenderer.invoke('update-install'),
  openLatest: () => ipcRenderer.invoke('open-latest')
});
