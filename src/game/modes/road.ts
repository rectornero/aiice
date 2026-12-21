// Rival Road: a single-player ladder of eight rivals, each with their own deck and a bot that gets stronger along
// the road. Beat a rival to open the next one; replay any rival you've reached, as often as you like.
// Stars: ★ win, ★★ win with 3+ Values still face down, ★★★ win without a single Value revealed.
// Nothing is bought or timed: the whole road is reachable by playing (Artache Statement of Conduct).
// Rival names and lines are drafts (Storywriting can rename them here); decks only use cards already in the app.
// Their order comes from bot-vs-bot runs (docs/game-modes.md), easiest first.

import { STARTER_DECKS } from '../cards'
import type { Opponent } from './opponents'

export interface Rival {
  id: string
  name: string
  /** short epithet under the name */
  title: string
  /** one line about them, shown on their stop */
  blurb: string
  /** what they say before the match */
  hello: string
  /** what they say when you win / when they win */
  onLose: string
  onWin: string
  domain: 'Music' | 'Fate' | 'Nature' | 'Tech' | 'Mixed'
  deckName: string
  cards: string[]
  subconscious: string[]
  opponent: Opponent
}

const rep = (id: string, n: number) => Array.from({ length: n }, () => `SOFA-${id}`)
const ids = (...xs: (string | string[])[]) => xs.flatMap((x) => (Array.isArray(x) ? x : [`SOFA-${x}`]))

export const RIVALS: Rival[] = [
  {
    id: 'mira-1', name: 'Mira', title: 'The bench-table pianist', domain: 'Music', deckName: 'First Song',
    blurb: 'Plays every Saturday at the bench table by the station. Happy to teach, happier to win.',
    hello: 'First game? I\'ll go easy. Mostly.', onLose: 'You got me! Again tomorrow?', onWin: 'Good try! Watch for my Hearts next time.',
    cards: [...STARTER_DECKS.music.cards], subconscious: [...STARTER_DECKS.music.subconscious!],
    opponent: { kind: 'mixed', skill: 0 },
  },
  {
    id: 'haru', name: 'Haru', title: 'Keeper of Familiars', domain: 'Fate', deckName: 'Familiar Parade',
    blurb: 'Carries every Familiar in a sleeve with their names written on it.',
    hello: 'My Familiars have been waiting all week for this.', onLose: 'They liked you. That\'s rare.', onWin: 'The parade goes on!',
    cards: ids(rep('021', 2), rep('022', 2), rep('023', 2), rep('024', 2), '025', '026', '027', '028', rep('030', 2), rep('046', 2), '050', '056', '060', '097'),
    subconscious: ids('025', rep('029', 2), rep('047', 2), '048', '049', '057', '058', '059'),
    opponent: { kind: 'mixed', skill: 0.15 },
  },
  {
    id: 'ume', name: 'Grandma Ume', title: 'Keeper of the card shop', domain: 'Nature', deckName: 'Rootwall',
    blurb: 'Runs the shop where everyone buys their sleeves. Her Entities don\'t move. You do.',
    hello: 'Sit, sit. Mind the roots.', onLose: 'Oh! The young ones grow so fast.', onWin: 'Patience is a Nature card too, dear.',
    cards: ids(rep('101', 2), '102', rep('103', 2), '104', rep('105', 2), rep('106', 2), '107', '108', '109', '110', '112', '113', '115', '116', rep('117', 2)),
    subconscious: ids('102', '104', '107', '108', '109', '110', rep('111', 2), '114', '118'),
    opponent: { kind: 'mixed', skill: 0.45 },
  },
  {
    id: 'daichi', name: 'Daichi', title: 'Runner with antlers', domain: 'Nature', deckName: 'Wild Run',
    blurb: 'Trains for marathons and plays like one: fast, then faster.',
    hello: 'Keep up!', onLose: 'Okay, okay. You\'re quick.', onWin: 'One more lap?',
    cards: ids(rep('101', 2), '102', rep('103', 2), rep('105', 2), rep('106', 2), rep('109', 2), '110', '111', '112', rep('113', 2), '116', '117', rep('118', 2)),
    subconscious: ids('102', rep('104', 2), rep('107', 2), rep('108', 2), '111', rep('114', 2)),
    opponent: { kind: 'mixed', skill: 0.7 },
  },
  {
    id: 'kaede', name: 'Kaede', title: 'The brave drummer', domain: 'Music', deckName: 'Brave Encore',
    blurb: 'Drums in a band that has never finished a song on time. Attacks first, asks never.',
    hello: 'Count me in: one, two, three, four!', onLose: 'Fine. Encore later.', onWin: 'That\'s how you keep the beat!',
    cards: ids(rep('001', 2), '002', rep('003', 2), '004', '005', '007', rep('010', 2), rep('011', 2), rep('012', 2), '019', rep('041', 2), '044', '045', '096'),
    subconscious: ids('002', '004', '005', '006', '008', '009', '014', '016', '017', '042'),
    opponent: { kind: 'mixed', skill: 1 },
  },
  {
    id: 'tsubasa', name: 'Tsubasa', title: 'Lord of the starless court', domain: 'Fate', deckName: 'Starless Court',
    blurb: 'Never smiles during a match. Wins a lot of them.',
    hello: 'Your stars will go out one by one.', onLose: '...Interesting.', onWin: 'Starless, as foretold.',
    cards: ids('021', rep('022', 2), '023', rep('024', 2), rep('025', 2), '026', rep('027', 2), '028', rep('029', 2), '047', rep('049', 2), '056', '058', '097'),
    subconscious: ids('021', '023', '026', rep('030', 2), rep('046', 2), rep('048', 2), '059'),
    opponent: { kind: 'mixed', skill: 1 },
  },
  {
    id: 'sei', name: 'Sei', title: 'The unreachable stranger', domain: 'Mixed', deckName: 'Unreachable',
    blurb: 'Nobody knows where Sei plays the rest of the week. Nobody has reached Sei\'s Heart yet.',
    hello: '...', onLose: 'So someone can reach me after all.', onWin: 'Not today.',
    cards: ids(rep('001', 2), '002', '003', '005', '010', '011', '012', '018', '041', '044', '096', '101', '102', '103', '109', '112', '113', '117', '118'),
    subconscious: ids('004', '014', '016', '017', '042', '104', '105', '106', '107', '114'),
    opponent: { kind: 'hard' },
  },
  {
    id: 'mira-2', name: 'Mira', title: 'All heart', domain: 'Music', deckName: 'Last Song at the Station',
    blurb: 'The bench table, one last time. This time she plays her real deck.',
    hello: 'No going easy now. I want to remember this one.', onLose: 'Thank you. I\'ll remember this game wherever I go.', onWin: 'One more? Please?',
    // hill-climbed against the three starter decks, then trimmed to the 20-star budget (docs/game-modes.md)
    cards: ids(rep('001', 2), rep('002', 2), '003', rep('004', 2), rep('006', 2), rep('009', 2), rep('010', 2), '011', '018', '019', '041', rep('044', 2), '096'),
    subconscious: ids('003', rep('005', 2), '014', '016', '017', rep('042', 2), rep('043', 2)),
    opponent: { kind: 'hard' },
  },
]

export const RIVAL_BY_ID: Record<string, Rival> = Object.fromEntries(RIVALS.map((r) => [r.id, r]))

/** ★ win, ★★ 3+ Values still face down, ★★★ no Value revealed. */
export function starsFor(valuesLeft: number, startingValues = 5): 1 | 2 | 3 {
  if (valuesLeft >= startingValues) return 3
  if (valuesLeft >= 3) return 2
  return 1
}

export interface RoadProgress {
  /** best stars per rival id (beaten rivals only) */
  stars: Record<string, number>
  /** wins and games per rival id */
  record: Record<string, { won: number; played: number }>
}

const KEY = 'cc.road.v1'

export function loadRoad(): RoadProgress {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    if (raw && typeof raw === 'object') return { stars: { ...(raw.stars ?? {}) }, record: { ...(raw.record ?? {}) } }
  } catch { /* storage blocked: progress lives for this visit only */ }
  return { stars: {}, record: {} }
}

export function saveRoad(p: RoadProgress) {
  try { localStorage.setItem(KEY, JSON.stringify(p)) } catch { /* see loadRoad */ }
}

/** Records one game; returns the new progress (doesn't save it). */
export function recordGame(p: RoadProgress, rivalId: string, won: boolean, valuesLeft: number): RoadProgress {
  const rec = p.record[rivalId] ?? { won: 0, played: 0 }
  const next: RoadProgress = { stars: { ...p.stars }, record: { ...p.record, [rivalId]: { won: rec.won + (won ? 1 : 0), played: rec.played + 1 } } }
  if (won) next.stars[rivalId] = Math.max(next.stars[rivalId] ?? 0, starsFor(valuesLeft))
  return next
}

/** A rival is open once the one before it is beaten. */
export function isOpen(p: RoadProgress, index: number): boolean {
  return index === 0 || !!p.stars[RIVALS[index - 1].id]
}

export const totalStars = (p: RoadProgress) => RIVALS.reduce((n, r) => n + (p.stars[r.id] ?? 0), 0)
