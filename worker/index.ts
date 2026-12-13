// TZERØ TCG on Cloudflare: one Worker serves the built app (dist/, static and free) and routes /api/relay to the
// room's Durable Object. Only /api/* runs this code (run_worker_first in wrangler.jsonc); every other path is a
// static asset and costs no Worker request.
import { CODE_RE, ID_RE } from '../src/net/roomCore'
export { Room } from './room'

export interface Env {
  ASSETS: Fetcher
  ROOMS: DurableObjectNamespace
}

const bad = (msg: string, status = 400) => Response.json({ error: msg }, { status })

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url)
    if (url.pathname === '/api/relay') {
      if (req.headers.get('upgrade') !== 'websocket') return bad('Expected a WebSocket.', 426)
      const code = url.searchParams.get('code') ?? ''
      const id = url.searchParams.get('id') ?? ''
      if (!CODE_RE.test(code) || !ID_RE.test(id)) return bad('Bad request.')
      return env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(req)
    }
    if (url.pathname.startsWith('/api/')) return bad('Not found.', 404)
    return env.ASSETS.fetch(req)
  },
} satisfies ExportedHandler<Env>
