// Swap Meet Sprint desktop app (Windows, Linux, Steam Deck). One window showing
// the game, which is bundled as a single HTML page in game/index.html.
// Fully offline: the window refuses every link, new window and download.
//
// Saves: one JSON file, saves.json, in the app data folder
//   Windows  %APPDATA%\Swap Meet Sprint\saves.json   (point Steam Auto Cloud here)
// Steam: if steamworks.js is installed and the Steam client is running, the
// game unlocks achievements. Without Steam it runs the same, minus achievements.
// The Steam app id is read from steam_appid.txt next to the game while testing;
// a game started from the Steam client gets it from Steam.

const { app, BrowserWindow, ipcMain, clipboard, nativeImage, shell } = require('electron')
const path = require('node:path')
const fs = require('node:fs')

const SAVE_KEYS = ['sms.keepers.v1', 'desktop.windowed']
const BACKGROUND = '#2b1d3a'
let savePath = ''
let saves = {}
let steam = null
const unlocked = new Set()

function readSaves() {
  try {
    const parsed = JSON.parse(fs.readFileSync(savePath, 'utf8'))
    if (parsed && typeof parsed === 'object') {
      for (const k of SAVE_KEYS) if (typeof parsed[k] === 'string') saves[k] = parsed[k]
    }
  } catch {
    // first start, or an unreadable file: begin fresh
  }
}

function writeSaves() {
  try {
    fs.mkdirSync(path.dirname(savePath), { recursive: true })
    const tmp = `${savePath}.tmp`
    fs.writeFileSync(tmp, JSON.stringify(saves))
    fs.renameSync(tmp, savePath)
  } catch {
    // a full or read only disk must not crash the game
  }
}

function startSteam() {
  try {
    const steamworks = require('steamworks.js')
    steam = steamworks.init()
  } catch {
    steam = null // not installed, Steam not running, or no app id yet
  }
}

function createWindow() {
  const windowed = saves['desktop.windowed'] === '1'
  const win = new BrowserWindow({
    width: 1280,
    height: 720,
    minWidth: 640,
    minHeight: 360,
    fullscreen: !windowed,
    backgroundColor: BACKGROUND,
    autoHideMenuBar: true,
    show: false,
    title: 'Swap Meet Sprint',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: true,
    },
  })
  win.setMenu(null)
  win.once('ready-to-show', () => win.show())
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  win.webContents.on('will-navigate', (e) => e.preventDefault())
  win.webContents.session.on('will-download', (e) => e.preventDefault())
  // F11 or Alt+Enter switches between full screen and a window. The choice is kept.
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type !== 'keyDown') return
    if (input.key === 'F11' || (input.key === 'Enter' && input.alt)) {
      e.preventDefault()
      const full = !win.isFullScreen()
      win.setFullScreen(full)
      saves['desktop.windowed'] = full ? '0' : '1'
      writeSaves()
    }
  })
  void win.loadFile(path.join(__dirname, 'game', 'index.html'))
  return win
}

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.whenReady().then(() => {
    savePath = path.join(app.getPath('userData'), 'saves.json')
    readSaves()
    startSteam()

    ipcMain.on('sms-boot', (e) => {
      const keepers = saves['sms.keepers.v1']
      e.returnValue = { saves: typeof keepers === 'string' ? { 'sms.keepers.v1': keepers } : {} }
    })
    ipcMain.on('sms-save', (_e, key, value) => {
      if (!SAVE_KEYS.includes(key)) return
      if (value === null) delete saves[key]
      else if (typeof value === 'string' && value.length < 1_000_000) saves[key] = value
      writeSaves()
    })
    ipcMain.on('sms-achieve', (_e, id) => {
      if (typeof id !== 'string' || !/^[A-Z0-9_]{1,40}$/.test(id) || unlocked.has(id)) return
      unlocked.add(id)
      try {
        if (steam && !steam.achievement.isActivated(id)) steam.achievement.activate(id)
      } catch {
        // an id Steam does not know yet must not crash the game
      }
    })
    ipcMain.on('sms-copy', (e, text, imageDataUrl) => {
      try {
        const data = { text: String(text) }
        if (typeof imageDataUrl === 'string' && imageDataUrl.startsWith('data:image/png;base64,')) {
          data.image = nativeImage.createFromDataURL(imageDataUrl)
        }
        clipboard.write(data)
        e.returnValue = true
      } catch {
        e.returnValue = false
      }
    })
    ipcMain.on('sms-quit', () => app.quit())

    createWindow()
    app.on('second-instance', () => {
      const [win] = BrowserWindow.getAllWindows()
      if (win) {
        if (win.isMinimized()) win.restore()
        win.focus()
      }
    })
  })
  app.on('window-all-closed', () => app.quit())
  app.on('web-contents-created', (_e, contents) => {
    contents.on('will-attach-webview', (e) => e.preventDefault())
  })
  void shell // links are never opened; kept so a future support link has one place to go
}
