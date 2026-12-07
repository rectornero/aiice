// Builds a vs-bot match for the game modes: you in seat 0, the bot in seat 1, Values chosen at setup.

import { extraDeckFor } from '../../game/cards'
import type { BotPolicy, MatchSetup } from '../../game/driver'
import { newGame } from '../../game/engine'

export interface ModeDeck { cards: string[]; subconscious?: string[] }

export function botMatch(opts: { you: ModeDeck; rival: ModeDeck; names: [string, string]; bot: BotPolicy; seed?: number }): MatchSetup {
  const initial = newGame({
    seed: opts.seed ?? Math.floor(Math.random() * 2 ** 31),
    decks: [opts.you.cards, opts.rival.cards],
    extras: [extraDeckFor(opts.you.cards, opts.you.subconscious), extraDeckFor(opts.rival.cards, opts.rival.subconscious)],
    names: opts.names,
    chooseValues: true,
  })
  return { initial, seats: ['local', 'bot'], bot: opts.bot }
}
