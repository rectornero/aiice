// Shared contract for the table's animation effects (FX). The FX layer (FxLayer.tsx) plays these; the per-card
// attack catalog (attacks.ts) picks one AttackFx for every card that can attack.
import type { Domain } from '../../game/cards'

/** The motion of an attack, from the attacker's card to its target (an Entity or the Essence). */
export type AttackMotion =
  | 'slash'      // one or more blade arcs across the target
  | 'beam'       // a straight ray from attacker to target
  | 'projectile' // something flies over (a note, a star, a petal, a feather) and bursts on impact
  | 'shockwave'  // rings spread from the attacker and hit the target
  | 'pounce'     // the attacker's card itself lunges at the target and springs back
  | 'rain'       // many small things fall onto the target from above
  | 'vortex'     // a spiral gathers on the target and implodes
  | 'bolt'       // a jagged lightning strike from above onto the target
  | 'bloom'      // shapes grow out of the target (vines, crystals, flowers)
  | 'echo'       // ghost copies of the attacker's card sweep through the target

/** A small glyph carried by the motion (drawn as text/emoji or a CSS shape, never as an illustration). */
export type FxGlyph =
  | 'note' | 'star' | 'crescent' | 'heart' | 'feather' | 'petal' | 'leaf' | 'flame' | 'snow' | 'drop'
  | 'spark' | 'card' | 'eye' | 'key' | 'moon' | 'sun' | 'wave' | 'claw' | 'blade' | 'none'

/** The painted texture (GPT Images, on black, blended with `screen`) laid under the motion. */
export type FxTexture = 'burst-music' | 'burst-fate' | 'burst-nature' | 'slash' | 'direct-strike' | 'none'

export interface AttackFx {
  motion: AttackMotion
  glyph: FxGlyph
  /** main and accent colours, CSS colour strings */
  color: string
  accent: string
  texture: FxTexture
  /** 1 = quick jab, 2 = normal, 3 = big (higher Chapters, UR cards) */
  power: 1 | 2 | 3
  /** how many glyphs/arcs/rings (1..8) */
  count: number
  /** a short shout shown on the table during the attack, e.g. "Inferno Beat!" (≤ 24 characters) */
  shout: string
}

/** Domain palettes, for defaults. */
export const DOMAIN_FX: Record<Domain, { color: string; accent: string; texture: FxTexture }> = {
  Music: { color: '#5ec8ff', accent: '#E8B85A', texture: 'burst-music' },
  Fate: { color: '#b18cff', accent: '#E8B85A', texture: 'burst-fate' },
  Nature: { color: '#6fe39a', accent: '#E8B85A', texture: 'burst-nature' },
}
