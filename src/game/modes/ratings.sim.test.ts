import { describe, expect, it } from 'vitest'
import { botPolicyFor } from '../bot'
import { CARD_BY_ID } from '../cards'
import { gameSeed, playArena } from '../arena'
import { botDraft, mainDomains } from './draft'
import { cardRating } from './ratings'

// Measures draft ratings: RATINGS=1 GAMES=3000 SHARD=0 npx vitest run src/game/modes/ratings.sim.test.ts
// Bots draft decks (with the current ratings), play them normal vs normal, and each card is scored by the
// win rate of the decks that held it. Prints JSON lines "RATING {...}" (wins, games per card) to merge.
const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {}

describe.skipIf(!env.RATINGS)('draft ratings', () => {
  it('measures', () => {
    const games = Number(env.GAMES ?? 400)
    const shard = Number(env.SHARD ?? 0)
    const bot = botPolicyFor('normal')
    const tally: Record<string, [number, number]> = {}
    const domains: Record<string, [number, number]> = {}
    for (let g = 0; g < games; g++) {
      const seed = gameSeed(9000 + shard, g)
      const a = botDraft(seed)
      const b = botDraft(seed ^ 0x2545f491)
      const r = playArena({ seed, decks: [a, b], bots: [bot, bot], swap: g % 2 === 1 })
      if (r.winner === null) continue
      ;[a, b].forEach((d, i) => {
        const dk = mainDomains(d.cards).join('+')
        const dt = (domains[dk] ??= [0, 0])
        dt[1]++
        if (r.winner === i) dt[0]++
        for (const id of d.cards) {
          const t = (tally[id] ??= [0, 0])
          t[1]++
          if (r.winner === i) t[0]++
        }
      })
    }
    process.stdout.write(`\nRATING ${JSON.stringify(tally)}\nDOMAINS ${JSON.stringify(domains)}\n`)
    expect(Object.keys(tally).length).toBeGreaterThan(0)
    void cardRating
    void CARD_BY_ID
  }, 7_200_000)
})
