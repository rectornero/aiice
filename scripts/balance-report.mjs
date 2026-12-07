// Merges round-robin shards (src/game/balance.test.ts) into a report: node scripts/balance-report.mjs tmp/rr-*.json
import fs from 'node:fs'
const rows = process.argv.slice(2).flatMap((f) => JSON.parse(fs.readFileSync(f, 'utf8')))
const decks = [...new Set(rows.flatMap((r) => [r.a, r.b]))]
const m = {}
const tot = {}
let first = 0, decided = 0, turns = 0, heart = 0, shared = 0
const card = {} // id -> [games played in, wins]
for (const r of rows) {
  turns += r.t
  if (r.w === null) continue
  decided++
  if (r.w === r.f) first++
  if (r.h) heart++
  if (r.sh) shared++
  const win = r.w === 0 ? r.a : r.b, lose = r.w === 0 ? r.b : r.a
  if (r.a !== r.b) {
    ;(m[win] ??= {})[lose] = ((m[win] ??= {})[lose] ?? 0) + 1
    ;(tot[win] ??= [0, 0])[0]++
    ;(tot[lose] ??= [0, 0])[1]++
  }
  r.p.forEach((ids, i) => { for (const id of ids) { const c = (card[id] ??= [0, 0]); c[0]++; if (r.w === i) c[1]++ } })
}
const pct = (x) => `${(100 * x).toFixed(0)}%`
console.log(`${rows.length} games, ${decided} decided, first player wins ${pct(first / decided)}, avg ${(turns / rows.length).toFixed(1)} turns, Heart ${pct(heart / decided)}, shared Heart ${pct(shared / decided)}`)
console.log('\ndeck overall win rate:')
for (const d of decks.sort((x, y) => (tot[y][0] / (tot[y][0] + tot[y][1])) - (tot[x][0] / (tot[x][0] + tot[x][1])))) console.log(`  ${pct(tot[d][0] / (tot[d][0] + tot[d][1])).padStart(4)}  ${d}`)
console.log('\nrow beats column:')
const short = (d) => d.slice(0, 9).padStart(9)
console.log(' '.repeat(18) + decks.map(short).join(' '))
for (const a of decks) console.log(a.slice(0, 17).padEnd(18) + decks.map((b) => { const w = m[a]?.[b] ?? 0, l = m[b]?.[a] ?? 0; return (a === b || w + l === 0 ? '—' : pct(w / (w + l))).padStart(9) }).join(' '))
if (process.env.CARDS) {
  console.log('\ncards: win rate of the side that played it (games >= 100)')
  for (const [id, [g, w]] of Object.entries(card).filter(([, c]) => c[0] >= 100).sort((x, y) => y[1][1] / y[1][0] - x[1][1] / x[1][0])) console.log(`  ${pct(w / g).padStart(4)}  ${String(g).padStart(6)}  ${id}`)
}
