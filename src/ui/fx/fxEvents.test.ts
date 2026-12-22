import { describe, expect, it } from 'vitest'
import { STARTER_DECKS } from '../../game/cards'
import { newGame, reduce, type GameState } from '../../game/engine'
import { fxEvents, fxLead } from './fxEvents'

const start = (seed = 1) => {
  const s = newGame({ seed, decks: [STARTER_DECKS.music.cards, STARTER_DECKS.fate.cards], names: ['A', 'B'] })
  s.active = 0
  return s
}

/** puts a card in the active player's Thoughts (from Memories, or traded out of the Essence stack) */
function putInHand(s: GameState, cardId: string) {
  const p = s.players[s.active]
  const held = p.thoughts.find((c) => c.cardId === cardId)
  if (held) return held.uid
  let i = p.memories.findIndex((c) => c.cardId === cardId)
  if (i < 0) {
    const e = p.essenceStack.find((x) => x.c.cardId === cardId)
    if (!e) {
      // not in this deck: add a fresh copy
      const c = { uid: `x${s.nextUid++}`, cardId }
      p.thoughts.push(c)
      return c.uid
    }
    p.memories.unshift(e.c)
    e.c = p.memories.splice(1, 1)[0]
    i = 0
  }
  const [c] = p.memories.splice(i, 1)
  p.thoughts.push(c)
  return c.uid
}
const twoTurns = (s: GameState) => reduce(reduce(s, { t: 'endTurn' }), { t: 'endTurn' })
/** answers any pending choices with no picks */
const settle = (s: GameState) => {
  for (let i = 0; i < 6 && s.choices.length; i++) s = reduce(s, { t: 'choose', player: s.choices[0].player, picks: [] })
  return s
}

describe('table effects', () => {
  it('plays nothing when nothing changed, and nothing on undo', () => {
    const s = start()
    expect(fxEvents(s, s, 0)).toEqual([])
    const n = reduce(s, { t: 'imagineNew', uid: putInHand(s, 'SOFA-001') })
    expect(fxEvents(n, s, 0)).toEqual([])
  })

  it('starts a Story and continues it, Chapter 3 with the thread below it', () => {
    let s = start()
    const ch1 = putInHand(s, 'SOFA-001')
    const ch2 = putInHand(s, 'SOFA-010')
    const ch3 = putInHand(s, 'SOFA-096')
    let n = settle(reduce(s, { t: 'imagineNew', uid: ch1 }))
    const storyId = n.players[0].stories[0].id
    expect(fxEvents(s, n, 0)).toEqual([{ kind: 'storyStarted', player: 0, storyId, cardId: 'SOFA-001', chapter: 1, fromHand: true }])
    // the rival sees it come from the other side
    expect(fxEvents(s, n, 1)[0]).toMatchObject({ fromHand: false })
    s = twoTurns(n)
    n = settle(reduce(s, { t: 'continue', uid: ch2, storyId }))
    expect(fxEvents(s, n, 0)).toEqual([{ kind: 'storyContinued', player: 0, storyId, cardId: 'SOFA-010', chapter: 2, earlier: ['SOFA-001'], fromHand: true }])
    s = twoTurns(n)
    n = settle(reduce(s, { t: 'continue', uid: ch3, storyId }))
    expect(n).not.toBe(s)
    expect(fxEvents(s, n, null)).toEqual([{ kind: 'storyContinued', player: 0, storyId, cardId: 'SOFA-096', chapter: 3, earlier: ['SOFA-001', 'SOFA-010'], fromHand: true }])
  })

  it('plays the attack when a fight starts', () => {
    let s = start()
    s = reduce(s, { t: 'imagineNew', uid: putInHand(s, 'SOFA-001') })
    s = reduce(s, { t: 'endTurn' })
    s = settle(reduce(s, { t: 'imagineNew', uid: putInHand(s, 'SOFA-024') }))
    s = reduce(reduce(s, { t: 'endTurn' }), { t: 'toFight' })
    const atk = s.players[0].stories[0].id
    const def = s.players[1].stories[0].id
    const n = reduce(s, { t: 'attack', storyId: atk, target: def })
    expect(n.pendingFight).not.toBeNull()
    expect(fxEvents(s, n, 0)).toEqual([{ kind: 'attack', player: 0, storyId: atk, cardId: 'SOFA-001', target: def, targetPlayer: 1, direct: false }])
    // the fight resolving plays no new attack
    const r = reduce(reduce(n, { t: 'chooseMode', player: 0, mode: 'sure' }), { t: 'chooseMode', player: 1, mode: 'sure' })
    expect(fxEvents(n, r, 0).filter((e) => e.kind === 'attack')).toEqual([])
  })

  it('plays a direct attack to the Essence, and the Heart when it is reached', () => {
    let s = start()
    s = reduce(s, { t: 'imagineNew', uid: putInHand(s, 'SOFA-001') })
    const id = s.players[0].stories[0].id
    let last: GameState = s
    for (let i = 0; i < 6; i++) {
      s = reduce(twoTurns(s), { t: 'toFight' })
      last = s
      s = reduce(s, { t: 'attack', storyId: id, target: 'player' })
      const ev = fxEvents(last, s, 0)
      expect(ev[0]).toEqual({ kind: 'attack', player: 0, storyId: id, cardId: 'SOFA-001', target: 'essence', targetPlayer: 1, direct: true, hitSeq: s.lastHit!.seq })
      if (i < 5) expect(ev).toHaveLength(1)
    }
    expect(s.winner).toBe(0)
    expect(fxEvents(last, s, 0)[1]).toEqual({ kind: 'heartReached', player: 1, source: 'Aqua Beat', seq: s.lastHit!.seq })
  })

  it('hands the Essence call a lead-in deadline', () => {
    expect(fxLead.wait(4)).toBe(0)
    fxLead.set(4, 700)
    const w = fxLead.wait(4)
    expect(w).toBeGreaterThan(600)
    expect(w).toBeLessThanOrEqual(700)
    expect(fxLead.wait(5)).toBe(0)
  })
})
