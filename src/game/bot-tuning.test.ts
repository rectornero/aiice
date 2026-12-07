import { describe, expect, it } from 'vitest'
import { CARD_BY_ID, STARTER_DECKS } from './cards'
import { flipDistForTest, LEGACY_TUNING, normalPolicyWith } from './bot'
import { gameSeed, playArena } from './arena'
import { hasSurgeMark, newGame, type CardInst } from './engine'

const music = STARTER_DECKS.music
const fate = STARTER_DECKS.fate

/** Monte Carlo of the engine's flip: flip n, each ⚡ Surge flips one more (at most 5 more). */
function simulateFlip(pile: CardInst[], n: number, runs: number) {
  let x = 12345
  const r = () => ((x = (x * 48271) % 2147483647) / 2147483647)
  const out = new Map<number, number>()
  for (let i = 0; i < runs; i++) {
    const a = [...pile]
    for (let j = a.length - 1; j > 0; j--) { const k = Math.floor(r() * (j + 1)); [a[j], a[k]] = [a[k], a[j]] }
    const flipped = a.slice(0, n)
    let next = n
    let surged = 0
    for (let j = 0; j < flipped.length && surged < 5; j++) {
      if (!hasSurgeMark(flipped[j]) || next >= a.length) continue
      flipped.push(a[next++])
      surged++
    }
    const t = flipped.reduce((m, c) => m + CARD_BY_ID[c.cardId].stars, 0)
    out.set(t, (out.get(t) ?? 0) + 1 / runs)
  }
  return out
}

describe('normal bot tuning', () => {
  it('counts ⚡ Surges exactly in a flip', () => {
    const s = newGame({ seed: 4, decks: [music.cards, fate.cards], names: ['A', 'B'] })
    const pile = s.players[0].memories
    expect(pile.some(hasSurgeMark)).toBe(true)
    for (const n of [1, 2, 3]) {
      const exact = flipDistForTest(s, 0, n)
      const mc = simulateFlip(pile, n, 40_000)
      expect([...exact.values()].reduce((a, b) => a + b, 0)).toBeCloseTo(1, 6)
      for (const t of new Set([...exact.keys(), ...mc.keys()])) expect(Math.abs((exact.get(t) ?? 0) - (mc.get(t) ?? 0))).toBeLessThan(0.015)
    }
    // without Surge counting, the flip is n plain cards
    const plain = flipDistForTest(s, 0, 2, { surges: false })
    const mean = (d: Map<number, number>) => [...d].reduce((m, [t, p]) => m + t * p, 0)
    expect(mean(flipDistForTest(s, 0, 2))).toBeGreaterThan(mean(plain))
  })

  it('the tuned normal bot beats the old one', () => {
    const now = normalPolicyWith({})
    const old = normalPolicyWith(LEGACY_TUNING)
    let wins = 0
    const games = 120
    for (let g = 0; g < games; g++) {
      const decks = [[music, fate], [fate, STARTER_DECKS.nature], [STARTER_DECKS.nature, music]][g % 3] as [typeof music, typeof music]
      const r = playArena({ seed: gameSeed(9, g), decks, bots: [now, old], swap: g % 2 === 1 })
      if (r.winner === 0) wins++
    }
    // measured 66% over 2,400 games (docs/bot.md); 120 games keep this test quick
    expect(wins / games).toBeGreaterThan(0.55)
  }, 60_000)
})
