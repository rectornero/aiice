// Values lab: how much does the way you pick your 5 Values decide the game, under each setup rule?
// Run: VALUES_LAB=1 npx vitest run src/game/values-lab.test.ts
//   LAB_GAMES=40 (per deck pairing, strategy and rule), LAB_SETUPS=pick,random,split,peek, LAB_SHARD=0/4, LAB_OUT=tmp/values-0.json
// Merge shards with: node scripts/values-lab-report.mjs tmp/values-*.json
// "Make the Value pick less obvious" thread, 2026-12-07. Each player of a game picks its Values one way;
// the challenger strategy plays against the bot's own pick, on every pairing of the stock decks, from both seats.

import { describe, expect, it } from 'vitest'
import { CARD_BY_ID, STARTER_DECKS } from './cards'
import { RULES, hasHeartMark, type CardInst, type GameState, type PlayerIdx } from './engine'
import { playGame, type ValuesPicker } from './sim'

const proc = (globalThis as { process?: { env: Record<string, string | undefined> } }).process
const env = proc?.env ?? {}

const find = (s: GameState, p: PlayerIdx, uid: string): CardInst => {
  const pl = s.players[p]
  return [...pl.memories, ...pl.thoughts].find((c) => c.uid === uid)!
}
/** a card's "level": its Chapter for Entities; Words and Relics count as 1.5 (no Story needed, but no body either) */
const level = (c: CardInst) => { const d = CARD_BY_ID[c.cardId]; return d.type === 'Entity' ? d.chapter : 1.5 }
const stars = (c: CardInst) => CARD_BY_ID[c.cardId].stars + (hasHeartMark(c) ? 1 : 0)
const by = (score: (c: CardInst) => number): ValuesPicker => (s, p, opts) =>
  [...opts].sort((a, b) => score(find(s, p, b)) - score(find(s, p, a)) || a.localeCompare(b)).slice(0, RULES.startingEssence)

/** Value-pick strategies a player could use. 'bot' = the bot's own pick (weak cards, keep stars and Hearts in Memories). */
export const STRATEGIES: Record<string, ValuesPicker | undefined> = {
  bot: undefined,
  // Nero's "obvious" pick: hide the high-Chapter cards you don't want to draw early (swap them back once revealed)
  high: by((c) => level(c) * 10 - stars(c)),
  // the opposite: hide Chapter 1s, keep the big ones in Memories
  low: by((c) => -level(c) * 10 - stars(c)),
  // keep the flip stars: hide the 0-star cards first
  nostars: by((c) => -stars(c) * 10 + level(c)),
  random: (s, p, opts) => {
    let x = (s.rng ^ (p + 1) * 0x9e3779b1) >>> 0
    const r = () => ((x = (Math.imul(x ^ (x >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) >>> 0) / 2 ** 32)
    return [...opts].map((u) => [r(), u] as const).sort((a, b) => a[0] - b[0]).slice(0, RULES.startingEssence).map((e) => e[1])
  },
}

describe.skipIf(!env.VALUES_LAB)('values lab', () => {
  it('plays every strategy against the bot pick under each setup rule', async () => {
    const setups = (env.LAB_SETUPS ?? 'pick,random,split,peek').split(',') as (typeof RULES.valuesSetup)[]
    const strategies = (env.LAB_STRATS ?? Object.keys(STRATEGIES).join(',')).split(',')
    const games = Number(env.LAB_GAMES ?? 40)
    const [k, n] = (env.LAB_SHARD ?? '0/1').split('/').map(Number)
    const ids = Object.keys(STARTER_DECKS)
    const pairs: [string, string][] = []
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) pairs.push([ids[i], ids[j]])
    const saved = RULES.valuesSetup
    const out: unknown[] = []
    try {
      for (const setup of setups) {
        RULES.valuesSetup = setup
        for (const strat of strategies) {
          if (setup === 'random' && strat !== 'bot') continue // no pick to make
          pairs.forEach(([a, b], pi) => {
            if (pi % n !== k) return
            const A = STARTER_DECKS[a], B = STARTER_DECKS[b]
            for (let g = 0; g < games; g++) {
              const seed = (Math.imul(pi + 1, 0x9e3779b1) + Math.imul(g + 1, 0x85ebca6b)) | 0
              // even games: the challenger plays deck a; odd: deck b. Seats alternate every two games.
              const ch = (g % 2) as 0 | 1
              const pickValues: [ValuesPicker | undefined, ValuesPicker | undefined] = [undefined, undefined]
              pickValues[ch] = STRATEGIES[strat]
              const r = playGame({
                seed, decks: [A.cards, B.cards], extras: [A.subconscious, B.subconscious], levels: ['normal', 'normal'],
                swap: (g >> 1) % 2 === 1, chooseValues: true, pickValues,
              })
              out.push({ setup, strat, a, b, ch, w: r.winnerDeck, f: r.firstDeck, t: r.turns, h: r.heart, ev: r.winnerEssence })
            }
          })
        }
      }
    } finally {
      RULES.valuesSetup = saved
    }
    const fs = await import('node:fs')
    fs.mkdirSync('tmp', { recursive: true })
    fs.writeFileSync(env.LAB_OUT ?? 'tmp/values.json', JSON.stringify(out))
    expect(out.length).toBeGreaterThan(0)
  }, 7_200_000)
})
