import { describe, expect, it } from 'vitest'
import { CARD_BY_ID } from '../cards'
import { validateDeck } from '../decks'
import { DRAFT, botDraft, draftDone, makeOffer, newDraft, pickCard, rivalSeeds, subconsciousFrom } from './draft'

describe('Dream Draft', () => {
  it('is deterministic from its seed', () => {
    expect(newDraft(42).offer).toEqual(newDraft(42).offer)
    expect(botDraft(7)).toEqual(botDraft(7))
  })
  it('offers three different cards, never a third copy', () => {
    for (let seed = 1; seed < 60; seed++) {
      let d = newDraft(seed)
      while (!draftDone(d)) {
        expect(d.offer).toHaveLength(DRAFT.offer)
        expect(new Set(d.offer).size).toBe(DRAFT.offer)
        for (const id of d.offer) expect(d.picks.filter((x) => x === id).length).toBeLessThan(2)
        d = pickCard(d, d.offer[seed % 3])
      }
      expect(makeOffer(seed, d.picks)).toEqual([])
    }
  })
  it('every draft ends with a legal deck and enough Chapter 1 Entities, however you pick', () => {
    for (let seed = 1; seed < 200; seed++) {
      let d = newDraft(seed)
      // a stubborn drafter that always takes the last card offered
      while (!draftDone(d)) d = pickCard(d, d.offer[d.offer.length - 1])
      const sub = subconsciousFrom(d.picks, d.passed)
      const check = validateDeck(d.picks, sub)
      expect(check.problems).toEqual([])
      const ch1 = d.picks.filter((id) => CARD_BY_ID[id].type === 'Entity' && CARD_BY_ID[id].chapter === 1).length
      expect(ch1).toBeGreaterThanOrEqual(DRAFT.minChapter1)
    }
  })
  it('bot drafts are legal', () => {
    for (const seed of rivalSeeds(99)) {
      const d = botDraft(seed)
      expect(validateDeck(d.cards, d.subconscious).problems).toEqual([])
    }
  })
  it('ignores a pick that is not on offer', () => {
    const d = newDraft(5)
    expect(pickCard(d, 'nope')).toBe(d)
  })
})
