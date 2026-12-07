import { useEffect, useState } from 'react'
import { CARD_BY_ID, type Domain } from '../../game/cards'
import { chapterCurve, newDeckId, saveDeck } from '../../game/decks'
import type { MatchSetup } from '../../game/driver'
import type { GameState } from '../../game/engine'
import { DRAFT, starsOf, botDraft, draftDone, mainDomains, newDraft, pickCard, rivalSeeds, subconsciousFrom, type DraftState } from '../../game/modes/draft'
import { opponentPolicy } from '../../game/modes/opponents'
import { CardText, CardView, DomainGlyph } from '../CardView'
import type { AfterGame } from '../Game'
import { botMatch } from './start'
import './modes.css'

/** One draft and its run of matches, kept in this browser so a reload doesn't lose it. */
interface DraftRun {
  draft: DraftState
  /** results of the run's matches so far: true = won */
  results: boolean[]
  saved?: boolean
}

const KEY = 'cc.draft.v1'
const load = (): DraftRun | null => {
  try {
    const r = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    return r && r.draft && Array.isArray(r.draft.picks) ? r : null
  } catch { return null }
}
const store = (r: DraftRun | null) => {
  try { if (r) localStorage.setItem(KEY, JSON.stringify(r)); else localStorage.removeItem(KEY) } catch { /* this visit only */ }
}

const RIVAL_NAMES = ['Hana', 'Kenji', 'Yuna', 'Taro', 'Aoi', 'Riku', 'Nao', 'Sora', 'Emi', 'Jun']
export function draftRivalName(seed: number, i: number) {
  return RIVAL_NAMES[Math.abs(seed + i * 7) % RIVAL_NAMES.length]
}

const domainLine = (cards: string[]) => mainDomains(cards).map((d: Domain) => <span key={d} className="nowrap"><DomainGlyph domain={d} /> {d} </span>)

function DeckStrip({ cards, title }: { cards: string[]; title: string }) {
  const sorted = [...cards].sort((a, b) => {
    const x = CARD_BY_ID[a], y = CARD_BY_ID[b]
    return x.type.localeCompare(y.type) || x.chapter - y.chapter || a.localeCompare(b)
  })
  return (
    <div className="strip">
      <div className="small muted">{title} ({cards.length})</div>
      <div className="strip-cards">{sorted.map((id, i) => <CardView key={`${id}-${i}`} card={CARD_BY_ID[id]} size="xs" />)}</div>
    </div>
  )
}

export function Draft({ playerName, onBack, onPlay }: {
  playerName: string
  onBack: () => void
  onPlay: (setup: MatchSetup, after: AfterGame) => void
}) {
  const [run, setRun] = useState<DraftRun | null>(load)
  useEffect(() => store(run), [run])

  const start = () => setRun({ draft: newDraft(Math.floor(Math.random() * 2 ** 31)), results: [] })

  if (!run) {
    return (
      <div className="menu modes">
        <div className="row gap"><button className="btn ghost" onClick={onBack}>← Menu</button><h2 className="grow">Dream Draft</h2></div>
        <div className="panel">
          <p>Build a deck on the spot. {DRAFT.picks} times, three cards are shown: keep one. The two you pass sink into your <b>Subconscious</b>, and the best 10 of them become it.</p>
          <p className="muted small">Then play {DRAFT.runLength} matches against dreamers who drafted too. Every card can turn up; nothing is bought.</p>
          <button className="btn primary big" onClick={start}>Start a draft</button>
        </div>
      </div>
    )
  }

  const d = run.draft
  const abandon = () => setRun(null)

  if (!draftDone(d)) {
    const curve = chapterCurve(d.picks)
    const spells = d.picks.filter((id) => CARD_BY_ID[id].type !== 'Entity').length
    const hearts = d.picks.filter((id) => CARD_BY_ID[id].heart).length
    return (
      <div className="menu modes wide">
        <div className="row gap">
          <button className="btn ghost" onClick={onBack}>← Menu</button>
          <h2 className="grow">Dream Draft</h2>
          <span className="tag">Pick {d.picks.length + 1} of {DRAFT.picks}</span>
        </div>
        <p className="muted small center">Keep one. The other two sink into your Subconscious. Only cards that fit your 20★ star budget turn up.</p>
        <div className="offer">
          {d.offer.map((id) => (
            <div key={id} className="offer-card">
              <CardView card={CARD_BY_ID[id]} size="md" onClick={() => setRun({ ...run, draft: pickCard(d, id) })} />
              <div className="offer-text small"><b>{CARD_BY_ID[id].name}</b> <span className="muted">· {CARD_BY_ID[id].domain} {CARD_BY_ID[id].type}{CARD_BY_ID[id].type === 'Entity' ? ` · Ch ${CARD_BY_ID[id].chapter}` : ''}</span><div><CardText text={CARD_BY_ID[id].text} /></div></div>
            </div>
          ))}
        </div>
        <div className="panel draft-sum small">
          <div className="row gap wrap">
            <span>Chapter 1: <b>{curve[1] ?? 0}</b>/{DRAFT.minChapter1}+</span>
            <span>Chapter 2: <b>{curve[2] ?? 0}</b></span>
            <span>Chapter 3: <b>{curve[3] ?? 0}</b></span>
            <span>Words and Relics: <b>{spells}</b></span>
            <span>♥ <b>{hearts}</b></span>
            <span title="Star budget: a deck holds at most 20 Fate stars">★ <b>{starsOf(d.picks)}</b>/{DRAFT.maxStars}</span>
            <span className="grow" />
            <span>{domainLine(d.picks)}</span>
          </div>
          {d.picks.length > 0 && <DeckStrip cards={d.picks} title="Kept" />}
        </div>
        <button className="btn ghost sm" onClick={abandon}>Give up this draft</button>
      </div>
    )
  }

  const sub = subconsciousFrom(d.picks, d.passed)
  const seeds = rivalSeeds(d.seed)
  const played = run.results.length
  const wins = run.results.filter(Boolean).length
  const over = played >= DRAFT.runLength
  const rivalDeck = !over ? botDraft(seeds[played]) : null
  const rivalName = draftRivalName(d.seed, played)

  const playNext = () => {
    if (!rivalDeck) return
    const setup = botMatch({ you: { cards: d.picks, subconscious: sub }, rival: rivalDeck, names: [playerName || 'You', rivalName], bot: opponentPolicy({ kind: 'mixed', skill: 1 }, true) })
    onPlay(setup, {
      label: played + 1 < DRAFT.runLength ? 'Next match' : 'See the run',
      done: (s: GameState) => {
        const cur = load() ?? run
        if (s.winner === null || cur.results.length !== played) return
        const next = { ...cur, results: [...cur.results, s.winner === 0] }
        store(next)
        setRun(next)
      },
    })
  }
  const save = () => {
    const ok = saveDeck({ id: newDeckId(), name: `Draft ${new Date().toLocaleDateString()} (${mainDomains(d.picks).join('/')})`, cards: d.picks, subconscious: sub })
    if (ok) setRun({ ...run, saved: true })
  }

  return (
    <div className="menu modes wide">
      <div className="row gap"><button className="btn ghost" onClick={onBack}>← Menu</button><h2 className="grow">Dream Draft</h2><span className="tag">{wins} won · {played - wins} lost</span></div>
      <div className="run-dots" aria-label={`${played} of ${DRAFT.runLength} matches played`}>
        {Array.from({ length: DRAFT.runLength }, (_, i) => <span key={i} className={`dot ${i < played ? (run.results[i] ? 'won' : 'lost') : i === played ? 'next' : ''}`}>{i < played ? (run.results[i] ? '♥' : '✕') : i + 1}</span>)}
      </div>
      {over ? (
        <div className="panel center">
          <h3>{wins === DRAFT.runLength ? 'A perfect dream!' : wins >= 2 ? 'A good dream.' : wins === 1 ? 'A restless dream.' : 'A bad dream. It happens.'}</h3>
          <p className="muted">{wins} of {DRAFT.runLength} matches won with this deck.</p>
          <button className="btn primary big" onClick={start}>Draft again</button>
        </div>
      ) : (
        <div className="panel">
          <div className="row gap wrap">
            <h3 className="grow">Match {played + 1}: {rivalName}</h3>
            <span className="small">{rivalDeck && domainLine(rivalDeck.cards)}</span>
          </div>
          <p className="muted small">{rivalName} drafted too. Normal bot.</p>
          <button className="btn primary big" onClick={playNext}>Play match {played + 1}</button>
        </div>
      )}
      <div className="panel">
        <div className="row gap wrap"><h3 className="grow">Your deck</h3><span className="small">{domainLine(d.picks)}</span></div>
        <DeckStrip cards={d.picks} title="Deck" />
        <DeckStrip cards={sub} title="Subconscious (from the cards you passed)" />
        <div className="row gap wrap">
          <button className="btn" onClick={save} disabled={run.saved}>{run.saved ? 'Saved to your decks' : 'Save to your decks'}</button>
          {!over && <button className="btn ghost sm" onClick={abandon}>End this run</button>}
        </div>
      </div>
    </div>
  )
}
