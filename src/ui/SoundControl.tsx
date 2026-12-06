import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { sound } from '../audio/sound'

/** The sound button: tap to open mute and the Music and Effects volumes. Settings stay in this browser. */
export function SoundControl({ className = '' }: { className?: string }) {
  const st = useSyncExternalStore(sound.subscribe, sound.snapshot)
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const close = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('pointerdown', close)
    window.addEventListener('keydown', esc)
    return () => { window.removeEventListener('pointerdown', close); window.removeEventListener('keydown', esc) }
  }, [open])
  const silent = st.muted || (st.music === 0 && st.sfx === 0)
  return (
    <div className={`sound-ctl ${className}`} ref={box}>
      <button type="button" className={`btn icon ${silent ? 'muted-on' : ''}`} aria-label="Sound" aria-expanded={open} title="Sound and music" onClick={() => setOpen(!open)}>
        ♪
      </button>
      {open && (
        <div className="sound-pop" role="dialog" aria-label="Sound">
          <label className="sound-row">
            <input type="checkbox" checked={!st.muted} onChange={(e) => sound.set({ muted: !e.target.checked })} />
            <span>Sound on</span>
          </label>
          <label className="sound-row">
            <span>Music</span>
            <input type="range" min={0} max={100} value={Math.round(st.music * 100)} disabled={st.muted}
              onChange={(e) => sound.set({ music: Number(e.target.value) / 100 })} />
          </label>
          <label className="sound-row">
            <span>Effects</span>
            <input type="range" min={0} max={100} value={Math.round(st.sfx * 100)} disabled={st.muted}
              onChange={(e) => sound.set({ sfx: Number(e.target.value) / 100 })} />
          </label>
          <div className="muted small">Music and sounds from Contrary Quest: Starchasers.</div>
        </div>
      )}
    </div>
  )
}
