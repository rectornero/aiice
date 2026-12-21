// AI-ICE card database: set 1 (SOFA), as approved by Nero on 2026-10-22.
// Source: the Conversion thread's export (ai-ice/conversion/set1-cards.json) with the Rules thread's balance
// (ai-ice/rules/balance-set1.md): Fate, sure hit, stars 0–2 and Heart marks from the table, "resonant" became "Music".
// The 10 numberless Fate drafts and the alt prints are left out (their rules don't exist yet).
//
// Text notation: [B] = blue ◆ (on entrance), [O] = orange ◆ (activated), {N} = uses per game.
// Art: crops of Nero's card art from the Figma file (ai-ice/conversion/art), downscaled to 320 px webp.

import a001 from '../assets/art/sofa001.webp'
import a002 from '../assets/art/sofa002.webp'
import a003 from '../assets/art/sofa003.webp'
import a004 from '../assets/art/sofa004.webp'
import a005 from '../assets/art/sofa005.webp'
import a006 from '../assets/art/sofa006.webp'
import a007 from '../assets/art/sofa007.webp'
import a008 from '../assets/art/sofa008.webp'
import a009 from '../assets/art/sofa009.webp'
import a010 from '../assets/art/sofa010.webp'
import a011 from '../assets/art/sofa011.webp'
import a012 from '../assets/art/sofa012.webp'
import a013 from '../assets/art/sofa013.webp'
import a014 from '../assets/art/sofa014.webp'
import a015 from '../assets/art/sofa015.webp'
import a016 from '../assets/art/sofa016.webp'
import a017 from '../assets/art/sofa017.webp'
import a018 from '../assets/art/sofa018.webp'
import a019 from '../assets/art/sofa019.webp'
import a020 from '../assets/art/sofa020.webp'
import a021 from '../assets/art/sofa021.webp'
import a022 from '../assets/art/sofa022.webp'
import a023 from '../assets/art/sofa023.webp'
import a024 from '../assets/art/sofa024.webp'
import a025 from '../assets/art/sofa025.webp'
import a026 from '../assets/art/sofa026.webp'
import a027 from '../assets/art/sofa027.webp'
import a028 from '../assets/art/sofa028.webp'
import a029 from '../assets/art/sofa029.webp'
import a030 from '../assets/art/sofa030.webp'
import a096 from '../assets/art/sofa096.webp'
import a097 from '../assets/art/sofa097.webp'
import a041 from '../assets/art/sofa041.webp'
import a042 from '../assets/art/sofa042.webp'
import a043 from '../assets/art/sofa043.webp'
import a044 from '../assets/art/sofa044.webp'
import a045 from '../assets/art/sofa045.webp'
import a046 from '../assets/art/sofa046.webp'
import a047 from '../assets/art/sofa047.webp'
import a048 from '../assets/art/sofa048.webp'
import a049 from '../assets/art/sofa049.webp'
import a050 from '../assets/art/sofa050.webp'
import a056 from '../assets/art/sofa056.webp'
import a057 from '../assets/art/sofa057.webp'
import a058 from '../assets/art/sofa058.webp'
import a059 from '../assets/art/sofa059.webp'
import a060 from '../assets/art/sofa060.webp'
import a101 from '../assets/art/sofa101.webp'
import a102 from '../assets/art/sofa102.webp'
import a103 from '../assets/art/sofa103.webp'
import a104 from '../assets/art/sofa104.webp'
import a105 from '../assets/art/sofa105.webp'
import a106 from '../assets/art/sofa106.webp'
import a107 from '../assets/art/sofa107.webp'
import a108 from '../assets/art/sofa108.webp'
import a109 from '../assets/art/sofa109.webp'
import a110 from '../assets/art/sofa110.webp'
import a111 from '../assets/art/sofa111.webp'
import a112 from '../assets/art/sofa112.webp'
import a113 from '../assets/art/sofa113.webp'
import a114 from '../assets/art/sofa114.webp'
import a115 from '../assets/art/sofa115.webp'
import a116 from '../assets/art/sofa116.webp'
import a117 from '../assets/art/sofa117.webp'
import a118 from '../assets/art/sofa118.webp'
import a177 from '../assets/art/sofa177.webp'
import a178 from '../assets/art/sofa178.webp'
import a179 from '../assets/art/sofa179.webp'
import a180 from '../assets/art/sofa180.webp'
import a181 from '../assets/art/sofa181.webp'
import a182 from '../assets/art/sofa182.webp'
import a183 from '../assets/art/sofa183.webp'
import a184 from '../assets/art/sofa184.webp'
import a185 from '../assets/art/sofa185.webp'
import a186 from '../assets/art/sofa186.webp'
import a187 from '../assets/art/sofa187.webp'
import a188 from '../assets/art/sofa188.webp'
import a189 from '../assets/art/sofa189.webp'
import a190 from '../assets/art/sofa190.webp'
import a191 from '../assets/art/sofa191.webp'
import a192 from '../assets/art/sofa192.webp'
import a193 from '../assets/art/sofa193.webp'
import a194 from '../assets/art/sofa194.webp'
import a195 from '../assets/art/sofa195.webp'
import a196 from '../assets/art/sofa196.webp'

export type Domain = 'Music' | 'Fate' | 'Nature' | 'Tech'
export type CardType = 'Entity' | 'Word' | 'Relic'

export interface Card {
  id: string
  name: string
  title?: string
  type: CardType
  domain: Domain
  /** Entities: Chapter (top-right number). Words and Relics: 0 */
  chapter: number
  /** Words (green cards): Echo, the top-right number. An Echo N Word needs N − 1 Words already in your Chant. */
  echo?: number
  /** placeholder art for the "icons" art mode: a game-icons.net icon name (see src/assets/icons/CREDITS.md) */
  icon?: string
  fate: number
  sure: number
  stars: 0 | 1 | 2
  /** {N} uses per game of its activated ability, if it has one */
  uses?: number
  /** its activated ability can be used once per turn at most */
  oncePerTurn?: boolean
  /** Whisper Word (rulebook §7, instant): can also be played from Thoughts during a fight, outside the Chant */
  whisper?: boolean
  text: string
  flavor?: string
  rarity?: string
  /** card art (set 1 crops) */
  image?: string
  /** V2.3: Heart mark next to the Fate stars ("Memories that touch") */
  heart?: boolean
  /** ☾ Eclipse mark (Nero, 2026-10-22): flipped in a fight, it cancels the opponent's bonuses */
  eclipse?: boolean
  /** ⚡ Surge mark (Nero, 2026-10-22): flipped in a fight, you flip one more card */
  surge?: boolean
  /** Card design 2.0: a dual-domain card's second domain (a smaller disc on the card) */
  domain2?: string
  /** ◈ Shield mark (Nero, 2026-10-22): flipped in a fight, your Entity can't be told this fight */
  shield?: boolean
}

export const CARDS: Card[] = [
  // ---- Music Entities ----
  { id: 'SOFA-001', eclipse: true, name: 'Aqua Beat', title: 'Drumming Mermaid', type: 'Entity', domain: 'Music', chapter: 1, fate: 1, sure: 2, stars: 1, rarity: 'C', icon: 'mermaid', image: a001,
    text: '[B]: Gains brave until the end of your next turn.', flavor: 'Yes! I can do it, I know! I won’t ever give up!' },
  { id: 'SOFA-002', name: 'Sparkle Keys', title: 'Radiant Pianist', type: 'Entity', domain: 'Music', chapter: 1, fate: 1, sure: 1, stars: 1, heart: true, rarity: 'C', icon: 'grand-piano', image: a002,
    text: '[B]: Remember 1 Music Entity of Chapter 2.', flavor: 'I want to learn the piano... teach me.' },
  { id: 'SOFA-003', surge: true, name: 'Earthy Strums', title: 'Nature-Loving Guitarist', type: 'Entity', domain: 'Music', chapter: 1, fate: 2, sure: 1, stars: 2, uses: 1, rarity: 'C', icon: 'guitar', image: a003,
    text: '[O]: {1} 1 Entity counts as Music this turn.', flavor: 'I don’t want anyone to be hurt...!' },
  { id: 'SOFA-004', name: 'Breezy Strings', title: 'Whirling Violinist', type: 'Entity', domain: 'Music', chapter: 1, fate: 1, sure: 1, stars: 1, heart: true, rarity: 'C', icon: 'violin', image: a004,
    text: '[B]: Remember 1 Music Word with Echo 1.', flavor: 'My dream is playing all together... it feels like love...' },
  { id: 'SOFA-005', surge: true, name: 'Blazing Melody', title: 'Fiery Songbird', type: 'Entity', domain: 'Music', chapter: 1, fate: 1, sure: 1, stars: 2, uses: 1, rarity: 'C', icon: 'hummingbird', image: a005,
    text: '[O]: {1} Up to 3 Entities gain brave this turn.', flavor: 'What’s up? You worried? We’ll make it! I’ll be with you!' },
  { id: 'SOFA-006', shield: true, name: 'Terra Harmonia', title: 'Earthbound Pianist', type: 'Entity', domain: 'Music', chapter: 2, fate: 1, sure: 2, stars: 1, uses: 3, rarity: 'R', icon: 'grand-piano', image: a006,
    text: '[O]: {3} Before a fight: 1 defending Music Entity gets +2.', flavor: 'I’ll sleep a bit... take care, everyone...' },
  { id: 'SOFA-007', name: 'Luminelle', title: 'Radiant Songstress', type: 'Entity', domain: 'Music', chapter: 2, fate: 2, sure: 2, stars: 1, rarity: 'R', icon: 'sing', image: a007,
    text: '[B]: All your Music Entities gain inspiring.', flavor: 'I hope my voice will reach your heart... and that you’d sing with me.' },
  { id: 'SOFA-008', name: 'Aqua Serenade', title: 'Seraphic Violinist', type: 'Entity', domain: 'Music', chapter: 2, fate: 2, sure: 2, stars: 1, rarity: 'R', icon: 'harp', image: a008,
    text: 'Your Music Pianists gain brave and fated, and ignore inoffensive (not inoffensive: +1 instead). When told: your Music Entities get +1.', flavor: 'I can’t say it with words... I’ll tell you with music.' },
  { id: 'SOFA-009', name: 'Zephyr Melody', title: 'Whirlwind Guitarist', type: 'Entity', domain: 'Music', chapter: 2, fate: 2, sure: 1, stars: 1, rarity: 'R', icon: 'guitar', image: a009,
    text: '[B]: Forget 1 card. Remember 1 Music Word with Echo 1 and 1 with Echo 2.', flavor: 'Now it’s our time... let’s reach the heavens!' },
  { id: 'SOFA-010', name: 'Pyrothump', title: 'Inferno Drummer', type: 'Entity', domain: 'Music', chapter: 2, fate: 3, sure: 3, stars: 1, rarity: 'R', icon: 'drum', image: a010,
    text: 'No ability: its Fate and sure hit are higher instead.', flavor: 'Hey, you, wassup? Stop standing there, and come rock with us!' },
  { id: 'SOFA-011', name: 'Rhythmic Inferno', title: 'Flametongue Bassist', type: 'Entity', domain: 'Music', chapter: 2, fate: 2, sure: 2, stars: 1, rarity: 'SR', icon: 'guitar-bass-head', image: a011,
    text: 'Your other brave Music Entities get +1.', flavor: 'Woohoo! We’re gonna ball, guys... better be ready!' },
  { id: 'SOFA-012', name: 'Volt Strummer', title: 'Thunderblade Idol', type: 'Entity', domain: 'Music', chapter: 2, fate: 1, sure: 2, stars: 0, rarity: 'SR', icon: 'lightning-saber', image: a012,
    text: 'Gets +1 for each Music Entity you imagine.', flavor: 'A great performance can be achieved only if we’re all as prepared.' },
  { id: 'SOFA-013', name: 'Dante Shadowstrike', title: 'Enigmatic Idol', type: 'Entity', domain: 'Music', chapter: 2, fate: 3, sure: 3, stars: 0, uses: 3, oncePerTurn: true, rarity: 'UR', icon: 'devil-mask', image: a013,
    text: '[O]: {3} Once per turn: remember any Word. To imagine him, forget 2 of your Stories.', flavor: 'The piano... I’ve given up everyone and everything to master it.' },
  { id: 'SOFA-014', name: 'Frost Melodist', title: 'Virtuoso of Ice', type: 'Entity', domain: 'Music', chapter: 2, fate: 2, sure: 2, stars: 1, rarity: 'SR', icon: 'violin', image: a014,
    text: 'When an Echo 3 Word lands in your Chant: remember 1 Word from that Chant.', flavor: '“Oh my god, he’s too good!” “Encore!! Encore!!”' },
  { id: 'SOFA-015', name: 'Axel Ironheart', title: 'Metal Maestro', type: 'Entity', domain: 'Music', chapter: 2, fate: 2, sure: 3, stars: 1, rarity: 'SR', icon: 'guitar-bass-head', image: a015,
    text: '[B]: Forget 1 card. Find Metal Saxophone, Mjölnir’s Roar in your Memories and play it.', flavor: 'Nobles, we’ve met many. Me and my sax, though: we play for noble hearts.' },
  { id: 'SOFA-016', shield: true, name: 'Melodic Sage', title: 'Li Wei Feng', type: 'Entity', domain: 'Music', chapter: 2, fate: 2, sure: 2, stars: 2, rarity: 'SR', icon: 'musical-score', image: a016,
    text: '[B]: Remember 1 Music or Nature Relic.', flavor: 'There are many things, in this world, that are worth protecting.' },
  { id: 'SOFA-017', name: 'Enchanting Druid', title: 'Lucien Songweaver', type: 'Entity', domain: 'Music', chapter: 2, fate: 2, sure: 2, stars: 2, rarity: 'SR', icon: 'lyre', image: a017,
    text: '[B]: Remember 1 Music or Nature Word.', flavor: 'I’ll play a song for you! Sit here, right beside me!' },
  { id: 'SOFA-018', name: 'Letitia', title: 'The Forest Sprite', type: 'Entity', domain: 'Music', chapter: 2, fate: 2, sure: 2, stars: 1, rarity: 'SR', icon: 'spiral-bloom', image: a018,
    text: '[B]: Remember 1 Music or Nature Entity.', flavor: 'All the creatures of the forest... they make me so happy!' },
  { id: 'SOFA-019', name: 'Pyroblast', title: 'Heaven’s Drummer', type: 'Entity', domain: 'Music', chapter: 2, fate: 2, sure: 3, stars: 1, rarity: 'R', icon: 'drum-kit', image: a019,
    text: 'With Pyrothump imagined: your Music Entities gain brave (already brave: +2 instead).', flavor: 'I’ve always dreamt to become as good as my sister... together, we rock!' },
  { id: 'SOFA-020', name: 'Luna Harmonia', title: 'The Lost Idol', type: 'Entity', domain: 'Music', chapter: 2, fate: 1, sure: 1, stars: 0, rarity: 'UR', icon: 'moon', image: a020,
    text: 'Imagine her only in a new Story, when you imagine a Chapter 2+ Entity. Forgotten when any other Entity is forgotten. Your Music Entities get +2.', flavor: 'So, you all still remember me... I’ll always be with you.' },
  { id: 'SOFA-096', name: 'Camelia Nightshade', title: 'Forlorn Voice', type: 'Entity', domain: 'Music', chapter: 3, fate: 2, sure: 3, stars: 0, rarity: 'UR', icon: 'old-microphone', image: a096,
    text: '[B]: Your Music Entities get +3 this turn. While imagined, they gain brave, charming and defender.', flavor: 'So then, in the end, you remembered about me. This one song is for you. Keep it, even if I disappear.' },

  // ---- Fate Entities ----
  { id: 'SOFA-021', surge: true, name: 'Familiar Hiroshi', title: 'Enigmatic Cat Magician', type: 'Entity', domain: 'Fate', chapter: 1, fate: 1, sure: 2, stars: 2, rarity: 'C', icon: 'magic-hat', image: a021,
    text: '[B]: Remember 1 Fate Relic.', flavor: 'This is my blessing: may the Master’s sword cut through their foe’s will.' },
  { id: 'SOFA-022', eclipse: true, name: 'Familiar Kuro', title: 'Infernal Devil Hound', type: 'Entity', domain: 'Fate', chapter: 1, fate: 2, sure: 1, stars: 2, rarity: 'C', icon: 'hound', image: a022,
    text: 'After a fight: the Entity it attacked gains starless. If it wins, it gets +1.', flavor: 'Whether you win or lose, hell will find you soon...' },
  { id: 'SOFA-023', name: 'Familiar Ryuji', title: 'Celestial Star Dragon', type: 'Entity', domain: 'Fate', chapter: 1, fate: 1, sure: 1, stars: 1, heart: true, uses: 1, rarity: 'C', icon: 'stars-stack', image: a023,
    text: '[O]: {1} Continue this Story with 1 Fate Entity of Chapter 2 from your Thoughts. It gains fated (already fated: +1) and inoffensive this turn.', flavor: 'May the starlit road open to you, master... and bring you to me.' },
  { id: 'SOFA-024', name: 'Familiar Raiden', title: 'Thundering Tower Raven', type: 'Entity', domain: 'Fate', chapter: 1, fate: 1, sure: 1, stars: 0, rarity: 'C', icon: 'raven', image: a024,
    text: '[B]: Up to 2 enemy Entities gain starless.', flavor: 'There’s no blade that cuts through misfortune.' },
  { id: 'SOFA-025', name: 'Familiar Takeshi', title: 'Majestic Emperor Lion', type: 'Entity', domain: 'Fate', chapter: 1, fate: 1, sure: 2, stars: 2, heart: true, rarity: 'C', icon: 'lion', image: a025,
    text: '[B]: 1 other Entity gains fated.', flavor: 'Fate favors the brave! Rally with me!' },
  { id: 'SOFA-026', name: 'Kazuki Amagiri', title: 'Magister Magician', type: 'Entity', domain: 'Fate', chapter: 2, fate: 2, sure: 1, stars: 1, rarity: 'R', icon: 'wizard-face', image: a026,
    text: '[B]: Remember 1 Fate Word with Echo 2. Once per turn, when you Echo: remember 1 Fate Word with Echo 1, then forget 1 card.', flavor: 'Luck? It’s all about weaving our skills with opportunity. Let’s find the right ones together.' },
  { id: 'SOFA-027', name: 'Kurogane Ikazuchi', title: 'Devil’s Adept', type: 'Entity', domain: 'Fate', chapter: 2, fate: 1, sure: 2, stars: 1, rarity: 'R', icon: 'devil-mask', image: a027,
    text: 'When it would be told, reveal 1 of your Values instead. When an Entity it fights is told: it gets +1.', flavor: 'Death? I am no stranger to it. I witness it every time one like you falls. She doesn’t like me either.' },
  { id: 'SOFA-028', name: 'Hikari Mizuki', title: 'Blessed by the Star', type: 'Entity', domain: 'Fate', chapter: 2, fate: 1, sure: 1, stars: 0, rarity: 'R', icon: 'polar-star', image: a028,
    text: '[B]: Your Entities can’t be read until the end of your next turn. While imagined: your Entities gain fated (already fated: +2).', flavor: 'May the Star bless this city... and our valiant warriors protect it. I will relay your wishes to them.' },
  { id: 'SOFA-029', name: 'Noboru Amano', title: 'Fallen Tower Samurai', type: 'Entity', domain: 'Fate', chapter: 2, fate: 1, sure: 1, stars: 0, rarity: 'R', icon: 'samurai-helmet', image: a029,
    text: '[B]: All enemy Entities gain starless; those already starless are read. When read: 1 of your Entities gains fated.', flavor: 'The source of my power... will kill me, one day. Until then, may it serve a good ruler.' },
  { id: 'SOFA-030', name: 'Seiji Tenno', title: 'The Samurai Emperor', type: 'Entity', domain: 'Fate', chapter: 2, fate: 3, sure: 3, stars: 1, rarity: 'R', icon: 'katana', image: a030,
    text: 'No ability: its Fate and sure hit are higher instead.', flavor: 'It’s not about me... it’s about them. People that are waiting for us. LET’S KEEP OUR HOME SAFE!' },
  { id: 'SOFA-097', name: 'Prima', title: 'Keeper of Fate', type: 'Entity', domain: 'Fate', chapter: 3, fate: 2, sure: 4, stars: 0, rarity: 'UR', icon: 'hourglass', image: a097,
    text: '[B]: Your Entities gain timeless and fated; +2 for each they already have. When read: read all your Entities.', flavor: 'I must keep what’s precious for them... for as long as it’s needed.' },

  // ---- Words ----
  { id: 'SOFA-041', name: 'Rhapsody of Courage', type: 'Word', domain: 'Music', chapter: 0, echo: 1, fate: 0, sure: 0, stars: 1, heart: true, whisper: true, rarity: 'C', icon: 'musical-notes', image: a041,
    text: 'Whisper. Before a fight: 1 Entity gains brave this turn. Or, before or during a fight: 1 Entity gets +2 for that fight.', flavor: 'I’m here, before you, and you will hear what it means to be alive to me.' },
  { id: 'SOFA-042', eclipse: true, name: 'Symphony of Illusion', type: 'Word', domain: 'Music', chapter: 0, echo: 1, fate: 0, sure: 0, stars: 2, whisper: true, rarity: 'C', icon: 'lyre', image: a042,
    text: '1 Entity gains stealth this turn. Echo (Whisper), during a fight: the fight ends.', flavor: 'This melody reminds me of my dream: a world of peace. But I am not there.' },
  { id: 'SOFA-043', name: 'Harmony of Healing', type: 'Word', domain: 'Music', chapter: 0, echo: 1, fate: 0, sure: 0, stars: 2, heart: true, rarity: 'C', icon: 'sing', image: a043,
    text: 'Your Values can’t be revealed until your next turn. Echo: draw 1.', flavor: 'Wounds of the heart are the deepest: let it reach you, feel better, with me.' },
  { id: 'SOFA-044', eclipse: true, name: 'Crescendo of Chaos', type: 'Word', domain: 'Music', chapter: 0, echo: 2, fate: 0, sure: 0, stars: 1, whisper: true, rarity: 'C', icon: 'musical-score', image: a044,
    text: 'Whisper. During a fight: 1 Entity flips 2 more cards.', flavor: 'I’m raising my voice, and putting all my heart into it: I won’t surrender, ever!' },
  { id: 'SOFA-045', name: 'Forgotten Voice: Aria', type: 'Word', domain: 'Music', chapter: 0, echo: 3, fate: 0, sure: 0, stars: 0, rarity: 'UR', icon: 'old-microphone', image: a045,
    text: 'Remember 1 Music Entity of Chapter 3 and continue any Story with it.', flavor: 'There will be a day in which your heart is in trouble: remember me. Call my name.' },
  { id: 'SOFA-046', name: 'Sakura Blossom Call', type: 'Word', domain: 'Fate', chapter: 0, echo: 1, fate: 0, sure: 0, stars: 1, heart: true, rarity: 'C', icon: 'spiral-bloom', image: a046,
    text: 'Not during a fight: remember 1 Fate Entity of Chapter 1 and continue a Story that has a Familiar. Echo: draw 1.', flavor: 'We familiars can hear the Voice: not only our Masters, but everyone who hears its call.' },
  { id: 'SOFA-047', eclipse: true, name: 'Crimson Vengeance', type: 'Word', domain: 'Fate', chapter: 0, echo: 1, fate: 0, sure: 0, stars: 2, rarity: 'C', icon: 'falling-star', image: a047,
    text: '1 Entity gains brave. When an Entity is told: 1 Entity gets +2 this turn. Echo: forget 1 card, draw 1.', flavor: 'Some get forgotten. Others are remembered. I won’t ever forget them. AND YOU WON’T EITHER!!!' },
  { id: 'SOFA-048', name: 'Clear Skies Knowledge', type: 'Word', domain: 'Fate', chapter: 0, echo: 1, fate: 0, sure: 0, stars: 2, heart: true, rarity: 'C', icon: 'stars-stack', image: a048,
    text: 'Draw 1, forget 1 card, and 1 Entity gains fated. Echo: do it again.', flavor: 'Sometimes, at night, I watch the sky, and wish good luck to someone. Sometimes, I stay a bit more, and think of you too.' },
  { id: 'SOFA-049', shield: true, name: 'Storm Dragon Roar', type: 'Word', domain: 'Fate', chapter: 0, echo: 2, fate: 0, sure: 0, stars: 1, whisper: true, rarity: 'C', icon: 'lightning-saber', image: a049,
    text: 'Whisper. Before a fight: the fight ends. During a fight: your Entity gets +3. After a fight your Entity won: draw 1.', flavor: 'A voice is roaring: run. A body is shouting: fall. A heart is raging: rally.' },
  { id: 'SOFA-050', name: 'The Way of the Sword', type: 'Word', domain: 'Fate', chapter: 0, echo: 3, fate: 0, sure: 0, stars: 0, whisper: true, rarity: 'UR', icon: 'katana', image: a050,
    text: 'Whisper. During a fight: if your Entity is a Samurai, it gains brave, fated, inspiring and timeless this turn; +1 for each it already has.', flavor: 'Even before you, I am not scared: my heart burns; the wind is fair; my mind is clear; my hand is ready.' },

  // ---- Relics ----
  { id: 'SOFA-056', name: 'Magician Blade', title: 'Fate’s Edge', type: 'Relic', domain: 'Fate', chapter: 0, fate: 0, sure: 0, stars: 1, rarity: 'C', icon: 'magic-hat', image: a056,
    text: 'Equip to a Story: its Entity gains fated.', flavor: 'Odds can be defied, when a soul is strong, and its hands are ready.' },
  { id: 'SOFA-057', eclipse: true, name: 'Fallen’s Shield', title: 'Impenetrable Doom', type: 'Relic', domain: 'Fate', chapter: 0, fate: 0, sure: 0, stars: 1, rarity: 'C', icon: 'samurai-helmet', image: a057,
    text: 'Your Values can’t be revealed. At the end of your turn: reveal 1 of your Values.', flavor: 'You won’t be claimed by your opponents: you are property of the Fallen Tower.' },
  { id: 'SOFA-058', surge: true, name: 'Star’s Reach', title: 'Midnight Longbow', type: 'Relic', domain: 'Fate', chapter: 0, fate: 0, sure: 0, stars: 1, rarity: 'C', icon: 'polar-star', image: a058,
    text: 'Forget 1 card. Equip to a Story: its Entity gains sneaky.', flavor: 'The legend tells that this longbow can hit stars. In fact, it’s the opposite: stars will hit you, when it flings its arrow.' },
  { id: 'SOFA-059', shield: true, name: 'Ruler’s Insignia', title: 'Helm of the Emperor', type: 'Relic', domain: 'Fate', chapter: 0, fate: 0, sure: 0, stars: 2, rarity: 'C', icon: 'lion', image: a059,
    text: 'Equip to a Story: its Entity gains inspiring.', flavor: 'A ruler’s face doesn’t matter: they don’t fight for themselves. Their resolve and heart are those of their people.' },
  { id: 'SOFA-060', name: 'Devil Drinker', title: 'Cursed Edge', type: 'Relic', domain: 'Fate', chapter: 0, fate: 0, sure: 0, stars: 0, rarity: 'C', icon: 'devil-mask', image: a060,
    text: 'Reveal 1 of your Values. Equip to a Story: its Entity gains dual-striker; it is told at the end of your next turn. Playable from your Reverie.', flavor: 'This blade claims blood: your enemies’. Your servants’. Your own.' },

  // ---- Nature wave (SOFA-101..118, 2026-12-04): "nothing is deleted". Nature grows from its told Chapters and remembers
  // cards back from the Reverie. Art: GPT Images via ChatGPT (prompts in docs/art-prompts/nature-wave.json), 480x720 webp; 1024x1536 masters in project files. ----
  { id: 'SOFA-101', heart: true, name: 'Moss Lantern', title: 'Firefly Keeper', type: 'Entity', domain: 'Nature', chapter: 1, fate: 1, sure: 1, stars: 1, rarity: 'C', icon: 'spiral-bloom', image: a101,
    text: '[B]: Remember 1 Nature Word with Echo 1.', flavor: 'Follow the little lights. They remember the way home, even when you don’t.' },
  { id: 'SOFA-102', eclipse: true, name: 'Briar Fox', title: 'Thornbrush Trickster', type: 'Entity', domain: 'Nature', chapter: 1, fate: 2, sure: 1, stars: 2, rarity: 'C', icon: 'hound', image: a102,
    text: '[B]: Gains stealth until the end of your next turn.', flavor: 'You’ll find me when I want to be found. Not a moment before.' },
  { id: 'SOFA-103', heart: true, name: 'Acorn Sentinel', title: 'Seedling Guard', type: 'Entity', domain: 'Nature', chapter: 1, fate: 1, sure: 2, stars: 1, rarity: 'C', icon: 'samurai-helmet', image: a103,
    text: '[B]: Gains defender.', flavor: 'I’m small. So is every oak, at first.' },
  { id: 'SOFA-104', surge: true, name: 'Rain Caller', title: 'Frog-Song Shaman', type: 'Entity', domain: 'Nature', chapter: 1, fate: 1, sure: 1, stars: 2, uses: 1, rarity: 'C', icon: 'sing', image: a104,
    text: '[O]: {1} 1 Entity gets +2 this turn.', flavor: 'Listen. The rain has been trying to tell you something all day.' },
  { id: 'SOFA-105', heart: true, name: 'Fern Listener', title: 'Voice Under the Roots', type: 'Entity', domain: 'Nature', chapter: 1, fate: 1, sure: 2, stars: 1, rarity: 'C', icon: 'spiral-bloom', image: a105,
    text: '[B]: Remember 1 Entity from your Reverie.', flavor: 'Nothing that grew here is ever really gone. It waits in the soil for someone to ask.' },
  { id: 'SOFA-106', shield: true, name: 'Thornwood Warden', title: 'Elder of the Briar Gate', type: 'Entity', domain: 'Nature', chapter: 2, fate: 2, sure: 2, stars: 1, rarity: 'R', icon: 'lion', image: a106,
    text: 'Gets +1 for each told Chapter under its Story.', flavor: 'Every ring in my bark is someone I met in a story. I carry all of them.' },
  { id: 'SOFA-107', name: 'Bloomveil', title: 'Dryad of Returning Spring', type: 'Entity', domain: 'Nature', chapter: 2, fate: 2, sure: 2, stars: 1, rarity: 'R', icon: 'spiral-bloom', image: a107,
    text: '[B]: Remember 1 Entity or Word from your Reverie.', flavor: 'Winter only borrows things. I’m here to collect.' },
  { id: 'SOFA-108', eclipse: true, name: 'Autumn Stag', title: 'Crown of Falling Leaves', type: 'Entity', domain: 'Nature', chapter: 2, fate: 2, sure: 2, stars: 1, rarity: 'R', icon: 'lion', image: a108,
    text: 'When told: 1 of your Entities gains timeless.', flavor: 'Leaves fall so the tree can remember spring.' },
  { id: 'SOFA-109', name: 'Marisol Tidegrove', title: 'Siren of the Mangroves', type: 'Entity', domain: 'Nature', chapter: 2, fate: 2, sure: 2, stars: 1, rarity: 'SR', icon: 'mermaid', image: a109,
    text: 'Your other Nature Entities get +1.', flavor: 'Where the river meets the sea, everything is a little bit of both. Stay a while.' },
  { id: 'SOFA-110', name: 'Hollowoak', title: 'Keeper of Rings', type: 'Entity', domain: 'Nature', chapter: 2, fate: 2, sure: 3, stars: 1, rarity: 'SR', icon: 'hourglass', image: a110,
    text: '[B]: Each of your Entities with a told Chapter under its Story gets +2 this turn.', flavor: 'Count the rings, child. Each one is a year someone chose to keep growing.' },
  { id: 'SOFA-111', surge: true, name: 'Ember Moth Queen', title: 'Lantern of the Ash Wood', type: 'Entity', domain: 'Nature', chapter: 2, fate: 2, sure: 2, stars: 1, rarity: 'SR', icon: 'hummingbird', image: a111,
    text: '[B]: Gains brave and inspiring.', flavor: 'After the fire, the first thing that returns is light.' },
  { id: 'SOFA-112', name: 'Sylvara', title: 'Heart of the Old Forest', type: 'Entity', domain: 'Nature', chapter: 3, fate: 3, sure: 3, stars: 0, rarity: 'UR', icon: 'spiral-bloom', image: a112,
    text: '[B]: Remember 1 Entity from your Reverie. While imagined: your Nature Entities get +1 for each told Chapter under their Story.', flavor: 'You came all this way to understand me. Sit. The forest has been waiting to understand you.' },
  { id: 'SOFA-113', heart: true, name: 'Petal Storm', type: 'Word', domain: 'Nature', chapter: 0, echo: 1, fate: 0, sure: 0, stars: 1, whisper: true, rarity: 'C', icon: 'spiral-bloom', image: a113,
    text: 'Whisper. 1 of your Entities gets +1 this turn. During a fight: your Entity gets +1, and +1 more for each told Chapter under its Story.', flavor: 'Every petal is a moment you thought you’d forgotten.' },
  { id: 'SOFA-114', eclipse: true, name: 'Turning of Seasons', type: 'Word', domain: 'Nature', chapter: 0, echo: 1, fate: 0, sure: 0, stars: 2, rarity: 'C', icon: 'falling-star', image: a114,
    text: 'Remember 1 card from your Reverie. Echo: draw 1.', flavor: 'What the year takes, the year gives back. Just not in the same order.' },
  { id: 'SOFA-115', name: 'Overgrowth', type: 'Word', domain: 'Nature', chapter: 0, echo: 2, fate: 0, sure: 0, stars: 1, rarity: 'C', icon: 'spiral-bloom', image: a115,
    text: 'Your Nature Entities gain defender until your next turn. Echo: 1 of your Entities gets +2 this turn.', flavor: 'The city tried to pave over it. The city lost.' },
  { id: 'SOFA-116', name: 'Song of the World Tree', type: 'Word', domain: 'Nature', chapter: 0, echo: 3, fate: 0, sure: 0, stars: 0, rarity: 'UR', icon: 'lyre', image: a116,
    text: 'Remember 1 Nature Entity of Chapter 3 and continue any Story with it.', flavor: 'Its roots hold every memory that ever touched the ground. Tonight, it remembers you.' },
  { id: 'SOFA-117', name: 'Rootbound Charm', title: 'Seed of Return', type: 'Relic', domain: 'Nature', chapter: 0, fate: 0, sure: 0, stars: 1, rarity: 'C', icon: 'spiral-bloom', image: a117,
    text: 'Equip to a Story: its Entity gains defender.', flavor: 'Plant it where you want to come back to.' },
  { id: 'SOFA-118', surge: true, name: 'Wildheart Antlers', title: 'Crown of the Stag', type: 'Relic', domain: 'Nature', chapter: 0, fate: 0, sure: 0, stars: 1, rarity: 'C', icon: 'lion', image: a118,
    text: 'Equip to a Story: its Entity gains brave.', flavor: 'The stag sheds them every winter. Whoever finds them inherits one season of its courage.' },

  // ---- Launch wave (SOFA-121..146, 2026-12-06): rounds out each Domain for launch. Fate gets more Entities and a fated
  // crew (the Night Fleet), Music gets its first Relics (Axel Ironheart's Metal Saxophone among them), Nature gets more
  // ways back from the Reverie. Only existing traits and marks; no ☾ Eclipse (3 per Domain already). Art: placeholder
  // icons until the GPT Images pass (prompts in docs/art-prompts/launch-wave-*.json). ----
  // Fate
  { id: 'SOFA-121', heart: true, name: 'Familiar Sora', title: 'Starling Courier', type: 'Entity', domain: 'Fate', chapter: 1, fate: 1, sure: 1, stars: 1, rarity: 'C', icon: 'raven',
    text: '[B]: Draw 1, then forget 1 card.', flavor: 'Every letter finds its way. Some just take the long road through the stars.' },
  { id: 'SOFA-122', surge: true, name: 'Familiar Kitsu', title: 'Nine-Tail Fortune Fox', type: 'Entity', domain: 'Fate', chapter: 1, fate: 1, sure: 1, stars: 1, rarity: 'C', icon: 'hound',
    text: '[B]: Gains fated.', flavor: 'Luck is just a tail you haven’t seen yet. I have nine.' },
  { id: 'SOFA-123', heart: true, name: 'Familiar Hoshi', title: 'Comet-Shell Tortoise', type: 'Entity', domain: 'Fate', chapter: 1, fate: 1, sure: 2, stars: 1, rarity: 'C', icon: 'stars-stack',
    text: '[B]: Gains charming.', flavor: 'Slow, yes. But I carry a piece of the sky on my back.' },
  { id: 'SOFA-124', shield: true, name: 'Tsukiko Hoshimura', title: 'Star-Chart Reader', type: 'Entity', domain: 'Fate', chapter: 2, fate: 2, sure: 2, stars: 1, rarity: 'R', icon: 'polar-star',
    text: '[B]: Look at the top 3 cards of your Memories. Put any of them on the bottom.', flavor: 'The chart doesn’t tell you where to go. It tells you where you’ve been looking.' },
  { id: 'SOFA-125', name: 'Ren Kagami', title: 'Mirror Duelist', type: 'Entity', domain: 'Fate', chapter: 2, fate: 2, sure: 2, stars: 1, rarity: 'R', icon: 'katana',
    text: '[B]: Gains fated and inspiring.', flavor: 'Show me your best. I’ll show you yours, a little clearer.' },
  { id: 'SOFA-126', name: 'Akane Hoshizora', title: 'Captain of the Night Fleet', type: 'Entity', domain: 'Fate', chapter: 2, fate: 2, sure: 2, stars: 1, rarity: 'SR', icon: 'falling-star',
    text: 'Your other fated Entities get +1.', flavor: 'Crew, eyes up! Tonight the stars are on our side, and so am I.' },
  { id: 'SOFA-127', name: 'Yumi Kanade', title: 'Shrine Oracle', type: 'Entity', domain: 'Fate', chapter: 2, fate: 2, sure: 2, stars: 2, rarity: 'SR', icon: 'wizard-face',
    text: '[B]: Remember 1 Fate Word or Fate Relic.', flavor: 'Ring the bell twice. The first is for the gods. The second is for whoever you miss.' },
  { id: 'SOFA-128', name: 'Amaterasu Hoshino', title: 'Empress of the Star Road', type: 'Entity', domain: 'Fate', chapter: 3, fate: 3, sure: 3, stars: 0, rarity: 'UR', icon: 'polar-star',
    text: '[B]: Up to 2 enemy Entities gain starless. While imagined: your fated Entities get +1.', flavor: 'I walked the whole road of stars to find you. Tell me what you were wishing for.' },
  { id: 'SOFA-129', shield: true, name: 'Wish Upon the Road', type: 'Word', domain: 'Fate', chapter: 0, echo: 1, fate: 0, sure: 0, stars: 1, whisper: true, rarity: 'C', icon: 'falling-star',
    text: 'Whisper. 1 of your Entities gains fated. During a fight: your Entity flips 1 more card.', flavor: 'Don’t say it out loud. Stars are shy.' },
  { id: 'SOFA-130', name: 'Constellation Map', type: 'Word', domain: 'Fate', chapter: 0, echo: 2, fate: 0, sure: 0, stars: 1, rarity: 'C', icon: 'stars-stack',
    text: 'Look at the top 3 cards of your Memories. Put any of them on the bottom, then draw 1.', flavor: 'Connect the dots, and every scattered night becomes a story.' },
  { id: 'SOFA-131', surge: true, name: 'Familiar Moku', title: 'Smoke Owl Scout', type: 'Entity', domain: 'Fate', chapter: 1, fate: 1, sure: 1, stars: 2, rarity: 'C', icon: 'raven',
    text: '[B]: Gains sneaky until the end of your next turn.', flavor: 'Hoo goes there? Me. You just didn’t notice.' },
  // Music
  { id: 'SOFA-132', surge: true, name: 'Metal Saxophone', title: 'Mjölnir’s Roar', type: 'Relic', domain: 'Music', chapter: 0, fate: 0, sure: 0, stars: 0, rarity: 'SR', icon: 'musical-notes',
    text: 'Equip to a Story: its Entity gains brave. If it’s a Music Entity, it also gets +1.', flavor: 'Forged for a god of thunder. Tuned for a noble heart.' },
  { id: 'SOFA-133', shield: true, name: 'Harmonic Drums', title: 'Heartbeat of the Stage', type: 'Relic', domain: 'Music', chapter: 0, fate: 0, sure: 0, stars: 1, rarity: 'C', icon: 'drum',
    text: 'Equip to a Story: its Entity gains brave.', flavor: 'Boom. Boom. That’s not the drum. That’s you.' },
  { id: 'SOFA-134', name: 'Encore Spotlight', title: 'Light of the Last Song', type: 'Relic', domain: 'Music', chapter: 0, fate: 0, sure: 0, stars: 2, rarity: 'C', icon: 'old-microphone',
    text: 'Equip to a Story: its Entity gains charming.', flavor: 'When the light finds you, sing like it’s the last song. Then sing another.' },
  { id: 'SOFA-135', heart: true, name: 'Pocket Piper', title: 'Street-Corner Flautist', type: 'Entity', domain: 'Music', chapter: 1, fate: 1, sure: 1, stars: 1, rarity: 'C', icon: 'musical-notes',
    text: '[B]: Remember 1 Music Relic.', flavor: 'Toss a coin if you like. I’m mostly playing so the city remembers it can dance.' },
  { id: 'SOFA-136', shield: true, name: 'Tempo Twins', title: 'Metronome Dancers', type: 'Entity', domain: 'Music', chapter: 1, fate: 1, sure: 2, stars: 1, rarity: 'C', icon: 'sing',
    text: '[B]: If you imagine another Music Entity, gains brave.', flavor: '“Left!” “Right!” “...We were supposed to both go left.”' },
  { id: 'SOFA-137', name: 'Encore Conductor', title: 'Baton of the Night Stage', type: 'Entity', domain: 'Music', chapter: 2, fate: 2, sure: 3, stars: 1, rarity: 'R', icon: 'musical-score',
    text: 'When a Word lands in your Chant: 1 of your Music Entities gets +1 this turn.', flavor: 'One more time, from the top. Louder. With feeling. With each other.' },
  { id: 'SOFA-138', heart: true, name: 'Ballad of the Long Road', type: 'Word', domain: 'Music', chapter: 0, echo: 1, fate: 0, sure: 0, stars: 1, rarity: 'C', icon: 'lyre',
    text: 'Your Music Entities gain inspiring this turn. Echo: draw 1.', flavor: 'Every town we played left a verse behind. This song is all of them.' },
  // Nature
  { id: 'SOFA-139', shield: true, name: 'Bramble Hedgehog', title: 'Quill of the Mossway', type: 'Entity', domain: 'Nature', chapter: 1, fate: 2, sure: 2, stars: 1, rarity: 'C', icon: 'spiral-bloom',
    text: 'When told: remember 1 Nature Word with Echo 1.', flavor: 'Prickly outside. Soft inside. Like most people on the Mossway.' },
  { id: 'SOFA-140', surge: true, name: 'Puddle Sprite', title: 'Rain-Barrel Wisp', type: 'Entity', domain: 'Nature', chapter: 1, fate: 2, sure: 1, stars: 2, rarity: 'C', icon: 'spiral-bloom',
    text: '[B]: Remember 1 Nature Relic.', flavor: 'Every puddle is a little sky. I live in all of them.' },
  { id: 'SOFA-141', heart: true, name: 'Old Willow Ferryman', title: 'Keeper of the Quiet Ford', type: 'Entity', domain: 'Nature', chapter: 2, fate: 3, sure: 3, stars: 1, rarity: 'R', icon: 'hourglass',
    text: '[B]: Remember 1 Word from your Reverie.', flavor: 'The river carries away what you drop. I wait downstream and fish it back out.' },
  { id: 'SOFA-142', shield: true, name: 'Sporecap Elder', title: 'Voice of the Mycelium', type: 'Entity', domain: 'Nature', chapter: 2, fate: 2, sure: 3, stars: 1, rarity: 'R', icon: 'spiral-bloom',
    text: 'Your Entities with a told Chapter under their Story gain defender.', flavor: 'Under every forest is one long conversation. I just pass the messages along.' },
  { id: 'SOFA-143', name: 'Wisteria', title: 'Duchess of the Canopy', type: 'Entity', domain: 'Nature', chapter: 2, fate: 3, sure: 2, stars: 1, rarity: 'SR', icon: 'spiral-bloom',
    text: '[B]: 1 of your Entities gains timeless.', flavor: 'I bloom on the same wall every spring. The wall changes. I don’t.' },
  { id: 'SOFA-144', heart: true, name: 'Return to Soil', type: 'Word', domain: 'Nature', chapter: 0, echo: 1, fate: 0, sure: 0, stars: 1, rarity: 'C', icon: 'spiral-bloom',
    text: 'Draw 1. Echo: remember 1 Entity from your Reverie.', flavor: 'Nothing ends here. It just goes quiet for a while.' },
  { id: 'SOFA-145', name: 'Spring Comes Back', type: 'Word', domain: 'Nature', chapter: 0, echo: 3, fate: 0, sure: 0, stars: 0, rarity: 'R', icon: 'spiral-bloom',
    text: 'Your Nature Entities get +2 this turn.', flavor: 'It always does. That’s the whole secret.' },
  { id: 'SOFA-146', name: 'Wayfinder’s Lantern', title: 'Light of the Mossway', type: 'Relic', domain: 'Nature', chapter: 0, fate: 0, sure: 0, stars: 1, rarity: 'C', icon: 'spiral-bloom',
    text: 'Equip to a Story: its Entity gains inspiring.', flavor: 'Hang it by the door. Whoever got lost will see it and come home.' },
  // ---- Archetype wave (SOFA-147..176, 2026-12-07): two new deck plans per Domain ----
  // Music: Starport Duets
  { id: 'SOFA-147', heart: true, name: 'Lumi & Lark', title: 'Harbor Duet Singers', type: 'Entity', domain: 'Music', chapter: 1, fate: 1, sure: 1, stars: 1, rarity: 'C', icon: 'sing',
    text: 'Gets +1 while you imagine another Music Entity.', flavor: '“You take the high part.” “I always take the high part.” “That’s why it works.”' },
  { id: 'SOFA-148', shield: true, name: 'Cobalt Cellist', title: 'Dockside Accompanist', type: 'Entity', domain: 'Music', chapter: 1, fate: 1, sure: 1, stars: 1, rarity: 'C', icon: 'violin',
    text: '[B]: Remember 1 Music Entity of Chapter 1.', flavor: 'Nobody comes to the pier for the cello. Everybody stays because of it.' },
  { id: 'SOFA-149', name: 'Vela Duo', title: 'Twin Starlight Dancers', type: 'Entity', domain: 'Music', chapter: 2, fate: 2, sure: 2, stars: 1, rarity: 'R', icon: 'musical-notes',
    text: 'Your Music Entities get +1 while you imagine 2 or more of them.', flavor: 'One step is a dance. Two steps are a promise.' },
  { id: 'SOFA-150', surge: true, name: 'Orion Brass', title: 'Bandleader of Pier Nine', type: 'Entity', domain: 'Music', chapter: 2, fate: 2, sure: 2, stars: 1, rarity: 'SR', icon: 'old-microphone',
    text: 'Your other Music Entities gain brave.', flavor: 'Horns up! If they can’t hear us on the next planet, we’re not done.' },
  { id: 'SOFA-151', heart: true, whisper: true, name: 'Second Voice', type: 'Word', domain: 'Music', chapter: 0, echo: 1, fate: 0, sure: 0, stars: 1, rarity: 'C', icon: 'musical-score',
    text: '1 of your Entities gets +1 this turn. During a fight: your Entity gets +1, or +2 if you imagine another Music Entity.', flavor: 'A song gets braver the moment someone joins in.' },
  // Music: Choir of the Long Night
  { id: 'SOFA-152', heart: true, name: 'Choir Novice', title: 'Candle-Bearer of the Nave', type: 'Entity', domain: 'Music', chapter: 1, fate: 2, sure: 2, stars: 2, rarity: 'C', icon: 'sing',
    text: 'When a Word lands in your Chant: gets +1 this turn.', flavor: 'I only know the first verse. I sing it like it’s the whole hymn.' },
  { id: 'SOFA-153', surge: true, name: 'Hymn Keeper', title: 'Archivist of Starsongs', type: 'Entity', domain: 'Music', chapter: 1, fate: 1, sure: 2, stars: 1, rarity: 'C', icon: 'lyre',
    text: '[B]: Remember 1 Word from your Reverie.', flavor: 'No song is ever lost. Some are just shelved in the wrong century.' },
  { id: 'SOFA-154', shield: true, name: 'Cantor Selene', title: 'Voice of the Orbit Chapel', type: 'Entity', domain: 'Music', chapter: 2, fate: 2, sure: 3, stars: 1, rarity: 'R', icon: 'moon',
    text: '[B]: If your Chant holds 2 or more Words, draw 1.', flavor: 'The chapel turns once a night. By dawn, every window has heard the song.' },
  { id: 'SOFA-155', name: 'Requiem of Falling Stars', type: 'Word', domain: 'Music', chapter: 0, echo: 2, fate: 0, sure: 0, stars: 1, rarity: 'R', icon: 'falling-star',
    text: 'Your Music Entities get +1 this turn. Echo: 1 of them gains brave this turn.', flavor: 'Not a song for the end. A song for everything that shone before it.' },
  { id: 'SOFA-156', name: 'Aria for the Last Ship', type: 'Word', domain: 'Music', chapter: 0, echo: 3, fate: 0, sure: 0, stars: 0, rarity: 'UR', icon: 'harp',
    text: 'Draw 2. Your Music Entities get +1 this turn.', flavor: 'The port went quiet when the last ship left. So we sang it home.' },
  // Fate: Star Gamblers
  { id: 'SOFA-157', surge: true, name: 'Lucky Mika', title: 'Comet-Tail Chancer', type: 'Entity', domain: 'Fate', chapter: 1, fate: 1, sure: 1, stars: 1, rarity: 'C', icon: 'falling-star',
    text: 'In a fight: flips 1 more card.', flavor: 'Bad odds? Those are just good odds that haven’t met me yet.' },
  { id: 'SOFA-158', heart: true, name: 'Tarot Moth', title: 'Fortune Wing', type: 'Entity', domain: 'Fate', chapter: 1, fate: 1, sure: 1, stars: 2, rarity: 'C', icon: 'magic-hat',
    text: '[B]: Look at the top 3 cards of your Memories. Put any of them on the bottom.', flavor: 'Its wings show tomorrow’s cards. It never says which side is up.' },
  { id: 'SOFA-159', heart: true, name: 'Wager Knight', title: 'Rider of the Red Comet', type: 'Entity', domain: 'Fate', chapter: 1, fate: 1, sure: 2, stars: 1, rarity: 'C', icon: 'samurai-helmet',
    text: '[B]: Gains brave. When told: draw 1.', flavor: 'I bet my lance on you. Win or lose, I collect a story.' },
  { id: 'SOFA-160', name: 'Rook Fortuna', title: 'Keeper of the Wishing Wheel', type: 'Entity', domain: 'Fate', chapter: 2, fate: 2, sure: 2, stars: 0, rarity: 'R', icon: 'stars-stack',
    text: 'Your attacking Entities flip 1 more card.', flavor: 'Spin it once for luck. Spin it twice for courage.' },
  { id: 'SOFA-161', surge: true, whisper: true, name: 'All or Nothing', type: 'Word', domain: 'Fate', chapter: 0, echo: 1, fate: 0, sure: 0, stars: 1, rarity: 'C', icon: 'polar-star',
    text: '1 of your Entities gains brave this turn. During a fight: your Entity flips 2 more cards.', flavor: 'Every star in the sky, on one throw.' },
  // Fate: The Moonless Court
  { id: 'SOFA-162', heart: true, name: 'Gloam Page', title: 'Herald of the Moonless Court', type: 'Entity', domain: 'Fate', chapter: 1, fate: 2, sure: 2, stars: 1, rarity: 'C', icon: 'raven',
    text: '[B]: 1 enemy Entity gains starless.', flavor: 'Her Grace requests the pleasure of your shadow.' },
  { id: 'SOFA-163', shield: true, name: 'Shade Vesper', title: 'Lamp-Snuffer', type: 'Entity', domain: 'Fate', chapter: 1, fate: 2, sure: 2, stars: 1, rarity: 'C', icon: 'devil-mask',
    text: 'Gets +1 when fighting a starless Entity.', flavor: 'Lights out. Now we can finally talk honestly.' },
  { id: 'SOFA-164', heart: true, name: 'Duke Umbra', title: 'Keeper of Unlit Stars', type: 'Entity', domain: 'Fate', chapter: 2, fate: 3, sure: 3, stars: 1, rarity: 'R', icon: 'wizard-face',
    text: 'When told: up to 2 enemy Entities gain starless.', flavor: 'Even a dark star is still a star. I keep them, so nobody forgets.' },
  { id: 'SOFA-165', name: 'Lady Nocturne', title: 'Regent of the Moonless Court', type: 'Entity', domain: 'Fate', chapter: 2, fate: 2, sure: 3, stars: 1, rarity: 'SR', icon: 'moon',
    text: 'Your Entities get +1 when fighting a starless Entity.', flavor: 'Without the moon, you see who people really are. That is why my court never sleeps.' },
  { id: 'SOFA-166', name: 'Veil of the New Moon', type: 'Word', domain: 'Fate', chapter: 0, echo: 1, fate: 0, sure: 0, stars: 1, rarity: 'C', icon: 'moon',
    text: '1 enemy Entity gains starless. Echo: draw 1.', flavor: 'For one night, the sky keeps its secrets.' },
  // Nature: Sprout Swarm
  { id: 'SOFA-167', heart: true, name: 'Seedling Scamp', title: 'Sprout of the Sky Garden', type: 'Entity', domain: 'Nature', chapter: 1, fate: 1, sure: 1, stars: 2, rarity: 'C', icon: 'spiral-bloom',
    text: '[B]: Remember 1 Nature Entity of Chapter 1.', flavor: 'Where there’s one of us, there’s a hundred by morning.' },
  { id: 'SOFA-168', surge: true, name: 'Clover Mite', title: 'Lucky Leaf Runner', type: 'Entity', domain: 'Nature', chapter: 1, fate: 1, sure: 1, stars: 1, rarity: 'C', icon: 'hound',
    text: 'Gets +1 while you imagine 2 or more Chapter 1 Entities.', flavor: 'Tiny legs, big crowd, zero fear.' },
  { id: 'SOFA-169', heart: true, name: 'Pollen Chorus', title: 'Bee-Wing Choir', type: 'Entity', domain: 'Nature', chapter: 1, fate: 1, sure: 1, stars: 1, rarity: 'C', icon: 'hummingbird',
    text: '[B]: Your other Chapter 1 Nature Entities gain brave this turn.', flavor: 'Bzzz! That means “go” in every garden.' },
  { id: 'SOFA-170', name: 'Mother Bloom', title: 'Keeper of the Seed Vault', type: 'Entity', domain: 'Nature', chapter: 2, fate: 2, sure: 2, stars: 1, rarity: 'SR', icon: 'spiral-bloom',
    text: 'Your Chapter 1 Entities get +1.', flavor: 'Every seed in my vault has a name. I call each one when it’s time.' },
  { id: 'SOFA-171', name: 'Scatter the Seeds', type: 'Word', domain: 'Nature', chapter: 0, echo: 1, fate: 0, sure: 0, stars: 1, rarity: 'C', icon: 'spiral-bloom',
    text: 'Remember 1 Nature Entity of Chapter 1. Echo: draw 1.', flavor: 'Throw them to the wind. The wind knows the way.' },
  // Nature: Rootwall
  { id: 'SOFA-172', shield: true, name: 'Pebble Golem', title: 'Moss-Back Guard', type: 'Entity', domain: 'Nature', chapter: 1, fate: 1, sure: 2, stars: 1, rarity: 'C', icon: 'samurai-helmet',
    text: '[B]: Gains defender.', flavor: 'It sat down on the path a thousand years ago. Nobody has asked it to move.' },
  { id: 'SOFA-173', heart: true, name: 'Barkskin Monk', title: 'Ward of the Old Ring', type: 'Entity', domain: 'Nature', chapter: 1, fate: 1, sure: 2, stars: 1, rarity: 'C', icon: 'wizard-face',
    text: 'When told: 1 of your Entities gains defender.', flavor: 'Stand like a tree. When you fall, fall like a seed.' },
  { id: 'SOFA-174', name: 'Granite Ent', title: 'Wall of the Quiet Vale', type: 'Entity', domain: 'Nature', chapter: 2, fate: 1, sure: 3, stars: 1, rarity: 'R', icon: 'lion',
    text: '[B]: Gains defender. Your other defending Entities get +1.', flavor: 'Behind me, the vale sleeps. In front of me, the wind tries.' },
  { id: 'SOFA-175', shield: true, name: 'Ironbark Shield', title: 'Ward of the Grove', type: 'Relic', domain: 'Nature', chapter: 0, fate: 0, sure: 0, stars: 1, rarity: 'C', icon: 'spiral-bloom',
    text: 'Equip to a Story: its Entity gains defender. It gets +1 while defending.', flavor: 'Cut from a tree that fell on its own, after five hundred winters.' },
  { id: 'SOFA-176', name: 'Gaia Stonecrown', title: 'Mountain That Remembers', type: 'Entity', domain: 'Nature', chapter: 3, fate: 3, sure: 3, stars: 0, rarity: 'UR', icon: 'hourglass',
    text: 'Your defender Entities get +2 while defending.', flavor: 'I have stood here since before the stars had names. I will stand here after.' },

  // ---- Tech, the fourth Domain (SOFA-177..196, Nero's pick 2026-12-21): the Night Fleet's engineers and their machines.
  // Gadget Relics instead of luck: find Relics, tuck them under your Stories, and Entities that hold one hit harder.
  // Only existing traits and marks; 3 ☾ Eclipse like every Domain. Home Scape: The Starwright Drydock (scapes.ts).
  // Chapter 1
  { id: 'SOFA-177', heart: true, name: 'Bolt Kit', title: 'Starship Apprentice', type: 'Entity', domain: 'Tech', chapter: 1, fate: 1, sure: 1, stars: 1, rarity: 'C', icon: 'hourglass', image: a177,
    text: '[B]: Remember 1 Tech Relic.', flavor: 'Hand me the spanner. No, the shiny one. No, the OTHER shiny one.' },
  { id: 'SOFA-178', shield: true, name: 'Cog Drone', title: 'Hull Mender', type: 'Entity', domain: 'Tech', chapter: 1, fate: 1, sure: 1, stars: 1, rarity: 'C', icon: 'lightning-saber', image: a178,
    text: 'Gets +1 while it holds a Relic.', flavor: 'Beep. Hull patched. Beep. Captain patched. Beep. Please stop leaning on me.' },
  { id: 'SOFA-182', heart: true, name: 'Rivet Twins', title: 'Dockyard Welders', type: 'Entity', domain: 'Tech', chapter: 1, fate: 1, sure: 1, stars: 1, rarity: 'C', icon: 'sing', image: a182,
    text: '[B]: Gains brave.', flavor: '“Weld it!” “Already welded.” “Weld it again, for luck.”' },
  { id: 'SOFA-183', surge: true, name: 'Spark Courier', title: 'Hover-Bike Runner', type: 'Entity', domain: 'Tech', chapter: 1, fate: 2, sure: 1, stars: 1, rarity: 'C', icon: 'falling-star', image: a183,
    text: '[B]: Draw 1, then forget 1 card.', flavor: 'Every letter on time. Every rule of the road, eventually.' },
  { id: 'SOFA-184', eclipse: true, name: 'Lens Owl', title: 'Scope Familiar', type: 'Entity', domain: 'Tech', chapter: 1, fate: 1, sure: 2, stars: 1, rarity: 'C', icon: 'raven', image: a184,
    text: '[B]: Look at the top 3 cards of your Memories. Put any of them on the bottom.', flavor: 'Two lenses, ten thousand stars, one very patient bird.' },
  { id: 'SOFA-185', heart: true, name: 'Pocket Mech', title: 'Toy Guardian', type: 'Entity', domain: 'Tech', chapter: 1, fate: 1, sure: 2, stars: 1, rarity: 'C', icon: 'samurai-helmet', image: a185,
    text: '[B]: Gains defender.', flavor: 'Small. Brass. Absolutely certain it is a knight.' },
  { id: 'SOFA-186', shield: true, name: 'Scrap Fox', title: 'Junkyard Tinkerer', type: 'Entity', domain: 'Tech', chapter: 1, fate: 1, sure: 1, stars: 2, rarity: 'C', icon: 'hound', image: a186,
    text: '[B]: Remember 1 Relic from your Reverie.', flavor: 'Nothing is broken. It’s just waiting for the right pair of hands.' },
  // Chapter 2
  { id: 'SOFA-179', surge: true, name: 'Hana Tetsuya', title: 'Chief Engineer of the Night Fleet', type: 'Entity', domain: 'Tech', chapter: 2, fate: 2, sure: 2, stars: 1, rarity: 'SR', icon: 'wizard-face', image: a179,
    text: 'Your other Entities that hold a Relic get +1.', flavor: 'Luck gets a ship off the ground. Good engineering brings it home.' },
  { id: 'SOFA-187', shield: true, name: 'Gearheart Paladin', title: 'Knight of the Drydock', type: 'Entity', domain: 'Tech', chapter: 2, fate: 1, sure: 2, stars: 1, rarity: 'R', icon: 'samurai-helmet', image: a187,
    text: '[B]: Gains defender. Gets +1 while it holds a Relic.', flavor: 'My heart was built in a workshop. It beats exactly as hard as yours.' },
  { id: 'SOFA-188', name: 'Professor Quill', title: 'Star-Chart Artificer', type: 'Entity', domain: 'Tech', chapter: 2, fate: 2, sure: 2, stars: 1, rarity: 'R', icon: 'musical-score', image: a188,
    text: '[B]: Remember 1 Tech Word or Tech Relic.', flavor: 'Every invention starts as a star chart nobody else could read.' },
  { id: 'SOFA-189', eclipse: true, name: 'Nova Sentinel', title: 'Orbital Guard Drone', type: 'Entity', domain: 'Tech', chapter: 2, fate: 2, sure: 2, stars: 1, rarity: 'SR', icon: 'moon', image: a189,
    text: '[B]: Gains brave and charming.', flavor: 'It watches the convoy the way a lighthouse watches the sea.' },
  { id: 'SOFA-190', name: 'Iris Kurokane', title: 'Drone Conductor', type: 'Entity', domain: 'Tech', chapter: 2, fate: 2, sure: 2, stars: 1, rarity: 'SR', icon: 'lyre', image: a190,
    text: 'Your Chapter 1 Tech Entities get +1.', flavor: 'A swarm is just an orchestra that hasn’t met its conductor.' },
  // Chapter 3
  { id: 'SOFA-191', name: 'Vega Steelwing', title: 'Admiral of the Drydock', type: 'Entity', domain: 'Tech', chapter: 3, fate: 3, sure: 3, stars: 0, rarity: 'UR', icon: 'polar-star', image: a191,
    text: '[B]: Remember 1 Tech Relic. While imagined: your Entities that hold a Relic get +1.', flavor: 'I build ships so that people can go and find each other. That was always the point.' },
  // Words
  { id: 'SOFA-181', heart: true, whisper: true, name: 'Overclock', type: 'Word', domain: 'Tech', chapter: 0, echo: 1, fate: 0, sure: 0, stars: 1, rarity: 'C', icon: 'lightning-saber', image: a181,
    text: 'Whisper. 1 of your Entities gets +1 this turn. During a fight: your Entity gets +1, or +2 if it holds a Relic.', flavor: 'Every gauge in the red. Every light on the console singing.' },
  { id: 'SOFA-192', surge: true, name: 'Blueprint Recall', type: 'Word', domain: 'Tech', chapter: 0, echo: 1, fate: 0, sure: 0, stars: 1, rarity: 'C', icon: 'musical-score', image: a192,
    text: 'Remember 1 Tech Relic. Echo: draw 1.', flavor: 'You don’t lose an invention. You just forget which notebook it’s in.' },
  { id: 'SOFA-193', heart: true, name: 'Emergency Repair', type: 'Word', domain: 'Tech', chapter: 0, echo: 2, fate: 0, sure: 0, stars: 1, rarity: 'C', icon: 'hourglass', image: a193,
    text: 'Draw 1. Your Entities that hold a Relic get +1 this turn.', flavor: 'Hull breach on deck three! ...Fixed. Next?' },
  // Relics
  { id: 'SOFA-180', name: 'Starforged Gauntlet', title: 'Engine of the Night Fleet', type: 'Relic', domain: 'Tech', chapter: 0, fate: 0, sure: 0, stars: 1, rarity: 'C', icon: 'lightning-saber', image: a180,
    text: 'Equip to a Story: its Entity gets +1.', flavor: 'Built from a fallen star’s core. It still hums when you’re brave.' },
  { id: 'SOFA-194', surge: true, name: 'Jet Boots', title: 'Comet Striders', type: 'Relic', domain: 'Tech', chapter: 0, fate: 0, sure: 0, stars: 1, rarity: 'C', icon: 'falling-star', image: a194,
    text: 'Equip to a Story: its Entity gains brave.', flavor: 'Step one: put them on. Step two: there is no step two, you’re already there.' },
  { id: 'SOFA-195', eclipse: true, name: 'Mirror Plating', title: 'Reflective Hull', type: 'Relic', domain: 'Tech', chapter: 0, fate: 0, sure: 0, stars: 1, rarity: 'C', icon: 'moon', image: a195,
    text: 'Equip to a Story: its Entity gains defender.', flavor: 'The enemy aims at the ship and sees only the sky.' },
  { id: 'SOFA-196', shield: true, name: 'Pocket Telescope', title: 'Navigator’s Spyglass', type: 'Relic', domain: 'Tech', chapter: 0, fate: 0, sure: 0, stars: 2, rarity: 'C', icon: 'polar-star', image: a196,
    text: 'Equip to a Story: its Entity gains inspiring.', flavor: 'Look far enough and every stranger becomes someone you’re on your way to meet.' },
]

export const CARD_BY_ID: Record<string, Card> = Object.fromEntries(CARDS.map((c) => [c.id, c]))

export function cardName(c: Card) {
  return c.title ? `${c.name}, ${c.title}` : c.name
}

const repeat = (id: string, n: number) => Array.from({ length: n }, () => id)

/** Starter decks (rulebook §10): 20 main cards with 5 Heart marks + a 10-card Subconscious, at most 2 copies across both. */
export const STARTER_DECKS: Record<string, { name: string; cards: string[]; subconscious?: string[] }> = {
  music: {
    name: 'Music',
    cards: [
      // Chapter 1 (8)
      ...repeat('SOFA-001', 2), ...repeat('SOFA-002', 2), ...repeat('SOFA-003', 1), ...repeat('SOFA-004', 2), ...repeat('SOFA-005', 1),
      // Chapter 2 (7) and 3 (1)
      ...repeat('SOFA-010', 2), ...repeat('SOFA-011', 1), ...repeat('SOFA-012', 1), ...repeat('SOFA-019', 1), ...repeat('SOFA-008', 1), ...repeat('SOFA-007', 1),
      ...repeat('SOFA-096', 1),
      // Words (4)
      ...repeat('SOFA-041', 1), ...repeat('SOFA-042', 1), ...repeat('SOFA-044', 1), ...repeat('SOFA-045', 1),
    ],
    subconscious: ['SOFA-003', 'SOFA-005', 'SOFA-006', 'SOFA-009', 'SOFA-014', 'SOFA-017', 'SOFA-018', 'SOFA-020', 'SOFA-042', 'SOFA-044'],
  },
  fate: {
    name: 'Fate',
    cards: [
      // Chapter 1 (8)
      ...repeat('SOFA-021', 1), ...repeat('SOFA-022', 2), ...repeat('SOFA-023', 2), ...repeat('SOFA-024', 1), ...repeat('SOFA-025', 2),
      // Chapter 2 (6) and 3 (1)
      ...repeat('SOFA-026', 1), ...repeat('SOFA-027', 1), ...repeat('SOFA-028', 1), ...repeat('SOFA-029', 1), ...repeat('SOFA-030', 2),
      ...repeat('SOFA-097', 1),
      // Words (3) and Relics (2)
      ...repeat('SOFA-046', 1), ...repeat('SOFA-049', 1), ...repeat('SOFA-050', 1),
      ...repeat('SOFA-056', 1), ...repeat('SOFA-058', 1),
    ],
    subconscious: ['SOFA-021', 'SOFA-024', 'SOFA-027', 'SOFA-029', 'SOFA-047', 'SOFA-047', 'SOFA-049', 'SOFA-056', 'SOFA-058', 'SOFA-060'],
  },
  nature: {
    name: 'Nature',
    cards: [
      // Chapter 1 (8)
      ...repeat('SOFA-101', 2), ...repeat('SOFA-102', 1), ...repeat('SOFA-103', 2), ...repeat('SOFA-104', 1), ...repeat('SOFA-105', 1),
      // Chapter 2 (6) and 3 (1)
      ...repeat('SOFA-106', 2), ...repeat('SOFA-107', 1), ...repeat('SOFA-108', 1), ...repeat('SOFA-109', 1), ...repeat('SOFA-110', 1),
      ...repeat('SOFA-112', 1),
      // Words (3) and Relics (2)
      ...repeat('SOFA-115', 2), ...repeat('SOFA-116', 1),
      ...repeat('SOFA-117', 1), ...repeat('SOFA-118', 1), ...repeat('SOFA-139', 1),
    ],
    subconscious: ['SOFA-104', 'SOFA-105', 'SOFA-107', 'SOFA-108', 'SOFA-109', 'SOFA-110', 'SOFA-111', 'SOFA-113', 'SOFA-113', 'SOFA-118'],
  },
  // ---- Launch decks (2026-12-06): a second preconstructed deck per Domain, with its own plan, built from the launch wave ----
  tech: {
    name: 'Tech',
    // Tech starter (2026-12-21): Bolt Kit, Professor Quill, Blueprint Recall and Vega find Relics; Cog Drone, Gearheart Paladin,
    // Hana Tetsuya and Vega make Entities that hold one hit harder; Iris Kurokane leads the Chapter 1 crew; Overclock wins the fight.
    cards: [
      // Chapter 1 (8)
      ...repeat('SOFA-177', 2), ...repeat('SOFA-178', 2), ...repeat('SOFA-182', 1), ...repeat('SOFA-183', 1), ...repeat('SOFA-185', 1), ...repeat('SOFA-186', 1),
      // Chapter 2 (6)
      ...repeat('SOFA-179', 1), ...repeat('SOFA-187', 1), ...repeat('SOFA-188', 2), ...repeat('SOFA-189', 1), ...repeat('SOFA-190', 1),
      // Chapter 3 (1)
      ...repeat('SOFA-191', 1),
      // Relics (3) and Words (2)
      ...repeat('SOFA-180', 2), ...repeat('SOFA-194', 1), ...repeat('SOFA-181', 1), ...repeat('SOFA-192', 1),
    ],
    subconscious: ['SOFA-184', 'SOFA-184', 'SOFA-182', 'SOFA-183', 'SOFA-185', 'SOFA-187', 'SOFA-179', 'SOFA-193', 'SOFA-195', 'SOFA-196'],
  },
  'music-encore': {
    name: 'Music: Encore',
    // Relics and brave: Pocket Piper finds a Relic, Axel Ironheart plays his Metal Saxophone, Rhythmic Inferno and Pyroblast pay off brave.
    cards: [
      // Chapter 1 (8)
      ...repeat('SOFA-001', 2), ...repeat('SOFA-135', 2), ...repeat('SOFA-136', 2), ...repeat('SOFA-002', 1), ...repeat('SOFA-005', 1),
      // Chapter 2 (6) and 3 (1)
      ...repeat('SOFA-015', 2), ...repeat('SOFA-011', 1), ...repeat('SOFA-137', 1), ...repeat('SOFA-010', 1), ...repeat('SOFA-019', 1),
      ...repeat('SOFA-096', 1),
      // Relics (3) and Words (2)
      ...repeat('SOFA-132', 2), ...repeat('SOFA-133', 1),
      ...repeat('SOFA-138', 1), ...repeat('SOFA-041', 1),
    ],
    subconscious: ['SOFA-003', 'SOFA-005', 'SOFA-007', 'SOFA-012', 'SOFA-016', 'SOFA-133', 'SOFA-134', 'SOFA-134', 'SOFA-042', 'SOFA-044'],
  },
  'fate-night-fleet': {
    name: 'Fate: Night Fleet',
    // fated: Familiars hand out fated, Akane and Amaterasu reward it, Tsukiko and Constellation Map set up the flips.
    cards: [
      // Chapter 1 (8)
      ...repeat('SOFA-121', 2), ...repeat('SOFA-122', 2), ...repeat('SOFA-123', 1), ...repeat('SOFA-023', 2),
      // Chapter 2 (6) and 3 (1)
      ...repeat('SOFA-126', 2), ...repeat('SOFA-125', 1), ...repeat('SOFA-124', 1), ...repeat('SOFA-028', 1), ...repeat('SOFA-026', 1),
      ...repeat('SOFA-128', 1),
      // Words (3) and Relics (2)
      ...repeat('SOFA-129', 2), ...repeat('SOFA-130', 1),
      ...repeat('SOFA-056', 2), ...repeat('SOFA-163', 1),
    ],
    subconscious: ['SOFA-123', 'SOFA-131', 'SOFA-124', 'SOFA-127', 'SOFA-127', 'SOFA-030', 'SOFA-048', 'SOFA-049', 'SOFA-058', 'SOFA-059'],
  },
  'nature-evergreen': {
    name: 'Nature: Evergreen',
    // the Reverie as a second hand: Fern Listener, Old Willow Ferryman and Bloomveil bring cards back; Sporecap and Wisteria keep Stories standing.
    cards: [
      // Chapter 1 (8)
      ...repeat('SOFA-139', 2), ...repeat('SOFA-140', 1), ...repeat('SOFA-105', 2), ...repeat('SOFA-101', 1), ...repeat('SOFA-102', 1),
      // Chapter 2 (6) and 3 (1)
      ...repeat('SOFA-141', 2), ...repeat('SOFA-107', 1), ...repeat('SOFA-106', 2),
      ...repeat('SOFA-112', 1),
      // Words (3) and Relics (2)
      ...repeat('SOFA-115', 1), ...repeat('SOFA-145', 1),
      ...repeat('SOFA-117', 1), ...repeat('SOFA-172', 1), ...repeat('SOFA-110', 1), ...repeat('SOFA-108', 1), ...repeat('SOFA-109', 1),
    ],
    subconscious: ['SOFA-144', 'SOFA-144', 'SOFA-101', 'SOFA-102', 'SOFA-108', 'SOFA-109', 'SOFA-110', 'SOFA-113', 'SOFA-116', 'SOFA-146'],
  },
  // ---- Archetype wave decks (2026-12-07): two test decks per Domain ----
  'music-duets': {
    name: 'Music: Starport Duets',
    // pairs: Lumi & Lark, Vela Duo, Volt Strummer and Second Voice grow when two Music Entities share the table; Orion Brass makes them brave.
    cards: [
      ...repeat('SOFA-147', 2), ...repeat('SOFA-136', 2), ...repeat('SOFA-148', 2), ...repeat('SOFA-135', 1), ...repeat('SOFA-001', 1),
      ...repeat('SOFA-149', 1), ...repeat('SOFA-150', 1), ...repeat('SOFA-012', 1), ...repeat('SOFA-011', 1), ...repeat('SOFA-007', 1),
      ...repeat('SOFA-096', 1),
      ...repeat('SOFA-151', 2), ...repeat('SOFA-132', 1), ...repeat('SOFA-133', 1), ...repeat('SOFA-134', 1), ...repeat('SOFA-008', 1),
    ],
    subconscious: ['SOFA-004', 'SOFA-002', 'SOFA-150', 'SOFA-018', 'SOFA-016', 'SOFA-010', 'SOFA-041', 'SOFA-044', 'SOFA-138', 'SOFA-134'],
  },
  'music-choir': {
    name: 'Music: Choir of the Long Night',
    // the Chant: Breezy Strings finds Words, Choir Novice and Encore Conductor grow as they land, Cantor Selene and Aria refill the hand.
    cards: [
      ...repeat('SOFA-152', 2), ...repeat('SOFA-153', 2), ...repeat('SOFA-004', 2), ...repeat('SOFA-001', 1),
      ...repeat('SOFA-154', 2), ...repeat('SOFA-137', 2),
      ...repeat('SOFA-096', 1),
      ...repeat('SOFA-138', 1), ...repeat('SOFA-155', 1), ...repeat('SOFA-044', 2), ...repeat('SOFA-156', 1), ...repeat('SOFA-148', 1), ...repeat('SOFA-010', 1), ...repeat('SOFA-007', 1),
    ],
    subconscious: ['SOFA-017', 'SOFA-007', 'SOFA-155', 'SOFA-156', 'SOFA-043', 'SOFA-042', 'SOFA-045', 'SOFA-003', 'SOFA-002', 'SOFA-012'],
  },
  'fate-gamblers': {
    name: 'Fate: Star Gamblers',
    // more flips: Lucky Mika, Rook Fortuna, fated and All or Nothing flip extra cards; Tarot Moth and Constellation Map stack the top.
    cards: [
      ...repeat('SOFA-157', 2), ...repeat('SOFA-158', 2), ...repeat('SOFA-159', 2), ...repeat('SOFA-122', 1),
      ...repeat('SOFA-160', 2), ...repeat('SOFA-124', 1), ...repeat('SOFA-125', 1), ...repeat('SOFA-126', 1), ...repeat('SOFA-030', 1),
      ...repeat('SOFA-128', 1),
      ...repeat('SOFA-161', 2), ...repeat('SOFA-129', 1), ...repeat('SOFA-130', 1), ...repeat('SOFA-056', 1), ...repeat('SOFA-023', 1),
    ],
    subconscious: ['SOFA-122', 'SOFA-121', 'SOFA-131', 'SOFA-127', 'SOFA-026', 'SOFA-049', 'SOFA-048', 'SOFA-059', 'SOFA-097', 'SOFA-129'],
  },
  'fate-moonless': {
    name: 'Fate: The Moonless Court',
    // starless: Gloam Page, Raiden, Kuro, Noboru and Veil of the New Moon dim the foes; Shade Vesper and Lady Nocturne beat dimmed foes.
    cards: [
      ...repeat('SOFA-162', 2), ...repeat('SOFA-163', 2), ...repeat('SOFA-022', 2), ...repeat('SOFA-023', 1),
      ...repeat('SOFA-165', 2), ...repeat('SOFA-164', 2), ...repeat('SOFA-029', 1),
      ...repeat('SOFA-128', 1),
      ...repeat('SOFA-166', 1), ...repeat('SOFA-049', 1), ...repeat('SOFA-058', 1), ...repeat('SOFA-131', 1), ...repeat('SOFA-097', 1), ...repeat('SOFA-030', 1), ...repeat('SOFA-125', 1),
    ],
    subconscious: ['SOFA-024', 'SOFA-023', 'SOFA-121', 'SOFA-131', 'SOFA-128', 'SOFA-028', 'SOFA-029', 'SOFA-057', 'SOFA-130', 'SOFA-056'],
  },
  'nature-sprouts': {
    name: 'Nature: Sprout Swarm',
    // go wide with Chapter 1: Seedling Scamp and Scatter the Seeds find more, Clover Mite and Mother Bloom pay them off, Marisol lifts the rest.
    cards: [
      ...repeat('SOFA-167', 2), ...repeat('SOFA-168', 2), ...repeat('SOFA-169', 2),
      ...repeat('SOFA-170', 2), ...repeat('SOFA-109', 2), ...repeat('SOFA-111', 1), ...repeat('SOFA-107', 1),
      ...repeat('SOFA-112', 1),
      ...repeat('SOFA-171', 2), ...repeat('SOFA-113', 1), ...repeat('SOFA-118', 1), ...repeat('SOFA-145', 1), ...repeat('SOFA-139', 1), ...repeat('SOFA-172', 1),
    ],
    subconscious: ['SOFA-101', 'SOFA-103', 'SOFA-105', 'SOFA-139', 'SOFA-140', 'SOFA-110', 'SOFA-114', 'SOFA-144', 'SOFA-118', 'SOFA-146'],
  },
  'nature-rootwall': {
    name: 'Nature: Rootwall',
    // defend and outlast: defenders everywhere, Granite Ent, Ironbark Shield and Gaia Stonecrown make defending fights hard to win.
    cards: [
      ...repeat('SOFA-172', 2), ...repeat('SOFA-173', 2), ...repeat('SOFA-103', 2), ...repeat('SOFA-139', 1), ...repeat('SOFA-105', 1),
      ...repeat('SOFA-174', 2), ...repeat('SOFA-142', 1), ...repeat('SOFA-106', 1), ...repeat('SOFA-108', 1), ...repeat('SOFA-143', 1),
      ...repeat('SOFA-176', 1),
      ...repeat('SOFA-175', 2), ...repeat('SOFA-117', 1), ...repeat('SOFA-115', 1), ...repeat('SOFA-114', 1),
    ],
    subconscious: ['SOFA-139', 'SOFA-101', 'SOFA-140', 'SOFA-141', 'SOFA-142', 'SOFA-110', 'SOFA-112', 'SOFA-116', 'SOFA-117', 'SOFA-144'],
  },
}

/** Fallback Subconscious for decks saved without one: the starter's, by the deck's main Domain. */
export const EXTRA_DECKS: Record<string, string[]> = {
  Music: STARTER_DECKS.music.subconscious!,
  Fate: STARTER_DECKS.fate.subconscious!,
  Nature: STARTER_DECKS.nature.subconscious!,
  Tech: STARTER_DECKS.tech.subconscious!,
}
export function extraDeckFor(cards: string[], subconscious?: string[]): string[] {
  if (subconscious?.length) return subconscious
  const n: Record<string, number> = {}
  for (const id of cards) { const d = CARD_BY_ID[id]?.domain; if (d) n[d] = (n[d] ?? 0) + 1 }
  const main = Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0]
  return main ? EXTRA_DECKS[main] ?? [] : []
}
