import { describe, expect, it } from 'vitest'
import { CARD_BY_ID, STARTER_DECKS } from './cards'
import { validateDeck } from './decks'
import { giveTrait } from './effects'
import { fightBonus, flipsFor, hasTrait, newGame, powerBonus, reduce, RULES, top, type CardInst, type GameState, type PlayerIdx } from './engine'
import { situationalFlips } from './effects'

// Archetype wave (SOFA-147..176, 2026-12-07): two new deck plans per Domain, existing traits only.

let n = 0
const inst = (cardId: string): CardInst => ({ uid: `a${n++}`, cardId })
type Pair<T> = [T, T]
function table(o: { field?: Pair<(string | string[])[]>; relic?: Pair<(string | null)[]>; hand?: Pair<string[]>; memories?: Pair<string[]> }): GameState {
  const s = newGame({ seed: 7, decks: [[], []], names: ['A', 'B'] })
  s.active = 0
  s.log = []
  for (const p of [0, 1] as PlayerIdx[]) {
    const pl = s.players[p]
    pl.stories = (o.field?.[p] ?? []).map((x, i) => {
      const r = o.relic?.[p]?.[i]
      return { id: `st${n++}`, cards: [x].flat().map(inst), startedTurn: 0, movedTurn: 0, attackedTurn: 0, lost: [], ...(r ? { relic: inst(r) } : {}) }
    })
    pl.thoughts = (o.hand?.[p] ?? []).map(inst)
    pl.memories = (o.memories?.[p] ?? []).map(inst)
    pl.discard = []
    pl.essenceStack = Array.from({ length: RULES.startingEssence }, () => ({ c: inst('SOFA-010'), up: false }))
    pl.essence = RULES.startingEssence
    pl.lost = 0
    pl.chants = []
  }
  return structuredClone(s)
}
const on = (s: GameState, cardId: string, p: PlayerIdx = 0) => top(s.players[p].stories.find((st) => top(st).cardId === cardId)!).uid
const storyId = (s: GameState, uid: string) => s.players.flatMap((p) => p.stories).find((st) => top(st).uid === uid)!.id
/** B (player 1) attacks A's (player 0) Entity: sets the pending fight without flipping anything. */
function fight(s: GameState, attacker: string, defender: string) {
  s.pendingFight = { attacker: { player: 1, storyId: storyId(s, attacker) }, defender: { player: 0, storyId: storyId(s, defender) }, modes: [null, null] }
  return s
}

// the Moonless Court trades two Words for Seiji Tenno and Prima (balance pass 2026-12-07)
const CURVES: Record<string, number[]> = { 'fate-moonless': [8, 7, 2] }
const WAVE_DECKS = ['music-duets', 'music-choir', 'fate-gamblers', 'fate-moonless', 'nature-sprouts', 'nature-rootwall']

describe('Archetype wave decks', () => {
  for (const id of WAVE_DECKS) {
    it(`${id} is 20 + 10 cards of one Domain, 5 Hearts, curve ${(CURVES[id] ?? [8, 6, 1]).join('/')}`, () => {
      const d = STARTER_DECKS[id]
      expect(validateDeck(d.cards, d.subconscious)).toMatchObject({ ok: true, problems: [] })
      expect(d.cards.filter((c) => CARD_BY_ID[c].heart)).toHaveLength(5)
      expect(new Set([...d.cards, ...d.subconscious!].map((c) => CARD_BY_ID[c].domain)).size).toBe(1)
      const ch = (k: number) => d.cards.filter((c) => CARD_BY_ID[c].type === 'Entity' && CARD_BY_ID[c].chapter === k).length
      expect([ch(1), ch(2), ch(3)]).toEqual(CURVES[id] ?? [8, 6, 1])
    })
  }
  it('adds no Eclipse cards: every Domain still has 3', () => {
    for (const dom of ['Music', 'Fate', 'Nature']) expect(Object.values(CARD_BY_ID).filter((c) => c.domain === dom && c.eclipse)).toHaveLength(3)
  })
})

describe('Music: Starport Duets', () => {
  it('Lumi & Lark gets +1 only with another Music Entity', () => {
    expect(powerBonus(table({ field: [['SOFA-147'], []] }), on(table({ field: [['SOFA-147'], []] }), 'SOFA-147'))).toBe(0)
    const s = table({ field: [['SOFA-147', 'SOFA-136'], []] })
    expect(powerBonus(s, on(s, 'SOFA-147'))).toBe(1)
  })
  it('Vela Duo gives every Music Entity +1 once there are 2', () => {
    const s = table({ field: [['SOFA-149', 'SOFA-136', 'SOFA-101'], []] })
    expect(powerBonus(s, on(s, 'SOFA-136'))).toBe(1)
    expect(powerBonus(s, on(s, 'SOFA-149'))).toBe(1)
    expect(powerBonus(s, on(s, 'SOFA-101'))).toBe(0)
  })
  it('Orion Brass makes the other Music Entities brave, and Rhythmic Inferno reads it', () => {
    const s = table({ field: [['SOFA-150', 'SOFA-136', 'SOFA-011'], []] })
    expect(hasTrait(s, on(s, 'SOFA-136'), 'brave')).toBe(true)
    expect(hasTrait(s, on(s, 'SOFA-150'), 'brave')).toBe(false)
    expect(powerBonus(s, on(s, 'SOFA-136'))).toBe(1)
  })
})

describe('Music: Choir of the Long Night', () => {
  it('Cantor Selene draws 1 only with 2+ Words in the Chant', () => {
    let s = table({ hand: [['SOFA-154'], []], memories: [['SOFA-001', 'SOFA-002'], []] })
    s.players[0].chants = [inst('SOFA-138'), inst('SOFA-155')]
    s = reduce(s, { t: 'imagineNew', uid: s.players[0].thoughts[0].uid })
    expect(s.players[0].thoughts.length).toBe(1)
  })
})

describe('Fate: Star Gamblers and the Moonless Court', () => {
  it('Lucky Mika flips 1 more in any fight; Rook Fortuna adds 1 to attackers only', () => {
    const s = table({ field: [['SOFA-157', 'SOFA-160'], []] })
    expect(situationalFlips(s, on(s, 'SOFA-157'), 'defender')).toBe(1)
    expect(situationalFlips(s, on(s, 'SOFA-157'), 'attacker')).toBe(2)
    expect(situationalFlips(s, on(s, 'SOFA-160'), 'defender')).toBe(0)
    expect(flipsFor(s, { uid: on(s, 'SOFA-157'), cardId: 'SOFA-157' })).toBe(0) // printed Fate only (0 since the 2026-12-21 balance: it flips 1 with its own ability)
  })
  it('Shade Vesper and Lady Nocturne get +1 each against a starless foe', () => {
    const t = table({ field: [['SOFA-163', 'SOFA-165'], ['SOFA-001']] })
    const vesper = on(t, 'SOFA-163')
    const foe = on(t, 'SOFA-001', 1)
    fight(t, foe, vesper)
    expect(fightBonus(t, vesper, 'defender')).toBe(0)
    const u = structuredClone(t) // the field is cached per state object
    giveTrait(u, foe, 'starless')
    expect(fightBonus(u, vesper, 'defender')).toBe(2)
  })
})

describe('Nature: Sprout Swarm and Rootwall', () => {
  it('Mother Bloom gives Chapter 1 Entities +1; Clover Mite needs a second Chapter 1', () => {
    const s = table({ field: [['SOFA-170', 'SOFA-168'], []] })
    expect(powerBonus(s, on(s, 'SOFA-168'))).toBe(1)
    const t = table({ field: [['SOFA-170', 'SOFA-168', 'SOFA-101'], []] })
    expect(powerBonus(t, on(t, 'SOFA-168'))).toBe(2)
  })
  it('Granite Ent, Ironbark Shield and Gaia add up only while defending (cap +3)', () => {
    const s = table({ field: [['SOFA-103', 'SOFA-174', 'SOFA-176'], ['SOFA-001']], relic: [['SOFA-175', null, null], []] })
    const acorn = on(s, 'SOFA-103')
    giveTrait(s, acorn, 'defender')
    fight(s, on(s, 'SOFA-001', 1), acorn)
    expect(hasTrait(s, acorn, 'defender')).toBe(true)
    expect(fightBonus(s, acorn, 'defender')).toBe(3) // 1 Granite + 1 Ironbark + 2 Gaia, capped at 3
    expect(fightBonus(s, acorn, 'attacker')).toBe(0)
  })
})
