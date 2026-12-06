// Play Store phone screenshots (1080x1920) of the built Android web app.
// Usage: npm run build:android && npx vite preview --outDir dist-android --port 4173 &
//        node scripts/android/store-shots.cjs [outDir]   (default store/android/screenshots)
// Retake them whenever the look changes (for example after the Starchasers art restyle).
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const out = path.resolve(process.argv[2] || 'store/android/screenshots')
const base = process.env.SHOTS_URL || 'http://localhost:4173/'
fs.mkdirSync(out, { recursive: true })
;(async () => {
  const b = await chromium.launch()
  const ctx = await b.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true })
  const p = await ctx.newPage()
  const shot = async (name, url, then) => {
    await p.goto(base + url)
    await p.waitForTimeout(1500)
    if (then) await then()
    await p.screenshot({ path: path.join(out, name + '.png') })
    console.log('wrote', name)
  }
  await shot('1-menu', '')
  await shot('2-table', '?demo=5&seed=7')
  await shot('3-card', '?demo=5&seed=7', async () => {
    const hand = p.locator('.hand button, .hand [role=button], .hand .card-wrap').first()
    await hand.scrollIntoViewIfNeeded().catch(() => {})
    await hand.click().catch(() => {})
    await p.waitForTimeout(800)
  })
  await shot('4-library', '', async () => {
    await p.getByRole('button', { name: 'Card library' }).click()
    await p.waitForTimeout(800)
    await p.evaluate(() => window.scrollTo(0, 260))
    await p.waitForTimeout(400)
  })
  await shot('5-victory', '?demo=8&seed=3')
  await b.close()
})()
