// The table's animation effects: Stories opening and continuing (Chapter 3 is a small cinematic), one attack
// animation per card (the AttackFx from attacks.ts), direct attacks flying to the Essence, and the lead-in that lets
// them land before the Essence call. It is an overlay that never takes a tap (pointer-events: none) and never waits
// for one: no timed mechanics, decisions stay open while it plays. Effects use transform and opacity only.
//
// What plays comes from fxEvents (a pure diff of two states). Elements are found by data attributes in Game.tsx:
// `[data-story-id]` on each Story and `[data-fx="essence-<player>"]` on each Essence (with class fallbacks).
//
// Dev preview: on a demo table (`?demo=5&seed=7`), add `&fxdemo=<name>` to play one sample effect a second after the
// table opens. Names: start, ch2, ch3, attack (the card's own catalog spec), attack-<motion> (slash, beam,
// projectile, shockwave, pounce, rain, vortex, bolt, bloom, echo), motions (all ten in turn), direct, heart.
// In dev, `window.__fxdemo(name)` plays one on demand (handy for screenshots).
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { CARD_BY_ID, type Domain } from '../../game/cards'
import { other, top, type EssenceHit, type GameState, type PlayerIdx } from '../../game/engine'
import { sound } from '../../audio/sound'
import { loadFxLevel, type FxLevel } from '../settings'
import { EssenceCall } from '../EssenceCall'
import { attackFxFor } from './attacks'
import type { AttackFx, AttackMotion, FxGlyph, FxTexture } from './types'
import { DOMAIN_FX } from './types'
import { fxEvents, fxLead, type FxEvent } from './fxEvents'
import texBurstMusic from '../../assets/fx/burst-music.webp'
import texBurstFate from '../../assets/fx/burst-fate.webp'
import texBurstNature from '../../assets/fx/burst-nature.webp'
import texSlash from '../../assets/fx/slash.webp'
import texDirect from '../../assets/fx/direct-strike.webp'
import texCrest from '../../assets/fx/ch3-crest.webp'
import texThread from '../../assets/fx/story-thread.webp'
import './fx.css'

const TEX: Record<Exclude<FxTexture, 'none'>, string> = {
  'burst-music': texBurstMusic, 'burst-fate': texBurstFate, 'burst-nature': texBurstNature, slash: texSlash, 'direct-strike': texDirect,
}

/** Text glyphs (symbols, not pictures); 'none' and 'card' are drawn as small CSS shapes. */
const GLYPH: Record<FxGlyph, string> = {
  note: '♪', star: '★', crescent: '☾', heart: '♥', feather: '❧', petal: '✿', leaf: '❦', flame: '✺', snow: '❄', drop: '💧',
  spark: '✦', card: '', eye: '◉', key: '⚷', moon: '☽', sun: '☀', wave: '≋', claw: '⫽', blade: '⟋', none: '',
}
const DOMAIN_GLYPH: Record<string, FxGlyph> = { Music: 'note', Fate: 'star', Nature: 'leaf' }

export const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

/** The level in force now: the setting, `?fx=full|short|off` in the address, and reduced motion always wins. */
export function fxLevel(): FxLevel {
  if (reducedMotion()) return 'off'
  try {
    const q = new URLSearchParams(location.search).get('fx')
    if (q === 'full' || q === 'short' || q === 'off') return q
  } catch { /* no location */ }
  return loadFxLevel()
}

interface Pt { x: number; y: number; w: number; h: number }
/** Three stacked layers: `base` (the dimming, card clones), `add` (paintings and light, blended with screen so the
 *  black of the GPT Images paintings vanishes; a blend needs its own layer, as the layer above is isolated) and `top`
 *  (glyphs, shouts, titles). */
type Layers = Record<'base' | 'add' | 'top', HTMLElement>
interface Ctx {
  root: Layers
  me: PlayerIdx
  s: GameState
  /** duration scale: 1 (full) or ~0.55 (short) */
  k: number
  /** size scale for small screens */
  u: number
}

const center = (el: Element | null): Pt | null => {
  if (!el) return null
  const r = el.getBoundingClientRect()
  if (!r.width && !r.height) return null
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }
}
const screenMid = (): Pt => ({ x: innerWidth / 2, y: innerHeight / 2, w: 120, h: 160 })
const side = (c: Ctx, p: PlayerIdx) => (p === c.me ? 'mine' : 'theirs')

function storyEl(c: Ctx, p: PlayerIdx, id: string): HTMLElement | null {
  const byId = document.querySelector<HTMLElement>(`[data-story-id="${CSS.escape(id)}"]`)
  if (byId) return byId
  const i = c.s.players[p].stories.findIndex((st) => st.id === id)
  const all = document.querySelectorAll<HTMLElement>(`.field.${side(c, p)} .stories .story`)
  return (i >= 0 ? all[i] : null) ?? null
}
const cardIn = (el: HTMLElement | null) => (el?.querySelector<HTMLElement>('.card') ?? el)
function essenceEl(c: Ctx, p: PlayerIdx): HTMLElement | null {
  return document.querySelector<HTMLElement>(`[data-fx="essence-${p}"]`)
    ?? document.querySelector<HTMLElement>(`.plate.${side(c, p)} .essence`)
    ?? document.querySelector<HTMLElement>(`.plate.${side(c, p)}`)
}
const essencePt = (c: Ctx, p: PlayerIdx) => {
  const e = center(essenceEl(c, p))
  if (e) return e
  const m = screenMid()
  return { ...m, y: p === c.me ? innerHeight - 80 : 80 }
}

// ── small building blocks ────────────────────────────────────────────────────────────────────────────────────────
type KF = Keyframe[]
function spawn(c: Ctx, cls: string, x: number, y: number, style: Partial<CSSStyleDeclaration> = {}, tag = 'div'): HTMLElement {
  const el = document.createElement(tag)
  el.className = `fx-item ${cls}`
  el.style.left = `${x}px`
  el.style.top = `${y}px`
  Object.assign(el.style, style)
  c.root[layerOf(cls)].appendChild(el)
  return el
}
const ADD = /\bfx-(tex|ring|arc|beam|orb|cardlet|streak|thread|halo|swirl|cloud|flash|echo)\b/
function layerOf(cls: string): keyof Layers {
  if (/\bfx-riser\b/.test(cls)) return 'top'
  if (ADD.test(cls)) return 'add'
  if (/\bfx-(vignette|clone)\b/.test(cls)) return 'base'
  return 'top'
}
/** plays keyframes on an fx element and removes it when done (a timer too, in case the tab sleeps) */
function run(el: HTMLElement, kf: KF, duration: number, delay = 0, easing = 'cubic-bezier(.2,.7,.3,1)') {
  const a = el.animate(kf, { duration: Math.max(1, duration), delay, easing, fill: 'both' })
  const end = () => el.remove()
  a.onfinish = end
  setTimeout(end, delay + duration + 250)
  return a
}
/** a short nudge on a table element itself (added on top of whatever transform it has) */
function nudge(el: Element | null, kf: KF, duration: number, delay = 0) {
  if (!el || !(el as HTMLElement).animate) return
  try {
    el.animate(kf, { duration, delay, easing: 'ease-out', composite: 'add' })
  } catch {
    el.animate(kf, { duration, delay, easing: 'ease-out' })
  }
}
function texImg(c: Ctx, src: string, x: number, y: number, size: number, cls = '') {
  const img = spawn(c, `fx-tex ${cls}`, x, y, { width: `${size}px`, height: `${size}px` }, 'img') as HTMLImageElement
  img.src = src
  img.alt = ''
  img.decoding = 'async'
  return img
}
function glyph(c: Ctx, g: FxGlyph, x: number, y: number, color: string, accent: string, size: number) {
  if (g === 'none' || g === 'card') {
    return spawn(c, g === 'card' ? 'fx-cardlet' : 'fx-orb', x, y, {
      width: `${g === 'card' ? size * 0.7 : size * 0.8}px`, height: `${size * (g === 'card' ? 1 : 0.8)}px`,
      background: g === 'card' ? `linear-gradient(160deg, ${accent}, ${color})` : `radial-gradient(circle, #fff 0 15%, ${color} 40%, transparent 70%)`,
    })
  }
  const el = spawn(c, 'fx-glyph', x, y, { color, fontSize: `${size}px`, textShadow: `0 0 6px ${accent}, 0 0 14px ${color}` })
  el.textContent = GLYPH[g]
  return el
}
const rnd = (a: number, b: number) => a + Math.random() * (b - a)
const geom = (A: Pt, T: Pt) => {
  const dx = T.x - A.x, dy = T.y - A.y
  return { dx, dy, dist: Math.hypot(dx, dy) || 1, ang: Math.atan2(dy, dx) * 180 / Math.PI }
}
function textureFor(spec: AttackFx, cardId: string): string {
  if (spec.texture !== 'none') return TEX[spec.texture]
  const d = CARD_BY_ID[cardId]?.domain as Domain | undefined
  return TEX[DOMAIN_FX[d ?? 'Music']?.texture as Exclude<FxTexture, 'none'>] ?? texBurstMusic
}
function ring(c: Ctx, at: Pt, size: number, color: string, delay: number, dur: number, from = 0.2, to = 1) {
  const r = spawn(c, 'fx-ring', at.x, at.y, { width: `${size}px`, height: `${size}px`, borderColor: color, boxShadow: `0 0 14px ${color}, inset 0 0 10px ${color}` })
  run(r, [{ transform: `scale(${from})`, opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: `scale(${to})`, opacity: 0 }], dur, delay, 'cubic-bezier(.1,.7,.3,1)')
}
function sparks(c: Ctx, at: Pt, g: FxGlyph, color: string, accent: string, n: number, radius: number, delay: number, dur: number, size = 16) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rnd(-0.3, 0.3)
    const r = radius * rnd(0.6, 1.1)
    const el = glyph(c, g, at.x, at.y, color, accent, size * c.u * rnd(0.7, 1.1))
    run(el, [
      { transform: 'translate(0,0) scale(.3)', opacity: 0 },
      { opacity: 1, offset: 0.15 },
      { transform: `translate(${Math.cos(a) * r}px, ${Math.sin(a) * r}px) scale(1) rotate(${rnd(-90, 90)}deg)`, opacity: 0 },
    ], dur, delay + i * 12)
  }
}

// ── the ten attack motions; each returns when (ms) it reaches the target ────────────────────────────────────────────
type Motion = (c: Ctx, A: Pt, T: Pt, f: AttackFx, D: number, attacker: HTMLElement | null) => number
const sz = (c: Ctx, f: AttackFx) => (16 + 6 * f.power) * c.u

const MOTIONS: Record<AttackMotion, Motion> = {
  slash(c, A, T, f, D) {
    const at = D * 0.22
    const base = Math.max(T.w, T.h) * 1.25
    for (let i = 0; i < f.count; i++) {
      const a = -40 + (i * 80) / Math.max(1, f.count - 1 || 1) + rnd(-8, 8)
      const arc = spawn(c, 'fx-arc', T.x, T.y, { width: `${base * (1 + i * 0.12)}px`, height: `${base * (1 + i * 0.12)}px`, borderTopColor: i % 2 ? f.accent : f.color, filter: `drop-shadow(0 0 6px ${f.color})` })
      run(arc, [
        { transform: `rotate(${a - 110}deg) scale(.7)`, opacity: 0 },
        { opacity: 1, offset: 0.25 },
        { transform: `rotate(${a + 40}deg) scale(1.05)`, opacity: 0 },
      ], D * 0.42, at + i * D * 0.07, 'cubic-bezier(.3,.6,.2,1)')
    }
    const s = texImg(c, texSlash, T.x, T.y, base * 1.6)
    run(s, [{ transform: 'rotate(-25deg) scale(.4, .2)', opacity: 0 }, { transform: 'rotate(-25deg) scale(1.1, 1)', opacity: 1, offset: 0.3 }, { transform: 'rotate(-25deg) scale(1.3, .8)', opacity: 0 }], D * 0.5, at)
    sparks(c, T, f.glyph === 'none' ? 'spark' : f.glyph, f.color, f.accent, 4 + f.count, base * 0.7, at + D * 0.15, D * 0.45)
    return at + D * 0.1
  },
  beam(c, A, T, f, D) {
    const { dist, ang } = geom(A, T)
    const at = D * 0.28
    const h = (6 + 5 * f.power) * c.u
    const beam = spawn(c, 'fx-beam', A.x, A.y, { width: `${dist}px`, height: `${h}px`, background: `linear-gradient(90deg, ${f.accent}00, ${f.color} 18%, #fff 50%, ${f.color} 82%, ${f.accent})`, boxShadow: `0 0 ${h * 2}px ${f.color}` })
    run(beam, [
      { transform: `rotate(${ang}deg) scale(0, .4)`, opacity: 0 },
      { transform: `rotate(${ang}deg) scale(1, 1)`, opacity: 1, offset: 0.35 },
      { transform: `rotate(${ang}deg) scale(1, 1.4)`, opacity: 1, offset: 0.6 },
      { transform: `rotate(${ang}deg) scale(1, 0)`, opacity: 0 },
    ], D * 0.75, D * 0.02, 'cubic-bezier(.2,.8,.2,1)')
    const { dx, dy } = geom(A, T)
    for (let i = 0; i < f.count; i++) {
      const g = glyph(c, f.glyph, A.x, A.y, f.color, f.accent, sz(c, f) * 0.8)
      run(g, [{ transform: 'translate(0,0) scale(.5)', opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: `translate(${dx}px, ${dy}px) scale(1.1)`, opacity: 0 }], D * 0.35, D * 0.05 + i * D * 0.06, 'linear')
    }
    ring(c, A, A.w * 1.2, f.color, 0, D * 0.4)
    return at
  },
  projectile(c, A, T, f, D) {
    const { dx, dy, dist } = geom(A, T)
    const nx = -dy / dist, ny = dx / dist
    const flight = D * 0.5
    for (let i = 0; i < f.count; i++) {
      const bend = (i % 2 ? 1 : -1) * (40 + 25 * (i >> 1)) * c.u
      const g = glyph(c, f.glyph, A.x, A.y, f.color, f.accent, sz(c, f))
      const spin = rnd(-1, 1) > 0 ? 360 : -360
      run(g, [
        { transform: 'translate(0,0) scale(.4) rotate(0deg)', opacity: 0 },
        { transform: `translate(${dx * 0.5 + nx * bend}px, ${dy * 0.5 + ny * bend}px) scale(1.3) rotate(${spin / 2}deg)`, opacity: 1, offset: 0.5 },
        { transform: `translate(${dx}px, ${dy}px) scale(.8) rotate(${spin}deg)`, opacity: 1, offset: 0.95 },
        { transform: `translate(${dx}px, ${dy}px) scale(1.6)`, opacity: 0 },
      ], flight, i * D * 0.07, 'cubic-bezier(.4,.1,.6,1)')
    }
    return flight * 0.95
  },
  shockwave(c, A, T, f, D) {
    const { dist } = geom(A, T)
    const size = dist * 2.15
    for (let i = 0; i < f.count; i++) ring(c, A, size, i % 2 ? f.accent : f.color, i * D * 0.1, D * 0.6, 0.04, 1)
    const core = glyph(c, f.glyph, A.x, A.y, f.color, f.accent, sz(c, f) * 1.6)
    run(core, [{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(1.4)', opacity: 1, offset: 0.3 }, { transform: 'scale(2)', opacity: 0 }], D * 0.5)
    return D * 0.33
  },
  pounce(c, A, T, f, D, attacker) {
    const { dx, dy } = geom(A, T)
    const at = D * 0.34
    const src = cardIn(attacker)
    if (src) {
      const r = src.getBoundingClientRect()
      const ghost = (opacity: number, lag: number) => {
        const cl = src.cloneNode(true) as HTMLElement
        const wrap = spawn(c, 'fx-clone', r.left, r.top, { width: `${r.width}px`, height: `${r.height}px`, opacity: String(opacity) })
        wrap.appendChild(cl)
        const tilt = dx > 0 ? 10 : -10
        run(wrap, [
          { transform: 'translate(0,0) scale(1) rotate(0deg)', opacity },
          { transform: `translate(${-dx * 0.08}px, ${-dy * 0.08}px) scale(1.05) rotate(${-tilt / 2}deg)`, offset: 0.18 },
          { transform: `translate(${dx * 0.8}px, ${dy * 0.8}px) scale(1.18) rotate(${tilt}deg)`, opacity, offset: 0.4 },
          { transform: `translate(${dx * 0.7}px, ${dy * 0.7}px) scale(1.1) rotate(${tilt / 2}deg)`, offset: 0.5 },
          { transform: 'translate(0,0) scale(1) rotate(0deg)', opacity: lag ? 0 : opacity },
        ], D * 0.85, lag, 'cubic-bezier(.5,0,.3,1)')
      }
      ghost(0.25, D * 0.05)
      ghost(0.4, D * 0.025)
      ghost(1, 0)
      src.style.visibility = 'hidden'
      setTimeout(() => { src.style.visibility = '' }, D * 0.85 + 30)
    }
    sparks(c, T, f.glyph === 'none' ? 'claw' : f.glyph, f.color, f.accent, f.count + 3, Math.max(T.w, T.h) * 0.8, at, D * 0.4)
    return at
  },
  rain(c, A, T, f, D) {
    const n = Math.min(18, f.count * 3)
    const span = Math.max(T.w, 80 * c.u)
    const cloud = spawn(c, 'fx-cloud', T.x, T.y - T.h * 1.1, { width: `${span * 2.2}px`, height: `${span * 0.9}px`, background: `radial-gradient(ellipse, ${f.color}aa, transparent 70%)` })
    run(cloud, [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1)', offset: 0.25 }, { opacity: 0, transform: 'scale(1.2)' }], D * 0.85)
    for (let i = 0; i < n; i++) {
      const x = T.x + rnd(-span * 0.7, span * 0.7)
      const g = glyph(c, f.glyph, x, T.y - T.h * 1.1, i % 3 ? f.color : f.accent, f.accent, sz(c, f) * rnd(0.6, 0.95))
      const fall = T.h * 1.1 + rnd(-T.h * 0.3, T.h * 0.3)
      run(g, [
        { transform: 'translate(0,0) scale(.6)', opacity: 0 },
        { opacity: 1, offset: 0.2 },
        { transform: `translate(${rnd(-8, 8)}px, ${fall}px) scale(1)`, opacity: 1, offset: 0.85 },
        { transform: `translate(0, ${fall}px) scale(1.5)`, opacity: 0 },
      ], D * 0.38, D * 0.1 + (i / n) * D * 0.45, 'cubic-bezier(.5,0,1,1)')
    }
    return D * 0.42
  },
  vortex(c, A, T, f, D) {
    const R = Math.max(T.w, T.h) * 0.85
    const wrap = spawn(c, 'fx-vortex', T.x, T.y)
    const n = Math.min(16, f.count * 2 + 2)
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2
      const r = R * (0.55 + 0.45 * ((i % 3) / 2))
      const g = document.createElement('span')
      g.className = 'fx-vglyph'
      g.style.left = `${Math.cos(a) * r}px`
      g.style.top = `${Math.sin(a) * r}px`
      g.style.color = i % 2 ? f.accent : f.color
      g.style.fontSize = `${sz(c, f) * 0.8}px`
      g.style.textShadow = `0 0 8px ${f.color}`
      g.textContent = GLYPH[f.glyph] || '✦'
      wrap.appendChild(g)
    }
    const swirl = spawn(c, 'fx-swirl', T.x, T.y, { width: `${R * 2.2}px`, height: `${R * 2.2}px`, background: `conic-gradient(from 0deg, transparent, ${f.color}88, transparent 30%, ${f.accent}77, transparent 60%, ${f.color}88, transparent)` })
    run(swirl, [{ transform: 'rotate(0deg) scale(1.2)', opacity: 0 }, { opacity: 0.9, offset: 0.25 }, { transform: 'rotate(-720deg) scale(.05)', opacity: 0 }], D * 0.8, 0, 'cubic-bezier(.5,0,.8,.6)')
    run(wrap, [{ transform: 'rotate(0deg) scale(1.3)', opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: 'rotate(600deg) scale(.04)', opacity: 0.9, offset: 0.9 }, { transform: 'rotate(640deg) scale(0)', opacity: 0 }], D * 0.8, 0, 'cubic-bezier(.5,0,.8,.6)')
    return D * 0.72
  },
  bolt(c, A, T, f, D) {
    const at = D * 0.18
    const topY = Math.max(0, T.y - 420 * c.u)
    const H = T.y - topY
    for (let i = 0; i < f.count; i++) {
      const W = 140 * c.u
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
      svg.setAttribute('width', `${W}`)
      svg.setAttribute('height', `${H}`)
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`)
      svg.setAttribute('class', 'fx-item fx-bolt')
      const off = (i - (f.count - 1) / 2) * 26 * c.u
      svg.style.left = `${T.x + off}px`
      svg.style.top = `${topY + H / 2}px`
      let x = W / 2
      const pts: string[] = [`${x},0`]
      const steps = 7
      for (let k = 1; k < steps; k++) { x = W / 2 + rnd(-W * 0.35, W * 0.35); pts.push(`${x},${(H * k) / steps}`) }
      pts.push(`${W / 2 - off},${H}`)
      for (const [w, col, op] of [[10 + 3 * f.power, f.color, 0.45], [3 + f.power, '#fff', 1]] as const) {
        const pl = document.createElementNS('http://www.w3.org/2000/svg', 'polyline')
        pl.setAttribute('points', pts.join(' '))
        pl.setAttribute('fill', 'none')
        pl.setAttribute('stroke', col)
        pl.setAttribute('stroke-width', String(w))
        pl.setAttribute('stroke-linejoin', 'round')
        pl.setAttribute('stroke-linecap', 'round')
        pl.setAttribute('opacity', String(op))
        svg.appendChild(pl)
      }
      c.root.add.appendChild(svg)
      run(svg as unknown as HTMLElement, [{ opacity: 0 }, { opacity: 1, offset: 0.08 }, { opacity: 0.2, offset: 0.25 }, { opacity: 1, offset: 0.4 }, { opacity: 0.6, offset: 0.7 }, { opacity: 0 }], D * 0.45, at - D * 0.08 + i * D * 0.09, 'linear')
    }
    const flash = spawn(c, 'fx-flash', innerWidth / 2, innerHeight / 2, { background: f.color })
    run(flash, [{ opacity: 0 }, { opacity: 0.22, offset: 0.15 }, { opacity: 0 }], D * 0.35, at - D * 0.05)
    sparks(c, T, 'spark', '#fff', f.color, 6 + f.count, Math.max(T.w, T.h) * 0.6, at, D * 0.4, 14)
    return at
  },
  bloom(c, A, T, f, D) {
    const { dx, dy } = geom(A, T)
    const seed = glyph(c, f.glyph, A.x, A.y, f.color, f.accent, sz(c, f) * 0.8)
    const at = D * 0.26
    run(seed, [{ transform: 'translate(0,0) scale(.5)', opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: `translate(${dx}px, ${dy}px) scale(.6)`, opacity: 1, offset: 0.9 }, { transform: `translate(${dx}px, ${dy}px) scale(0)`, opacity: 0 }], at, 0, 'cubic-bezier(.4,.1,.6,1)')
    const n = Math.min(16, f.count * 2 + 4)
    const R = Math.max(T.w, T.h) * 0.75
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 360
      const g = glyph(c, f.glyph, T.x, T.y, i % 2 ? f.accent : f.color, f.accent, sz(c, f) * (i % 2 ? 0.8 : 1.1))
      const rr = R * (i % 2 ? 0.6 : 1)
      run(g, [
        { transform: `rotate(${a}deg) translate(0, 0) scale(0)`, opacity: 0 },
        { transform: `rotate(${a}deg) translate(${rr * 0.7}px, 0) scale(1.2) rotate(60deg)`, opacity: 1, offset: 0.45 },
        { transform: `rotate(${a}deg) translate(${rr}px, 0) scale(.9) rotate(120deg)`, opacity: 0 },
      ], D * 0.6, at + i * 15, 'cubic-bezier(.2,.9,.3,1)')
    }
    ring(c, T, R * 2.2, f.color, at, D * 0.55, 0.1, 1)
    return at
  },
  echo(c, A, T, f, D, attacker) {
    const { dx, dy } = geom(A, T)
    const src = cardIn(attacker)
    const r = src?.getBoundingClientRect()
    for (let i = 0; i < f.count; i++) {
      let el: HTMLElement
      if (src && r) {
        el = spawn(c, 'fx-clone fx-echo', r.left, r.top, { width: `${r.width}px`, height: `${r.height}px`, boxShadow: `0 0 18px ${i % 2 ? f.accent : f.color}` })
        el.appendChild(src.cloneNode(true))
      } else {
        el = glyph(c, 'card', A.x, A.y, f.color, f.accent, 60 * c.u)
      }
      run(el, [
        { transform: 'translate(0,0) scale(1)', opacity: 0 },
        { opacity: 0.6, offset: 0.15 },
        { transform: `translate(${dx * 0.95}px, ${dy * 0.95}px) scale(1.08)`, opacity: 0.5, offset: 0.7 },
        { transform: `translate(${dx * 1.25}px, ${dy * 1.25}px) scale(1.15)`, opacity: 0 },
      ], D * 0.55, i * D * 0.08, 'cubic-bezier(.4,0,.4,1)')
    }
    return D * 0.4
  },
}

/** Plays one attack, returns when (ms from now) it reaches the target. */
function playAttack(c: Ctx, ev: Extract<FxEvent, { kind: 'attack' }>, spec: AttackFx): number {
  const atkEl = storyEl(c, ev.player, ev.storyId)
  const A = center(cardIn(atkEl)) ?? screenMid()
  const tEl = ev.direct ? essenceEl(c, ev.targetPlayer) : cardIn(storyEl(c, ev.targetPlayer, ev.target))
  const T = center(tEl) ?? (ev.direct ? essencePt(c, ev.targetPlayer) : screenMid())
  const D = Math.min(1200, 850 + spec.power * 110) * c.k
  // the attacker gathers itself
  nudge(cardIn(atkEl), [{ transform: 'scale(1)' }, { transform: 'scale(1.06) translateY(-4px)' }, { transform: 'scale(1)' }], D * 0.3)
  ring(c, A, A.w * 1.3, spec.color, 0, D * 0.35, 0.5, 1.1)
  const hit = Math.min(D * 0.8, MOTIONS[spec.motion](c, A, T, spec, D, atkEl))
  // impact: the painted burst, a ring, the target shudders (a discovery, not a wound: no red, no numbers)
  const big = Math.max(T.w, T.h) * (1.8 + 0.35 * spec.power)
  const tex = texImg(c, textureFor(spec, ev.cardId), T.x, T.y, big)
  run(tex, [{ transform: 'scale(.3) rotate(0deg)', opacity: 0 }, { transform: 'scale(1) rotate(20deg)', opacity: 1, offset: 0.3 }, { transform: 'scale(1.25) rotate(35deg)', opacity: 0 }], D * 0.5, hit)
  ring(c, T, Math.max(T.w, T.h) * 1.4, spec.accent, hit, D * 0.4)
  nudge(tEl, [{ transform: 'translate(0,0)' }, { transform: 'translate(-4px, 2px)' }, { transform: 'translate(4px, -2px)' }, { transform: 'translate(-2px, 1px)' }, { transform: 'translate(0,0)' }], 260 * c.k, hit)
  // the shout
  if (spec.shout) {
    const sh = spawn(c, 'fx-shout', (A.x + T.x) / 2, Math.min(A.y, T.y) + Math.abs(A.y - T.y) / 2 - 24 * c.u, {
      color: spec.color, fontSize: `${(18 + 4 * spec.power) * c.u}px`, textShadow: `0 0 10px ${spec.color}, 0 2px 0 #0008, 0 0 2px ${spec.accent}`,
    })
    sh.textContent = spec.shout.slice(0, 24)
    run(sh, [
      { transform: 'scale(.4) rotate(-6deg)', opacity: 0 },
      { transform: 'scale(1.12) rotate(-3deg)', opacity: 1, offset: 0.15 },
      { transform: 'scale(1) rotate(-3deg)', opacity: 1, offset: 0.75 },
      { transform: 'scale(1.05) rotate(-3deg) translateY(-12px)', opacity: 0 },
    ], D, 0, 'ease-out')
  }
  if (ev.direct) playDirect(c, A, T, hit, D, spec)
  return hit
}

/** A direct attack: a painted strike streaks across the table into the Essence, the table shakes a little. */
function playDirect(c: Ctx, A: Pt, T: Pt, hit: number, D: number, spec: AttackFx) {
  const { dx, dy, dist, ang } = geom(A, T)
  // the painting is a comet flying to its top-right corner: turn it to the path and fly its head into the Essence
  const S = Math.min(Math.max(160, dist * 0.75), 420) * c.u
  const hx = Math.cos(ang * Math.PI / 180) * S * 0.4, hy = Math.sin(ang * Math.PI / 180) * S * 0.4
  const rot = ang + 45
  const streak = texImg(c, texDirect, A.x, A.y, S, 'fx-streak')
  run(streak, [
    { transform: `translate(${-hx}px, ${-hy}px) rotate(${rot}deg) scale(.5)`, opacity: 0 },
    { opacity: 1, offset: 0.25 },
    { transform: `translate(${dx - hx}px, ${dy - hy}px) rotate(${rot}deg) scale(1)`, opacity: 1, offset: 0.8 },
    { transform: `translate(${dx - hx * 0.6}px, ${dy - hy * 0.6}px) rotate(${rot}deg) scale(1.15)`, opacity: 0 },
  ], Math.max(240, hit / 0.8), 0, 'cubic-bezier(.55,0,.35,1)')
  // the Essence answers: gold rings and the Value glow
  ring(c, T, 140 * c.u, '#ffd34d', hit, D * 0.5, 0.2, 1.3)
  ring(c, T, 220 * c.u, spec.color, hit + 80, D * 0.5, 0.2, 1.2)
  sparks(c, T, 'spark', '#ffd34d', spec.color, 10, 90 * c.u, hit, D * 0.45)
  const table = document.querySelector('.game.table') ?? document.querySelector('.mat')
  nudge(table, [{ transform: 'translate(0,0)' }, { transform: 'translate(-6px, 3px)' }, { transform: 'translate(5px, -4px)' }, { transform: 'translate(-3px, 2px)' }, { transform: 'translate(0,0)' }], 300 * Math.max(0.7, c.k), hit)
}

const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V']

function playStart(c: Ctx, ev: Extract<FxEvent, { kind: 'storyStarted' }>) {
  const el = storyEl(c, ev.player, ev.storyId)
  const P = center(cardIn(el)) ?? screenMid()
  const d = CARD_BY_ID[ev.cardId]?.domain ?? 'Music'
  const pal = DOMAIN_FX[d as Domain] ?? DOMAIN_FX.Music
  const D = 650 * c.k
  nudge(cardIn(el), [{ transform: `translateY(${ev.player === c.me ? 26 : -26}px) scale(.85)`, opacity: 0.3 }, { transform: 'translateY(0) scale(1)', opacity: 1 }], D * 0.6)
  ring(c, P, P.w * 1.5, pal.color, D * 0.3, D * 0.7)
  sparks(c, P, DOMAIN_GLYPH[d] ?? 'spark', pal.color, pal.accent, 6, P.w * 0.8, D * 0.3, D * 0.6, 14)
}

function playContinue(c: Ctx, ev: Extract<FxEvent, { kind: 'storyContinued' }>) {
  const el = storyEl(c, ev.player, ev.storyId)
  const cardEl = cardIn(el)
  const P = center(cardEl) ?? screenMid()
  const info = CARD_BY_ID[ev.cardId]
  const d = info?.domain ?? 'Music'
  const pal = DOMAIN_FX[d as Domain] ?? DOMAIN_FX.Music
  const g = DOMAIN_GLYPH[d] ?? 'spark'
  if (ev.chapter < 3) {
    // Chapter 2: the card rises a little, a gold ring and a small "Chapter II"
    const D = 950 * c.k
    nudge(cardEl, [{ transform: 'translateY(0) scale(1)' }, { transform: 'translateY(-12px) scale(1.1)', offset: 0.35 }, { transform: 'translateY(0) scale(1)' }], D * 0.8)
    const th = texImg(c, texThread, P.x, P.y, P.h * 1.5, 'fx-thread-small')
    run(th, [{ transform: 'scale(.3, 1)', opacity: 0 }, { transform: 'scale(1, 1)', opacity: 0.9, offset: 0.3 }, { transform: 'scale(1.1, 1.05)', opacity: 0 }], D * 0.9)
    ring(c, P, P.w * 1.6, pal.accent, D * 0.15, D * 0.7)
    sparks(c, P, g, pal.color, pal.accent, 8, P.w, D * 0.2, D * 0.7, 15)
    const label = spawn(c, 'fx-ch-label', P.x, P.y - P.h * 0.62, { color: pal.accent })
    label.textContent = `Chapter ${ROMAN[ev.chapter] ?? ev.chapter}`
    run(label, [{ transform: 'translateY(8px) scale(.7)', opacity: 0 }, { transform: 'translateY(0) scale(1)', opacity: 1, offset: 0.25 }, { opacity: 1, offset: 0.75 }, { transform: 'translateY(-8px)', opacity: 0 }], D)
    return
  }
  // Chapter 3 (and up): the cinematic. The table dims, the crest rises, the Story's earlier Chapters light up as a
  // thread from the card to the crest, and the card itself rises in a halo and settles back.
  const D = 2100 * c.k
  sound.play('awaken', { delay: 0.15 })
  const vig = spawn(c, 'fx-vignette', innerWidth / 2, innerHeight / 2)
  run(vig, [{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.75 }, { opacity: 0 }], D, 0, 'ease-in-out')
  // the card rises in front of the crest; the title sits above; the Story's Chapters light up on a thread below
  const r = cardEl?.getBoundingClientRect() ?? { left: P.x - P.w / 2, top: P.y - P.h / 2, width: P.w, height: P.h }
  const lift = Math.min(70, P.h * 0.4)
  const up = P.y > innerHeight / 2 ? -lift : lift
  const R = { x: P.x, y: P.y + up }
  const crestSize = Math.min(P.h * 2.3, innerHeight * 0.58, innerWidth * 0.9, 460)
  const crest = texImg(c, texCrest, R.x, R.y, crestSize, 'fx-crest')
  run(crest, [{ transform: 'scale(.4) rotate(-20deg)', opacity: 0 }, { transform: 'scale(1.04) rotate(0deg)', opacity: 1, offset: 0.25 }, { transform: 'scale(1) rotate(3deg)', opacity: 1, offset: 0.78 }, { transform: 'scale(1.15) rotate(6deg)', opacity: 0 }], D, D * 0.04)
  const halo = spawn(c, 'fx-halo', R.x, R.y, { width: `${r.width * 2.6}px`, height: `${r.width * 2.6}px`, background: `radial-gradient(circle, ${pal.accent}cc, ${pal.color}55 40%, transparent 68%)` })
  run(halo, [{ transform: `translateY(${-up}px) scale(.3)`, opacity: 0 }, { transform: 'translateY(0) scale(1)', opacity: 1, offset: 0.3 }, { transform: 'scale(1.05)', opacity: 0.9, offset: 0.75 }, { transform: `translateY(${-up}px) scale(.6)`, opacity: 0 }], D)
  if (cardEl) {
    const wrap = spawn(c, 'fx-clone fx-riser', r.left, r.top, { width: `${r.width}px`, height: `${r.height}px` })
    wrap.appendChild(cardEl.cloneNode(true))
    run(wrap, [{ transform: 'translateY(0) scale(1)' }, { transform: `translateY(${up}px) scale(1.35)`, offset: 0.28 }, { transform: `translateY(${up}px) scale(1.38)`, offset: 0.78 }, { transform: 'translateY(0) scale(1)' }], D, 0, 'cubic-bezier(.3,.8,.3,1)')
    cardEl.style.visibility = 'hidden'
    setTimeout(() => { cardEl.style.visibility = '' }, D + 20)
  }
  sparks(c, R as Pt, g, pal.color, pal.accent, 14, r.width * 1.4, D * 0.26, D * 0.5, 18)
  // the title
  const ty = R.y - crestSize * 0.5 - 6
  const title = spawn(c, 'fx-ch3-title', R.x, ty > 70 ? ty : R.y + crestSize * 0.5 + 40, { color: pal.accent, textShadow: `0 0 18px ${pal.accent}, 0 0 36px ${pal.color}, 0 3px 0 #000a` })
  title.innerHTML = `<small>Chapter</small><b>${ROMAN[ev.chapter] ?? ev.chapter}</b>`
  if (info) {
    const sub = document.createElement('span')
    sub.textContent = info.title ? `${info.name} · ${info.title}` : info.name
    title.appendChild(sub)
  }
  run(title, [{ transform: 'scale(1.6)', opacity: 0 }, { transform: 'scale(1)', opacity: 1, offset: 0.22 }, { opacity: 1, offset: 0.8 }, { transform: 'scale(.95) translateY(-10px)', opacity: 0 }], D, D * 0.1)
  // the thread: the Story's Chapters, bottom first, light up one after another
  const chapters = [...ev.earlier.map((id) => CARD_BY_ID[id]?.chapter ?? 1), ev.chapter]
  const yT = R.y + (up < 0 ? 1 : -1) * (r.height * 0.69 + 26)
  const gap = 46 * c.u
  const width = Math.max(crestSize * 1.1, gap * (chapters.length + 2))
  const thread = spawn(c, 'fx-thread', R.x - width / 2, yT, { width: `${width}px`, height: `${Math.max(110, width * 0.42)}px` }, 'img') as HTMLImageElement
  thread.src = texThread
  thread.alt = ''
  run(thread, [{ transform: 'scale(0, .6)', opacity: 0 }, { transform: 'scale(1, 1)', opacity: 1, offset: 0.3 }, { opacity: 0.9, offset: 0.78 }, { transform: 'scale(1, .3)', opacity: 0 }], D * 0.9, D * 0.12)
  chapters.forEach((ch, i) => {
    const bx = R.x + (i - (chapters.length - 1) / 2) * gap
    const last = i === chapters.length - 1
    const bead = spawn(c, `fx-bead ${last ? 'last' : ''}`, bx, yT, { borderColor: pal.accent, boxShadow: `0 0 16px ${pal.accent}, inset 0 0 8px ${pal.color}` })
    bead.textContent = ROMAN[ch] ?? String(ch)
    run(bead, [{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(1.35)', opacity: 1, offset: 0.12 }, { transform: 'scale(1)', opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.85 }, { transform: 'scale(.6)', opacity: 0 }], D * 0.72, D * 0.2 + i * D * 0.1)
  })
  // and the Chapter chips on the Story itself
  el?.querySelectorAll('.story-depth > span').forEach((chip, i) => nudge(chip, [{ transform: 'scale(1)' }, { transform: 'scale(1.5)' }, { transform: 'scale(1)' }], 400 * c.k, D * 0.2 + i * D * 0.1))
}

function play(c: Ctx, ev: FxEvent, override?: Partial<AttackFx>) {
  if (ev.kind === 'storyStarted') return playStart(c, ev)
  if (ev.kind === 'storyContinued') return playContinue(c, ev)
  if (ev.kind === 'attack') {
    const spec = { ...attackFxFor(ev.cardId), ...override }
    const hit = playAttack(c, ev, spec)
    if (ev.direct) {
      sound.play('fight')
      // the Essence call waits for the strike to land
      if (ev.hitSeq !== undefined) fxLead.set(ev.hitSeq, hit + 250 * c.k)
    }
  }
}

/** The overlay. `me` is the seat shown at the bottom of the table, `viewer` as in fxEvents. */
export function FxLayer({ s, me, viewer }: { s: GameState; me: PlayerIdx; viewer: PlayerIdx | null }) {
  const base = useRef<HTMLDivElement>(null)
  const add = useRef<HTMLDivElement>(null)
  const topL = useRef<HTMLDivElement>(null)
  const layers = (): Layers | null => (base.current && add.current && topL.current ? { base: base.current, add: add.current, top: topL.current } : null)
  const prev = useRef(s)
  const ctxRef = useRef<() => Ctx | null>(() => null)
  const [demoHit, setDemoHit] = useState<EssenceHit | null>(null)
  ctxRef.current = () => {
    const level = fxLevel()
    const root = layers()
    if (level === 'off' || !root) return null
    return { root, me, s, k: level === 'short' ? 0.55 : 1, u: Math.min(1, Math.max(0.65, innerWidth / 900)) }
  }
  // layout effect: the new Stories are in the DOM, nothing painted yet, and the Essence call opens after this
  useLayoutEffect(() => {
    const a = prev.current
    prev.current = s
    const evs = fxEvents(a, s, viewer)
    if (!evs.length) return
    const c = ctxRef.current()
    if (!c) return
    evs.forEach((ev) => play(c, ev))
  }, [s, viewer])

  // dev preview (see the top of this file)
  const demo = useRef<(name: string) => void>(() => {})
  demo.current = (name: string) => {
    const root = layers()
    const c = ctxRef.current() ?? (root ? { root, me, s, k: 1, u: Math.min(1, Math.max(0.65, innerWidth / 900)) } : null)
    if (!c) return
    const foe = other(me)
    const mine = s.players[me].stories
    const theirs = s.players[foe].stories
    const st = mine[mine.length - 1] ?? theirs[0]
    const owner = mine.length ? me : foe
    if (name === 'heart') {
      setDemoHit({ seq: -1, player: foe, revealed: [], heart: true, source: st ? CARD_BY_ID[top(st).cardId]?.name : undefined })
      return
    }
    if (!st) return
    const cardId = top(st).cardId
    if (name === 'start') return play(c, { kind: 'storyStarted', player: owner, storyId: st.id, cardId, chapter: 1, fromHand: true })
    if (name === 'ch2' || name === 'ch3') {
      const chapter = name === 'ch2' ? 2 : 3
      const earlier = chapter === 3 ? ['SOFA-001', 'SOFA-010'] : ['SOFA-001']
      return play(c, { kind: 'storyContinued', player: owner, storyId: st.id, cardId, chapter, earlier, fromHand: true })
    }
    const tgt = theirs[0]
    if (name === 'direct') return play(c, { kind: 'attack', player: owner, storyId: st.id, cardId, target: 'essence', targetPlayer: other(owner), direct: true })
    if (name === 'motions') {
      const all: AttackMotion[] = ['slash', 'beam', 'projectile', 'shockwave', 'pounce', 'rain', 'vortex', 'bolt', 'bloom', 'echo']
      all.forEach((m, i) => setTimeout(() => demo.current(`attack-${m}`), i * 1600))
      return
    }
    if (name === 'attack' || name.startsWith('attack-')) {
      const motion = name.slice(7) as AttackMotion
      const ev: FxEvent = tgt
        ? { kind: 'attack', player: owner, storyId: st.id, cardId, target: tgt.id, targetPlayer: foe, direct: false }
        : { kind: 'attack', player: owner, storyId: st.id, cardId, target: 'essence', targetPlayer: other(owner), direct: true }
      return play(c, ev, motion && MOTIONS[motion] ? { motion, shout: `${motion[0].toUpperCase()}${motion.slice(1)}!` } : undefined)
    }
  }
  // warm the paintings up so the first effect does not wait for a download/decode
  useEffect(() => {
    if (fxLevel() === 'off') return
    for (const src of [...Object.values(TEX), texCrest, texThread]) {
      const img = new Image()
      img.src = src
      img.decode?.().catch(() => {})
    }
  }, [])
  useEffect(() => {
    if (!import.meta.env.DEV) return
    const w = window as unknown as { __fxdemo?: (n: string) => void }
    w.__fxdemo = (n: string) => demo.current(n)
    const q = new URLSearchParams(location.search)
    const name = q.get('fxdemo')
    if (!q.has('demo') || !name) return
    const t = setTimeout(() => demo.current(name), 1000)
    return () => clearTimeout(t)
  }, [])

  return (
    <>
      <div className="fx-layer base" ref={base} aria-hidden="true" />
      <div className="fx-layer add" ref={add} aria-hidden="true" />
      <div className="fx-layer top" ref={topL} aria-hidden="true" />
      {demoHit && <EssenceCall s={s} hit={demoHit} onDone={() => setDemoHit(null)} />}
    </>
  )
}
