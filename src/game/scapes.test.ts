import { afterEach, describe, expect, it } from 'vitest'
import { STARTER_DECKS } from './cards'
import { fightBonus, hasTrait, loseEssence, newGame, reduce, RULES, sureOf, top, traitsOf, type CardInst, type GameState, type PlayerIdx } from './engine'
import { SCAPE_BY_ID, scapeAwake, scapeFor } from './scapes'

// Rules v0.4: Scapes, each player's home card, with an always-on perk and an awakened perk (3+ Values revealed).

let n = 0
const inst = (cardId: string): CardInst => ({ uid: `s${n++}`, cardId })
const MUSIC = 'SCAPE-01'
const FATE = 'SCAPE-02'
const NATURE = 'SCAPE-03'

function table(scape: string, o: { field?: string[][]; hand?: string[]; memories?: string[]; chants?: string[] } = {}): GameState {
  const s = newGame({ seed: 9, decks: [[], []], names: ['A', 'B'] })
  s.active = 0
  s.log = []
  for (const p of [0, 1] as PlayerIdx[]) {
    const pl = s.players[p]
    pl.stories = []
    pl.thoughts = []
    pl.memories = []
    pl.extra = []
    pl.essenceStack = Array.from({ length: RULES.startingEssence }, () => ({ c: inst('SOFA-007'), up: false }))
    pl.essence = RULES.startingEssence
    pl.lost = 0
  }
  const pl = s.players[0]
  pl.scape = scape
  pl.stories = (o.field ?? []).map((ids, i) => ({ id: `st${i}`, cards: ids.map(inst), startedTurn: 0, movedTurn: 0, attackedTurn: 0 }))
  pl.thoughts = (o.hand ?? []).map(inst)
  pl.memories = (o.memories ?? []).map(inst)
  pl.chants = (o.chants ?? []).map(inst)
  return structuredClone(s)
}
const reveal = (s: GameState, k: number) => {
  s = structuredClone(s)
  loseEssence(s, 0, k)
  return s
}

afterEach(() => {
  RULES.scapes = true
})

describe('Scapes', () => {
  it('a deck brings the Scape of its main Domain', () => {
    expect(scapeFor(STARTER_DECKS.music.cards)).toBe(MUSIC)
    expect(scapeFor(STARTER_DECKS.fate.cards)).toBe(FATE)
    const s = newGame({ seed: 1, decks: [STARTER_DECKS.music.cards, STARTER_DECKS.fate.cards], names: ['A', 'B'] })
    expect(s.players.map((p) => p.scape)).toEqual([MUSIC, FATE])
    RULES.scapes = false
    expect(newGame({ seed: 1, decks: [STARTER_DECKS.music.cards, []], names: ['A', 'B'] }).players[0].scape).toBeUndefined()
  })

  it('awakens on the 3rd revealed Value, and says so', () => {
    let s = table(MUSIC, { field: [['SOFA-024']] })
    s = reveal(s, 2)
    expect(scapeAwake(s, 0)).toBe(false)
    s = reveal(s, 1)
    expect(scapeAwake(s, 0)).toBe(true)
    expect(s.lastHit?.awakened).toBe(true)
    expect(s.log.some((l) => l.includes('The Last Encore awakens'))).toBe(true)
  })

  it('The Last Encore: a completed Chant draws 1; awakened, your Entities are brave and charming', () => {
    let s = table(MUSIC, { field: [['SOFA-024']], hand: ['SOFA-045'], memories: ['SOFA-007', 'SOFA-007'], chants: ['SOFA-041', 'SOFA-044'] })
    const word = s.players[0].thoughts[0].uid
    s = reduce(s, { t: 'chant', uid: word })
    expect(s.players[0].chants).toHaveLength(0)
    expect(s.log.some((l) => l.includes('The Last Encore'))).toBe(true)
    expect(s.players[0].memories.length).toBe(1)
    const raven = top(s.players[0].stories[0]).uid
    expect(hasTrait(s, raven, 'brave')).toBe(false)
    s = reveal(s, 3)
    expect(hasTrait(s, raven, 'brave')).toBe(true)
    expect(fightBonus(s, raven, 'attacker')).toBe(1)
    expect(fightBonus(s, raven, 'defender')).toBe(1) // charming (Buff Music, 2026-12-07)
  })

  it('Observatory of Falling Stars: a Dare that wins draws 1; awakened, your Entities are fated', () => {
    let s = table(FATE, { field: [['SOFA-024']], memories: ['SOFA-012', 'SOFA-017', 'SOFA-007', 'SOFA-007'] })
    s.players[1].stories = [{ id: 'foe', cards: [inst('SOFA-024')], startedTurn: 0, movedTurn: 0, attackedTurn: 0 }]
    s.phase = 'fight'
    s = reduce(s, { t: 'attack', storyId: 'st0', target: 'foe' })
    s = reduce(reduce(s, { t: 'chooseMode', player: 0, mode: 'flip' }), { t: 'chooseMode', player: 1, mode: 'sure' })
    const hand = s.players[0].thoughts.length
    s = reduce(s, { t: 'dare', player: 0, dare: true }) // 0★, then one card (balance 2026-12-07): 2★ = 2 vs 1
    expect(s.lastFight?.attacker.dared).toBe(1)
    expect(s.lastFight?.outcome).toBe('attacker')
    expect(s.players[0].thoughts.length).toBe(hand + 1)
    s = reveal(s, 3)
    expect(traitsOf(s, top(s.players[0].stories[0]).uid)).toContain('fated')
  })

  it('The Rooted Grove: charming over a told Chapter; awakened, sure hits get +1', () => {
    let s = table(NATURE, { field: [['SOFA-024'], ['SOFA-024']] })
    s.players[0].stories[0].lost = [inst('SOFA-001')]
    const [withPast, fresh] = s.players[0].stories.map((st) => top(st))
    expect(hasTrait(s, withPast.uid, 'charming')).toBe(true)
    expect(hasTrait(s, fresh.uid, 'charming')).toBe(false)
    expect(sureOf(s, fresh)).toBe(1)
    s = reveal(s, 3)
    expect(sureOf(s, top(s.players[0].stories[1]))).toBe(2)
    expect(hasTrait(s, top(s.players[0].stories[1]).uid, 'charming')).toBe(true) // awakened (balance 2026-12-07)
    expect(SCAPE_BY_ID[NATURE].awakened).toMatch(/sure hits get \+1/)
  })
})
