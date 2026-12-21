import { useEffect, useState } from 'react'
import { cardName } from '../game/cards'
import {
  bonusParts, canActivate, canWhisper, card, dareNeed, findStory, fightBonus, scoreFight, flipsFor, defenseFlips, hasEclipseMark, hasHeartMark, hasShieldMark, hasSurgeMark, RULES, sureOf, top,
  type Action, type BonusPart, type FightResult, type FightSide, type GameState, type PlayerIdx,
} from '../game/engine'
import { dareFlips } from '../game/scapes'
import { CardView, Stars } from './CardView'
import { fightRecap } from './recap'
import { loadAutoAdvance } from './settings'
import { sound } from '../audio/sound'
import { markCues } from '../audio/cues'
import { about, flipOdds } from './odds'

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
  const flips = flipsFor(s, mine) + defenseFlips(s, mine.uid, role)
  const odds = flipOdds(s, player, flips)
  const sure = sureOf(s, mine) + bonus
  const canTouch = RULES.memoriesTouch && role === 'attacker'
  return (
    <div className="overlay fight-overlay">
      <div className="dialog fight-dialog choose">
        <h2 className="fight-title">Fight</h2>
        <div className="vs">
          <FighterPower s={s} uid={atk.uid} player={f.attacker.player} role="attacker" you={player === f.attacker.player} />
          <span className="vs-mark">VS</span>
          <FighterPower s={s} uid={def.uid} player={f.defender.player} role="defender" you={player === f.defender.player} />
        </div>
        {(f.events ?? []).length > 0 && (
          <ul className="fight-events">{f.events!.map((e, i) => <li key={i}>{e}</li>)}</ul>
        )}
        <div className="choose-for">{s.players[player].name}, choose for <b>{card(mine).name}</b></div>
        <div className="mode-row">
          <button className="btn primary big mode-btn" onClick={() => act({ t: 'chooseMode', player, mode: 'sure' })}>
            <small>Sure hit</small><b>{sure}</b><span>a fixed total{RULES.sureWinsTies ? ', wins ties' : ''}</span>
          </button>
          <button className="btn big mode-btn flip" onClick={() => act({ t: 'chooseMode', player, mode: 'flip' })}>
            <small>Flip {flips}</small>
            <b>★{bonus ? <em className={bonus > 0 ? 'up' : 'down'}>{signed(bonus)}</em> : null}</b>
            <span>about {about(odds.avgStars + bonus)} on average</span>
            {canTouch && odds.hearts > 0 && <span className="mode-heart">♥ {Math.round(odds.heartChance * 100)}% to flip a Heart</span>}
          </button>
        </div>
        {canTouch && (
          <p className="touch-note"><span className="th">♥</span> Win with a Heart card among your flips and your Memories touch: you also reach the Essence.</p>
        )}
        <FightExtras s={s} player={player} act={act} />
        {player === f.attacker.player && <button className="btn ghost" onClick={() => act({ t: 'cancelAttack' })}>Cancel attack</button>}
      </div>
    </div>
  )
}

/** One fighter before the choice: the card, then every bonus as a chip, and what that makes of a sure hit and a flip. */
function FighterPower({ s, uid, player, role, you }: { s: GameState; uid: string; player: PlayerIdx; role: 'attacker' | 'defender'; you: boolean }) {
  const c = top(findStory(s, role === 'attacker' ? s.pendingFight!.attacker.storyId : s.pendingFight!.defender.storyId)!.story)
  const parts = bonusParts(s, uid, role)
  const bonus = fightBonus(s, uid, role)
  return (
    <div className={`fside power ${you ? 'you' : ''}`}>
      <div className="fs-who"><span>{s.players[player].name}</span> · {role === 'attacker' ? 'attacks' : 'defends'}</div>
      <CardView card={card(c)} size="md" />
      <div className={`pw-bonus ${bonus > 0 ? 'up' : bonus < 0 ? 'down' : 'none'}`} title={parts.length ? partsText(parts) : 'No bonus'}>
        <small>Bonus</small><b>{bonus ? signed(bonus) : '0'}</b>
      </div>
      <BonusChips parts={parts} />
      <div className="pw-line">
        <span title="Sure hit with the bonus">Sure <b>{sureOf(s, c) + bonus}</b></span>
        <span title="Cards flipped, plus the bonus">Flip <b>{flipsFor(s, c) + defenseFlips(s, c.uid, role)}</b>{bonus ? <> {signed(bonus)}</> : null}</span>
      </div>
    </div>
  )
}

/** Each bonus as its own chip: green adds, red takes away, grey is the +3 cap. */
export function BonusChips({ parts, none = 'no bonus' }: { parts: BonusPart[]; none?: string }) {
  if (!parts.length) return <div className="bchips"><span className="bchip none">{none}</span></div>
  return (
    <div className="bchips">
      {parts.map((p, i) => (
        <span key={i} className={`bchip ${p.label.startsWith('cap') ? 'cap' : p.n > 0 ? 'up' : 'down'}`}><b>{signed(p.n)}</b> {p.label}</span>
      ))}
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
      <Equation x={x} />
      {x.parts?.length ? <BonusChips parts={x.parts} /> : null}
    </div>
  )
  return (
    <div className="overlay fight-overlay">
      <div className="dialog dare fight-dialog">
        <h2 className="fight-title">Dare?</h2>
        <div className="vs">{side(attacker, 'attacks')}<span className="vs-mark">VS</span>{side(defender, 'defends')}</div>
        <p>
          <b>{card(mine.card).name}</b> isn't winning. Flip {n === 1 ? 'one more card' : `${n} more cards`}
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
  // phones: each side already shows its sum and bonus chips, so the full table folds away
  const [wide] = useState(() => typeof matchMedia !== 'function' || matchMedia('(min-width: 821px)').matches)
  return (
    <div className="recap">
      <details className="recap-table" open={wide}>
      <summary>Fight numbers</summary>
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
      </details>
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
      {done ? <Equation x={x} /> : <div className="total hidden" />}
      {done && x.parts?.length ? <BonusChips parts={x.parts} /> : null}
    </div>
  )
}

/** "2★ +1 = 3" or "Sure 3 +1 = 4": where the total comes from, the total biggest. */
function Equation({ x }: { x: FightSide }) {
  const base = x.mode === 'sure' ? <>{x.base}</> : <>{x.base}<span className="eq-star">★</span></>
  return (
    <div className="total in eq" aria-label={`Total ${x.total}`}>
      {x.bonus ? <span className="eq-parts">{base} <span className={x.bonus > 0 ? 'up' : 'down'}>{x.bonus > 0 ? '+' : '−'}{Math.abs(x.bonus)}</span> =</span> : null}
      <b>{x.total}</b>
    </div>
  )
}
