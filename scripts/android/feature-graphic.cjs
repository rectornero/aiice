// Play Store feature graphic (1024x500 PNG): the playmat, a fan of card art and the wordmark.
// Usage: node scripts/android/feature-graphic.cjs [out.png]   (default store/android/feature-graphic.png)
// The pictures are the app's own GPT Images art; only the wordmark is set in type (Oxanium).
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const root = path.resolve(__dirname, '../..')
const out = path.resolve(process.argv[2] || path.join(root, 'store/android/feature-graphic.png'))
const MIME = { woff2: 'font/woff2', webp: 'image/webp', png: 'image/png' }
// inline everything as data: URLs (a page set from a string can't load file:// URLs)
const file = (p) => `data:${MIME[p.split('.').pop()]};base64,` + fs.readFileSync(path.join(root, p)).toString('base64')
const cards = (process.env.FG_CARDS || 'sofa008,sofa002,sofa114,sofa005,sofa012').split(',')
const html = `<!doctype html><html><head><style>
@font-face { font-family: Oxanium; src: url('${file('src/assets/fonts/Oxanium.woff2')}') format('woff2'); font-weight: 200 800; }
@font-face { font-family: Nunito; src: url('${file('src/assets/fonts/Nunito.woff2')}') format('woff2'); font-weight: 200 1000; }
html, body { margin: 0; width: 1024px; height: 500px; overflow: hidden; background: #140f24; }
.bg { position: absolute; inset: 0; background: url('${file('src/assets/ui/playmat-wide.webp')}') center / cover; }
.glow { position: absolute; inset: 0; background: radial-gradient(ellipse 420px 300px at 300px 250px, rgba(242,199,92,.18), transparent 70%), linear-gradient(90deg, rgba(20,15,36,.0) 40%, rgba(20,15,36,.55)); }
.title { position: absolute; left: 70px; top: 140px; width: 470px; text-align: center; }
.t1 { font: 800 30px/1 Oxanium; letter-spacing: .5em; padding-left: .5em; color: #f6e7bd; }
.t2 { font: 800 92px/1 Oxanium; letter-spacing: .06em; margin-top: 6px; background: linear-gradient(#fbe3a0, #c8922f); -webkit-background-clip: text; color: transparent; filter: drop-shadow(0 4px 10px rgba(0,0,0,.6)); }
.tag { font: 600 21px/1.3 Nunito; color: #e6dcfa; margin-top: 18px; letter-spacing: .04em; }
.fan { position: absolute; left: 565px; top: 60px; width: 380px; height: 400px; }
.card { position: absolute; left: 120px; top: 40px; width: 160px; height: 240px; border-radius: 14px; border: 4px solid #e3b955;
  background: center / cover; box-shadow: 0 14px 30px rgba(0,0,0,.6); transform-origin: 50% 120%; }
</style></head><body><div class="bg"></div><div class="glow"></div>
<div class="title"><div class="t1">CONTRARY</div><div class="t2">CARDS</div><div class="tag">Reach their Essence. Dream their Heart.</div></div>
<div class="fan">${cards.map((c, i) => `<div class="card" style="background-image:url('${file('src/assets/art/' + c + '.webp')}');transform:translateX(${(i - 2) * 34}px) rotate(${(i - 2) * 12}deg) translateY(${Math.abs(i - 2) * 12}px);z-index:${10 - Math.abs(i - 2)}"></div>`).join('')}</div>
</body></html>`
;(async () => {
  fs.mkdirSync(path.dirname(out), { recursive: true })
  const b = await chromium.launch()
  const p = await b.newPage({ viewport: { width: 1024, height: 500 }, deviceScaleFactor: 1 })
  await p.setContent(html, { waitUntil: 'load' })
  await p.evaluate(() => document.fonts.ready)
  await p.waitForTimeout(300)
  await p.screenshot({ path: out })
  await b.close()
  console.log('wrote', out)
})()
