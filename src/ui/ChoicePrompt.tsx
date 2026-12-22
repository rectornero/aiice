import type { GameState, PendingChoice } from '../game/engine'
import { card } from '../game/engine'
import { CardView } from './CardView'

/** "Choose exactly 3" / "Choose 0–2" */
export function countText(ch: PendingChoice) {
  return ch.min === ch.max ? `Choose exactly ${ch.min}` : `Choose ${ch.min}–${ch.max}`
}

/** With nothing picked when that's allowed, confirming means skipping; otherwise say how many are still needed. */
const confirmLabel = (ch: PendingChoice, picks: string[]) =>
  picks.length >= ch.min ? (picks.length ? 'Confirm' : 'Skip') : `Choose ${ch.min - picks.length} more`

export const picksValid = (ch: PendingChoice, picks: string[]) => picks.length >= ch.min && picks.length <= ch.max

/** The bar shown while a choice is pending for the viewer. */
export function ChoiceBar({ ch, picks, onConfirm, onShowCards }: {
  ch: PendingChoice; picks: string[]; onConfirm: () => void; onShowCards?: () => void
}) {
  return (
    <div className="choicebar">
      <div className="choice-text">
        <b>{ch.prompt}</b>
        <span className="muted ch-count"> · {countText(ch)} · {picks.length} chosen</span>
        {ch.zone === 'field' && <span className="muted ch-how"> · tap the highlighted Entities</span>}
      </div>
      <div className="row gap">
        {onShowCards && <button className="btn sm" onClick={onShowCards}>Show cards</button>}
        <button className="btn primary sm" disabled={!picksValid(ch, picks)} onClick={onConfirm}>{confirmLabel(ch, picks)}</button>
      </div>
    </div>
  )
}

/** Choice among cards in Memories or Thoughts: a grid of the options to toggle. */
export function ChoiceModal({ s, ch, picks, toggle, onConfirm, onHide, onPick }: {
  s: GameState; ch: PendingChoice; picks: string[]; toggle: (uid: string) => void; onConfirm: () => void; onHide: () => void
  /** option choices: answer at once */
  onPick?: (picks: string[]) => void
}) {
  const pl = s.players[ch.player]
  if (ch.zone === 'option') {
    return (
      <div className="overlay">
        <div className="dialog">
          <h2>{ch.prompt}</h2>
          <div className="col gap">
            {ch.options.map((o) => (
              <button key={o} className="btn primary big" onClick={() => onPick?.([o])}>{String(ch.data?.[`label.${o}`] ?? o)}</button>
            ))}
          </div>
        </div>
      </div>
    )
  }
  const pool = ch.zone === 'memories' ? pl.memories : ch.zone === 'essence' ? pl.essenceStack.map((e) => e.c) : ch.zone === 'discard' ? pl.discard : pl.thoughts
  const opts = ch.options.map((uid) => pool.find((c) => c.uid === uid)).filter((c) => !!c)
  return (
    <div className="overlay">
      <div className="dialog wide">
        <div className="row between gap">
          <h2>{ch.prompt}</h2>
          <button className="btn ghost sm" onClick={onHide}>See board</button>
        </div>
        <div className="muted">{countText(ch)} from your {ch.zone === 'memories' ? 'Memories' : ch.zone === 'essence' ? 'revealed Values' : ch.zone === 'discard' ? 'Reverie' : 'Thoughts'} · {picks.length} chosen</div>
        <div className="grid">
          {opts.map((c) => (
            <CardView key={c.uid} card={card(c)} size="sm" selected={picks.includes(c.uid)} onClick={() => toggle(c.uid)}
              badge={picks.includes(c.uid) ? '✓' : undefined} />
          ))}
          {opts.length === 0 && <div className="muted">No matching cards.</div>}
        </div>
        <button className="btn primary" disabled={!picksValid(ch, picks)} onClick={onConfirm}>{confirmLabel(ch, picks)}</button>
      </div>
    </div>
  )
}
