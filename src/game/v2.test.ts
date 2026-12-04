import { describe, expect, it } from 'vitest'
import { destroy } from './effects'
import { attackTargets, canChant, flipCards, hasTrait, newGame, reduce, RULES, top, type CardInst, type FightMode, type GameState, type PlayerIdx } from './engine'
import { holdDares } from './test-helpers'

// Rules v2 (self-iteration): Chant row, 3 Stories, brave/charming, defender, starless fading, comeback draw.

let n = 0
const inst = (cardId: string): CardInst => ({ uid: `v${n++}`, cardId })
type Pair<T> = [T, T]

function table(o: { field?: Pair<string[]>; hand?: Pair<string[]>; memories?: Pair<string[]>; chants?: Pair<string[]> }): GameState {
  const s = newGame({ seed: 3, decks: [[], []], names: ['A', 'B'] })
  s.active = 0
  s.log = []
  for (const p of [0, 1] as PlayerIdx[]) {
    const pl = s.players[p]
    pl.stories = (o.field?.[p] ?? []).map((x) => ({ id: `st${n++}`, cards: [inst(x)], startedTurn: 0, movedTurn: 0, attackedTurn: 0 }))
    pl.thoughts = (o.hand?.[p] ?? []).map(inst)
    pl.memories = (o.memories?.[p] ?? []).map(inst)
    pl.essenceStack = Array.from({ length: RULES.startingEssence }, () => ({ c: inst('SOFA-010'), up: false }))
    pl.essence = RULES.startingEssence
    pl.lost = 0
    pl.chants = (o.chants?.[p] ?? []).map(inst)
  }
  return structuredClone(s)
}
const inHand = (s: GameState, id: string, p: PlayerIdx = 0) => s.players[p].thoughts.find((c) => c.cardId === id)!
const on = (s: GameState, id: string) => s.players.flatMap((p) => p.stories).find((st) => top(st).cardId === id)!
const chant = (s: GameState, id: string) => reduce(s, { t: 'chant', uid: inHand(s, id, s.active).uid })
const fight = (s: GameState, atk: string, def: string, modes: [FightMode, FightMode] = ['sure', 'sure']) => {
  s = reduce(s, { t: 'toFight' })
  s = reduce(s, { t: 'attack', storyId: on(s, atk).id, target: on(s, def).id })
  s = reduce(s, { t: 'chooseMode', player: 0, mode: modes[0] })
  return holdDares(reduce(s, { t: 'chooseMode', player: 1, mode: modes[1] }))
}

describe('Chant (row of Words)', () => {
  it('needs Echo − 1 Words in the Chant, one Word per turn', () => {
    let s = table({ hand: [['SOFA-044', 'SOFA-043'], []], memories: [['SOFA-001', 'SOFA-002', 'SOFA-003', 'SOFA-004'], []] })
    expect(canChant(s, 0, inHand(s, 'SOFA-044'))).toMatch(/Echo 2 needs 1 Word/)
    s = chant(s, 'SOFA-043')
    expect(s.players[0].chants.map((c) => c.cardId)).toEqual(['SOFA-043'])
    expect(canChant(s, 0, inHand(s, 'SOFA-044'))).toBe('One Word per turn.')
  })

  it('the third Word completes the Chant: all its Words are forgotten (Aria then continues a Story)', () => {
    let s = table({ field: [['SOFA-010'], ['SOFA-024']], hand: [['SOFA-045'], []], chants: [['SOFA-041', 'SOFA-044'], []], memories: [['SOFA-096', 'SOFA-001'], []] })
    s = chant(s, 'SOFA-045')
    expect(s.players[0].chants).toHaveLength(0)
    expect(s.players[0].discard.map((c) => c.cardId).sort()).toEqual(['SOFA-041', 'SOFA-044', 'SOFA-045'])
    expect(s.choices[0].effect).toBe('remember')
    expect(s.choices[0].options).toHaveLength(1) // only the Chapter 3 Music Entity
    s = reduce(s, { t: 'choose', player: 0, picks: s.choices[0].options })
    expect(s.choices[0]).toMatchObject({ effect: 'placeOn', zone: 'field', min: 0, max: 1 })
    s = reduce(s, { t: 'choose', player: 0, picks: s.choices[0].options })
    expect(top(on(s, 'SOFA-096')).cardId).toBe('SOFA-096')
    expect(on(s, 'SOFA-096').cards.map((c) => c.cardId)).toEqual(['SOFA-010', 'SOFA-096'])
  })

  it('Symphony of Illusion: stealth through the opponent’s turn, so it can’t be attacked', () => {
    let s = table({ field: [['SOFA-001'], ['SOFA-024']], hand: [['SOFA-042'], []] })
    s = chant(s, 'SOFA-042')
    s = reduce(s, { t: 'choose', player: 0, picks: s.choices[0].options })
    const beat = top(on(s, 'SOFA-001')).uid
    s = reduce(s, { t: 'endTurn' })
    expect(hasTrait(s, beat, 'stealth')).toBe(true)
    expect(attackTargets(s, 0)).toHaveLength(0)
    s = reduce(s, { t: 'endTurn' })
    expect(hasTrait(s, beat, 'stealth')).toBe(false)
  })

  it('Harmony of Healing: Values can’t be revealed until your next turn; its Echo draws 1', () => {
    let s = table({ field: [['SOFA-010'], ['SOFA-030']], hand: [['SOFA-043'], []], chants: [['SOFA-041'], []], memories: [['SOFA-001', 'SOFA-002'], ['SOFA-001']] })
    s = chant(s, 'SOFA-043')
    expect(s.players[0].thoughts.map((c) => c.cardId)).toEqual(['SOFA-001']) // echoed: draw 1
    s = reduce(s, { t: 'endTurn' })
    s = reduce(s, { t: 'loseEssence', player: 0 })
    expect(s.players[0].essence).toBe(RULES.startingEssence)
    s = reduce(s, { t: 'endTurn' })
    s = reduce(s, { t: 'loseEssence', player: 0 })
    expect(s.players[0].essence).toBe(RULES.startingEssence - 1)
  })

  it('Clear Skies Knowledge: draw 1, forget 1, fated; its Echo does it again', () => {
    let s = table({ field: [['SOFA-025'], []], hand: [['SOFA-048', 'SOFA-002'], []], chants: [['SOFA-041'], []], memories: [['SOFA-001', 'SOFA-003'], []] })
    s = chant(s, 'SOFA-048')
    expect(s.choices.map((c) => c.effect)).toEqual(['forget', 'trait', 'forget', 'trait'])
    expect(s.players[0].thoughts).toHaveLength(3)
    while (s.choices.length) s = reduce(s, { t: 'choose', player: 0, picks: s.choices[0].options.slice(0, s.choices[0].min) })
    expect(s.players[0].thoughts).toHaveLength(1)
    expect(hasTrait(s, top(on(s, 'SOFA-025')).uid, 'fated')).toBe(true)
  })
})

describe('fights and traits', () => {
  it('3 Stories at most', () => {
    const s = table({ field: [['SOFA-001', 'SOFA-002', 'SOFA-003'], []], hand: [['SOFA-005'], []] })
    expect(reduce(s, { t: 'imagineNew', uid: inHand(s, 'SOFA-005').uid })).toBe(s)
  })

  it('brave adds 1 when attacking', () => {
    // Aqua Beat (sure 2, brave from its entrance) vs Takeshi (sure 2): 3 vs 2
    let s = table({ field: [['SOFA-003'], ['SOFA-025']], hand: [['SOFA-001'], []] })
    s.players[0].stories = []
    s = reduce(s, { t: 'imagineNew', uid: inHand(s, 'SOFA-001').uid })
    on(s, 'SOFA-001').startedTurn = 0
    s = fight(s, 'SOFA-001', 'SOFA-025')
    expect(s.lastFight?.attacker.total).toBe(3)
    expect(s.lastFight?.outcome).toBe('attacker')
  })

  it('defenders must be attacked first', () => {
    const s = table({ field: [['SOFA-001'], ['SOFA-024', 'SOFA-025']] })
    s.mods[top(s.players[1].stories[1]).uid] = { bonus: 0, turnBonus: 0, traits: [{ name: 'defender' }] }
    expect(attackTargets(s, 1).map((st) => top(st).cardId)).toEqual(['SOFA-025'])
  })

  it('starless wears off at the end of its owner’s turn', () => {
    let s = table({ field: [['SOFA-024'], ['SOFA-001']] })
    const uid = top(s.players[1].stories[0]).uid
    s.mods[uid] = { bonus: 0, turnBonus: 0, traits: [{ name: 'starless' }] }
    s = reduce(s, { t: 'endTurn' }) // end of A's turn: B's Entity keeps it
    expect(hasTrait(s, uid, 'starless')).toBe(true)
    s = reduce(s, { t: 'endTurn' }) // end of B's turn: gone
    expect(hasTrait(s, uid, 'starless')).toBe(false)
  })

  it('a player with no Entity draws 2', () => {
    let s = table({ field: [['SOFA-001'], []], memories: [[], ['SOFA-001', 'SOFA-002', 'SOFA-003']] })
    s = reduce(s, { t: 'endTurn' })
    expect(s.players[1].thoughts).toHaveLength(2)
  })
})

describe('Values and Heart (v2.1)', () => {
  it('deals 5 face-down Values from Memories', () => {
    const s = newGame({ seed: 5, decks: [Array(20).fill('SOFA-001'), Array(20).fill('SOFA-024')], names: ['A', 'B'] })
    for (const pl of s.players) {
      expect(pl.essenceStack.map((e) => e.up)).toEqual([false, false, false, false, false])
      expect(pl.memories).toHaveLength(pl === s.players[s.active] ? 10 : 9)
    }
  })

  it('a hit reveals one; a revealed card swaps with a card in Thoughts once per turn', () => {
    let s = table({ field: [['SOFA-001'], []], hand: [['SOFA-002'], ['SOFA-003', 'SOFA-004']] })
    s.players[0].stories[0].startedTurn = 0
    s = reduce(s, { t: 'toFight' })
    s = reduce(s, { t: 'attack', storyId: s.players[0].stories[0].id, target: 'player' })
    const pl = s.players[1]
    expect([pl.essence, pl.lost]).toEqual([4, 1])
    const revealed = pl.essenceStack.find((e) => e.up)!.c
    s = reduce(reduce(s, { t: 'endTurn' }), { t: 'endTurn' })
    s = reduce(s, { t: 'endTurn' }) // B's turn
    expect(s.active).toBe(1)
    const hand = inHand(s, 'SOFA-003', 1)
    s = reduce(s, { t: 'swapEssence', essenceUid: revealed.uid, handUid: hand.uid })
    expect(s.players[1].thoughts.some((c) => c.uid === revealed.uid)).toBe(true)
    expect(s.players[1].essenceStack.find((e) => e.up)!.c.uid).toBe(hand.uid)
    const again = s.players[1].essenceStack.find((e) => e.up)!.c.uid
    expect(reduce(s, { t: 'swapEssence', essenceUid: again, handUid: inHand(s, 'SOFA-004', 1).uid })).toBe(s)
  })

  it('with all 5 Values revealed, the next hit reaches the Heart', () => {
    let s = table({ field: [['SOFA-001'], []] })
    for (const e of s.players[1].essenceStack) e.up = true
    s.players[1].essence = 0
    s.players[1].lost = 5
    s.players[0].stories[0].startedTurn = 0
    s = reduce(s, { t: 'toFight' })
    s = reduce(s, { t: 'attack', storyId: s.players[0].stories[0].id, target: 'player' })
    expect(s.winner).toBe(0)
  })
})

describe('V2.2: lost Chapters and a Story laid bare', () => {
  it('a deleted Entity with a Chapter under it stays as a lost Chapter; deleting the last one lays the Story bare', () => {
    const s = table({ field: [[], ['SOFA-001']] })
    const st = s.players[1].stories[0]
    st.cards.push(inst('SOFA-012'))
    expect(destroy(s, top(st).uid)).toBe(true)
    expect(st.cards.map((c) => c.cardId)).toEqual(['SOFA-001'])
    expect(st.lost?.map((c) => c.cardId)).toEqual(['SOFA-012'])
    expect(s.players[1].discard).toHaveLength(0)
    destroy(s, top(st).uid)
    expect(s.players[1].stories).toHaveLength(0)
    expect(s.players[1].discard).toHaveLength(2)
    expect(s.players[1].essenceStack.filter((e) => e.up)).toHaveLength(1)
    expect(s.log.some((l) => /laid bare/.test(l))).toBe(true)
  })

  it('a lone Chapter 1 with no lost Chapters does not reach the Essence', () => {
    const s = table({ field: [[], ['SOFA-001']] })
    destroy(s, top(s.players[1].stories[0]).uid)
    expect(s.players[1].stories).toHaveLength(0)
    expect(s.players[1].essenceStack.filter((e) => e.up)).toHaveLength(0)
  })
})

describe('V2.3: Memories that touch', () => {
  it('an attacker that flips a Heart card and wins also reveals 1 Value', () => {
    let s = table({ field: [['SOFA-001'], ['SOFA-002']], memories: [['SOFA-025', 'SOFA-025', 'SOFA-025'], []] })
    s = fight(s, 'SOFA-001', 'SOFA-002', ['flip', 'sure'])
    expect(s.lastFight?.outcome).toBe('attacker')
    expect(s.players[1].essenceStack.filter((e) => e.up)).toHaveLength(1)
    expect(s.lastHit?.how).toBe('touch')
  })

  it('a sure hit cannot touch', () => {
    let s = table({ field: [['SOFA-001'], ['SOFA-002']], memories: [['SOFA-028', 'SOFA-028', 'SOFA-028'], []] })
    s = fight(s, 'SOFA-001', 'SOFA-002', ['sure', 'sure'])
    expect(s.lastFight?.outcome).toBe('attacker')
    expect(s.players[1].essenceStack.filter((e) => e.up)).toHaveLength(0)
  })
})

describe('V2.4: Change of Values', () => {
  it('(old trigger) a defender that flips a Heart card and wins may put a hand card face down in place of a revealed Value', () => {
    RULES.changeTrigger = 'defender'
    RULES.changeOfValues = true
    let s = table({ field: [['SOFA-002'], ['SOFA-001']], hand: [[], ['SOFA-004']], memories: [[], ['SOFA-025', 'SOFA-025', 'SOFA-025']] })
    s.players[1].essenceStack[0].up = true
    s.players[1].essence = 4
    s.players[1].lost = 1
    s = fight(s, 'SOFA-002', 'SOFA-001', ['sure', 'flip'])
    expect(s.lastFight?.outcome).toBe('defender')
    expect(s.choices[0]?.effect).toBe('cov1')
    const back = s.players[1].essenceStack[0].c.uid
    s = reduce(s, { t: 'choose', player: 1, picks: [back] })
    s = reduce(s, { t: 'choose', player: 1, picks: [inHand(s, 'SOFA-004', 1).uid] })
    expect(s.players[1].essenceStack.every((e) => !e.up)).toBe(true)
    expect(s.players[1].essenceStack[0].c.cardId).toBe('SOFA-004')
    expect(s.players[1].thoughts.some((c) => c.uid === back)).toBe(true)
    expect(s.players[1].essence).toBe(5)
    RULES.changeTrigger = 'chant'
    RULES.changeOfValues = false
  })

  it('(removed) completing the Chant lets you hide a revealed Value: swap it with a hand card, or turn it back face down', () => {
    RULES.changeOfValues = true
    let s = table({ hand: [['SOFA-044', 'SOFA-004'], []], chants: [['SOFA-043', 'SOFA-043'], []], memories: [['SOFA-001', 'SOFA-002', 'SOFA-003'], []] })
    s.players[0].essenceStack[0].up = true
    s.players[0].essence = 4
    s.players[0].lost = 1
    s = chant(s, 'SOFA-044')
    expect(s.players[0].chants).toHaveLength(0)
    expect(s.choices[0]?.effect).toBe('cov1')
    const v = s.players[0].essenceStack[0].c
    let a = reduce(s, { t: 'choose', player: 0, picks: [v.uid] })
    const b = reduce(a, { t: 'choose', player: 0, picks: [] })
    expect(b.players[0].essenceStack[0]).toEqual({ c: v, up: false })
    expect(b.players[0].essence).toBe(5)
    a = reduce(a, { t: 'choose', player: 0, picks: [inHand(a, 'SOFA-004').uid] })
    expect(a.players[0].essenceStack[0].c.cardId).toBe('SOFA-004')
    expect(a.players[0].essenceStack[0].up).toBe(false)
    expect(a.players[0].thoughts.some((c) => c.uid === v.uid)).toBe(true)
    RULES.changeOfValues = false
  })
})

describe('V2.7: running out', () => {
  it('the extra deck becomes Memories, then draws take face-down Values, then you share your Heart', () => {
    let s = table({ field: [[], ['SOFA-010']] })
    const pl = () => s.players[1]
    s.players[1].extra = [inst('SOFA-001')]
    s = reduce(s, { t: 'endTurn' })
    expect(pl().thoughts.map((c) => c.cardId)).toEqual(['SOFA-001'])
    expect(pl().extra).toHaveLength(0)
    s.active = 0
    for (let i = 0; i < 5; i++) {
      s.active = 0
      s.phase = 'main'
      s = reduce(s, { t: 'endTurn' })
      expect(s.winner).toBe(null)
    }
    expect(pl().essenceStack).toHaveLength(0)
    s.active = 0
    s.phase = 'main'
    s = reduce(s, { t: 'endTurn' })
    expect(s.winner).toBe(0)
  })
})

describe('V2.7: thin Memories flip from the Subconscious', () => {
  it('flips the rest from the top of the Subconscious and puts them at its bottom', () => {
    const s = table({ memories: [['SOFA-001'], []] })
    s.players[0].extra = [inst('SOFA-028'), inst('SOFA-003'), inst('SOFA-004')]
    const order = s.players[0].extra.map((c) => c.uid)
    const f = flipCards(s, 0, 3)
    expect(f.map((c) => c.cardId)).toEqual(['SOFA-001', 'SOFA-028', 'SOFA-003'])
    expect(s.players[0].extra.map((c) => c.uid)).toEqual([order[2], order[0], order[1]])
    expect(s.players[0].memories.map((c) => c.cardId)).toEqual(['SOFA-001'])
  })
})

describe('V2.8: a sure hit wins ties against a flip', () => {
  it('sure vs flip tie goes to the sure hit; sure vs sure is still a tie', () => {
    // Aqua Beat sure 2 vs Sparkle Keys flipping one 2-star card = 2
    let s = table({ field: [['SOFA-001'], ['SOFA-002']], memories: [[], ['SOFA-017', 'SOFA-017']] })
    s = fight(s, 'SOFA-001', 'SOFA-002', ['sure', 'flip'])
    expect(s.lastFight?.attacker.total).toBe(s.lastFight?.defender.total)
    expect(s.lastFight?.outcome).toBe('attacker')
    let t = table({ field: [['SOFA-001'], ['SOFA-025']] })
    t = fight(t, 'SOFA-001', 'SOFA-025', ['sure', 'sure'])
    expect(t.lastFight?.attacker.total).toBe(t.lastFight?.defender.total)
    expect(t.lastFight?.outcome).toBe('tie')
  })
})
