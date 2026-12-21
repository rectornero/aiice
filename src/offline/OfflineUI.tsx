// The app's offline bits (docs/offline.md): a status row for the menu and the "Update ready" toast.
import { applyUpdate, promptInstall, usePwa } from './pwa'
import './offline.css'

/** The single-file copy exists only on the built site (npm run build puts it in dist/). */
const hasOfflineFile = import.meta.env.PROD && import.meta.env.MODE !== 'single'

/** One small row for the main menu: offline state, Install, and the one-file download. */
export function OfflineMenu() {
  const pwa = usePwa()
  return (
    <div className="offline-row row gap wrap small" aria-live="polite">
      {!pwa.online ? (
        <span className="offline-chip off" title="Online matches need a connection">● Offline: bot, two players, tutorial and modes all work</span>
      ) : pwa.offlineReady ? (
        <span className="offline-chip ok" title="Everything is saved on this device; the game opens with no connection">✓ Ready to play offline</span>
      ) : null}
      {pwa.canInstall && !pwa.installed && (
        <button className="btn small" onClick={() => void promptInstall()}>Install the app</button>
      )}
      {hasOfflineFile && pwa.online && (
        <a className="offline-dl muted" href="/tzero-tcg-offline.html" download="tzero-tcg-offline.html" title="One HTML file you can open with no internet (no sound, no online play)">
          Play offline: download the game as one file
        </a>
      )}
    </div>
  )
}

/** Shown on every screen when a new version has been downloaded. Reloading is the player's choice, so a match in
 *  progress is never swapped out. */
export function UpdateToast() {
  const { updateReady } = usePwa()
  if (!updateReady) return null
  return (
    <div className="update-toast" role="status">
      <span>Update ready</span>
      <button className="btn primary small" onClick={applyUpdate}>Reload</button>
    </div>
  )
}
