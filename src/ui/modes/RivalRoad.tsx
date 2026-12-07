import { useState } from 'react'
import { CARD_BY_ID } from '../../game/cards'
import type { Deck } from '../../game/decks'
import type { MatchSetup } from '../../game/driver'
import type { GameState } from '../../game/engine'
import { OPPONENT_LABEL, opponentPolicy } from '../../game/modes/opponents'
import { RIVALS, isOpen, loadRoad, recordGame, saveRoad, totalStars, type Rival, type RoadProgress } from '../../game/modes/road'
import { CardView, DomainGlyph } from '../CardView'
import type { AfterGame } from '../Game'
import { botMatch } from './start'
import './modes.css'

const STARS = (n: number) => '★'.repeat(n) + '☆'.repeat(3 - n)

/** Cards that show a rival's deck at a glance: its highest Chapters first. */
function showcase(r: Rival) {
  const uniq = [...new Set(r.cards)].map((id) => CARD_BY_ID[id]).filter(Boolean)
  return uniq.sort((a, b) => b.chapter - a.chapter || (b.rarity ?? '').localeCompare(a.rarity ?? '')).slice(0, 3)
}

export function RivalRoad({ decks, playerName, onBack, onPlay }: {
  decks: Deck[]
  playerName: string
  onBack: () => void
  onPlay: (setup: MatchSetup, after: AfterGame) => void
}) {
  const [progress, setProgress] = useState<RoadProgress>(loadRoad)
  const firstOpen = RIVALS.findIndex((_, i) => isOpen(progress, i) && !progress.stars[RIVALS[i].id])
  const [sel, setSel] = useState(firstOpen < 0 ? RIVALS.length - 1 : firstOpen)
  const [deckId, setDeckId] = useState(() => {
    try { return localStorage.getItem('cc.road.deck') ?? decks[0]?.id } catch { return decks[0]?.id }
  })
  const deck = decks.find((d) => d.id === deckId) ?? decks[0]
  const rival = RIVALS[sel]
  const open = isOpen(progress, sel)
  const all = RIVALS.length * 3

  const play = () => {
    if (!deck || !open) return
    try { localStorage.setItem('cc.road.deck', deck.id) } catch { /* convenience only */ }
    const setup = botMatch({ you: deck, rival, names: [playerName || 'You', rival.name], bot: opponentPolicy(rival.opponent, true) })
    onPlay(setup, {
      label: 'Back to the road',
      note: (won) => (won ? rival.onLose : rival.onWin),
      done: (s: GameState) => {
        if (s.winner === null) return
        const next = recordGame(loadRoad(), rival.id, s.winner === 0, s.players[0].essence)
        saveRoad(next)
        setProgress(next)
      },
    })
  }

  return (
    <div className="menu modes">
      <div className="row gap">
        <button className="btn ghost" onClick={onBack}>← Menu</button>
        <h2 className="grow">Rival Road</h2>
        <span className="road-total" title="Stars earned on the road">★ {totalStars(progress)} / {all}</span>
      </div>
      <p className="muted small">Eight rivals, one bench table. Beat a rival to meet the next. ★ a win · ★★ keep 3+ Values face down · ★★★ keep all 5.</p>

      <ol className="road">
        {RIVALS.map((r, i) => {
          const o = isOpen(progress, i)
          const st = progress.stars[r.id] ?? 0
          return (
            <li key={r.id}>
              <button className={`road-stop ${i === sel ? 'on' : ''} ${o ? '' : 'locked'} ${st ? 'beaten' : ''}`} onClick={() => setSel(i)} aria-pressed={i === sel}>
                <span className="road-num">{i + 1}</span>
                <span className="road-name">{o ? r.name : '???'}</span>
                <span className="road-stars" aria-label={`${st} of 3 stars`}>{o ? STARS(st) : '🔒'}</span>
              </button>
            </li>
          )
        })}
      </ol>

      <div className={`panel rival ${open ? '' : 'locked'}`}>
        {open ? (
          <>
            <div className="row gap wrap">
              <h3 className="grow">{rival.name} <span className="muted small">· {rival.title}</span></h3>
              <span className="tag">{OPPONENT_LABEL(rival.opponent)} bot</span>
            </div>
            <p className="small">{rival.blurb}</p>
            <p className="rival-hello">“{rival.hello}”</p>
            <div className="rival-deck">
              <div className="rival-fan" aria-hidden="true">
                {showcase(rival).map((c) => <CardView key={c.id} card={c} size="sm" />)}
              </div>
              <div className="small">
                <div><b>{rival.deckName}</b></div>
                <div className="muted">{rival.domain === 'Mixed' ? 'Music and Nature' : <><DomainGlyph domain={rival.domain} /> {rival.domain}</>}</div>
                {progress.record[rival.id] && <div className="muted">Your record: {progress.record[rival.id].won} won of {progress.record[rival.id].played}</div>}
              </div>
            </div>
            <div className="row gap wrap">
              <label className="muted small" htmlFor="road-deck">Your deck</label>
              <select id="road-deck" value={deck?.id} onChange={(e) => setDeckId(e.target.value)}>
                {decks.map((d) => <option key={d.id} value={d.id}>{d.name}{d.starter ? ' (starter)' : ''}</option>)}
              </select>
            </div>
            <button className="btn primary big" onClick={play} disabled={!deck}>Challenge {rival.name}</button>
          </>
        ) : (
          <p className="muted">Beat {RIVALS[sel - 1]?.name} to meet the next rival.</p>
        )}
      </div>
    </div>
  )
}
