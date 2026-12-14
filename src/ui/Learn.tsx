// Onboarding: the How to play screen, the "?" word sheet on the table, and the tutorial coach.

import { useEffect, useState, type ReactNode } from 'react'
import { CARD_BY_ID } from '../game/cards'
import type { GameState } from '../game/engine'
import { coachFor, LESSONS } from '../game/tutorial'
import { CardView } from './CardView'
import { GLOSSARY } from './glossary'
import './learn.css'

const LEARNED_KEY = 'cc.learn.tutorialDone'
export function tutorialDone(): boolean {
  try { return localStorage.getItem(LEARNED_KEY) === '1' } catch { return false }
}
export function markTutorialDone() {
  try { localStorage.setItem(LEARNED_KEY, '1') } catch { /* per-viewer convenience only */ }
}

const Card = ({ id }: { id: string }) => (CARD_BY_ID[id] ? <CardView card={CARD_BY_ID[id]} size="sm" /> : null)

// ---------- How to play ----------

interface Page { title: string; cards?: string[]; body: ReactNode }

const PAGES: Page[] = [
  {
    title: 'Reach their Heart',
    body: (
      <>
        <p>Two players. Each has an <b>Essence</b>: 5 face-down <b>Values</b>. At the start you draw 10 cards (the second player 11), set 5 of them face down as Values and keep the rest as your hand.</p>
        <div className="learn-ess" aria-hidden="true"><i className="up" /><i className="up" /><i /><i /><i /><b>♥</b></div>
        <p>Every hit that <b>reaches the Essence</b> reveals one Value. With all 5 revealed, the next hit reaches the <b>Heart</b>, and that player loses: <i>“I Dream the Heart of your Music!”</i></p>
      </>
    ),
  },
  {
    title: 'Three kinds of card',
    cards: ['SOFA-010', 'SOFA-041', 'SOFA-056'],
    body: (
      <ul>
        <li><b className="t-ent">Entities</b> (blue) fight for you. The top-right number is the <b>Chapter</b>. The pills say how they fight: <b>Fate</b> (cards to flip) and <b>Sure</b> (a fixed hit).</li>
        <li><b className="t-word">Words</b> (green) are spells. They go in your <b>Chant</b>.</li>
        <li><b className="t-relic">Relics</b> (gold) are equipped to a Story.</li>
        <li>Every card has <b>Fate stars ★</b> at its top edge. They count when the card is flipped in a fight.</li>
      </ul>
    ),
  },
  {
    title: 'Your turn',
    body: (
      <ol>
        <li><b>Draw</b> 1 card (2 if you have no Entity out). The first player skips the very first draw.</li>
        <li><b>Main</b>: imagine Entities, add 1 Word to your Chant, equip Relics.</li>
        <li><b>Fight</b>: each of your Entities can attack once. A Story can't attack the turn it starts (a Chapter that continues a Story can).</li>
        <li><b>End</b> your turn.</li>
      </ol>
    ),
  },
  {
    title: 'Stories and the Chant',
    cards: ['SOFA-001', 'SOFA-010'],
    body: (
      <ul>
        <li>A <b>Story</b> starts with a Chapter 1 Entity. Put the next Chapter on top to grow it: only the top card is in play. Up to 3 Stories, and each moves once per turn.</li>
        <li>Your <b>Chant</b> holds up to 3 Words, one added per turn. A Word's <b>Echo</b> number says where it fits: Echo 2 needs 1 Word already there. The third Word completes the Chant and clears the row.</li>
      </ul>
    ),
  },
  {
    title: 'Fights',
    body: (
      <>
        <p>Pick your Entity, then an enemy Entity. If they have none, you hit their Essence directly. Then both players choose:</p>
        <div className="learn-modes">
          <div><b>Sure hit</b><span>the fixed number on the card. Wins ties against a flip.</span></div>
          <div><b>Flip</b><span>turn as many cards as its Fate from your Memories and add their ★. No card is flipped twice in one fight.</span></div>
        </div>
        <p><b>Bonuses</b> (+1 brave, +1 from a Word…) are always listed in the fight and add to your total, at most <b>+3</b>. The higher total wins; the loser is <b>told</b> and turns face down under its Story.</p>
      </>
    ),
  },
  {
    title: 'Marks on flipped cards',
    body: (
      <ul className="learn-marks">
        <li><span className="mk heart">♥</span><b>Heart</b>: win an attack with it flipped and you also reach their Essence.</li>
        <li><span className="mk">⚡</span><b>Surge</b>: flip one more card. A Surge flipped by a Surge surges too.</li>
        <li><span className="mk">☾</span><b>Eclipse</b>: cancels the opponent's bonuses this fight.</li>
        <li><span className="mk">◈</span><b>Shield</b>: your Entity can't be told this fight.</li>
      </ul>
    ),
  },
  {
    title: 'Dare, and your Scape',
    body: (
      <ul>
        <li><b>The Dare</b>: if you flipped and you're not winning, you may flip one more card. If you still don't win, you pay: one of your own Values is revealed. The other side may answer with a Dare of its own.</li>
        <li>Your <b>Scape</b> is your home card. It has a perk that's always on, and a second one that <b>awakens</b> once 3 of your Values are revealed: a comeback for whoever is behind.</li>
        <li>Out of cards? Your 10-card <b>Subconscious</b> becomes your deck. After that, every draw costs a Value.</li>
      </ul>
    ),
  },
]

export function HowToPlay({ onBack, onTutorial }: { onBack: () => void; onTutorial: () => void }) {
  const [i, setI] = useState(0)
  const p = PAGES[i]
  const last = i === PAGES.length - 1
  return (
    <div className="menu learn">
      <div className="learn-top">
        <button className="btn ghost sm" onClick={onBack}>← Menu</button>
        <span className="learn-dots" aria-label={`Page ${i + 1} of ${PAGES.length}`}>
          {PAGES.map((_, k) => <button key={k} className={k === i ? 'on' : ''} onClick={() => setI(k)} aria-label={`Page ${k + 1}`} />)}
        </span>
      </div>
      <section className="panel learn-page" key={i}>
        <h2>{p.title}</h2>
        {p.cards && <div className="learn-cards">{p.cards.map((id) => <Card key={id} id={id} />)}</div>}
        <div className="learn-body">{p.body}</div>
      </section>
      <div className="row gap learn-nav">
        <button className="btn" disabled={i === 0} onClick={() => setI(i - 1)}>Back</button>
        {last
          ? <button className="btn primary" onClick={onTutorial}>Play the tutorial</button>
          : <button className="btn primary" onClick={() => setI(i + 1)}>Next</button>}
      </div>
      <details className="panel rules">
        <summary>Every word, explained</summary>
        <Glossary />
      </details>
    </div>
  )
}

// ---------- the word sheet ----------

export function Glossary() {
  return (
    <div className="glossary">
      {GLOSSARY.map((g) => (
        <section key={g.title}>
          <h3>{g.title}</h3>
          <dl>
            {g.terms.map((t) => (
              <div key={t.term}><dt>{t.icon && <span className="g-icon">{t.icon}</span>}{t.term}</dt><dd>{t.text}</dd></div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  )
}

/** The table's "?" button: opens every word of the game in a sheet. */
export function HelpButton() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button className="btn icon help-btn" onClick={() => setOpen(true)} title="What does this word mean?" aria-label="Help: every word explained">?</button>
      {open && (
        <div className="overlay help-overlay" onClick={() => setOpen(false)}>
          <div className="dialog help-sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Every word explained">
            <div className="row between"><h2>Every word, explained</h2><button className="btn ghost sm" onClick={() => setOpen(false)} aria-label="Close">✕</button></div>
            <Glossary />
          </div>
        </div>
      )}
    </>
  )
}

// ---------- the coach ----------

/** The tutorial's guide: one lesson at a time, lighting up what to tap. Hidden while a fight result or call is on screen. */
export function Coach({ s, busy }: { s: GameState; busy: boolean }) {
  const [read, setRead] = useState<Set<string>>(() => new Set())
  const [small, setSmall] = useState(false)
  const view = busy ? null : coachFor(s, read)

  // light up the targets
  const targets = view?.target?.join(',') ?? ''
  useEffect(() => {
    if (!targets || small) return
    let lit: Element[] = []
    const light = () => {
      lit.forEach((e) => e.classList.remove('coach-target'))
      lit = Array.from(document.querySelectorAll(targets))
      lit.forEach((e) => e.classList.add('coach-target'))
    }
    light()
    // the table re-renders under us (selection, bot moves): keep the glow on the right elements
    const mo = new MutationObserver(light)
    mo.observe(document.body, { childList: true, subtree: true })
    return () => { mo.disconnect(); lit.forEach((e) => e.classList.remove('coach-target')) }
  }, [targets, small, s])

  useEffect(() => { if (s.winner !== null) markTutorialDone() }, [s.winner])

  if (!view) return null
  if (small) {
    return <button className="coach-pill" onClick={() => setSmall(false)} aria-label="Show the guide">💡 {view.title}</button>
  }
  return (
    <aside className={`coach ${view.kind}`} aria-live="polite">
      <div className="coach-head">
        <span className="coach-kind">{view.kind === 'lesson' ? `Tutorial ${view.step}/${view.steps}` : 'Tip'}</span>
        <button className="btn ghost sm" onClick={() => setSmall(true)} aria-label="Hide the guide" title="Hide the guide">–</button>
      </div>
      <h3>{view.title}</h3>
      <p>{view.text}</p>
      <div className="coach-actions">
        {view.next && <button className="btn primary sm" onClick={() => setRead((r) => new Set(r).add(view.id))}>{view.kind === 'tip' ? 'Got it' : 'Next'}</button>}
        {view.kind === 'lesson' && (
          <button className="btn ghost sm" title="Stop the lessons and just play (tips still show)"
            onClick={() => { markTutorialDone(); setRead((r) => new Set([...r, ...LESSONS.map((l) => l.id)])) }}>Skip lessons</button>
        )}
      </div>
    </aside>
  )
}
