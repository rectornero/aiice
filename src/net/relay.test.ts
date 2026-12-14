// End-to-end: two match clients talk over wsTransport to the real room logic (src/net/roomCore.ts), the same code the
// Cloudflare Durable Object runs (worker/room.ts). Sockets here are in-process fakes with asynchronous delivery.
import { describe, expect, it } from 'vitest'
import { botPolicy } from '../game/bot'
import { STARTER_DECKS } from '../game/cards'
import { whoMustAct } from '../game/driver'
import { reduce, type GameState } from '../game/engine'
import { createRoom, joinRoom, newRoomCode, type KV, type Match } from './match'
import { memoryRoomStore, roomClose, roomMessage, roomOpen, type RoomSocket } from './roomCore'
import { wsTransport, type SocketLike } from './transport'

const kv = (): KV => {
  const map = new Map<string, string>()
  return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => void map.set(k, v), removeItem: (k) => void map.delete(k) }
}

const later = (f: () => void) => setTimeout(f, 1)

/** A fake relay: one room per code, the real room logic, sockets that deliver asynchronously. */
function fakeRelay() {
  const rooms = new Map<string, { store: ReturnType<typeof memoryRoomStore>; socks: Set<RoomSocket & { kill(): void }> }>()
  const connect = (url: string): SocketLike => {
    const u = new URL(url)
    const code = u.searchParams.get('code')!
    const id = u.searchParams.get('id')!
    const after = Number(u.searchParams.get('after'))
    const room = rooms.get(code) ?? { store: memoryRoomStore(), socks: new Set() }
    rooms.set(code, room)
    let open = true
    const client: SocketLike = {
      readyState: 1,
      onopen: null,
      onmessage: null,
      onclose: null,
      onerror: null,
      send: (text) => later(() => open && roomMessage(room.store, server, text, [...room.socks], Date.now())),
      close: () => server.kill(),
    }
    const server = {
      id,
      send: (text: string) => later(() => open && client.onmessage?.({ data: text })),
      kill() {
        if (!open) return
        open = false
        room.socks.delete(server)
        roomClose([...room.socks])
        later(() => client.onclose?.({}))
      },
    }
    later(() => {
      room.socks.add(server)
      roomOpen(room.store, server, after, [...room.socks])
    })
    return client
  }
  /** drop every socket of a client, as a flaky phone network would */
  const drop = (id: string) => {
    for (const r of rooms.values()) for (const s of [...r.socks]) if (s.id === id) s.kill()
  }
  return { connect, drop, rooms }
}

const until = async (ok: () => boolean, ms = 8000) => {
  const end = Date.now() + ms
  while (!ok()) {
    if (Date.now() > end) throw new Error('timed out')
    await new Promise((r) => setTimeout(r, 5))
  }
}

function table(m: Match) {
  const setup = m.setup()!
  const t = { s: setup.initial as GameState, seat: setup.localSeat, n: 0 }
  setup.net.subscribe((a) => {
    t.s = reduce(t.s, a)
    t.n++
  })
  return { t, net: setup.net }
}

describe('WebSocket relay', () => {
  it('refuses bad frames and relays to others only, in order, with presence', async () => {
    const store = memoryRoomStore()
    const got: Record<string, string[]> = { a: [], b: [] }
    const a: RoomSocket = { id: 'a', send: (t) => got.a.push(t) }
    const b: RoomSocket = { id: 'b', send: (t) => got.b.push(t) }
    roomOpen(store, a, -1, [a])
    roomOpen(store, b, -1, [a, b])
    expect(roomMessage(store, a, '{', [a, b], 0)).toBe('Bad JSON.')
    expect(roomMessage(store, a, JSON.stringify({ t: 'nope' }), [a, b], 0)).toBe('Bad frame.')
    expect(roomMessage(store, a, 'x'.repeat(70_000), [a, b], 0)).toBe('Message too large.')
    roomMessage(store, b, JSON.stringify({ t: 'send', seq: 1, msg: { n: 1 } }), [a, b], 0)
    roomMessage(store, a, JSON.stringify({ t: 'send', seq: 1, msg: { n: 2 } }), [a, b], 0)
    const parsed = (xs: string[]) => xs.map((x) => JSON.parse(x))
    expect(parsed(got.a).filter((f) => f.t === 'msg').map((f) => f.body)).toEqual([{ n: 1 }])
    expect(parsed(got.b).filter((f) => f.t === 'msg').map((f) => f.body)).toEqual([{ n: 2 }])
    expect(parsed(got.a).find((f) => f.t === 'peers').peers).toEqual(['a', 'b'])
    // a client coming back after id 0 gets the backlog from others, not its own messages
    const again: string[] = []
    roomOpen(store, { id: 'a', send: (t) => again.push(t) }, 0, [b])
    expect(parsed(again).filter((f) => f.t === 'msg').map((f) => f.body)).toEqual([{ n: 1 }])
  })

  it('plays an online match between two clients, surviving a dropped connection', async () => {
    const relay = fakeRelay()
    const opts = { connect: relay.connect, retryMs: 5, maxRetryMs: 20 }
    const code = newRoomCode()
    const h = createRoom({ name: 'Ann', deck: STARTER_DECKS.music.cards, code, transport: wsTransport(code, 'host', opts), storage: kv(), heartbeatMs: 0 })
    await until(() => h.net.status() !== 'offline')
    const g = joinRoom({ name: 'Bo', deck: STARTER_DECKS.fate.cards, code, transport: wsTransport(code, 'guest', opts), storage: kv(), heartbeatMs: 0 })
    await until(() => !!h.setup() && !!g.setup())
    const A = table(h)
    const B = table(g)
    for (let i = 0; i < 400 && A.t.s.winner === null; i++) {
      const who = whoMustAct(A.t.s)
      if (who === null) break
      if (i === 20) relay.drop('guest')
      if (i === 40) relay.drop('host')
      const a = botPolicy(A.t.s, who)!
      const n = A.t.n
      ;(who === A.t.seat ? A.net : B.net).submit(a)
      await until(() => A.t.n > n && B.t.n === A.t.n)
    }
    expect(A.t.s.winner).not.toBeNull()
    expect(B.t.s).toEqual(A.t.s)
    h.leave()
    g.leave()
  }, 60_000)
})
