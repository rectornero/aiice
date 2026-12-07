import { afterEach, describe, expect, it } from 'vitest'
import { botPolicy } from './bot'
import { whoMustAct } from './driver'
import { canDare, dareNeed, newGame, reduce, RULES, type CardInst, type FightMode, type GameState, type PlayerIdx } from './engine'

// Rules v0.4, the Dare: after the flips, a fighter who flipped and isn't winning may flip one more card.
// If it still doesn't win the fight, one of its owner's Values is revealed.

let n = 0
const inst = (cardId: string): CardInst => ({ uid: `d${n++}`, cardId })
type Pair<T> = [T, T]
const ZERO = 'SOFA-012' // 0★, no mark
const ONE = 'SOFA-007' // 1★, no mark
const TWO = 'SOFA-017' // 2★, no mark
const HEART = 'SOFA-004' // 1★, ♥
const RAVEN = 'SOFA-024' // Fate 1, sure hit 1, no continuous text

function table(memories: Pair<string[]>, faceDown = RULES.startingEssence): GameState {
  const s = newGame({ seed: 3, decks: [[], []], names: ['A', 'B'] })
  s.active = 0
  s.log = []
  for (const p of [0, 1] as PlayerIdx[]) {
    const pl = s.players[p]
    pl.stories = [{ id: `st${p}`, cards: [inst(RAVEN)], startedTurn: 0, movedTurn: 0, attackedTurn: 0 }]
    pl.thoughts = []
    pl.memories = memories[p].map(inst)
    pl.extra = []
    pl.essenceStack = Array.from({ length: RULES.startingEssence }, (_, i) => ({ c: inst(ONE), up: i >= faceDown }))
    pl.essence = faceDown
    pl.lost = RULES.startingEssence - faceDown
  }
  s.phase = 'fight'
  return structuredClone(s)
}
const fight = (s: GameState, m: Pair<FightMode>) => {
  s = reduce(s, { t: 'attack', storyId: 'st0', target: 'st1' })
  return reduce(reduce(s, { t: 'chooseMode', player: 0, mode: m[0] }), { t: 'chooseMode', player: 1, mode: m[1] })
}
const dare = (s: GameState, player: PlayerIdx, yes = true) => reduce(s, { t: 'dare', player, dare: yes })

afterEach(() => {
  RULES.dare = true
})

describe('the Dare', () => {
  it('a flipper that is behind may Dare and turn the fight around', () => {
    let s = fight(table([[ZERO, TWO], []]), ['flip', 'sure'])
    // 0★ vs a sure hit of 1: the attacker is behind, so it decides
    expect(s.pendingFight?.darer).toBe(0)
    expect(whoMustAct(s)).toBe(0)
    expect(dareNeed(s, 0)).toBe(2) // a tie goes to the sure hit, so it needs 2★
    s = dare(s, 0)
    expect(s.pendingFight).toBeNull()
    expect(s.lastFight?.outcome).toBe('attacker')
    expect(s.lastFight?.attacker.dared).toBe(1)
    expect(s.lastFight?.attacker.paid).toBeUndefined()
    expect(s.players[1].stories).toHaveLength(0)
    expect(s.players[0].essence).toBe(5)
  })

  it('a Dare that still does not win opens up its owner: one Value is revealed', () => {
    let s = fight(table([[ZERO, ONE], []]), ['flip', 'sure'])
    s = dare(s, 0) // 1★ ties the sure hit, and the sure hit wins ties
    expect(s.lastFight?.outcome).toBe('defender')
    expect(s.lastFight?.attacker.paid).toBe(true)
    expect(s.players[0].essence).toBe(4)
    expect(s.players[0].stories).toHaveLength(0) // and the attacker is told, as usual
    expect(s.log.some((l) => l.includes("dared and didn't win"))).toBe(true)
  })

  it('with no face-down Value left, a failed Dare reaches the Heart', () => {
    let s = fight(table([[ZERO, ZERO], []], 0), ['flip', 'sure'])
    s = dare(s, 0)
    expect(s.winner).toBe(1)
  })

  it('holding costs nothing; winners and sure hits are never asked', () => {
    let s = fight(table([[TWO], []]), ['flip', 'sure'])
    expect(s.pendingFight).toBeNull() // the flipper is winning: nobody may Dare
    expect(s.lastFight?.outcome).toBe('attacker')
    s = fight(table([[ZERO], []]), ['flip', 'sure'])
    expect(canDare(s, 1)).toBe(false)
    s = dare(s, 0, false)
    expect(s.lastFight?.outcome).toBe('defender')
    expect(s.players[0].essence).toBe(5)
  })

  it('a flip-vs-flip tie: the attacker decides first, then the defender may answer', () => {
    let s = fight(table([[ONE, ONE], [ONE, TWO]]), ['flip', 'flip'])
    expect(s.pendingFight?.darer).toBe(0)
    expect(reduce(s, { t: 'dare', player: 1, dare: true })).toBe(s) // not the defender's turn to decide
    s = dare(s, 0) // 2 vs 1: now the defender is behind
    expect(s.pendingFight?.darer).toBe(1)
    s = dare(s, 1) // 2★: 2 vs 3
    expect(s.lastFight?.outcome).toBe('defender')
    expect(s.lastFight?.attacker.paid).toBe(true)
    expect(s.lastFight?.defender.paid).toBeUndefined()
    expect(s.players[0].essence).toBe(4)
  })

  it('any fighter who falls behind may answer with its own Dare, once (Rules thread, 2026-12-07)', () => {
    // the attacker leads 2 vs 0, so only the defender is asked; its Dare puts it ahead, and then the attacker may answer
    let s = fight(table([[TWO, ONE], [ZERO, TWO]]), ['flip', 'flip'])
    expect(s.pendingFight?.darer).toBe(1)
    s = dare(s, 1) // 2 vs 2... a flip-vs-flip tie: the attacker isn't winning any more
    expect(s.pendingFight?.darer).toBe(0)
    s = dare(s, 0) // 3 vs 2
    expect(s.pendingFight).toBeNull()
    expect(s.lastFight?.outcome).toBe('attacker')
    expect(s.lastFight?.defender.paid).toBe(true)
  })

  it('a fight never flips the same card twice: with no unflipped card left, there is no Dare', () => {
    let s = fight(table([[ZERO], []]), ['flip', 'sure'])
    expect(canDare(s, 0)).toBe(false) // its only card is already on the table
    expect(s.pendingFight).toBeNull()
    expect(s.lastFight?.outcome).toBe('defender')
    // a thin Memories still tops up from the Subconscious
    s = table([[ZERO], []])
    s.players[0].extra = [inst(TWO)]
    s = fight(s, ['flip', 'sure'])
    expect(canDare(s, 0)).toBe(true)
    s = dare(s, 0)
    expect(s.lastFight?.attacker.flipped.map((c) => c.cardId)).toEqual([ZERO, TWO])
    expect(s.lastFight?.outcome).toBe('attacker')
  })

  it('an Entity with no card to flip takes its sure hit', () => {
    let s = table([[TWO, TWO], []])
    s.mods[s.players[0].stories[0].cards[0].uid] = { bonus: 0, turnBonus: 0, traits: [{ name: 'starless' }] }
    s = fight(s, ['flip', 'sure'])
    expect(s.pendingFight).toBeNull() // it flipped nothing, so it can't Dare either
    expect(s.lastFight?.attacker.mode).toBe('sure')
    expect(s.lastFight?.attacker.flipped).toHaveLength(0)
    expect(s.log.some((l) => l.includes('takes its sure hit'))).toBe(true)
  })

  it('a dared card counts like any flip: a ♥ on it touches the Essence', () => {
    let s = fight(table([[ZERO, HEART], [ZERO]]), ['flip', 'flip'])
    s = dare(s, 0) // 1 vs 0, with a ♥
    s = dare(s, 1, false)
    expect(s.lastFight?.outcome).toBe('attacker')
    expect(s.players[1].essence).toBe(4)
  })

  it('switched off, the fight resolves as soon as both modes are chosen', () => {
    RULES.dare = false
    const s = fight(table([[ZERO, TWO], []]), ['flip', 'sure'])
    expect(s.pendingFight).toBeNull()
    expect(s.lastFight?.outcome).toBe('defender')
  })

  it('the bot answers its Dare decisions', () => {
    let s = fight(table([[ZERO, TWO, TWO, TWO], []]), ['flip', 'sure'])
    const a = botPolicy(s, 0)
    expect(a).toEqual({ t: 'dare', player: 0, dare: true }) // 3 of 3 cards left win
    s = fight(table([[ZERO, ZERO, ZERO, ZERO, ONE], []]), ['flip', 'sure'])
    expect(botPolicy(s, 0)).toEqual({ t: 'dare', player: 0, dare: false }) // nothing left can win
  })
})
