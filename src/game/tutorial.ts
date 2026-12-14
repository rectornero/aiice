// The guided first match: a stacked deal against a gentle bot, and the coach's lessons.
// Pure data and predicates, so the lesson path can be tested through the real reducer (tutorial.test.ts).
//
// The deal: you play the Music starter deck and go first; the Rival bot plays Fate. Your hand, Values and the top
// of your Memories are fixed so the lesson always works: turn 1 starts a Story with Aqua Beat, turn 3 draws,
// continues the Story with Pyrothump (Chapter 2), chants Rhapsody of Courage (brave = a +1 bonus) and attacks.
// A flip with Pyrothump turns two ⚡ Surge cards and a ♥ Heart card, so it wins and reaches the Rival's Essence.
// The Rival never attacks before turn 6, then it plays like the easy bot.

import { botPolicyFor } from './bot'
import { STARTER_DECKS, extraDeckFor } from './cards'
import type { BotPolicy, MatchSetup } from './driver'
import { newGame, top, type CardInst, type GameState, type PlayerIdx, type PlayerState } from './engine'

export const TUTORIAL_SEAT: PlayerIdx = 0
const RIVAL: PlayerIdx = 1

/** Where each card of a 20-card main deck goes. memories: top first. */
interface Deal { values: string[]; hand: string[]; memories: string[] }

export const YOUR_DEAL: Deal = {
  values: ['SOFA-007', 'SOFA-008', 'SOFA-019', 'SOFA-045', 'SOFA-012'],
  hand: ['SOFA-001', 'SOFA-010', 'SOFA-041', 'SOFA-001', 'SOFA-011'],
  // turn 3 draws Crescendo of Chaos; Pyrothump's flip then turns Blazing Melody ⚡, Sparkle Keys ♥, Earthy Strums ⚡,
  // Breezy Strings ♥ and Breezy Strings ♥: 7 stars.
  memories: ['SOFA-044', 'SOFA-005', 'SOFA-002', 'SOFA-003', 'SOFA-004', 'SOFA-004', 'SOFA-010', 'SOFA-002', 'SOFA-042', 'SOFA-096'],
}

export const RIVAL_DEAL: Deal = {
  // the Fate cards that are hardest on a beginner (starless, can't be told, Eclipse) wait in the Rival's Values
  values: ['SOFA-022', 'SOFA-022', 'SOFA-028', 'SOFA-029', 'SOFA-024'],
  hand: ['SOFA-023', 'SOFA-023', 'SOFA-030', 'SOFA-030', 'SOFA-046', 'SOFA-056'],
  memories: ['SOFA-021', 'SOFA-025', 'SOFA-050', 'SOFA-097', 'SOFA-026', 'SOFA-027', 'SOFA-049', 'SOFA-058', 'SOFA-025'],
}

/** The Rival holds its attacks until this turn, so the lesson isn't interrupted. */
export const RIVAL_ATTACKS_FROM = 6

function deal(pl: PlayerState, d: Deal) {
  const pool: CardInst[] = [...pl.memories, ...pl.thoughts, ...pl.essenceStack.map((e) => e.c)]
  const take = (id: string) => {
    const i = pool.findIndex((c) => c.cardId === id)
    if (i < 0) throw new Error(`tutorial deal: ${id} is not in the deck`)
    return pool.splice(i, 1)[0]
  }
  pl.essenceStack = d.values.map((id) => ({ c: take(id), up: false }))
  pl.thoughts = d.hand.map(take)
  pl.memories = [...d.memories.map(take), ...pool]
  pl.essence = pl.essenceStack.length
  pl.lost = 0
}

export function tutorialState(name = 'You'): GameState {
  const music = STARTER_DECKS.music
  const fate = STARTER_DECKS.fate
  const s = newGame({
    seed: 20261206,
    decks: [music.cards, fate.cards],
    extras: [extraDeckFor(music.cards, music.subconscious), extraDeckFor(fate.cards, fate.subconscious)],
    names: [name, 'Rival'],
  })
  deal(s.players[TUTORIAL_SEAT], YOUR_DEAL)
  deal(s.players[RIVAL], RIVAL_DEAL)
  s.active = TUTORIAL_SEAT
  s.log = [`Tutorial: ${name === 'You' ? 'you go' : `${name} goes`} first (and skip${name === 'You' ? '' : 's'} the first draw). The Rival draws 6.`]
  return s
}

/** The easy bot, except that it doesn't attack before RIVAL_ATTACKS_FROM. */
export const tutorialBot: BotPolicy = (s, p) => {
  const a = botPolicyFor('easy')(s, p)
  if (a && s.turn < RIVAL_ATTACKS_FROM && (a.t === 'attack' || a.t === 'toFight')) return { t: 'endTurn' }
  return a
}

export function tutorialSetup(name?: string): MatchSetup {
  return { initial: tutorialState(name), seats: ['local', 'bot'], bot: tutorialBot }
}

// ---------- the coach ----------

/** One lesson: the coach shows it until done(s) is true (or, with no done, until the player taps Next). */
export interface Lesson {
  id: string
  title: string
  text: string
  /** CSS selectors the coach lights up on the table */
  target?: string[]
  done?: (s: GameState) => boolean
  /** the coach shows a Next button: the lesson also ends when the player taps it */
  next?: boolean
  /** only shown while this holds (e.g. "the fight dialog is open"); otherwise the coach waits quietly */
  when?: (s: GameState) => boolean
}

const me = (s: GameState) => s.players[TUTORIAL_SEAT]
const foe = (s: GameState) => s.players[RIVAL]
const myTop = (s: GameState) => me(s).stories.map((st) => top(st))
const fightDone = (s: GameState) => (!!s.lastFight && !s.pendingFight) || foe(s).lost > 0
const myTurnAgain = (s: GameState) => s.turn >= 3 && s.active === TUTORIAL_SEAT

export const LESSONS: Lesson[] = [
  {
    id: 'goal', title: 'Reach their Heart',
    text: 'This is the Rival\'s Essence: 5 face-down Values, then the Heart. Each hit that reaches the Essence reveals one Value. Hit them once more after all 5 are revealed and you reach the Heart: you win.',
    target: ['.plate.theirs .essence'],
    next: true,
  },
  {
    id: 'values', title: 'Your Essence',
    text: 'You have the same: 5 Values, set face down from the 10 cards you drew at the start (we picked them for you this time). Protect them. Each card has Fate stars ★ at its top edge: they count when you flip it in a fight.',
    target: ['.plate.mine .essence'],
    next: true,
  },
  {
    id: 'imagine', title: 'Start a Story',
    text: 'Your hand is your Thoughts. Tap Aqua Beat, then "Imagine: start a new Story". Entities fight for you. A Story starts with a Chapter 1 Entity (the number in the top-right corner).',
    target: ['.hand-slot[data-card="SOFA-001"]', '.actions .btn.primary'],
    done: (s) => me(s).stories.length > 0,
  },
  {
    id: 'end1', title: 'End your turn',
    text: 'Aqua Beat is brave until the end of your next turn: +1 when it attacks. A new Story can\'t attack on the turn it starts, so end your turn.',
    target: ['.end-turn'],
    done: (s) => s.turn >= 2,
  },
  {
    id: 'rival', title: 'The Rival plays',
    text: 'Now the Rival imagines its own Entity. Watch its side of the table.',
    done: myTurnAgain,
  },
  {
    id: 'continue', title: 'Grow the Story',
    text: 'You drew a card: you draw 1 every turn. Now tap Pyrothump and "Continue Aqua Beat\'s Story". Chapter 2 goes on top of Chapter 1 and is stronger: sure hit 3, Fate 3. Each Story moves once per turn.',
    target: ['.hand-slot[data-card="SOFA-010"]', '.actions .btn.primary'],
    done: (s) => myTop(s).some((c) => c.cardId === 'SOFA-010') || fightDone(s),
  },
  {
    id: 'chant', title: 'Sing a Word',
    text: 'Green cards are Words. Once per turn, add one to your Chant row. Tap Rhapsody of Courage and "Add to your Chant": Pyrothump gains brave, a +1 bonus when it attacks. Three Words complete the Chant.',
    target: ['.hand-slot[data-card="SOFA-041"]', '.actions .btn.green'],
    done: (s) => me(s).chantedTurn >= 3 || !me(s).thoughts.some((c) => c.cardId === 'SOFA-041') || fightDone(s),
  },
  {
    id: 'tofight', title: 'Go to the Fight step',
    text: 'Your Main step is done. Press Fight.',
    target: ['.fight-btn'],
    done: (s) => s.phase === 'fight' || !!s.pendingFight || fightDone(s),
  },
  {
    id: 'attack', title: 'Attack',
    text: 'Tap your glowing Pyrothump, then tap the Rival\'s Entity. (If the Rival has no Entity, you can attack them directly.)',
    target: ['.field.mine .story.ready', '.field.theirs .story.target', '.hintbar .btn.danger'],
    done: (s) => !!s.pendingFight || fightDone(s),
  },
  {
    id: 'choose', title: 'Sure hit or flip?',
    text: 'Sure hit is a fixed total. Flip turns cards from the top of your Memories as many as the Entity\'s Fate, and counts their ★. Your bonuses (here +1 brave) are listed above and add to either, up to +3. Try Flip: a ♥ card in a winning attack also reaches their Essence.',
    target: ['.mode-btn.flip', '.fight-bonuses'],
    when: (s) => !!s.pendingFight && !s.pendingFight.sides && s.pendingFight.attacker.player === TUTORIAL_SEAT,
    done: (s) => fightDone(s) || !!s.pendingFight?.modes[TUTORIAL_SEAT],
  },
  {
    id: 'won', title: 'What a fight does',
    text: 'The higher total wins and the loser is told: it turns face down under its Story, or leaves if it was alone. ⚡ Surge cards made you flip more, and a ♥ card let your win reach the Rival\'s Essence: one of their Values is now revealed.',
    target: ['.plate.theirs .essence'],
    when: (s) => !s.pendingFight,
    next: true,
    done: (s) => s.turn >= 4,
  },
  {
    id: 'free', title: 'Your game now',
    text: 'You know the core: Stories, the Chant, fights. End your turn and play it out. I\'ll explain new things as they show up. The ? button explains every word on the table.',
    target: ['.end-turn', '.help-btn'],
    next: true,
    done: (s) => s.turn >= 4,
  },
]

/** Short tips that show once, the first time their moment comes up, after the lessons. */
export interface Tip { id: string; title: string; text: string; target?: string[]; when: (s: GameState) => boolean }

export const TIPS: Tip[] = [
  {
    id: 'defend', title: 'You\'re defending',
    text: 'The Rival attacks. You choose too: sure hit or flip for your Entity. A sure hit wins ties against a flip.',
    when: (s) => !!s.pendingFight && !s.pendingFight.sides && s.pendingFight.defender.player === TUTORIAL_SEAT && !s.pendingFight.modes[TUTORIAL_SEAT],
  },
  {
    id: 'dare', title: 'Dare?',
    text: 'You flipped and you aren\'t winning. Dare to flip one more card. If you still don\'t win, one of your own Values is revealed. Holding costs nothing.',
    target: ['.dare-btn'],
    when: (s) => !!s.pendingFight?.sides && s.pendingFight.darer === TUTORIAL_SEAT,
  },
  {
    id: 'rival-dared', title: 'The Rival Dared',
    text: 'The Rival flipped one more card to save its fight. It didn\'t win, so it paid: one of its Values was revealed.',
    when: (s) => !!s.lastFight && (s.lastFight.defender.paid || s.lastFight.attacker.paid) === true && (s.lastFight.defender.paid ? s.lastFight.defender.player : s.lastFight.attacker.player) === RIVAL,
  },
  {
    id: 'hurt', title: 'One of your Values is revealed',
    text: 'Revealed Values stay in your Essence. Once per turn you can swap a revealed Value with a card in your Thoughts: tap the card, then "Swap with revealed Value".',
    target: ['.plate.mine .essence'],
    when: (s) => me(s).lost > 0 && s.active === TUTORIAL_SEAT && !s.pendingFight,
  },
  {
    id: 'told', title: 'A told Chapter',
    text: 'A beaten Entity is told: it turns face down under its Story (✕) and the Chapter below comes back. Beat the last face-up Entity of a Story with told Chapters and it is laid bare: that reaches the Essence too.',
    when: (s) => [...me(s).stories, ...foe(s).stories].some((st) => !!st.lost?.length),
  },
  {
    id: 'chant-full', title: 'Chant complete',
    text: 'The third Word completes the Chant: all its Words are forgotten into the Reverie (your discard pile) and the row starts over.',
    when: (s) => me(s).chants.length === 0 && me(s).discard.some((c) => c.cardId.startsWith('SOFA-04')),
  },
  {
    id: 'awake', title: 'A Scape awakens',
    text: 'At 3 revealed Values a player\'s Scape (their home card, under their name) awakens and gives a second perk. It helps whoever is behind.',
    target: ['.scape.awake'],
    when: (s) => me(s).lost >= 3 || foe(s).lost >= 3,
  },
  {
    id: 'heart', title: 'One hit from the Heart',
    text: 'A player with no face-down Value left loses to the next hit on their Essence. Defend, or go for it.',
    when: (s) => me(s).essence === 0 || foe(s).essence === 0,
  },
]

export interface CoachView { kind: 'lesson' | 'tip'; id: string; title: string; text: string; target?: string[]; next: boolean; step?: number; steps?: number }

/** What the coach shows now. read: lessons and tips the player has tapped past (or that are done). */
export function coachFor(s: GameState, read: Set<string>): CoachView | null {
  if (s.winner !== null) return null
  const i = LESSONS.findIndex((l) => !read.has(l.id) && !l.done?.(s))
  if (i >= 0) {
    const l = LESSONS[i]
    if (l.when && !l.when(s)) return null
    return { kind: 'lesson', id: l.id, title: l.title, text: l.text, target: l.target, next: !!l.next, step: i + 1, steps: LESSONS.length }
  }
  const t = TIPS.find((x) => !read.has(x.id) && x.when(s))
  return t ? { kind: 'tip', id: t.id, title: t.title, text: t.text, target: t.target, next: true } : null
}

