// Which sounds a change of the table makes. Pure, so it is tested without audio. The fight reveal and the Essence
// calls play their own sounds in step with their animation (FightView.tsx, EssenceCall.tsx).
import { hasEclipseMark, hasHeartMark, hasShieldMark, hasSurgeMark, type CardInst, type GameState, type PlayerIdx } from '../game/engine'
import type { Sfx, Track } from './sound'

const cardsOnField = (s: GameState, p: PlayerIdx) =>
  s.players[p].stories.reduce((n, st) => n + st.cards.length + (st.relic ? 1 : 0), 0)

/** The sounds for going from `a` to `b`, seen by `viewer` (null: hot-seat, both players share the screen). */
export function tableCues(a: GameState, b: GameState, viewer: PlayerIdx | null): Sfx[] {
  const out: Sfx[] = []
  if (a === b) return out
  for (const p of [0, 1] as PlayerIdx[]) {
    const pa = a.players[p]
    const pb = b.players[p]
    // a draw: the hand grows by a card or two (setup deals are bigger and stay quiet)
    const drew = pb.thoughts.length - pa.thoughts.length
    if (drew > 0 && drew <= 2 && (viewer === null || viewer === p) && !out.includes('card_draw')) out.push('card_draw')
    if (cardsOnField(b, p) > cardsOnField(a, p) && !out.includes('card_play')) out.push('card_play')
    // a Word joins the Chant; the third one completes it and the Chant empties at once
    if (pb.chants.length > pa.chants.length) out.push(`chant_${Math.min(3, pb.chants.length)}` as Sfx)
    else if (pb.chantedTurn !== pa.chantedTurn && pb.chants.length < pa.chants.length) out.push('chant_3')
  }
  // a Whisper Word during a fight
  const wa = a.pendingFight?.whispered ?? [false, false]
  const wb = b.pendingFight?.whispered ?? [false, false]
  if ((wb[0] && !wa[0]) || (wb[1] && !wa[1])) out.push('chant_1')
  if (!a.pendingFight && b.pendingFight) out.push('fight')
  if (b.winner === null && (a.turn !== b.turn || a.active !== b.active) && (viewer === null || b.active === viewer)) out.push('turn')
  return out
}

/** The marks a flipped card shows, loudest first. */
export function markCues(c: CardInst): Sfx[] {
  const out: Sfx[] = []
  if (hasHeartMark(c)) out.push('mark_heart')
  if (hasEclipseMark(c)) out.push('mark_eclipse')
  if (hasSurgeMark(c)) out.push('mark_surge')
  if (hasShieldMark(c)) out.push('mark_shield')
  return out
}

/** Table music: the duel theme, and the showdown once someone has one face-down Value or none left. */
export function tableMusic(s: GameState): Track | null {
  if (s.winner !== null) return null
  return Math.min(s.players[0].essence, s.players[1].essence) <= 1 ? 'tense' : 'table'
}
