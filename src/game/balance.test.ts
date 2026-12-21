import { describe, expect, it } from 'vitest'
import { CARD_BY_ID, STARTER_DECKS } from './cards'
import { playGame } from './sim'
import { RULES } from './engine'
import { SCAPE_TUNING } from './scapes'

// Round robin of the stock decks, bot vs bot (normal):
//   BALANCE=1 GAMES=200 SHARD=0/4 OUT=tmp/rr-0.json npx vitest run src/game/balance.test.ts
// DECKS=music,fate limits the decks; FOCUS=tech plays only that deck's pairs; RULES_JSON='{"dare":false}' flips switches. Merge shards with scripts/balance-report.mjs.
const proc = (globalThis as { process?: { env: Record<string, string | undefined> } }).process
const env = proc?.env ?? {}

describe.skipIf(!env.BALANCE)('round robin', () => {
  it('plays every pair of decks', async () => {
    Object.assign(RULES, JSON.parse(env.RULES_JSON ?? '{}'))
    Object.assign(SCAPE_TUNING, JSON.parse(env.SCAPE_JSON ?? '{}'))
    // CARD_PATCH='{"SOFA-160":{"stars":1}}' changes card numbers; DECK_PATCH='{"fate-gamblers":{"cards":[...]}}' swaps deck lists
    for (const [id, patch] of Object.entries(JSON.parse(env.CARD_PATCH ?? '{}'))) Object.assign(CARD_BY_ID[id], patch)
    for (const [id, patch] of Object.entries(JSON.parse(env.DECK_PATCH ?? '{}'))) Object.assign(STARTER_DECKS[id], patch)
    const ids = env.DECKS ? env.DECKS.split(',') : Object.keys(STARTER_DECKS)
    const games = Number(env.GAMES ?? 200)
    const [k, n] = (env.SHARD ?? '0/1').split('/').map(Number)
    const pairs: [string, string][] = []
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) pairs.push([ids[i], ids[j]])
    if (env.MIRROR) for (const id of ids) pairs.push([id, id])
    // FOCUS=tech keeps only the pairs with that deck (a new deck against the field)
    if (env.FOCUS) pairs.splice(0, pairs.length, ...pairs.filter((p) => p.includes(env.FOCUS!)))
    const out: unknown[] = []
    pairs.forEach(([a, b], pi) => {
      if (pi % n !== k) return
      const A = STARTER_DECKS[a], B = STARTER_DECKS[b]
      for (let g = 0; g < games; g++) {
        const seed = (Math.imul(pi + 1, 0x9e3779b1) + Math.imul(g + 1, 0x85ebca6b)) | 0
        const r = playGame({ seed, decks: [A.cards, B.cards], extras: [A.subconscious, B.subconscious], levels: ['normal', 'normal'], swap: g % 2 === 1 })
        out.push({ a, b, w: r.winnerDeck, f: r.firstDeck, t: r.turns, h: r.heart, sh: r.sharedHeart, p: r.playedBy })
      }
    })
    const fs = await import('node:fs')
    fs.writeFileSync(env.OUT ?? 'tmp/rr.json', JSON.stringify(out))
    expect(out.length).toBeGreaterThan(0)
  }, 7_200_000)
})
