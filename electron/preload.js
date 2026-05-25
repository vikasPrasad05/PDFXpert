const { contextBridge, ipcRenderer } = require('electron');

// Expose a clean, secure API to the renderer process
contextBridge.exposeInMainWorld('electronAPI', {
  platform: process.platform,
  // You can extend this with standard desktop features
  selectFolder: () => ipcRenderer.invoke('dialog:selectFolder'),
  openFileInFolder: (path) => ipcRenderer.send('system:openFile', path),
});
