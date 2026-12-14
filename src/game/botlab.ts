// Bot lab helpers: bot policies by name and the decks the bots are measured on (src/game/botlab.test.ts, docs/bot.md).

import { LEGACY_TUNING, normalPolicyWith, botPolicyFor } from './bot'
import type { ArenaDeck } from './arena'
import { STARTER_DECKS } from './cards'
import type { BotPolicy } from './driver'
import { hardPolicy } from './hardbot'
import { RIVALS } from './modes/road'

/** A policy by name: easy | legacy | normal | normal{json NormalTuning} | hard | hard{json HardBotOptions}. */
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

/** Every distinct deck the bots meet: the stock decks (starters, launch, archetypes) and the Rival Road decks. */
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
