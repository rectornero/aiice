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
| SOFA-162 Gloam Page | 1 / 1 | 2 / 2 | Moonless. |
| SOFA-163 Shade Vesper | sure 1 | sure 2 | Moonless. |
| SOFA-164 Duke Umbra | 2 / 2 | 3 / 3 | Moonless. |
| SOFA-165 Lady Nocturne | sure 2 | sure 3 | Moonless (after the Scape change). |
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

## Scapes, for Dream Draft (Nero's pick, 2026-12-07)

The game modes thread (PR 26) found Fate-led decks winning 58% in Dream Draft. Measured on top of the changes above
(3,200 bot-drafted games): Fate 59%, Music 41%, Nature 38%. The star budget in draft offers and a weaker Hikari Mizuki
each moved it only 1 to 3 points. The Scapes were the lever:

- **Observatory of Falling Stars**, always: "When your Dare wins its fight, draw 1." (was: a Dare flips 2 cards).
  Awakened stays "Your Entities are fated".
- **The Rooted Grove**, awakened: "Your sure hits get +1 and your Entities are charming." (was: sure hits +1).
- A Grove with sure hits +2 fixed draft too but pushed the Nature stock decks to 64 to 66%, so it was dropped.

With those two, Dream Draft was Fate 56%, Nature 50%, Music 36%, so Nero asked to buff Music:

- **The Last Encore**, awakened: "Your Entities are brave and charming." (was: brave).

Dream Draft now: **Fate 54%, Nature 47%, Music 43%** (6,400 drafted decks). The game modes thread also saw the bot
playing Music's text-heavy cards poorly, so Music may do better with people.

The Moonless Court leaned on the old 2-card Dare (32% after the change), so it was re-tuned: Gloam Page Fate 2, Duke
Umbra sure 3, Lady Nocturne sure 3; main deck: Familiar Raiden → Familiar Kuro, Crimson Vengeance → Prima, 1 Veil of the New Moon → Seiji Tenno, Kurogane → Ren Kagami; Subconscious: Kuro → Raiden.

Stock decks after all three Scape changes (19,800 games): every deck between 44% and 58%; Nature 53%, Music 51%, Fate 47%.

## Re-checked under rules v0.5 (2026-12-07, after PR 24 merged)

Rules v0.5 (flip each card once, zero flips take the sure hit, timeless needs a face-down Value) landed on `main` after the
numbers above. This branch was merged with `main`; the Observatory now has one knob, `RULES.observatoryDareFlips` (1),
which replaces `SCAPE_TUNING.stargazeDare`. Flip caps (`flipCap`, `extraFlipsInCap`) stay off.

Stock decks, 19,800 games (300 a pairing): **every deck between 45% and 58%**, the same band as before.

| Deck | First pass (before the Scape changes) | Now, v0.5 |
|---|---|---|
| Nature: Rootwall | 52% | 58% |
| Nature: Sprout Swarm | 54% | 56% |
| Music: Encore | 52% | 53% |
| Music: Starport Duets | 52% | 52% |
| Fate (starter) | 58% | 50% |
| Nature (starter) | 44% | 50% |
| Music (starter) | 47% | 49% |
| Fate: Night Fleet | 53% | 49% |
| Nature: Evergreen | 45% | 46% |
| Fate: The Moonless Court | 45% | 46% |
| Fate: Star Gamblers | 53% | 46% |
| Music: Choir of the Long Night | 46% | 45% |

By Domain: Nature 52%, Music 50%, Fate 48%. Going first wins 47%; games last 16.1 turns (14.5 before: no card flips twice
in a fight, so fights are a little smaller). Worst matchup: Choir against Rootwall, 27/73.

Dream Draft with the game modes PR (26) on top, 6,400 bot-drafted games (12,800 decks), by lead Domain:
**Fate 52%, Nature 49%, Music 47%** (was 54 / 47 / 43). Music still trails, but by 5 points, no longer 11; no card was
changed for it. The weakest pair is Music+Fate (46%), the strongest Fate+Nature (54%).

## Checked and left alone

- Flip caps (`RULES.flipCap`, `RULES.extraFlipsInCap`, off): no effect worth a new rule.
- Hikari Mizuki's "+2 when already fated": lowering it moved draft by 2 to 3 points.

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
