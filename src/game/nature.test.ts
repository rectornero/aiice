import { describe, expect, it } from 'vitest'
import { CARD_BY_ID, STARTER_DECKS } from './cards'
import { validateDeck } from './decks'
import { attackTargets, newGame, powerBonus, reduce, RULES, top, type CardInst, type GameState, type PlayerIdx } from './engine'

// Nature wave (SOFA-101..118, 2026-12-04): grows from told Chapters, remembers from the Reverie.

let n = 0
const inst = (cardId: string): CardInst => ({ uid: `n${n++}`, cardId })
type Pair<T> = [T, T]
/** field: each Story is its cards (bottom → top); told: told Chapters under the Story with the same index */
function table(o: { field?: Pair<(string | string[])[]>; told?: Pair<number[]>; hand?: Pair<string[]>; memories?: Pair<string[]>; reverie?: Pair<string[]> }): GameState {
  const s = newGame({ seed: 7, decks: [[], []], names: ['A', 'B'] })
  s.active = 0
  s.log = []
  for (const p of [0, 1] as PlayerIdx[]) {
    const pl = s.players[p]
    pl.stories = (o.field?.[p] ?? []).map((x, i) => ({
      id: `st${n++}`, cards: [x].flat().map(inst), startedTurn: 0, movedTurn: 0, attackedTurn: 0,
      lost: Array.from({ length: o.told?.[p]?.[i] ?? 0 }, () => inst('SOFA-101')),
    }))
    pl.thoughts = (o.hand?.[p] ?? []).map(inst)
    pl.memories = (o.memories?.[p] ?? []).map(inst)
    pl.discard = (o.reverie?.[p] ?? []).map(inst)
    pl.essenceStack = Array.from({ length: RULES.startingEssence }, () => ({ c: inst('SOFA-010'), up: false }))
    pl.essence = RULES.startingEssence
    pl.lost = 0
    pl.chants = []
  }
  return structuredClone(s)
}
const on = (s: GameState, cardId: string) => top(s.players.flatMap((p) => p.stories).find((st) => top(st).cardId === cardId)!).uid
const storyOf = (s: GameState, uid: string) => s.players.flatMap((p) => p.stories).find((st) => top(st).uid === uid)!
const hand = (s: GameState, cardId: string, p: PlayerIdx = 0) => s.players[p].thoughts.find((c) => c.cardId === cardId)!
const choose = (s: GameState, player: PlayerIdx, picks: string[]) => reduce(s, { t: 'choose', player, picks })

describe('Nature starter deck', () => {
  it('is 20 + 10 cards with 5 Heart marks and at most 2 copies', () => {
    const d = STARTER_DECKS.nature
    expect(validateDeck(d.cards, d.subconscious)).toMatchObject({ ok: true, problems: [] })
    expect(d.cards.filter((id) => CARD_BY_ID[id].heart)).toHaveLength(5)
  })
  it('has 3 Eclipse cards, never on a Heart card', () => {
    const nature = Object.values(CARD_BY_ID).filter((c) => c.domain === 'Nature')
    expect(nature.filter((c) => c.eclipse)).toHaveLength(3)
    expect(nature.some((c) => c.eclipse && c.heart)).toBe(false)
  })
})

describe('Nature: growing from told Chapters', () => {
  it('Thornwood Warden gets +1 for each told Chapter under its Story', () => {
    const s = table({ field: [[['SOFA-101', 'SOFA-106']], []], told: [[2], []] })
    expect(powerBonus(s, on(s, 'SOFA-106'))).toBe(2)
  })
  it('Sylvara gives every Nature Entity +1 per told Chapter; Marisol gives the others +1', () => {
    const s = table({ field: [[['SOFA-101', 'SOFA-112'], 'SOFA-103', ['SOFA-101', 'SOFA-109']], []], told: [[0, 0, 1], []] })
    expect(powerBonus(s, on(s, 'SOFA-109'))).toBe(1) // Sylvara: 1 told Chapter
    expect(powerBonus(s, on(s, 'SOFA-103'))).toBe(1) // Marisol
    expect(powerBonus(s, on(s, 'SOFA-112'))).toBe(1) // Marisol
  })
  it('Hollowoak: +2 this turn to each of your Entities with a told Chapter', () => {
    let s = table({ field: [['SOFA-103', 'SOFA-101'], []], told: [[1, 0], []], hand: [['SOFA-110'], []] })
    s = reduce(s, { t: 'continue', uid: hand(s, 'SOFA-110').uid, storyId: storyOf(s, on(s, 'SOFA-101')).id })
    expect(powerBonus(s, on(s, 'SOFA-103'))).toBe(2)
    expect(powerBonus(s, on(s, 'SOFA-110'))).toBe(0)
  })
  it('Petal Storm whispered: +1, and +1 more per told Chapter, for that fight', () => {
    let s = table({ field: [[['SOFA-101', 'SOFA-106']], ['SOFA-025']], told: [[1], []], hand: [['SOFA-113'], []] })
    s.phase = 'fight'
    s = reduce(s, { t: 'attack', storyId: storyOf(s, on(s, 'SOFA-106')).id, target: storyOf(s, on(s, 'SOFA-025')).id })
    s = reduce(s, { t: 'whisper', player: 0, uid: hand(s, 'SOFA-113').uid })
    expect(powerBonus(s, on(s, 'SOFA-106'))).toBe(1 + 2) // Warden's own +1, Petal Storm +2
  })
})

describe('Nature: remembering from the Reverie', () => {
  it('Fern Listener remembers an Entity from the Reverie', () => {
    let s = table({ field: [[], []], hand: [['SOFA-105'], []], reverie: [['SOFA-106', 'SOFA-114'], []] })
    s = reduce(s, { t: 'imagineNew', uid: hand(s, 'SOFA-105').uid })
    const ch = s.choices[0]
    expect(ch.effect).toBe('regrow')
    expect(ch.options).toHaveLength(1) // only the Entity, not the Word
    s = choose(s, 0, ch.options)
    expect(s.players[0].thoughts.map((c) => c.cardId)).toContain('SOFA-106')
    expect(s.players[0].discard.map((c) => c.cardId)).toEqual(['SOFA-114'])
  })
  it('with an empty Reverie nothing is asked', () => {
    const s = reduce(table({ field: [[], []], hand: [['SOFA-105'], []] }), { t: 'imagineNew', uid: 'n0' })
    expect(s.choices).toHaveLength(0)
  })
})

describe('Nature: guards', () => {
  it('Acorn Sentinel gains defender and must be attacked first', () => {
    let s = table({ field: [['SOFA-025'], ['SOFA-101']], hand: [[], ['SOFA-103']] })
    s.active = 1
    s = reduce(s, { t: 'imagineNew', uid: hand(s, 'SOFA-103', 1).uid })
    s.active = 0
    expect(attackTargets(s, 1).map((st) => st.id)).toEqual([storyOf(s, on(s, 'SOFA-103')).id])
  })
})
