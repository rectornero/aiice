# Rules lab (Rules thread, 2026-12-07)

The rules lab plays bot-vs-bot games (the app's `normal` bot) over every pairing of the starter decks (Music, Fate and
Nature), with seats swapped every game. Each row changes one rule switch in `RULES` (`src/game/engine.ts`).
Run it with `RULES_LAB=1 npx vitest run src/game/rules-lab.test.ts`. Optional settings: `LAB_GAMES` (games per pairing,
default 200), `LAB_VARIANTS=base,v04`, `LAB_SEED` and `LAB_OUT=/tmp/lab.json`.

Bots only Dare when the odds are good and never misplay on purpose, so read these numbers as "what the rules allow",
not as how people will play.

## Results: 3,000 games per row (1,000 per pairing, seed 2026)

| Variant | Music | Fate | Nature | Going first wins | Turns | Winner's face-down Values | Dares per game (won) | What the switch does |
|---|---|---|---|---|---|---|---|---|
| **base (v0.5)** | 34.5% | 72.5% | 43.0% | 47.1% | 12.6 | 3.25 | 1.59 (77%) | the rules as merged |
| v04 | 35.0% | 70.2% | 44.9% | 46.1% | 12.7 | 3.28 | 1.43 (78%) | before the v0.5 rulings |
| noDare | 39.4% | 58.7% | 52.0% | 44.0% | 14.1 | 3.04 | – | the Dare off |
| obs1 | 40.6% | 61.7% | 47.7% | 45.8% | 12.9 | 3.14 | 1.22 (73%) | the Observatory Dares with 1 card, not 2 |
| second5 | 36.0% | 71.5% | 42.6% | 52.1% | 12.7 | 3.35 | 1.59 (78%) | the second player draws 5, not 6 |
| attackOnStart | 26.1% | 78.7% | 45.3% | 36.6% | 8.9 | 2.79 | 1.24 (79%) | an Entity may attack the turn its Story starts |

Domain columns: share of that deck's games it won (each deck plays 2,000 of the 3,000 games).

**How games end** (base v0.5): direct attack 40%, Memories that touch 29%, a Story laid bare 26%, nothing left to draw 2%,
a failed Dare 1%. In v04, timeless and Kurogane reaching their owner's own Heart ended **14.6%** of games; v0.5 stops that.
About 98% of decided games end on the Heart.

## Earlier run: 1,500 games per row (500 per pairing, seed 7)

| Variant | Music | Fate | Nature | Going first | Turns | Notes |
|---|---|---|---|---|---|---|
| v04 | 36.5% | 69.1% | 44.4% | 44.9% | 12.6 | timeless ended 13.7% of games |
| noScapes | 52.0% | 60.9% | 37.1% | 43.1% | 11.7 | Scapes help Nature and cost Music |
| v03 (no Dare, no Scapes) | 52.8% | 62.0% | 35.2% | 42.9% | 12.4 | |
| noTimeless | 41.0% | 69.8% | 39.2% | 43.5% | 12.5 | timeless does nothing at all |
| noSureTies | 35.7% | 67.8% | 46.5% | 45.3% | 11.9 | attackers flip 56% instead of 46% |
| noCap | 39.2% | 68.4% | 42.4% | 45.3% | 12.4 | the +3 cap rarely matters with starter decks |
| dareNoTie | 35.5% | 71.4% | 43.1% | 45.8% | 13.1 | no Dare when tied: ties rise to 3%, no gain |
| surgeCap5 | 35.4% | 70.9% | 43.7% | 45.2% | 12.7 | the old Surge cap: same balance as flipping each card once |

## What it decided

- **timeless and Kurogane** only reveal a Value while one is face down (`insteadNeedsValue`). Kept.
- **Flip each card once** per fight (`flipEachCardOnce`) replaces the Surge cap. Same balance, simpler to say. Kept.
- **No attack on the turn a Story starts** stays: without it games are 4 turns shorter and going first wins 37%.
- **The sure-hit tie rule** stays: without it fights get swingier for no gain.
- **Dare when tied** stays: taking it away only adds ties.
- For the balance threads: Fate is the strongest starter in every row. The Dare is worth 11 to 14 points to Fate, and
  the Observatory's 2-card Dare about 10 of those. Going first is a little behind (44 to 47%); the second player drawing 5
  would put it at 52%.
