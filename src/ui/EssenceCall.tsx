import { useEffect, useRef, useState } from 'react'
import { CARD_BY_ID } from '../game/cards'
import type { EssenceHit, GameState } from '../game/engine'
import { CardView } from './CardView'
import { scapeOf } from '../game/scapes'
import { loadAutoAdvance } from './settings'
import { sound } from '../audio/sound'

const STEP_MS = 900
/** the Domain most of a player's cards belong to, for the Heart call */
function mainDomain(s: GameState, p: number) {
  const pl = s.players[p]
  const n: Record<string, number> = {}
  for (const c of [...pl.essenceStack.map(e => e.c), ...pl.memories, ...pl.thoughts]) {
    const d = CARD_BY_ID[c.cardId]?.domain
    if (d) n[d] = (n[d] ?? 0) + 1
  }
  return Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'Dream'
}

const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

/** The calls of a hit on an Essence as a short cinematic: "<X> reaches the Essence!", "I Dream your Value!",
 *  then the revealed Value flips over (or the Heart is reached). Tap to skip ahead, then to close. */
export function EssenceCall({ s, hit, onDone }: { s: GameState; hit: EssenceHit; onDone: () => void }) {
  const name = s.players[hit.player].name
  const domain = mainDomain(s, hit.player)
  const scape = scapeOf(s, hit.player)
  const lines = [
    hit.source ? `${hit.source} reaches the Essence!` : `${name}'s Essence is struck!`,
    hit.heart ? `“I Dream the Heart of your ${domain}!”` : '“I Dream your Value!”',
  ]
  const last = lines.length // final step: the revealed Values
  const [step, setStep] = useState(() => (reducedMotion() ? last : 0))
  const done = useRef(onDone)
  done.current = onDone
  const [auto] = useState(loadAutoAdvance)
  // the call rises, then the Value turns (a bell) or the Heart is reached (the big hit)
  useEffect(() => {
    if (step === 0) sound.play('essence')
    if (step === last) {
      sound.play(hit.heart ? 'heart' : 'value')
      if (hit.heart) sound.play('mark_heart', { delay: 0.5 })
      if (hit.awakened) sound.play('awaken', { delay: 0.9 })
    }
  }, [step])
  useEffect(() => {
    // the final step waits for Continue unless auto-advance is on
    if (step >= last && !auto) return
    const t = setTimeout(() => (step < last ? setStep(step + 1) : done.current()), step < last ? STEP_MS : 2200)
    return () => clearTimeout(t)
  }, [step, last, auto])
  return (
    <div className={`overlay call ${hit.heart ? 'heart' : ''}`} onClick={() => step < last && setStep(last)} role="dialog" aria-live="assertive">
      <div className="call-body">
        {lines.map((l, i) => i <= step && <div key={i} className={`call-line l${i}`}>{l}</div>)}
        {step >= last && !hit.heart && (
          <div className="call-values">
            {hit.revealed.map((id, i) => <div key={i} className="call-card"><CardView card={CARD_BY_ID[id]} size="md" /></div>)}
            {hit.revealed.length > 0 && <div className="call-sub">{name} reveals a Value: {hit.revealed.map((id) => CARD_BY_ID[id].name).join(', ')}</div>}
          </div>
        )}
        {step >= last && hit.heart && <div className="call-heart">♥</div>}
        {step >= last && hit.awakened && scape && (
          <div className="call-awaken"><small>Scape awakens</small><b>{scape.name}</b><span>{scape.awakened}</span></div>
        )}
        {step < last
          ? <div className="call-skip">Tap to skip</div>
          : <button type="button" className="btn primary call-continue" autoFocus onClick={(e) => { e.stopPropagation(); done.current() }}>Continue</button>}
      </div>
    </div>
  )
}
