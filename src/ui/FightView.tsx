import { useEffect, useState } from 'react'
import { cardName } from '../game/cards'
import {
  bonusParts, canActivate, canWhisper, card, dareNeed, findStory, fightBonus, scoreFight, flipsFor, hasEclipseMark, hasHeartMark, hasShieldMark, hasSurgeMark, RULES, sureOf, top,
  type Action, type BonusPart, type FightResult, type FightSide, type GameState, type PlayerIdx,
} from '../game/engine'
import { dareFlips } from '../game/scapes'
import { CardView, Stars } from './CardView'
import { fightRecap } from './recap'
import { loadAutoAdvance } from './settings'
import { sound } from '../audio/sound'
import { markCues } from '../audio/cues'

const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`)
const partsText = (parts: BonusPart[]) => parts.map((p) => `${signed(p.n)} ${p.label}`).join(', ')

/** Sure hit or flip, for the player who must choose now. The other side's choice stays hidden. */
export function FightChoice({ s, player, act }: { s: GameState; player: PlayerIdx; act: (a: Action) => void }) {
  const f = s.pendingFight!
  if (f.sides) return <DareChoice s={s} player={player} act={act} />
  const atk = top(findStory(s, f.attacker.storyId)!.story)
  const def = top(findStory(s, f.defender.storyId)!.story)
  const mine = player === f.attacker.player ? atk : def
  const role = player === f.attacker.player ? 'attacker' : 'defender'
  const bonus = fightBonus(s, mine.uid, role)
  return (
    <div className="overlay fight-overlay">
      <div className="dialog fight-dialog">
        <h2 className="fight-title">Fight</h2>
        <div className="vs">
          <div className="fside"><div className="muted small">{s.players[f.attacker.player].name} · attacks</div><CardView card={card(atk)} size="md" /></div>
          <span className="vs-mark">VS</span>
          <div className="fside"><div className="muted small">{s.players[f.defender.player].name} · defends</div><CardView card={card(def)} size="md" /></div>
        </div>
        <div className="fight-bonuses">
          <BonusLine s={s} uid={atk.uid} role="attacker" />
          <BonusLine s={s} uid={def.uid} role="defender" />
        </div>
        {(f.events ?? []).length > 0 && (
          <ul className="fight-events">{f.events!.map((e, i) => <li key={i}>{e}</li>)}</ul>
        )}
        <p>{s.players[player].name}, choose for <b>{cardName(card(mine))}</b>:</p>
        <div className="row gap wrap center">
          <button className="btn primary big mode-btn" onClick={() => act({ t: 'chooseMode', player, mode: 'sure' })}>
            <small>Sure hit</small><b>{sureOf(s, mine) + bonus}</b><span>a fixed total</span>
          </button>
          <button className="btn big mode-btn flip" onClick={() => act({ t: 'chooseMode', player, mode: 'flip' })}>
            <small>Flip {flipsFor(s, mine)}</small><b>★{bonus ? ` ${signed(bonus)}` : ''}</b><span>count the stars{RULES.memoriesTouch && role === 'attacker' ? ', ♥ can touch' : ''}</span>
          </button>
        </div>
        <FightExtras s={s} player={player} act={act} />
        {player === f.attacker.player && <button className="btn ghost" onClick={() => act({ t: 'cancelAttack' })}>Cancel attack</button>}
      </div>
    </div>
  )
}

/** Rules v0.4, the Dare: the cards are flipped and this player isn't winning. Flip one more, or hold. */
function DareChoice({ s, player, act }: { s: GameState; player: PlayerIdx; act: (a: Action) => void }) {
  const { attacker, defender } = scoreFight(s.pendingFight!.sides!)
  const mine = attacker.player === player ? attacker : defender
  const need = dareNeed(s, player)
  const n = dareFlips(s, player)
  const faceDown = s.players[player].essence
  useEffect(() => { sound.play('dare') }, [])
  const side = (x: FightSide, role: string) => (
    <div className={`dare-side ${x === mine ? 'mine' : ''}`}>
      <div className="muted small">{s.players[x.player].name} · {role}</div>
      <CardView card={card(x.card)} size="sm" />
      <div className="fmode">{x.mode === 'sure' ? 'Sure hit' : `Flipped ${x.flipped.length}`}</div>
      {x.mode === 'flip' && (
        <div className="flipped">
          {x.flipped.map((c) => (
            <div key={c.uid} className={`flipcard ${hasHeartMark(c) ? 'heart' : ''}`} title={cardName(card(c))}>
              <CardView card={card(c)} size="xs" />
              <Stars n={card(c).stars} />
            </div>
          ))}
        </div>
      )}
      <div className="total"><b>{x.total}</b>{x.parts?.length ? <span className="muted small"> ({partsText(x.parts)})</span> : null}</div>
    </div>
  )
  return (
    <div className="overlay fight-overlay">
      <div className="dialog dare fight-dialog">
        <h2 className="fight-title">Dare?</h2>
        <div className="vs">{side(attacker, 'attacks')}<span className="vs-mark">VS</span>{side(defender, 'defends')}</div>
        <p>
          {s.players[player].name}, {cardName(card(mine.card))} isn't winning. Flip {n === 1 ? 'one more card' : `${n} more cards`} from your Memories
          {need <= 2 * n ? <>: {n === 1 ? 'it needs' : 'they need'} <b>{'★'.repeat(need)}</b> to win</> : <>: that alone can't win this (only a ⚡ Surge could)</>}.
        </p>
        <p className="dare-price">
          If it still doesn't win, you open up: {faceDown > 0 ? 'one of your Values is revealed.' : <b>no Value is left face down, so your Heart is reached and you lose.</b>}
        </p>
        <div className="row gap wrap center">
          <button className="btn big mode-btn dare-btn" onClick={() => act({ t: 'dare', player, dare: true })}><small>Dare</small><b>+{n}</b><span>flip {n === 1 ? 'one more' : `${n} more`}</span></button>
          <button className="btn big mode-btn flip" onClick={() => act({ t: 'dare', player, dare: false })}><small>Hold</small><b>✋</b><span>take the result</span></button>
        </div>
      </div>
    </div>
  )
}

/** "Volt Strummer attacks: +3 Volt Strummer, +1 brave" (or "no bonus"), shown to both players before they choose. */
function BonusLine({ s, uid, role }: { s: GameState; uid: string; role: 'attacker' | 'defender' }) {
  const parts = bonusParts(s, uid, role)
  const c = top(findStory(s, role === 'attacker' ? s.pendingFight!.attacker.storyId : s.pendingFight!.defender.storyId)!.story)
  return (
    <div className="small">
      <b>{card(c).name}</b> {role === 'attacker' ? 'attacks' : 'defends'}: {parts.length ? partsText(parts) : <span className="muted">no bonus</span>}
    </div>
  )
}

/** Whisper Words in Thoughts and "Before a fight" abilities (Terra Harmonia) the player can use now. */
function FightExtras({ s, player, act }: { s: GameState; player: PlayerIdx; act: (a: Action) => void }) {
  const words = s.players[player].thoughts.filter((c) => card(c).whisper)
  const abilities = s.players[player].stories.map((st) => top(st)).filter((c) => !canActivate(s, c.uid))
  if (!words.length && !abilities.length) return null
  return (
    <div className="whispers">
      <div className="muted small">Before you choose:</div>
      {words.map((c) => {
        const why = canWhisper(s, player, c)
        return (
          <button key={c.uid} className="btn green" disabled={!!why} title={why ?? card(c).text} onClick={() => act({ t: 'whisper', player, uid: c.uid })}>
            Whisper {card(c).name}{why ? ` · ${why}` : ''}
          </button>
        )
      })}
      {abilities.map((c) => (
        <button key={c.uid} className="btn orange" title={card(c).text} onClick={() => act({ t: 'activate', uid: c.uid })}>◆ {card(c).name}</button>
      ))}
    </div>
  )
}

const STEP_MS = 550
const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

/** Shows the flipped cards one by one, then the totals and the winner. Tap to skip, then tap to close. */
export function FightReveal({ s, r, onClose }: { s: GameState; r: FightResult; onClose: () => void }) {
  const flips = r.attacker.flipped.length + r.defender.flipped.length
  const last = flips + 1 // after every flip: the totals
  const [shown, setShown] = useState(() => (reducedMotion() ? last : 0))
  const [auto] = useState(loadAutoAdvance)
  useEffect(() => {
    if (shown >= last) {
      // the result waits for Continue unless auto-advance is on
      if (!auto) return
      const id = setTimeout(onClose, 6000) // time to read the recap
      return () => clearTimeout(id)
    }
    const id = setTimeout(() => setShown((n) => n + 1), shown === 0 ? 300 : STEP_MS)
    return () => clearTimeout(id)
  }, [shown, last, auto, onClose])
  const done = shown >= last
  const winner = r.outcome === 'tie' ? null : r.outcome === 'attacker' ? r.attacker : r.defender
  // each card turns with a flick and its marks sound; then the result lands
  useEffect(() => {
    if (shown >= 1 && shown <= flips) {
      const all = [...r.attacker.flipped, ...r.defender.flipped]
      sound.play('card_flip')
      markCues(all[shown - 1]).forEach((m, i) => sound.play(m, { delay: 0.12 + i * 0.15 }))
    } else if (shown >= last) {
      if (!winner) sound.play('tie')
      else {
        sound.play('fight_win')
        sound.play('told', { delay: 0.35 })
      }
    }
  }, [shown])
  // Memories that touch: the attacker won with a Heart-marked card among its flips
  const touch = RULES.memoriesTouch && r.outcome === 'attacker' && r.attacker.flipped.some(hasHeartMark)
  const heartShown = r.attacker.flipped.some((c, i) => i < shown && hasHeartMark(c))
  return (
    <div className="overlay" onClick={() => !done && setShown(last)}>
      <div className={`dialog center reveal fight-dialog ${heartShown ? 'has-heart' : ''}`}>
        <div className="vs">
          <RevealSide s={s} x={r.attacker} role="attacks" upTo={shown} offset={0} done={done} won={winner === r.attacker} />
          <span className="vs-mark">VS</span>
          <RevealSide s={s} x={r.defender} role="defends" upTo={shown} offset={r.attacker.flipped.length} done={done} won={winner === r.defender} />
        </div>
        {done ? (
          <>
            <h2 className="fight-result">{winner ? `${card(winner.card).name} wins the fight` : 'Tie: nothing happens'}</h2>
            {touch && (
              <div className="touch-banner" role="status">
                <span className="touch-heart">♥</span>
                <span>{card(r.attacker.card).name}'s Memories touch {s.players[r.defender.player].name}!</span>
              </div>
            )}
            <FightRecap s={s} r={r} />
            <button type="button" className="btn primary" autoFocus onClick={(e) => { e.stopPropagation(); onClose() }}>Continue</button>
          </>
        ) : <div className="muted small">Tap to skip</div>}
      </div>
    </div>
  )
}

/** Both sides' numbers with every bonus named, the result, and what the fight caused. */
function FightRecap({ s, r }: { s: GameState; r: FightResult }) {
  const { sides, result, damage } = fightRecap(s, r)
  return (
    <div className="recap">
      <table>
        <thead>
          <tr><th />{sides.map((x) => <th key={x.role} className={x.won ? 'won' : ''}>{x.name}<div className="muted small">{x.role} · {x.player}</div></th>)}</tr>
        </thead>
        <tbody>
          <tr><th>Roll</th>{sides.map((x) => <td key={x.role}>{x.roll}</td>)}</tr>
          <tr><th>Base</th>{sides.map((x) => <td key={x.role}>{x.base}</td>)}</tr>
          <tr>
            <th>Bonus</th>
            {sides.map((x) => (
              <td key={x.role}>{x.parts.length ? x.parts.map((p, i) => <div key={i}>{signed(p.n)} {p.label}</div>) : <span className="muted">none</span>}</td>
            ))}
          </tr>
          <tr className="recap-total"><th>Total</th>{sides.map((x) => <td key={x.role}>{x.total}{x.won ? ' ✓' : ''}</td>)}</tr>
        </tbody>
      </table>
      <div className="recap-result">{result}</div>
      {damage.length > 0 && (
        <>
          <div className="recap-head">Damage report</div>
          <ul className="recap-damage">{damage.map((d, i) => <li key={i}><span className="recap-icon">{d.icon}</span>{d.text}</li>)}</ul>
        </>
      )}
    </div>
  )
}

function RevealSide({ s, x, role, upTo, offset, done, won }: {
  s: GameState; x: FightSide; role: string; upTo: number; offset: number; done: boolean; won: boolean
}) {
  return (
    <div className={`fside ${done ? (won ? 'won' : 'lost') : ''}`}>
      <div className="muted">{s.players[x.player].name} · {role}</div>
      <CardView card={card(x.card)} size="md" />
      <div className="fmode">{x.mode === 'sure' ? 'Sure hit' : `Flips ${x.flips}${x.surged ? ` ⚡+${x.surged}` : ''}`}</div>
      {x.dared ? <div className={`dare-tag ${x.paid ? 'paid' : ''}`}>Dared +{x.dared}{x.paid ? ' · paid a Value' : ''}</div> : null}
      {x.mode === 'flip' && (
        <div className="flipped">
          {x.flipped.map((c, i) => (offset + i < upTo ? (
            <div key={c.uid} className={`flipcard ${hasHeartMark(c) ? 'heart' : ''}`} title={cardName(card(c)) + (hasHeartMark(c) ? ' · Heart mark' : '')}>
              <CardView card={card(c)} size="xs" />
              {hasHeartMark(c) && <span className="flip-heart" aria-label="Heart mark">♥</span>}
              {hasEclipseMark(c) && <span className="flip-eclipse" aria-label="Eclipse mark">☾</span>}
              {hasSurgeMark(c) && <span className="flip-surge" aria-label="Surge mark">⚡</span>}
              {hasShieldMark(c) && <span className="flip-shield" aria-label="Shield mark">◈</span>}
              <Stars n={card(c).stars} />
            </div>
          ) : <div key={c.uid} className="flipcard pending"><div className="card xs back" /></div>))}
          {x.flipped.length === 0 && <span className="muted">no cards</span>}
        </div>
      )}
      <div className={`total ${done ? 'in' : 'hidden'}`}>
        {x.bonus ? `${x.base} ${x.bonus > 0 ? '+' : '−'} ${Math.abs(x.bonus)} = ` : ''}<b>{x.total}</b>
      </div>
    </div>
  )
}
