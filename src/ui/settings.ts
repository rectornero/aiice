// Per-viewer settings kept in this browser. Storage can throw or come back empty, so every access is wrapped.

const AUTO_KEY = 'ai-ice.si.autoAdvance'

/** Big calls and fight results wait for a tap on Continue unless auto-advance is on (Nero: "Sometimes I want to read"). */
export function loadAutoAdvance(): boolean {
  try {
    return localStorage.getItem(AUTO_KEY) === '1'
  } catch {
    return false
  }
}

export function saveAutoAdvance(on: boolean) {
  try { localStorage.setItem(AUTO_KEY, on ? '1' : '0') } catch { /* per-viewer convenience only */ }
}

const FX_KEY = 'ai-ice.si.fx'
/** Table animations (attacks, Chapter 3s, direct attacks, the Heart): full, short (about half as long) or off.
 *  prefers-reduced-motion always turns them off. */
export type FxLevel = 'full' | 'short' | 'off'

export function loadFxLevel(): FxLevel {
  try {
    const v = localStorage.getItem(FX_KEY)
    return v === 'short' || v === 'off' ? v : 'full'
  } catch {
    return 'full'
  }
}

export function saveFxLevel(level: FxLevel) {
  try { localStorage.setItem(FX_KEY, level) } catch { /* per-viewer convenience only */ }
}
