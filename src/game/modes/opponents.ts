// Bot opponents for the game modes, from a gentle first rival to the hard bot.
// skill mixes the two simple bots per decision: 0 = always the easy bot, 1 = always the normal bot.
// 'hard' compares the normal bot's best ideas in imagined games first (hardbot.ts).

import { botPolicyFor } from '../bot'
import type { BotPolicy } from '../driver'
import type { GameState, PlayerIdx } from '../engine'
import { hardPolicy } from '../hardbot'

/** how long the hard bot may think per decision at the table */
export const HARD_TABLE_BUDGET_MS = 900

export type Opponent = { kind: 'mixed'; skill: number } | { kind: 'hard' }

export const OPPONENT_LABEL = (o: Opponent) =>
  o.kind === 'hard' ? 'Hard' : o.skill >= 1 ? 'Normal' : o.skill <= 0 ? 'Easy' : o.skill < 0.5 ? 'Easy+' : 'Normal−'

function mix(s: GameState, p: PlayerIdx) {
  let h = 2166136261 ^ (p * 7919)
  const k = `${s.rng}|${s.turn}|${s.nextUid}|${s.log.length}|${s.phase}|${s.choices.length}`
  for (let i = 0; i < k.length; i++) h = Math.imul(h ^ k.charCodeAt(i), 16777619)
  return (h >>> 0) / 4294967296
}

/** onTable: the hard bot stops thinking after a moment, so a slow phone doesn't freeze (simulations leave it off). */
export function opponentPolicy(o: Opponent, onTable = false): BotPolicy {
  if (o.kind === 'hard') return hardPolicy(onTable ? { budgetMs: HARD_TABLE_BUDGET_MS } : {})
  const easy = botPolicyFor('easy')
  const normal = botPolicyFor('normal')
  if (o.skill >= 1) return normal
  if (o.skill <= 0) return easy
  return (s, p) => (mix(s, p) < o.skill ? normal(s, p) : easy(s, p)) ?? normal(s, p)
}
