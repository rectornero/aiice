// Ice-white palette trial: ?palette=glacier|aurora|ember (kept in localStorage), ?palette=night resets.
const KEY = 'tzero-palette'
const OPTIONS = ['glacier', 'aurora', 'ember']
export function applyPalette() {
  try {
    const q = new URLSearchParams(location.search).get('palette')
    if (q) localStorage.setItem(KEY, q)
    const p = q ?? localStorage.getItem(KEY)
    if (p && OPTIONS.includes(p)) document.documentElement.dataset.palette = p
  } catch { /* storage blocked: keep the live look */ }
}
