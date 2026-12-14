// Plays a bot match through a running relay Worker. Skipped unless RELAY_URL is set, e.g.
//   npx wrangler dev   then   RELAY_URL=ws://127.0.0.1:8787/api/relay npx vitest run src/net/relay-live.test.ts
// The deploy check (scripts/cf-check.mjs) runs the same against the deployed site.
import { describe, expect, it } from 'vitest'
import { botPolicy } from '../game/bot'
import { STARTER_DECKS } from '../game/cards'
import { whoMustAct } from '../game/driver'
import { reduce, type GameState } from '../game/engine'
import { createRoom, joinRoom, newRoomCode, type KV } from './match'
import { wsTransport } from './transport'

const url = process.env.RELAY_URL
const kv = (): KV => {
  const map = new Map<string, string>()
  return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => void map.set(k, v), removeItem: (k) => void map.delete(k) }
}
const until = async (ok: () => boolean, ms = 15000) => {
  const end = Date.now() + ms
  while (!ok()) {
    if (Date.now() > end) throw new Error('timed out')
    await new Promise((r) => setTimeout(r, 10))
  }
}

describe.skipIf(!url)('live relay', () => {
  it('plays a whole bot match through the relay', async () => {
    const opts = { url }
    const code = newRoomCode()
    const h = createRoom({ name: 'Ann', deck: STARTER_DECKS.music.cards, code, transport: wsTransport(code, 'host-' + code, opts), storage: kv(), heartbeatMs: 0 })
    await until(() => h.net.status() !== 'offline')
    const g = joinRoom({ name: 'Bo', deck: STARTER_DECKS.fate.cards, code, transport: wsTransport(code, 'guest-' + code, opts), storage: kv(), heartbeatMs: 0 })
    await until(() => !!h.setup() && !!g.setup())
    const mk = (m: typeof h) => {
      const setup = m.setup()!
      const t = { s: setup.initial as GameState, seat: setup.localSeat, n: 0 }
      setup.net.subscribe((a) => {
        t.s = reduce(t.s, a)
        t.n++
      })
      return { t, net: setup.net }
    }
    const A = mk(h)
    const B = mk(g)
    let moves = 0
    for (let i = 0; i < 400 && A.t.s.winner === null; i++) {
      const who = whoMustAct(A.t.s)
      if (who === null) break
      const n = A.t.n
      ;(who === A.t.seat ? A.net : B.net).submit(botPolicy(A.t.s, who)!)
      await until(() => A.t.n > n && B.t.n === A.t.n)
      moves++
    }
    expect(A.t.s.winner).not.toBeNull()
    expect(B.t.s).toEqual(A.t.s)
    console.log(`live relay: ${moves} actions, winner seat ${A.t.s.winner}`)
    h.leave()
    g.leave()
  }, 120_000)
})
