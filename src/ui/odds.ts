import { card, hasHeartMark, type GameState, type PlayerIdx } from '../game/engine'

// What a flip is likely to bring, from the cards left in the player's own Memories (the player knows their deck list,
// so this tells them nothing the paper game hides). Flips come off the top of Memories; when Memories run short the
// rest come from the Subconscious, so both count.

export interface FlipOdds {
  /** cards that would be flipped */
  n: number
  /** average stars those cards bring */
  avgStars: number
  /** Heart-marked cards left in Memories (and the Subconscious, once Memories run short) */
  hearts: number
  /** chance that at least one of the n cards carries a Heart mark, 0..1 */
  heartChance: number
}

/** C(a, b) as a float, small numbers only */
function choose(a: number, b: number): number {
  if (b < 0 || b > a) return 0
  let r = 1
  for (let i = 1; i <= b; i++) r = (r * (a - b + i)) / i
  return r
}

export function flipOdds(s: GameState, p: PlayerIdx, n: number): FlipOdds {
  const pl = s.players[p]
  const pool = pl.memories.length >= n ? pl.memories : [...pl.memories, ...pl.extra]
  const m = pool.length
  const take = Math.min(n, m)
  if (!m || !take) return { n: take, avgStars: 0, hearts: 0, heartChance: 0 }
  const stars = pool.reduce((t, c) => t + card(c).stars, 0)
  const hearts = pool.filter(hasHeartMark).length
  const heartChance = hearts ? 1 - choose(m - hearts, take) / choose(m, take) : 0
  return { n: take, avgStars: (stars / m) * take, hearts, heartChance }
}

/** "about 2.4" with one decimal, or a whole number when it is one */
export const about = (x: number) => (Math.abs(x - Math.round(x)) < 0.05 ? String(Math.round(x)) : x.toFixed(1))
