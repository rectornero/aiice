// Checks a published TZERØ TCG from outside: node cloudflare/check.mjs https://tcg.tzero.live
// The page and its scripts load, the relay refuses a plain request, and two bot clients finish an online match
// through the live relay (src/net/relay-live.test.ts). Exits 1 on any failure.
import { execFileSync } from 'node:child_process'

const site = (process.argv[2] || '').replace(/\/$/, '')
if (!site) {
  console.error('usage: node cloudflare/check.mjs <site url>')
  process.exit(2)
}
let failed = 0
const check = (ok, what) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`)
  if (!ok) failed++
}

const home = await fetch(site + '/')
const html = await home.text()
check(home.ok && html.includes('<div id="root">'), `GET / → ${home.status}`)
const script = html.match(/src="(\/assets\/[^"]+\.js)"/)?.[1]
if (script) {
  const js = await fetch(site + script)
  check(js.ok, `GET ${script} → ${js.status}`)
} else check(false, 'app script tag found')
// offline play (docs/offline.md): the service worker must never be cached by the browser's HTTP cache
const sw = await fetch(site + '/sw.js')
const swText = await sw.text()
check(sw.ok && /no-cache/.test(sw.headers.get('cache-control') ?? '') && swText.includes('const PRECACHE'), `GET /sw.js → ${sw.status}, Cache-Control: ${sw.headers.get('cache-control')}`)
const manifest = await fetch(site + '/manifest.webmanifest')
check(manifest.ok && (await manifest.json()).name === 'TZERØ TCG', `GET /manifest.webmanifest → ${manifest.status}`)
const single = await fetch(site + '/tzero-tcg-offline.html', { method: 'HEAD' })
check(single.ok, `HEAD /tzero-tcg-offline.html → ${single.status}`)
const relay = await fetch(site + '/api/relay?code=CHECK1&id=check')
check(relay.status === 426, `GET /api/relay without a WebSocket → ${relay.status} (want 426)`)
const missing = await fetch(site + '/api/nothing')
check(missing.status === 404, `GET /api/nothing → ${missing.status} (want 404)`)

try {
  execFileSync('npx', ['vitest', 'run', 'src/net/relay-live.test.ts'], {
    stdio: 'inherit',
    env: { ...process.env, RELAY_URL: site.replace(/^http/, 'ws') + '/api/relay' },
  })
  check(true, 'online bot match through the live relay')
} catch {
  check(false, 'online bot match through the live relay')
}
process.exit(failed ? 1 : 0)
