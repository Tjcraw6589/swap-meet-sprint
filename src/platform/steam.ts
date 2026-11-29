// The Steam target: the game runs inside the desktop app in `desktop/`, which
// hands over a small bridge in window.__SMS_DESKTOP__ before the page loads.
// * saves live in one file in the user's app data folder (Steam Cloud can sync it)
// * achievements go to Steam when the Steam client is running
// * share copies the score text and the card image to the clipboard
// No ads, ever: this is the paid version. Opened in a plain browser it falls
// back to browser storage so the build can be previewed.

import type { Platform, PlatformStorage } from './types.ts'
import { localStorageStorage, shareWithBrowser, onVisibility } from './web.ts'

interface DesktopBridge {
  saves?: Record<string, string>
  save(key: string, value: string | null): void
  quit(): void
  achieve(id: string): void
  copy(text: string, imageDataUrl: string | null): boolean
}

function bridge(): DesktopBridge | null {
  return (window as unknown as { __SMS_DESKTOP__?: DesktopBridge }).__SMS_DESKTOP__ ?? null
}

const memory = new Map<string, string>(Object.entries(bridge()?.saves ?? {}))

const fileStorage: PlatformStorage = {
  get: (key) => (bridge() ? memory.get(key) ?? null : localStorageStorage.get(key)),
  set(key, value) {
    const b = bridge()
    if (!b) return localStorageStorage.set(key, value)
    memory.set(key, value)
    b.save(key, value)
  },
  remove(key) {
    const b = bridge()
    if (!b) return localStorageStorage.remove(key)
    memory.delete(key)
    b.save(key, null)
  },
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result))
    r.onerror = () => reject(r.error)
    r.readAsDataURL(blob)
  })
}

export const steamPlatform: Platform = {
  name: 'steam',
  adsEnabled: false,
  ads: {
    canShowRewarded: () => false,
    showRewarded: (_placement, _onReward, onDone) => onDone?.(),
    showBreak: (onDone) => onDone(),
  },
  storage: fileStorage,
  share: {
    async share(text, image) {
      const b = bridge()
      if (!b) return shareWithBrowser(text)
      const dataUrl = image ? await blobToDataUrl(image).catch(() => null) : null
      return b.copy(text, dataUrl)
    },
  },
  haptics: { tap: () => {} },
  lifecycle: {
    ready: () => {},
    gameplayStart: () => {},
    gameplayStop: () => {},
    onVisibility,
    ...(bridge() ? { quit: () => bridge()?.quit() } : {}),
    achieve: (id) => bridge()?.achieve(id),
  },
}
