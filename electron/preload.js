const { contextBridge } = require('electron');

// Expose a clean, secure API to the renderer process
contextBridge.exposeInMainWorld('electronAPI', {
  platform: process.platform,
});
