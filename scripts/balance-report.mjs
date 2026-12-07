// Reads the JSON files written by src/game/balance.test.ts (OUT=...) and prints a balance report in Markdown.
//   node scripts/balance-report.mjs /tmp/bal/run-*.json [--cards] [--matrix]
import fs from 'node:fs'

const args = process.argv.slice(2)
const files = args.filter((a) => !a.startsWith('--'))
const showCards = args.includes('--cards')
const showMatrix = args.includes('--matrix')
const brief = args.includes('--brief')
const pairs = files.flatMap((f) => JSON.parse(fs.readFileSync(f, 'utf8')))
const domainOf = (id) => (id.startsWith('music') ? 'Music' : id.startsWith('fate') ? 'Fate' : 'Nature')
const pct = (x) => `${(100 * x).toFixed(1)}%`

let games = 0
let decided = 0
let first = 0
let turns = 0
let draws = 0
const deck = {}
const dom = {}
const cards = {}
const matrix = {}
for (const r of pairs) {
  games += r.games
  draws += r.draws
  decided += r.games - r.draws
  first += r.firstWins
  turns += r.turns
  if (r.a === r.b) continue
  for (const [me, foe, w, l] of [[r.a, r.b, r.wins[0], r.wins[1]], [r.b, r.a, r.wins[1], r.wins[0]]]) {
    const d = (deck[me] ??= { w: 0, l: 0, n: 0, turns: 0 })
    d.w += w
    d.l += l
    d.n += r.games
    d.turns += r.turns
    ;(matrix[me] ??= {})[foe] = w / Math.max(1, w + l)
    if (domainOf(me) !== domainOf(foe)) {
      const k = `${domainOf(me)} vs ${domainOf(foe)}`
      const x = (dom[k] ??= { w: 0, l: 0 })
      x.w += w
      x.l += l
    }
    // card rows: games played and won, against this deck's own record in the same pairing
    for (const [id, [n, won]] of Object.entries(r.cards[me] ?? {})) {
      const c = (cards[`${me}|${id}`] ??= { deck: me, id, n: 0, won: 0, expect: 0 })
      c.n += n
      c.won += won
      c.expect += (n * w) / Math.max(1, r.games)
    }
  }
}

if (brief) {
  const wr = (d) => d.w / Math.max(1, d.w + d.l)
  const decks = Object.entries(deck).sort((a, b) => wr(b[1]) - wr(a[1]))
  const dd = (a, b) => { const x = dom[`${a} vs ${b}`]; return x ? (100 * x.w / (x.w + x.l)).toFixed(0) : '-' }
  const sd = Math.sqrt(decks.reduce((n, [, d]) => n + (wr(d) - 0.5) ** 2, 0) / decks.length)
  console.log(`1st ${pct(first / decided)} | ${(turns / games).toFixed(1)} turns | F>M ${dd('Fate', 'Music')} F>N ${dd('Fate', 'Nature')} M>N ${dd('Music', 'Nature')} | spread sd ${(100 * sd).toFixed(1)} | ` + decks.map(([id, d]) => `${id.replace('music', 'M').replace('fate', 'F').replace('nature', 'N')} ${(100 * wr(d)).toFixed(0)}`).join(', '))
  process.exit(0)
}
const out = []
out.push(`${games} games, ${pairs.length} pairings. First player wins ${pct(first / decided)} of decided games. Draws ${pct(draws / games)}. Average ${(turns / games).toFixed(1)} turns.`)
out.push('', '| deck | win rate | games | avg turns |', '|---|---|---|---|')
for (const [id, d] of Object.entries(deck).sort((a, b) => b[1].w / (b[1].w + b[1].l) - a[1].w / (a[1].w + a[1].l)))
  out.push(`| ${id} | ${pct(d.w / (d.w + d.l))} | ${d.n} | ${(d.turns / d.n).toFixed(1)} |`)
out.push('', '| Domain matchup | win rate |', '|---|---|')
for (const [k, x] of Object.entries(dom).sort()) out.push(`| ${k} | ${pct(x.w / (x.w + x.l))} |`)
if (showMatrix) {
  const ids = Object.keys(deck)
  out.push('', `| row beats column | ${ids.map((i) => i.replace(/^(music|fate|nature)-?/, (m) => m[0].toUpperCase() + ':')).join(' | ')} |`, `|---|${ids.map(() => '---').join('|')}|`)
  for (const a of ids) out.push(`| ${a} | ${ids.map((b) => (a === b ? '·' : matrix[a]?.[b] === undefined ? '' : (100 * matrix[a][b]).toFixed(0))).join(' | ')} |`)
}
if (showCards) {
  const rows = Object.values(cards).filter((c) => c.n >= 100)
  rows.sort((a, b) => (b.won - b.expect) / b.n - (a.won - a.expect) / a.n)
  out.push('', 'Cards: win rate in games where the card hit the table, minus the deck\'s own win rate in those pairings (n = games played).', '', '| deck | card | n | win when played | lift |', '|---|---|---|---|---|')
  for (const c of rows) out.push(`| ${c.deck} | ${c.id} | ${c.n} | ${pct(c.won / c.n)} | ${((100 * (c.won - c.expect)) / c.n).toFixed(1)} |`)
}
console.log(out.join('\n'))
