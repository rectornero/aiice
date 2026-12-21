# Playing TZERØ TCG offline

Two ways, both built by `npm run build`:

1. **The site itself works offline** (installable web app). After one visit to https://tcg.tzero.live with a
   connection, the whole game is saved on the device; it then opens and plays with no network: vs the bot (easy,
   normal, hard), two players on one device, the tutorial, How to play, Rival Road, Dream Draft, Mirror and Wild
   matches, the deck builder and the card library. Chrome, Edge and Android also offer **Install the app** (a button
   in the menu, or the browser's own install icon); iPhone and iPad: Share → Add to Home Screen.
2. **One HTML file**: the menu link "Play offline: download the game as one file" saves `tzero-tcg-offline.html`
   (about 5.5 MB, all card art inside). It opens from disk in any browser with no network. It has no sound (browsers
   don't let a file read the sound files) and no online play.

Online matches need a connection. While offline, the menu shows "● Offline" and the Play online screen says
"You're offline — online matches need a connection" with its buttons off; a room already open reconnects by itself
when the connection comes back (`src/net/transport.ts`).

## How the caching works

| Piece | Where |
| --- | --- |
| Service worker template | `src/offline/sw.template.js` |
| Precache list + version, written to `dist/sw.js` after each build | `offlinePlugin()` in `vite.config.ts` |
| Registration, online state, install prompt, update toast | `src/offline/pwa.ts`, `src/offline/OfflineUI.tsx` |
| Manifest and icons (cropped from the card back by `npm run icons`) | `public/manifest.webmanifest`, `public/icons/` |
| Headers (`sw.js` and the manifest `no-cache`, `/assets/*` immutable, the HTML file as a download) | `public/_headers` |
| One-file build copied to `dist/tzero-tcg-offline.html` | `vite build --mode single` + `scripts/offline-file.mjs` |

- **Precache**: after `vite build`, the plugin lists every file in `dist/` (scripts, styles, fonts, card art, effect
  pictures, `public/audio`, icons, the manifest and the page as `/`), except `sw.js`, `_headers` and the one-file
  copy. Files under `/assets/` carry Vite's content hash in their name; every other file gets a revision (a hash of
  its bytes). The cache name is `tzero-tcg-<hash of all of it>`, so any change to any file makes a new version.
  Today: 109 files, 6.8 MB.
- **Install**: the new version's files go into a new cache, 6 downloads at a time. Files an older cache already holds
  with the same name and revision are copied from it, so an update downloads only what changed.
- **Fetch**: the page (any navigation) is network-first, falling back to the cached page when offline or after 4
  seconds. Precached files are cache-first. `/api/*` (the online relay) is never touched.
- **Updates**: the browser checks `sw.js` itself on each visit (it is served `no-cache`; nothing in the app polls).
  The first version takes over at once; a later one waits and the app shows **Update ready · Reload**, so a match in
  progress is never swapped out. Reload activates it, and old caches are deleted.
- **Not registered** in `npm run dev` or in the single-file build (`import.meta.env.PROD && MODE !== 'single'`).

Static files on Cloudflare are served without running the Worker, so none of this costs Worker requests.

## Scripts

```sh
npm run build        # web build (dist/, with sw.js) + one-file build copied to dist/tzero-tcg-offline.html (~6 s)
npm run build:web    # the web build only
npm run build:single # the one-file build only, in dist-single/index.html
npm run icons        # remake public/icons/ from the card back (Python + Pillow)
```

## Checking it

`node cloudflare/check.mjs <site>` (run after every Cloudflare deploy) checks that `sw.js` is served with
`Cache-Control: no-cache`, the manifest loads and the one-file copy exists. The offline test used for this feature
(Playwright against `npm run build && npx wrangler dev`): load the site, wait for the service worker to take over,
switch the browser offline, reload, see the menu and fonts, see the Play online screen refuse with the offline note,
and play a vs-bot match to its end with no request leaving the site. A second run changed `sw.js` and saw
"Update ready", then Reload left only the new cache.
