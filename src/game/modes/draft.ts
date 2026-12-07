// Dream Draft: build a deck on the spot. Twenty times, three cards are shown and you keep one.
// The cards you pass sink into your Subconscious: the best 10 of them become it.
// Then you play a run of three matches against rivals who drafted too.
// Offers are free and seeded (no packs to buy, nothing timed); the same seed always gives the same draft.

import { CARDS, CARD_BY_ID, type Card, type Domain } from '../cards'
import { DECK_RULES } from '../decks'
import { cardRating } from './ratings'

export const DRAFT = {
  picks: DECK_RULES.size,
  offer: 3,
  /** from this pick on, two of the three cards come from your two main Domains */
  focusFrom: 6,
  /** at least this many Chapter 1 Entities: the offers make sure you can reach it */
  minChapter1: 7,
  /** matches in one draft run */
  runLength: 3,
  /** Star budget (Nero, 2026-12-07, balance thread): a main deck holds at most 20 Fate stars. Offers only show cards
   *  that still fit, keeping 1 star back for each Chapter 1 Entity you still need. */
  maxStars: DECK_RULES.maxStars,
}

export const starsOf = (ids: string[]) => ids.reduce((n, id) => n + (CARD_BY_ID[id]?.stars ?? 0), 0)

/** how often a card of each rarity turns up (commons most) */
const RARITY_WEIGHT: Record<string, number> = { C: 6, R: 3, SR: 2, UR: 1 }

export const DRAFT_POOL: Card[] = CARDS.filter((c) => (DECK_RULES.playableTypes as readonly string[]).includes(c.type))

export interface DraftState {
  seed: number
  picks: string[]
  passed: string[]
  /** the three cards on offer now (empty when the draft is done) */
  offer: string[]
}

function mulberry(seed: number) {
  let t = seed | 0
  return () => {
    t = (t + 0x6d2b79f5) | 0
    let x = Math.imul(t ^ (t >>> 15), t | 1)
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61)
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296
  }
}

const count = (ids: string[], id: string) => ids.reduce((n, x) => n + (x === id ? 1 : 0), 0)
const isCh1 = (c: Card) => c.type === 'Entity' && c.chapter === 1

/** The player's (or a bot's) two main Domains so far, most cards first. */
export function mainDomains(picks: string[]): Domain[] {
  const n: Partial<Record<Domain, number>> = {}
  for (const id of picks) { const d = CARD_BY_ID[id]?.domain; if (d) n[d] = (n[d] ?? 0) + 1 }
  return (Object.entries(n) as [Domain, number][]).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([d]) => d)
}

function weightedPick(cands: Card[], r: () => number): Card | undefined {
  const total = cands.reduce((n, c) => n + (RARITY_WEIGHT[c.rarity ?? 'C'] ?? 1), 0)
  let x = r() * total
  for (const c of cands) {
    x -= RARITY_WEIGHT[c.rarity ?? 'C'] ?? 1
    if (x <= 0) return c
  }
  return cands[cands.length - 1]
}

/** The three cards offered at the current pick. Deterministic from the seed and the picks so far. */
export function makeOffer(seed: number, picks: string[]): string[] {
  const r = mulberry(seed ^ Math.imul(picks.length + 1, 0x9e3779b1))
  const left = DRAFT.picks - picks.length
  if (left <= 0) return []
  const ch1 = picks.filter((id) => isCh1(CARD_BY_ID[id])).length
  const needCh1 = Math.max(0, DRAFT.minChapter1 - ch1)
  const budget = DRAFT.maxStars - starsOf(picks)
  // stars kept back for the Chapter 1 Entities still needed after this card
  const fits = (c: Card) => c.stars + Math.max(0, needCh1 - (isCh1(c) ? 1 : 0)) <= budget
  const can = (c: Card, taken: string[]) => count(picks, c.id) < DECK_RULES.maxCopies && !taken.includes(c.id) && fits(c)
  const domains = picks.length >= DRAFT.focusFrom ? mainDomains(picks) : []
  const out: string[] = []
  for (let i = 0; i < DRAFT.offer; i++) {
    let filter = (c: Card) => can(c, out)
    // running short of picks: every card offered starts a Story
    if (needCh1 >= left) filter = (c) => can(c, out) && isCh1(c)
    // one of the three is a Chapter 1 Entity while you still need some
    else if (needCh1 > 0 && i === 0) filter = (c) => can(c, out) && isCh1(c)
    const focused = domains.length && i < 2 ? (c: Card) => filter(c) && domains.includes(c.domain) : filter
    const c = weightedPick(DRAFT_POOL.filter(focused), r) ?? weightedPick(DRAFT_POOL.filter(filter), r) ?? weightedPick(DRAFT_POOL.filter((x) => can(x, out)), r)
    if (c) out.push(c.id)
  }
  return out
}

export function newDraft(seed: number): DraftState {
  return { seed, picks: [], passed: [], offer: makeOffer(seed, []) }
}

/** Keep one card of the offer; the other two are passed. */
export function pickCard(d: DraftState, cardId: string): DraftState {
  if (!d.offer.includes(cardId)) return d
  const picks = [...d.picks, cardId]
  const passed = [...d.passed, ...d.offer.filter((id, i) => i !== d.offer.indexOf(cardId))]
  return { ...d, picks, passed, offer: makeOffer(d.seed, picks) }
}

export const draftDone = (d: DraftState) => d.picks.length >= DRAFT.picks

/** The best 10 passed cards (at most 2 copies across deck and Subconscious), topped up from the pool if needed. */
export function subconsciousFrom(picks: string[], passed: string[]): string[] {
  const doms = mainDomains(picks)
  const score = (id: string) => cardRating(id) + (doms.includes(CARD_BY_ID[id].domain) ? 1 : 0)
  const sub: string[] = []
  const room = (id: string) => count(picks, id) + count(sub, id) < DECK_RULES.maxCopies
  for (const id of [...passed].sort((a, b) => score(b) - score(a))) {
    if (sub.length >= DECK_RULES.subconsciousSize) break
    if (room(id)) sub.push(id)
  }
  for (const c of [...DRAFT_POOL].sort((a, b) => score(b.id) - score(a.id))) {
    while (sub.length < DECK_RULES.subconsciousSize && room(c.id)) sub.push(c.id)
  }
  return sub
}

/** How much a drafting bot wants a card now: its rating, Domain fit and what the deck still lacks. */
export function botWant(picks: string[], id: string): number {
  const c = CARD_BY_ID[id]
  let v = cardRating(id)
  // stars are the budget: spend them about evenly over the picks left
  const left = DRAFT.picks - picks.length
  const perPick = (DRAFT.maxStars - starsOf(picks)) / Math.max(1, left)
  v -= Math.max(0, c.stars - perPick) * 0.8
  const doms = mainDomains(picks)
  if (picks.length >= 3 && doms.length) v += doms[0] === c.domain ? 1.2 : doms[1] === c.domain ? 0.5 : -0.6
  const ch1 = picks.filter((x) => isCh1(CARD_BY_ID[x])).length
  if (isCh1(c) && ch1 < DRAFT.minChapter1) v += 0.6
  const spells = picks.filter((x) => CARD_BY_ID[x].type !== 'Entity').length
  if (c.type !== 'Entity' && spells >= 5) v -= 1
  if (c.type === 'Entity' && c.chapter >= 3 && picks.some((x) => CARD_BY_ID[x].chapter >= 3)) v -= 0.8
  return v
}

/** A whole draft played by a bot: its deck and Subconscious. */
export function botDraft(seed: number): { cards: string[]; subconscious: string[] } {
  let d = newDraft(seed)
  while (!draftDone(d)) {
    const best = [...d.offer].sort((a, b) => botWant(d.picks, b) - botWant(d.picks, a))[0]
    d = pickCard(d, best)
  }
  return { cards: d.picks, subconscious: subconsciousFrom(d.picks, d.passed) }
}

/** The run's rival decks, one per match, each from its own seed. */
export const rivalSeeds = (seed: number) => Array.from({ length: DRAFT.runLength }, (_, i) => (Math.imul(seed + 1, 0x85ebca6b) ^ Math.imul(i + 1, 0xc2b2ae35)) | 0)
