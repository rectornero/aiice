# TZERØ TCG on Cloudflare

Since the move (December 2026) the game runs on Cloudflare's free plan, not Netlify.

| What | Where |
| --- | --- |
| Live game | https://tcg.tzero.live (Worker `tzero-tcg`, custom domain on the tzero.live zone) |
| Preview | Worker `tzero-tcg-preview` at its workers.dev address, published from any `claude/` branch |
| Static app | `dist/`, served as Worker static assets: free and unlimited, no Worker request |
| Online relay | `/api/relay`, a WebSocket to one SQLite Durable Object per room code (`worker/room.ts`, `src/net/roomCore.ts`) |
| Publishing | `.github/workflows/cloudflare.yml` → `cloudflare/deploy.sh` (tests, build, deploy, `cloudflare/check.mjs`, Artache post) |

## How online play works

Both players open a WebSocket to `/api/relay?code=ROOM&id=CLIENT&after=N`. The room's Durable Object stores each
message in its own SQLite, forwards it to the other player and acknowledges it to the sender. A client that drops
reconnects (1 s, doubling to 30 s) with `after` = the last message it saw and gets what it missed; unacknowledged
sends go again (the match protocol ignores duplicates). Presence is "socket open", pushed on every join and leave.
**Nothing polls.** Sockets use the hibernation API, so an idle room costs no running time. A room is wiped a day after
its last connection (alarm). The host's heartbeat (match.ts) runs every 10 s as a safety net.

## Free plan budget

Durable Objects free: 100,000 requests and 13,000 GB-s a day; each WebSocket message counts as a request. A match
is a few hundred messages (actions plus a heartbeat every 10 s), so a few hundred matches a day fit. Static files are
free. The same account also serves tzero.live, whose Pages Functions share the account's 100,000 Workers requests a
day (the relay's Durable Object requests are counted on their own budget). Past a daily limit only online play fails,
until 00:00 UTC.

## Setup (once, by Nero)

Repo secrets in rectornero/aiice → Settings → Secrets and variables → Actions:

- `CLOUDFLARE_ACCOUNT_ID`: the same account id as in rectornero/tzero.
- `CLOUDFLARE_API_TOKEN`: a new custom token with **Account › Workers Scripts › Edit**, **Zone › Workers Routes ›
  Edit** and **Zone › DNS › Edit**, zone tzero.live (the last two let the deploy attach tcg.tzero.live).
- `ARTACHE_TOKEN` (optional): posts each release to Artache.

Without the Cloudflare secrets the workflow publishes nothing and says so.

## Local

```
npm run build && npx wrangler dev            # site + relay at http://127.0.0.1:8787
RELAY_URL=ws://127.0.0.1:8787/api/relay npx vitest run src/net/relay-live.test.ts
node cloudflare/check.mjs http://127.0.0.1:8787
```

Netlify (`netlify.toml`) builds nothing any more (`ignore = "exit 0"`); ai-ice.netlify.app stays as it was until it
is retired.
