# Nature wave (SOFA-101..118)

The third Domain, added 2026-12-04. Until now the app had no Nature cards (Melodic Sage, Enchanting Druid and Letitia
already search for them).

**Identity: "nothing is deleted".** Nature grows from what it was told: many cards count the told Chapters face down under
their Story, and several remember cards back from the Reverie. Only existing traits are used (defender, stealth, brave,
inspiring, timeless), so there is nothing new to learn.

| id | card | type | Ch/Echo | Fate/Sure | ★ | mark | text |
|---|---|---|---|---|---|---|---|
| 101 | Moss Lantern, Firefly Keeper | Entity C | 1 | 1/1 | 1 | ♥ | Remember 1 Nature Word with Echo 1. |
| 102 | Briar Fox, Thornbrush Trickster | Entity C | 1 | 2/1 | 2 | ☾ | Gains stealth until the end of your next turn. |
| 103 | Acorn Sentinel, Seedling Guard | Entity C | 1 | 1/2 | 1 | ♥ | Gains defender. |
| 104 | Rain Caller, Frog-Song Shaman | Entity C | 1 | 1/1 | 2 | ⚡ | {1}: 1 Entity gets +2 this turn. |
| 105 | Fern Listener, Voice Under the Roots | Entity C | 1 | 1/1 | 1 | ♥ | Remember 1 Entity from your Reverie. |
| 106 | Thornwood Warden, Elder of the Briar Gate | Entity R | 2 | 2/2 | 1 | ◈ | +1 for each told Chapter under its Story. |
| 107 | Bloomveil, Dryad of Returning Spring | Entity R | 2 | 2/2 | 1 | | Remember 1 Entity or Word from your Reverie. |
| 108 | Autumn Stag, Crown of Falling Leaves | Entity R | 2 | 2/2 | 1 | ☾ | When told: 1 of your Entities gains timeless. |
| 109 | Marisol Tidegrove, Siren of the Mangroves | Entity SR | 2 | 2/2 | 1 | | Your other Nature Entities get +1. |
| 110 | Hollowoak, Keeper of Rings | Entity SR | 2 | 2/3 | 1 | | Your Entities with a told Chapter under them get +2 this turn. |
| 111 | Ember Moth Queen, Lantern of the Ash Wood | Entity SR | 2 | 2/2 | 2 | ⚡ | Gains brave and inspiring. |
| 112 | Sylvara, Heart of the Old Forest | Entity UR | 3 | 3/3 | 0 | | Remember 1 Entity from your Reverie. Your Nature Entities get +1 per told Chapter under them. |
| 113 | Petal Storm | Word C, Whisper | Echo 1 | | 1 | ♥ | 1 of your Entities +1 this turn. In a fight: +1, +1 more per told Chapter. |
| 114 | Turning of Seasons | Word C | Echo 1 | | 2 | ☾ | Remember 1 card from your Reverie. Echo: draw 1. |
| 115 | Overgrowth | Word C | Echo 2 | | 1 | | Your Nature Entities gain defender until your next turn. Echo: +2 this turn to 1. |
| 116 | Song of the World Tree | Word UR | Echo 3 | | 0 | | Remember 1 Nature Chapter 3 Entity and continue any Story with it. |
| 117 | Rootbound Charm, Seed of Return | Relic C | | | 1 | | Its Entity gains defender. |
| 118 | Wildheart Antlers, Crown of the Stag | Relic C | | | 1 | ⚡ | Its Entity gains brave. |

Bonuses still cap at +3 per fighter per fight, which keeps the told-Chapter scaling in check. No balance sim was run.

**Starter deck "Nature"**: 20 main (8 Chapter 1, 6 Chapter 2, Sylvara, 3 Words, 2 Relics; 5 Hearts) + a 10-card Subconscious.

**Art** (2026-12-05): painted with GPT Images in ChatGPT from the prompts in `docs/art-prompts/nature-wave.json` (one
shared style line + one subject per card, the three Scape landscapes, the card back and the playmat). App art is 480x720
webp in `src/assets/art/sofa1xx.webp`; Scapes `scape-<domain>.webp` (wired in `scapes.ts`); card back and playmats in
`src/assets/ui/` (not wired yet). 1024x1536 masters: project files `contrary-cards/art/` and `contrary-cards/ui/`.
The API route also works: `OPENAI_API_KEY=… node scripts/gen-art.mjs docs/art-prompts/nature-wave.json <outDir>`.

**Godot story game**: `story-game/game/cards.json` is refreshed, but the GDScript port has no Nature effects yet.
