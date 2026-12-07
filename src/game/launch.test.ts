import { describe, expect, it } from 'vitest'
import { CARDS, CARD_BY_ID, STARTER_DECKS } from './cards'
import { validateDeck } from './decks'
import { destroy } from './effects'
import { attackTargets, flipsFor, hasTrait, newGame, powerBonus, reduce, RULES, top, type CardInst, type GameState, type PlayerIdx } from './engine'

// Launch wave (SOFA-121..146, 2026-12-06) and the three launch decks.

let n = 0
const inst = (cardId: string): CardInst => ({ uid: `l${n++}`, cardId })
type Pair<T> = [T, T]
function table(o: { field?: Pair<(string | string[])[]>; told?: Pair<number[]>; hand?: Pair<string[]>; memories?: Pair<string[]>; reverie?: Pair<string[]>; chants?: Pair<string[]> }): GameState {
  const s = newGame({ seed: 9, decks: [[], []], names: ['A', 'B'] })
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
    pl.chants = (o.chants?.[p] ?? []).map(inst)
  }
  return structuredClone(s)
}
const on = (s: GameState, cardId: string) => top(s.players.flatMap((p) => p.stories).find((st) => top(st).cardId === cardId)!).uid
const storyOf = (s: GameState, uid: string) => s.players.flatMap((p) => p.stories).find((st) => top(st).uid === uid)!
const hand = (s: GameState, cardId: string, p: PlayerIdx = 0) => s.players[p].thoughts.find((c) => c.cardId === cardId)!
const choose = (s: GameState, player: PlayerIdx, picks: string[]) => reduce(s, { t: 'choose', player, picks })
const imagine = (s: GameState, cardId: string) => reduce(s, { t: 'imagineNew', uid: hand(s, cardId).uid })

describe('launch decks', () => {
  for (const id of ['music-encore', 'fate-night-fleet', 'nature-evergreen']) {
    it(`${id}: 20 + 10 cards, 5 Hearts, one Domain, no warnings`, () => {
      const d = STARTER_DECKS[id]
      expect(validateDeck(d.cards, d.subconscious)).toEqual({ ok: true, problems: [], warnings: [] })
      expect(d.cards.filter((c) => CARD_BY_ID[c].heart)).toHaveLength(5)
      expect(new Set([...d.cards, ...d.subconscious!].map((c) => CARD_BY_ID[c].domain)).size).toBe(1)
    })
  }
  it('every Domain keeps exactly 3 Eclipse cards, never on a Heart card, and one mark per card at most', () => {
    for (const dom of ['Music', 'Fate', 'Nature']) expect(CARDS.filter((c) => c.domain === dom && c.eclipse)).toHaveLength(3)
    for (const c of CARDS) expect([c.heart, c.eclipse, c.surge, c.shield].filter(Boolean).length).toBeLessThanOrEqual(1)
  })
  it('no card shows placeholder text any more', () => {
    expect(CARDS.filter((c) => /No effect yet|isn’t in this set/.test(c.text))).toEqual([])
  })
})

describe('launch wave: Fate', () => {
  it('Familiar Kitsu gains fated and flips 2 (balance 2026-12-07: Fate 1)', () => {
    const s = imagine(table({ hand: [['SOFA-122'], []] }), 'SOFA-122')
    expect(hasTrait(s, on(s, 'SOFA-122'), 'fated')).toBe(true)
    expect(flipsFor(s, top(storyOf(s, on(s, 'SOFA-122'))))).toBe(2)
  })
  it('Familiar Sora draws 1, then forgets 1 card', () => {
    let s = imagine(table({ hand: [['SOFA-121', 'SOFA-024'], []], memories: [['SOFA-025'], []] }), 'SOFA-121')
    expect(s.players[0].thoughts.map((c) => c.cardId)).toEqual(['SOFA-024', 'SOFA-025'])
    s = choose(s, 0, [hand(s, 'SOFA-024').uid])
    expect(s.players[0].thoughts.map((c) => c.cardId)).toEqual(['SOFA-025'])
    expect(s.players[0].discard.map((c) => c.cardId)).toEqual(['SOFA-024'])
  })
  it('Tsukiko looks at the top 3 of Memories and puts the chosen ones on the bottom', () => {
    let s = table({ field: [['SOFA-021'], []], hand: [['SOFA-124'], []], memories: [['SOFA-022', 'SOFA-024', 'SOFA-025', 'SOFA-028'], []] })
    s = reduce(s, { t: 'continue', uid: hand(s, 'SOFA-124').uid, storyId: storyOf(s, on(s, 'SOFA-021')).id })
    const ch = s.choices[0]
    expect(ch.effect).toBe('bottom')
    expect(ch.options).toEqual(s.players[0].memories.slice(0, 3).map((c) => c.uid))
    s = choose(s, 0, [ch.options[0]])
    expect(s.players[0].memories.map((c) => c.cardId)).toEqual(['SOFA-024', 'SOFA-025', 'SOFA-028', 'SOFA-022'])
  })
  it('Constellation Map does the same, then draws 1', () => {
    let s = table({ field: [['SOFA-021'], []], hand: [['SOFA-130'], []], memories: [['SOFA-022', 'SOFA-024', 'SOFA-025'], []], chants: [['SOFA-046'], []] })
    s = reduce(s, { t: 'chant', uid: hand(s, 'SOFA-130').uid })
    s = choose(s, 0, [s.choices[0].options[0]])
    expect(s.players[0].thoughts.map((c) => c.cardId)).toEqual(['SOFA-024'])
    expect(s.players[0].memories.map((c) => c.cardId)).toEqual(['SOFA-025', 'SOFA-022'])
  })
  it('Akane gives your other fated Entities +1', () => {
    let s = table({ field: [['SOFA-022', ['SOFA-021', 'SOFA-126'], ['SOFA-021', 'SOFA-026']], []] })
    s = reduce(s, { t: 'trait', uid: on(s, 'SOFA-022'), name: 'fated', on: true, oneTurn: false })
    expect(powerBonus(s, on(s, 'SOFA-022'))).toBe(1)
    expect(powerBonus(s, on(s, 'SOFA-026'))).toBe(0)
    expect(powerBonus(s, on(s, 'SOFA-126'))).toBe(0)
  })
  it('Amaterasu: up to 2 enemy Entities gain starless, and fated Entities of yours get +1', () => {
    let s = table({ field: [[['SOFA-021', 'SOFA-026'], 'SOFA-122'], ['SOFA-101', 'SOFA-103']] })
    s = reduce(s, { t: 'trait', uid: on(s, 'SOFA-122'), name: 'fated', on: true, oneTurn: false })
    s.players[0].thoughts = [inst('SOFA-128')]
    s = reduce(s, { t: 'continue', uid: s.players[0].thoughts[0].uid, storyId: storyOf(s, on(s, 'SOFA-026')).id })
    expect(s.choices[0].max).toBe(2)
    s = choose(s, 0, s.choices[0].options)
    expect(hasTrait(s, on(s, 'SOFA-101'), 'starless')).toBe(true)
    expect(hasTrait(s, on(s, 'SOFA-103'), 'starless')).toBe(true)
    expect(powerBonus(s, on(s, 'SOFA-122'))).toBe(1)
    expect(powerBonus(s, on(s, 'SOFA-128'))).toBe(0)
  })
  it('Wish Upon the Road whispered: your fighter flips 1 more card', () => {
    let s = table({ field: [['SOFA-025'], ['SOFA-101']], hand: [['SOFA-129'], []] })
    s.phase = 'fight'
    s = reduce(s, { t: 'attack', storyId: storyOf(s, on(s, 'SOFA-025')).id, target: storyOf(s, on(s, 'SOFA-101')).id })
    s = reduce(s, { t: 'whisper', player: 0, uid: hand(s, 'SOFA-129').uid })
    expect(flipsFor(s, top(storyOf(s, on(s, 'SOFA-025'))))).toBe(2)
  })
  it('Familiar Moku is sneaky: it can attack the player past Entities', () => {
    const s = imagine(table({ hand: [['SOFA-131'], []], field: [[], ['SOFA-101']] }), 'SOFA-131')
    expect(hasTrait(s, on(s, 'SOFA-131'), 'sneaky')).toBe(true)
  })
})

describe('launch wave: Music', () => {
  it('Metal Saxophone: brave, and +1 on a Music Entity only', () => {
    let s = table({ field: [['SOFA-001', 'SOFA-021'], []], hand: [['SOFA-132', 'SOFA-133'], []] })
    s = reduce(s, { t: 'equip', uid: hand(s, 'SOFA-132').uid, storyId: storyOf(s, on(s, 'SOFA-001')).id })
    s = reduce(s, { t: 'equip', uid: hand(s, 'SOFA-133').uid, storyId: storyOf(s, on(s, 'SOFA-021')).id })
    expect(hasTrait(s, on(s, 'SOFA-001'), 'brave')).toBe(true)
    expect(powerBonus(s, on(s, 'SOFA-001'))).toBe(1)
    expect(hasTrait(s, on(s, 'SOFA-021'), 'brave')).toBe(true)
    expect(powerBonus(s, on(s, 'SOFA-021'))).toBe(0)
  })
  it('Axel Ironheart finds Metal Saxophone in the Memories and plays it on his Story, then forgets 1 card', () => {
    let s = table({ field: [['SOFA-001'], []], hand: [['SOFA-015', 'SOFA-002'], []], memories: [['SOFA-003', 'SOFA-132', 'SOFA-004'], []] })
    s = reduce(s, { t: 'continue', uid: hand(s, 'SOFA-015').uid, storyId: storyOf(s, on(s, 'SOFA-001')).id })
    const axel = on(s, 'SOFA-015')
    expect(storyOf(s, axel).relic?.cardId).toBe('SOFA-132')
    expect(s.players[0].memories.map((c) => c.cardId).sort()).toEqual(['SOFA-003', 'SOFA-004'])
    expect(powerBonus(s, axel)).toBe(1)
    expect(hasTrait(s, axel, 'brave')).toBe(true)
    expect(s.choices[0].effect).toBe('forget')
  })
  it('Pocket Piper remembers a Music Relic', () => {
    const s = imagine(table({ hand: [['SOFA-135'], []], memories: [['SOFA-003', 'SOFA-134', 'SOFA-056'], []] }), 'SOFA-135')
    expect(s.choices[0].options.map((u) => s.players[0].memories.find((c) => c.uid === u)!.cardId)).toEqual(['SOFA-134'])
  })
  it('Tempo Twins gain brave only next to another Music Entity', () => {
    let s = imagine(table({ hand: [['SOFA-136'], []] }), 'SOFA-136')
    expect(hasTrait(s, on(s, 'SOFA-136'), 'brave')).toBe(false)
    s = imagine(table({ field: [['SOFA-002'], []], hand: [['SOFA-136'], []] }), 'SOFA-136')
    expect(hasTrait(s, on(s, 'SOFA-136'), 'brave')).toBe(true)
  })
  it('Encore Conductor: a Word lands, 1 Music Entity gets +1 this turn', () => {
    let s = table({ field: [[['SOFA-001', 'SOFA-137'], 'SOFA-002'], []], hand: [['SOFA-043'], []] })
    s = reduce(s, { t: 'chant', uid: hand(s, 'SOFA-043').uid })
    expect(s.choices[0].prompt).toContain('Encore Conductor')
    s = choose(s, 0, [on(s, 'SOFA-002')])
    expect(powerBonus(s, on(s, 'SOFA-002'))).toBe(1)
  })
  it('Ballad of the Long Road: Music Entities gain inspiring this turn', () => {
    let t = table({ field: [['SOFA-002', 'SOFA-101'], []], hand: [['SOFA-138'], []] })
    t = reduce(t, { t: 'chant', uid: hand(t, 'SOFA-138').uid })
    expect(hasTrait(t, on(t, 'SOFA-002'), 'inspiring')).toBe(true)
    expect(hasTrait(t, on(t, 'SOFA-101'), 'inspiring')).toBe(false)
  })
})

describe('launch wave: Nature', () => {
  it('Sporecap Elder: your Entities with a told Chapter gain defender', () => {
    const s = table({ field: [[['SOFA-101', 'SOFA-142'], 'SOFA-103', ['SOFA-101', 'SOFA-106']], ['SOFA-025']], told: [[0, 0, 1], []] })
    expect(hasTrait(s, on(s, 'SOFA-106'), 'defender')).toBe(true)
    expect(hasTrait(s, on(s, 'SOFA-142'), 'defender')).toBe(false)
    expect(attackTargets(s, 0).map((st) => st.id)).toEqual([storyOf(s, on(s, 'SOFA-106')).id])
  })
  it('Old Willow Ferryman remembers a Word from the Reverie', () => {
    let s = table({ field: [['SOFA-101'], []], hand: [['SOFA-141'], []], reverie: [['SOFA-105', 'SOFA-114'], []] })
    s = reduce(s, { t: 'continue', uid: hand(s, 'SOFA-141').uid, storyId: storyOf(s, on(s, 'SOFA-101')).id })
    expect(s.choices[0].options).toHaveLength(1)
    s = choose(s, 0, s.choices[0].options)
    expect(s.players[0].thoughts.map((c) => c.cardId)).toEqual(['SOFA-114'])
  })
  it('Bramble Hedgehog, when told, remembers a Nature Echo 1 Word', () => {
    const s = table({ field: [['SOFA-139'], []], memories: [['SOFA-113', 'SOFA-115'], []] })
    destroy(s, on(s, 'SOFA-139'))
    expect(s.choices[0].effect).toBe('remember')
    expect(s.choices[0].options).toHaveLength(1)
  })
  it('Return to Soil draws 1; its Echo remembers an Entity from the Reverie', () => {
    let s = table({ field: [['SOFA-101'], []], hand: [['SOFA-144'], []], memories: [['SOFA-103'], []], reverie: [['SOFA-105'], []], chants: [['SOFA-113'], []] })
    s = reduce(s, { t: 'chant', uid: hand(s, 'SOFA-144').uid })
    expect(s.players[0].thoughts.map((c) => c.cardId)).toEqual(['SOFA-103'])
    expect(s.choices[0].effect).toBe('regrow')
  })
  it('Spring Comes Back: Nature Entities +2 this turn', () => {
    let s = table({ field: [['SOFA-101', 'SOFA-002'], []], hand: [['SOFA-145'], []], chants: [['SOFA-113', 'SOFA-115'], []] })
    s = reduce(s, { t: 'chant', uid: hand(s, 'SOFA-145').uid })
    expect(powerBonus(s, on(s, 'SOFA-101'))).toBe(2)
    expect(powerBonus(s, on(s, 'SOFA-002'))).toBe(0)
  })
})
