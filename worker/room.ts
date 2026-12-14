// One online room = one SQLite-backed Durable Object. Sockets use the hibernation API, so an idle room costs no
// running time; the logic itself lives in src/net/roomCore.ts.
import { DurableObject } from 'cloudflare:workers'
import { MAX_CLIENTS, ROOM_TTL_MS, roomClose, roomMessage, roomOpen, type RoomSocket, type RoomStore } from '../src/net/roomCore'

const sock = (ws: WebSocket): RoomSocket => ({ id: (ws.deserializeAttachment() as { id: string }).id, send: (t) => ws.send(t) })

export class Room extends DurableObject<object> {
  private store: RoomStore

  constructor(ctx: DurableObjectState, env: object) {
    super(ctx, env)
    const sql = ctx.storage.sql
    sql.exec(`CREATE TABLE IF NOT EXISTS msgs (id INTEGER PRIMARY KEY AUTOINCREMENT, sender TEXT NOT NULL, body TEXT NOT NULL, at INTEGER NOT NULL)`)
    this.store = {
      append: (sender, body, at) => Number(sql.exec(`INSERT INTO msgs (sender, body, at) VALUES (?, ?, ?) RETURNING id`, sender, body, at).one().id),
      since: (after, limit) =>
        sql.exec(`SELECT id, sender, body FROM msgs WHERE id > ? ORDER BY id LIMIT ?`, after, limit).toArray().map((r) => ({ id: Number(r.id), sender: String(r.sender), body: String(r.body) })),
      last: () => Number(sql.exec(`SELECT coalesce(max(id), 0) AS last FROM msgs`).one().last ?? 0),
      prune: (before) => void sql.exec(`DELETE FROM msgs WHERE at < ?`, before),
    }
  }

  private open(except?: WebSocket) {
    return this.ctx.getWebSockets().filter((w) => w !== except && w.readyState === WebSocket.OPEN).map(sock)
  }

  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url)
    const id = url.searchParams.get('id')!
    const after = Number(url.searchParams.get('after') ?? '-1')
    if (this.ctx.getWebSockets().length >= MAX_CLIENTS) return Response.json({ error: 'Room is full.' }, { status: 429 })
    const [client, server] = Object.values(new WebSocketPair())
    this.ctx.acceptWebSocket(server)
    server.serializeAttachment({ id })
    const me = sock(server)
    roomOpen(this.store, me, Number.isInteger(after) ? after : -1, [...this.open(server), me])
    // wipe the room a day after the last connection
    await this.ctx.storage.setAlarm(Date.now() + ROOM_TTL_MS)
    return new Response(null, { status: 101, webSocket: client })
  }

  async webSocketMessage(ws: WebSocket, data: string | ArrayBuffer) {
    if (typeof data !== 'string') return
    const why = roomMessage(this.store, sock(ws), data, this.open(), Date.now())
    if (why) ws.send(JSON.stringify({ t: 'error', error: why }))
  }

  async webSocketClose(ws: WebSocket, code: number) {
    try {
      ws.close(code === 1005 || code === 1006 ? 1000 : code, 'bye')
    } catch {
      // already closed
    }
    roomClose(this.open(ws))
  }

  async webSocketError(ws: WebSocket) {
    roomClose(this.open(ws))
  }

  async alarm() {
    if (this.ctx.getWebSockets().length) await this.ctx.storage.setAlarm(Date.now() + ROOM_TTL_MS)
    else await this.ctx.storage.deleteAll()
  }
}
