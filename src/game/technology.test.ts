import { describe, expect, it } from 'vitest'
import { CARD_BY_ID, STARTER_DECKS } from './cards'
import { validateDeck } from './decks'
import { enter, whisper } from './effects'
import { scapeFor } from './scapes'
import { fightBonus, hasTrait, newGame, powerBonus, RULES, top, type CardInst, type GameState, type PlayerIdx } from './engine'

// Tech, the fourth Domain (SOFA-177..196, 2026-12-21): gadget Relics and the Starwright Drydock.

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

describe('Tech starter deck', () => {
  it('is 20 + 10 Tech cards, 5 Hearts, at most 20 stars, curve 8/6/1 with 5 Words and Relics', () => {
    const d = STARTER_DECKS.tech
    expect(validateDeck(d.cards, d.subconscious)).toMatchObject({ ok: true, problems: [] })
    expect(d.cards.filter((c) => CARD_BY_ID[c].heart)).toHaveLength(5)
    expect(d.cards.reduce((a, c) => a + CARD_BY_ID[c].stars, 0)).toBeLessThanOrEqual(20)
    expect(new Set([...d.cards, ...d.subconscious!].map((c) => CARD_BY_ID[c].domain))).toEqual(new Set(['Tech']))
    const ch = (k: number) => d.cards.filter((c) => CARD_BY_ID[c].type === 'Entity' && CARD_BY_ID[c].chapter === k).length
    expect([ch(1), ch(2), ch(3)]).toEqual([8, 6, 1])
  })
  it('Tech has 3 Eclipse cards like every Domain, never on a Heart card', () => {
    const tech = Object.values(CARD_BY_ID).filter((c) => c.domain === 'Tech')
    expect(tech).toHaveLength(20)
    expect(tech.filter((c) => c.eclipse)).toHaveLength(3)
    expect(tech.filter((c) => c.eclipse && c.heart)).toHaveLength(0)
  })
  it('brings the Starwright Drydock', () => {
    expect(scapeFor(STARTER_DECKS.tech.cards)).toBe('SCAPE-04')
  })
})

describe('The Starwright Drydock', () => {
  it('makes Entities that hold a Relic brave; awakened, they also get +1', () => {
    const s = table({ field: [['SOFA-021', 'SOFA-025'], []], relic: [['SOFA-194', null], []] })
    s.players[0].scape = 'SCAPE-04'
    const geared = on(s, 'SOFA-021')
    expect(hasTrait(s, geared, 'brave')).toBe(true)
    expect(hasTrait(s, on(s, 'SOFA-025'), 'brave')).toBe(false)
    const plain = table({ field: [['SOFA-021'], []], relic: [['SOFA-196'], []] })
    plain.players[0].scape = 'SCAPE-04'
    expect(powerBonus(plain, on(plain, 'SOFA-021'))).toBe(0)
    plain.players[0].essenceStack.slice(0, RULES.scapeAwakenAt).forEach((e) => (e.up = true))
    expect(powerBonus(structuredClone(plain), on(plain, 'SOFA-021'))).toBe(1)
  })
})

describe('Technology cards', () => {
  it('Starforged Gauntlet gives its Entity +1', () => {
    const s = table({ field: [['SOFA-021'], []], relic: [['SOFA-180'], []] })
    expect(powerBonus(s, on(s, 'SOFA-021'))).toBe(1)
  })
  it('Cog Drone gets +1 only while it holds a Relic', () => {
    const bare = table({ field: [['SOFA-178'], []] })
    expect(powerBonus(bare, on(bare, 'SOFA-178'))).toBe(0)
    const geared = table({ field: [['SOFA-178'], []], relic: [['SOFA-056'], []] })
    expect(powerBonus(geared, on(geared, 'SOFA-178'))).toBe(1)
  })
  it('Hana Tetsuya gives +1 to your Entities that hold a Relic, not to the others or the rival', () => {
    const s = table({ field: [['SOFA-179', 'SOFA-021', 'SOFA-025'], ['SOFA-022']], relic: [[null, 'SOFA-056', null], ['SOFA-058']] })
    expect(powerBonus(s, on(s, 'SOFA-021'))).toBe(1)
    expect(powerBonus(s, on(s, 'SOFA-025'))).toBe(0)
    expect(powerBonus(s, on(s, 'SOFA-022', 1))).toBe(0)
  })
  it('Hana, Cog Drone and the Gauntlet stack (+3)', () => {
    const s = table({ field: [['SOFA-179', 'SOFA-178'], []], relic: [[null, 'SOFA-180'], []] })
    expect(powerBonus(s, on(s, 'SOFA-178'))).toBe(3)
  })
  it('Bolt Kit asks to remember a Tech Relic from the Memories', () => {
    const s = table({ field: [['SOFA-177'], []], memories: [['SOFA-180', 'SOFA-001', 'SOFA-056'], []] })
    const kit = top(s.players[0].stories[0])
    enter(s, kit, 0)
    const ids = (s.choices.at(-1)?.options ?? []).map((uid: string) => s.players[0].memories.find((c) => c.uid === uid)?.cardId)
    expect(ids).toContain('SOFA-180')
    expect(ids).not.toContain('SOFA-056')
  })
  it('Overclock whispered: +2 for an Entity holding a Relic, +1 without', () => {
    for (const [relic, n] of [['SOFA-056', 2], [null, 1]] as const) {
      const s = table({ field: [['SOFA-021'], ['SOFA-022']], relic: [[relic], []] })
      const mine = on(s, 'SOFA-021')
      s.pendingFight = { attacker: { player: 0, storyId: storyId(s, mine) }, defender: { player: 1, storyId: storyId(s, on(s, 'SOFA-022', 1)) }, modes: [null, null] }
      const base = fightBonus(structuredClone(s), mine, 'attacker')
      whisper(s, inst('SOFA-181'), 0)
      expect(fightBonus(structuredClone(s), mine, 'attacker') - base).toBe(n)
    }
  })
})

describe('More Tech cards', () => {
  it('Iris Kurokane gives Chapter 1 Tech Entities +1, not other Domains', () => {
    const s = table({ field: [['SOFA-190', 'SOFA-182', 'SOFA-021'], []] })
    expect(powerBonus(s, on(s, 'SOFA-182'))).toBe(1)
    expect(powerBonus(s, on(s, 'SOFA-021'))).toBe(0)
  })
  it('Vega Steelwing gives Entities that hold a Relic +1; Gearheart Paladin +1 more with a Relic', () => {
    const s = table({ field: [['SOFA-191', 'SOFA-187'], []], relic: [[null, 'SOFA-195'], []] })
    expect(powerBonus(s, on(s, 'SOFA-187'))).toBe(2)
    expect(hasTrait(s, on(s, 'SOFA-187'), 'defender')).toBe(true)
  })
  it('Emergency Repair: draw 1, +1 this turn to Entities that hold a Relic', () => {
    const s = table({ field: [['SOFA-021', 'SOFA-025'], []], relic: [['SOFA-180', null], []], memories: [['SOFA-001'], []] })
    enter(s, inst('SOFA-193'), 0)
    expect(s.players[0].thoughts.map((c) => c.cardId)).toContain('SOFA-001')
    const t = structuredClone(s)
    expect(powerBonus(t, on(t, 'SOFA-021'))).toBe(2)
    expect(powerBonus(t, on(t, 'SOFA-025'))).toBe(0)
  })
})
