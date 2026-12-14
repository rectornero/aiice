// The online relay's room logic, kept free of any platform API so it runs the same inside the Cloudflare Durable
// Object (worker/room.ts) and in tests. One room = one Durable Object; clients connect over WebSockets, so nothing
// polls. The match protocol (match.ts) runs in the browsers; the host's client is the referee. This stays a dumb relay.
//
// Wire protocol (JSON text frames):
//   client → room  { t: 'send', seq, msg }          seq: the client's own counter, echoed in the ack
//   room → client  { t: 'msg', id, body }           a message from another client; id grows per room
//                  { t: 'ack', seq, id }            the room stored the client's message
//                  { t: 'peers', peers }            who is connected now (sent on every join and leave)
//                  { t: 'hello', last, peers }      after connecting (and after any backlog): resume from `last`

export const CODE_RE = /^[A-Z0-9]{3,10}$/
export const ID_RE = /^[\w-]{1,64}$/
export const MAX_BODY = 64 * 1024
/** rooms only matter for a day: older messages are dropped, an idle room is wiped */
export const ROOM_TTL_MS = 24 * 60 * 60 * 1000
/** no more than this many clients at once (a match has 2; the protocol turns a third away itself) */
export const MAX_CLIENTS = 6
const BACKLOG = 500

export type ClientFrame = { t: 'send'; seq: number; msg: unknown }
export type RoomFrame =
  | { t: 'msg'; id: number; body: unknown }
  | { t: 'ack'; seq: number; id: number }
  | { t: 'peers'; peers: string[] }
  | { t: 'hello'; last: number; peers: string[] }

export interface StoredMsg { id: number; sender: string; body: string }

/** Where a room keeps its messages (SQLite in the Durable Object, an array in tests). */
export interface RoomStore {
  append(sender: string, body: string, at: number): number
  /** messages with id > after, oldest first */
  since(after: number, limit: number): StoredMsg[]
  last(): number
  prune(before: number): void
}

export interface RoomSocket {
  readonly id: string
  send(text: string): void
}

const peersOf = (all: RoomSocket[]) => [...new Set(all.map((s) => s.id))].sort()
const out = (s: RoomSocket, f: RoomFrame) => {
  try {
    s.send(JSON.stringify(f))
  } catch {
    // a socket that is closing; its close event follows
  }
}

/** A client connected. after < 0: start from now, no backlog. `all` includes the new socket. */
export function roomOpen(store: RoomStore, me: RoomSocket, after: number, all: RoomSocket[]) {
  const last = store.last()
  if (after >= 0) {
    for (const m of store.since(after, BACKLOG)) {
      if (m.sender !== me.id) out(me, { t: 'msg', id: m.id, body: JSON.parse(m.body) })
    }
  }
  const peers = peersOf(all)
  out(me, { t: 'hello', last, peers })
  for (const s of all) if (s !== me) out(s, { t: 'peers', peers })
}

/** A text frame from a client. Returns an error string for frames it refused (the socket is told, nothing stored). */
export function roomMessage(store: RoomStore, from: RoomSocket, text: string, all: RoomSocket[], now: number): string | null {
  if (text.length > MAX_BODY) return 'Message too large.'
  let f: ClientFrame
  try {
    f = JSON.parse(text)
  } catch {
    return 'Bad JSON.'
  }
  if (!f || f.t !== 'send' || !Number.isInteger(f.seq) || f.msg === undefined) return 'Bad frame.'
  const body = JSON.stringify(f.msg)
  const id = store.append(from.id, body, now)
  out(from, { t: 'ack', seq: f.seq, id })
  for (const s of all) if (s.id !== from.id) out(s, { t: 'msg', id, body: f.msg })
  // housekeeping now and then
  if (id % 100 === 0) store.prune(now - ROOM_TTL_MS)
  return null
}

/** A client left. `all` no longer includes it. */
export function roomClose(all: RoomSocket[]) {
  const peers = peersOf(all)
  for (const s of all) out(s, { t: 'peers', peers })
}

/** In-memory store for tests and local tools. */
export function memoryRoomStore(): RoomStore & { rows: (StoredMsg & { at: number })[] } {
  const rows: (StoredMsg & { at: number })[] = []
  let next = 1
  return {
    rows,
    append(sender, body, at) {
      const id = next++
      rows.push({ id, sender, body, at })
      return id
    },
    since: (after, limit) => rows.filter((r) => r.id > after).slice(0, limit),
    last: () => (rows.length ? rows[rows.length - 1].id : next - 1),
    prune(before) {
      for (let i = rows.length - 1; i >= 0; i--) if (rows[i].at < before) rows.splice(i, 1)
    },
  }
}
