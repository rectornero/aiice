# AI-ICE

Web app to play AI-ICE, the trading card game. React + TypeScript (Vite).

- `src/game/cards.ts` — card database: set 1 (SOFA) as approved on 2026-10-22, the Nature wave (`docs/nature-wave.md`) and the launch wave (`docs/launch-wave.md`), with art in `src/assets/art/`, the three starters and the three launch decks.
- `src/game/engine.ts` — rules engine: a pure, seeded reducer `(state, action) → state`, so a match can be replayed or synced online from its seed and action list. Choices the rulebook leaves open are marked `HOUSE RULE`. Rule switches live in `RULES` (v0.4 adds `dare` and `scapes`). The rulebook copy is `docs/rulebook.md`.
- `src/game/scapes.ts` — Scapes (rulebook v0.4 §2b): each player's home card, with an always-on and an awakened perk.
- `src/game/effects.ts` — card abilities (on entrance, activated, continuous, deleted, fight hooks). Decisions go through `s.choices`.
- `src/game/bot.ts` / `sim.ts` — computer opponent (easy / normal) and bot-vs-bot balance simulator (`SIM=1 npx vitest run src/game/sim.test.ts`). Round robin of all stock decks: `src/game/balance.test.ts` (report and numbers in `docs/balance-2026-12.md`).
- `src/game/hardbot.ts` — the hard bot: the best few moves, each tried in quick imagined games to the end of the turn and scored by the board (fair: it reshuffles what it can't see). `src/game/arena.ts` plays any two bot policies; `node scripts/botlab.mjs A B` measures two bots over every deck pairing (tuning and numbers in `docs/bot.md`).
- `src/game/modes/` and `src/ui/modes/` — game modes: Rival Road (8 rivals), Dream Draft (pick 1 of 3, then a run of 3), plus Mirror match and Wild decks on the menu. How they were tuned with simulations: `docs/game-modes.md`.
- `src/game/decks.ts` — deck storage (browser localStorage), deck rules (HOUSE RULE), share codes.
- `src/net/` — online matches (host-authoritative protocol in the browsers). Messages go through a small WebSocket relay: one Cloudflare Durable Object per room (`worker/room.ts`, logic in `src/net/roomCore.ts`). `npm run build && npx wrangler dev` runs the whole site with the relay locally. Hosting: [docs/cloudflare.md](docs/cloudflare.md).
- `src/ui/` — the table (vs bot, hot-seat, online), deck builder, library, lobby.
- `src/game/tutorial.ts` + `src/ui/Learn.tsx` — onboarding: the guided tutorial match (fixed deal, a Rival that holds its attacks until turn 6, lessons and one-time tips tested in `tutorial.test.ts`), the How to play screen, and the table's "?" sheet (`src/ui/glossary.ts`, every word in one line).
- `src/offline/` — offline play: an installable web app whose service worker (`dist/sw.js`, written by `vite.config.ts`) saves the whole game on the device, plus the one-file download `tzero-tcg-offline.html`. See [docs/offline.md](docs/offline.md).
- `story-game/` — single-player story game in Godot 4 (retro top-down city, AI-ICE as the fights), with the rules ported to GDScript. See `story-game/README.md`.

```sh
npm install
npm run dev          # local dev server
npm test             # engine tests
npm run build        # production build to dist/ (served by the Cloudflare Worker, see wrangler.jsonc), with sw.js and dist/tzero-tcg-offline.html
npm run build:single # one self-contained HTML file in dist-single/
```

## Posting updates to Artache

Progress is posted to the [Artache](https://artache.netlify.app) Updates feed under the project `rectornero/aiice`.

- Claude Code sessions post meaningful results themselves (rules in `CLAUDE.md`), through the `artache` MCP connector.
- Production deploys post a `release` automatically from `cloudflare/deploy.sh`. Set the `ARTACHE_TOKEN` repo secret to turn it on; without it nothing is posted.
- From a terminal or CI: `ARTACHE_TOKEN=art_… node scripts/artache.mjs post "Title" --body "..." --kind release --url https://...` (also `work <key> --status published`, `recent`, and `--dry-run`).
