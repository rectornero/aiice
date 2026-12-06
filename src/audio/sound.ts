// Music and sound effects for the table (Web Audio). Files live in public/audio/ (built by scripts/audio/build.sh from
// Starchasers' own music and sounds plus our card sounds). Nothing loads until the first tap or key press (browsers
// block audio before that), music loads only when it is about to play, and everything pauses while the tab is hidden.

export type Sfx =
  | 'click' | 'turn' | 'card_draw' | 'card_play' | 'card_flip' | 'chant_1' | 'chant_2' | 'chant_3'
  | 'fight' | 'mark_heart' | 'mark_eclipse' | 'mark_surge' | 'mark_shield' | 'fight_win' | 'told' | 'tie' | 'dare'
  | 'essence' | 'value' | 'heart' | 'awaken' | 'victory' | 'defeat'
export type Track = 'menu' | 'table' | 'tense'

/** Mix level of each sound (0..1) before the Effects slider: quiet for frequent ones, full for the big calls. */
const LEVEL: Record<Sfx, number> = {
  click: 0.18, turn: 0.45, card_draw: 0.6, card_play: 0.55, card_flip: 0.5, chant_1: 0.45, chant_2: 0.45, chant_3: 0.5,
  fight: 0.55, mark_heart: 0.8, mark_eclipse: 0.55, mark_surge: 0.5, mark_shield: 0.6, fight_win: 0.6, told: 0.5, tie: 0.45,
  dare: 0.6, essence: 0.7, value: 0.7, heart: 0.85, awaken: 0.6, victory: 0.7, defeat: 0.65,
}
/** Music sits well under the effects (Starchasers mixes it about 6 dB lower). */
const MUSIC_LEVEL = 0.42
const CROSSFADE = 1.6
const LOOP_FADE = 2.0

export interface AudioSettings {
  muted: boolean
  /** 0..1 */
  music: number
  /** 0..1 */
  sfx: number
}

const KEY = 'cc.audio'
const DEFAULTS: AudioSettings = { muted: false, music: 0.6, sfx: 0.8 }

function load(): AudioSettings {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return { ...DEFAULTS }
    const v = JSON.parse(raw) as Partial<AudioSettings>
    const unit = (x: unknown, d: number) => (typeof x === 'number' && x >= 0 && x <= 1 ? x : d)
    return { muted: v.muted === true, music: unit(v.music, DEFAULTS.music), sfx: unit(v.sfx, DEFAULTS.sfx) }
  } catch {
    return { ...DEFAULTS }
  }
}

const base = () => (import.meta.env?.BASE_URL ?? '/')
const url = (name: string) => `${base()}audio/${name}.mp3`

class Sound {
  settings: AudioSettings = typeof localStorage === 'undefined' ? { ...DEFAULTS } : load()
  private listeners = new Set<() => void>()
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private musicBus: GainNode | null = null
  private sfxBus: GainNode | null = null
  private buffers = new Map<string, Promise<AudioBuffer | null>>()
  private wanted: Track | null = null
  private playing: { track: Track; gain: GainNode; sources: AudioBufferSourceNode[]; timer: number } | null = null
  private unlocked = false

  /** Call once at startup: waits for the first gesture to create the audio context. */
  install() {
    if (typeof window === 'undefined') return
    const unlock = () => {
      this.unlock()
      window.removeEventListener('pointerdown', unlock, true)
      window.removeEventListener('keydown', unlock, true)
    }
    window.addEventListener('pointerdown', unlock, true)
    window.addEventListener('keydown', unlock, true)
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return
      if (document.hidden) void this.ctx.suspend().catch(() => {})
      else void this.ctx.resume().catch(() => {})
    })
    // a soft tick on every button press
    document.addEventListener('pointerdown', (e) => {
      if (e.target instanceof Element && e.target.closest('button:not(:disabled), .btn, select')) this.play('click')
    }, true)
  }

  private unlock() {
    if (this.unlocked) return
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return
    try {
      this.ctx = new AC()
    } catch {
      return
    }
    this.unlocked = true
    this.master = this.ctx.createGain()
    this.master.connect(this.ctx.destination)
    this.musicBus = this.ctx.createGain()
    this.musicBus.connect(this.master)
    this.sfxBus = this.ctx.createGain()
    this.sfxBus.connect(this.master)
    this.applyVolumes()
    void this.ctx.resume().catch(() => {})
    // warm the small sounds so the first draw isn't late
    for (const n of ['card_draw', 'card_play', 'card_flip', 'click', 'turn', 'fight'] as Sfx[]) void this.buffer(n)
    if (this.wanted) this.startMusic(this.wanted)
  }

  private buffer(name: string): Promise<AudioBuffer | null> {
    let p = this.buffers.get(name)
    if (!p) {
      const ctx = this.ctx!
      p = fetch(url(name))
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
        .then((b) => new Promise<AudioBuffer>((ok, no) => ctx.decodeAudioData(b, ok, no)))
        .catch(() => null)
      this.buffers.set(name, p)
    }
    return p
  }

  private applyVolumes() {
    if (!this.ctx || !this.master || !this.musicBus || !this.sfxBus) return
    const t = this.ctx.currentTime
    this.master.gain.setTargetAtTime(this.settings.muted ? 0 : 1, t, 0.05)
    this.musicBus.gain.setTargetAtTime(this.settings.music ** 2 * MUSIC_LEVEL, t, 0.05)
    this.sfxBus.gain.setTargetAtTime(this.settings.sfx ** 2, t, 0.05)
  }

  /** Plays a sound now, or after `delay` seconds. Does nothing before the first gesture or while muted. */
  play(name: Sfx, opts: { delay?: number; gain?: number } = {}) {
    if (!this.ctx || !this.sfxBus || this.settings.muted || this.settings.sfx === 0) return
    const ctx = this.ctx
    const bus = this.sfxBus
    const asked = ctx.currentTime
    void this.buffer(name).then((buf) => {
      if (!buf) return
      const when = Math.max(ctx.currentTime, asked + (opts.delay ?? 0))
      if (ctx.currentTime - asked > 0.6) return // loaded too late to still match the moment
      const src = ctx.createBufferSource()
      src.buffer = buf
      const g = ctx.createGain()
      g.gain.value = LEVEL[name] * (opts.gain ?? 1)
      src.connect(g).connect(bus)
      src.start(when)
    })
  }

  /** The music that should play now (null: silence). Crossfades; the same track keeps playing. */
  music(track: Track | null) {
    if (this.wanted === track) return
    this.wanted = track
    if (!this.ctx) return
    if (track) this.startMusic(track)
    else this.stopMusic()
  }

  private stopMusic() {
    const p = this.playing
    if (!p || !this.ctx) return
    this.playing = null
    clearTimeout(p.timer)
    const t = this.ctx.currentTime
    p.gain.gain.cancelScheduledValues(t)
    p.gain.gain.setValueAtTime(p.gain.gain.value, t)
    p.gain.gain.linearRampToValueAtTime(0, t + CROSSFADE)
    for (const s of p.sources) {
      try { s.stop(t + CROSSFADE + 0.05) } catch { /* already stopped */ }
    }
  }

  private audible() {
    return !this.settings.muted && this.settings.music > 0
  }

  private startMusic(track: Track) {
    if (this.playing?.track === track) return
    this.stopMusic()
    if (!this.audible()) return // muted music isn't even downloaded
    void this.buffer(track).then((buf) => {
      if (!buf || !this.ctx || !this.musicBus || this.wanted !== track || this.playing?.track === track) return
      const ctx = this.ctx
      const gain = ctx.createGain()
      gain.connect(this.musicBus)
      const t = ctx.currentTime
      gain.gain.setValueAtTime(0, t)
      gain.gain.linearRampToValueAtTime(1, t + CROSSFADE)
      const p = { track, gain, sources: [] as AudioBufferSourceNode[], timer: 0 }
      this.playing = p
      // each pass fades into the next one, which hides the edges of the file
      const pass = (at: number) => {
        if (this.playing !== p) return
        const src = ctx.createBufferSource()
        src.buffer = buf
        const g = ctx.createGain()
        g.gain.setValueAtTime(0, at)
        g.gain.linearRampToValueAtTime(1, at + LOOP_FADE)
        const end = at + buf.duration
        g.gain.setValueAtTime(1, end - LOOP_FADE)
        g.gain.linearRampToValueAtTime(0, end)
        src.connect(g).connect(gain)
        src.start(at)
        src.stop(end + 0.05)
        p.sources = [...p.sources.slice(-1), src]
        const next = end - LOOP_FADE
        p.timer = window.setTimeout(() => pass(Math.max(ctx.currentTime, next)), Math.max(0, (next - ctx.currentTime - 1) * 1000))
      }
      pass(t)
    })
  }

  set(patch: Partial<AudioSettings>) {
    this.settings = { ...this.settings, ...patch }
    try { localStorage.setItem(KEY, JSON.stringify(this.settings)) } catch { /* per-viewer convenience only */ }
    this.applyVolumes()
    if (this.ctx && this.wanted) {
      if (this.audible()) this.startMusic(this.wanted)
      else this.stopMusic()
    }
    for (const l of this.listeners) l()
  }

  subscribe = (l: () => void) => {
    this.listeners.add(l)
    return () => { this.listeners.delete(l) }
  }

  snapshot = () => this.settings
}

export const sound = new Sound()
