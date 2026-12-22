// Offline play in the browser (docs/offline.md): registers the service worker (dist/sw.js, built by vite.config.ts)
// and tells the UI whether the game is cached for offline play, whether a new version is waiting, whether the
// browser is online, and whether it offers "install as an app". No polling: the browser checks for a new sw.js on
// its own (on each visit, at most once a day otherwise), and online/offline come from browser events.
import { useSyncExternalStore } from 'react'

export type PwaState = {
  /** the game is fully cached: it will open and play with no connection */
  offlineReady: boolean
  /** a new version is downloaded and waits for a reload */
  updateReady: boolean
  /** the browser offers "install as an app" (Chrome, Edge, Android) */
  canInstall: boolean
  /** the app runs installed (standalone window) */
  installed: boolean
  online: boolean
}

/** Service workers only in the real build: not in `npm run dev`, not in the single-file build (file://). */
export const swEnabled = import.meta.env.PROD && import.meta.env.MODE !== 'single' && typeof navigator !== 'undefined' && 'serviceWorker' in navigator

type InstallEvent = Event & { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> }

let state: PwaState = {
  offlineReady: false,
  updateReady: false,
  canInstall: false,
  installed: typeof matchMedia !== 'undefined' && matchMedia('(display-mode: standalone)').matches,
  online: typeof navigator === 'undefined' ? true : navigator.onLine !== false,
}
const subs = new Set<() => void>()
const set = (patch: Partial<PwaState>) => {
  state = { ...state, ...patch }
  subs.forEach((f) => f())
}
const subscribe = (f: () => void) => {
  subs.add(f)
  return () => void subs.delete(f)
}

let waiting: ServiceWorker | null = null
let installEvent: InstallEvent | null = null
let installed = false

export function usePwa(): PwaState {
  return useSyncExternalStore(subscribe, () => state, () => state)
}

/** Is the browser online right now? (also in dev and in the single-file build) */
export function useOnline(): boolean {
  return usePwa().online
}

/** Takes the waiting version and reloads the page once it is in charge. */
export function applyUpdate() {
  if (!waiting) return location.reload()
  navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true })
  waiting.postMessage('SKIP_WAITING')
}

export async function promptInstall() {
  const e = installEvent
  if (!e) return
  installEvent = null
  set({ canInstall: false })
  await e.prompt().catch(() => {})
}

/** Called once from main.tsx. */
export function installPwa() {
  if (installed || typeof window === 'undefined') return
  installed = true
  window.addEventListener('online', () => set({ online: true }))
  window.addEventListener('offline', () => set({ online: false }))
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    installEvent = e as InstallEvent
    set({ canInstall: true })
  })
  window.addEventListener('appinstalled', () => set({ canInstall: false, installed: true }))
  if (!swEnabled) return

  const watch = (reg: ServiceWorkerRegistration) => {
    const check = () => {
      // a worker that waits while another one controls the page is an update
      if (reg.waiting && navigator.serviceWorker.controller) {
        waiting = reg.waiting
        set({ updateReady: true })
      }
      if (reg.active) set({ offlineReady: true })
    }
    reg.addEventListener('updatefound', () => {
      const w = reg.installing
      w?.addEventListener('statechange', check)
    })
    check()
  }
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then(watch)
      .catch(() => {
        /* no offline cache this time (private window, blocked storage): the game still works online */
      })
  })
}
