import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'
import { defineConfig, type Plugin, type ResolvedConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

/** Files in dist that the service worker must not precache. */
const NOT_PRECACHED = new Set(['sw.js', '_headers', '_redirects', '.assetsignore', 'tzero-tcg-offline.html'])

/** Offline play (docs/offline.md): links the web app manifest and icons into the page, and after the build writes
 *  dist/sw.js from src/offline/sw.template.js with the list of every built file (the precache) and a version made
 *  from their contents. Normal builds only: the dev server and the single-file build get no service worker. */
function offlinePlugin(): Plugin {
  let config: ResolvedConfig
  return {
    name: 'tzero-offline',
    apply: 'build',
    configResolved(c) {
      config = c
    },
    transformIndexHtml(html) {
      return html.replace(
        '<link rel="icon" href="data:," />',
        [
          '<link rel="icon" type="image/png" sizes="32x32" href="/icons/favicon-32.png" />',
          '<link rel="manifest" href="/manifest.webmanifest" />',
          '<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />',
          '<meta name="mobile-web-app-capable" content="yes" />',
          '<meta name="apple-mobile-web-app-capable" content="yes" />',
          '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />',
          '<meta name="apple-mobile-web-app-title" content="TZERØ" />',
        ].join('\n    '),
      )
    },
    closeBundle() {
      const out = resolve(config.root, config.build.outDir)
      const files: string[] = []
      const walk = (dir: string) => {
        for (const name of readdirSync(dir)) {
          const p = join(dir, name)
          if (statSync(p).isDirectory()) walk(p)
          else files.push(p)
        }
      }
      walk(out)
      const precache: Record<string, string | null> = {}
      const all = createHash('sha256')
      let bytes = 0
      for (const file of files.sort()) {
        const rel = relative(out, file).split(sep).join('/')
        if (NOT_PRECACHED.has(rel) || rel.endsWith('.map') || rel.split('/').some((part) => part.startsWith('.'))) continue
        const body = readFileSync(file)
        bytes += body.length
        const rev = createHash('sha256').update(body).digest('hex').slice(0, 12)
        all.update(rel + rev)
        // Vite names its assets after their content, so the name is the revision; everything else gets one
        precache[rel === 'index.html' ? '/' : '/' + rel] = rel.startsWith('assets/') ? null : rev
      }
      const version = all.digest('hex').slice(0, 12)
      const template = readFileSync(resolve(config.root, 'src/offline/sw.template.js'), 'utf8')
      const sw = template.replace("'__SW_VERSION__'", JSON.stringify(version)).replace('__SW_PRECACHE__', JSON.stringify(precache, null, 1))
      writeFileSync(join(out, 'sw.js'), sw)
      config.logger.info(`\n  service worker: sw.js ${version}, precaches ${Object.keys(precache).length} files (${(bytes / 1048576).toFixed(1)} MB)`)
    },
  }
}

// `--mode single` builds one self-contained index.html (the "download the game as one file" offline copy,
// copied to dist/tzero-tcg-offline.html by `npm run build`).
export default defineConfig(({ mode }) => ({
  plugins: mode === 'single' ? [react(), viteSingleFile()] : [react(), offlinePlugin()],
  build: mode === 'single' ? { outDir: 'dist-single', assetsInlineLimit: 100_000_000 } : {},
}))
