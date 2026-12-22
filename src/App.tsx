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
import { OfflineMenu } from './offline/OfflineUI'
import { ArtContext, CardView } from './ui/CardView'
import { BRAND } from './ui/brand'
import { loadAutoAdvance, saveAutoAdvance, loadFxLevel, saveFxLevel, type FxLevel } from './ui/settings'
import { ICON_CREDITS } from './assets/icons/icons'
import { demoSetup } from './ui/demo'
import { HowToPlay, tutorialDone } from './ui/Learn'
import { tutorialSetup } from './game/tutorial'
import { RivalRoad } from './ui/modes/RivalRoad'
import { Draft } from './ui/modes/Draft'
import { botMatch } from './ui/modes/start'
import { loadRoad, RIVALS, totalStars } from './game/modes/road'
import { botDraft } from './game/modes/draft'
import './ui/modes/modes.css'

type Screen =
  | { kind: 'menu' }
  | { kind: 'game'; setup: MatchSetup; key: number; after?: AfterGame; back?: Screen; tutorial?: boolean }
  | { kind: 'road' }
  | { kind: 'draft' }
  | { kind: 'learn' }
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
  const [fxLevel, setFxLevel] = useState(loadFxLevel)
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

  const tutorial = () => setScreen({ kind: 'game', setup: tutorialSetup(names[0] === 'Player 1' ? 'You' : names[0]), key: Date.now(), tutorial: true })
  if (screen.kind === 'game') {
    const { after, back } = screen
    const exit = () => setScreen(back ?? { kind: 'menu' })
    return <Game key={screen.key} setup={screen.setup} onExit={exit} tutorial={screen.tutorial} after={after && { ...after, done: (s) => { after.done(s); exit() } }} />
  }
  if (screen.kind === 'learn') return <HowToPlay onBack={menu} onTutorial={tutorial} />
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
        <p className="muted small">{BRAND.sub} · rulebook v0.6</p>
      </header>

      {!tutorialDone() && (
        <div className="panel learn-cta">
          <h2>New here?</h2>
          <p className="small">Learn the game in a guided match against a gentle Rival. About 5 minutes.</p>
          <div className="row gap wrap">
            <button className="btn primary" onClick={tutorial}>Play the tutorial</button>
            <button className="btn" onClick={() => setScreen({ kind: 'learn' })}>How to play</button>
          </div>
        </div>
      )}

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
        <button className="btn" onClick={() => setScreen({ kind: 'learn' })}>How to play</button>
        {tutorialDone() && <button className="btn" onClick={tutorial}>Tutorial</button>}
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
        <label className="row gap small muted">Animations
          <select value={fxLevel} onChange={(e) => { const v = e.target.value as FxLevel; setFxLevel(v); saveFxLevel(v) }}>
            <option value="full">Full</option>
            <option value="short">Short</option>
            <option value="off">Off</option>
          </select>
        </label>
        <SoundControl className="below" />
      </div>
      <OfflineMenu />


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
