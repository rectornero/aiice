import { describe, expect, it } from 'vitest'
import { CARDS } from '../../game/cards'
import { ATTACK_FX, attackFxFor } from './attacks'
import type { AttackMotion, FxGlyph, FxTexture } from './types'

const MOTIONS: AttackMotion[] = ['slash', 'beam', 'projectile', 'shockwave', 'pounce', 'rain', 'vortex', 'bolt', 'bloom', 'echo']
const GLYPHS: FxGlyph[] = ['note', 'star', 'crescent', 'heart', 'feather', 'petal', 'leaf', 'flame', 'snow', 'drop',
  'spark', 'card', 'eye', 'key', 'moon', 'sun', 'wave', 'claw', 'blade', 'none']
const TEXTURES: FxTexture[] = ['burst-music', 'burst-fate', 'burst-nature', 'slash', 'direct-strike', 'none']
// Lore rule: fights are for discovery (reaching the rival's Essence), not violence.
const BANNED = ['kill', 'blood', 'bleed', 'wound', 'destroy', 'damage', 'death', 'dead', 'die', 'murder', 'slay', 'stab',
  'hurt', 'pain', 'gore', 'crush', 'smash', 'execute', 'annihilat', 'war', 'massacre', 'maim', 'scar']

const attackers = CARDS.filter((c) => c.type === 'Entity')
const entries = Object.entries(ATTACK_FX)

describe('attack FX catalog', () => {
  it('has an entry for every card that can attack, and only for them', () => {
    expect(attackers.length).toBeGreaterThan(0)
    for (const c of attackers) expect(ATTACK_FX[c.id], c.id).toBeDefined()
    const ids = new Set(attackers.map((c) => c.id))
    for (const [id] of entries) expect(ids.has(id), `${id} is not an Entity`).toBe(true)
  })

  it('every entry is valid against the type unions', () => {
    for (const [id, f] of entries) {
      expect(MOTIONS, id).toContain(f.motion)
      expect(GLYPHS, id).toContain(f.glyph)
      expect(TEXTURES, id).toContain(f.texture)
      expect([1, 2, 3], id).toContain(f.power)
      expect(Number.isInteger(f.count) && f.count >= 1 && f.count <= 8, id).toBe(true)
      expect(f.color, id).toMatch(/^#[0-9a-fA-F]{6}$/)
      expect(f.accent, id).toMatch(/^#[0-9a-fA-F]{6}$/)
    }
  })

  it('power follows Chapter and rarity', () => {
    for (const c of attackers) {
      const want = c.chapter >= 3 || c.rarity === 'UR' ? 3 : c.chapter === 1 && c.rarity === 'C' ? 1 : 2
      expect(ATTACK_FX[c.id].power, c.id).toBe(want)
    }
  })

  it('shouts are short and free of violent words', () => {
    for (const [id, f] of entries) {
      expect(f.shout.length, id).toBeGreaterThan(0)
      expect(f.shout.length, `${id} "${f.shout}"`).toBeLessThanOrEqual(24)
      const words = f.shout.toLowerCase().split(/[^a-z]+/)
      for (const b of BANNED) expect(words.some((w) => w.startsWith(b)), `${id} "${f.shout}" has "${b}"`).toBe(false)
    }
    expect(new Set(entries.map(([, f]) => f.shout)).size).toBe(entries.length)
  })

  it('every card has a unique motion + glyph + colour', () => {
    const keys = entries.map(([, f]) => `${f.motion}|${f.glyph}|${f.color.toLowerCase()}`)
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('uses every motion at least 5 times overall and in every domain', () => {
    const total: Record<string, number> = {}
    for (const [, f] of entries) total[f.motion] = (total[f.motion] ?? 0) + 1
    for (const m of MOTIONS) expect(total[m] ?? 0, m).toBeGreaterThanOrEqual(5)
    for (const domain of ['Music', 'Fate', 'Nature'] as const) {
      const used = new Set(attackers.filter((c) => c.domain === domain).map((c) => ATTACK_FX[c.id].motion))
      expect(used.size, domain).toBe(MOTIONS.length)
    }
  })

  it('attackFxFor returns catalog entries and a valid fallback for unknown ids', () => {
    expect(attackFxFor('SOFA-010')).toBe(ATTACK_FX['SOFA-010'])
    const f = attackFxFor('FUTURE-999')
    expect(MOTIONS).toContain(f.motion)
    expect(GLYPHS).toContain(f.glyph)
    expect(f.shout.length).toBeLessThanOrEqual(24)
    expect(attackFxFor('FUTURE-999')).toEqual(f)
  })
})
