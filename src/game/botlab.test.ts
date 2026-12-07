import { describe, expect, it } from 'vitest'
import { gameSeed, playArena, type ArenaDeck } from './arena'
import { LEGACY_TUNING, normalPolicyWith, botPolicyFor } from './bot'
import { STARTER_DECKS } from './cards'
import type { BotPolicy } from './driver'
import { hardPolicy } from './hardbot'
import { RIVALS } from './modes/road'

// Bot lab: two bot policies play every deck pairing (3 starters + the Rival Road decks), both seats.
//   BOTLAB=1 A=normal B=legacy GAMES=2 SHARD=0/4 npx vitest run src/game/botlab.test.ts
// or all four cores at once: node scripts/botlab.mjs A B [games per pairing]
// A policy is easy | legacy | normal | normal{json NormalTuning} | hard | hard{json HardBotOptions}.
// Prints "BOTLAB <A wins> <B wins> <draws> <ms per A move>".
const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {}

export function policyFrom(spec: string): BotPolicy {
  const m = /^(\w+)(\{.*\})?$/.exec(spec.trim())
  if (!m) throw new Error(`bad policy ${spec}`)
  const opts = m[2] ? JSON.parse(m[2]) : {}
  switch (m[1]) {
    case 'easy': return botPolicyFor('easy')
    case 'legacy': return normalPolicyWith({ ...LEGACY_TUNING, ...opts })
    case 'normal': return normalPolicyWith(opts)
    case 'hard': return hardPolicy(opts)
  }
  throw new Error(`bad policy ${spec}`)
}

/** Every distinct deck the bots meet: the starters and the Rival Road decks. */
export function labDecks(): (ArenaDeck & { name: string })[] {
  const out: (ArenaDeck & { name: string })[] = []
  const seen = new Set<string>()
  const add = (name: string, d: ArenaDeck) => {
    const k = [...d.cards].sort().join(',')
    if (!seen.has(k)) { seen.add(k); out.push({ name, ...d }) }
  }
  for (const [k, d] of Object.entries(STARTER_DECKS)) add(k, d)
  for (const r of RIVALS) add(r.id, r)
  return out
}

describe.skipIf(!env.BOTLAB)('bot lab', () => {
  it('plays', () => {
    const [shard, shards] = (env.SHARD ?? '0/1').split('/').map(Number)
    const games = Number(env.GAMES ?? 2)
    const timed = (pol: BotPolicy) => {
      const t = { ms: 0, n: 0 }
      const f: BotPolicy = (s, p) => { const t0 = performance.now(); const a = pol(s, p); t.ms += performance.now() - t0; t.n++; return a }
      return { f, t }
    }
    const A = timed(policyFrom(env.A ?? 'normal'))
    const B = policyFrom(env.B ?? 'legacy')
    const decks = labDecks()
    let a = 0, b = 0, d = 0, k = 0
    for (let i = 0; i < decks.length; i++)
      for (let j = 0; j < decks.length; j++)
        for (let g = 0; g < games; g++) {
          // both seats for every game seed: g and the swap alternate
          for (const swap of [false, true]) {
            if (k++ % shards !== shard) continue
            const r = playArena({ seed: gameSeed(Number(env.SEED ?? 1) + i * 131 + j * 17, g), decks: [decks[i], decks[j]], bots: [A.f, B], swap })
            if (r.winner === 0) a++
            else if (r.winner === 1) b++
            else d++
          }
        }
    process.stdout.write(`\nBOTLAB ${a} ${b} ${d} ${(A.t.ms / Math.max(1, A.t.n)).toFixed(2)}\n`)
    expect(a + b + d).toBeGreaterThan(0)
  }, 7_200_000)
})
