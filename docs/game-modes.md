# Game modes

New ways to play beside "Play vs bot", "Two players on this device" and online. All of them are single-player
against the bot, run fully in the browser (no server calls, no Netlify cost), and keep progress in localStorage.
Nothing is bought, nothing is timed, and every rival and card can be reached by playing (Artache Statement of Conduct).

| Mode | What it is | Code |
| --- | --- | --- |
| **Rival Road** | A ladder of 8 rivals with their own decks, lines and bots, from a gentle first game to the hard bot. Beat a rival to meet the next. ★ win, ★★ win with 3+ Values face down, ★★★ win with all 5. | `src/game/modes/road.ts`, `src/ui/modes/RivalRoad.tsx` |
| **Dream Draft** | 20 picks of 1 card out of 3. The cards you pass sink into your Subconscious (the best 10 of them become it). Then a run of 3 matches against bots that drafted too. The deck can be saved to your decks. | `src/game/modes/draft.ts`, `src/ui/modes/Draft.tsx` |
| **Mirror match** | You and the bot both play the deck picked in Play. | `App.tsx` |
| **Wild decks** | Both sides get a deck drafted on the spot by the drafting bot. | `App.tsx` |
| **Hard bot** | A third bot level, also in the Play panel. | `src/game/hardbot.ts` |

## Bots

- **Mixed bots** (`src/game/modes/opponents.ts`): `skill` mixes the easy and normal bots per decision (0 = easy,
  1 = normal). This gives the road its in-between steps; the easy bot alone loses about 95% of games to the normal bot.
- **Hard bot** (`src/game/hardbot.ts`): takes the normal bot's best 6 ideas and tries each in 12 quick imagined games
  (normal vs normal, up to 12 turns ahead, then scored by Values left). It plays fair: before imagining, it reshuffles
  everything it can't see (the rival's Thoughts, face-down Values and Memories, both decks' order, a fight mode the
  attacker has chosen but not shown). The same imagined worlds are used for every idea, so they are compared fairly.
  At the table it stops thinking after about 0.9 s per decision (`HARD_TABLE_BUDGET_MS`), so phones don't freeze.
  Result: **wins 72% against the normal bot** (43 of 60 games, starter decks, all pairings, both seats); the lighter
  first setting (5 ideas, 8 games, 8 turns) won 60% (86 of 144). The "Make the bot play smarter" thread is measuring
  it at scale and will tune it in a PR stacked on this one.

## Rival Road order (measured)

Each rival (its deck and bot) played the three starter decks, which were driven by the normal bot as a stand-in for a
player who knows the rules (`src/game/modes/ladder.sim.test.ts`). Rival win rate, easiest first:

| # | Rival | Deck | Bot | Rival wins |
| --- | --- | --- | --- | --- |
| 1 | Mira, the bench-table pianist | Music starter | easy | 3% (300 games) |
| 2 | Haru, keeper of Familiars | Fate Familiars | skill 0.15 | 13% |
| 3 | Grandma Ume, keeper of the card shop | Nature defenders | skill 0.6 | 24% |
| 4 | Daichi, runner with antlers | Nature brave and Relics | skill 0.8 | 30% |
| 5 | Kaede, the brave drummer | Music brave | normal | 38% |
| 6 | Tsubasa, lord of the starless court | Fate starless | normal | 62% |
| 7 | Sei, the unreachable stranger | Music and Nature | hard | 63% (60 games) |
| 8 | Mira, all heart | Music, tuned by hill-climbing | hard | 62% (60 games) |

Every rival deck keeps to the **20★ star budget** (Nero, 2026-12-07); the tests check it. The last three rivals land close together against a normal-bot player (62–63%); the hard bot makes Sei and Mira
play sharper, not luckier. Mira's final deck was found
by hill-climbing from the Music starter (3 runs of 70 tries, each try 180 games against the three starters, accepted
only if it also won on fresh seeds): 59% against the starters before the budget, about 46% once trimmed to 20★
(the Music starter: 42%). Climbing again inside the budget found nothing better, so the hard bot carries the final
match. Rival names and lines are drafts for Storywriting.

## Draft ratings (measured)

`src/game/modes/ratings.ts` holds a 0–5 rating per card that the drafting bots and the Subconscious builder use.
It comes from bot-vs-bot games between bot-drafted decks (`src/game/modes/ratings.sim.test.ts`): two rounds of
10,000 games without a star limit, then the 10,000 games in the file now, drafted inside the 20★ budget. A card's rating is the win rate of the decks that held it,
**minus its Domain's average**, so the bots draft all three Domains instead of always Fate. Cards added later use a
formula from their numbers until the next run.

Re-run after card changes (4 shards in parallel, about 2 minutes), and the rival ladder too
(`LADDER=1 RIVALS=haru,ume GAMES=100 npx vitest run src/game/modes/ladder.sim.test.ts`):

```sh
for i in 0 1 2 3; do RATINGS=1 SHARD=$i GAMES=2500 npx vitest run src/game/modes/ratings.sim.test.ts & done; wait
```

Then merge the printed `RATING {...}` lines (wins and games per card) into `MEASURED`.

## Findings for balance (not acted on here)

- **Fate dominates limited play, more so inside the star budget.** Bot-drafted decks led by Fate win 65% within 20★
  (58% without the budget); decks led by Music or Nature win 36–47%. Card for card, Fate cards sit in decks that win
  60%, Music 44%, Nature 45%. These are the numbers on `main`; the balance PR (#25) changes 18 cards, so re-run the
  ratings once it lands.
- Without the budget, bot drafts averaged 28★ per deck; the offers now keep every draft at 20★ or less (shown as
  ★ x/20 while drafting).
- The starter decks repeat it: Fate beats Music 72.5% to 27.5% (1000 games, normal bots), Fate beats Nature 69%.
- Within Music, the vanilla Pyrothump (3/3, no text) rates highest and text-heavy cards (Dante Shadowstrike, Frost
  Melodist, Axel Ironheart, Rhapsody of Courage, Luminelle) lowest. Part of this may be the bot not using their text
  well. Hill-climbing the Music deck kept adding a second Pyrothump and two Harmony of Healing.

## Ideas for next

- **Dream riddles** (puzzles): set positions, "reach the Heart this turn", checked solvable by a solver over the reducer.
- Rival Road chapters per Domain, and rival lines from Storywriting.
- A draft that shares one set of offers between you and the bots (true pick-and-pass).
