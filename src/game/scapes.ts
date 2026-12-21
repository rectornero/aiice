// Scapes (rulebook §2, built in rules v0.4): each player's home card. It sits beside their Memories from the start,
// face up, and is not part of the 30 cards. Two perks: an always-on line, and an awakened line that works while
// RULES.scapeAwakenAt (3) or more of its owner's Values are revealed, so it doubles as a comeback.
// Until the deck builder can pick one, a deck brings the Scape of its main Domain (scapeFor).
// Names and art are drafts: the art comes from the card art thread (wide landscapes, also the board background).

import { CARD_BY_ID, type Domain } from './cards'
import { RULES, top, type GameState, type PlayerIdx } from './engine'
import artMusic from '../assets/art/scape-music.webp'
import artFate from '../assets/art/scape-fate.webp'
import artNature from '../assets/art/scape-nature.webp'
import artTech from '../assets/art/scape-tech.webp'

export type ScapePerk = 'encore' | 'stargaze' | 'rooted' | 'forge'

export interface Scape {
  id: string
  name: string
  title: string
  domain: Domain
  perk: ScapePerk
  /** the always-on line */
  always: string
  /** the line that works while 3+ of your Values are revealed */
  awakened: string
  flavor?: string
  /** wide landscape art (also the board background), once painted */
  image?: string
}

/** Scape numbers, switchable for the simulator (src/game/balance.test.ts SCAPE_JSON). Balance pass 2026-12-07 (Nero's pick):
 *  the Observatory's Dare flips 1 card (was 2) and a Dare that wins draws 1; the Rooted Grove's awakened side adds charming.
 *  Then "Buff Music" (Nero): the Last Encore's awakened side adds charming. Dream Draft: Fate 59 / Music 41 / Nature 38 -> 54 / 43 / 47. */
export const SCAPE_TUNING = { stargazeDraw: true, stargazeFated: true, groveSure: 1, groveAwakenCharming: true, encoreAwakenCharming: true, drydockRelic: 1, drydockBrave: true }

export const SCAPES: Scape[] = [
  {
    id: 'SCAPE-01', name: 'The Last Encore', title: 'A concert hall after the crowd has gone', domain: 'Music', perk: 'encore', image: artMusic,
    always: 'When your Chant completes, draw 1.',
    awakened: 'Your Entities are brave and charming.',
    flavor: 'The seats are empty. The song isn’t over.',
  },
  {
    id: 'SCAPE-02', name: 'Observatory of Falling Stars', title: 'Where every wish is counted', domain: 'Fate', perk: 'stargaze', image: artFate,
    always: 'When your Dare wins its fight, draw 1.',
    awakened: 'Your Entities are fated.',
    flavor: 'Look up long enough and the sky looks back.',
  },
  {
    id: 'SCAPE-03', name: 'The Rooted Grove', title: 'Nothing here is ever lost', domain: 'Nature', perk: 'rooted', image: artNature,
    always: 'Your Entities with a told Chapter under them are charming.',
    awakened: 'Your sure hits get +1 and your Entities are charming.',
    flavor: 'Every fallen leaf becomes the ground the next one stands on.',
  },
  {
    id: 'SCAPE-04', name: 'The Starwright Drydock', title: 'Where every ship is rebuilt', domain: 'Tech', perk: 'forge', image: artTech,
    always: 'Your Entities that hold a Relic are brave.',
    awakened: 'Your Entities that hold a Relic get +1.',
    flavor: 'Bring me what’s broken. We’ll send it back to the stars.',
  },
]

export const SCAPE_BY_ID: Record<string, Scape> = Object.fromEntries(SCAPES.map((x) => [x.id, x]))

/** The Scape a deck brings: the one of its main Domain (most cards), if there is one. */
export function scapeFor(cards: string[]): string | undefined {
  const n: Record<string, number> = {}
  for (const id of cards) {
    const d = CARD_BY_ID[id]?.domain
    if (d) n[d] = (n[d] ?? 0) + 1
  }
  const main = Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0]
  return SCAPES.find((x) => x.domain === main)?.id
}

/** A player's Scape, if Scapes are on and they have one. */
export function scapeOf(s: GameState, p: PlayerIdx): Scape | null {
  const id = s.players[p].scape
  return RULES.scapes && id ? SCAPE_BY_ID[id] ?? null : null
}

/** Is the player's Scape awakened (3+ of their Values revealed)? */
export function scapeAwake(s: GameState, p: PlayerIdx): boolean {
  if (!scapeOf(s, p)) return false
  return s.players[p].essenceStack.filter((e) => e.up).length >= RULES.scapeAwakenAt
}

/** Is this always-on perk working for the player? */
export function scapeAlways(s: GameState, p: PlayerIdx, perk: ScapePerk): boolean {
  return scapeOf(s, p)?.perk === perk
}

/** Is this awakened perk working for the player? */
export function scapeAwakened(s: GameState, p: PlayerIdx, perk: ScapePerk): boolean {
  return scapeOf(s, p)?.perk === perk && scapeAwake(s, p)
}

/** Traits the player's Scape gives one of their imagined Entities (read by the continuous layers in effects.ts). */
export function scapeTraits(s: GameState, p: PlayerIdx, uid: string): string[] {
  const out: string[] = []
  if (scapeAwakened(s, p, 'encore')) out.push('brave')
  if (SCAPE_TUNING.encoreAwakenCharming && scapeAwakened(s, p, 'encore')) out.push('charming')
  if (SCAPE_TUNING.stargazeFated && scapeAwakened(s, p, 'stargaze')) out.push('fated')
  if (SCAPE_TUNING.groveAwakenCharming && scapeAwakened(s, p, 'rooted')) out.push('charming')
  if (scapeAlways(s, p, 'rooted') && s.players[p].stories.some((st) => top(st).uid === uid && (st.lost?.length ?? 0) > 0)) out.push('charming')
  if (SCAPE_TUNING.drydockBrave && scapeAlways(s, p, 'forge') && s.players[p].stories.some((st) => top(st).uid === uid && st.relic)) out.push('brave')
  return out
}

/** The Starwright Drydock awakened: +N to the player's Entities that hold a Relic (read by computeField). */
export const scapeRelicBonus = (s: GameState, p: PlayerIdx) => (scapeAwakened(s, p, 'forge') ? SCAPE_TUNING.drydockRelic : 0)

/** +N to the player's sure hits from their Scape. */
export const scapeSureBonus = (s: GameState, p: PlayerIdx | null) => (p !== null && scapeAwakened(s, p, 'rooted') ? SCAPE_TUNING.groveSure : 0)

/** How many cards one Dare flips for the player. */
export const dareFlips = (s: GameState, p: PlayerIdx) => (scapeAlways(s, p, 'stargaze') ? RULES.observatoryDareFlips : 1)
