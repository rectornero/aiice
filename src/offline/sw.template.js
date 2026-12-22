// TZERØ TCG service worker: makes the whole game playable offline. See docs/offline.md.
// This is a template: the Vite plugin in vite.config.ts (offlinePlugin) fills in VERSION and PRECACHE at build time
// and writes the result to dist/sw.js. It is never registered in `npm run dev` or in the single-file build.
//
// - install: every file of the build (scripts, styles, fonts, card art, sounds, icons, the page) goes into one cache
//   named after the build. Files that an older cache already holds with the same revision are copied, not downloaded.
// - fetch: the page is network-first (falls back to the cached page when offline or after 4 s); every precached file
//   is cache-first. /api/* (the online relay) is never touched.
// - activate: caches of older builds are deleted. A new build waits until the page asks it to take over
//   ("Update ready — reload" in the app), so a running match is never swapped under the player.
/* eslint-disable no-restricted-globals */

const VERSION = '__SW_VERSION__'
/** path → revision (null when the name already carries a content hash, like /assets/*) */
const PRECACHE = /** @type {Record<string, string | null>} */ (__SW_PRECACHE__)
const PREFIX = 'tzero-tcg-'
const CACHE = PREFIX + VERSION
const PAGE = '/'
const PAGE_TIMEOUT_MS = 4000

const keyFor = (path) => (PRECACHE[path] ? `${path}?__rev=${PRECACHE[path]}` : path)

async function fromOlderCache(key) {
  for (const name of await caches.keys()) {
    if (!name.startsWith(PREFIX) || name === CACHE) continue
    const hit = await (await caches.open(name)).match(key)
    if (hit) return hit
  }
  return null
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE)
      const paths = Object.keys(PRECACHE)
      let next = 0
      // a few downloads at a time: fast, but kind to slow phones
      const worker = async () => {
        while (next < paths.length) {
          const path = paths[next++]
          const key = keyFor(path)
          if (await cache.match(key)) continue
          const old = await fromOlderCache(key)
          if (old) {
            await cache.put(key, old)
            continue
          }
          const res = await fetch(new Request(path, { cache: 'reload', credentials: 'same-origin' }))
          if (!res.ok) throw new Error(`precache ${path}: ${res.status}`)
          // a redirected response can't answer a navigation, so store a clean copy
          await cache.put(key, res.redirected ? new Response(await res.blob(), { headers: res.headers }) : res)
        }
      }
      await Promise.all(Array.from({ length: 6 }, worker))
      // the first install takes over at once (there is no older version to protect)
      if (!self.registration.active) await self.skipWaiting()
    })(),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) if (name.startsWith(PREFIX) && name !== CACHE) await caches.delete(name)
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting()
  else if (event.data === 'VERSION') event.source?.postMessage({ type: 'VERSION', version: VERSION, files: Object.keys(PRECACHE).length })
})

async function page(request) {
  const cache = await caches.open(CACHE)
  const network = fetch(request).then((res) => {
    if (!res.ok && res.status >= 500) throw new Error(String(res.status))
    return res
  })
  const timeout = new Promise((resolve) => setTimeout(resolve, PAGE_TIMEOUT_MS, null))
  try {
    const res = await Promise.race([network, timeout])
    if (res) return res
  } catch {
    /* offline: fall through to the cached page */
  }
  const cached = await cache.match(keyFor(PAGE))
  if (cached) return cached
  return network // nothing cached yet: let the browser show its own error
}

async function precached(path, request) {
  const cache = await caches.open(CACHE)
  const hit = await cache.match(keyFor(path))
  if (hit) return hit
  const res = await fetch(request)
  if (res.ok) await cache.put(keyFor(path), res.clone())
  return res
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return
  if (request.mode === 'navigate') {
    // the downloadable single-file build is a file to save, not the app
    if (url.pathname === '/tzero-tcg-offline.html') return
    event.respondWith(page(request))
    return
  }
  if (url.pathname in PRECACHE && !url.search) {
    event.respondWith(precached(url.pathname, request))
    return
  }
  // anything else (not part of this build): network, then whatever an older visit cached
  event.respondWith(fetch(request).catch(async () => (await caches.match(request)) ?? Response.error()))
})
