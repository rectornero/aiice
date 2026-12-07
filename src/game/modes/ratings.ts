// How good each card is for drafting, roughly 0 (filler) to 5 (bomb).
// MEASURED comes from bot-vs-bot drafts (tools: src/game/modes/ratings.sim.test.ts, see docs/game-modes.md):
// the win rate of drafted decks holding the card, turned into this scale. Cards added later fall back to a
// formula from their numbers until the next measuring run.

import { CARD_BY_ID } from '../cards'

/** generated: card id → rating */
export const MEASURED: Record<string, number> = {
  'SOFA-001': 2.34,
  'SOFA-002': 2.38,
  'SOFA-003': 3.54,
  'SOFA-004': 1.94,
  'SOFA-005': 3.2,
  'SOFA-006': 1.86,
  'SOFA-007': 1.52,
  'SOFA-008': 2.01,
  'SOFA-009': 1.55,
  'SOFA-010': 3.72,
  'SOFA-011': 1.68,
  'SOFA-012': 1.58,
  'SOFA-013': 1.35,
  'SOFA-014': 1.41,
  'SOFA-015': 1.55,
  'SOFA-016': 2.59,
  'SOFA-017': 2.54,
  'SOFA-018': 1.86,
  'SOFA-019': 1.98,
  'SOFA-020': 1.76,
  'SOFA-021': 2.82,
  'SOFA-022': 2.87,
  'SOFA-023': 2.49,
  'SOFA-024': 2.09,
  'SOFA-025': 2.72,
  'SOFA-026': 2.37,
  'SOFA-027': 1.91,
  'SOFA-028': 2.88,
  'SOFA-029': 1.91,
  'SOFA-030': 3.11,
  'SOFA-041': 1.39,
  'SOFA-042': 1.81,
  'SOFA-043': 1.86,
  'SOFA-044': 1.48,
  'SOFA-045': 1.6,
  'SOFA-046': 2.16,
  'SOFA-047': 2.48,
  'SOFA-048': 2.59,
  'SOFA-049': 2.42,
  'SOFA-050': 1.89,
  'SOFA-056': 2.21,
  'SOFA-057': 1.98,
  'SOFA-058': 2.08,
  'SOFA-059': 2.59,
  'SOFA-060': 2.09,
  'SOFA-096': 2.36,
  'SOFA-097': 2.38,
  'SOFA-101': 2.15,
  'SOFA-102': 3.12,
  'SOFA-103': 2.34,
  'SOFA-104': 3.04,
  'SOFA-105': 2.29,
  'SOFA-106': 2.33,
  'SOFA-107': 2.03,
  'SOFA-108': 2.15,
  'SOFA-109': 2.39,
  'SOFA-110': 2.32,
  'SOFA-111': 3.28,
  'SOFA-112': 2.24,
  'SOFA-113': 1.63,
  'SOFA-114': 1.55,
  'SOFA-115': 1.61,
  'SOFA-116': 1.26,
  'SOFA-117': 1.43,
  'SOFA-118': 1.97,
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
