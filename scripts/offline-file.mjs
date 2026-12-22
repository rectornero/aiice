// Copies the single-file build (dist-single/index.html, made by `vite build --mode single`) into the site as
// dist/tzero-tcg-offline.html: "Play offline: download the game as one file". Run by `npm run build`.
import { copyFileSync, existsSync, statSync } from 'node:fs'

const from = 'dist-single/index.html'
const to = 'dist/tzero-tcg-offline.html'
if (!existsSync('dist/index.html')) {
  console.error('offline-file: run the normal build first (dist/index.html is missing)')
  process.exit(1)
}
copyFileSync(from, to)
console.log(`offline-file: ${to} (${(statSync(to).size / 1048576).toFixed(1)} MB)`)
