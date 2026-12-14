import { describe, expect, it } from 'vitest'
import { whoMustAct } from './driver'
import { reduce, top, type Action, type GameState } from './engine'
import { coachFor, LESSONS, RIVAL_ATTACKS_FROM, TUTORIAL_SEAT, tutorialBot, tutorialState } from './tutorial'

const ME = TUTORIAL_SEAT

function act(s: GameState, a: Action): GameState {
  const next = reduce(s, a)
  expect(next, JSON.stringify(a)).not.toBe(s)
  return next
}

/** Lets the Rival bot act until it's the player's move again. */
function rivalPlays(s: GameState): GameState {
  for (let i = 0; i < 200; i++) {
    const p = whoMustAct(s)
    if (p === null || p === ME) return s
    const a = tutorialBot(s, p)
    expect(a).not.toBeNull()
    s = act(s, a!)
  }
  throw new Error('the Rival never handed back')
}

const uidIn = (s: GameState, id: string) => s.players[ME].thoughts.find((c) => c.cardId === id)!.uid

/** Answers any choice the player's cards ask for with the first options (e.g. "1 of your Entities gains brave"). */
function answer(s: GameState): GameState {
  while (s.choices.length && s.choices[0].player === ME) {
    const ch = s.choices[0]
    s = act(s, { t: 'choose', player: ME, picks: ch.options.slice(0, Math.max(ch.min, 1)) })
  }
  return s
}

describe('tutorial match', () => {
  it('deals the fixed hands, Values and Memories, and the player goes first', () => {
    const s = tutorialState()
    expect(s.active).toBe(ME)
    expect(s.choices).toEqual([])
    const me = s.players[ME]
    expect(me.thoughts.map((c) => c.cardId)).toEqual(['SOFA-001', 'SOFA-010', 'SOFA-041', 'SOFA-001', 'SOFA-011'])
    expect(me.essence).toBe(5)
    expect(me.memories).toHaveLength(10)
    expect(me.extra).toHaveLength(10)
    expect(s.players[1].thoughts).toHaveLength(6)
    expect(s.players[1].memories).toHaveLength(9)
    expect(s.players[1].essence).toBe(5)
  })

  it('follows the lessons: a Story, a Chapter 2, a Word, then a winning flip that reaches the Essence', () => {
    let s = tutorialState()
    const read = new Set<string>()
    const coach = () => coachFor(s, read)
    expect(coach()?.id).toBe('goal')
    read.add('goal').add('values')
    expect(coach()?.id).toBe('imagine')

    s = act(s, { t: 'imagineNew', uid: uidIn(s, 'SOFA-001') })
    expect(coach()?.id).toBe('end1')
    s = act(s, { t: 'endTurn' })
    expect(coach()?.id).toBe('rival')

    s = rivalPlays(s)
    expect(s.turn).toBe(3)
    expect(s.players[ME].stories).toHaveLength(1) // the Rival didn't attack
    expect(coach()?.id).toBe('continue')

    const story = s.players[ME].stories[0]
    s = act(s, { t: 'continue', uid: uidIn(s, 'SOFA-010'), storyId: story.id })
    expect(coach()?.id).toBe('chant')
    s = answer(act(s, { t: 'chant', uid: uidIn(s, 'SOFA-041') }))
    expect(coach()?.id).toBe('tofight')

    s = act(s, { t: 'toFight' })
    expect(coach()?.id).toBe('attack')
    const foe = s.players[1].stories[0]
    expect(foe, 'the Rival imagined an Entity on its turn').toBeDefined()
    s = act(s, { t: 'attack', storyId: story.id, target: foe.id })
    expect(coach()?.id).toBe('choose')
    s = act(s, { t: 'chooseMode', player: ME, mode: 'flip' })
    s = rivalPlays(s) // the Rival defends (and may Dare)
    expect(s.pendingFight).toBeNull()
    expect(s.lastFight?.outcome).toBe('attacker')
    expect(s.players[1].lost).toBeGreaterThanOrEqual(1) // ♥ Memories that touch
    expect(coach()?.id).toBe('won')
    expect(top(s.players[ME].stories[0]).cardId).toBe('SOFA-010')
  })

  it('a sure hit wins the lesson fight too', () => {
    let s = tutorialState()
    s = act(s, { t: 'imagineNew', uid: uidIn(s, 'SOFA-001') })
    s = rivalPlays(act(s, { t: 'endTurn' }))
    const story = s.players[ME].stories[0]
    s = act(s, { t: 'continue', uid: uidIn(s, 'SOFA-010'), storyId: story.id })
    s = act(s, { t: 'toFight' })
    s = act(s, { t: 'attack', storyId: story.id, target: s.players[1].stories[0].id })
    s = rivalPlays(act(s, { t: 'chooseMode', player: ME, mode: 'sure' }))
    expect(s.lastFight?.outcome).toBe('attacker')
  })

  it('the Rival holds its attacks until turn ' + RIVAL_ATTACKS_FROM, () => {
    let s = tutorialState()
    // the player only ends turns; by turn 6 the Rival may attack
    for (let i = 0; i < 4; i++) {
      s = act(s, { t: 'endTurn' })
      s = rivalPlays(s)
      if (s.turn < RIVAL_ATTACKS_FROM) expect(s.players[ME].lost).toBe(0)
    }
  })

  it('every lesson has a title and text', () => {
    for (const l of LESSONS) expect(l.title && l.text).toBeTruthy()
  })
})
