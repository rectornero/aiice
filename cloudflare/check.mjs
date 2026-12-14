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

// A fresh deploy takes a few seconds to reach every edge: the first GET / gave a 500 (custom domain attaching) and
// a new script gave a 404 (old page still cached). Retry the page + script pair for up to a minute before failing.
let home, html, script, js
for (let attempt = 1; attempt <= 7; attempt++) {
  home = await fetch(site + '/', { cache: 'no-store' })
  html = await home.text()
  script = html.match(/src="(\/assets\/[^"]+\.js)"/)?.[1]
  js = script ? await fetch(site + script, { cache: 'no-store' }) : undefined
  if (home.ok && html.includes('<div id="root">') && js?.ok) break
  if (attempt < 7) {
    console.log(`wait GET / → ${home.status}, script ${script ?? 'none'} → ${js?.status ?? '-'}; retry in 10 s`)
    await new Promise((r) => setTimeout(r, 10_000))
  }
}
check(home.ok && html.includes('<div id="root">'), `GET / → ${home.status}`)
if (script) check(js.ok, `GET ${script} → ${js.status}`)
else check(false, 'app script tag found')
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
