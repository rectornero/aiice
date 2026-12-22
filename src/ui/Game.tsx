import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { cardName, type Card as CardDef } from '../game/cards'
import { whoMustAct, type MatchSetup } from '../game/driver'
import {
  attackTargets, bonusParts, canActivate, canAttackPlayer, canEquip, canSwapEssence, canAttack, canChant, canContinue, canStart, card, fightBonus, findStory, flipsFor, other, powerBonus, RULES, sureOf, top, traitDetails, traitsOf,
  type Action, type CardInst, type GameState, type PlayerIdx, type Story, type TraitInfo,
} from '../game/engine'
import { BackEmblem, CardBack, CardDetails, CardText, CardView, PeekContext } from './CardView'
import { ChoiceBar, ChoiceModal, picksValid } from './ChoicePrompt'
import { FightChoice, FightReveal } from './FightView'
import { EssenceCall } from './EssenceCall'
import { FxLayer } from './fx/FxLayer'
import { SoundControl } from './SoundControl'
import { sound } from '../audio/sound'
import { tableCues, tableMusic } from '../audio/cues'
import { scapeAwake, scapeOf } from '../game/scapes'
import { useMatch, type MatchMode, type NetStatus } from './useMatch'
import { Coach, HelpButton } from './Learn'

const TRAITS = ['brave', 'inoffensive', 'charming', 'defender', 'pacifist', 'fated', 'starless', 'timeless', 'inspiring', 'stealth', 'sneaky', 'dual-striker', 'music']

type Sel =
  | { kind: 'hand'; uid: string }
  | { kind: 'chant'; uid: string }
  | { kind: 'story'; storyId: string }
  | null

const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`)

/** Game modes (Rival Road, Dream Draft): what the finale says and where its button goes, instead of the menu. */
export interface AfterGame {
  label: string
  /** a line under the result, e.g. the rival's reaction; won is from the local seat's side */
  note?: (won: boolean) => string
  done: (s: GameState) => void
}

export function Game({ setup, onExit, after, tutorial }: { setup: MatchSetup; onExit: () => void; after?: AfterGame; tutorial?: boolean }) {
  // cinematic call for each new hit on an Essence, after any fight reveal (the bot waits for it)
  const [shownHit, setShownHit] = useState(setup.initial.lastHit?.seq ?? 0)
  const { s, mode, act, undo, canUndo, reveal, dismissReveal, netStatus, botThinking } = useMatch(setup, shownHit)
  const [sel, setSel] = useState<Sel>(null)
  const [shownTo, setShownTo] = useState<PlayerIdx | null>(null)
  const [modal, setModal] = useState<null | { kind: 'memories' | 'discard' | 'essence'; player: PlayerIdx }>(null)
  const [picks, setPicks] = useState<string[]>([])
  const [choiceHidden, setChoiceHidden] = useState(false)
  const [peek, setPeek] = useState<CardDef | null>(null)
  // phones: the Chronicle is a sheet that opens from the turn badge
  const [logOpen, setLogOpen] = useState(false)
  // End turn with Entities that could still attack: the first tap asks, the second ends the turn
  const [confirmEnd, setConfirmEnd] = useState(false)
  const peekable = typeof matchMedia === 'function' && matchMedia('(hover: hover) and (min-width: 821px)').matches
  const logRef = useRef<HTMLDivElement>(null)
  // the turn banner sweeps in when the turn changes, not when the table opens
  const firstTurn = useRef(`${setup.initial.turn}-${setup.initial.active}`)

  // Hot-seat: the viewer is whoever must act (after the curtain). Vs bot / online: always the local seat.
  const localSeat = mode === 'hotseat' ? null : (setup.seats.indexOf('local') as PlayerIdx)
  const must = whoMustAct(s)
  const me: PlayerIdx = localSeat ?? must ?? s.active
  const foe = other(me)
  const canAct = must === me
  const curtain = mode === 'hotseat' && shownTo !== me && s.winner === null

  const ch = s.choices[0] ?? null
  const myChoice = ch && ch.player === me ? ch : null

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight })
  }, [s.log.length])
  // sounds for what just changed on the table, and the music for where the game stands
  const prevState = useRef(s)
  useEffect(() => {
    tableCues(prevState.current, s, localSeat).forEach((c, i) => sound.play(c, { delay: i * 0.08 }))
    prevState.current = s
    sound.music(tableMusic(s))
  }, [s, localSeat])
  // Any change of state starts a fresh selection for the current choice.
  useEffect(() => {
    setPicks([])
    setChoiceHidden(false)
    setConfirmEnd(false)
  }, [s])
  useEffect(() => {
    if (!confirmEnd) return
    const id = setTimeout(() => setConfirmEnd(false), 4000)
    return () => clearTimeout(id)
  }, [confirmEnd])

  // Keyboard: E ends the turn, F goes to the Fight step, Esc closes the selection.
  const keys = useRef<(e: KeyboardEvent) => void>(() => {})
  const endTurnRef = useRef<() => void>(() => {})
  keys.current = (e) => {
    if (e.target instanceof HTMLElement && e.target.closest('input, select, textarea')) return
    if (e.key === 'Escape') setSel(null)
    const free = canAct && !ch && !s.pendingFight && s.active === me && !modal
    if (!free || e.ctrlKey || e.metaKey || e.altKey) return
    if (e.key === 'e' || e.key === 'E') endTurnRef.current()
    if ((e.key === 'f' || e.key === 'F') && s.phase === 'main') act({ t: 'toFight' })
  }
  useEffect(() => {
    const h = (e: KeyboardEvent) => keys.current(e)
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])

  const leave = () => {
    if (mode === 'online') setup.net?.leave()
    onExit()
  }

  const revealView = reveal && <FightReveal key={JSON.stringify(reveal)} s={s} r={reveal} onClose={dismissReveal} />
  const hit = s.lastHit && s.lastHit.seq > shownHit && !reveal ? s.lastHit : null
  const callView = hit && <EssenceCall key={hit.seq} s={s} hit={hit} onDone={() => setShownHit(hit.seq)} />
  // the last word: a fanfare for the winner's side, a falling horn for the loser's
  const finale = s.winner !== null && !reveal && !hit
  const won = localSeat === null || s.winner === localSeat
  useEffect(() => {
    if (finale) sound.play(won ? 'victory' : 'defeat')
  }, [finale, won])

  if (curtain) {
    const sub = ch ? `${s.players[ch.player].name} must choose` : s.pendingFight?.sides ? 'Fight! Dare or hold?' : s.pendingFight ? 'Fight! The defender chooses' : `Turn ${s.turn}`
    return (
      <>
        <div className="curtain" onClick={() => { setShownTo(me); setSel(null) }}>
          <div>
            <div className="muted">{sub}</div>
            <h2>Pass to {s.players[me].name}</h2>
            <p>Tap when {s.players[me].name} is ready. Hands stay hidden.</p>
          </div>
        </div>
        {revealView}
        {callView}
      </>
    )
  }

  const toggle = (uid: string) => {
    if (!myChoice) return
    setPicks((p) => (p.includes(uid) ? p.filter((x) => x !== uid) : myChoice.max === 1 ? [uid] : p.length < myChoice.max ? [...p, uid] : p))
  }
  const confirm = () => {
    if (myChoice && picksValid(myChoice, picks)) act({ t: 'choose', player: me, picks })
  }
  const fieldChoice = myChoice?.zone === 'field' ? myChoice : null

  const myMove = canAct && !ch && !s.pendingFight && s.active === me
  const mainStep = myMove && s.phase === 'main'
  const mine = s.players[me]
  /** a card in your Thoughts that you can play now (start or continue a Story, add a Word, equip a Relic) */
  const playableNow = (c: CardInst) => mainStep && (canStart(s, me, c) || !canChant(s, me, c) || mine.stories.some((st) => canContinue(s, me, c, st) || !canEquip(s, me, c, st)))
  const playableCount = mine.thoughts.filter(playableNow).length
  // Entities that can still attack this turn (in the Main step: once you go to the Fight step)
  const asFight = s.phase === 'fight' ? s : { ...s, phase: 'fight' as const }
  const attackReady = myMove ? mine.stories.filter((st) => !canAttack(asFight, st) && (attackTargets(asFight, foe).length > 0 || canAttackPlayer(asFight, st))) : []
  // a card picked from your Thoughts: where it can go lights up on the board, and tapping there plays it
  const handCard = mainStep && sel?.kind === 'hand' ? mine.thoughts.find((x) => x.uid === sel.uid) ?? null : null
  const playsOn = (st: Story) => !!handCard && (canContinue(s, me, handCard, st) || !canEquip(s, me, handCard, st))
  const playOn = (st: Story) => {
    if (!handCard) return
    act(canContinue(s, me, handCard, st) ? { t: 'continue', uid: handCard.uid, storyId: st.id } : { t: 'equip', uid: handCard.uid, storyId: st.id })
    setSel(null)
  }
  const startHere = handCard && canStart(s, me, handCard) ? () => { act({ t: 'imagineNew', uid: handCard.uid }); setSel(null) } : undefined
  const chantHere = handCard && !canChant(s, me, handCard) ? () => { act({ t: 'chant', uid: handCard.uid }); setSel(null) } : undefined
  const endTurn = () => {
    if (!myMove) return
    if (attackReady.length && !confirmEnd) { setConfirmEnd(true); return }
    act({ t: 'endTurn' })
    setSel(null)
    setConfirmEnd(false)
  }
  endTurnRef.current = endTurn

  // Fight step: tapping one of your ready Entities arms it; tapping an enemy Entity then attacks it.
  const fighting = canAct && !ch && s.phase === 'fight' && s.active === me && !s.pendingFight
  const armed = fighting && sel?.kind === 'story' ? s.players[me].stories.find((st) => st.id === sel.storyId && !canAttack(s, st)) : undefined
  const glow = (st: Story, owner: PlayerIdx): Glow => {
    if (fieldChoice) {
      const uid = top(st).uid
      return picks.includes(uid) ? 'picked' : fieldChoice.options.includes(uid) ? 'option' : undefined
    }
    if (handCard) return owner === me && playsOn(st) ? 'play' : 'rest'
    if (!fighting) return undefined
    if (owner === me) return canAttack(s, st) ? undefined : 'ready'
    return armed && attackTargets(s, foe).includes(st) ? 'target' : undefined
  }
  const clickStory = (st: Story, owner: PlayerIdx) => {
    if (fieldChoice?.options.includes(top(st).uid)) toggle(top(st).uid)
    else if (owner === me && playsOn(st)) playOn(st)
    else if (owner === foe && armed && attackTargets(s, foe).includes(st)) {
      act({ t: 'attack', storyId: armed.id, target: st.id })
      setSel(null)
    } else setSel({ kind: 'story', storyId: st.id })
  }
  const attackPlayer = () => {
    if (armed) act({ t: 'attack', storyId: armed.id, target: 'player' })
    setSel(null)
  }
  // Fight step: what each Entity brings as a sure hit (with its bonus), and once an attacker is armed, the match-up
  const preview = (st: Story, owner: PlayerIdx): ReactNode => {
    if (!fighting || fieldChoice) return null
    const t = top(st)
    if (owner === me) {
      if (canAttack(s, st)) return null
      const n = sureOf(s, t) + fightBonus(s, t.uid, 'attacker')
      return <span className="pw-tag atk" title={`Sure hit when it attacks: ${n}`}>⚔ {n}</span>
    }
    if (!attackTargets(s, foe).includes(st)) return null
    const theirs = sureOf(s, t) + fightBonus(s, t.uid, 'defender')
    if (!armed) return <span className="pw-tag def" title={`Sure hit when it defends: ${theirs}`}>🛡 {theirs}</span>
    const a = top(armed)
    const mine = sureOf(s, a) + fightBonus(s, a.uid, 'attacker')
    return (
      <span className={`pw-tag vs ${mine > theirs ? 'good' : mine < theirs ? 'bad' : 'even'}`}
        title={`Sure hits: your ${card(a).name} ${mine} against ${card(t).name} ${theirs}`}>{mine}<i>vs</i>{theirs}</span>
    )
  }

  const selected = (() => {
    if (!sel) return null
    if (sel.kind === 'hand') {
      const c = s.players[me].thoughts.find((x) => x.uid === sel.uid)
      return c ? { kind: 'hand' as const, c } : null
    }
    if (sel.kind === 'chant') {
      const c = s.players.flatMap((p) => p.chants).find((x) => x.uid === sel.uid)
      return c ? { kind: 'chant' as const, c } : null
    }
    const f = findStory(s, sel.storyId)
    return f ? { kind: 'story' as const, ...f, c: top(f.story) } : null
  })()

  const turnKey = `${s.turn}-${s.active}`
  const showBanner = s.winner === null && turnKey !== firstTurn.current && !s.choices.some((c) => c.prompt.startsWith('Setup'))
  const myTurn = s.active === me

  return (
    <PeekContext.Provider value={peekable ? setPeek : null}>
    <div className={`game table ${selected ? 'sheet-open' : ''} ${myTurn ? 'my-turn' : 'their-turn'} phase-${s.phase} ${armed ? 'armed' : ''}`}>
      {showBanner && <TurnBanner key={turnKey} text={myTurn ? (mode === 'hotseat' ? `${s.players[me].name}'s turn` : 'Your turn') : `${s.players[s.active].name}'s turn`} mine={myTurn} turn={s.turn} />}
      <div className="mat">
        <PlayerPlate s={s} p={foe} mine={false} openPile={(kind) => setModal({ kind, player: foe })} />
        <Field s={s} p={foe} mine={false} sel={sel} glow={glow} preview={preview} clickStory={clickStory} clickChant={(uid) => setSel({ kind: 'chant', uid })} />
        <div className="midbar">
          <div className="turninfo">
            <button type="button" className={`turn-no ${logOpen ? 'on' : ''}`} onClick={() => setLogOpen((o) => !o)} title="Turn · tap for the Chronicle" aria-expanded={logOpen} aria-label={`Turn ${s.turn}. Show the Chronicle`}><small>Turn</small>{s.turn}</button>
            <span className="steps" aria-label={s.phase === 'main' ? 'Main step' : 'Fight step'}>
              <span className={`step ${s.phase === 'main' ? 'on' : ''}`}>Main</span>
              <span className={`step ${s.phase === 'fight' ? 'on fight' : ''}`}>Fight</span>
            </span>
            <ModeTag mode={mode} net={netStatus} />
          </div>
          <div className="mid-hint">
            {myChoice ? (
              <ChoiceBar ch={myChoice} picks={picks} onConfirm={confirm}
                onShowCards={myChoice.zone !== 'field' && choiceHidden ? () => setChoiceHidden(false) : undefined} />
            ) : (
              <HintBar s={s} me={me} mode={mode} botThinking={botThinking} armed={armed} attackPlayer={attackPlayer}
                confirmEnd={confirmEnd ? attackReady.length : 0} handCard={handCard && (startHere || chantHere || mine.stories.some(playsOn)) ? handCard : null} />
            )}
          </div>
          <div className="mid-util">
            {mode !== 'online' && <button className="btn icon" disabled={!canUndo} onClick={() => { undo(); setSel(null) }} title="Undo your last action" aria-label="Undo">↶</button>}
            <SoundControl />
            <HelpButton />
            <button className="btn icon" onClick={leave} title="Leave the table" aria-label="Leave">⏻</button>
          </div>
          <div className="mid-actions">
            {/* one obvious next step: Fight once nothing is left to play, End turn once nothing can attack */}
            {mainStep && attackReady.length > 0 && (
              <button className={`btn fight-btn ${playableCount === 0 ? 'next' : ''}`} onClick={() => { act({ t: 'toFight' }); setSel(null) }}
                title={`Go to the Fight step (F): ${attackReady.length} ${attackReady.length === 1 ? 'Entity' : 'Entities'} can attack`}>⚔<span> Fight</span></button>
            )}
            {myMove && (
              <button className={`btn end-turn ${confirmEnd ? 'confirm' : ''} ${!confirmEnd && (attackReady.length > 0 || playableCount > 0) ? 'soft' : ''}`}
                title={attackReady.length ? `End your turn (E): ${attackReady.length} can still attack` : 'End your turn (E)'} onClick={endTurn}>
                {confirmEnd ? 'End anyway' : 'End turn'}
              </button>
            )}
          </div>
        </div>
        <Field s={s} p={me} mine sel={sel} glow={glow} preview={preview} clickStory={clickStory} clickChant={(uid) => setSel({ kind: 'chant', uid })}
          startHere={startHere} chantHere={chantHere} />
        <PlayerPlate s={s} p={me} mine openPile={(kind) => setModal({ kind, player: me })} />
        {tutorial && <Coach s={s} busy={!!reveal || !!hit} />}
      </div>
      <div className="hand" style={{ '--n': s.players[me].thoughts.length } as CSSProperties} aria-label="Your Thoughts (hand)">
        {s.players[me].thoughts.map((c, i, all) => {
          const playable = playableNow(c)
          return (
            <div key={c.uid} data-card={c.cardId} className={`hand-slot ${playable ? 'playable' : myMove ? 'idle' : ''}`} style={{ '--i': i - (all.length - 1) / 2 } as CSSProperties}>
              <CardView card={card(c)} size="md" selected={sel?.kind === 'hand' && sel.uid === c.uid}
                badge={playable ? '▲' : undefined} onClick={() => setSel({ kind: 'hand', uid: c.uid })} />
            </div>
          )
        })}
        {s.players[me].thoughts.length === 0 && <div className="muted pad">No cards in your Thoughts.</div>}
      </div>

      <aside className={`side ${selected ? 'has-sel' : ''} ${logOpen ? 'log-open' : ''}`}>
        {selected ? (
          <div className="selpanel">
            <button className="btn ghost sm sel-close" onClick={() => setSel(null)} aria-label="Close">✕</button>
            <CardDetails card={card(selected.c)} />
            {selected.kind === 'hand' && <HandActions s={s} me={me} c={selected.c} canPlay={myMove} act={act} done={() => setSel(null)} />}
            {selected.kind === 'story' && (
              <StoryActions s={s} me={me} owner={selected.player} story={selected.story} canPlay={myMove} act={act} done={() => setSel(null)} />
            )}
          </div>
        ) : peek ? (
          <div className="selpanel peek"><CardDetails card={peek} /></div>
        ) : (
          <div className="side-empty">
            <BackEmblem />
            <p>Hover a card to read it. Tap a card to act with it.</p>
            <p className="small">On your turn, glowing cards can be played now. Pick one, then tap a glowing slot.</p>
          </div>
        )}
        <details className="log-wrap" open>
          <summary>Chronicle<button type="button" className="btn ghost sm log-close" onClick={(e) => { e.preventDefault(); setLogOpen(false) }} aria-label="Close the Chronicle">✕</button></summary>
          <div className="log" ref={logRef}>
            {s.log.map((l, i) => <div key={i} className={l.startsWith('—') ? 'log-turn' : ''}>{l}</div>)}
          </div>
        </details>
      </aside>

      <ChronicleToast s={s} show={s.active === me && s.winner === null} />
      {s.pendingFight && !ch && must === me && <FightChoice s={s} player={me} act={act} />}
      {myChoice && myChoice.zone !== 'field' && !choiceHidden && (
        <ChoiceModal s={s} ch={myChoice} picks={picks} toggle={toggle} onConfirm={confirm} onHide={() => setChoiceHidden(true)}
          onPick={(p) => act({ t: 'choose', player: me, picks: p })} />
      )}
      <FxLayer s={s} me={me} viewer={localSeat} />
      {revealView}
      {callView}
      {finale && s.winner !== null && (
        <div className={`overlay finale ${localSeat === null || s.winner === localSeat ? 'won' : 'lost'}`}>
          <div className="dialog center">
            <div className="finale-heart" aria-hidden="true">♥</div>
            <div className="finale-word">{localSeat === null ? 'The Heart is reached' : s.winner === localSeat ? 'Victory' : 'Defeat'}</div>
            <h2>{s.players[s.winner].name} wins</h2>
            <p className="muted">{s.players[other(s.winner)].name} shares their Heart.</p>
            {after?.note && <p className="finale-note">“{after.note(won)}”</p>}
            {after ? <button className="btn primary big" onClick={() => after.done(s)}>{after.label}</button> : <button className="btn primary big" onClick={leave}>Back to menu</button>}
          </div>
        </div>
      )}
      {modal && <PileModal s={s} me={me} {...modal} act={act} close={() => setModal(null)} />}
    </div>
    </PeekContext.Provider>
  )
}

function ModeTag({ mode, net }: { mode: MatchMode; net: NetStatus }) {
  if (mode === 'hotseat') return null
  if (mode === 'bot') return <span className="tag">vs Bot</span>
  const label = net === 'connected' ? 'Online' : net === 'reconnecting' ? 'Reconnecting…' : 'Offline'
  return <span className={`tag net ${net}`}>● {label}</span>
}

/** What the viewer can do now, in one line. */
function HintBar({ s, me, mode, botThinking, armed, attackPlayer, confirmEnd, handCard }: {
  s: GameState; me: PlayerIdx; mode: MatchMode; botThinking: boolean; armed?: Story; attackPlayer: () => void
  /** End turn was tapped once while this many Entities can still attack */
  confirmEnd: number
  /** a card picked from the hand that a glowing slot can play */
  handCard: CardInst | null
}) {
  const hint = confirmEnd
    ? <>{confirmEnd} can still attack. <b>End anyway</b>?</>
    : handCard ? <>Tap a glowing slot to play <b>{card(handCard).name}</b></>
    : hintFor(s, me, mode, botThinking, armed, attackPlayer)
  if (!hint) return null
  return (
    <div className={`hintbar ${botThinking ? 'thinking' : ''} ${confirmEnd ? 'warn' : ''}`}>
      {Array.isArray(hint) ? hint.map((h, i) => <span key={i} className="hint-item">{h}</span>) : hint}
    </div>
  )
}

function hintFor(s: GameState, me: PlayerIdx, mode: MatchMode, botThinking: boolean, armed: Story | undefined, attackPlayer: () => void): ReactNode | string[] {
  if (s.winner !== null) return null
  const must = whoMustAct(s)
  if (must !== me && must !== null) {
    // while the other side plays, the latest line of the Chronicle says what just happened (phones hide the Chronicle)
    const last = [...s.log].reverse().find((l) => !l.startsWith('—'))
    const who = botThinking ? `${s.players[must].name} is thinking…` : `Waiting for ${s.players[must].name}…`
    return <><span className="hint-who">{who}</span>{last && <span className="hint-last" key={s.log.length}>{last}</span>}</>
  }
  if (s.choices.length) return null
  if (s.pendingFight?.sides) return 'Dare: flip more, or hold?'
  if (s.pendingFight) return 'Choose: sure hit or flip'
  const pl = s.players[me]
  if (s.phase === 'main') {
    const items: string[] = []
    const chapters = [...new Set(pl.thoughts.filter((c) => pl.stories.some((st) => canContinue(s, me, c, st))).map((c) => card(c).chapter))].sort()
    if (chapters.length) items.push(`Continue a Story with a Chapter ${chapters.join(' or ')}`)
    if (pl.thoughts.some((c) => canStart(s, me, c))) items.push('Start a Story with a Chapter 1')
    if (pl.thoughts.some((c) => !canChant(s, me, c))) items.push('Add a Word to your Chant')
    if (pl.essenceStack.some((e) => !canSwapEssence(s, me, e.c.uid))) items.push('Swap a revealed Value')
    const fightState = { ...s, phase: 'fight' as const }
    const ready = pl.stories.filter((st) => !canAttack(fightState, st)).length
    if (ready && !items.length) items.push(`Nothing left to play: go to Fight (${ready} can attack)`)
    else if (ready) items.push('Go to Fight')
    if (!items.length) items.push('Nothing left to play: end your turn')
    return items.slice(0, 3)
  }
  const foe = s.players[other(me)]
  if (armed) {
    const guarded = foe.stories.length > attackTargets(s, other(me)).length
    const direct = canAttackPlayer(s, armed) && <button className="btn danger sm" onClick={attackPlayer}>⚔ Attack {foe.name} directly</button>
    return foe.stories.length > 0 ? <>Tap {guarded ? 'a glowing defender' : 'an enemy Entity'} to attack it with <b>{card(top(armed)).name}</b>{direct && <> or {direct}</>}</> : direct
  }
  if (pl.stories.some((st) => !canAttack(s, st))) return 'Tap a glowing Entity to pick your attacker'
  return 'Every Entity has attacked: end your turn'
}

type Glow = 'ready' | 'target' | 'option' | 'picked' | 'play' | 'rest' | undefined

/** The player's plate: name, Essence (5 Values, then the Heart), and the piles. */
function PlayerPlate({ s, p, mine, openPile }: {
  s: GameState; p: PlayerIdx; mine: boolean; openPile: (k: 'memories' | 'discard' | 'essence') => void
}) {
  const pl = s.players[p]
  const topDiscard = pl.discard[pl.discard.length - 1]
  const danger = pl.essence === 0
  return (
    <section className={`plate ${mine ? 'mine' : 'theirs'} ${s.active === p ? 'active' : ''}`} aria-label={`${pl.name}'s plate`}>
      <div className="plate-name">
        <span className="sigil" aria-hidden="true">{pl.name.slice(0, 1).toUpperCase()}</span>
        <span className="pname">{pl.name}</span>
        {s.active === p && <span className="active-dot" title="Their turn" />}
      </div>
      <button type="button" data-fx={`essence-${p}`} className={`essence ${danger ? 'danger' : ''}`} title={`Essence: ${pl.lost} of ${pl.lost + pl.essence} Values revealed, then the Heart. Tap to see them.`} onClick={() => openPile('essence')}>
        <span className="ess-label">Essence</span>
        <span className="ess-row">
          {Array.from({ length: pl.lost }, (_, i) => <span key={`l${i}`} className="ess val up" title="revealed Value" />)}
          {Array.from({ length: pl.essence }, (_, i) => <span key={i} className="ess val" title="face-down Value" />)}
          <span className={`ess heart ${danger ? 'beat' : ''}`} title="Heart">♥</span>
        </span>
        <span className="ess-count">{pl.essence} left</span>
      </button>
      <ScapeTile s={s} p={p} />
      <div className="piles">
        <button type="button" className="pile" disabled={!mine} onClick={() => openPile('memories')} title="Memories (deck)">
          <CardBack size="xs" still /><span className="pile-n">{pl.memories.length}</span><span className="pile-l">Memories</span>
        </button>
        <button type="button" className="pile" onClick={() => openPile('discard')} title="Reverie (discard pile)">
          {topDiscard ? <CardView card={card(topDiscard)} size="xs" still /> : <span className="card xs empty-pile" />}
          <span className="pile-n">{pl.discard.length}</span><span className="pile-l">Reverie</span>
        </button>
        {!mine && (
          <div className="pile foe-hand" title="Cards in their Thoughts">
            <span className="mini-fan">{Array.from({ length: Math.min(pl.thoughts.length, 7) }, (_, i) => <i key={i} style={{ '--i': i } as CSSProperties} />)}</span>
            <span className="pile-n">{pl.thoughts.length}</span><span className="pile-l">Thoughts</span>
          </div>
        )}
      </div>
    </section>
  )
}

/** The player's home Scape: an always-on perk, and an awakened perk once 3 Values are revealed. */
function ScapeTile({ s, p }: { s: GameState; p: PlayerIdx }) {
  const sc = scapeOf(s, p)
  if (!sc) return null
  const awake = scapeAwake(s, p)
  const revealed = s.players[p].essenceStack.filter((e) => e.up).length
  return (
    <details className={`scape dom-${sc.domain.toLowerCase()} ${awake ? 'awake' : ''}`} style={sc.image ? { '--scape-img': `url(${sc.image})` } as CSSProperties : undefined}>
      <summary title={`${sc.name}: ${sc.always} Awakened: ${sc.awakened}`}>
        <span className="scape-kind">Scape{awake ? ' · awakened' : ''}</span>
        <span className="scape-name">{sc.name}</span>
      </summary>
      <div className="scape-body">
        <div className="scape-line"><b>Always</b> {sc.always}</div>
        <div className={`scape-line ${awake ? 'on' : 'off'}`}><b>Awakened</b> {sc.awakened}{!awake && <span className="muted"> ({revealed}/{RULES.scapeAwakenAt} Values revealed)</span>}</div>
        {sc.flavor && <div className="flavor small">“{sc.flavor}”</div>}
      </div>
    </details>
  )
}

/** A player's two rows of 3 slots: Stories (Entities) and the Chant (Words). */
function Field({ s, p, mine, sel, glow, preview, clickStory, clickChant, startHere, chantHere }: {
  s: GameState; p: PlayerIdx; mine: boolean; sel: Sel
  /** a card is picked from the hand: the first free Story / Chant slot plays it */
  startHere?: () => void; chantHere?: () => void
  glow: (st: Story, owner: PlayerIdx) => Glow
  preview: (st: Story, owner: PlayerIdx) => ReactNode
  clickStory: (st: Story, owner: PlayerIdx) => void
  clickChant: (uid: string) => void
}) {
  const pl = s.players[p]
  const sc = scapeOf(s, p)
  const stories = (
    <div className="row3 stories" aria-label={`${pl.name}'s Stories`}>
      {pl.stories.map((st) => <StoryView key={st.id} s={s} st={st} glow={glow(st, p)} tag={preview(st, p)} selected={sel?.kind === 'story' && sel.storyId === st.id} onClick={() => clickStory(st, p)} />)}
      {Array.from({ length: Math.max(0, RULES.maxStories - pl.stories.length) }, (_, i) => i === 0 && startHere
        ? <button key={i} type="button" className="slot play" onClick={startHere}><span>Imagine here</span></button>
        : <div key={i} className="slot"><span>Story</span></div>)}
    </div>
  )
  const chants = (
    <div className="row3 chants" aria-label={`${pl.name}'s Chant row`}>
      {pl.chants.map((c) => (
        <CardView key={c.uid} card={card(c)} size="sm" tile selected={sel?.kind === 'chant' && sel.uid === c.uid} onClick={() => clickChant(c.uid)} />
      ))}
      {Array.from({ length: Math.max(0, RULES.maxChants - pl.chants.length) }, (_, i) => i === 0 && chantHere
        ? <button key={i} type="button" className="slot chant-slot play" onClick={chantHere}><span>Add Word</span></button>
        : <div key={i} className="slot chant-slot"><span>{i === 0 ? `Echo ${pl.chants.length + 1}` : 'Word'}</span></div>
      )}
    </div>
  )
  return (
    <section className={`field ${mine ? 'mine' : 'theirs'} ${s.active === p ? 'active' : ''} ${sc ? `scape-${sc.domain.toLowerCase()}` : ''} ${scapeAwake(s, p) ? 'awake' : ''}`}
      style={sc?.image ? { '--scape-img': `url(${sc.image})` } as CSSProperties : undefined}>
      {mine ? <>{stories}{chants}</> : <>{chants}{stories}</>}
    </section>
  )
}

/** After each action, the new lines of the Chronicle for a moment (phones hide the Chronicle). */
function ChronicleToast({ s, show }: { s: GameState; show: boolean }) {
  const seen = useRef(s.log.length)
  const [toast, setToast] = useState<{ key: number; lines: string[] } | null>(null)
  useEffect(() => {
    const added = s.log.slice(seen.current).filter((l) => !l.startsWith('—'))
    seen.current = s.log.length
    if (show && added.length) setToast({ key: s.log.length, lines: added.slice(-2) })
  }, [s.log, show])
  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => setToast(null), 3400)
    return () => clearTimeout(id)
  }, [toast])
  if (!toast) return null
  return (
    <div className="chron-toast" key={toast.key} role="status" aria-live="polite">
      {toast.lines.map((l, i) => <div key={i}>{l}</div>)}
    </div>
  )
}

/** A short sweep across the table when the turn changes. */
function TurnBanner({ text, mine, turn }: { text: string; mine: boolean; turn: number }) {
  const [on, setOn] = useState(true)
  useEffect(() => {
    const id = setTimeout(() => setOn(false), 1500)
    return () => clearTimeout(id)
  }, [])
  if (!on) return null
  return (
    <div className={`turn-banner ${mine ? 'mine' : ''}`} aria-live="polite">
      <div><small>Turn {turn}</small>{text}</div>
    </div>
  )
}

/** "brave · 2 turns" (full) or "brave·2" (short, on the board). */
function traitLabel(s: GameState, t: TraitInfo, short: boolean) {
  if (t.untilTurn === undefined) return t.name
  const n = t.untilTurn - s.turn + 1
  if (short) return `${t.name}·${n}`
  return `${t.name} · ${n === 1 ? 'this turn' : `${n} turns`}`
}

function TraitChips({ s, uid, short, max }: { s: GameState; uid: string; short?: boolean; max?: number }) {
  const all = traitDetails(s, uid)
  // on the board, a few chips and a "+N": the art stays visible, the inspector lists them all
  const shown = max !== undefined && all.length > max ? all.slice(0, max - 1) : all
  const rest = all.slice(shown.length)
  return (
    <>
      {rest.length > 0 && <span className="chip more" title={rest.map((t) => traitLabel(s, t, false)).join(', ')}>{rest.length} more</span>}
      {shown.map((t, i) => (
        <span key={`${t.name}${i}`} className={`chip ${t.source === 'continuous' ? 'cont' : ''} ${t.untilTurn !== undefined ? 'temp' : ''}`}
          title={`${t.name}${t.source === 'continuous' ? ' (while imagined)' : ''}${t.untilTurn !== undefined ? ` until end of turn ${t.untilTurn}` : ''}`}>
          {traitLabel(s, t, !!short)}
        </span>
      ))}
    </>
  )
}

function StoryView({ s, st, glow, tag, selected, onClick }: { s: GameState; st: Story; glow: Glow; tag?: ReactNode; selected: boolean; onClick: () => void }) {
  const t = top(st)
  const bonus = powerBonus(s, t.uid)
  const spent = s.usesSpent[t.uid] ?? 0
  const uses = card(t).uses
  return (
    <div className={`story ${glow ?? ''}`} data-story-id={st.id}>
      {(st.cards.length > 1 || !!st.lost?.length) && (
        <div className="story-depth">
          {st.lost?.map((c) => <span key={c.uid} className="lost" title="told Chapter (face down)">✕</span>)}
          {st.cards.slice(0, -1).map((c) => <span key={c.uid}>Ch{card(c).chapter}</span>)}
        </div>
      )}
      <CardView card={card(t)} size="sm" selected={selected} onClick={onClick}
        dim={st.attackedTurn === s.turn}
        badge={glow === 'picked' ? '✓' : bonus ? <span className={`bp ${bonus > 0 ? 'up' : 'down'}`} title={`Bonus: ${bonusText(s, t.uid)}`}>{signed(bonus)}</span> : undefined}
        extra={
          <>
            <div className="chips">
              <TraitChips s={s} uid={t.uid} short max={2} />
              {uses ? <span className="chip uses">{'{'}{uses - spent}{'}'}</span> : null}
              {st.relic && <span className="chip relic" title={`Relic: ${cardName(card(st.relic))}`}>⚱ {card(st.relic).name}</span>}
            </div>
            {tag && <div className="story-tag">{tag}</div>}
          </>
        } />
    </div>
  )
}

/** "+1 permanent, +2 this turn, +1 while imagined" */
/** brave / charming / inoffensive only count in fights, so they are not in the bonus: say when they apply. */
function roleHint(traits: string[]) {
  if (!RULES.braveCharming) return ''
  const hints: string[] = []
  if (traits.includes('brave')) hints.push('+1 when attacking (brave)')
  if (traits.includes('inoffensive')) hints.push('−1 when attacking (inoffensive)')
  if (traits.includes('charming')) hints.push('+1 when defending (charming)')
  return hints.join(', ')
}

/** " · defends at +2 (+1 Familiar Kuro won, +1 charming)" for attack buttons */
function fightBonusText(s: GameState, uid: string, role: 'attacker' | 'defender') {
  const parts = bonusParts(s, uid, role)
  const n = parts.reduce((t, p) => t + p.n, 0)
  return parts.length ? ` · ${role === 'defender' ? 'defends' : 'attacks'} at ${signed(n)} (${parts.map((p) => `${signed(p.n)} ${p.label}`).join(', ')})` : ''
}

function bonusText(s: GameState, uid: string) {
  return bonusParts(s, uid).map((p) => `${signed(p.n)} ${p.label}`).join(', ')
}

function HandActions({ s, me, c, canPlay, act, done }: {
  s: GameState; me: PlayerIdx; c: CardInst; canPlay: boolean; act: (a: Action) => void; done: () => void
}) {
  const myTurn = canPlay && s.phase === 'main'
  const conts = s.players[me].stories.filter((st) => canContinue(s, me, c, st))
  const noChant = card(c).type === 'Word' ? canChant(s, me, c) : null
  return (
    <div className="actions">
      {myTurn && card(c).type === 'Relic' && s.players[me].stories.filter((st) => !canEquip(s, me, c, st)).map((st) => (
        <button key={st.id} className="btn gold" onClick={() => { act({ t: 'equip', uid: c.uid, storyId: st.id }); done() }}>
          ⚱ Equip to {card(top(st)).name}'s Story{st.relic ? ` (forgets ${card(st.relic).name})` : ''}
        </button>
      ))}
      {myTurn && card(c).type === 'Relic' && !s.players[me].stories.length && <div className="muted">Start a Story first: Relics are equipped to Stories.</div>}
      {card(c).whisper && <div className="muted small">Whisper: you can also play it during a fight, before you choose sure hit or flip.</div>}
      {myTurn && card(c).type === 'Word' && (noChant === null ? (
        <button className="btn green" onClick={() => { act({ t: 'chant', uid: c.uid }); done() }}>
          Add to your Chant{s.players[me].chants.length + 1 >= RULES.maxChants ? ' (completes it)' : ''}
        </button>
      ) : <div className="muted">{noChant}</div>)}
      {myTurn && canStart(s, me, c) && <button className="btn primary" onClick={() => { act({ t: 'imagineNew', uid: c.uid }); done() }}>Imagine: start a new Story</button>}
      {myTurn && conts.map((st) => (
        <button key={st.id} className="btn primary" onClick={() => { act({ t: 'continue', uid: c.uid, storyId: st.id }); done() }}>
          Continue {card(top(st)).name}'s Story
        </button>
      ))}
      {myTurn && !canStart(s, me, c) && conts.length === 0 && card(c).type === 'Entity' && card(c).chapter === 1 && (
        <div className="muted">All {RULES.maxStories} Story slots are taken.</div>
      )}
      {myTurn && !canStart(s, me, c) && conts.length === 0 && card(c).type === 'Entity' && card(c).chapter > 1 && (
        <div className="muted">Needs a Story with a Chapter {card(c).chapter - 1} on top that hasn't moved this turn.</div>
      )}
      {!myTurn && <div className="muted">You can imagine cards in your Main step.</div>}
      {myTurn && s.players[me].essenceStack.filter((e) => e.up).map((e) => {
        const why = canSwapEssence(s, me, e.c.uid, c.uid)
        return why ? null : (
          <button key={e.c.uid} className="btn" onClick={() => { act({ t: 'swapEssence', essenceUid: e.c.uid, handUid: c.uid }); done() }}>
            ⇄ Swap with revealed Value: {card(e.c).name}
          </button>
        )
      })}
      <details className="adjust">
        <summary>Adjust</summary>
        <button className="btn ghost sm" onClick={() => { act({ t: 'forget', player: me, uid: c.uid }); done() }}>Forget (to your Reverie)</button>
      </details>
    </div>
  )
}

function StoryActions({ s, me, owner, story, canPlay, act, done }: {
  s: GameState; me: PlayerIdx; owner: PlayerIdx; story: Story; canPlay: boolean; act: (a: Action) => void; done: () => void
}) {
  const t = top(story)
  const mine = owner === me
  const why = canAttack(s, story)
  const foe = s.players[other(me)]
  const bonus = powerBonus(s, t.uid)
  const traits = traitsOf(s, t.uid)
  const uses = card(t).uses ?? 0
  const spent = s.usesSpent[t.uid] ?? 0
  const noActivate = canActivate(s, t.uid)
  const [oneTurn, setOneTurn] = useState(false)
  return (
    <div className="actions">
      <div className="statline">
        <span><b>Sure hit</b> {sureOf(s, t)}{bonus ? ` ${signed(bonus)}` : ''}</span>
        <span><b>Flips</b> {flipsFor(s, t)}</span>
        {bonus !== 0 && <span className="bonus-badge" title={bonusText(s, t.uid)}>{signed(bonus)}</span>}
        {story.cards.length > 1 && <span className="muted">Story of {story.cards.length}</span>}
      </div>
      {bonus !== 0 && <div className="muted small">Bonus: {bonusText(s, t.uid)}</div>}
      {roleHint(traits) && <div className="muted small">In fights: {roleHint(traits)}</div>}
      {traitDetails(s, t.uid).length > 0 && <div className="row gap wrap"><TraitChips s={s} uid={t.uid} /></div>}
      {mine && (uses > 0 || noActivate === null) && (
        noActivate === null && canPlay ? (
          <button className="btn orange" onClick={() => act({ t: 'activate', uid: t.uid })}>
            ◆ Activate ({uses - spent} of {uses} left)
          </button>
        ) : (
          <div className="muted disabled-line">◆ Activate · {noActivate ?? 'Not your move.'}</div>
        )
      )}
      {!mine && uses > 0 && <div className="muted">◆ {uses - spent} of {uses} uses left</div>}
      {story.relic && <div className="muted small">⚱ Relic: <b>{cardName(card(story.relic))}</b> · <CardText text={card(story.relic).text} /></div>}
      {mine && canPlay && s.phase === 'fight' && (
        why ? <div className="muted">⚔ {why}</div> : (
          <div className="col gap">
            <b>Attack</b>
            {canAttackPlayer(s, story) && (
              <button className="btn danger" onClick={() => { act({ t: 'attack', storyId: story.id, target: 'player' }); done() }}>Attack {foe.name} directly</button>
            )}
            {attackTargets(s, other(me)).map((st) => (
              <button key={st.id} className="btn danger" onClick={() => { act({ t: 'attack', storyId: story.id, target: st.id }); done() }}>
                <span className="atk-name">⚔ {cardName(card(top(st)))}{fightBonusText(s, top(st).uid, 'defender')}</span>
                <span className="atk-sure" title="Sure hits: yours against theirs">{sureOf(s, t) + fightBonus(s, t.uid, 'attacker')} vs {sureOf(s, top(st)) + fightBonus(s, top(st).uid, 'defender')}</span>
              </button>
            ))}
          </div>
        )
      )}
      <details className="adjust">
        <summary>Adjust (fix effects by hand)</summary>
        <label className="row gap small"><input type="checkbox" checked={oneTurn} onChange={(e) => setOneTurn(e.target.checked)} /> only [1 turn]</label>
        <div className="row gap wrap">
          <button className="btn sm" onClick={() => act({ t: 'bonus', uid: t.uid, delta: 1, oneTurn })}>+1</button>
          <button className="btn sm" onClick={() => act({ t: 'bonus', uid: t.uid, delta: -1, oneTurn })}>−1</button>
        </div>
        <div className="row gap wrap">
          {TRAITS.map((tr) => {
            const on = traits.includes(tr)
            return <button key={tr} className={`chip btnchip ${on ? 'on' : ''}`} onClick={() => act({ t: 'trait', uid: t.uid, name: tr, on: !on, oneTurn })}>{tr}</button>
          })}
        </div>
        <button className="btn ghost sm" onClick={() => { act({ t: 'deleteTop', player: owner, storyId: story.id }); done() }}>Delete this Entity</button>
      </details>
    </div>
  )
}

/** The Essence (stack of Values): face-down cards are hidden, revealed ones are public. Swap from a card in your Thoughts. */
function EssenceModal({ s, me, player, act, close }: {
  s: GameState; me: PlayerIdx; player: PlayerIdx; act: (a: Action) => void; close: () => void
}) {
  const pl = s.players[player]
  return (
    <div className="overlay" onClick={close}>
      <div className="dialog wide" onClick={(e) => e.stopPropagation()}>
        <div className="row between gap">
          <h2>{pl.name}'s Essence</h2>
          <button className="btn ghost" onClick={close}>Close</button>
        </div>
        <p className="muted small">
          {pl.essence} face down, {pl.lost} revealed. Each hit reveals one; the hit after the last Value reaches the Heart, and {pl.name} loses.
          {player === me && ' Once per turn you can swap a revealed card with a card in your Thoughts: select the card in your Thoughts.'}
        </p>
        <div className="grid">
          {pl.essenceStack.map((e) => e.up
            ? <CardView key={e.c.uid} card={card(e.c)} size="sm" />
            : <CardBack key={e.c.uid} label="Value" />)}
        </div>
      </div>
    </div>
  )
}

function PileModal({ s, me, kind, player, act, close }: {
  s: GameState; me: PlayerIdx; kind: 'memories' | 'discard' | 'essence'; player: PlayerIdx; act: (a: Action) => void; close: () => void
}) {
  const pl = s.players[player]
  if (kind === 'essence') return <EssenceModal s={s} me={me} player={player} act={act} close={close} />
  const cards = kind === 'memories'
    ? [...pl.memories].sort((a, b) => card(a).chapter - card(b).chapter || card(a).name.localeCompare(card(b).name))
    : pl.discard
  const tools = kind === 'memories' && player === me
  return (
    <div className="overlay" onClick={close}>
      <div className="dialog wide" onClick={(e) => e.stopPropagation()}>
        <div className="row between gap">
          <h2>{pl.name}'s {kind === 'memories' ? 'Memories (sorted, then shuffled)' : 'Reverie (discard pile)'}</h2>
          <button className="btn ghost" onClick={close}>Close</button>
        </div>
        {tools && (
          <details className="adjust">
            <summary>Adjust (fix effects by hand)</summary>
            <div className="row gap wrap">
              <button className="btn sm" onClick={() => act({ t: 'draw', player })}>Draw 1</button>
              <button className="btn sm" onClick={() => act({ t: 'loseEssence', player })}>Take 1 hit</button>
              <button className="btn sm" disabled={pl.lost === 0} onClick={() => act({ t: 'disperse', player })}>Disperse 1 revealed Value</button>
              <button className="btn sm" disabled={pl.lost === 0} onClick={() => act({ t: 'gainEssence', player })}>Turn 1 Value face down</button>
              <button className="btn sm danger" onClick={() => { act({ t: 'concede', player }); close() }}>Concede</button>
            </div>
            <p className="muted small"><CardText text="Remember puts a card from Memories into your Thoughts, for [B] effects like “Remember 1 Entity [Chapter: 2]”." /></p>
          </details>
        )}
        <div className="grid">
          {cards.map((c) => (
            <div key={c.uid} className="col gap">
              <CardView card={card(c)} size="sm" />
              {tools && (
                <button className="btn sm" onClick={() => { act({ t: 'remember', player, uid: c.uid }); close() }}>Remember</button>
              )}
              {kind === 'discard' && player === me && pl.stories.filter((st) => !canEquip(s, me, c, st)).map((st) => (
                <button key={st.id} className="btn sm gold" onClick={() => { act({ t: 'equip', uid: c.uid, storyId: st.id }); close() }}>⚱ Equip to {card(top(st)).name}</button>
              ))}
            </div>
          ))}
          {cards.length === 0 && <div className="muted">Empty.</div>}
        </div>
      </div>
    </div>
  )
}

