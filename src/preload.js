const { contextBridge, ipcRenderer } = require('electron');

const call = (channel) => (...args) => ipcRenderer.invoke(channel, ...args);

contextBridge.exposeInMainWorld('glass', {
  state: call('app:state'),
  getConfig: call('config:get'),
  setConfig: call('config:set'),
  addAccount: call('accounts:add'),
  removeAccount: call('accounts:remove'),
  fillAccounts: call('accounts:fill'),
  startDemo: call('demo:start'),
  stopDemo: call('demo:stop'),
  setSettings: call('settings:set'),
  labels: call('mail:labels'),
  list: call('mail:list'),
  cached: call('mail:cached'),
  thread: call('mail:thread'),
  modify: call('mail:modify'),
  modifyThread: call('mail:modifyThread'),
  trashThread: call('mail:trashThread'),
  untrashThread: call('mail:untrashThread'),
  send: call('mail:send'),
  saveAttachment: call('mail:saveAttachment'),
  unsubscribe: call('mail:unsubscribe'),
  snoozes: call('snooze:list'),
  snooze: call('snooze:add'),
  unsnooze: call('snooze:cancel'),
  setBadge: call('badge:set'),
  openExternal: call('shell:openExternal'),
  onNewMail: (fn) => ipcRenderer.on('mail:new', (_e, count) => fn(count)),
  onWinState: (fn) => ipcRenderer.on('win:state', (_e, s) => fn(s)),
  onCtxSearch: (fn) => ipcRenderer.on('ctx:search', (_e, q) => fn(q)),
  minimize: call('win:minimize'),
  toggleMax: call('win:toggleMax'),
  close: call('win:close'),
  resizeStart: call('win:resizeStart'),
  resizeMove: (edge, dx, dy) => ipcRenderer.send('win:resizeMove', { edge, dx, dy })
});
