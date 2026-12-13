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
- **Hard bot** (`src/game/hardbot.ts`): compares up to 8 moves (the normal bot's ranked ideas first, then other legal
  moves, ending the turn, every Whisper in a fight, and each target of a one-target card effect). Each move is tried in
  6 quick imagined games played by two normal bots to the end of the current turn, then the board is scored (Values,
  Entities, Relics, hand, Chant). It plays fair: before imagining, it reshuffles everything it can't see (the rival's
  Thoughts, face-down Values and Memories, both decks' order, a fight mode the attacker has chosen but not shown). The
  same imagined worlds are used for every move, so they are compared fairly. At the table it stops thinking after
  0.9 s per decision (`HARD_TABLE_BUDGET_MS`), but it needs 26 ms on average and at most about 0.26 s on a laptop core.
  Result: **wins 60% against the normal bot and 78% against the normal bot from before the tuning** (1,444 and 722
  games, all 19 stock and rival decks, both seats). Tuning and the normal bot's changes: `docs/bot.md`.

## Rival Road order (measured)

Each rival (its deck and bot) played the three starter decks, which were driven by the normal bot as a stand-in for a
player who knows the rules (`src/game/modes/ladder.sim.test.ts`). Rival win rate, easiest first, on the launch
release's card numbers (20★ balance pass, rules v0.5). "Now" is with the tuned normal and hard bots (`docs/bot.md`),
300 games per rival; the stand-in player got smarter too, which is why the hard rivals dropped a little:

| # | Rival | Deck | Bot | Rival wins now | Old bots | Before the balance pass |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Mira, the bench-table pianist | Music starter | easy | 3% | 3% | 3% |
| 2 | Haru, keeper of Familiars | Fate Familiars | skill 0.15 | 15% | 18% | 13% |
| 3 | Grandma Ume, keeper of the card shop | Nature defenders | skill 0.45 (was 0.6) | 25% | 25% | 24% |
| 4 | Daichi, runner with antlers | Nature brave and Relics | skill 0.7 (was 0.8) | 40% | 39% | 30% |
| 5 | Kaede, the brave drummer | Music brave | normal | 52% | 49% | 38% |
| 6 | Tsubasa, lord of the starless court | Fate starless | normal | 63% | 63% | 62% |
| 7 | Sei, the unreachable stranger | Music and Nature | hard | 71% | 80% (60 games) | 63% |
| 8 | Mira, all heart | Music, tuned by hill-climbing | hard | 76% | 80% (60 games) | 62% |

The balance pass made the Nature and Music rival decks stronger (Ume 36%, Daichi 46% with their old bots), so their
bots were eased to keep even steps up the road. Sei and Mira, both on the hard bot, rose from 62–63% to 80%, most likely because their
Music and Nature cards gained more from the pass than the starters did. They stay as the road's final test; a normal-bot
player is weaker than a person who knows the game. Every rival deck keeps to the **20★ star budget** (Nero, 2026-12-07); the tests check it. The hard bot makes Sei and Mira play sharper, not luckier. Mira's final deck was found
by hill-climbing from the Music starter (3 runs of 70 tries, each try 180 games against the three starters, accepted
only if it also won on fresh seeds): 59% against the starters before the budget, about 46% once trimmed to 20★
(the Music starter: 42%). Climbing again inside the budget found nothing better, so the hard bot carries the final
match. Rival names and lines are drafts for Storywriting.

## Draft ratings (measured)

`src/game/modes/ratings.ts` holds a 0–5 rating per card that the drafting bots and the Subconscious builder use.
It comes from bot-vs-bot games between bot-drafted decks (`src/game/modes/ratings.sim.test.ts`). The table now is from
20,000 games on the launch release's numbers (all 121 playable cards, launch and archetype waves included), drafted
inside the deck budget (`DECK_RULES.maxStars`). A card's rating is the win rate of the decks that held it,
**minus its Domain's average**, so the bots draft all three Domains instead of always Fate, scaled to the same spread
as before. Cards added later use a formula from their numbers until the next run.

Re-run after card changes (4 shards in parallel, about 2 minutes), and the rival ladder too
(`LADDER=1 RIVALS=haru,ume GAMES=100 npx vitest run src/game/modes/ladder.sim.test.ts`):

```sh
for i in 0 1 2 3; do RATINGS=1 SHARD=$i GAMES=2500 npx vitest run src/game/modes/ratings.sim.test.ts & done; wait
```

Then `node scripts/draft-ratings.mjs --write <the logs>` merges the printed `RATING {...}` lines into `MEASURED` and
prints the win rate by Domain. Run it twice (the second round drafts with the first round's ratings).

## Findings for balance (not acted on here)

- **Fate still leads limited play after the balance pass, and Music trails.** Bot-drafted decks by lead Domain
  (20,000 games, launch release numbers, bots drafting with the new ratings): Fate 54%, Nature 49%, Music 44%. Card for
  card: Fate 53%, Nature 49%, Music 46%. Before the pass it was Fate 65% and Music or Nature 36–47%. The Balance
  thread measured 52 / 49 / 47 with the old ratings; once the bots know which cards are good, the gap grows a little.
- Lowest rated now: Kurogane Ikazuchi (Fate), Zephyr Melody, Dante Shadowstrike, Requiem of Falling Stars, Luna
  Harmonia (Music), Song of the World Tree (Nature). Highest: Melodic Sage, Pyrothump (Music), Wisteria (Nature),
  Hikari Mizuki (Fate).
- Without the budget, bot drafts averaged 28★ per deck; the offers now keep every draft at 20★ or less (shown as
  ★ x/20 while drafting).
- Starter and stock deck match-ups after the pass are in `docs/balance-2026-12.md`.
- Within Music, the vanilla Pyrothump (no text) rates near the top and text-heavy cards (Dante Shadowstrike, Frost
  Melodist, Axel Ironheart, Rhapsody of Courage, Luminelle) lowest. Part of this may be the bot not using their text
  well. Hill-climbing the Music deck kept adding a second Pyrothump and two Harmony of Healing.

## Ideas for next

- **Dream riddles** (puzzles): set positions, "reach the Heart this turn", checked solvable by a solver over the reducer.
- Rival Road chapters per Domain, and rival lines from Storywriting.
- A draft that shares one set of offers between you and the bots (true pick-and-pass).
