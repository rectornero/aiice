# AI-ICE

Web app to play AI-ICE, the trading card game. React + TypeScript (Vite).

- `src/game/cards.ts` — card database: set 1 (SOFA) as approved on 2026-10-22, with art in `src/assets/art/` and the starter decks.
- `src/game/engine.ts` — rules engine: a pure, seeded reducer `(state, action) → state`, so a match can be replayed or synced online from its seed and action list. Choices the rulebook leaves open are marked `HOUSE RULE`. Rule switches live in `RULES` (v0.4 adds `dare` and `scapes`). The rulebook copy is `docs/rulebook.md`.
- `src/game/scapes.ts` — Scapes (rulebook v0.4 §2b): each player's home card, with an always-on and an awakened perk.
- `src/game/effects.ts` — card abilities (on entrance, activated, continuous, deleted, fight hooks). Decisions go through `s.choices`.
- `src/game/bot.ts` / `sim.ts` — computer opponent (easy / normal) and bot-vs-bot balance simulator (`SIM=1 npx vitest run src/game/sim.test.ts`).
- `src/game/decks.ts` — deck storage (browser localStorage), deck rules (HOUSE RULE), share codes.
- `src/net/` — online matches (host-authoritative protocol in the browsers). Messages go through a small relay: `netlify/functions/relay.mts` + Netlify Database (`netlify/database/migrations/`). Netlify provisions the database and applies migrations on deploy; `netlify dev` runs it locally.
- `src/ui/` — the table (vs bot, hot-seat, online), deck builder, library, lobby.
- `story-game/` — single-player story game in Godot 4 (retro top-down city, AI-ICE as the fights), with the rules ported to GDScript. See `story-game/README.md`.

```sh
npm install
npm run dev          # local dev server
npm test             # engine tests
npm run build        # production build to dist/ (Netlify)
npm run build:single # one self-contained HTML file in dist-single/
```

## Posting updates to Artache

Progress is posted to the [Artache](https://artache.netlify.app) Updates feed under the project `rectornero/aiice`.

- Claude Code sessions post meaningful results themselves (rules in `CLAUDE.md`), through the `artache` MCP connector.
- Production deploys post a `release` automatically via `netlify/functions/deploy-succeeded.mts`. Set `ARTACHE_TOKEN` in the Netlify site's environment variables to turn it on; without it the function does nothing.
- From a terminal or CI: `ARTACHE_TOKEN=art_… node scripts/artache.mjs post "Title" --body "..." --kind release --url https://...` (also `work <key> --status published`, `recent`, and `--dry-run`).

## Android app (APK)

The `android/` folder wraps the same web app with Capacitor 8 (app id `live.tzero.contrarycards`).
`npm run build:android` builds it into `dist-android/` with `VITE_RELAY_URL` from `.env.android`, so online
rooms use the live relay at ai-ice.netlify.app (through Capacitor's native HTTP, no CORS needed). Play vs the bot
works offline.

Build a debug APK (needs JDK 21 and the Android SDK, platform 36, with `ANDROID_HOME` set):

```
npm run android:apk
# -> android/app/build/outputs/apk/debug/app-debug.apk
```
