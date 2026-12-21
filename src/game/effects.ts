// Card abilities, keyed by card id. The engine calls the hooks; decisions go through s.choices.
// Continuous ("While imagined") effects are computed by computeField in three layers, never stored:
// 1. stored traits, 2. trait grants in GRANT_ORDER, 3. bonuses that read the layer-2 traits.
//
// HOUSE RULE: an effect that doesn't say "your" or "opponent's" reaches both players' Entities.
// HOUSE RULE: "if it has it, +N instead" also counts traits from continuous effects.
// A choice is asked whenever there is at least one option, even when it is forced (the player sees what happens).

import { cardName, type Card } from './cards'
import {
  addNote, card, drawOne, endFight, fighterOf, hasTrait, log, loseEssence, modsOf, other, ownerOf, removeTop, RULES, setValues, shuffle, top, UNDELETABLE,
  type BonusPart, type CardInst, type GameState, type PendingChoice, type PlayerIdx, type Story, type Trait, type TraitInfo,
} from './engine'
import { scapeOf, scapeRelicBonus, scapeTraits } from './scapes'

/** An imagined Entity while the continuous layers are computed. */
export interface FieldEntity {
  c: CardInst
  k: Card
  owner: PlayerIdx
  traits: TraitInfo[]
  /** continuous bonus only */
  bonus: number
  /** where the continuous bonus comes from (card names), for the UI */
  from?: BonusPart[]
  /** told Chapters face down under its Story (Nature wave) */
  told?: number
  /** the Relic tucked under its Story, if any (Technology archetype) */
  relic?: string
}

export interface FightInfo {
  role: 'attacker' | 'defender'
  foe: CardInst
  won: boolean
  /** the foe was really deleted (not saved by protection or a replacement) */
  deletedFoe: boolean
}

type Hook = (s: GameState, self: CardInst, owner: PlayerIdx) => void

export interface Effect {
  /** [B] / "When instanced" */
  onEnter?: Hook
  /** [O]: the use is already spent */
  onActivate?: Hook
  /** "When deleted": self is already in the discard pile */
  onDeleted?: Hook
  /** replaces its own deletion; returns true if it did */
  insteadOfDeletion?: (s: GameState, self: CardInst, owner: PlayerIdx) => boolean
  /** "After a fight" / "During a fight", for both fighters, even if self was deleted */
  afterFight?: (s: GameState, self: CardInst, owner: PlayerIdx, f: FightInfo) => void
  /** another Entity went to a discard pile while this one is imagined */
  onOtherForgotten?: Hook
  /** layer 2: continuous trait grants (and their "+N instead") */
  grant?: (field: FieldEntity[], self: FieldEntity) => void
  /** layer 3: continuous bonuses, reading layer-2 traits */
  boost?: (field: FieldEntity[], self: FieldEntity) => void
  /** Words: the "Echo:" part, when the Word lands after another Word in your Chant. Entities: "when you Echo". */
  onEcho?: Hook
  /** Entities: a Word just landed in their owner's Chant */
  onChantLanded?: (s: GameState, self: CardInst, owner: PlayerIdx, word: CardInst) => void
  /** Whisper Words: played from Thoughts during a fight (it's already in the Reverie) */
  onWhisper?: Hook
  /** Words in a Chant: an Entity was told */
  onEntityRead?: Hook
  /** Relics: played onto a Story */
  onEquip?: (s: GameState, self: CardInst, owner: PlayerIdx, story: Story) => void
  /** Relics: layer 2 grant to the Entity on top of their Story (before GRANT_ORDER) */
  relicGrant?: (holder: FieldEntity) => void
  /** Relics: at the end of their owner's turn */
  relicEndOfTurn?: (s: GameState, self: CardInst, owner: PlayerIdx, story: Story) => void
  /** activated ability used in the fight window ("Before a fight"), not in the Main step */
  fightTiming?: boolean
  /** why the activated ability can't be used now (beyond uses and timing), or null */
  blocked?: (s: GameState, self: CardInst, owner: PlayerIdx) => string | null
  /** may start a new Story although it isn't a Chapter 1 */
  startAnyway?: (s: GameState, owner: PlayerIdx) => boolean
  /** why it can't continue this Story, or null */
  continueBlocked?: (s: GameState, owner: PlayerIdx, story: Story) => string | null
}

type Dur = Pick<Trait, 'oneTurn' | 'untilTurn'>

// ---------- helpers ----------

const nm = (c: CardInst) => card(c).name
const has = (e: FieldEntity, name: string) => e.traits.some((t) => t.name === name)

/** One entry per trait name; a longer-lasting one replaces a shorter one. */
function addInfo(list: TraitInfo[], info: TraitInfo) {
  const i = list.findIndex((t) => t.name === info.name)
  if (i < 0) list.push(info)
  else if ((list[i].untilTurn ?? Infinity) < (info.untilTurn ?? Infinity)) list[i] = info
}

export function storedTraits(s: GameState, uid: string): TraitInfo[] {
  const out: TraitInfo[] = []
  for (const t of modsOf(s, uid).traits) addInfo(out, { name: t.name, source: 'effect', untilTurn: t.oneTurn ? s.turn : t.untilTurn })
  return out
}

const grantTo = (e: FieldEntity, ...names: string[]) => names.forEach((name) => addInfo(e.traits, { name, source: 'continuous' }))

export function imagined(s: GameState, p?: PlayerIdx): { c: CardInst; owner: PlayerIdx }[] {
  const out: { c: CardInst; owner: PlayerIdx }[] = []
  for (const owner of [0, 1] as PlayerIdx[]) if (p === undefined || p === owner) for (const st of s.players[owner].stories) out.push({ c: top(st), owner })
  return out
}

export function giveTrait(s: GameState, uid: string, name: string, dur: Dur = {}) {
  const m = (s.mods[uid] = modsOf(s, uid))
  const lasts = (t: Dur) => (t.oneTurn ? s.turn : t.untilTurn ?? Infinity)
  const old = m.traits.find((t) => t.name === name)
  if (old && lasts(old) >= lasts(dur)) return
  const t: Trait = { name }
  if (dur.oneTurn) t.oneTurn = true
  if (dur.untilTurn !== undefined) t.untilTurn = dur.untilTurn
  m.traits = [...m.traits.filter((x) => x.name !== name), t]
}

export function addBonus(s: GameState, uid: string, n: number, oneTurn = false, label = 'Card effect') {
  const m = (s.mods[uid] = modsOf(s, uid))
  if (oneTurn) m.turnBonus += n
  else m.bonus += n
  addNote(m, n, label, oneTurn ? 'turn' : 'game')
}

/** +N for the current fight only (Whisper Words, Terra Harmonia) */
function addFightBonus(s: GameState, uid: string, n: number, label: string) {
  const m = (s.mods[uid] = modsOf(s, uid))
  m.fightBonus = (m.fightBonus ?? 0) + n
  addNote(m, n, label, 'fight')
  return m
}

/** "gets <trait> (if it has it, +n instead)" */
function traitOrBonus(s: GameState, c: CardInst, trait: string, n: number, label = `already ${trait}`) {
  if (hasTrait(s, c.uid, trait)) {
    addBonus(s, c.uid, n, false, label)
    log(s, `${nm(c)} already has ${trait}: +${n} instead.`)
  } else {
    giveTrait(s, c.uid, trait)
    log(s, `${nm(c)} gets ${trait}.`)
  }
}

function ask(s: GameState, ch: PendingChoice, none: string) {
  if (!ch.options.length) return log(s, none)
  s.choices = [...s.choices, { ...ch, min: Math.min(ch.min, ch.options.length), max: Math.min(ch.max, ch.options.length) }]
}

const durText = (d: Dur) => (d.oneTurn ? ' [1 turn]' : d.untilTurn !== undefined ? ` until turn ${d.untilTurn}` : '')

/** "<trait> → N <noun>" (exactly min(N, available)) or "→ ~N" (0 to N). */
function traitTo(s: GameState, self: CardInst, owner: PlayerIdx, options: string[], n: number, upTo: boolean,
  trait: string, dur: Dur, noun: [string, string]) {
  const name = nm(self)
  log(s, `${name}: ${trait} → ${upTo ? '~' : ''}${n} ${n === 1 ? noun[0] : noun[1]}${durText(dur)}.`)
  const k = Math.min(n, options.length)
  const data: Record<string, string | number | boolean> = { trait, src: name }
  if (dur.oneTurn) data.oneTurn = true
  if (dur.untilTurn !== undefined) data.untilTurn = dur.untilTurn
  ask(s, {
    player: owner, sourceUid: self.uid, zone: 'field', options, min: upTo ? 0 : k, max: k, effect: 'trait', data,
    prompt: `${name}: choose ${upTo ? 'up to ' : ''}${k} ${k === 1 ? noun[0] : noun[1]}. They get ${trait}${durText(dur)}.`,
  }, `${name}: no Entity to target.`)
}

/** "Remember 1 <what>": search Memories, put it in Thoughts, then shuffle Memories. */
function remember(s: GameState, self: CardInst, owner: PlayerIdx, what: string, match: (k: Card) => boolean, place?: 'any' | 'familiar') {
  const pl = s.players[owner]
  log(s, `${nm(self)}: remember a ${what}.`)
  const options = pl.memories.filter((c) => match(card(c))).map((c) => c.uid)
  if (!options.length) {
    shuffle(s, pl.memories)
    return log(s, `${pl.name} finds no ${what} in their Memories.`)
  }
  ask(s, { player: owner, sourceUid: self.uid, zone: 'memories', options, min: 1, max: 1, effect: 'remember', data: place ? { src: nm(self), place } : { src: nm(self) },
    prompt: `${nm(self)}: remember a ${what} from your Memories.` }, '')
}

/** Nature wave: "Remember 1 <what> from your Reverie" (the discard pile) into Thoughts. */
function regrow(s: GameState, self: CardInst, owner: PlayerIdx, what: string, match: (k: Card) => boolean) {
  const pl = s.players[owner]
  const options = pl.discard.filter((c) => c.uid !== self.uid && match(card(c))).map((c) => c.uid)
  log(s, `${nm(self)}: remember a ${what} from the Reverie.`)
  ask(s, { player: owner, sourceUid: self.uid, zone: 'discard', options, min: 1, max: 1, effect: 'regrow', data: { src: nm(self) },
    prompt: `${nm(self)}: remember a ${what} from your Reverie.` }, `${pl.name} has no ${what} in their Reverie.`)
}

// ---------- engine entry points ----------

export function enter(s: GameState, c: CardInst, owner: PlayerIdx) {
  EFFECTS[c.cardId]?.onEnter?.(s, c, owner)
}

export function activate(s: GameState, c: CardInst, owner: PlayerIdx) {
  EFFECTS[c.cardId]?.onActivate?.(s, c, owner)
}

/** The one deletion path: protection, then replacements, then "When deleted" and forget triggers.
 *  Returns true if the Entity really left the field. */
export function destroy(s: GameState, uid: string, byFoe = true): boolean {
  if (s.winner !== null) return false
  const p = ownerOf(s, uid)
  if (p === null) return false
  const pl = s.players[p]
  const story = pl.stories.find((st) => top(st).uid === uid)!
  const c = top(story)
  // HOUSE RULE: protection ("can't be deleted") beats replacements, and at most one replacement applies.
  if (hasTrait(s, uid, UNDELETABLE)) {
    log(s, `${nm(c)} can't be deleted.`)
    return false
  }
  if (EFFECTS[c.cardId]?.insteadOfDeletion?.(s, c, p)) return false
  // HOUSE RULE (RULES.timeless): timeless = "when it would be deleted, its owner loses 1 Essence instead".
  // Rules thread (2026-12-07): only while a face-down Value is left (RULES.insteadNeedsValue); otherwise it is told as usual.
  if (RULES.timeless && hasTrait(s, uid, 'timeless') && !(RULES.insteadNeedsValue && pl.essence <= 0)) {
    log(s, `${nm(c)} is timeless: ${pl.name} reveals 1 Value instead.`)
    loseEssence(s, p, 1, nm(c), undefined, true)
    return false
  }
  removeTop(s, p, story.id, byFoe)
  EFFECTS[c.cardId]?.onDeleted?.(s, c, p)
  forgotten(s, c)
  for (const q of [0, 1] as PlayerIdx[]) for (const w of s.players[q].chants) if (s.winner === null) EFFECTS[w.cardId]?.onEntityRead?.(s, w, q)
  return true
}

export const isFightAbility = (cardId: string) => !!EFFECTS[cardId]?.fightTiming
export const activationBlocked = (s: GameState, c: CardInst, owner: PlayerIdx) => EFFECTS[c.cardId]?.blocked?.(s, c, owner) ?? null
export const specialStart = (s: GameState, p: PlayerIdx, c: CardInst) => !!EFFECTS[c.cardId]?.startAnyway?.(s, p)
export const continueBlocked = (s: GameState, p: PlayerIdx, c: CardInst, story: Story) => EFFECTS[c.cardId]?.continueBlocked?.(s, p, story) ?? null

/** A Word landed in p's Chant: its Echo part if it echoed, then "when you Echo" and "when a Word lands" on p's Entities. */
export function echo(s: GameState, word: CardInst, p: PlayerIdx, echoed: boolean) {
  if (echoed && EFFECTS[word.cardId]?.onEcho) {
    log(s, `${nm(word)} echoes.`)
    EFFECTS[word.cardId].onEcho!(s, word, p)
  }
  for (const e of imagined(s, p)) {
    if (echoed) EFFECTS[e.c.cardId]?.onEcho?.(s, e.c, p)
    EFFECTS[e.c.cardId]?.onChantLanded?.(s, e.c, p, word)
  }
}

export function whisper(s: GameState, word: CardInst, p: PlayerIdx) {
  EFFECTS[word.cardId]?.onWhisper?.(s, word, p)
}

export function equipped(s: GameState, relic: CardInst, p: PlayerIdx, story: Story) {
  EFFECTS[relic.cardId]?.onEquip?.(s, relic, p, story)
}

/** End of p's turn, before temporary effects expire. */
export function endOfTurn(s: GameState, p: PlayerIdx) {
  for (const st of [...s.players[p].stories]) if (st.relic && s.winner === null) EFFECTS[st.relic.cardId]?.relicEndOfTurn?.(s, st.relic, p, st)
}

/** A card just went to a discard pile. */
export function forgotten(s: GameState, c: CardInst) {
  if (card(c).type !== 'Entity') return
  for (const e of imagined(s)) if (e.c.uid !== c.uid) EFFECTS[e.c.cardId]?.onOtherForgotten?.(s, e.c, e.owner)
}

export function afterFight(s: GameState, sides: { c: CardInst; owner: PlayerIdx; f: FightInfo }[]) {
  for (const x of sides) if (s.winner === null) EFFECTS[x.c.cardId]?.afterFight?.(s, x.c, x.owner, x.f)
}

const CONTINUATIONS: Record<string, (s: GameState, ch: PendingChoice, picks: string[]) => void> = {
  trait: (s, ch, picks) => {
    const d = ch.data!
    const dur: Dur = { oneTurn: d.oneTurn === true || undefined, untilTurn: typeof d.untilTurn === 'number' ? d.untilTurn : undefined }
    if (!picks.length) log(s, `${d.src}: no Entity chosen.`)
    for (const uid of picks) {
      const p = ownerOf(s, uid)
      if (p === null) continue
      giveTrait(s, uid, String(d.trait), dur)
      log(s, `${d.src}: ${nm(imagined(s, p).find((e) => e.c.uid === uid)!.c)} gets ${d.trait}${durText(dur)}.`)
    }
  },
  remember: (s, ch, picks) => {
    const pl = s.players[ch.player]
    const c = pl.memories.find((x) => x.uid === picks[0])
    if (!c) return
    pl.memories = pl.memories.filter((x) => x !== c)
    pl.thoughts.push(c)
    shuffle(s, pl.memories)
    log(s, `${ch.data?.src}: ${pl.name} remembers ${cardName(card(c))}.`)
    // Aria / Sakura Blossom Call: then it may continue one of your Stories
    if (ch.data?.place) {
      const familiar = ch.data.place === 'familiar'
      const options = pl.stories.filter((st) => !familiar || st.cards.some((x) => card(x).name.startsWith('Familiar'))).map((st) => top(st).uid)
      ask(s, { player: ch.player, sourceUid: ch.sourceUid, zone: 'field', options, min: 0, max: 1, effect: 'placeOn', data: { src: String(ch.data.src), card: c.uid },
        prompt: `${ch.data.src}: choose ${familiar ? 'a Story with a Familiar' : 'one of your Stories'} to continue with ${card(c).name} (or none to keep it).` },
      `${ch.data.src}: no Story to continue, ${card(c).name} stays in ${pl.name}'s Thoughts.`)
    }
  },
  bottom: (s, ch, picks) => {
    const pl = s.players[ch.player]
    const moved = pl.memories.filter((c) => picks.includes(c.uid))
    pl.memories = [...pl.memories.filter((c) => !picks.includes(c.uid)), ...moved]
    log(s, `${ch.data?.src}: ${pl.name} puts ${moved.length} card${moved.length === 1 ? '' : 's'} on the bottom of their Memories.`)
    if (ch.data?.draw) {
      log(s, `${ch.data?.src}: ${pl.name} draws 1.`)
      drawOne(s, ch.player)
    }
  },
  cov1: (s, ch, picks) => {
    const pl = s.players[ch.player]
    if (!picks.length) return log(s, `${pl.name} keeps their Values as they are.`)
    // rulebook §7: swap with a Thoughts card, or turn the same Value back face down (no card needed)
    const flexible = RULES.changeTrigger === 'chant'
    if (flexible && !pl.thoughts.length) return CONTINUATIONS.cov2(s, { ...ch, data: { ...ch.data, value: picks.join(',') } }, [])
    ask(s, {
      player: ch.player, sourceUid: ch.sourceUid, zone: 'thoughts', options: pl.thoughts.map((c) => c.uid), min: flexible ? 0 : picks.length, max: picks.length, effect: 'cov2',
      data: { ...ch.data, value: picks.join(',') },
      prompt: flexible
        ? `Change of Values: choose a card from your Thoughts to put into your Essence face down, or none to turn the same Value back face down.`
        : `Change of Values: choose ${picks.length === 1 ? 'a card' : `${picks.length} cards`} from your Thoughts to put into your Essence face down.`,
    }, '')
  },
  cov2: (s, ch, picks) => {
    const pl = s.players[ch.player]
    const values = String(ch.data?.value ?? '').split(',')
    values.forEach((vid, i) => {
      const e = pl.essenceStack.find((x) => x.c.uid === vid && x.up)
      const h = pl.thoughts.find((c) => c.uid === picks[i])
      if (!e) return
      if (!h) {
        // turn the same Value back face down
        e.up = false
        pl.essence++
        pl.lost--
        log(s, `Change of Values: ${pl.name} turns ${cardName(card(e.c))} back face down.`)
        return
      }
      pl.thoughts = [...pl.thoughts.filter((c) => c !== h), e.c]
      log(s, `Change of Values: ${pl.name} takes back ${cardName(card(e.c))} and puts a new Value face down.`)
      e.c = h
      e.up = false
      pl.essence++
      pl.lost--
    })
  },
  /** forget picked cards from Thoughts (data.draw: then draw that many) */
  forget: (s, ch, picks) => {
    const pl = s.players[ch.player]
    for (const uid of picks) {
      const c = pl.thoughts.find((x) => x.uid === uid)
      if (!c) continue
      pl.thoughts = pl.thoughts.filter((x) => x !== c)
      pl.discard.push(c)
      log(s, `${ch.data?.src}: ${pl.name} forgets ${cardName(card(c))}.`)
      forgotten(s, c)
    }
    const n = Number(ch.data?.draw ?? 0)
    if (n) log(s, `${ch.data?.src}: ${pl.name} draws ${n}.`)
    for (let i = 0; i < n && s.winner === null; i++) drawOne(s, ch.player)
  },
  /** +N to the picked Entities (data.n, data.oneTurn) */
  bonus: (s, ch, picks) => {
    const n = Number(ch.data?.n ?? 0)
    for (const uid of picks) {
      if (ownerOf(s, uid) === null) continue
      addBonus(s, uid, n, ch.data?.oneTurn === true, String(ch.data?.src ?? 'Card effect'))
      log(s, `${ch.data?.src}: ${nameOf(s, uid)} gets +${n}${ch.data?.oneTurn ? ' this turn' : ''}.`)
    }
  },
  /** put a card from the Reverie back into Thoughts */
  recall: (s, ch, picks) => {
    const pl = s.players[ch.player]
    const c = pl.discard.find((x) => x.uid === picks[0])
    if (!c) return log(s, `${ch.data?.src}: no Word taken back.`)
    pl.discard = pl.discard.filter((x) => x !== c)
    pl.thoughts.push(c)
    log(s, `${ch.data?.src}: ${pl.name} remembers ${card(c).name} from their Chant.`)
  },
  /** Dante Shadowstrike: forget 2 of your Stories (every card in them goes to the Reverie) */
  forgetStories: (s, ch, picks) => {
    const pl = s.players[ch.player]
    for (const uid of picks) {
      const st = pl.stories.find((x) => top(x).uid === uid)
      if (!st) continue
      pl.stories = pl.stories.filter((x) => x !== st)
      pl.discard.push(...st.cards, ...(st.lost ?? []), ...(st.relic ? [st.relic] : []))
      log(s, `${ch.data?.src}: ${pl.name} forgets ${card(top(st)).name}'s Story.`)
      for (const c of st.cards) forgotten(s, c)
    }
  },
  /** put a card from Thoughts on top of a picked Story (data.card), ignoring the Chapter order (Aria, Sakura Blossom Call, Ryuji) */
  placeOn: (s, ch, picks) => {
    const pl = s.players[ch.player]
    const c = pl.thoughts.find((x) => x.uid === ch.data?.card)
    const story = pl.stories.find((st) => top(st).uid === picks[0])
    if (!c || !story) return log(s, `${ch.data?.src}: the card stays in ${pl.name}'s Thoughts.`)
    pl.thoughts = pl.thoughts.filter((x) => x !== c)
    story.cards.push(c)
    story.movedTurn = s.turn
    if (card(c).chapter >= 2) pl.bigTurn = s.turn
    log(s, `${ch.data?.src}: ${pl.name} continues the Story with ${cardName(card(c))}.`)
    if (ch.data?.ryuji) {
      traitOrBonus(s, c, 'fated', 1, 'Familiar Ryuji')
      giveTrait(s, c.uid, 'inoffensive', { oneTurn: true })
      log(s, `${nm(c)} gets inoffensive this turn.`)
    }
    enter(s, c, ch.player)
  },
  /** Ryuji: pick the Fate Chapter 2 Entity from Thoughts, then it continues his Story */
  ryuji: (s, ch, picks) => {
    if (!picks.length) return log(s, 'Familiar Ryuji: no Entity chosen.')
    if (ownerOf(s, ch.sourceUid) === null) return log(s, 'Familiar Ryuji is no longer imagined: nothing happens.')
    CONTINUATIONS.placeOn(s, { ...ch, data: { src: 'Familiar Ryuji', card: picks[0], ryuji: true } }, [ch.sourceUid])
  },
  /** Storm Dragon Roar: end the fight, or +3 and draw 1 if it wins */
  storm: (s, ch, picks) => {
    if (!s.pendingFight) return
    if (picks[0] === 'end') return fightEnds(s, 'Storm Dragon Roar')
    const uid = fighterOf(s, ch.player)
    if (!uid) return
    const m = addFightBonus(s, uid, 3, 'Storm Dragon Roar')
    m.fightDraw = true
    log(s, `Storm Dragon Roar: ${nameOf(s, uid)} gets +3 for this fight (draw 1 if it wins).`)
  },
  values: (s, ch, picks) => setValues(s, ch.player, picks),
  /** Nature wave: take a card from your Reverie back into Thoughts */
  regrow: (s, ch, picks) => {
    const pl = s.players[ch.player]
    const c = pl.discard.find((x) => x.uid === picks[0])
    if (!c) return log(s, `${ch.data?.src}: nothing remembered.`)
    pl.discard = pl.discard.filter((x) => x !== c)
    pl.thoughts.push(c)
    log(s, `${ch.data?.src}: ${pl.name} remembers ${cardName(card(c))} from their Reverie.`)
  },
}

/** V2.4 Change of Values: pick a revealed Value to take back (or none), then the Thoughts card that replaces it face down. */
export function offerChangeOfValues(s: GameState, p: PlayerIdx, by: CardInst) {
  const pl = s.players[p]
  const up = pl.essenceStack.filter((e) => e.up).map((e) => e.c.uid)
  if (!up.length || (RULES.changeTrigger === 'defender' && !pl.thoughts.length)) return
  log(s, RULES.changeTrigger === 'chant' ? `Change of Values: ${pl.name} may hide a revealed Value.` : `${nm(by)}'s Memories touch back: ${pl.name} may change a Value.`)
  ask(s, {
    player: p, sourceUid: by.uid, zone: 'essence', options: up, min: 0, max: RULES.changeTrigger === 'chant' ? RULES.changeMax : Math.min(RULES.changeMax, pl.thoughts.length), effect: 'cov1', data: { src: nm(by) },
    prompt: RULES.changeMax > 1
      ? `Change of Values: choose up to ${RULES.changeMax} revealed Values to take into your Thoughts (or none).`
      : `Change of Values: choose a revealed Value to take into your Thoughts (or none).`,
  }, '')
}

export function resolveChoice(s: GameState, ch: PendingChoice, picks: string[]) {
  CONTINUATIONS[ch.effect]?.(s, ch, picks)
}

/** Layered view of every imagined Entity: traits (stored + continuous) and continuous bonus. */
export function computeField(s: GameState): Map<string, FieldEntity> {
  const field: FieldEntity[] = imagined(s).map(({ c, owner }) => ({ c, k: card(c), owner, traits: storedTraits(s, c.uid), bonus: 0,
    told: s.players[owner].stories.find((st) => top(st).uid === c.uid)?.lost?.length ?? 0,
    relic: s.players[owner].stories.find((st) => top(st).uid === c.uid)?.relic?.cardId }))
  // Notes which card each continuous bonus comes from: the bonus change across the field during that card's step.
  const from = (label: string, step: () => void) => {
    const before = field.map((e) => e.bonus)
    step()
    field.forEach((e, i) => {
      if (e.bonus !== before[i]) (e.from ??= []).push({ n: e.bonus - before[i], label })
    })
  }
  for (const e of field) {
    const relic = s.players[e.owner].stories.find((st) => top(st).uid === e.c.uid)?.relic
    if (relic) from(card(relic).name, () => EFFECTS[relic.cardId]?.relicGrant?.(e))
  }
  // v0.4: traits from each player's home Scape (scapes.ts), before the cards' grants so "+N instead" sees them
  for (const e of field) {
    const sc = scapeOf(s, e.owner)
    if (sc) for (const name of scapeTraits(s, e.owner, e.c.uid)) from(sc.name, () => grantTo(e, name))
    const n = e.relic ? scapeRelicBonus(s, e.owner) : 0
    if (sc && n) from(sc.name, () => { e.bonus += n })
  }
  for (const id of GRANT_ORDER) for (const e of field) if (e.k.id === id) from(e.k.name, () => EFFECTS[id].grant!(field, e))
  for (const e of field) from(e.k.name, () => EFFECTS[e.k.id]?.boost?.(field, e))
  return new Map(field.map((e) => [e.c.uid, e]))
}

// ---------- cards ----------

function nameOf(s: GameState, uid: string) {
  const e = imagined(s).find((x) => x.c.uid === uid)
  return e ? card(e.c).name : 'It'
}
/** Music Entity in the field layers: its Domain, or "counts as Music" (Earthy Strums) */
const isMusic = (e: FieldEntity) => e.k.domain === 'Music' || has(e, 'music')
const isMusicNow = (s: GameState, c: CardInst) => card(c).domain === 'Music' || hasTrait(s, c.uid, 'music')
const mine = (self: FieldEntity) => (e: FieldEntity) => e.owner === self.owner
const wordOf = (domains: string[], echo?: number) => (k: Card) => k.type === 'Word' && domains.includes(k.domain) && (echo === undefined || k.echo === echo)
const entityOf = (domains: string[], chapter?: number) => (k: Card) => k.type === 'Entity' && domains.includes(k.domain) && (chapter === undefined || k.chapter === chapter)
const relicOf = (domains: string[]) => (k: Card) => k.type === 'Relic' && domains.includes(k.domain)
const yours = (s: GameState, p: PlayerIdx) => imagined(s, p).map((e) => e.c.uid)

/** "Forget 1 card" (from Thoughts), optionally then draw. */
function forgetCards(s: GameState, self: CardInst, owner: PlayerIdx, n: number, draw = 0) {
  const pl = s.players[owner]
  if (!pl.thoughts.length) {
    log(s, `${nm(self)}: ${pl.name} has no card to forget.`)
    for (let i = 0; i < draw && s.winner === null; i++) drawOne(s, owner)
    return
  }
  ask(s, { player: owner, sourceUid: self.uid, zone: 'thoughts', options: pl.thoughts.map((c) => c.uid), min: n, max: n, effect: 'forget', data: { src: nm(self), draw },
    prompt: `${nm(self)}: forget ${n} card${n === 1 ? '' : 's'} from your Thoughts${draw ? `, then draw ${draw}` : ''}.` }, '')
}

/** A Whisper ends the pending fight: no result, the attack is spent. */
function fightEnds(s: GameState, src: string) {
  endFight(s)
  s.lastFight = null
  log(s, `${src}: the fight ends.`)
}

/** Whisper on your own fighting Entity: +N for this fight, or N more flips. */
function onFighter(s: GameState, self: CardInst, owner: PlayerIdx, f: (uid: string) => void) {
  const uid = fighterOf(s, owner)
  if (!uid) return log(s, `${nm(self)}: no fighting Entity.`)
  f(uid)
}

/** Layer 2 order: Aqua Serenade and Camelia grant brave before Pyroblast reads it; fated (Aqua Serenade) before Hikari reads it. */
const GRANT_ORDER = ['SOFA-008', 'SOFA-096', 'SOFA-150', 'SOFA-019', 'SOFA-028', 'SOFA-142']

export const EFFECTS: Record<string, Effect> = {
  // ---------- Music Entities ----------
  // Aqua Beat — Gains brave until the end of your next turn.
  'SOFA-001': {
    onEnter: (s, self) => {
      log(s, 'Aqua Beat: brave until the end of your next turn.')
      giveTrait(s, self.uid, 'brave', { untilTurn: s.turn + 2 })
    },
  },
  // Sparkle Keys — Remember 1 Music Entity of Chapter 2.
  'SOFA-002': { onEnter: (s, self, owner) => remember(s, self, owner, 'Music Chapter 2 Entity', entityOf(['Music'], 2)) },
  // Earthy Strums — [O] {1}: 1 Entity counts as Music this turn.
  'SOFA-003': {
    onActivate: (s, self, owner) => traitTo(s, self, owner, imagined(s).map((e) => e.c.uid), 1, false, 'music', { oneTurn: true }, ['Entity', 'Entities']),
  },
  // Breezy Strings — Remember 1 Music Word with Echo 1.
  'SOFA-004': { onEnter: (s, self, owner) => remember(s, self, owner, 'Music Echo 1 Word', wordOf(['Music'], 1)) },
  // Blazing Melody — [O] {1}: up to 3 Entities gain brave this turn.
  'SOFA-005': {
    onActivate: (s, self, owner) => traitTo(s, self, owner, imagined(s).map((e) => e.c.uid), 3, true, 'brave', { oneTurn: true }, ['Entity', 'Entities']),
  },
  // Terra Harmonia — [O] {3}: Before a fight: 1 defending Music Entity gets +2.
  'SOFA-006': {
    // HOUSE RULE: used in the fight window when your Music Entity defends; the +2 lasts for that fight.
    fightTiming: true,
    blocked: (s, _self, owner) => {
      const f = s.pendingFight
      const uid = fighterOf(s, owner)
      if (!f || f.defender.player !== owner || !uid) return 'Only when one of your Music Entities defends.'
      const c = imagined(s, owner).find((e) => e.c.uid === uid)!.c
      return isMusicNow(s, c) ? null : 'Only when one of your Music Entities defends.'
    },
    onActivate: (s, self, owner) => onFighter(s, self, owner, (uid) => {
      addFightBonus(s, uid, 2, 'Terra Harmonia')
      log(s, `Terra Harmonia: ${nameOf(s, uid)} gets +2 for this fight.`)
    }),
  },
  // Luminelle — All your Music Entities gain inspiring.
  'SOFA-007': {
    onEnter: (s, _self, owner) => {
      log(s, 'Luminelle: your Music Entities gain inspiring.')
      for (const e of imagined(s, owner)) if (isMusicNow(s, e.c)) giveTrait(s, e.c.uid, 'inspiring')
    },
  },
  // Aqua Serenade — Your Music Pianists gain brave and fated, and ignore inoffensive (not inoffensive: +1 instead).
  // When told: your Music Entities get +1.
  'SOFA-008': {
    grant: (field, self) => {
      for (const e of field.filter(mine(self))) {
        if (!isMusic(e) || !e.k.title?.includes('Pianist')) continue
        grantTo(e, 'brave', 'fated')
        const i = e.traits.findIndex((t) => t.name === 'inoffensive')
        if (i >= 0) e.traits.splice(i, 1)
        else e.bonus += 1
      }
    },
    onDeleted: (s, _self, owner) => {
      log(s, 'Aqua Serenade: your Music Entities get +1.')
      for (const e of imagined(s, owner)) if (isMusicNow(s, e.c)) addBonus(s, e.c.uid, 1, false, 'Aqua Serenade')
    },
  },
  // Zephyr Melody — Forget 1 card. Remember 1 Music Word with Echo 1 and 1 with Echo 2.
  'SOFA-009': {
    onEnter: (s, self, owner) => {
      forgetCards(s, self, owner, 1)
      remember(s, self, owner, 'Music Echo 1 Word', wordOf(['Music'], 1))
      remember(s, self, owner, 'Music Echo 2 Word', wordOf(['Music'], 2))
    },
  },
  // Pyrothump — no text (the vanilla bonus pays for its stats)
  // Rhythmic Inferno — Your other brave Music Entities get +1.
  'SOFA-011': {
    boost: (field, self) => {
      for (const e of field.filter(mine(self))) if (e !== self && isMusic(e) && has(e, 'brave')) e.bonus += 1
    },
  },
  // Volt Strummer — Gets +1 for each Music Entity you imagine (itself included).
  'SOFA-012': {
    boost: (field, self) => { self.bonus += field.filter((e) => e.owner === self.owner && isMusic(e)).length },
  },
  // Dante Shadowstrike — [O] {3} Once per turn: remember any Word. To imagine him, forget 2 of your Stories.
  'SOFA-013': {
    continueBlocked: (s, owner, story) => (s.players[owner].stories.filter((st) => st !== story).length >= 2 ? null : 'Needs 2 other Stories to forget.'),
    onEnter: (s, self, owner) => {
      const options = s.players[owner].stories.filter((st) => top(st).uid !== self.uid).map((st) => top(st).uid)
      ask(s, { player: owner, sourceUid: self.uid, zone: 'field', options, min: 2, max: 2, effect: 'forgetStories', data: { src: 'Dante Shadowstrike' },
        prompt: 'Dante Shadowstrike: forget 2 of your other Stories (all their cards go to your Reverie).' }, 'Dante Shadowstrike: no Story to forget.')
    },
    onActivate: (s, self, owner) => remember(s, self, owner, 'Word', (k) => k.type === 'Word'),
  },
  // Frost Melodist — When an Echo 3 Word lands in your Chant: remember 1 Word from that Chant.
  'SOFA-014': {
    onChantLanded: (s, self, owner, word) => {
      if (card(word).echo !== 3) return
      const options = s.players[owner].chants.map((c) => c.uid)
      ask(s, { player: owner, sourceUid: self.uid, zone: 'discard', options, min: 0, max: 1, effect: 'recall', data: { src: 'Frost Melodist' },
        prompt: 'Frost Melodist: take 1 Word of the completed Chant back into your Thoughts.' }, '')
    },
  },
  // Axel Ironheart — Forget 1 card. Find Metal Saxophone, Mjölnir's Roar in your Memories and play it.
  'SOFA-015': {
    // HOUSE RULE: "play it" = equip it to Axel's own Story (replacing a Relic there). The forget is asked after the search.
    onEnter: (s, self, owner) => {
      const pl = s.players[owner]
      const sax = pl.memories.find((c) => c.cardId === 'SOFA-132')
      const story = pl.stories.find((st) => top(st).uid === self.uid)
      if (!sax || !story) {
        shuffle(s, pl.memories)
        log(s, `Axel Ironheart: ${pl.name} finds no Metal Saxophone in their Memories.`)
      } else {
        pl.memories = pl.memories.filter((c) => c !== sax)
        shuffle(s, pl.memories)
        if (story.relic) {
          pl.discard.push(story.relic)
          log(s, `${card(story.relic).name} is forgotten: 1 Relic per Story.`)
        }
        story.relic = sax
        story.relicTurn = s.turn
        log(s, 'Axel Ironheart finds Metal Saxophone, Mjölnir’s Roar and plays it on his Story.')
        equipped(s, sax, owner, story)
      }
      forgetCards(s, self, owner, 1)
    },
  },
  // Melodic Sage — Remember 1 Music or Nature Relic.
  'SOFA-016': { onEnter: (s, self, owner) => remember(s, self, owner, 'Music or Nature Relic', relicOf(['Music', 'Nature'])) },
  // Enchanting Druid — Remember 1 Music or Nature Word.
  'SOFA-017': { onEnter: (s, self, owner) => remember(s, self, owner, 'Music or Nature Word', wordOf(['Music', 'Nature'])) },
  // Letitia — Remember 1 Music or Nature Entity.
  'SOFA-018': { onEnter: (s, self, owner) => remember(s, self, owner, 'Music or Nature Entity', entityOf(['Music', 'Nature'])) },
  // Pyroblast — With Pyrothump imagined: your Music Entities gain brave (already brave: +2 instead).
  'SOFA-019': {
    grant: (field, self) => {
      if (!field.some((e) => e.owner === self.owner && e.k.id === 'SOFA-010')) return
      for (const e of field.filter(mine(self))) {
        if (!isMusic(e)) continue
        if (has(e, 'brave')) e.bonus += 2
        else grantTo(e, 'brave')
      }
    },
  },
  // Luna Harmonia — Imagine her only in a new Story, when you imagine a Chapter 2+ Entity. Forgotten when any other
  // Entity is forgotten. Your Music Entities get +2.
  'SOFA-020': {
    // HOUSE RULE: she can start a new Story on a turn you've imagined a Chapter 2+ Entity (before or after her).
    startAnyway: (s, owner) => s.players[owner].bigTurn === s.turn,
    continueBlocked: () => 'Only in a new Story.',
    // HOUSE RULE: "forgotten" = any Entity card going to the Reverie or turning face down (told); she goes through the
    // normal reading path, so protection and timeless can save her.
    onOtherForgotten: (s, self) => {
      if (ownerOf(s, self.uid) === null) return
      log(s, 'Luna Harmonia: another Entity was forgotten, so she goes too.')
      destroy(s, self.uid, false)
    },
    boost: (field, self) => {
      for (const e of field.filter(mine(self))) if (isMusic(e)) e.bonus += 2
    },
  },
  // Camelia Nightshade — Your Music Entities get +3 this turn. While imagined, they gain brave, charming and defender.
  'SOFA-096': {
    onEnter: (s, _self, owner) => {
      log(s, 'Camelia Nightshade: your Music Entities get +3 this turn.')
      for (const e of imagined(s, owner)) if (isMusicNow(s, e.c)) addBonus(s, e.c.uid, 3, true, 'Camelia Nightshade')
    },
    grant: (field, self) => {
      for (const e of field.filter(mine(self))) if (isMusic(e)) grantTo(e, 'brave', 'charming', 'defender')
    },
  },

  // ---------- Fate Entities ----------
  // Familiar Hiroshi — Remember 1 Fate Relic.
  'SOFA-021': { onEnter: (s, self, owner) => remember(s, self, owner, 'Fate Relic', relicOf(['Fate'])) },
  // Familiar Kuro — After a fight: the Entity it attacked gains starless. If it wins, it gets +1.
  'SOFA-022': {
    afterFight: (s, self, _owner, f) => {
      if (f.role === 'attacker' && ownerOf(s, f.foe.uid) !== null) {
        giveTrait(s, f.foe.uid, 'starless')
        log(s, `Familiar Kuro: ${nm(f.foe)} gains starless.`)
      }
      if (f.won && ownerOf(s, self.uid) !== null) {
        addBonus(s, self.uid, 1, false, 'Familiar Kuro won')
        log(s, 'Familiar Kuro wins: it gets +1.')
      }
    },
  },
  // Familiar Ryuji — [O]: Continue this Story with 1 Fate Entity of Chapter 2 from your Thoughts.
  // It gains fated (already fated: +1) and inoffensive this turn.
  'SOFA-023': {
    // HOUSE RULE: ignores the once-per-turn Story move; usable once (he is covered afterwards).
    blocked: (s, _self, owner) => (s.players[owner].thoughts.some((c) => entityOf(['Fate'], 2)(card(c))) ? null : 'No Fate Chapter 2 Entity in your Thoughts.'),
    onActivate: (s, self, owner) => {
      const options = s.players[owner].thoughts.filter((c) => entityOf(['Fate'], 2)(card(c))).map((c) => c.uid)
      ask(s, { player: owner, sourceUid: self.uid, zone: 'thoughts', options, min: 1, max: 1, effect: 'ryuji',
        prompt: 'Familiar Ryuji: choose a Fate Chapter 2 Entity to continue his Story. It gains fated (+1 if it has it) and inoffensive this turn.' },
      'Familiar Ryuji: no Fate Chapter 2 Entity in Thoughts.')
    },
  },
  // Familiar Raiden — Up to 2 enemy Entities gain starless.
  'SOFA-024': {
    onEnter: (s, self, owner) => traitTo(s, self, owner, yours(s, other(owner)), 2, true, 'starless', {}, ["opponent's Entity", "opponent's Entities"]),
  },
  // Familiar Takeshi — 1 other Entity gains fated.
  'SOFA-025': {
    onEnter: (s, self, owner) =>
      traitTo(s, self, owner, imagined(s).filter((e) => e.c.uid !== self.uid).map((e) => e.c.uid), 1, false, 'fated', {}, ['other Entity', 'other Entities']),
  },
  // Kazuki Amagiri — Remember 1 Fate Word with Echo 2. Once per turn, when you Echo: remember 1 Fate Word with Echo 1, then forget 1 card.
  'SOFA-026': {
    onEnter: (s, self, owner) => remember(s, self, owner, 'Fate Echo 2 Word', wordOf(['Fate'], 2)),
    // once per turn by itself: one Word lands per turn
    onEcho: (s, self, owner) => {
      remember(s, self, owner, 'Fate Echo 1 Word', wordOf(['Fate'], 1))
      forgetCards(s, self, owner, 1)
    },
  },
  // Kurogane Ikazuchi — When it would be told, reveal 1 of your Values instead. When an Entity it fights is told: it gets +1.
  'SOFA-027': {
    insteadOfDeletion: (s, _self, owner) => {
      // Rules thread (2026-12-07): only while a face-down Value is left; otherwise it is told as usual
      if (RULES.insteadNeedsValue && s.players[owner].essence <= 0) return false
      log(s, `Kurogane Ikazuchi isn't told: ${s.players[owner].name} reveals 1 Value instead.`)
      loseEssence(s, owner, 1, 'Kurogane Ikazuchi', undefined, true)
      return true
    },
    afterFight: (s, self, _owner, f) => {
      if (!f.deletedFoe || ownerOf(s, self.uid) === null) return
      addBonus(s, self.uid, 1, false, 'Kurogane’s foe was told')
      log(s, 'Kurogane Ikazuchi’s foe is told: it gets +1.')
    },
  },
  // Hikari Mizuki — Your Entities can't be read until the end of your next turn. While imagined: your Entities gain fated (already fated: +2).
  'SOFA-028': {
    onEnter: (s, _self, owner) => {
      // HOUSE RULE: protects the Entities imagined now (UNDELETABLE trait), through global turn s.turn + 2.
      log(s, 'Hikari Mizuki: your Entities can’t be told until the end of your next turn.')
      for (const e of imagined(s, owner)) giveTrait(s, e.c.uid, UNDELETABLE, { untilTurn: s.turn + 2 })
    },
    grant: (field, self) => {
      for (const e of field.filter(mine(self))) {
        if (has(e, 'fated')) e.bonus += 2
        else grantTo(e, 'fated')
      }
    },
  },
  // Noboru Amano — All enemy Entities gain starless; those already starless are read. When read: 1 of your Entities gains fated.
  'SOFA-029': {
    onEnter: (s, _self, owner) => {
      log(s, 'Noboru Amano: all enemy Entities gain starless; those already starless are read.')
      const foes = imagined(s, other(owner)).map((e) => ({ c: e.c, had: hasTrait(s, e.c.uid, 'starless') }))
      for (const { c, had } of foes) {
        if (ownerOf(s, c.uid) === null) continue
        if (had) destroy(s, c.uid)
        else {
          giveTrait(s, c.uid, 'starless')
          log(s, `${nm(c)} gains starless.`)
        }
      }
    },
    onDeleted: (s, self, owner) => traitTo(s, self, owner, yours(s, owner), 1, false, 'fated', {}, ['of your Entities', 'of your Entities']),
  },
  // Seiji Tenno — no text
  // Prima — Your Entities gain timeless and fated; +2 for each they already have. When read: read all your Entities.
  'SOFA-097': {
    onEnter: (s, _self, owner) => {
      log(s, 'Prima: your Entities gain timeless and fated (+2 for each they already have).')
      for (const e of imagined(s, owner)) {
        const had = ['timeless', 'fated'].filter((t) => hasTrait(s, e.c.uid, t))
        for (const t of ['timeless', 'fated']) if (!had.includes(t)) giveTrait(s, e.c.uid, t)
        if (had.length) addBonus(s, e.c.uid, 2 * had.length, false, 'Prima')
      }
    },
    onDeleted: (s, _self, owner) => {
      // HOUSE RULE: reads the Entities imagined when it resolves (incl. the one revealed under Prima);
      // Entities revealed by these readings stay.
      log(s, `Prima: all of ${s.players[owner].name}'s Entities are told.`)
      for (const e of imagined(s, owner)) destroy(s, e.c.uid, false)
    },
  },

  // ---------- Words (green). [B] happens when the Word lands in your Chant; Whisper Words can also be played in a fight. ----------
  // Rhapsody of Courage — Whisper. Before a fight: 1 Entity gains brave this turn. Or, before or during a fight: 1 Entity gets +2 for that fight.
  'SOFA-041': {
    onEnter: (s, self, owner) => traitTo(s, self, owner, yours(s, owner), 1, false, 'brave', { oneTurn: true }, ['of your Entities', 'of your Entities']),
    onWhisper: (s, self, owner) => onFighter(s, self, owner, (uid) => {
      addFightBonus(s, uid, 2, 'Rhapsody of Courage')
      log(s, `Rhapsody of Courage: ${nameOf(s, uid)} gets +2 for this fight.`)
    }),
  },
  // Symphony of Illusion — 1 Entity gains stealth this turn. Echo (Whisper), during a fight: the fight ends.
  'SOFA-042': {
    // HOUSE RULE: stealth lasts until your next turn (its rulebook meaning), so it protects through the opponent's turn.
    onEnter: (s, self, owner) => traitTo(s, self, owner, yours(s, owner), 1, false, 'stealth', { untilTurn: s.turn + 1 }, ['of your Entities', 'of your Entities']),
    onWhisper: (s) => fightEnds(s, 'Symphony of Illusion'),
  },
  // Harmony of Healing — Your Values can't be revealed until your next turn. Echo: draw 1.
  'SOFA-043': {
    onEnter: (s, _self, owner) => {
      s.players[owner].shieldUntil = s.turn + 1
      log(s, `Harmony of Healing: ${s.players[owner].name}'s Values can't be revealed until their next turn.`)
    },
    onEcho: (s, _self, owner) => drawOne(s, owner),
  },
  // Crescendo of Chaos — Whisper. During a fight: 1 Entity flips 2 more cards.
  'SOFA-044': {
    onWhisper: (s, self, owner) => onFighter(s, self, owner, (uid) => {
      const m = (s.mods[uid] = modsOf(s, uid))
      m.fightFlips = (m.fightFlips ?? 0) + 2
      log(s, `Crescendo of Chaos: ${nameOf(s, uid)} flips 2 more cards if it flips.`)
    }),
  },
  // Forgotten Voice: Aria — Remember 1 Music Entity of Chapter 3 and continue any Story with it.
  'SOFA-045': {
    // HOUSE RULE: "any Story" = any of your Stories, ignoring the Chapter order and the once-per-turn move.
    onEnter: (s, self, owner) => remember(s, self, owner, 'Music Chapter 3 Entity', entityOf(['Music'], 3), 'any'),
  },
  // Sakura Blossom Call — Not during a fight: remember 1 Fate Entity of Chapter 1 and continue a Story that has a Familiar. Echo: draw 1.
  'SOFA-046': {
    onEnter: (s, self, owner) => remember(s, self, owner, 'Fate Chapter 1 Entity', entityOf(['Fate'], 1), 'familiar'),
    onEcho: (s, _self, owner) => drawOne(s, owner),
  },
  // Crimson Vengeance — 1 Entity gains brave. When an Entity is told: 1 Entity gets +2 this turn. Echo: forget 1 card, draw 1.
  'SOFA-047': {
    onEnter: (s, self, owner) => traitTo(s, self, owner, yours(s, owner), 1, false, 'brave', {}, ['of your Entities', 'of your Entities']),
    // HOUSE RULE: while it sits in your Chant, any Entity being told triggers it; +2 goes to one of yours.
    onEntityRead: (s, self, owner) => ask(s, { player: owner, sourceUid: self.uid, zone: 'field', options: yours(s, owner), min: 1, max: 1, effect: 'bonus',
      data: { src: 'Crimson Vengeance', n: 2, oneTurn: true }, prompt: 'Crimson Vengeance: an Entity was told. Choose 1 of your Entities: it gets +2 this turn.' }, ''),
    onEcho: (s, self, owner) => forgetCards(s, self, owner, 1, 1),
  },
  // Clear Skies Knowledge — Draw 1, forget 1 card, and 1 Entity gains fated. Echo: do it again.
  'SOFA-048': {
    onEnter: (s, self, owner) => clearSkies(s, self, owner),
    onEcho: (s, self, owner) => clearSkies(s, self, owner),
  },
  // Storm Dragon Roar — Whisper. Before a fight: the fight ends. During a fight: your Entity gets +3. After a fight your Entity won: draw 1.
  'SOFA-049': {
    onWhisper: (s, self, owner) => ask(s, {
      player: owner, sourceUid: self.uid, zone: 'option', options: ['boost', 'end'], min: 1, max: 1, effect: 'storm',
      data: { src: 'Storm Dragon Roar', 'label.boost': 'Your Entity gets +3 (draw 1 if it wins)', 'label.end': 'The fight ends' },
      prompt: 'Storm Dragon Roar: choose one.',
    }, ''),
  },
  // The Way of the Sword — Whisper. During a fight: if your Entity is a Samurai, it gains brave, fated, inspiring and timeless this turn; +1 for each it already has.
  'SOFA-050': {
    onWhisper: (s, self, owner) => onFighter(s, self, owner, (uid) => {
      const c = imagined(s, owner).find((e) => e.c.uid === uid)!.c
      if (!card(c).title?.includes('Samurai')) return log(s, `The Way of the Sword: ${card(c).name} is not a Samurai, nothing happens.`)
      const traits = ['brave', 'fated', 'inspiring', 'timeless']
      const had = traits.filter((t) => hasTrait(s, uid, t))
      for (const t of traits) if (!had.includes(t)) giveTrait(s, uid, t, { oneTurn: true })
      if (had.length) addBonus(s, uid, had.length, true, 'The Way of the Sword')
      log(s, `The Way of the Sword: ${card(c).name} gains brave, fated, inspiring and timeless this turn${had.length ? ` (+${had.length} for those it had)` : ''}.`)
    }),
  },

  // ---------- Relics (gold): equipped to a Story, they power whichever Entity is on top (rulebook §6b) ----------
  // Magician Blade — Equip to a Story: its Entity gains fated.
  'SOFA-056': { relicGrant: (e) => grantTo(e, 'fated') },
  // Fallen's Shield — Your Values can't be revealed. At the end of your turn: reveal 1 of your Values. (the shield is in loseEssence)
  'SOFA-057': {
    relicEndOfTurn: (s, _self, owner) => {
      log(s, `Fallen’s Shield: ${s.players[owner].name} reveals 1 Value at the end of their turn.`)
      loseEssence(s, owner, 1, 'Fallen’s Shield', undefined, true)
    },
  },
  // Star's Reach — Forget 1 card. Equip to a Story: its Entity gains sneaky.
  'SOFA-058': {
    onEquip: (s, self, owner) => forgetCards(s, self, owner, 1),
    relicGrant: (e) => grantTo(e, 'sneaky'),
  },
  // Ruler's Insignia — Equip to a Story: its Entity gains inspiring.
  'SOFA-059': { relicGrant: (e) => grantTo(e, 'inspiring') },
  // Devil Drinker — Reveal 1 of your Values. Equip to a Story: its Entity gains dual-striker; it is told at the end of your next turn. Playable from your Reverie.
  'SOFA-060': {
    onEquip: (s, _self, owner) => {
      log(s, `Devil Drinker: ${s.players[owner].name} reveals 1 Value.`)
      loseEssence(s, owner, 1, 'Devil Drinker', undefined, true)
    },
    relicGrant: (e) => grantTo(e, 'dual-striker'),
    relicEndOfTurn: (s, _self, _owner, story) => {
      if (story.relicTurn === undefined || story.relicTurn < 0 || s.turn < story.relicTurn + 2) return
      story.relicTurn = -1
      log(s, `Devil Drinker: ${card(top(story)).name} is told at the end of the turn.`)
      destroy(s, top(story).uid, false)
    },
  },

  // ---------- Nature wave (SOFA-101..118): grows from told Chapters, remembers from the Reverie ----------
  // Moss Lantern — Remember 1 Nature Word with Echo 1.
  'SOFA-101': { onEnter: (s, self, owner) => remember(s, self, owner, 'Nature Echo 1 Word', wordOf(['Nature'], 1)) },
  // Briar Fox — Gains stealth until the end of your next turn.
  'SOFA-102': {
    onEnter: (s, self) => {
      log(s, 'Briar Fox: stealth until the end of your next turn.')
      giveTrait(s, self.uid, 'stealth', { untilTurn: s.turn + 2 })
    },
  },
  // Acorn Sentinel — Gains defender.
  'SOFA-103': {
    onEnter: (s, self) => {
      log(s, 'Acorn Sentinel gains defender.')
      giveTrait(s, self.uid, 'defender')
    },
  },
  // Rain Caller — [O] {1}: 1 Entity gets +2 this turn.
  'SOFA-104': {
    onActivate: (s, self, owner) => ask(s, { player: owner, sourceUid: self.uid, zone: 'field', options: imagined(s).map((e) => e.c.uid), min: 1, max: 1, effect: 'bonus',
      data: { src: 'Rain Caller', n: 2, oneTurn: true }, prompt: 'Rain Caller: choose 1 Entity. It gets +2 this turn.' }, 'Rain Caller: no Entity to target.'),
  },
  // Fern Listener — Remember 1 Entity from your Reverie.
  'SOFA-105': { onEnter: (s, self, owner) => regrow(s, self, owner, 'Entity', (k) => k.type === 'Entity') },
  // Thornwood Warden — Gets +1 for each told Chapter under its Story.
  'SOFA-106': { boost: (_field, self) => { self.bonus += self.told ?? 0 } },
  // Bloomveil — Remember 1 Entity or Word from your Reverie.
  'SOFA-107': { onEnter: (s, self, owner) => regrow(s, self, owner, 'Entity or Word', (k) => k.type === 'Entity' || k.type === 'Word') },
  // Autumn Stag — When told: 1 of your Entities gains timeless.
  'SOFA-108': { onDeleted: (s, self, owner) => traitTo(s, self, owner, yours(s, owner), 1, false, 'timeless', {}, ['of your Entities', 'of your Entities']) },
  // Marisol Tidegrove — Your other Nature Entities get +1.
  'SOFA-109': {
    boost: (field, self) => {
      for (const e of field.filter(mine(self))) if (e !== self && e.k.domain === 'Nature') e.bonus += 1
    },
  },
  // Hollowoak — Each of your Entities with a told Chapter under its Story gets +2 this turn.
  'SOFA-110': {
    onEnter: (s, _self, owner) => {
      const grown = s.players[owner].stories.filter((st) => (st.lost?.length ?? 0) > 0).map((st) => top(st))
      if (!grown.length) return log(s, 'Hollowoak: none of your Stories has a told Chapter yet.')
      log(s, 'Hollowoak: your Entities with a told Chapter under them get +2 this turn.')
      for (const c of grown) addBonus(s, c.uid, 2, true, 'Hollowoak')
    },
  },
  // Ember Moth Queen — Gains brave and inspiring.
  'SOFA-111': {
    onEnter: (s, self) => {
      log(s, 'Ember Moth Queen gains brave and inspiring.')
      giveTrait(s, self.uid, 'brave')
      giveTrait(s, self.uid, 'inspiring')
    },
  },
  // Sylvara — Remember 1 Entity from your Reverie. While imagined: your Nature Entities get +1 for each told Chapter under their Story.
  'SOFA-112': {
    onEnter: (s, self, owner) => regrow(s, self, owner, 'Entity', (k) => k.type === 'Entity'),
    boost: (field, self) => {
      for (const e of field.filter(mine(self))) if (e.k.domain === 'Nature') e.bonus += e.told ?? 0
    },
  },
  // Petal Storm — Whisper. 1 of your Entities gets +1 this turn. During a fight: your Entity gets +1, and +1 more for each told Chapter under its Story.
  'SOFA-113': {
    onEnter: (s, self, owner) => ask(s, { player: owner, sourceUid: self.uid, zone: 'field', options: yours(s, owner), min: 1, max: 1, effect: 'bonus',
      data: { src: 'Petal Storm', n: 1, oneTurn: true }, prompt: 'Petal Storm: choose 1 of your Entities. It gets +1 this turn.' }, 'Petal Storm: no Entity to target.'),
    onWhisper: (s, self, owner) => onFighter(s, self, owner, (uid) => {
      const told = s.players[owner].stories.find((st) => top(st).uid === uid)?.lost?.length ?? 0
      addFightBonus(s, uid, 1 + told, 'Petal Storm')
      log(s, `Petal Storm: ${nameOf(s, uid)} gets +${1 + told} for this fight${told ? ` (${told} told Chapter${told === 1 ? '' : 's'} under it)` : ''}.`)
    }),
  },
  // Turning of Seasons — Remember 1 card from your Reverie. Echo: draw 1.
  'SOFA-114': {
    onEnter: (s, self, owner) => regrow(s, self, owner, 'card', () => true),
    onEcho: (s, _self, owner) => drawOne(s, owner),
  },
  // Overgrowth — Your Nature Entities gain defender until your next turn. Echo: 1 of your Entities gets +2 this turn.
  'SOFA-115': {
    onEnter: (s, _self, owner) => {
      log(s, 'Overgrowth: your Nature Entities gain defender until your next turn.')
      for (const e of imagined(s, owner)) if (card(e.c).domain === 'Nature') giveTrait(s, e.c.uid, 'defender', { untilTurn: s.turn + 1 })
    },
    onEcho: (s, self, owner) => ask(s, { player: owner, sourceUid: self.uid, zone: 'field', options: yours(s, owner), min: 1, max: 1, effect: 'bonus',
      data: { src: 'Overgrowth', n: 2, oneTurn: true }, prompt: 'Overgrowth echoes: choose 1 of your Entities. It gets +2 this turn.' }, ''),
  },
  // Song of the World Tree — Remember 1 Nature Entity of Chapter 3 and continue any Story with it.
  'SOFA-116': { onEnter: (s, self, owner) => remember(s, self, owner, 'Nature Chapter 3 Entity', entityOf(['Nature'], 3), 'any') },
  // Rootbound Charm — Equip to a Story: its Entity gains defender.
  'SOFA-117': { relicGrant: (e) => grantTo(e, 'defender') },
  // Wildheart Antlers — Equip to a Story: its Entity gains brave.
  'SOFA-118': { relicGrant: (e) => grantTo(e, 'brave') },

  // ---------- Launch wave (SOFA-121..146) ----------
  // Familiar Sora — Draw 1, then forget 1 card.
  'SOFA-121': {
    onEnter: (s, self, owner) => {
      log(s, `Familiar Sora: ${s.players[owner].name} draws 1, then forgets 1 card.`)
      drawOne(s, owner)
      forgetCards(s, self, owner, 1)
    },
  },
  // Familiar Kitsu — Gains fated.
  'SOFA-122': { onEnter: (s, self) => selfGains(s, self, 'fated') },
  // Familiar Hoshi — Gains charming.
  'SOFA-123': { onEnter: (s, self) => selfGains(s, self, 'charming') },
  // Tsukiko Hoshimura — Look at the top 3 cards of your Memories. Put any of them on the bottom.
  'SOFA-124': { onEnter: (s, self, owner) => stargaze(s, self, owner, false) },
  // Ren Kagami — Gains fated and inspiring.
  'SOFA-125': { onEnter: (s, self) => selfGains(s, self, 'fated', 'inspiring') },
  // Akane Hoshizora — Your other fated Entities get +1.
  'SOFA-126': {
    boost: (field, self) => {
      for (const e of field.filter(mine(self))) if (e !== self && has(e, 'fated')) e.bonus += 1
    },
  },
  // Yumi Kanade — Remember 1 Fate Word or Fate Relic.
  'SOFA-127': { onEnter: (s, self, owner) => remember(s, self, owner, 'Fate Word or Fate Relic', (k) => k.domain === 'Fate' && (k.type === 'Word' || k.type === 'Relic')) },
  // Amaterasu Hoshino — Up to 2 enemy Entities gain starless. While imagined: your fated Entities get +1.
  'SOFA-128': {
    onEnter: (s, self, owner) => traitTo(s, self, owner, yours(s, other(owner)), 2, true, 'starless', {}, ["opponent's Entity", "opponent's Entities"]),
    boost: (field, self) => {
      for (const e of field.filter(mine(self))) if (has(e, 'fated')) e.bonus += 1
    },
  },
  // Wish Upon the Road — Whisper. 1 of your Entities gains fated. During a fight: your Entity flips 1 more card.
  'SOFA-129': {
    onEnter: (s, self, owner) => traitTo(s, self, owner, yours(s, owner), 1, false, 'fated', {}, ['of your Entities', 'of your Entities']),
    onWhisper: (s, self, owner) => onFighter(s, self, owner, (uid) => {
      const m = (s.mods[uid] = modsOf(s, uid))
      m.fightFlips = (m.fightFlips ?? 0) + 1
      log(s, `Wish Upon the Road: ${nameOf(s, uid)} flips 1 more card if it flips.`)
    }),
  },
  // Constellation Map — Look at the top 3 cards of your Memories. Put any of them on the bottom, then draw 1.
  'SOFA-130': { onEnter: (s, self, owner) => stargaze(s, self, owner, true) },
  // Familiar Moku — Gains sneaky until the end of your next turn.
  'SOFA-131': {
    onEnter: (s, self) => {
      log(s, 'Familiar Moku: sneaky until the end of your next turn.')
      giveTrait(s, self.uid, 'sneaky', { untilTurn: s.turn + 2 })
    },
  },
  // Metal Saxophone — Equip to a Story: its Entity gains brave. If it's a Music Entity, it also gets +1.
  'SOFA-132': {
    relicGrant: (e) => {
      grantTo(e, 'brave')
      if (isMusic(e)) e.bonus += 1
    },
  },
  // Harmonic Drums — Equip to a Story: its Entity gains brave.
  'SOFA-133': { relicGrant: (e) => grantTo(e, 'brave') },
  // Encore Spotlight — Equip to a Story: its Entity gains charming.
  'SOFA-134': { relicGrant: (e) => grantTo(e, 'charming') },
  // Pocket Piper — Remember 1 Music Relic.
  'SOFA-135': { onEnter: (s, self, owner) => remember(s, self, owner, 'Music Relic', relicOf(['Music'])) },
  // Tempo Twins — If you imagine another Music Entity, gains brave.
  'SOFA-136': {
    onEnter: (s, self, owner) => {
      if (!imagined(s, owner).some((e) => e.c.uid !== self.uid && isMusicNow(s, e.c))) return log(s, 'Tempo Twins: no other Music Entity to keep time with.')
      selfGains(s, self, 'brave')
    },
  },
  // Encore Conductor — When a Word lands in your Chant: 1 of your Music Entities gets +1 this turn.
  'SOFA-137': {
    onChantLanded: (s, self, owner) => ask(s, {
      player: owner, sourceUid: self.uid, zone: 'field', options: imagined(s, owner).filter((e) => isMusicNow(s, e.c)).map((e) => e.c.uid), min: 1, max: 1, effect: 'bonus',
      data: { src: 'Encore Conductor', n: 1, oneTurn: true }, prompt: 'Encore Conductor: a Word landed. Choose 1 of your Music Entities: it gets +1 this turn.',
    }, ''),
  },
  // Ballad of the Long Road — Your Music Entities gain inspiring this turn. Echo: draw 1.
  'SOFA-138': {
    onEnter: (s, _self, owner) => {
      log(s, 'Ballad of the Long Road: your Music Entities gain inspiring this turn.')
      for (const e of imagined(s, owner)) if (isMusicNow(s, e.c)) giveTrait(s, e.c.uid, 'inspiring', { oneTurn: true })
    },
    onEcho: (s, _self, owner) => drawOne(s, owner),
  },
  // Bramble Hedgehog — When told: remember 1 Nature Word with Echo 1.
  'SOFA-139': { onDeleted: (s, self, owner) => remember(s, self, owner, 'Nature Echo 1 Word', wordOf(['Nature'], 1)) },
  // Puddle Sprite — Remember 1 Nature Relic.
  'SOFA-140': { onEnter: (s, self, owner) => remember(s, self, owner, 'Nature Relic', relicOf(['Nature'])) },
  // Old Willow Ferryman — Remember 1 Word from your Reverie.
  'SOFA-141': { onEnter: (s, self, owner) => regrow(s, self, owner, 'Word', (k) => k.type === 'Word') },
  // Sporecap Elder — Your Entities with a told Chapter under their Story gain defender.
  'SOFA-142': {
    grant: (field, self) => {
      for (const e of field.filter(mine(self))) if ((e.told ?? 0) > 0) grantTo(e, 'defender')
    },
  },
  // Wisteria — 1 of your Entities gains timeless.
  'SOFA-143': { onEnter: (s, self, owner) => traitTo(s, self, owner, yours(s, owner), 1, false, 'timeless', {}, ['of your Entities', 'of your Entities']) },
  // Return to Soil — Draw 1. Echo: remember 1 Entity from your Reverie.
  'SOFA-144': {
    onEnter: (s, _self, owner) => {
      log(s, `Return to Soil: ${s.players[owner].name} draws 1.`)
      drawOne(s, owner)
    },
    onEcho: (s, self, owner) => regrow(s, self, owner, 'Entity', (k) => k.type === 'Entity'),
  },
  // Spring Comes Back — Your Nature Entities get +2 this turn.
  'SOFA-145': {
    onEnter: (s, _self, owner) => {
      log(s, 'Spring Comes Back: your Nature Entities get +2 this turn.')
      for (const e of imagined(s, owner)) if (card(e.c).domain === 'Nature') addBonus(s, e.c.uid, 2, true, 'Spring Comes Back')
    },
  },
  // Wayfinder's Lantern — Equip to a Story: its Entity gains inspiring.
  'SOFA-146': { relicGrant: (e) => grantTo(e, 'inspiring') },

  // ---------- Archetype wave (SOFA-147..176) ----------
  // Lumi & Lark — Gets +1 while you imagine another Music Entity.
  'SOFA-147': {
    boost: (field, self) => {
      if (field.some((e) => e !== self && mine(self)(e) && isMusic(e))) self.bonus += 1
    },
  },
  // Cobalt Cellist — Remember 1 Music Entity of Chapter 1.
  'SOFA-148': { onEnter: (s, self, owner) => remember(s, self, owner, 'Music Chapter 1 Entity', entityOf(['Music'], 1)) },
  // Vela Duo — Your Music Entities get +1 while you imagine 2 or more of them.
  'SOFA-149': {
    boost: (field, self) => {
      const music = field.filter((e) => mine(self)(e) && isMusic(e))
      if (music.length >= 2) for (const e of music) e.bonus += 1
    },
  },
  // Orion Brass — Your other Music Entities gain brave. (layer 2, in GRANT_ORDER)
  'SOFA-150': {
    grant: (field, self) => {
      for (const e of field.filter(mine(self))) if (e !== self && isMusic(e)) grantTo(e, 'brave')
    },
  },
  // Second Voice — Whisper. 1 of your Entities gets +1 this turn. During a fight: your Entity gets +1, or +2 if you imagine another Music Entity.
  'SOFA-151': {
    onEnter: (s, self, owner) => ask(s, { player: owner, sourceUid: self.uid, zone: 'field', options: yours(s, owner), min: 1, max: 1, effect: 'bonus',
      data: { src: 'Second Voice', n: 1, oneTurn: true }, prompt: 'Second Voice: choose 1 of your Entities. It gets +1 this turn.' }, 'Second Voice: no Entity to target.'),
    onWhisper: (s, self, owner) => onFighter(s, self, owner, (uid) => {
      const duet = imagined(s, owner).some((e) => e.c.uid !== uid && isMusicNow(s, e.c))
      addFightBonus(s, uid, duet ? 2 : 1, 'Second Voice')
      log(s, `Second Voice: ${nameOf(s, uid)} gets +${duet ? 2 : 1} for this fight${duet ? ' (another Music Entity sings along)' : ''}.`)
    }),
  },
  // Choir Novice — When a Word lands in your Chant: gets +1 this turn.
  'SOFA-152': {
    onChantLanded: (s, self) => {
      addBonus(s, self.uid, 1, true, 'Choir Novice')
      log(s, 'Choir Novice: a Word landed in the Chant, +1 this turn.')
    },
  },
  // Hymn Keeper — Remember 1 Word from your Reverie.
  'SOFA-153': { onEnter: (s, self, owner) => regrow(s, self, owner, 'Word', (k) => k.type === 'Word') },
  // Cantor Selene — If your Chant holds 2 or more Words, draw 1.
  'SOFA-154': {
    onEnter: (s, _self, owner) => {
      const n = s.players[owner].chants.length
      if (n < 2) return log(s, `Cantor Selene: the Chant holds ${n} Word${n === 1 ? '' : 's'}, no draw.`)
      log(s, `Cantor Selene: the Chant holds ${n} Words, ${s.players[owner].name} draws 1.`)
      drawOne(s, owner)
    },
  },
  // Requiem of Falling Stars — Your Music Entities get +1 this turn. Echo: 1 of them gains brave this turn.
  'SOFA-155': {
    onEnter: (s, _self, owner) => {
      log(s, 'Requiem of Falling Stars: your Music Entities get +1 this turn.')
      for (const e of imagined(s, owner)) if (isMusicNow(s, e.c)) addBonus(s, e.c.uid, 1, true, 'Requiem of Falling Stars')
    },
    onEcho: (s, self, owner) => traitTo(s, self, owner, imagined(s, owner).filter((e) => isMusicNow(s, e.c)).map((e) => e.c.uid), 1, false, 'brave', { oneTurn: true },
      ['of your Music Entities', 'of your Music Entities']),
  },
  // Aria for the Last Ship — Draw 2. Your Music Entities get +1 this turn.
  'SOFA-156': {
    onEnter: (s, _self, owner) => {
      log(s, `Aria for the Last Ship: ${s.players[owner].name} draws 2; your Music Entities get +1 this turn.`)
      drawOne(s, owner)
      drawOne(s, owner)
      for (const e of imagined(s, owner)) if (isMusicNow(s, e.c)) addBonus(s, e.c.uid, 1, true, 'Aria for the Last Ship')
    },
  },
  // Lucky Mika — In a fight: flips 1 more card. (situationalFlips)
  // Tarot Moth — Look at the top 3 cards of your Memories. Put any of them on the bottom.
  'SOFA-158': { onEnter: (s, self, owner) => stargaze(s, self, owner, false) },
  // Wager Knight — Gains brave. When told: draw 1.
  'SOFA-159': {
    onEnter: (s, self) => selfGains(s, self, 'brave'),
    onDeleted: (s, _self, owner) => {
      log(s, `Wager Knight is told: ${s.players[owner].name} draws 1.`)
      drawOne(s, owner)
    },
  },
  // Rook Fortuna — Your attacking Entities flip 1 more card. (situationalFlips)
  // All or Nothing — Whisper. 1 of your Entities gains brave this turn. During a fight: your Entity flips 2 more cards.
  'SOFA-161': {
    onEnter: (s, self, owner) => traitTo(s, self, owner, yours(s, owner), 1, false, 'brave', { oneTurn: true }, ['of your Entities', 'of your Entities']),
    onWhisper: (s, self, owner) => onFighter(s, self, owner, (uid) => {
      const m = (s.mods[uid] = modsOf(s, uid))
      m.fightFlips = (m.fightFlips ?? 0) + 2
      log(s, `All or Nothing: ${nameOf(s, uid)} flips 2 more cards if it flips.`)
    }),
  },
  // Gloam Page — 1 enemy Entity gains starless.
  'SOFA-162': { onEnter: (s, self, owner) => traitTo(s, self, owner, yours(s, other(owner)), 1, false, 'starless', {}, ["opponent's Entity", "opponent's Entities"]) },
  // Shade Vesper — Gets +1 when fighting a starless Entity. (situationalParts)
  // Duke Umbra — When told: up to 2 enemy Entities gain starless.
  'SOFA-164': { onDeleted: (s, self, owner) => traitTo(s, self, owner, yours(s, other(owner)), 2, true, 'starless', {}, ["opponent's Entity", "opponent's Entities"]) },
  // Lady Nocturne — Your Entities get +1 when fighting a starless Entity. (situationalParts)
  // Veil of the New Moon — 1 enemy Entity gains starless. Echo: draw 1.
  'SOFA-166': {
    onEnter: (s, self, owner) => traitTo(s, self, owner, yours(s, other(owner)), 1, false, 'starless', {}, ["opponent's Entity", "opponent's Entities"]),
    onEcho: (s, _self, owner) => drawOne(s, owner),
  },
  // Seedling Scamp — Remember 1 Nature Entity of Chapter 1.
  'SOFA-167': { onEnter: (s, self, owner) => remember(s, self, owner, 'Nature Chapter 1 Entity', entityOf(['Nature'], 1)) },
  // Clover Mite — Gets +1 while you imagine 2 or more Chapter 1 Entities.
  'SOFA-168': {
    boost: (field, self) => {
      if (field.filter((e) => mine(self)(e) && e.k.chapter === 1).length >= 2) self.bonus += 1
    },
  },
  // Pollen Chorus — Your other Chapter 1 Nature Entities gain brave this turn.
  'SOFA-169': {
    onEnter: (s, self, owner) => {
      log(s, 'Pollen Chorus: your other Chapter 1 Nature Entities gain brave this turn.')
      for (const e of imagined(s, owner)) {
        const k = card(e.c)
        if (e.c.uid !== self.uid && k.chapter === 1 && k.domain === 'Nature') giveTrait(s, e.c.uid, 'brave', { oneTurn: true })
      }
    },
  },
  // Mother Bloom — Your Chapter 1 Entities get +1.
  'SOFA-170': {
    boost: (field, self) => {
      for (const e of field.filter(mine(self))) if (e.k.chapter === 1) e.bonus += 1
    },
  },
  // Scatter the Seeds — Remember 1 Nature Entity of Chapter 1. Echo: draw 1.
  'SOFA-171': {
    onEnter: (s, self, owner) => remember(s, self, owner, 'Nature Chapter 1 Entity', entityOf(['Nature'], 1)),
    onEcho: (s, _self, owner) => drawOne(s, owner),
  },
  // Pebble Golem — Gains defender.
  'SOFA-172': { onEnter: (s, self) => selfGains(s, self, 'defender') },
  // Barkskin Monk — When told: 1 of your Entities gains defender.
  'SOFA-173': { onDeleted: (s, self, owner) => traitTo(s, self, owner, yours(s, owner), 1, false, 'defender', {}, ['of your Entities', 'of your Entities']) },
  // Granite Ent — Gains defender. Your other defending Entities get +1. (situationalParts)
  'SOFA-174': { onEnter: (s, self) => selfGains(s, self, 'defender') },
  // Ironbark Shield — Equip to a Story: its Entity gains defender. It gets +1 while defending. (situationalParts)
  'SOFA-175': { relicGrant: (e) => grantTo(e, 'defender') },
  // Gaia Stonecrown — Your defender Entities get +2 while defending. (situationalParts)

  // ---------- Tech, the fourth Domain (SOFA-177..196) ----------
  // Bolt Kit — Remember 1 Tech Relic.
  'SOFA-177': { onEnter: (s, self, owner) => remember(s, self, owner, 'Tech Relic', relicOf(['Tech'])) },
  // Cog Drone — Gets +1 while it holds a Relic.
  'SOFA-178': { boost: (_field, self) => { if (self.relic) self.bonus += 1 } },
  // Rivet Twins — Gains brave.
  'SOFA-182': { onEnter: (s, self) => selfGains(s, self, 'brave') },
  // Spark Courier — Draw 1, then forget 1 card.
  'SOFA-183': {
    onEnter: (s, self, owner) => {
      log(s, `Spark Courier: ${s.players[owner].name} draws 1, then forgets 1 card.`)
      drawOne(s, owner)
      forgetCards(s, self, owner, 1)
    },
  },
  // Lens Owl — Look at the top 3 cards of your Memories. Put any of them on the bottom.
  'SOFA-184': { onEnter: (s, self, owner) => stargaze(s, self, owner, false) },
  // Pocket Mech — Gains defender.
  'SOFA-185': { onEnter: (s, self) => selfGains(s, self, 'defender') },
  // Scrap Fox — Remember 1 Relic from your Reverie.
  'SOFA-186': { onEnter: (s, self, owner) => regrow(s, self, owner, 'Relic', (k) => k.type === 'Relic') },
  // Hana Tetsuya — Your other Entities that hold a Relic get +1.
  'SOFA-179': {
    boost: (field, self) => {
      for (const e of field.filter(mine(self))) if (e !== self && e.relic) e.bonus += 1
    },
  },
  // Gearheart Paladin — Gains defender. Gets +1 while it holds a Relic.
  'SOFA-187': {
    onEnter: (s, self) => selfGains(s, self, 'defender'),
    boost: (_field, self) => { if (self.relic) self.bonus += 1 },
  },
  // Professor Quill — Remember 1 Tech Word or Tech Relic.
  'SOFA-188': { onEnter: (s, self, owner) => remember(s, self, owner, 'Tech Word or Tech Relic', (k) => k.domain === 'Tech' && (k.type === 'Word' || k.type === 'Relic')) },
  // Nova Sentinel — Gains brave and charming.
  'SOFA-189': { onEnter: (s, self) => selfGains(s, self, 'brave', 'charming') },
  // Iris Kurokane — Your Chapter 1 Tech Entities get +1.
  'SOFA-190': {
    boost: (field, self) => {
      for (const e of field.filter(mine(self))) if (e.k.chapter === 1 && e.k.domain === 'Tech') e.bonus += 1
    },
  },
  // Vega Steelwing — Remember 1 Tech Relic. While imagined: your Entities that hold a Relic get +1.
  'SOFA-191': {
    onEnter: (s, self, owner) => remember(s, self, owner, 'Tech Relic', relicOf(['Tech'])),
    boost: (field, self) => {
      for (const e of field.filter(mine(self))) if (e.relic) e.bonus += 1
    },
  },
  // Overclock — Whisper. 1 of your Entities gets +1 this turn. During a fight: your Entity gets +1, or +2 if it holds a Relic.
  'SOFA-181': {
    onEnter: (s, self, owner) => ask(s, { player: owner, sourceUid: self.uid, zone: 'field', options: yours(s, owner), min: 1, max: 1, effect: 'bonus',
      data: { src: 'Overclock', n: 1, oneTurn: true }, prompt: 'Overclock: choose 1 of your Entities. It gets +1 this turn.' }, 'Overclock: no Entity to target.'),
    onWhisper: (s, self, owner) => onFighter(s, self, owner, (uid) => {
      const geared = !!s.players[owner].stories.find((st) => top(st).uid === uid)?.relic
      addFightBonus(s, uid, geared ? 2 : 1, 'Overclock')
      log(s, `Overclock: ${nameOf(s, uid)} gets +${geared ? 2 : 1} for this fight${geared ? ' (its Relic runs hot)' : ''}.`)
    }),
  },
  // Blueprint Recall — Remember 1 Tech Relic. Echo: draw 1.
  'SOFA-192': {
    onEnter: (s, self, owner) => remember(s, self, owner, 'Tech Relic', relicOf(['Tech'])),
    onEcho: (s, _self, owner) => drawOne(s, owner),
  },
  // Emergency Repair — Draw 1. Your Entities that hold a Relic get +1 this turn.
  'SOFA-193': {
    onEnter: (s, _self, owner) => {
      log(s, `Emergency Repair: ${s.players[owner].name} draws 1; their Entities that hold a Relic get +1 this turn.`)
      drawOne(s, owner)
      for (const st of s.players[owner].stories) if (st.relic) addBonus(s, top(st).uid, 1, true, 'Emergency Repair')
    },
  },
  // Starforged Gauntlet — Equip to a Story: its Entity gets +1.
  'SOFA-180': { relicGrant: (e) => { e.bonus += 1 } },
  // Jet Boots — Equip to a Story: its Entity gains brave.
  'SOFA-194': { relicGrant: (e) => grantTo(e, 'brave') },
  // Mirror Plating — Equip to a Story: its Entity gains defender.
  'SOFA-195': { relicGrant: (e) => grantTo(e, 'defender') },
  // Pocket Telescope — Equip to a Story: its Entity gains inspiring.
  'SOFA-196': { relicGrant: (e) => grantTo(e, 'inspiring') },
}

// ---------- fight-only bonuses that depend on the role or the foe (archetype wave) ----------

/** The Entity fighting against `uid` in the pending fight, or null. */
function foeIn(s: GameState, uid: string): CardInst | null {
  const f = s.pendingFight
  if (!f) return null
  const a = fighterOf(s, f.attacker.player)
  const d = fighterOf(s, f.defender.player)
  if (uid === a && d) return imagined(s).find((e) => e.c.uid === d)?.c ?? null
  if (uid === d && a) return imagined(s).find((e) => e.c.uid === a)?.c ?? null
  return null
}

/** Bonuses that count only in a fight, by role or by foe: Shade Vesper, Lady Nocturne, Granite Ent, Ironbark Shield, Gaia Stonecrown. */
export function situationalParts(s: GameState, uid: string, role: 'attacker' | 'defender'): BonusPart[] {
  const me = imagined(s).find((e) => e.c.uid === uid)
  if (!me) return []
  const parts: BonusPart[] = []
  const add = (n: number, label: string) => parts.push({ n, label })
  const foe = foeIn(s, uid)
  const foeStarless = !!foe && hasTrait(s, foe.uid, 'starless')
  const allies = imagined(s, me.owner)
  if (foeStarless) {
    if (me.c.cardId === 'SOFA-163') add(1, 'Shade Vesper (vs starless)')
    for (const e of allies) if (e.c.cardId === 'SOFA-165') add(1, 'Lady Nocturne (vs starless)')
  }
  if (role === 'defender') {
    for (const e of allies) if (e.c.cardId === 'SOFA-174' && e.c.uid !== uid) add(1, 'Granite Ent (defending)')
    const relic = s.players[me.owner].stories.find((st) => top(st).uid === uid)?.relic
    if (relic?.cardId === 'SOFA-175') add(1, 'Ironbark Shield (defending)')
    if (hasTrait(s, uid, 'defender')) for (const e of allies) if (e.c.cardId === 'SOFA-176') add(2, 'Gaia Stonecrown (defending)')
  }
  return parts
}

/** Extra flips that count only in a fight: Lucky Mika (always), Rook Fortuna (your attackers). */
export function situationalFlips(s: GameState, uid: string, role: 'attacker' | 'defender'): number {
  const me = imagined(s).find((e) => e.c.uid === uid)
  if (!me) return 0
  let n = me.c.cardId === 'SOFA-157' ? 1 : 0
  if (role === 'attacker') n += imagined(s, me.owner).filter((e) => e.c.cardId === 'SOFA-160').length
  return n
}

/** "[B]: Gains <traits>." on the Entity itself. */
function selfGains(s: GameState, self: CardInst, ...traits: string[]) {
  log(s, `${nm(self)} gains ${traits.join(' and ')}.`)
  for (const t of traits) giveTrait(s, self.uid, t)
}

/** Tsukiko Hoshimura, Constellation Map: look at the top 3 of your Memories, put any of them on the bottom (then draw 1). */
function stargaze(s: GameState, self: CardInst, owner: PlayerIdx, draw: boolean) {
  const pl = s.players[owner]
  const options = pl.memories.slice(0, 3).map((c) => c.uid)
  log(s, `${nm(self)}: ${pl.name} looks at the top ${options.length} cards of their Memories.`)
  if (!options.length) {
    if (draw) drawOne(s, owner)
    return
  }
  ask(s, { player: owner, sourceUid: self.uid, zone: 'memories', options, min: 0, max: options.length, effect: 'bottom', data: draw ? { src: nm(self), draw: true } : { src: nm(self) },
    prompt: `${nm(self)}: these are the top ${options.length} cards of your Memories. Choose any to put on the bottom${draw ? ', then draw 1' : ''}.` }, '')
}

/** Clear Skies Knowledge: draw 1, forget 1 card, and 1 Entity gains fated. */
function clearSkies(s: GameState, self: CardInst, owner: PlayerIdx) {
  log(s, `Clear Skies Knowledge: ${s.players[owner].name} draws 1.`)
  drawOne(s, owner)
  forgetCards(s, self, owner, 1)
  traitTo(s, self, owner, imagined(s).map((e) => e.c.uid), 1, false, 'fated', {}, ['Entity', 'Entities'])
}
