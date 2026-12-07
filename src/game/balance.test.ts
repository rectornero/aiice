import { describe, expect, it } from 'vitest'
import { CARD_BY_ID, STARTER_DECKS, type Card } from './cards'
import { HEART_MARKS, RULES } from './engine'
import { SCAPE_BY_ID, SCAPE_TUNING } from './scapes'
import { playGame } from './sim'

// Round-robin balance run: every deck against every deck, both seats, normal bot vs normal bot.
//   BALANCE=1 GAMES=200 npx vitest run src/game/balance.test.ts
// Options (env):
//   GAMES        games per pairing (seats alternate), default 200
//   DECKS        comma-separated STARTER_DECKS ids, default all of them
//   MIRRORS=1    also play each deck against itself
//   SLICE=i/n    run only pairings i, i+n, i+2n... (to spread a run over several processes)
//   RULES_JSON   RULES overrides, e.g. {"secondPlayerExtraCard":false}
//   CARDS_JSON   card overrides by id, e.g. {"SOFA-030":{"sure":3}}
//   SCAPES_JSON  Scape overrides by id, e.g. {"SCAPE-02":{"perk":"none"}} turns its perks off
//   DECKS_JSON   deck overrides by id, e.g. {"music":{"cards":[...],"subconscious":[...]}}
//   OUT          file to write the raw results to (JSON), read by scripts/balance-report.mjs
const proc = (globalThis as { process?: { env: Record<string, string | undefined>; stdout: { write(s: string): void } } }).process
const env = proc?.env ?? {}

export interface PairResult {
  a: string
  b: string
  games: number
  /** wins of deck a, of deck b, draws */
  wins: [number, number]
  draws: number
  /** decided games the first player won */
  firstWins: number
  turns: number
  valuesLeft: [number, number]
  dares: [number, number]
  /** per deck id: card id -> [games it was played in, of those won] */
  cards: Record<string, Record<string, [number, number]>>
}

describe.skipIf(!env.BALANCE)('balance round robin', () => {
  it('plays every pairing', async () => {
    const games = Number(env.GAMES ?? 200)
    const ids = env.DECKS ? env.DECKS.split(',') : Object.keys(STARTER_DECKS)
    const base = { ...RULES }
    Object.assign(RULES, JSON.parse(env.RULES_JSON ?? '{}'))
    const cardBase: Record<string, Card> = {}
    for (const [id, patch] of Object.entries(JSON.parse(env.CARDS_JSON ?? '{}') as Record<string, Partial<Card>>)) {
      cardBase[id] = { ...CARD_BY_ID[id] }
      Object.assign(CARD_BY_ID[id], patch)
    }
    const scapeBase = Object.fromEntries(Object.entries(SCAPE_BY_ID).map(([id, x]) => [id, { ...x }]))
    for (const [id, patch] of Object.entries(JSON.parse(env.SCAPES_JSON ?? '{}') as Record<string, object>)) Object.assign(SCAPE_BY_ID[id], patch)
    const tuningBase = { ...SCAPE_TUNING }
    Object.assign(SCAPE_TUNING, JSON.parse(env.TUNING_JSON ?? '{}'))
    const deckPatch = JSON.parse(env.DECKS_JSON ?? '{}') as Record<string, { cards?: string[]; subconscious?: string[] }>
    const deck = (id: string) => ({ ...STARTER_DECKS[id], ...deckPatch[id] })
    HEART_MARKS.clear()
    const pairs: [string, string][] = []
    for (let i = 0; i < ids.length; i++) for (let j = i + (env.MIRRORS ? 0 : 1); j < ids.length; j++) pairs.push([ids[i], ids[j]])
    const [si, sn] = (env.SLICE ?? '0/1').split('/').map(Number)
    const out: PairResult[] = []
    const t0 = Date.now()
    for (let k = si; k < pairs.length; k += sn) {
      const [a, b] = pairs[k]
      const r: PairResult = { a, b, games, wins: [0, 0], draws: 0, firstWins: 0, turns: 0, valuesLeft: [0, 0], dares: [0, 0], cards: { [a]: {}, [b]: {} } }
      const da = deck(a)
      const db = deck(b)
      for (let g = 0; g < games; g++) {
        const seed = (Math.imul(k + 1, 0x9e3779b1) + Math.imul(g + 1, 0x85ebca6b)) | 0
        const rec = playGame({ seed, decks: [da.cards, db.cards], extras: [da.subconscious, db.subconscious], levels: ['normal', 'normal'], swap: g % 2 === 1 })
        r.turns += rec.turns
        r.valuesLeft[0] += rec.valuesLeft[0]
        r.valuesLeft[1] += rec.valuesLeft[1]
        r.dares[0] += rec.dares[0]
        r.dares[1] += rec.dares[1]
        if (rec.winnerDeck === null) r.draws++
        else {
          r.wins[rec.winnerDeck]++
          if (rec.winnerDeck === rec.firstDeck) r.firstWins++
        }
        // a mirror stores both sides under one id
        ;([0, 1] as const).forEach((side) => {
          const tbl = r.cards[side === 0 ? a : b]
          for (const id of Object.keys(rec.playedBy[side])) {
            const row = (tbl[id] ??= [0, 0])
            row[0]++
            if (rec.winnerDeck === side) row[1]++
          }
        })
      }
      out.push(r)
      proc?.stdout.write(`  ${a} vs ${b}: ${r.wins[0]}-${r.wins[1]} (${r.draws} draws), first player ${r.firstWins}, ${(r.turns / games).toFixed(1)} turns  [${((Date.now() - t0) / 1000).toFixed(0)} s]\n`)
    }
    Object.assign(RULES, base)
    for (const [id, c] of Object.entries(cardBase)) Object.assign(CARD_BY_ID[id], c)
    Object.assign(SCAPE_TUNING, tuningBase)
    for (const [id, x] of Object.entries(scapeBase)) Object.assign(SCAPE_BY_ID[id], x)
    if (env.OUT) {
      const fs = await import('node:fs')
      fs.writeFileSync(env.OUT, JSON.stringify(out))
    }
    expect(out.length).toBeGreaterThan(0)
  }, 24 * 3_600_000)
})
