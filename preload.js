const { contextBridge, ipcRenderer: ipc } = require('electron');
contextBridge.exposeInMainWorld('api', {
  on: (name, fn) => ipc.on(name, (_, data) => fn(data)),
  send: (name, data) => ipc.send(name, data),
  get: () => ipc.invoke('get'),
  folder: () => ipc.invoke('folder'),
  add: hindi => ipc.invoke('add', hindi),
  catalog: () => ipc.invoke('catalog')
});
