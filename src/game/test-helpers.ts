// Shared by the tests: fights in tests written before the Dare (rules v0.4) hold every Dare, so they keep testing what they did.
import { reduce, type GameState } from './engine'

/** Answers every pending Dare decision with "hold", so the fight resolves as it stands. */
export function holdDares(s: GameState): GameState {
  for (let i = 0; i < 4 && s.pendingFight?.sides && s.pendingFight.darer != null; i++)
    s = reduce(s, { t: 'dare', player: s.pendingFight.darer, dare: false })
  return s
}
