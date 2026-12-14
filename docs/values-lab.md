# Values lab: making the Value pick less obvious (2026-12-07)

**Problem (Nero, 2026-12-07):** when you choose your 5 Values from your whole deck, you hide the high-Chapter cards you don't
want to draw early (and swap them back once they are revealed). The pick has one obvious answer.

**Lab:** `src/game/values-lab.test.ts` (run `VALUES_LAB=1 LAB_GAMES=60 LAB_SHARD=k/4 npx vitest run src/game/values-lab.test.ts`,
merge with `node scripts/values-lab-report.mjs tmp/values-*.json`). Every pairing of the 12 stock decks (66), 60 games per
pairing, strategy and setup rule, both seats: 63,360 games. In each game one player (the challenger) picks its Values one
way, the other uses the bot's careful pick (hide weak cards, keep stars and Heart marks in the Memories). Setup rules are
the `RULES.valuesSetup` switch in `engine.ts`.

Challenger strategies:
- **high**: hide the highest Chapters (the "obvious" pick), fewest stars first.
- **nostars**: hide 0-star cards first, so the flips are stronger.
- **random**: any 5.
- **low**: hide Chapter 1s (a bad pick, as a floor).

## Results (challenger win rate vs the bot's pick, ±1.6 points)

```

## pick  (bot vs bot: 3960 games, 15.0 turns, first player 50.9%, decks 33.5%–71.7%)
  bot       50.8% ± 1.6%  (3960 games)
  high      52.9% ± 1.6%  (3960 games)
  low       31.9% ± 1.6%  (3960 games)
  nostars   54.0% ± 1.6%  (3960 games)
  random    46.4% ± 1.6%  (3960 games)

## random  (bot vs bot: 3960 games, 16.2 turns, first player 47.8%, decks 44.7%–59.8%)
  bot       50.1% ± 1.6%  (3960 games)

## split  (bot vs bot: 3960 games, 16.2 turns, first player 52.9%, decks 36.7%–60.6%)
  bot       50.4% ± 1.6%  (3960 games)
  high      46.6% ± 1.6%  (3960 games)
  low       26.6% ± 1.6%  (3960 games)
  nostars   47.8% ± 1.6%  (3960 games)
  random    47.6% ± 1.6%  (3960 games)

## peek  (bot vs bot: 3960 games, 15.3 turns, first player 47.3%, decks 41.4%–55.6%)
  bot       49.8% ± 1.6%  (3960 games)
  high      54.4% ± 1.6%  (3960 games)
  low       43.5% ± 1.6%  (3960 games)
  nostars   53.1% ± 1.6%  (3960 games)
  random    50.4% ± 1.6%  (3960 games)
```

## Reading

- **pick (v0.5)**: the obvious pick works. Hiding high Chapters or 0-star cards beats a random pick by 7 points, and the
  free pick widens the deck spread to 34–72% (Fate starter 72%, Music Encore 33%). The balance pass measured random Values
  (the simulator's default), so the live app was less balanced than its report.
- **split (v0.6 proposal)**: draw 10 (second player 11), set 5 as Values, keep the rest as the hand. No simple rule wins:
  high, nostars and random all land within 4 points of the careful pick, because a hidden card is a card you don't start
  with. Decks 37–61%.
- **peek**: look at the top 8, choose 5. The obvious pick still gains about 4 points. Tightest decks (41–56%).
- **random**: the top 5 of the shuffled deck, no choice. Decks 45–60%, as the balance pass measured.

Per deck, bot vs bot:

| deck | pick | random | split | peek |
|---|---|---|---|---|
| fate | 72% | 48% | 53% | 56% |
| fate-gamblers | 50% | 46% | 55% | 52% |
| fate-moonless | 49% | 45% | 47% | 41% |
| fate-night-fleet | 50% | 50% | 50% | 51% |
| music | 50% | 47% | 54% | 48% |
| music-choir | 43% | 47% | 37% | 45% |
| music-duets | 40% | 54% | 43% | 49% |
| music-encore | 33% | 52% | 45% | 49% |
| nature | 51% | 47% | 50% | 49% |
| nature-evergreen | 49% | 48% | 50% | 50% |
| nature-rootwall | 53% | 60% | 61% | 55% |
| nature-sprouts | 59% | 57% | 55% | 55% |
