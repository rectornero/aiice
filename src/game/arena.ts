// Plays one game between any two bot policies (the simulator's playGame takes bot levels only).
// Used by the game modes' tuning tests: rival ladders, draft decks, the hard bot.

import { extraDeckFor } from './cards'
import { whoMustAct, type BotPolicy } from './driver'
import { newGame, reduce, type PlayerIdx } from './engine'

export interface ArenaDeck { cards: string[]; subconscious?: string[] }

export interface ArenaResult {
  /** index of the winning side (0 = sides[0]), null for a draw */
  winner: 0 | 1 | null
  turns: number
  /** Values the winner still had face down */
  winnerEssence: number
}

/** Side i sits in seat (i + swap) % 2. Throws if a policy returns an illegal action. */
export function playArena(opts: { seed: number; decks: [ArenaDeck, ArenaDeck]; bots: [BotPolicy, BotPolicy]; swap?: boolean; maxTurns?: number }): ArenaResult {
  const sideAt = (seat: PlayerIdx): 0 | 1 => ((seat + (opts.swap ? 1 : 0)) % 2) as 0 | 1
  const d = [opts.decks[sideAt(0)], opts.decks[sideAt(1)]]
  let s = newGame({
    seed: opts.seed,
    decks: [d[0].cards, d[1].cards],
    extras: [extraDeckFor(d[0].cards, d[0].subconscious), extraDeckFor(d[1].cards, d[1].subconscious)],
    names: ['A', 'B'],
  })
  const max = opts.maxTurns ?? 80
  for (let i = 0; i < 20_000 && s.winner === null && s.turn <= max; i++) {
    const p = whoMustAct(s)
    if (p === null) break
    const a = opts.bots[sideAt(p)](s, p)
    const next = a ? reduce(s, a) : s
    if (next === s) throw new Error(`illegal or no action on turn ${s.turn}: ${JSON.stringify(a)}`)
    s = next
  }
  const w = s.winner
  return { winner: w === null ? null : sideAt(w), turns: s.turn, winnerEssence: w === null ? 0 : s.players[w].essence }
}

/** Mixes seeds the same way for every caller. */
export const gameSeed = (seed: number, g: number) => (Math.imul(seed ^ 0x5bd1e995, 31) + Math.imul(g + 1, 0x9e3779b1)) | 0
