# The bots: how they play and how they were tuned (2026-12-07)

Three levels, all in `src/game/`: **easy** (random useful moves), **normal** (`bot.ts`, greedy with fight odds) and
**hard** (`hardbot.ts`, tries the best moves in imagined games). The normal bot also plays every imagined game the hard
bot runs, the mixed Rival Road bots, the draft bots and every balance simulation, so making it smarter makes all of
those closer to real play. Nothing here peeks at hidden cards.

## Normal bot: what changed

Its knobs are `NormalTuning` in `bot.ts` (`NORMAL_TUNING` is what the game uses, `LEGACY_TUNING` is the bot before
this pass, kept for comparisons). Its main flaw was taking the sure hit too often: the star maths alone ignored what
a flip can still do.

| Change | Knob | Alone, vs the old normal |
| --- | --- | --- |
| A flip gets +2 when choosing a fight mode (it can still Dare, Surge or Shield) | `flipBias: 2` | 64% |
| ◈ Shield counted: a lost flip keeps its Entity when one shows | `shields` | 55% |
| Whisper Words kept for fights (chanted only to complete the Chant or with 6+ Thoughts) | `holdWhispers` | 55% |
| ⚡ Surge counted exactly (flips end at the n-th card without a Surge, a negative hypergeometric) | `surges` | 53% |
| Dares more readily: a failed Dare costs 0.3 of a Value (a revealed Value can be swapped into Thoughts and wakes the Scape at 3); with no face-down Value left it still costs the game | `dareRisk: 0.3` | 52% vs a Dare risk of 1 |

All together: **the new normal beats the old one 70%** (8,664 games: every pairing of the 19 stock and Rival Road
decks, both seats, 12 games each). Each knob was then checked against the new normal on 4,800 games: turning any of
them off or moving it (flip bias 1 or 3, Dare risk 0 or 0.6) changed the result by under 2 points, so they sit near
their best. The "Alone" column is from the earlier thread on the previous card set.

## Hard bot: what changed

`HARD_DEFAULTS` in `hardbot.ts`. It compares up to 8 moves: the normal bot's ranked ideas first, then other legal
moves, ending the turn, every Whisper in a fight, and each target of a one-target card effect. Each move is tried in
6 imagined games (both decks and everything hidden reshuffled; the same worlds for every move), played by two normal
bots to the end of the current turn, then scored by `positionScore` (Values, more precious as they run out; Entities
on the table with their strength and Chapter; Relics; cards in Thoughts; Words in the Chant).

Against the new normal bot, every pairing of the 19 decks, both seats (722 games unless noted):

| Setting | Wins | Time per move |
| --- | --- | --- |
| **Defaults**: 8 moves, 6 worlds, to the end of this turn, board score, card-effect targets | **59.7%** (1,444 games) | 24 ms |
| same, without card-effect targets | 60.0% | 26 ms |
| one turn deeper (through the rival's reply) | 61.4% | 65 ms |
| 10 moves, 10 worlds | 61.2% | 43 ms |
| scored by Values only | 55.3% | 22 ms |
| only the normal bot's own ideas (not `wide`; 600 games, before the launch numbers) | 55.2% | 17 ms |
| PR 26's first setting: 6 ideas, 12 worlds, 12 turns ahead, Values only | 49.4% (241 games) | 460 ms |

Against the old normal bot, the defaults win **78%** (722 games). Heavier settings plateau around 60–61%, so the
defaults take the cheap one. Time per decision over 40 games (`HARDTIME=1`): mean 26 ms, p90 66 ms, p99 155 ms,
max 255 ms on one laptop core, well inside the table's 0.9 s budget (`HARD_TABLE_BUDGET_MS`) even on a slow phone.

## Rival Road

Rivals and the ladder's player stand-in both use these bots, so the ladder was re-run (300 games per rival). The
order still holds with even steps, no rival needed retuning: 3, 15, 25, 40, 52, 63, 71, 76%. Table in
`docs/game-modes.md`.

## Measuring

```sh
node scripts/botlab.mjs <A> <B> [games per pairing] [seed]   # 4 shards, prints A's win rate ±95%
#   policies: easy | legacy | normal | normal{"flipBias":3} | hard | hard{"horizon":1}
HARDTIME=1 npx vitest run src/game/hardbot-timing.test.ts      # hard bot think time per decision
LADDER=1 GAMES=100 npx vitest run src/game/modes/ladder.sim.test.ts
```

Normal vs normal takes about 0.2 ms a move (8,664 games in a minute); the hard bot about 25 ms (1,444 games in 7
minutes). Balance numbers from before this pass (docs/balance-2026-12.md, draft ratings) were measured with the old
normal bot; the Fate/Music/Nature split may move a little when they are re-run.

## Ideas not done yet

- Where hard and normal still disagree most: which Entity to attack, Daring when normal holds, which Story to continue.
- The Chant, Reverie and starless plans are still played plainly by the normal bot (the balance thread saw those
  decks underperform in bot games).
