import { describe, expect, it } from 'vitest'
import { CARD_BY_ID } from '../cards'
import { validateDeck } from '../decks'
import { DRAFT, starsOf, botDraft, draftDone, makeOffer, newDraft, pickCard, rivalSeeds, subconsciousFrom } from './draft'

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
      expect(starsOf(d.picks)).toBeLessThanOrEqual(DRAFT.maxStars)
      const ch1 = d.picks.filter((id) => CARD_BY_ID[id].type === 'Entity' && CARD_BY_ID[id].chapter === 1).length
      expect(ch1).toBeGreaterThanOrEqual(DRAFT.minChapter1)
    }
  })
  it('a drafter who always takes the most stars still ends within the star budget', () => {
    for (let seed = 1; seed < 100; seed++) {
      let d = newDraft(seed)
      while (!draftDone(d)) d = pickCard(d, [...d.offer].sort((a, b) => CARD_BY_ID[b].stars - CARD_BY_ID[a].stars)[0])
      expect(starsOf(d.picks)).toBeLessThanOrEqual(DRAFT.maxStars)
      expect(d.picks).toHaveLength(DRAFT.picks)
      expect(validateDeck(d.picks, subconsciousFrom(d.picks, d.passed)).problems).toEqual([])
    }
  })
  it('bot drafts are legal', () => {
    for (const seed of rivalSeeds(99)) {
      const d = botDraft(seed)
      expect(validateDeck(d.cards, d.subconscious).problems).toEqual([])
      expect(starsOf(d.cards)).toBeLessThanOrEqual(DRAFT.maxStars)
    }
  })
  it('ignores a pick that is not on offer', () => {
    const d = newDraft(5)
    expect(pickCard(d, 'nope')).toBe(d)
  })
})
