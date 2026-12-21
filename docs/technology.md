# Tech, the fourth Domain (SOFA-177..196)

Nero asked for a Technology archetype on 2026-12-21 and picked "New fourth Domain: Tech" on the decision card.
Tech is the Night Fleet's engineers and their machines: gadget Relics instead of luck. Find Relics, tuck them under
your Stories, and Entities that **hold a Relic** (a Relic is tucked under their Story) hit harder. Only existing
traits (brave, charming, defender, inspiring) and marks; 3 ☾ Eclipse cards like every Domain, never on a Heart card.
Statement of Conduct: no timed mechanics, no paid chance, everything reachable in play. Colour: teal (#6FE3E1), glyph ⚙.

| id | card | type | Ch/Echo | Fate/Sure | ★ | mark | text |
|---|---|---|---|---|---|---|---|
| 177 | Bolt Kit, Starship Apprentice | Entity C | 1 | 1/1 | 1 | ♥ | Remember 1 Tech Relic. |
| 178 | Cog Drone, Hull Mender | Entity C | 1 | 1/1 | 1 | ◈ | Gets +1 while it holds a Relic. |
| 182 | Rivet Twins, Dockyard Welders | Entity C | 1 | 1/1 | 1 | ♥ | Gains brave. |
| 183 | Spark Courier, Hover-Bike Runner | Entity C | 1 | 2/1 | 1 | ⚡ | Draw 1, then forget 1 card. |
| 184 | Lens Owl, Scope Familiar | Entity C | 1 | 1/2 | 1 | ☾ | Look at the top 3 of your Memories, put any on the bottom. |
| 185 | Pocket Mech, Toy Guardian | Entity C | 1 | 1/2 | 1 | ♥ | Gains defender. |
| 186 | Scrap Fox, Junkyard Tinkerer | Entity C | 1 | 1/1 | 2 | ◈ | Remember 1 Relic from your Reverie. |
| 179 | Hana Tetsuya, Chief Engineer of the Night Fleet | Entity SR | 2 | 2/2 | 1 | ⚡ | Your other Entities that hold a Relic get +1. |
| 187 | Gearheart Paladin, Knight of the Drydock | Entity R | 2 | 1/2 | 1 | ◈ | Gains defender. Gets +1 while it holds a Relic. |
| 188 | Professor Quill, Star-Chart Artificer | Entity R | 2 | 2/2 | 1 | | Remember 1 Tech Word or Tech Relic. |
| 189 | Nova Sentinel, Orbital Guard Drone | Entity SR | 2 | 2/2 | 1 | ☾ | Gains brave and charming. |
| 190 | Iris Kurokane, Drone Conductor | Entity SR | 2 | 2/2 | 1 | | Your Chapter 1 Tech Entities get +1. |
| 191 | Vega Steelwing, Admiral of the Drydock | Entity UR | 3 | 3/3 | 0 | | Remember 1 Tech Relic. While imagined: your Entities that hold a Relic get +1. |
| 181 | Overclock | Word C, Whisper | Echo 1 | | 1 | ♥ | 1 of your Entities gets +1 this turn. During a fight: +1, or +2 if it holds a Relic. |
| 192 | Blueprint Recall | Word C | Echo 1 | | 1 | ⚡ | Remember 1 Tech Relic. Echo: draw 1. |
| 193 | Emergency Repair | Word C | Echo 2 | | 1 | ♥ | Draw 1. Your Entities that hold a Relic get +1 this turn. |
| 180 | Starforged Gauntlet, Engine of the Night Fleet | Relic C | | | 1 | | Its Entity gets +1. |
| 194 | Jet Boots, Comet Striders | Relic C | | | 1 | ⚡ | Its Entity gains brave. |
| 195 | Mirror Plating, Reflective Hull | Relic C | | | 1 | ☾ | Its Entity gains defender. |
| 196 | Pocket Telescope, Navigator's Spyglass | Relic C | | | 2 | ◈ | Its Entity gains inspiring. |

Relic-holder bonuses stack (Hana, Vega, Cog Drone, the Gauntlet, the Drydock) but count toward the +3 cap like any bonus.

## Scape: The Starwright Drydock (SCAPE-04)
Always: your Entities that hold a Relic are **brave**. Awakened (3+ Values revealed): they get **+1**
(`SCAPE_TUNING.drydockRelic`).

## Starter deck (`tech`, read-only like the other starters)
20 main (8 Chapter 1, 6 Chapter 2, 1 Chapter 3, 3 Relics, 2 Words), exactly 5 Hearts, at most 20★.
- Chapter 1: Bolt Kit ×2, Cog Drone ×2, Rivet Twins, Spark Courier, Pocket Mech, Scrap Fox
- Chapter 2: Hana Tetsuya, Gearheart Paladin, Professor Quill ×2, Nova Sentinel, Iris Kurokane
- Chapter 3: Vega Steelwing
- Relics/Words: Starforged Gauntlet ×2, Jet Boots, Overclock, Blueprint Recall
- Subconscious: Lens Owl ×2, Rivet Twins, Spark Courier, Pocket Mech, Gearheart Paladin,
  Hana Tetsuya, Emergency Repair, Mirror Plating, Pocket Telescope

## Balance (bot vs bot, normal bots, 2026-12-21)
- First draft of the starter: 62% against the 12 stock decks (2,400 games). Tuned: Cog Drone sure hit 2 → 1, Hana Tetsuya
  buffs only her *other* Entities, one Hana moved to the Subconscious for a second Professor Quill.
- After tuning, full round robin of 13 decks (15,600 games): **Tech 58%**, between Fate: Night Fleet (69%) and Fate:
  Moonless (52%). The rest: Star Gamblers 75%, Sprouts 51%, Rootwall 48%, Music 46%, Fate 45%, Encore 45%, Duets 44%,
  Nature 43%, Evergreen 40%, Choir 33%. Note: on today's main (v0.6 Values, new bots) the Fate archetype decks have
  drifted above the 44-58% band set on 2026-12-07; that's not from Tech.
- Dream Draft with Tech in the pool (1,600 drafts, by lead Domain): Fate 61%, Nature 52%, Music 43%, **Tech 38%**. Tech
  cards have no measured draft rating yet (formula fallback), and Relic payoffs need Relics, so Tech-led drafts are
  weak; Fate+Tech is the strongest pair (60%). Next step: a measuring run to give Tech cards draft ratings.
- `FOCUS=tech` in `src/game/balance.test.ts` plays only one deck's pairs (a new deck against the field).

## Art
Prompts in `docs/art-prompts/technology.json` (Starchasers style line, plus teal-cyan machine lights for Tech).
Painted with GPT Images in ChatGPT on 2026-12-21. Masters in `/mnt/project-files/contrary-cards/art/tech/`,
480x720 webp in `src/assets/art/sofa1xx.webp`, Scape art `src/assets/art/scape-tech.webp`.

## Tests
`src/game/technology.test.ts`. Godot `story-game/game/cards.json` refreshed (no GDScript effects yet).
