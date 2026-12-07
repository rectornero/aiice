// Rules lab: compares rule variants (RULES switches) with bot-vs-bot games over every starter-deck pairing.
// Run: RULES_LAB=1 npx vitest run src/game/rules-lab.test.ts   (optional: LAB_GAMES=400 LAB_VARIANTS=base,noDare LAB_OUT=/tmp/lab.json)
// Rules thread, 2026-12-07. It only reads the engine, so it can't change a game; each variant restores RULES after it.

import { describe, expect, it } from 'vitest'
import { STARTER_DECKS } from './cards'
import { RULES, hasShieldMark, type Action, type FightResult, type GameState } from './engine'
import { playGame } from './sim'

const proc = (globalThis as { process?: { env: Record<string, string | undefined>; stdout: { write(s: string): void } } }).process
const env = proc?.env ?? {}

type Rules = typeof RULES
export interface Variant { name: string; why: string; rules: Partial<Rules> }

export const VARIANTS: Variant[] = [
  { name: 'base', why: 'the rules as they stand in RULES', rules: {} },
  { name: 'v04', why: 'v0.4 as merged on 2026-12-04 (before the Rules thread rulings of 2026-12-07)', rules: { insteadNeedsValue: false, flipEachCardOnce: false, zeroFlipsTakeSure: false } },
  { name: 'oldTimeless', why: 'timeless / Kurogane reveal a Value even with none face down (reaches the Heart)', rules: { insteadNeedsValue: false } },
  { name: 'surgeCap5', why: 'Surge chains capped at 5 extra cards, flipped cards can come round again', rules: { flipEachCardOnce: false } },
  { name: 'dareNoTie', why: 'Dare only when behind, not when tied', rules: { dareOnTie: false } },
  { name: 'obs1', why: 'the Observatory Dares with 1 card like everyone', rules: { observatoryDareFlips: 1 } },
  { name: 'second5', why: 'the second player draws 5, not 6', rules: { secondPlayerExtraCard: false } },
  { name: 'noDare', why: 'v0.4 without the Dare', rules: { dare: false } },
  { name: 'noScapes', why: 'v0.4 without Scapes', rules: { scapes: false } },
  { name: 'v03', why: 'v0.3: no Dare, no Scapes', rules: { dare: false, scapes: false } },
  { name: 'noTimeless', why: 'timeless does nothing', rules: { timeless: false } },
  { name: 'attackOnStart', why: 'an Entity may attack the turn its Story starts', rules: { noAttackOnStartTurn: false } },
  { name: 'noSureTies', why: 'a tie always does nothing (sure hit no longer wins ties)', rules: { sureWinsTies: false } },
  { name: 'noCap', why: 'no +3 bonus cap', rules: { bonusCap: 0 } },
]

interface Tally {
  games: number; decided: number; turns: number; firstWins: number; heart: number; winnerValues: number
  fights: number; ties: number; atkWins: number; flipsAtk: number; flipsDef: number
  dares: number; dareWins: number; darePaid: number; zeroFlipFights: number; surgeChainsMax: number; surges: number
  eclipses: number; shields: number; whispers: number
  touches: number; bare: number; direct: number
  ends: Record<string, number>
  deckWins: Record<string, number>; deckGames: Record<string, number>
}

const newTally = (): Tally => ({
  games: 0, decided: 0, turns: 0, firstWins: 0, heart: 0, winnerValues: 0,
  fights: 0, ties: 0, atkWins: 0, flipsAtk: 0, flipsDef: 0,
  dares: 0, dareWins: 0, darePaid: 0, zeroFlipFights: 0, surgeChainsMax: 0, surges: 0,
  eclipses: 0, shields: 0, whispers: 0, touches: 0, bare: 0, direct: 0,
  ends: {}, deckWins: {}, deckGames: {},
})

/** What ended the game, read from the log lines of the winning action. */
function endCause(lines: string[]): string {
  const t = lines.join('\n')
  if (/shares their Heart/.test(t)) return 'nothing left to draw'
  if (/concedes/.test(t)) return 'concede'
  const heart = /Heart is reached/.test(t)
  if (!heart) return 'other'
  if (/dared and didn't win/.test(t)) return 'Dare price'
  if (/is timeless/.test(t)) return 'timeless'
  if (/Memories touch/.test(t)) return 'touch'
  if (/laid bare/.test(t)) return 'Story laid bare'
  if (/reaches .*Essence! “I Dream your Value!”/.test(t)) return 'direct attack'
  return 'card effect'
}

function newLines(prev: GameState, next: GameState) {
  const last = prev.log[prev.log.length - 1]
  const i = last === undefined ? -1 : next.log.lastIndexOf(last)
  return next.log.slice(i + 1)
}

export function runVariant(v: Variant, games: number, seed = 7): Tally {
  const saved = { ...RULES }
  Object.assign(RULES, v.rules)
  const t = newTally()
  try {
    const keys = Object.keys(STARTER_DECKS)
    const pairs: [string, string][] = []
    for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) pairs.push([keys[i], keys[j]])
    for (const [a, b] of pairs) {
      for (let g = 0; g < games; g++) {
        const gs = (Math.imul(seed ^ 0x5bd1e995, 31) + Math.imul(g + 1, 0x9e3779b1) + a.length * 977 + b.length * 131) | 0
        let lastLines: string[] = []
        const onAction = (s: GameState, act: Action, next: GameState) => {
          lastLines = newLines(s, next)
          if (act.t === 'whisper') t.whispers++
          // a fight resolved on this action (resolveFight logs one "Fight: …" line)
          if (next.lastFight && lastLines.some((l) => l.startsWith('Fight: '))) countFight(t, next.lastFight)
          if (next.lastHit && next.lastHit.seq !== s.lastHit?.seq) {
            if (next.lastHit.how === 'touch') t.touches++
            if (next.lastHit.how === 'bare') t.bare++
          }
          if (act.t === 'attack' && act.target === 'player') t.direct++
        }
        const r = playGame({ seed: gs, decks: [STARTER_DECKS[a].cards, STARTER_DECKS[b].cards], levels: ['normal', 'normal'], swap: g % 2 === 1, onAction })
        t.games++
        t.turns += r.turns
        t.deckGames[a] = (t.deckGames[a] ?? 0) + 1
        t.deckGames[b] = (t.deckGames[b] ?? 0) + 1
        if (r.winnerDeck === null) { t.ends.draw = (t.ends.draw ?? 0) + 1; continue }
        t.decided++
        const w = r.winnerDeck === 0 ? a : b
        t.deckWins[w] = (t.deckWins[w] ?? 0) + 1
        if (r.winnerDeck === r.firstDeck) t.firstWins++
        if (r.heart) t.heart++
        t.winnerValues += r.winnerEssence
        const cause = endCause(lastLines)
        t.ends[cause] = (t.ends[cause] ?? 0) + 1
      }
    }
  } finally {
    Object.assign(RULES, saved)
  }
  return t
}

function countFight(t: Tally, f: FightResult) {
  t.fights++
  if (f.outcome === 'tie') t.ties++
  if (f.outcome === 'attacker') t.atkWins++
  if (f.attacker.mode === 'flip') t.flipsAtk++
  if (f.defender.mode === 'flip') t.flipsDef++
  for (const [x, role] of [[f.attacker, 'attacker'], [f.defender, 'defender']] as const) {
    if (x.mode === 'flip' && x.flips === 0) t.zeroFlipFights++
    if (x.dared) {
      t.dares++
      if (f.outcome === role) t.dareWins++
      if (x.paid) t.darePaid++
    }
    if (x.surged) { t.surges += x.surged; t.surgeChainsMax = Math.max(t.surgeChainsMax, x.surged) }
    if (x.parts?.some((p) => p.label.startsWith('eclipsed'))) t.eclipses++
    if (x === (f.outcome === 'attacker' ? f.defender : f.outcome === 'defender' ? f.attacker : null) && x.flipped.some(hasShieldMark)) t.shields++
  }
}

export function summary(v: Variant, t: Tally) {
  const pct = (n: number, d: number) => (d ? Math.round((1000 * n) / d) / 10 : 0)
  const domains = Object.fromEntries(Object.keys(t.deckGames).map((k) => [k, pct(t.deckWins[k] ?? 0, t.deckGames[k])]))
  return {
    variant: v.name, why: v.why, games: t.games,
    domainWinPct: domains,
    firstPlayerPct: pct(t.firstWins, t.decided), drawPct: pct(t.games - t.decided, t.games),
    avgTurns: Math.round((10 * t.turns) / t.games) / 10, heartPct: pct(t.heart, t.decided), winnerValuesLeft: Math.round((100 * t.winnerValues) / Math.max(1, t.decided)) / 100,
    fightsPerGame: Math.round((10 * t.fights) / t.games) / 10, tiePct: pct(t.ties, t.fights), attackerWinPct: pct(t.atkWins, t.fights),
    attackFlipPct: pct(t.flipsAtk, t.fights), defenseFlipPct: pct(t.flipsDef, t.fights),
    daresPerGame: Math.round((100 * t.dares) / t.games) / 100, dareWinPct: pct(t.dareWins, t.dares), darePaidPerGame: Math.round((100 * t.darePaid) / t.games) / 100,
    zeroFlipFightsPerGame: Math.round((100 * t.zeroFlipFights) / t.games) / 100, longestSurgeChain: t.surgeChainsMax, surgesPerGame: Math.round((100 * t.surges) / t.games) / 100,
    eclipsesPerGame: Math.round((100 * t.eclipses) / t.games) / 100, whispersPerGame: Math.round((100 * t.whispers) / t.games) / 100,
    touchesPerGame: Math.round((100 * t.touches) / t.games) / 100, laidBarePerGame: Math.round((100 * t.bare) / t.games) / 100, directPerGame: Math.round((100 * t.direct) / t.games) / 100,
    endedBy: Object.fromEntries(Object.entries(t.ends).sort((a, b) => b[1] - a[1]).map(([k, n]) => [k, pct(n, t.games)])),
  }
}

describe.skipIf(!env.RULES_LAB)('rules lab', () => {
  it('compares rule variants', async () => {
    const games = Number(env.LAB_GAMES ?? 200)
    const pick = env.LAB_VARIANTS?.split(',')
    const out = []
    for (const v of VARIANTS.filter((x) => !pick || pick.includes(x.name))) {
      const t0 = Date.now()
      const s = summary(v, runVariant(v, games, Number(env.LAB_SEED ?? 7)))
      out.push(s)
      proc?.stdout.write(`\n${JSON.stringify(s)}  (${((Date.now() - t0) / 1000).toFixed(0)} s)\n`)
    }
    if (env.LAB_OUT) {
      const fs = await import('node:fs')
      fs.writeFileSync(env.LAB_OUT, JSON.stringify(out, null, 2))
    }
    expect(out.length).toBeGreaterThan(0)
  }, 3_600_000)
})
