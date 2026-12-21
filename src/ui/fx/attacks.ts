// The per-card attack catalog: one hand-authored AttackFx for every card that can attack.
// Only Entities attack (engine.ts: an attack is made by a Story, and only Entities start or top Stories; Words and
// Relics never attack). Each entry fits the card's name, title, icon, Domain, Chapter and rarity.
// Colours lean on the Starchasers palette (violet-plum night, gold #E8B85A) plus the card's own element colour.
// power: 1 = Chapter 1 common, 2 = normal, 3 = Chapter 3 or UR.
// Lore rule for shouts: fights are for discovery (reaching the rival's Essence), never violence.
import { CARD_BY_ID } from '../../game/cards'
import { DOMAIN_FX, type AttackFx, type AttackMotion, type FxGlyph, type FxTexture } from './types'

const GOLD = '#E8B85A'
const PLUM = '#3a1e4a'

type Tex = FxTexture | 'domain'
function fx(motion: AttackMotion, glyph: FxGlyph, color: string, accent: string, power: 1 | 2 | 3, count: number, shout: string, texture: Tex = 'domain'): Omit<AttackFx, 'texture'> & { texture: Tex } {
  return { motion, glyph, color, accent, texture, power, count, shout }
}

const RAW: Record<string, ReturnType<typeof fx>> = {
  // ---- Music ----
  'SOFA-001': fx('projectile', 'drop', '#3fd0e0', GOLD, 1, 5, 'Tidal Rhythm!'),               // Aqua Beat, Drumming Mermaid
  'SOFA-002': fx('rain', 'spark', '#ffe27a', '#b18cff', 1, 6, 'Sparkling Scales!'),           // Sparkle Keys, Radiant Pianist
  'SOFA-003': fx('bloom', 'leaf', '#8fd16a', GOLD, 1, 4, 'Strum of the Glade!'),              // Earthy Strums, Nature-Loving Guitarist
  'SOFA-004': fx('vortex', 'note', '#9fe8ff', '#d9c8ff', 1, 5, 'Whirling Waltz!'),            // Breezy Strings, Whirling Violinist
  'SOFA-005': fx('projectile', 'feather', '#ff7a3d', GOLD, 1, 3, 'Firebird Trill!'),          // Blazing Melody, Fiery Songbird
  'SOFA-006': fx('shockwave', 'leaf', '#c08a4a', '#6fe39a', 2, 3, 'Bedrock Chord!'),          // Terra Harmonia, Earthbound Pianist
  'SOFA-007': fx('beam', 'sun', '#fff1a8', GOLD, 2, 1, 'Radiant Aria!'),                      // Luminelle, Radiant Songstress
  'SOFA-008': fx('echo', 'feather', '#7fd8ff', '#f4e9ff', 2, 3, 'Seraphic Serenade!'),        // Aqua Serenade, Seraphic Violinist
  'SOFA-009': fx('vortex', 'wave', '#a8f0d8', GOLD, 2, 6, 'Zephyr Riff!'),                    // Zephyr Melody, Whirlwind Guitarist
  'SOFA-010': fx('shockwave', 'flame', '#ff8a1f', GOLD, 2, 4, 'Inferno Beat!'),               // Pyrothump, Inferno Drummer
  'SOFA-011': fx('slash', 'flame', '#ff4d2e', GOLD, 2, 3, 'Flametongue Groove!', 'slash'),    // Rhythmic Inferno, Flametongue Bassist
  'SOFA-012': fx('bolt', 'blade', '#7ab8ff', '#fff6c8', 2, 3, 'Thunderblade Solo!'),          // Volt Strummer, Thunderblade Idol
  'SOFA-013': fx('slash', 'crescent', '#6b2fbf', GOLD, 3, 4, 'Shadow Sonata!', 'slash'),      // Dante Shadowstrike, Enigmatic Idol (UR)
  'SOFA-014': fx('rain', 'snow', '#bfe9ff', '#8fb8ff', 2, 7, 'Encore of Ice!'),               // Frost Melodist, Virtuoso of Ice
  'SOFA-015': fx('bolt', 'note', '#c0c6d6', GOLD, 2, 2, 'Iron Heart Riff!'),                  // Axel Ironheart, Metal Maestro
  'SOFA-016': fx('echo', 'note', '#5fd3a8', GOLD, 2, 3, 'Sage’s Refrain!'),                   // Melodic Sage, Li Wei Feng
  'SOFA-017': fx('bloom', 'note', '#7bd88f', '#ffe9a8', 2, 5, 'Songweave!'),                  // Enchanting Druid, Lucien Songweaver
  'SOFA-018': fx('bloom', 'petal', '#ff9ed1', '#a8f0b8', 2, 6, 'Forest Lullaby!'),            // Letitia, The Forest Sprite
  'SOFA-019': fx('pounce', 'flame', '#ffb347', '#fff1a8', 2, 3, 'Heaven’s Drumroll!'),        // Pyroblast, Heaven's Drummer
  'SOFA-020': fx('beam', 'moon', '#d9c8ff', GOLD, 3, 2, 'Moonlit Encore!'),                   // Luna Harmonia, The Lost Idol (UR)
  'SOFA-096': fx('echo', 'heart', '#c04d8f', GOLD, 3, 6, 'Keep This Song!'),                  // Camelia Nightshade, Forlorn Voice (Ch3 UR)
  'SOFA-135': fx('projectile', 'note', '#8fe3ff', GOLD, 1, 4, 'Pocket Tune!'),                // Pocket Piper, Street-Corner Flautist
  'SOFA-136': fx('pounce', 'note', '#ff9ee8', GOLD, 1, 2, 'Double Tempo!'),                   // Tempo Twins, Metronome Dancers
  'SOFA-137': fx('slash', 'note', '#9a7bff', GOLD, 2, 3, 'Baton Flourish!', 'slash'),         // Encore Conductor, Baton of the Night Stage
  'SOFA-147': fx('shockwave', 'wave', '#4fc3e8', '#ffe27a', 1, 2, 'Harbor Harmony!'),         // Lumi & Lark, Harbor Duet Singers
  'SOFA-148': fx('beam', 'note', '#2f6bff', GOLD, 1, 1, 'Cobalt Bow!'),                       // Cobalt Cellist, Dockside Accompanist
  'SOFA-149': fx('pounce', 'star', '#ffd6f5', GOLD, 2, 2, 'Starlight Twirl!'),                // Vela Duo, Twin Starlight Dancers
  'SOFA-150': fx('shockwave', 'star', '#ffcf5a', '#5ec8ff', 2, 5, 'Pier Nine Fanfare!'),      // Orion Brass, Bandleader of Pier Nine
  'SOFA-152': fx('rain', 'flame', '#ffd88a', '#fff6e0', 1, 5, 'Candlelight Hymn!'),           // Choir Novice, Candle-Bearer of the Nave
  'SOFA-153': fx('echo', 'star', '#a8c8ff', GOLD, 1, 3, 'Starsong Recital!'),                 // Hymn Keeper, Archivist of Starsongs
  'SOFA-154': fx('vortex', 'moon', '#b9a6ff', GOLD, 2, 5, 'Orbit Canticle!'),                 // Cantor Selene, Voice of the Orbit Chapel

  // ---- Fate ----
  'SOFA-021': fx('projectile', 'card', '#b18cff', GOLD, 1, 3, 'Card Trick!'),                 // Familiar Hiroshi, Enigmatic Cat Magician
  'SOFA-022': fx('pounce', 'claw', '#6a2c91', '#ff6a3d', 1, 3, 'Shadow Fetch!'),              // Familiar Kuro, Infernal Devil Hound
  'SOFA-023': fx('rain', 'star', '#7aa8ff', GOLD, 1, 7, 'Star Dragon Shower!'),               // Familiar Ryuji, Celestial Star Dragon
  'SOFA-024': fx('bolt', 'feather', '#a98bff', GOLD, 1, 3, 'Thunder Wing!'),                  // Familiar Raiden, Thundering Tower Raven
  'SOFA-025': fx('shockwave', 'sun', '#f0c060', PLUM, 1, 3, 'Emperor’s Roar!'),               // Familiar Takeshi, Majestic Emperor Lion
  'SOFA-026': fx('vortex', 'card', '#9b6bff', GOLD, 2, 6, 'Grand Arcana!'),                   // Kazuki Amagiri, Magister Magician
  'SOFA-027': fx('bolt', 'eye', '#7a2ea0', '#ff5470', 2, 2, 'Devil’s Gaze!'),                 // Kurogane Ikazuchi, Devil's Adept
  'SOFA-028': fx('beam', 'star', '#fff3c4', '#b18cff', 2, 1, 'Starblessing!'),                // Hikari Mizuki, Blessed by the Star
  'SOFA-029': fx('slash', 'blade', '#c9a0ff', GOLD, 2, 2, 'Tower’s Edge!', 'slash'),          // Noboru Amano, Fallen Tower Samurai
  'SOFA-030': fx('slash', 'sun', '#E8B85A', '#7a3bd1', 2, 3, 'Imperial Iaido!', 'slash'),     // Seiji Tenno, The Samurai Emperor
  'SOFA-097': fx('vortex', 'eye', '#e0c8ff', GOLD, 3, 8, 'The Hour of Fate!'),                // Prima, Keeper of Fate (Ch3 UR)
  'SOFA-121': fx('projectile', 'feather', '#9fd0ff', GOLD, 1, 4, 'Starling Post!'),           // Familiar Sora, Starling Courier
  'SOFA-122': fx('pounce', 'spark', '#ff9f5a', '#fff1a8', 1, 8, 'Nine-Tail Fortune!'),        // Familiar Kitsu, Nine-Tail Fortune Fox
  'SOFA-123': fx('projectile', 'star', '#5fd0c8', GOLD, 1, 2, 'Comet Shell Roll!'),           // Familiar Hoshi, Comet-Shell Tortoise
  'SOFA-124': fx('bloom', 'star', '#8fa8ff', GOLD, 2, 7, 'Charted Destiny!'),                 // Tsukiko Hoshimura, Star-Chart Reader
  'SOFA-125': fx('echo', 'blade', '#d8e0ff', '#b18cff', 2, 3, 'Mirror Riposte!'),             // Ren Kagami, Mirror Duelist
  'SOFA-126': fx('beam', 'crescent', '#ff6f91', GOLD, 2, 3, 'Broadside of Stars!'),           // Akane Hoshizora, Captain of the Night Fleet
  'SOFA-127': fx('bloom', 'eye', '#f2a0c8', GOLD, 2, 5, 'Oracle’s Vision!'),                  // Yumi Kanade, Shrine Oracle
  'SOFA-128': fx('beam', 'sun', '#ffd36e', '#b18cff', 3, 3, 'Star Road Dawn!'),               // Amaterasu Hoshino, Empress of the Star Road (Ch3 UR)
  'SOFA-131': fx('vortex', 'feather', '#8f86a8', '#d9c8ff', 1, 5, 'Smoke Owl Swirl!'),       // Familiar Moku, Smoke Owl Scout
  'SOFA-157': fx('rain', 'card', '#ffb86b', '#b18cff', 1, 6, 'Lucky Draw!'),                  // Lucky Mika, Comet-Tail Chancer
  'SOFA-158': fx('echo', 'card', '#c8a8ff', GOLD, 1, 3, 'Tarot Flutter!'),                    // Tarot Moth, Fortune Wing
  'SOFA-159': fx('pounce', 'star', '#ff4f5a', GOLD, 1, 2, 'Red Comet Charge!'),               // Wager Knight, Rider of the Red Comet
  'SOFA-160': fx('shockwave', 'key', '#ffd98a', '#9b6bff', 2, 4, 'Wheel of Wishes!'),         // Rook Fortuna, Keeper of the Wishing Wheel
  'SOFA-162': fx('slash', 'crescent', '#4b3a8c', GOLD, 1, 2, 'Moonless Herald!', 'slash'),    // Gloam Page, Herald of the Moonless Court
  'SOFA-163': fx('rain', 'spark', '#5a3d7c', GOLD, 1, 6, 'Hush of the Lamp!'),                // Shade Vesper, Lamp-Snuffer
  'SOFA-164': fx('bloom', 'crescent', '#2a1d5e', GOLD, 2, 6, 'Unlit Constellation!'),         // Duke Umbra, Keeper of Unlit Stars
  'SOFA-165': fx('echo', 'moon', '#9a6bd8', '#f4e9ff', 2, 4, 'Regent of Night!'),             // Lady Nocturne, Regent of the Moonless Court

  // ---- Nature ----
  'SOFA-101': fx('beam', 'spark', '#c8f56a', GOLD, 1, 1, 'Firefly Lanterns!'),                // Moss Lantern, Firefly Keeper
  'SOFA-102': fx('pounce', 'claw', '#d97a3a', '#6fe39a', 1, 2, 'Thornbrush Trick!'),          // Briar Fox, Thornbrush Trickster
  'SOFA-103': fx('projectile', 'leaf', '#a8763e', '#8fd16a', 1, 2, 'Acorn Toss!'),            // Acorn Sentinel, Seedling Guard
  'SOFA-104': fx('bolt', 'drop', '#5fc8b0', '#d9f6ff', 1, 3, 'Frog-Song Storm!'),             // Rain Caller, Frog-Song Shaman
  'SOFA-105': fx('bloom', 'leaf', '#4fbf6a', GOLD, 1, 4, 'Rootsong Whisper!'),                // Fern Listener, Voice Under the Roots
  'SOFA-106': fx('slash', 'claw', '#4a7a3a', GOLD, 2, 3, 'Briar Gate Sweep!', 'slash'),       // Thornwood Warden, Elder of the Briar Gate
  'SOFA-107': fx('bloom', 'petal', '#ffb3d9', '#6fe39a', 2, 7, 'Returning Spring!'),          // Bloomveil, Dryad of Returning Spring
  'SOFA-108': fx('pounce', 'leaf', '#e08a3a', GOLD, 2, 5, 'Autumn Bound!'),                   // Autumn Stag, Crown of Falling Leaves
  'SOFA-109': fx('shockwave', 'wave', '#3fbfa0', GOLD, 2, 3, 'Mangrove Tide!'),               // Marisol Tidegrove, Siren of the Mangroves
  'SOFA-110': fx('echo', 'leaf', '#8a6a3a', '#c8f56a', 2, 4, 'Rings of Years!'),              // Hollowoak, Keeper of Rings
  'SOFA-111': fx('vortex', 'flame', '#ff9a4a', '#ffe9a8', 2, 6, 'Ember Waltz!'),              // Ember Moth Queen, Lantern of the Ash Wood
  'SOFA-112': fx('bloom', 'heart', '#6fe39a', GOLD, 3, 8, 'Heart of the Forest!'),            // Sylvara, Heart of the Old Forest (Ch3 UR)
  'SOFA-139': fx('slash', 'blade', '#7a9a4a', '#e0c080', 1, 4, 'Quill Flurry!', 'slash'),     // Bramble Hedgehog, Quill of the Mossway
  'SOFA-140': fx('projectile', 'drop', '#7fd6ff', '#6fe39a', 1, 3, 'Puddle Splash!'),         // Puddle Sprite, Rain-Barrel Wisp
  'SOFA-141': fx('echo', 'wave', '#7aa88a', '#d9f6ff', 2, 3, 'Quiet Ford Crossing!'),         // Old Willow Ferryman, Keeper of the Quiet Ford
  'SOFA-142': fx('rain', 'snow', '#d8c8a0', '#a8f0b8', 2, 8, 'Spore Drift!'),                 // Sporecap Elder, Voice of the Mycelium
  'SOFA-143': fx('rain', 'petal', '#b99cff', '#6fe39a', 2, 7, 'Wisteria Cascade!'),           // Wisteria, Duchess of the Canopy
  'SOFA-167': fx('projectile', 'star', '#9be86a', '#a8e0ff', 1, 3, 'Sky Garden Seed!'),       // Seedling Scamp, Sprout of the Sky Garden
  'SOFA-168': fx('bolt', 'leaf', '#4fe36a', GOLD, 1, 2, 'Four-Leaf Dash!'),                   // Clover Mite, Lucky Leaf Runner
  'SOFA-169': fx('vortex', 'note', '#ffe066', '#6fe39a', 1, 6, 'Pollen Hum!'),                // Pollen Chorus, Bee-Wing Choir
  'SOFA-170': fx('beam', 'sun', '#a8e85a', GOLD, 2, 2, 'Seed Vault Sunrise!'),                // Mother Bloom, Keeper of the Seed Vault
  'SOFA-172': fx('pounce', 'leaf', '#8a9a7a', '#6fe39a', 1, 2, 'Moss-Back Bump!'),            // Pebble Golem, Moss-Back Guard
  'SOFA-173': fx('slash', 'leaf', '#a0743a', GOLD, 1, 2, 'Old Ring Palm!', 'slash'),          // Barkskin Monk, Ward of the Old Ring
  'SOFA-174': fx('shockwave', 'leaf', '#7a8a6a', GOLD, 2, 3, 'Quiet Vale Stomp!'),            // Granite Ent, Wall of the Quiet Vale
  'SOFA-176': fx('shockwave', 'heart', '#9a8a6a', GOLD, 3, 6, 'The Mountain Remembers'),     // Gaia Stonecrown, Mountain That Remembers (Ch3 UR)
}

function resolve(id: string, e: ReturnType<typeof fx>): AttackFx {
  const domain = CARD_BY_ID[id]?.domain ?? 'Music'
  return { ...e, texture: e.texture === 'domain' ? DOMAIN_FX[domain].texture : e.texture }
}

/** One AttackFx per card that can attack (every Entity), keyed by card id. */
export const ATTACK_FX: Record<string, AttackFx> = Object.fromEntries(Object.entries(RAW).map(([id, e]) => [id, resolve(id, e)]))

const FALLBACK_MOTIONS: AttackMotion[] = ['projectile', 'shockwave', 'beam', 'rain', 'vortex', 'bloom', 'echo', 'pounce', 'slash', 'bolt']
const FALLBACK_GLYPHS: Record<string, FxGlyph[]> = {
  Music: ['note', 'star', 'wave', 'spark'],
  Fate: ['star', 'crescent', 'card', 'eye'],
  Nature: ['leaf', 'petal', 'drop', 'spark'],
}

/** The attack effect for a card: its catalog entry, or (future cards) a stable domain-based default. */
export function attackFxFor(cardId: string): AttackFx {
  const known = ATTACK_FX[cardId]
  if (known) return known
  const c = CARD_BY_ID[cardId]
  const domain = c?.domain ?? 'Music'
  const d = DOMAIN_FX[domain]
  let h = 0
  for (const ch of cardId) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  const glyphs = FALLBACK_GLYPHS[domain] ?? FALLBACK_GLYPHS.Music
  const power: 1 | 2 | 3 = !c ? 2 : c.chapter >= 3 || c.rarity === 'UR' ? 3 : c.chapter <= 1 ? 1 : 2
  const motion = FALLBACK_MOTIONS[h % FALLBACK_MOTIONS.length]
  const name = c ? `${c.name}!` : 'I Dream your Value!'
  return {
    motion,
    glyph: glyphs[(h >>> 4) % glyphs.length],
    color: d.color,
    accent: d.accent,
    texture: motion === 'slash' ? 'slash' : d.texture,
    power,
    count: 3,
    shout: name.length <= 24 ? name : 'I Dream your Value!',
  }
}
