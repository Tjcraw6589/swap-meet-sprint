// The bridge between the game page and the desktop app. The page only ever
// sees these five things.
const { contextBridge, ipcRenderer } = require('electron')

const boot = ipcRenderer.sendSync('sms-boot') || { saves: {} }

contextBridge.exposeInMainWorld('__SMS_DESKTOP__', {
  saves: boot.saves || {},
  save: (key, value) => ipcRenderer.send('sms-save', key, value),
  quit: () => ipcRenderer.send('sms-quit'),
  achieve: (id) => ipcRenderer.send('sms-achieve', id),
  copy: (text, imageDataUrl) => ipcRenderer.sendSync('sms-copy', text, imageDataUrl) === true,
})
