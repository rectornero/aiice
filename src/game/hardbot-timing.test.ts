import { describe, expect, it } from 'vitest'
import { gameSeed, playArena } from './arena'
import { botPolicyFor } from './bot'
import type { BotPolicy } from './driver'
import { hardPolicy } from './hardbot'
import { labDecks } from './botlab'

// How long the hard bot thinks per decision: HARDTIME=1 npx vitest run src/game/hardbot-timing.test.ts
const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {}

describe.skipIf(!env.HARDTIME)('hard bot timing', () => {
  it('measures', () => {
    const times: number[] = []
    const hard = hardPolicy(env.OPTS ? JSON.parse(env.OPTS) : {})
    const timed: BotPolicy = (s, p) => { const t = performance.now(); const a = hard(s, p); times.push(performance.now() - t); return a }
    const decks = labDecks()
    for (let g = 0; g < Number(env.GAMES ?? 40); g++)
      playArena({ seed: gameSeed(5, g), decks: [decks[g % decks.length], decks[(g * 7 + 3) % decks.length]], bots: [timed, botPolicyFor('normal')], swap: g % 2 === 1 })
    times.sort((a, b) => a - b)
    const q = (x: number) => times[Math.min(times.length - 1, Math.floor(x * times.length))].toFixed(0)
    process.stdout.write(`\nHARDTIME n=${times.length} mean ${(times.reduce((a, b) => a + b, 0) / times.length).toFixed(1)} p50 ${q(0.5)} p90 ${q(0.9)} p99 ${q(0.99)} max ${q(1)} ms\n`)
    expect(times.length).toBeGreaterThan(0)
  }, 3_600_000)
})
