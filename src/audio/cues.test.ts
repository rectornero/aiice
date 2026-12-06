import { describe, expect, it } from 'vitest'
import { newGame, type GameState } from '../game/engine'
import { tableCues, tableMusic } from './cues'

const base = (): GameState => {
  const s = newGame({ seed: 3, decks: [[], []], names: ['A', 'B'] })
  s.active = 0
  for (const p of s.players) p.essence = 5
  return s
}
const change = (s: GameState, f: (x: GameState) => void) => { const n = structuredClone(s); f(n); return n }
const card = (id: string) => ({ uid: `u${id}`, cardId: 'SOFA-010' })

describe('table sounds', () => {
  it('stays quiet when nothing changed', () => {
    const s = base()
    expect(tableCues(s, s, 0)).toEqual([])
  })
  it('plays a draw for the viewer only, and not for setup deals', () => {
    const s = base()
    expect(tableCues(s, change(s, (x) => x.players[0].thoughts.push(card('a'))), 0)).toEqual(['card_draw'])
    expect(tableCues(s, change(s, (x) => x.players[1].thoughts.push(card('a'))), 0)).toEqual([])
    expect(tableCues(s, change(s, (x) => x.players[0].thoughts.push(card('a'), card('b'), card('c'), card('d'), card('e'))), 0)).toEqual([])
  })
  it('plays a card landing on either side', () => {
    const s = base()
    const n = change(s, (x) => x.players[1].stories.push({ id: 'st', cards: [card('a')], startedTurn: 1, movedTurn: 1, attackedTurn: 0 }))
    expect(tableCues(s, n, 0)).toContain('card_play')
  })
  it('climbs the Chant and rings the third Word when the Chant completes', () => {
    const s = change(base(), (x) => { x.players[0].chants = [card('a')] })
    expect(tableCues(s, change(s, (x) => x.players[0].chants.push(card('b'))), 0)).toEqual(['chant_2'])
    const done = change(s, (x) => { x.players[0].chants = []; x.players[0].chantedTurn = 9 })
    expect(tableCues(change(s, (x) => x.players[0].chants.push(card('b'))), done, 0)).toEqual(['chant_3'])
  })
  it('sounds a fight starting and the viewer\'s turn', () => {
    const s = base()
    const f = change(s, (x) => { x.pendingFight = { attacker: { player: 0, storyId: 'a' }, defender: { player: 1, storyId: 'b' }, modes: [null, null] } })
    expect(tableCues(s, f, 0)).toEqual(['fight'])
    expect(tableCues(s, change(s, (x) => { x.active = 1 }), 1)).toEqual(['turn'])
    expect(tableCues(s, change(s, (x) => { x.active = 1 }), 0)).toEqual([])
  })
  it('turns the music tense at one face-down Value and silent at the end', () => {
    const s = base()
    expect(tableMusic(s)).toBe('table')
    expect(tableMusic(change(s, (x) => { x.players[1].essence = 1 }))).toBe('tense')
    expect(tableMusic(change(s, (x) => { x.winner = 0 }))).toBe(null)
  })
})
