const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktop', {
  platform: process.platform,
  openDialog: () => ipcRenderer.invoke('open-dialog'),
  save: (filename, data, kind) => ipcRenderer.invoke('save-file', { filename, data, kind }),
  reveal: p => ipcRenderer.invoke('reveal', p),
  onOpen: cb => ipcRenderer.on('open-file', (_e, f) => cb(f)),
  onMenu: cb => ipcRenderer.on('menu', (_e, cmd) => cb(cmd))
});
