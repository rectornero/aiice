# Attack animations: one per card

Every card that can attack (every Entity; Words and Relics never attack) has its own hand-authored attack effect in
`src/ui/fx/attacks.ts` (`ATTACK_FX`, read through `attackFxFor(cardId)`; unknown future cards get a domain-based default).
The FX layer plays the motion from the attacker to its target, carrying the glyph in the card's colours, with the
painted texture (GPT Images) underneath, and shows the shout on the table. Power: 1 = Chapter 1 common, 2 = normal,
3 = Chapter 3 or UR. Shouts follow the lore rule: fights are for discovery, never violence.

84 cards. Motions: projectile 9, bloom 9, shockwave 9, echo 9, slash 9, pounce 9, rain 8, vortex 8, beam 8, bolt 6.

Tests: `npx vitest run src/ui/fx/attacks.test.ts` (every Entity covered, valid values, shouts ≤ 24 characters with no
violent words, unique motion + glyph + colour per card, every motion used in every Domain).

| Card | Name | Domain | Ch. | Motion | Glyph | Colour | Power | Shout |
|---|---|---|---|---|---|---|---|---|
| SOFA-001 | Aqua Beat, Drumming Mermaid | Music | 1 | projectile | drop | `#3fd0e0` / `#E8B85A` | 1 | Tidal Rhythm! |
| SOFA-002 | Sparkle Keys, Radiant Pianist | Music | 1 | rain | spark | `#ffe27a` / `#b18cff` | 1 | Sparkling Scales! |
| SOFA-003 | Earthy Strums, Nature-Loving Guitarist | Music | 1 | bloom | leaf | `#8fd16a` / `#E8B85A` | 1 | Strum of the Glade! |
| SOFA-004 | Breezy Strings, Whirling Violinist | Music | 1 | vortex | note | `#9fe8ff` / `#d9c8ff` | 1 | Whirling Waltz! |
| SOFA-005 | Blazing Melody, Fiery Songbird | Music | 1 | projectile | feather | `#ff7a3d` / `#E8B85A` | 1 | Firebird Trill! |
| SOFA-006 | Terra Harmonia, Earthbound Pianist | Music | 2 | shockwave | leaf | `#c08a4a` / `#6fe39a` | 2 | Bedrock Chord! |
| SOFA-007 | Luminelle, Radiant Songstress | Music | 2 | beam | sun | `#fff1a8` / `#E8B85A` | 2 | Radiant Aria! |
| SOFA-008 | Aqua Serenade, Seraphic Violinist | Music | 2 | echo | feather | `#7fd8ff` / `#f4e9ff` | 2 | Seraphic Serenade! |
| SOFA-009 | Zephyr Melody, Whirlwind Guitarist | Music | 2 | vortex | wave | `#a8f0d8` / `#E8B85A` | 2 | Zephyr Riff! |
| SOFA-010 | Pyrothump, Inferno Drummer | Music | 2 | shockwave | flame | `#ff8a1f` / `#E8B85A` | 2 | Inferno Beat! |
| SOFA-011 | Rhythmic Inferno, Flametongue Bassist | Music | 2 | slash | flame | `#ff4d2e` / `#E8B85A` | 2 | Flametongue Groove! |
| SOFA-012 | Volt Strummer, Thunderblade Idol | Music | 2 | bolt | blade | `#7ab8ff` / `#fff6c8` | 2 | Thunderblade Solo! |
| SOFA-013 | Dante Shadowstrike, Enigmatic Idol | Music | 2 | slash | crescent | `#6b2fbf` / `#E8B85A` | 3 | Shadow Sonata! |
| SOFA-014 | Frost Melodist, Virtuoso of Ice | Music | 2 | rain | snow | `#bfe9ff` / `#8fb8ff` | 2 | Encore of Ice! |
| SOFA-015 | Axel Ironheart, Metal Maestro | Music | 2 | bolt | note | `#c0c6d6` / `#E8B85A` | 2 | Iron Heart Riff! |
| SOFA-016 | Melodic Sage, Li Wei Feng | Music | 2 | echo | note | `#5fd3a8` / `#E8B85A` | 2 | Sage’s Refrain! |
| SOFA-017 | Enchanting Druid, Lucien Songweaver | Music | 2 | bloom | note | `#7bd88f` / `#ffe9a8` | 2 | Songweave! |
| SOFA-018 | Letitia, The Forest Sprite | Music | 2 | bloom | petal | `#ff9ed1` / `#a8f0b8` | 2 | Forest Lullaby! |
| SOFA-019 | Pyroblast, Heaven’s Drummer | Music | 2 | pounce | flame | `#ffb347` / `#fff1a8` | 2 | Heaven’s Drumroll! |
| SOFA-020 | Luna Harmonia, The Lost Idol | Music | 2 | beam | moon | `#d9c8ff` / `#E8B85A` | 3 | Moonlit Encore! |
| SOFA-096 | Camelia Nightshade, Forlorn Voice | Music | 3 | echo | heart | `#c04d8f` / `#E8B85A` | 3 | Keep This Song! |
| SOFA-021 | Familiar Hiroshi, Enigmatic Cat Magician | Fate | 1 | projectile | card | `#b18cff` / `#E8B85A` | 1 | Card Trick! |
| SOFA-022 | Familiar Kuro, Infernal Devil Hound | Fate | 1 | pounce | claw | `#6a2c91` / `#ff6a3d` | 1 | Shadow Fetch! |
| SOFA-023 | Familiar Ryuji, Celestial Star Dragon | Fate | 1 | rain | star | `#7aa8ff` / `#E8B85A` | 1 | Star Dragon Shower! |
| SOFA-024 | Familiar Raiden, Thundering Tower Raven | Fate | 1 | bolt | feather | `#a98bff` / `#E8B85A` | 1 | Thunder Wing! |
| SOFA-025 | Familiar Takeshi, Majestic Emperor Lion | Fate | 1 | shockwave | sun | `#f0c060` / `#3a1e4a` | 1 | Emperor’s Roar! |
| SOFA-026 | Kazuki Amagiri, Magister Magician | Fate | 2 | vortex | card | `#9b6bff` / `#E8B85A` | 2 | Grand Arcana! |
| SOFA-027 | Kurogane Ikazuchi, Devil’s Adept | Fate | 2 | bolt | eye | `#7a2ea0` / `#ff5470` | 2 | Devil’s Gaze! |
| SOFA-028 | Hikari Mizuki, Blessed by the Star | Fate | 2 | beam | star | `#fff3c4` / `#b18cff` | 2 | Starblessing! |
| SOFA-029 | Noboru Amano, Fallen Tower Samurai | Fate | 2 | slash | blade | `#c9a0ff` / `#E8B85A` | 2 | Tower’s Edge! |
| SOFA-030 | Seiji Tenno, The Samurai Emperor | Fate | 2 | slash | sun | `#E8B85A` / `#7a3bd1` | 2 | Imperial Iaido! |
| SOFA-097 | Prima, Keeper of Fate | Fate | 3 | vortex | eye | `#e0c8ff` / `#E8B85A` | 3 | The Hour of Fate! |
| SOFA-101 | Moss Lantern, Firefly Keeper | Nature | 1 | beam | spark | `#c8f56a` / `#E8B85A` | 1 | Firefly Lanterns! |
| SOFA-102 | Briar Fox, Thornbrush Trickster | Nature | 1 | pounce | claw | `#d97a3a` / `#6fe39a` | 1 | Thornbrush Trick! |
| SOFA-103 | Acorn Sentinel, Seedling Guard | Nature | 1 | projectile | leaf | `#a8763e` / `#8fd16a` | 1 | Acorn Toss! |
| SOFA-104 | Rain Caller, Frog-Song Shaman | Nature | 1 | bolt | drop | `#5fc8b0` / `#d9f6ff` | 1 | Frog-Song Storm! |
| SOFA-105 | Fern Listener, Voice Under the Roots | Nature | 1 | bloom | leaf | `#4fbf6a` / `#E8B85A` | 1 | Rootsong Whisper! |
| SOFA-106 | Thornwood Warden, Elder of the Briar Gate | Nature | 2 | slash | claw | `#4a7a3a` / `#E8B85A` | 2 | Briar Gate Sweep! |
| SOFA-107 | Bloomveil, Dryad of Returning Spring | Nature | 2 | bloom | petal | `#ffb3d9` / `#6fe39a` | 2 | Returning Spring! |
| SOFA-108 | Autumn Stag, Crown of Falling Leaves | Nature | 2 | pounce | leaf | `#e08a3a` / `#E8B85A` | 2 | Autumn Bound! |
| SOFA-109 | Marisol Tidegrove, Siren of the Mangroves | Nature | 2 | shockwave | wave | `#3fbfa0` / `#E8B85A` | 2 | Mangrove Tide! |
| SOFA-110 | Hollowoak, Keeper of Rings | Nature | 2 | echo | leaf | `#8a6a3a` / `#c8f56a` | 2 | Rings of Years! |
| SOFA-111 | Ember Moth Queen, Lantern of the Ash Wood | Nature | 2 | vortex | flame | `#ff9a4a` / `#ffe9a8` | 2 | Ember Waltz! |
| SOFA-112 | Sylvara, Heart of the Old Forest | Nature | 3 | bloom | heart | `#6fe39a` / `#E8B85A` | 3 | Heart of the Forest! |
| SOFA-121 | Familiar Sora, Starling Courier | Fate | 1 | projectile | feather | `#9fd0ff` / `#E8B85A` | 1 | Starling Post! |
| SOFA-122 | Familiar Kitsu, Nine-Tail Fortune Fox | Fate | 1 | pounce | spark | `#ff9f5a` / `#fff1a8` | 1 | Nine-Tail Fortune! |
| SOFA-123 | Familiar Hoshi, Comet-Shell Tortoise | Fate | 1 | projectile | star | `#5fd0c8` / `#E8B85A` | 1 | Comet Shell Roll! |
| SOFA-124 | Tsukiko Hoshimura, Star-Chart Reader | Fate | 2 | bloom | star | `#8fa8ff` / `#E8B85A` | 2 | Charted Destiny! |
| SOFA-125 | Ren Kagami, Mirror Duelist | Fate | 2 | echo | blade | `#d8e0ff` / `#b18cff` | 2 | Mirror Riposte! |
| SOFA-126 | Akane Hoshizora, Captain of the Night Fleet | Fate | 2 | beam | crescent | `#ff6f91` / `#E8B85A` | 2 | Broadside of Stars! |
| SOFA-127 | Yumi Kanade, Shrine Oracle | Fate | 2 | bloom | eye | `#f2a0c8` / `#E8B85A` | 2 | Oracle’s Vision! |
| SOFA-128 | Amaterasu Hoshino, Empress of the Star Road | Fate | 3 | beam | sun | `#ffd36e` / `#b18cff` | 3 | Star Road Dawn! |
| SOFA-131 | Familiar Moku, Smoke Owl Scout | Fate | 1 | vortex | feather | `#8f86a8` / `#d9c8ff` | 1 | Smoke Owl Swirl! |
| SOFA-135 | Pocket Piper, Street-Corner Flautist | Music | 1 | projectile | note | `#8fe3ff` / `#E8B85A` | 1 | Pocket Tune! |
| SOFA-136 | Tempo Twins, Metronome Dancers | Music | 1 | pounce | note | `#ff9ee8` / `#E8B85A` | 1 | Double Tempo! |
| SOFA-137 | Encore Conductor, Baton of the Night Stage | Music | 2 | slash | note | `#9a7bff` / `#E8B85A` | 2 | Baton Flourish! |
| SOFA-139 | Bramble Hedgehog, Quill of the Mossway | Nature | 1 | slash | blade | `#7a9a4a` / `#e0c080` | 1 | Quill Flurry! |
| SOFA-140 | Puddle Sprite, Rain-Barrel Wisp | Nature | 1 | projectile | drop | `#7fd6ff` / `#6fe39a` | 1 | Puddle Splash! |
| SOFA-141 | Old Willow Ferryman, Keeper of the Quiet Ford | Nature | 2 | echo | wave | `#7aa88a` / `#d9f6ff` | 2 | Quiet Ford Crossing! |
| SOFA-142 | Sporecap Elder, Voice of the Mycelium | Nature | 2 | rain | snow | `#d8c8a0` / `#a8f0b8` | 2 | Spore Drift! |
| SOFA-143 | Wisteria, Duchess of the Canopy | Nature | 2 | rain | petal | `#b99cff` / `#6fe39a` | 2 | Wisteria Cascade! |
| SOFA-147 | Lumi & Lark, Harbor Duet Singers | Music | 1 | shockwave | wave | `#4fc3e8` / `#ffe27a` | 1 | Harbor Harmony! |
| SOFA-148 | Cobalt Cellist, Dockside Accompanist | Music | 1 | beam | note | `#2f6bff` / `#E8B85A` | 1 | Cobalt Bow! |
| SOFA-149 | Vela Duo, Twin Starlight Dancers | Music | 2 | pounce | star | `#ffd6f5` / `#E8B85A` | 2 | Starlight Twirl! |
| SOFA-150 | Orion Brass, Bandleader of Pier Nine | Music | 2 | shockwave | star | `#ffcf5a` / `#5ec8ff` | 2 | Pier Nine Fanfare! |
| SOFA-152 | Choir Novice, Candle-Bearer of the Nave | Music | 1 | rain | flame | `#ffd88a` / `#fff6e0` | 1 | Candlelight Hymn! |
| SOFA-153 | Hymn Keeper, Archivist of Starsongs | Music | 1 | echo | star | `#a8c8ff` / `#E8B85A` | 1 | Starsong Recital! |
| SOFA-154 | Cantor Selene, Voice of the Orbit Chapel | Music | 2 | vortex | moon | `#b9a6ff` / `#E8B85A` | 2 | Orbit Canticle! |
| SOFA-157 | Lucky Mika, Comet-Tail Chancer | Fate | 1 | rain | card | `#ffb86b` / `#b18cff` | 1 | Lucky Draw! |
| SOFA-158 | Tarot Moth, Fortune Wing | Fate | 1 | echo | card | `#c8a8ff` / `#E8B85A` | 1 | Tarot Flutter! |
| SOFA-159 | Wager Knight, Rider of the Red Comet | Fate | 1 | pounce | star | `#ff4f5a` / `#E8B85A` | 1 | Red Comet Charge! |
| SOFA-160 | Rook Fortuna, Keeper of the Wishing Wheel | Fate | 2 | shockwave | key | `#ffd98a` / `#9b6bff` | 2 | Wheel of Wishes! |
| SOFA-162 | Gloam Page, Herald of the Moonless Court | Fate | 1 | slash | crescent | `#4b3a8c` / `#E8B85A` | 1 | Moonless Herald! |
| SOFA-163 | Shade Vesper, Lamp-Snuffer | Fate | 1 | rain | spark | `#5a3d7c` / `#E8B85A` | 1 | Hush of the Lamp! |
| SOFA-164 | Duke Umbra, Keeper of Unlit Stars | Fate | 2 | bloom | crescent | `#2a1d5e` / `#E8B85A` | 2 | Unlit Constellation! |
| SOFA-165 | Lady Nocturne, Regent of the Moonless Court | Fate | 2 | echo | moon | `#9a6bd8` / `#f4e9ff` | 2 | Regent of Night! |
| SOFA-167 | Seedling Scamp, Sprout of the Sky Garden | Nature | 1 | projectile | star | `#9be86a` / `#a8e0ff` | 1 | Sky Garden Seed! |
| SOFA-168 | Clover Mite, Lucky Leaf Runner | Nature | 1 | bolt | leaf | `#4fe36a` / `#E8B85A` | 1 | Four-Leaf Dash! |
| SOFA-169 | Pollen Chorus, Bee-Wing Choir | Nature | 1 | vortex | note | `#ffe066` / `#6fe39a` | 1 | Pollen Hum! |
| SOFA-170 | Mother Bloom, Keeper of the Seed Vault | Nature | 2 | beam | sun | `#a8e85a` / `#E8B85A` | 2 | Seed Vault Sunrise! |
| SOFA-172 | Pebble Golem, Moss-Back Guard | Nature | 1 | pounce | leaf | `#8a9a7a` / `#6fe39a` | 1 | Moss-Back Bump! |
| SOFA-173 | Barkskin Monk, Ward of the Old Ring | Nature | 1 | slash | leaf | `#a0743a` / `#E8B85A` | 1 | Old Ring Palm! |
| SOFA-174 | Granite Ent, Wall of the Quiet Vale | Nature | 2 | shockwave | leaf | `#7a8a6a` / `#E8B85A` | 2 | Quiet Vale Stomp! |
| SOFA-176 | Gaia Stonecrown, Mountain That Remembers | Nature | 3 | shockwave | heart | `#9a8a6a` / `#E8B85A` | 3 | The Mountain Remembers |
