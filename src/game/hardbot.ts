// Hard bot: the normal bot's best few ideas, each tried out in quick imagined games ("rollouts") before it picks one.
// It plays fair: before imagining, it reshuffles everything it can't see (the rival's Thoughts, face-down Values and
// Memories, both decks' order, a hidden fight mode), so it never uses hidden cards. Deterministic from the state.

import { normalCandidates, botPolicyFor, positionScore, turnActions } from './bot'
import { whoMustAct, type BotPolicy } from './driver'
import { canWhisper, reduce, type Action, type GameState, type PlayerIdx } from './engine'

export interface HardBotOptions {
  /** imagined games per candidate action */
  rollouts: number
  /** how many candidate moves are compared (the normal bot's ranked ideas first) */
  candidates: number
  /** each imagined game is played until this many turns after the decision's turn (0 = to the end of this turn),
   *  then scored (see score) */
  horizon: number
  /** how an imagined game that hasn't ended is scored: 'values' = Values left only, 'position' = the board, hand and
   *  Values (positionScore in bot.ts) */
  score: 'values' | 'position'
  /** also compare moves the normal bot doesn't rank (any legal play, ending the turn, every Whisper in a fight),
   *  up to `candidates` in all */
  wide: boolean
  /** also try out card-effect choices that pick one target (up to `candidates` options), not just the normal pick */
  choices: boolean
  /** extra score for the normal bot's own first pick, so near-ties keep its (cheaper, steadier) choice */
  prior: number
  /** table only: stop imagining after this many milliseconds (at least 3 worlds), so slow phones don't freeze */
  budgetMs?: number
}

// Measured in src/game/botlab.test.ts against the tuned normal bot, every pairing of the 19 starter, launch, archetype
// and Rival Road decks, both seats (docs/bot.md). To the end of this turn, board-scored: 60-61% at about 27 ms a move.
// One turn deeper: 61% at 65 ms. More worlds or moves: no gain. Values-only scoring: 55%. PR 26's first setting
// (12 worlds, 6 ideas, 12 turns ahead, Values-only): 49% at 460 ms a move.
export const HARD_DEFAULTS: HardBotOptions = { rollouts: 6, candidates: 8, horizon: 0, prior: 0.03, score: 'position', wide: true, choices: true }

const normal = botPolicyFor('normal')
const foeOf = (p: PlayerIdx): PlayerIdx => (p === 0 ? 1 : 0)

function mulberry(seed: number) {
  let t = seed | 0
  return () => {
    t = (t + 0x6d2b79f5) | 0
    let x = Math.imul(t ^ (t >>> 15), t | 1)
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61)
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296
  }
}

function shuffleIn<T>(a: T[], r: () => number) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** One possible world as `p` sees it: what `p` can't see is dealt again at random. */
export function determinize(s: GameState, p: PlayerIdx, r: () => number): GameState {
  const w = structuredClone(s)
  const foe = foeOf(p)
  const f = w.players[foe]
  // the rival's hidden cards: Thoughts, Memories and face-down Values are one unknown pool
  const downs = f.essenceStack.filter((e) => !e.up)
  const pool = shuffleIn([...f.thoughts, ...f.memories, ...downs.map((e) => e.c)], r)
  const nT = f.thoughts.length
  const nM = f.memories.length
  f.thoughts = pool.slice(0, nT)
  f.memories = pool.slice(nT, nT + nM)
  downs.forEach((e, i) => { e.c = pool[nT + nM + i] })
  shuffleIn(f.extra, r)
  // our own deck order is unknown too
  shuffleIn(w.players[p].memories, r)
  shuffleIn(w.players[p].extra, r)
  // the attacker's fight mode is hidden from the defender until both have chosen
  const pf = w.pendingFight
  if (pf && !pf.sides && pf.defender.player === p && pf.modes[pf.attacker.player] && !pf.modes[p]) {
    pf.modes[pf.attacker.player] = r() < 0.5 ? 'sure' : 'flip'
  }
  w.rng = Math.floor(r() * 2 ** 31)
  return w
}

/** Plays an imagined game on with two normal bots until turn `stop`; 1 = p wins, 0 = p loses, between = how far
 *  ahead p is when it stops. */
function rollout(w: GameState, p: PlayerIdx, stop: number, score: HardBotOptions['score']): number {
  let s = w
  for (let i = 0; i < 3000 && s.winner === null && s.turn <= stop; i++) {
    const who = whoMustAct(s)
    if (who === null) break
    const a = normal(s, who)
    const next = a ? reduce(s, a) : s
    if (next === s) break
    s = next
  }
  if (s.winner !== null) return s.winner === p ? 1 : 0
  if (score === 'position') return 0.5 + 0.45 * Math.tanh(positionScore(s, p) / 25)
  const mine = s.players[p].essence
  const theirs = s.players[foeOf(p)].essence
  return 0.5 + 0.08 * (mine - theirs)
}

const key = (a: Action) => JSON.stringify(a)

/** The few legal actions worth comparing, the normal bot's favourite first. */
export function candidateActions(s: GameState, p: PlayerIdx, max: number, wide = false): Action[] {
  const out: Action[] = []
  const seen = new Set<string>()
  let tried = 0
  for (const a of normalCandidates(s, p)) {
    if (++tried > 60) break
    const k = key(a)
    if (seen.has(k)) continue
    seen.add(k)
    if (reduce(s, a) === s) continue
    out.push(a)
    if (out.length >= max) break
  }
  // wide: the moves the normal bot doesn't think of, after its own ideas
  const f = s.pendingFight
  if (wide && !s.choices.length) {
    const more: Action[] = f
      ? s.players[p].thoughts.filter((c) => !canWhisper(s, p, c)).map((c) => ({ t: 'whisper', player: p, uid: c.uid }) as Action)
      : [...turnActions(s, p), { t: 'endTurn' }]
    for (const a of more) {
      if (out.length >= max) break
      const k = key(a)
      if (seen.has(k) || reduce(s, a) === s) continue
      seen.add(k)
      out.push(a)
    }
  }
  // a fight mode or a Dare is always worth comparing both ways
  if (!s.choices.length && f) {
    const extra: Action[] = f.sides
      ? [{ t: 'dare', player: p, dare: true }, { t: 'dare', player: p, dare: false }]
      : [{ t: 'chooseMode', player: p, mode: 'sure' }, { t: 'chooseMode', player: p, mode: 'flip' }]
    for (const a of extra) if (!seen.has(key(a)) && reduce(s, a) !== s) { seen.add(key(a)); out.push(a) }
  }
  return out
}

function stateSeed(s: GameState, p: PlayerIdx) {
  let h = 2166136261 ^ p
  const k = `${s.rng}|${s.turn}|${s.nextUid}|${s.log.length}|${s.phase}|${s.choices.length}`
  for (let i = 0; i < k.length; i++) h = Math.imul(h ^ k.charCodeAt(i), 16777619)
  return h >>> 0
}

export function hardPolicy(opts: Partial<HardBotOptions> = {}): BotPolicy {
  const o = { ...HARD_DEFAULTS, ...opts }
  return (s, p) => {
    if (whoMustAct(s) !== p) return null
    // setup and card-effect choices: the normal bot's pick (rolling out a 5-of-20 Value choice isn't worth it);
    // with `choices`, a one-target choice tries each target (the normal pick first)
    const ch = s.choices[0]
    let cands: Action[]
    if (ch) {
      if (!o.choices || ch.min !== 1 || ch.max !== 1 || ch.effect === 'values' || ch.options.length < 2) return normal(s, p)
      const first = normal(s, p)
      cands = [first, ...ch.options.map((uid): Action => ({ t: 'choose', player: p, picks: [uid] }))]
        .filter((a, i, all): a is Action => !!a && all.findIndex((b) => b && key(b) === key(a)) === i && reduce(s, a) !== s)
        .slice(0, o.candidates)
    } else cands = candidateActions(s, p, o.candidates, o.wide)
    if (cands.length <= 1) return cands[0] ?? normal(s, p)
    const r = mulberry(stateSeed(s, p))
    // the same imagined worlds for every candidate, so they're compared fairly; world by world, so a time budget
    // (on slow phones) stops between worlds and every candidate has seen the same ones
    const totals = cands.map(() => 0)
    const t0 = o.budgetMs ? Date.now() : 0
    let worlds = 0
    for (let i = 0; i < o.rollouts; i++) {
      const w = determinize(s, p, r)
      const seed = Math.floor(r() * 2 ** 31)
      cands.forEach((a, k) => {
        const start = { ...w, rng: seed }
        const next = reduce(start, a)
        totals[k] += next === start ? 0 : rollout(next, p, s.turn + o.horizon, o.score)
      })
      worlds++
      if (o.budgetMs && worlds >= 3 && Date.now() - t0 > o.budgetMs) break
    }
    let best = cands[0]
    let bestScore = -Infinity
    cands.forEach((a, k) => {
      const score = totals[k] / worlds + (k === 0 ? o.prior : 0)
      if (score > bestScore) { bestScore = score; best = a }
    })
    return best
  }
}
