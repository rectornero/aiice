// How good each card is for drafting, roughly 0 (filler) to 5 (bomb).
// MEASURED comes from bot-vs-bot drafts (tools: src/game/modes/ratings.sim.test.ts, see docs/game-modes.md):
// the win rate of drafted decks holding the card, turned into this scale. Cards added later fall back to a
// formula from their numbers until the next measuring run.

import { CARD_BY_ID } from '../cards'

/** generated: card id → rating */
export const MEASURED: Record<string, number> = {
  'SOFA-001': 2.89,
  'SOFA-002': 2.99,
  'SOFA-003': 3.42,
  'SOFA-004': 2.37,
  'SOFA-005': 2.97,
  'SOFA-006': 2.58,
  'SOFA-007': 1.95,
  'SOFA-008': 2.5,
  'SOFA-009': 1.75,
  'SOFA-010': 3.71,
  'SOFA-011': 1.57,
  'SOFA-012': 1.85,
  'SOFA-013': 0.25,
  'SOFA-014': 1.91,
  'SOFA-015': 1.99,
  'SOFA-016': 1.94,
  'SOFA-017': 1.99,
  'SOFA-018': 2.36,
  'SOFA-019': 2.51,
  'SOFA-020': 1.17,
  'SOFA-021': 2.89,
  'SOFA-022': 2.61,
  'SOFA-023': 1.91,
  'SOFA-024': 2.18,
  'SOFA-025': 2.54,
  'SOFA-026': 2.12,
  'SOFA-027': 2.05,
  'SOFA-028': 2.49,
  'SOFA-029': 2.67,
  'SOFA-030': 2.17,
  'SOFA-041': 1.99,
  'SOFA-042': 2.2,
  'SOFA-043': 1.52,
  'SOFA-044': 2.62,
  'SOFA-045': 1.16,
  'SOFA-046': 2.52,
  'SOFA-047': 3.15,
  'SOFA-048': 3.59,
  'SOFA-049': 3.01,
  'SOFA-050': 2.32,
  'SOFA-056': 2.86,
  'SOFA-057': 2.68,
  'SOFA-058': 2.39,
  'SOFA-059': 3.27,
  'SOFA-060': 2.5,
  'SOFA-096': 2.2,
  'SOFA-097': 2.99,
  'SOFA-101': 2.4,
  'SOFA-102': 3.18,
  'SOFA-103': 2.77,
  'SOFA-104': 2.76,
  'SOFA-105': 2.5,
  'SOFA-106': 2.59,
  'SOFA-107': 2.35,
  'SOFA-108': 2.4,
  'SOFA-109': 2.48,
  'SOFA-110': 2.19,
  'SOFA-111': 3.13,
  'SOFA-112': 1.76,
  'SOFA-113': 2.07,
  'SOFA-114': 2.33,
  'SOFA-115': 1.64,
  'SOFA-116': 1.29,
  'SOFA-117': 1.84,
  'SOFA-118': 2.4,
}

export function formulaRating(id: string): number {
  const c = CARD_BY_ID[id]
  if (!c) return 0
  const marks = (c.heart ? 0.4 : 0) + (c.eclipse ? 0.2 : 0) + (c.surge ? 0.2 : 0) + (c.shield ? 0.2 : 0) + c.stars * 0.25
  if (c.type === 'Entity') {
    const body = Math.max(c.sure, c.fate * 1.1) - (c.chapter - 1) * 0.9
    return Math.max(0, 1.5 + body + marks)
  }
  return 1.6 + (c.whisper ? 0.4 : 0) + marks
}

export const cardRating = (id: string) => MEASURED[id] ?? formulaRating(id)
