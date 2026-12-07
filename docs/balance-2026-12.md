# Balance pass, 2026-12-07 (simulations)

Bot vs bot (normal level), every stock deck against every other: 12 decks, 66 pairings, both seats.
Tools: `src/game/balance.test.ts` + `scripts/balance-report.mjs` (how to run below). About 20 ms a game.
Built on the launch wave (PR 18) and the archetype wave (PR 22).

## Result

| Deck | Before | After |
|---|---|---|
| Fate: Star Gamblers | 93% | 53% |
| Fate: Night Fleet | 76% | 53% |
| Fate (starter) | 61% | 58% |
| Music: Starport Duets | 56% | 52% |
| Nature: Sprout Swarm | 50% | 54% |
| Music: Encore | 48% | 52% |
| Nature (starter) | 47% | 44% |
| Nature: Rootwall | 48% | 52% |
| Music (starter) | 45% | 47% |
| Fate: The Moonless Court | 29% | 45% |
| Nature: Evergreen | 25% | 45% |
| Music: Choir of the Long Night | 22% | 46% |

Before: 19,800 games (300 per pairing). After: 26,400 games (400 per pairing). Every deck is now between 44% and 58%. By Domain: Fate 52%,
Music 49%, Nature 49%. The worst single matchup is now 28/72 (Choir against Rootwall); before, it was 2/98.
Going first wins 46% (the Rules thread is working on the first-player edge). Games last 14.5 turns.

## What decided games: stars per deck

A flip scores the stars on the cards you flip, and those come from your own deck. So the stars in a deck matter more
than any single ability:

- Star Gamblers had 29 stars in 20 cards and won 93%. With every card set to 1 star, the same deck won 58%.
- A deck of nothing but 2-star Fate commons, with no plan at all, won 94%.
- Capping the number of flips (3 a fighter, or no extra flips past the printed Fate) barely moved anything.

The set 1 budget already meant stars to be a price ("simple cards 2 stars, strong cards 0"), but nothing stopped a
deck from holding only 2-star cards. **Nero picked a star budget: a main deck holds at most 20 stars**
(`DECK_RULES.maxStars`, shown in the deck builder as "★ n / 20 stars", rulebook §11).

## Card changes

| Card | Was (Fate / sure / stars) | Now | Why |
|---|---|---|---|
| SOFA-122 Familiar Kitsu | 2 / 1 / ★2 | 1 / 1 / ★1 | A Chapter 1 that flipped 3 with ⚡. Removing it took Night Fleet from 72% to 55%. |
| SOFA-157 Lucky Mika | 2 / 1 / ★2 | 1 / 1 / ★1 | Flips 1 more on its own, so it still flips 2. |
| SOFA-160 Rook Fortuna | 2 / 2 / ★2 | 2 / 2 / ★0 | A strong ability pays with its stars. |
| SOFA-161 All or Nothing | ★2 | ★1 | Same. |
| SOFA-111 Ember Moth Queen | ★2 | ★1 | An SR with two traits pays with a star. |
| SOFA-148 Cobalt Cellist | 1 / 2 / ★1 | 1 / 1 / ★1 | Card advantage engine of Duets (the deck's strongest card). |
| SOFA-152 Choir Novice | 1 / 1 | 2 / 2 | Choir payoff. |
| SOFA-153 Hymn Keeper | sure 1 | sure 2 | Choir. |
| SOFA-154 Cantor Selene | sure 2 | sure 3 | Choir. |
| SOFA-137 Encore Conductor | sure 2 | sure 3 | Choir. |
| SOFA-162 Gloam Page | sure 1 | sure 2 | Moonless. |
| SOFA-163 Shade Vesper | sure 1 | sure 2 | Moonless. |
| SOFA-164 Duke Umbra | Fate 2 | Fate 3 | Moonless. |
| SOFA-105 Fern Listener | sure 1 | sure 2 | Evergreen and Nature. |
| SOFA-139 Bramble Hedgehog | Fate 1 | Fate 2 | Evergreen. |
| SOFA-141 Old Willow Ferryman | 2 / 2 | 3 / 3 | Evergreen. |
| SOFA-142 Sporecap Elder | sure 2 | sure 3 | Nature. |
| SOFA-143 Wisteria | Fate 2 | Fate 3 | Rootwall. |

No card text changed. Most changes are on launch and archetype wave cards that aren't released yet.

## Deck list changes (main decks; Subconscious unchanged)

- **Fate:** Ruler's Insignia → Star's Reach (21 → 20 stars).
- **Nature:** 1 Briar Fox → Bramble Hedgehog, Turning of Seasons → Overgrowth (22 → 20).
- **Night Fleet:** Familiar Moku → Shade Vesper, Familiar Takeshi → Familiar Ryuji (22 → 20).
- **Evergreen:** 1 Puddle Sprite → Pebble Golem, Turning of Seasons → Overgrowth (22 → 20); then Wisteria → Hollowoak,
  Sporecap Elder → Autumn Stag, Overgrowth → Marisol Tidegrove, Wayfinder's Lantern → Thornwood Warden. Fewer non-Entities:
  the deck had five Words and Relics that the bot (and likely new players) got little from.
- **Choir:** Blazing Melody → Cobalt Cellist, Symphony of Illusion → Crescendo of Chaos (22 → 20); Zephyr Melody → Pyrothump,
  Frost Melodist → Luminelle.
- **Star Gamblers:** Familiar Takeshi → Familiar Ryuji (29 → 20 with the card changes).
- **Sprout Swarm:** Briar Fox → Bramble Hedgehog, Rain Caller → Pebble Golem (23 → 20).
- **Duets:** 1 Vela Duo → Aqua Serenade (two Vela Duos stacked +2 on every Music Entity).
- **Moonless Court:** 1 Familiar Raiden → Familiar Moku (18 → 20 stars; Raiden was its weakest card).

Every deck keeps 5 ♥ cards and at most 2 copies across the main deck and the Subconscious.

## Checked and left alone

- **Observatory of Falling Stars** (the Fate Scape's 2-card Dare): worth about 6 to 7 points for Fate before the budget
  (Rules thread and a second balance run). With the budget and the card changes, Fate decks average 52%, so the Scape
  stays as it is. If Fate climbs again, the candidate is "always: when your Dare wins its fight, draw 1; awakened: your
  Dares flip 2 cards" (but it drops the Moonless Court hard).
- Flip caps (`RULES.flipCap`, `RULES.extraFlipsInCap`, off): no effect worth a new rule.

## Limits

These are bot games. The bot plays Chants, Reverie tricks and starless plans less well than a person, so Choir, Evergreen
and Moonless may be better in human hands than these numbers say. Playtests will tell.

## How to run

```sh
# 4 shards in parallel, then merge (about 2 minutes for 150 games a pairing)
for k in 0 1 2 3; do BALANCE=1 GAMES=150 SHARD=$k/4 OUT=tmp/rr-$k.json npx vitest run src/game/balance.test.ts & done; wait
node scripts/balance-report.mjs tmp/rr-*.json          # CARDS=1 adds per-card win rates
# overrides: RULES_JSON='{"dare":false}'  CARD_PATCH='{"SOFA-160":{"stars":1}}'  DECK_PATCH='{"fate":{"cards":[...]}}'  DECKS=music,fate
```
