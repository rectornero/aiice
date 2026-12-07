import { describe, expect, it } from 'vitest'
import { STARTER_DECKS } from './cards'
import { whoMustAct } from './driver'
import { newGame, reduce, type GameState, type PlayerIdx } from './engine'
import { determinize, hardPolicy } from './hardbot'
import { botPolicyFor } from './bot'

const start = (seed: number) => newGame({ seed, decks: [STARTER_DECKS.music.cards, STARTER_DECKS.fate.cards], names: ['A', 'B'] })
const sorted = (xs: { cardId: string }[]) => xs.map((c) => c.cardId).sort()

describe('hard bot', () => {
  it('only reshuffles what the player cannot see', () => {
    const s = start(3)
    let x = 1
    const w = determinize(s, 0, () => ((x = (x * 16807) % 2147483647) / 2147483647))
    // own hand and Values stay, their order of Memories may change
    expect(w.players[0].thoughts).toEqual(s.players[0].thoughts)
    expect(w.players[0].essenceStack).toEqual(s.players[0].essenceStack)
    expect(sorted(w.players[0].memories)).toEqual(sorted(s.players[0].memories))
    // the rival keeps the same number of cards in each zone, from the same pool
    const f = s.players[1], g = w.players[1]
    expect(g.thoughts.length).toBe(f.thoughts.length)
    expect(g.memories.length).toBe(f.memories.length)
    expect(sorted([...g.thoughts, ...g.memories, ...g.essenceStack.map((e) => e.c)])).toEqual(sorted([...f.thoughts, ...f.memories, ...f.essenceStack.map((e) => e.c)]))
    // the real game is untouched
    expect(s.players[1].thoughts).toEqual(f.thoughts)
  })

  it('plays a whole game with legal actions only', () => {
    const bots = [hardPolicy({ rollouts: 2, candidates: 3, horizon: 3 }), botPolicyFor('normal')]
    let s: GameState = start(11)
    for (let i = 0; i < 4000 && s.winner === null && s.turn <= 60; i++) {
      const p = whoMustAct(s) as PlayerIdx
      const a = bots[p](s, p)
      expect(a).not.toBeNull()
      const next = reduce(s, a!)
      expect(next).not.toBe(s)
      s = next
    }
    expect(s.winner).not.toBeNull()
  }, 60_000)

  it('is deterministic for the same state', () => {
    const s = start(5)
    const p = whoMustAct(s) as PlayerIdx
    const bot = hardPolicy({ rollouts: 2 })
    expect(bot(s, p)).toEqual(bot(s, p))
  })
})
