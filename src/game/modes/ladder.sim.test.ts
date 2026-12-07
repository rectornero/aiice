import { describe, expect, it } from 'vitest'
import { botPolicyFor } from '../bot'
import { STARTER_DECKS } from '../cards'
import { gameSeed, playArena } from '../arena'
import { opponentPolicy } from './opponents'
import { RIVALS } from './road'

// Rival Road difficulty: LADDER=1 RIVALS=mira-1,haru GAMES=150 npx vitest run src/game/modes/ladder.sim.test.ts
// Each rival (its deck and its bot) plays the three starter decks driven by the normal bot, a stand-in for a
// player who knows the rules. Prints "LADDER <rival> <rival wins>/<games> avgTurns".
const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {}

describe.skipIf(!env.LADDER)('rival ladder', () => {
  it('measures', () => {
    const games = Number(env.GAMES ?? 60)
    const pick = env.RIVALS?.split(',')
    const you = botPolicyFor('normal')
    for (const r of RIVALS.filter((x) => !pick || pick.includes(x.id))) {
      const bot = opponentPolicy(r.opponent)
      let wins = 0
      let n = 0
      let turns = 0
      const per: string[] = []
      for (const key of ['music', 'fate', 'nature']) {
        let w = 0
        for (let g = 0; g < games; g++) {
          const res = playArena({ seed: gameSeed(777, g + n), decks: [r, STARTER_DECKS[key]], bots: [bot, you], swap: g % 2 === 1 })
          if (res.winner === 0) { wins++; w++ }
          turns += res.turns
        }
        n += games
        per.push(`${key} ${w}/${games}`)
      }
      process.stdout.write(`\nLADDER ${r.id} ${wins}/${n} (${((100 * wins) / n).toFixed(0)}%) turns ${(turns / n).toFixed(1)} | ${per.join(', ')}\n`)
    }
    expect(true).toBe(true)
  }, 7_200_000)
})
