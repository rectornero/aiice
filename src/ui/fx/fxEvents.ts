// Which animation effects a change of the table plays. Pure (a diff of two states, like src/audio/cues.ts), so it is
// tested without a browser. FxLayer.tsx plays the events; the fight reveal and the Essence calls stay where they are.
import { card, top, type GameState, type PlayerIdx, type Story } from '../../game/engine'

export type FxEvent =
  /** a Chapter 1 opens a new Story */
  | { kind: 'storyStarted'; player: PlayerIdx; storyId: string; cardId: string; chapter: number; fromHand: boolean }
  /** a higher Chapter lands on a Story; `earlier` are the card ids below it (the thread that lights up), bottom first */
  | { kind: 'storyContinued'; player: PlayerIdx; storyId: string; cardId: string; chapter: number; earlier: string[]; fromHand: boolean }
  /** an attack: on an Entity (a fight starts) or straight at the Essence (target 'essence', a direct attack) */
  | { kind: 'attack'; player: PlayerIdx; storyId: string; cardId: string; target: string | 'essence'; targetPlayer: PlayerIdx; direct: boolean; hitSeq?: number }
  /** a hit reached the Heart (the game ends; EssenceCall plays the Heart cinematic) */
  | { kind: 'heartReached'; player: PlayerIdx; source?: string; seq: number }

/** The effects for going from `a` to `b`, seen by `viewer` (null: hot-seat, both players share the screen). */
export function fxEvents(a: GameState, b: GameState, viewer: PlayerIdx | null): FxEvent[] {
  const out: FxEvent[] = []
  if (a === b) return out
  // undo or a fresh deal goes back in time: nothing to play
  if (b.nextUid < a.nextUid) return out
  for (const p of [0, 1] as PlayerIdx[]) {
    const before = new Map<string, Story>(a.players[p].stories.map((st) => [st.id, st]))
    const fromHand = viewer === null || viewer === p
    for (const st of b.players[p].stories) {
      const old = before.get(st.id)
      const t = top(st)
      if (!old) {
        out.push({ kind: 'storyStarted', player: p, storyId: st.id, cardId: t.cardId, chapter: card(t).chapter, fromHand })
      } else if (st.cards.length > old.cards.length && top(old).uid !== t.uid) {
        out.push({ kind: 'storyContinued', player: p, storyId: st.id, cardId: t.cardId, chapter: card(t).chapter, earlier: st.cards.slice(0, -1).map((c) => c.cardId), fromHand })
      }
    }
  }
  // a fight starts: the attacker goes for an Entity
  const f = b.pendingFight
  if (f && !a.pendingFight) {
    const st = b.players[f.attacker.player].stories.find((x) => x.id === f.attacker.storyId)
    if (st) out.push({ kind: 'attack', player: f.attacker.player, storyId: st.id, cardId: top(st).cardId, target: f.defender.storyId, targetPlayer: f.defender.player, direct: false })
  }
  // a direct attack: no fight window, the attacker's Story marks a new attack and goes straight to the Essence
  if (!f && !a.pendingFight && a.active === b.active && a.turn === b.turn) {
    const p = b.active
    const before = new Map<string, Story>(a.players[p].stories.map((st) => [st.id, st]))
    for (const st of b.players[p].stories) {
      const old = before.get(st.id)
      if (!old || st.attackedTurn !== b.turn) continue
      if (old.attackedTurn === b.turn && (st.attacks ?? 1) <= (old.attacks ?? 1)) continue
      const hit = b.lastHit && b.lastHit.seq !== a.lastHit?.seq ? b.lastHit.seq : undefined
      const foe = (1 - p) as PlayerIdx
      out.push({ kind: 'attack', player: p, storyId: st.id, cardId: top(st).cardId, target: 'essence', targetPlayer: foe, direct: true, ...(hit !== undefined ? { hitSeq: hit } : {}) })
      break
    }
  }
  // the Heart is reached
  const h = b.lastHit
  if (h && h.seq !== a.lastHit?.seq && h.heart) out.push({ kind: 'heartReached', player: h.player, seq: h.seq, ...(h.source ? { source: h.source } : {}) })
  return out
}

/** How long (ms) an Essence call for hit `seq` should wait so the attack that caused it can land first.
 *  FxLayer sets it when it plays a direct attack; EssenceCall asks when it opens (asking twice is fine: it is a
 *  deadline, so React's StrictMode double effects get the same answer). */
const leads = new Map<number, number>()
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now())
export const fxLead = {
  set(seq: number, ms: number) {
    for (const [k, until] of leads) if (until < now() - 10_000) leads.delete(k)
    leads.set(seq, now() + ms)
  },
  /** ms left to wait for hit `seq` (0: none) */
  wait(seq: number): number {
    return Math.max(0, (leads.get(seq) ?? 0) - now())
  },
}
