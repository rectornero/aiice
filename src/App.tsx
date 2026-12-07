import { useEffect, useState, type CSSProperties } from 'react'
import { sound } from './audio/sound'
import { SoundControl } from './ui/SoundControl'
import { botPolicyFor } from './game/bot'
import { hardPolicy } from './game/hardbot'
import { HARD_TABLE_BUDGET_MS } from './game/modes/opponents'
import { CARD_BY_ID, extraDeckFor } from './game/cards'
import { allDecks, validateDeck, type Deck } from './game/decks'
import type { MatchSetup, SeatKind } from './game/driver'
import { newGame } from './game/engine'
import { DeckBuilder } from './ui/DeckBuilder'
import { Game, type AfterGame } from './ui/Game'
import { Library } from './ui/Library'
import { Lobby } from './ui/Lobby'
import { ArtContext, CardView } from './ui/CardView'
import { BRAND } from './ui/brand'
import { loadAutoAdvance, saveAutoAdvance } from './ui/settings'
import { ICON_CREDITS } from './assets/icons/icons'
import { demoSetup } from './ui/demo'
import { RivalRoad } from './ui/modes/RivalRoad'
import { Draft } from './ui/modes/Draft'
import { botMatch } from './ui/modes/start'
import { loadRoad, RIVALS, totalStars } from './game/modes/road'
import { botDraft } from './game/modes/draft'
import './ui/modes/modes.css'

type Screen =
  | { kind: 'menu' }
  | { kind: 'game'; setup: MatchSetup; key: number; after?: AfterGame; back?: Screen }
  | { kind: 'road' }
  | { kind: 'draft' }
  | { kind: 'library' }
  | { kind: 'decks' }
  | { kind: 'online' }

type Level = 'easy' | 'normal' | 'hard'
const policyFor = (l: Level) => (l === 'hard' ? hardPolicy({ budgetMs: HARD_TABLE_BUDGET_MS }) : botPolicyFor(l))

/** the fan of cards behind the title */
const HERO_CARDS = ['SOFA-096', 'SOFA-013', 'SOFA-020', 'SOFA-012', 'SOFA-014'].filter((id) => CARD_BY_ID[id])

type Art = 'art' | 'icons'
const ART_KEY = 'ai-ice.si.art2'
function loadArt(): Art {
  try {
    return localStorage.getItem(ART_KEY) === 'icons' ? 'icons' : 'art'
  } catch {
    return 'art'
  }
}

export function App() {
  const [art, setArt] = useState<Art>(loadArt)
  useEffect(() => { document.title = BRAND.name }, [])
  const pickArt = (a: Art) => {
    setArt(a)
    try { localStorage.setItem(ART_KEY, a) } catch { /* per-viewer convenience only */ }
  }
  return (
    <ArtContext.Provider value={art}>
      <Screens art={art} pickArt={pickArt} />
    </ArtContext.Provider>
  )
}

function Screens({ art, pickArt }: { art: Art; pickArt: (a: Art) => void }) {
  const [autoAdvance, setAutoAdvance] = useState(loadAutoAdvance)
  const [screen, setScreen] = useState<Screen>(() => {
    const demo = typeof location !== 'undefined' ? demoSetup(location.search) : null
    return demo ? { kind: 'game', setup: demo, key: 1 } : { kind: 'menu' }
  })
  const [names, setNames] = useState<[string, string]>(['Player 1', 'Player 2'])
  const [deckIds, setDeckIds] = useState<[string, string]>(['music', 'fate'])
  const [level, setLevel] = useState<Level>('normal')
  const menu = () => setScreen({ kind: 'menu' })
  // the menu theme everywhere but the table, which picks its own music
  useEffect(() => { if (screen.kind !== 'game') sound.music('menu') }, [screen.kind])

  if (screen.kind === 'game') {
    const { after, back } = screen
    const exit = () => setScreen(back ?? { kind: 'menu' })
    return <Game key={screen.key} setup={screen.setup} onExit={exit} after={after && { ...after, done: (s) => { after.done(s); exit() } }} />
  }
  if (screen.kind === 'library') return <Library onBack={menu} />
  if (screen.kind === 'decks') return <DeckBuilder onBack={menu} />

  // Only decks that pass the deck rules can be played.
  const decks = allDecks().filter((d) => validateDeck(d.cards, d.subconscious).ok)
  const deckOf = (id: string): Deck => decks.find((d) => d.id === id) ?? decks[0]
  const playMode = (back: Screen) => (setup: MatchSetup, after: AfterGame) => setScreen({ kind: 'game', setup, after, back, key: Date.now() })
  if (screen.kind === 'road') return <RivalRoad decks={decks} playerName={names[0]} onBack={menu} onPlay={playMode({ kind: 'road' })} />
  if (screen.kind === 'draft') return <Draft playerName={names[0]} onBack={menu} onPlay={playMode({ kind: 'draft' })} />
  if (screen.kind === 'online') {
    return <Lobby decks={decks} onBack={menu} onStart={(setup) => setScreen({ kind: 'game', setup, key: Date.now() })} />
  }

  const start = (vsBot: boolean) => {
    const initial = newGame({
      seed: Math.floor(Math.random() * 2 ** 31),
      decks: [deckOf(deckIds[0]).cards, deckOf(deckIds[1]).cards],
      extras: [extraDeckFor(deckOf(deckIds[0]).cards, deckOf(deckIds[0]).subconscious), extraDeckFor(deckOf(deckIds[1]).cards, deckOf(deckIds[1]).subconscious)],
      names: vsBot ? [names[0], `Bot (${level})`] : names,
      chooseValues: true,
    })
    const seats: [SeatKind, SeatKind] = vsBot ? ['local', 'bot'] : ['local', 'local']
    setScreen({ kind: 'game', key: Date.now(), setup: { initial, seats, bot: vsBot ? policyFor(level) : undefined } })
  }

  // Quick variants: both players use your deck (mirror), or both get a deck dreamt up by the drafting bot (wild)
  const quick = (kind: 'mirror' | 'wild') => {
    const seed = Math.floor(Math.random() * 2 ** 31)
    const you = kind === 'mirror' ? deckOf(deckIds[0]) : botDraft(seed)
    const rival = kind === 'mirror' ? deckOf(deckIds[0]) : botDraft(seed ^ 0x2545f491)
    setScreen({ kind: 'game', key: Date.now(), setup: botMatch({ you, rival, names: [names[0], `Bot (${level})`], bot: policyFor(level), seed }) })
  }
  const roadStars = totalStars(loadRoad())

  const deckSelect = (i: 0 | 1) => (
    <select id={`deck-${i}`} value={deckOf(deckIds[i]).id} onChange={(e) => setDeckIds((d) => (i === 0 ? [e.target.value, d[1]] : [d[0], e.target.value]))}>
      {decks.map((d) => <option key={d.id} value={d.id}>{d.name}{d.starter ? ' (starter)' : ''}</option>)}
    </select>
  )

  return (
    <div className="menu">
      <header className="hero">
        <div className="hero-fan" aria-hidden="true">
          {HERO_CARDS.map((id, i) => <div key={id} className="hero-card" style={{ '--i': i - (HERO_CARDS.length - 1) / 2 } as CSSProperties}><CardView card={CARD_BY_ID[id]} size="md" /></div>)}
        </div>
        <h1 className="logo"><span>{BRAND.name.split(' ')[0]}</span> {BRAND.name.split(' ').slice(1).join(' ')}</h1>
        <p className="tagline">Reach their Essence. Dream their Heart.</p>
        <p className="muted small">{BRAND.sub} · rules v2 · prototype table</p>
      </header>

      <div className="panel">
        <h2>Play</h2>
        <div className="row gap wrap">
          <label className="muted small" htmlFor="name-0">You</label>
          <input id="name-0" value={names[0]} onChange={(e) => setNames((n) => [e.target.value, n[1]])} />
          {deckSelect(0)}
        </div>
        <div className="row gap wrap">
          <label className="muted small" htmlFor="deck-1">Opponent</label>
          {deckSelect(1)}
          <select id="level" value={level} onChange={(e) => setLevel(e.target.value as Level)}>
            <option value="normal">Normal bot</option>
            <option value="easy">Easy bot</option>
            <option value="hard">Hard bot</option>
          </select>
        </div>
        <button className="btn primary big" onClick={() => start(true)}>Play vs bot</button>
        <div className="row gap wrap">
          <input id="name-1" aria-label="Second player name" value={names[1]} onChange={(e) => setNames((n) => [n[0], e.target.value])} />
          <button className="btn" onClick={() => start(false)}>Two players on this device</button>
        </div>
        <button className="btn" onClick={() => setScreen({ kind: 'online' })}>Play online with a friend</button>
      </div>

      <div className="panel">
        <h2>Game modes</h2>
        <div className="mode-grid">
          <button className="btn mode-tile" onClick={() => setScreen({ kind: 'road' })}>
            <b>Rival Road</b><span>Eight rivals, one bench table. Beat each to meet the next.</span>
            <span className="mode-badge">★ {roadStars} / {RIVALS.length * 3}</span>
          </button>
          <button className="btn mode-tile" onClick={() => setScreen({ kind: 'draft' })}>
            <b>Dream Draft</b><span>Keep 1 card of 3, twenty times. Then play a run of three.</span>
          </button>
          <button className="btn mode-tile" onClick={() => quick('mirror')}>
            <b>Mirror match</b><span>You and the bot both play your deck above.</span>
          </button>
          <button className="btn mode-tile" onClick={() => quick('wild')}>
            <b>Wild decks</b><span>Both sides get a surprise deck, drafted on the spot.</span>
          </button>
        </div>
      </div>

      <div className="row gap wrap">
        <button className="btn" onClick={() => setScreen({ kind: 'decks' })}>Deck builder</button>
        <button className="btn" onClick={() => setScreen({ kind: 'library' })}>Card library</button>
        <label className="row gap small muted">Art
          <select value={art} onChange={(e) => pickArt(e.target.value as Art)}>
            <option value="art">Card art (set 1)</option>
            <option value="icons">Placeholder icons</option>
          </select>
        </label>
        <label className="row gap small muted">
          <input type="checkbox" checked={autoAdvance} onChange={(e) => { setAutoAdvance(e.target.checked); saveAutoAdvance(e.target.checked) }} />
          Auto-continue after calls and fights
        </label>
        <SoundControl className="below" />
      </div>

      <details className="panel rules">
        <summary>How this table plays (rules used)</summary>
        <ul>
          <li><b>Decks:</b> 20 main cards (5 with a ♥) and a 10-card Subconscious, at most 2 copies of a card. <b>Setup:</b> each player chooses 5 cards of their deck as their face-down <b>Values</b>, shuffles the other 15 as Memories and draws 5 (the second player draws 6). Draw 1 per turn (the first player skips turn 1's draw). If you imagine no Entity at the start of your turn, draw 2.</li>
          <li><b>Each player has two rows of 3 slots:</b> Stories (Entities) and your <b>Chant</b>, a row of green <b>Word</b> cards.</li>
          <li><b>Main:</b> imagine a Chapter 1 Entity to start a Story (max 3), or put the next Chapter on top of a Story. Each Story moves once per turn.</li>
          <li>Add one <b>Word</b> per turn to your Chant. Its top-right number is its <b>Echo</b>: Echo 2 needs 1 Word already in your Chant, Echo 3 needs 2. A Word that lands after another one <b>echoes</b> (its “Echo:” part happens). When the 3rd Word lands, the Chant is complete and all its Words are forgotten into your <b>Reverie</b> (discard pile).</li>
          <li><b>Whisper</b> Words can also be played from your Thoughts during a fight, before you choose sure hit or flip (one per player per fight). They don't join the Chant: their effect happens, then they're forgotten.</li>
          <li><b>Relics</b> (gold): in your Main step, equip one from your Thoughts to one of your Stories. It powers whichever Entity is on top, stays when the Story changes Chapter, and is forgotten when the Story empties. 1 Relic per Story: a new one forgets the old one.</li>
          <li><b>Fight:</b> each imagined Entity attacks once, not on the turn its Story started. Both players choose: <b>sure hit</b>, or <b>flip</b> Fate cards from Memories and count ★. Higher total wins; the loser is <b>read</b>. A tie between a sure hit and a flip goes to the sure hit; other ties: nothing happens.</li>
          <li><b>Traits:</b> brave +1 when attacking · inoffensive −1 when attacking · charming +1 when defending · defender must be attacked first · pacifist can't attack · fated flips 1 more · starless flips 1 fewer and wears off at the end of its owner's turn · timeless: reveal 1 Value instead of being read · inspiring: draw 1 when it wins a fight · stealth: can't be attacked · sneaky: can attack the player unless they imagine a defender · dual-striker: attacks twice a turn.</li>
          <li><b>Essence</b>: your stack of 5 face-down <b>Values</b> (cards from your Memories), with your <b>Heart</b> behind them. If the opponent imagines no Entity, attack them directly: “Camelia reaches the Essence!”, then “I Dream your Value!”, and they reveal 1 Value. Once per turn you can swap a revealed Value with a card in your Thoughts. A hit when no Value is face down reaches the Heart: “I Dream the Heart of your Music!”, and that player loses.</li>
          <li><b>Running out</b> (v2.7): each deck has a 10-card <b>Subconscious</b> set aside. When your Memories run out, it becomes your Memories. If your Memories hold fewer cards than you must flip, flip the rest from the top of your Subconscious; they go to its bottom. After that, each draw takes a face-down Value from your Essence into your Thoughts. With nothing left to draw, you share your Heart and lose.</li>
          <li><b>Told Chapters</b>: a beaten Entity is <b>told</b>: its Story falls back a Chapter and it stays face down under the Story (✕); a lone Chapter 1 is forgotten. When the last face-up Entity of a Story with told Chapters is told, the Story is <b>laid bare</b>: it empties and reaches its owner's Essence (reveal 1 Value).</li>
          <li><b>Memories that touch</b> (v2.3): some cards carry a ♥ next to their Fate stars. If you attack, flip, and win with at least one ♥ card among your flips, you also reach the opponent's Essence (reveal 1 Value), once per fight. A sure hit flips nothing, so it can't touch.</li>
          <li>Card art: Nero's set 1 art. Fate, sure hit, ★ and ♥ follow the approved set 1 balance (not simulated yet). Scapes (home cards with two perks) aren't in the app yet.</li>
        </ul>
      </details>

      <details className="panel rules">
        <summary>Art and sound credits</summary>
        <p className="small muted">Card art: AI·ICE set 1 by Nero. Placeholder icons (Art: Placeholder icons): from <a href="https://game-icons.net" target="_blank" rel="noreferrer">game-icons.net</a>, licensed <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noreferrer">CC BY 3.0</a>, recoloured.</p>
        <p className="small muted">Music and sound effects: from Contrary Quest: Starchasers by Nero, synthesised in house (no samples); the card sounds are made by this app's own script (scripts/audio/).</p>
        <p className="small muted">Fonts: Oxanium (The Oxanium Project Authors) and Nunito (The Nunito Project Authors), SIL Open Font License 1.1.</p>
        <ul className="small">
          {Object.entries(ICON_CREDITS).map(([author, icons]) => <li key={author}><b>{author}</b>: {icons.join(', ')}</li>)}
        </ul>
      </details>
    </div>
  )
}
