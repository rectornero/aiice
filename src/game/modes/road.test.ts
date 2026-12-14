import { describe, expect, it } from 'vitest'
import { validateDeck } from '../decks'
import { DRAFT, starsOf } from './draft'
import { RIVALS, isOpen, recordGame, starsFor, totalStars, type RoadProgress } from './road'

describe('Rival Road', () => {
  it.each(RIVALS.map((r) => [r.id, r] as const))('%s has a legal deck', (_, r) => {
    const check = validateDeck(r.cards, r.subconscious)
    expect(check.problems).toEqual([])
    // the star budget (Nero, 2026-12-07): at most 20 stars in the main deck
    expect(starsOf(r.cards)).toBeLessThanOrEqual(DRAFT.maxStars)
  })
  it('rival ids are unique', () => {
    expect(new Set(RIVALS.map((r) => r.id)).size).toBe(RIVALS.length)
  })
  it('stars and unlocks', () => {
    expect([starsFor(5), starsFor(4), starsFor(3), starsFor(2), starsFor(0)]).toEqual([3, 2, 2, 1, 1])
    let p: RoadProgress = { stars: {}, record: {} }
    expect(isOpen(p, 0)).toBe(true)
    expect(isOpen(p, 1)).toBe(false)
    p = recordGame(p, RIVALS[0].id, false, 0)
    expect(isOpen(p, 1)).toBe(false)
    p = recordGame(p, RIVALS[0].id, true, 3)
    expect(isOpen(p, 1)).toBe(true)
    p = recordGame(p, RIVALS[0].id, true, 1)
    expect(totalStars(p)).toBe(2)
    expect(p.record[RIVALS[0].id]).toEqual({ won: 2, played: 3 })
  })
})
