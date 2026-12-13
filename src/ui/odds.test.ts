import { describe, expect, it } from 'vitest'
import { flipOdds } from './odds'
import { newGame } from '../game/engine'
import { starterDecks } from '../game/decks'
import { extraDeckFor } from '../game/cards'

describe('flip odds', () => {
  const [a, b] = starterDecks()
  const s = newGame({ seed: 3, decks: [a.cards, b.cards], extras: [extraDeckFor(a.cards, a.subconscious), extraDeckFor(b.cards, b.subconscious)], names: ['A', 'B'] })

  it('averages the stars left in Memories', () => {
    const o = flipOdds(s, 0, 2)
    expect(o.n).toBe(2)
    expect(o.avgStars).toBeGreaterThanOrEqual(0)
    expect(o.avgStars).toBeLessThanOrEqual(4)
  })

  it('gives a heart chance between 0 and 1 that grows with more flips', () => {
    const one = flipOdds(s, 0, 1)
    const three = flipOdds(s, 0, 3)
    expect(one.heartChance).toBeGreaterThanOrEqual(0)
    expect(three.heartChance).toBeLessThanOrEqual(1)
    if (one.hearts) expect(three.heartChance).toBeGreaterThan(one.heartChance)
  })

  it('is certain when every card left is a Heart card, and empty when nothing is left', () => {
    const pl = s.players[0]
    const heartsOnly = { ...s, players: [{ ...pl, memories: [{ uid: 'h1', cardId: 'SOFA-002' }, { uid: 'h2', cardId: 'SOFA-004' }], extra: [] }, s.players[1]] as typeof s.players }
    const o = flipOdds(heartsOnly, 0, 1)
    expect(o.hearts).toBe(2)
    expect(o.heartChance).toBe(1)
    expect(o.avgStars).toBe(1)
    const empty = { ...s, players: [{ ...pl, memories: [], extra: [] }, s.players[1]] as typeof s.players }
    expect(flipOdds(empty, 0, 2)).toEqual({ n: 0, avgStars: 0, hearts: 0, heartChance: 0 })
  })

  it('counts a Heart chance without replacement', () => {
    const pl = s.players[0]
    // 1 Heart card among 4: flipping 2 finds it half the time
    const mem = [{ uid: 'a', cardId: 'SOFA-002' }, { uid: 'b', cardId: 'SOFA-008' }, { uid: 'c', cardId: 'SOFA-008' }, { uid: 'd', cardId: 'SOFA-008' }]
    const t = { ...s, players: [{ ...pl, memories: mem, extra: [] }, s.players[1]] as typeof s.players }
    expect(flipOdds(t, 0, 2).heartChance).toBeCloseTo(0.5)
  })
})
