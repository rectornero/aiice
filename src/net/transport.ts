// How messages travel between the two clients of a room. The match protocol (match.ts) only needs this interface,
// so it runs the same over the WebSocket relay (the real thing) and over an in-memory hub (tests).

import type { NetMsg } from './match'

export interface Transport {
  /** this client's id (also its presence key) */
  readonly id: string
  /** broadcast to everyone else in the room; queued while offline */
  send(msg: NetMsg): void
  onMessage(cb: (msg: NetMsg) => void): () => void
  /** true while this client is connected to the room */
  online(): boolean
  /** ids of the clients present in the room right now (this one included when online) */
  peers(): string[]
  /** fires when online() or peers() change */
  onPresence(cb: () => void): () => void
  close(): void
}

function listeners<T extends unknown[]>() {
  const set = new Set<(...a: T) => void>()
  return {
    add(cb: (...a: T) => void) {
      set.add(cb)
      return () => void set.delete(cb)
    },
    emit: (...a: T) => [...set].forEach((cb) => cb(...a)),
  }
}

// ---------- WebSocket relay (Cloudflare Durable Object, worker/room.ts) ----------

/** Online play needs the relay Worker, which only exists on the deployed site (and `wrangler dev`),
 *  not in the single-file test build. */
export const onlineAvailable = import.meta.env.MODE !== 'single'

/** The parts of a browser WebSocket the transport uses (tests pass a fake). */
export interface SocketLike {
  readonly readyState: number
  send(data: string): void
  close(code?: number, reason?: string): void
  onopen: ((ev: unknown) => void) | null
  onmessage: ((ev: { data: unknown }) => void) | null
  onclose: ((ev: unknown) => void) | null
  onerror: ((ev: unknown) => void) | null
}

export interface RelayOptions {
  /** ws(s):// address of the relay; default: /api/relay on this site */
  url?: string
  connect?: (url: string) => SocketLike
  /** first reconnect delay; it doubles up to maxRetryMs */
  retryMs?: number
  maxRetryMs?: number
}

function defaultUrl() {
  const l = globalThis.location
  return `${l?.protocol === 'https:' ? 'wss' : 'ws'}://${l?.host ?? 'localhost'}/api/relay`
}

/** One WebSocket to the room. Nothing polls: the room pushes messages and presence. Sends are queued until the room
 *  acknowledges them, and resent after a reconnect (the match protocol ignores duplicates). */
export function wsTransport(code: string, id: string, opts: RelayOptions = {}): Transport {
  const base = opts.url ?? defaultUrl()
  const connect = opts.connect ?? ((u: string) => new WebSocket(u) as unknown as SocketLike)
  const firstRetry = opts.retryMs ?? 1000
  const maxRetry = opts.maxRetryMs ?? 30_000
  const msgs = listeners<[NetMsg]>()
  const pres = listeners<[]>()
  const unacked = new Map<number, NetMsg>()
  let seq = 0
  let after = -1
  let up = false
  let present: string[] = []
  let closed = false
  let ws: SocketLike | null = null
  let retry = firstRetry
  let timer: ReturnType<typeof setTimeout> | undefined

  const setUp = (v: boolean, peers = present) => {
    const changed = v !== up || peers.join() !== present.join()
    up = v
    present = peers
    if (changed) pres.emit()
  }
  const write = (n: number, msg: NetMsg) => {
    try {
      ws?.send(JSON.stringify({ t: 'send', seq: n, msg }))
    } catch {
      // the socket is going down; the message stays queued and goes again after the reconnect
    }
  }
  const open = () => {
    if (closed) return
    const s = connect(`${base}?code=${encodeURIComponent(code)}&id=${encodeURIComponent(id)}&after=${after}`)
    ws = s
    s.onmessage = (ev) => {
      if (ws !== s || typeof ev.data !== 'string') return
      let f: { t: string; id?: number; seq?: number; body?: unknown; peers?: string[]; last?: number }
      try {
        f = JSON.parse(ev.data)
      } catch {
        return
      }
      if (f.t === 'msg') {
        after = Math.max(after, f.id!)
        msgs.emit(f.body as NetMsg)
      } else if (f.t === 'ack') {
        unacked.delete(f.seq!)
      } else if (f.t === 'peers') {
        setUp(true, f.peers!)
      } else if (f.t === 'hello') {
        if (after < 0) after = f.last!
        retry = firstRetry
        setUp(true, f.peers!)
        for (const [n, m] of unacked) write(n, m)
      }
    }
    const down = () => {
      if (ws !== s) return
      ws = null
      setUp(false, [])
      if (closed) return
      timer = setTimeout(open, retry)
      retry = Math.min(retry * 2, maxRetry)
    }
    s.onclose = down
    s.onerror = () => {
      try {
        s.close()
      } catch {
        // ignore
      }
      down()
    }
  }
  open()

  return {
    id,
    send(msg) {
      const n = ++seq
      unacked.set(n, msg)
      if (up) write(n, msg)
    },
    onMessage: msgs.add,
    online: () => up,
    peers: () => (up ? [...new Set([id, ...present])] : []),
    onPresence: pres.add,
    close() {
      closed = true
      clearTimeout(timer)
      const s = ws
      ws = null
      try {
        s?.close(1000, 'leave')
      } catch {
        // ignore
      }
      setUp(false, [])
    },
  }
}

// ---------- in memory (tests) ----------

export interface MemoryHub {
  connect(id: string): Transport
  /** take a client off the network (true) or put it back; messages to an offline client are lost */
  setOffline(id: string, off: boolean): void
  /** while true, messages pile up in `held` instead of being delivered */
  hold: boolean
  held: { to: string; msg: NetMsg }[]
  /** deliver one message now (e.g. a held one, out of order or twice) */
  deliver(to: string, msg: NetMsg): void
}

/** One room on one machine. Delivery is synchronous but queued, so handlers never re-enter. */
export function memoryHub(): MemoryHub {
  type End = { off: boolean; queue: NetMsg[]; msgs: ReturnType<typeof listeners<[NetMsg]>>; pres: ReturnType<typeof listeners<[]>> }
  const ends = new Map<string, End>()
  const inbox: { to: string; msg: NetMsg }[] = []
  let pumping = false
  const pump = () => {
    if (pumping) return
    pumping = true
    try {
      for (let m = inbox.shift(); m; m = inbox.shift()) {
        const e = ends.get(m.to)
        if (e && !e.off) e.msgs.emit(structuredClone(m.msg))
      }
    } finally {
      pumping = false
    }
  }
  const presenceChanged = () => {
    for (const e of ends.values()) e.pres.emit()
  }
  const route = (from: string, msg: NetMsg) => {
    for (const [to, e] of ends) {
      if (to === from || e.off) continue
      if (hub.hold) hub.held.push({ to, msg })
      else inbox.push({ to, msg })
    }
    pump()
  }

  const hub: MemoryHub = {
    hold: false,
    held: [],
    connect(id) {
      const e: End = { off: false, queue: [], msgs: listeners<[NetMsg]>(), pres: listeners<[]>() }
      ends.set(id, e)
      presenceChanged()
      return {
        id,
        send(msg) {
          if (ends.get(id) !== e) return
          if (e.off) e.queue.push(msg)
          else route(id, msg)
        },
        onMessage: e.msgs.add,
        online: () => ends.get(id) === e && !e.off,
        peers: () => (ends.get(id) === e && !e.off ? [...ends].filter(([, x]) => !x.off).map(([k]) => k) : []),
        onPresence: e.pres.add,
        close() {
          if (ends.get(id) !== e) return
          ends.delete(id)
          presenceChanged()
        },
      }
    },
    setOffline(id, off) {
      const e = ends.get(id)
      if (!e || e.off === off) return
      e.off = off
      presenceChanged()
      if (!off) for (let m = e.queue.shift(); m; m = e.queue.shift()) route(id, m)
    },
    deliver(to, msg) {
      inbox.push({ to, msg })
      pump()
    },
  }
  return hub
}

/** Two connected clients ('a' and 'b') in one in-memory room. */
export function memoryTransportPair(): [Transport, Transport, MemoryHub] {
  const hub = memoryHub()
  return [hub.connect('a'), hub.connect('b'), hub]
}
