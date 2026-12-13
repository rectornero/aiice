// "?demo=<turn>" opens a table that two bots have already played up to that turn, with you taking over seat 1
// against the bot. Used for screenshots and for checking the table mid-game; "?demo=<turn>&seed=<n>" repeats one.
// "&a=<deck>&b=<deck>" picks the starter decks; "&watch" lets the bot play both seats (trailer capture).

import { botPolicyFor } from '../game/bot'
import { extraDeckFor } from '../game/cards'
import { starterDecks } from '../game/decks'
import { whoMustAct, type MatchSetup } from '../game/driver'
import { newGame, reduce, type GameState } from '../game/engine'

export function demoSetup(search: string): MatchSetup | null {
  const q = new URLSearchParams(search)
  if (!q.has('demo')) return null
  const turn = Math.max(1, Number(q.get('demo')) || 4)
  const seed = Number(q.get('seed')) || 7
  const decks = starterDecks()
  const a = decks.find((d) => d.id === (q.get('a') ?? 'music')) ?? decks[0]
  const b = decks.find((d) => d.id === (q.get('b') ?? 'fate')) ?? decks[1] ?? decks[0]
  const bot = botPolicyFor('normal')
  let s: GameState = newGame({
    seed,
    decks: [a.cards, b.cards],
    extras: [extraDeckFor(a.cards, a.subconscious), extraDeckFor(b.cards, b.subconscious)],
    names: ['Player 1', 'Rival bot'],
    chooseValues: true,
  })
  for (let i = 0; i < 2000 && s.winner === null; i++) {
    const p = whoMustAct(s)
    if (p === null) break
    if (s.turn >= turn && p === 0 && s.active === 0 && !s.choices.length && !s.pendingFight) break
    const act = bot(s, p)
    const next = act ? reduce(s, act) : s
    if (next === s) break
    s = next
  }
  // the table shows only what happens from here on
  s = { ...s, lastFight: null, lastHit: s.lastHit ? { ...s.lastHit } : null }
  return { initial: s, seats: q.has('watch') ? ['bot', 'bot'] : ['local', 'bot'], bot }
}
