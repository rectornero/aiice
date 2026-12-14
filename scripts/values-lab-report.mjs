// Merges values-lab shards: node scripts/values-lab-report.mjs tmp/values-*.json
// For each setup rule: the challenger strategy's win rate against the bot's own Value pick, plus game health
// (turns, first player, deck spread) from the bot-vs-bot games.
import fs from 'node:fs'

const rows = process.argv.slice(2).flatMap((f) => JSON.parse(fs.readFileSync(f, 'utf8')))
const setups = [...new Set(rows.map((r) => r.setup))]
const pct = (x) => `${(100 * x).toFixed(1)}%`
const out = []
for (const setup of setups) {
  const R = rows.filter((r) => r.setup === setup)
  const base = R.filter((r) => r.strat === 'bot')
  const dec = base.filter((r) => r.w !== null)
  const turns = base.reduce((n, r) => n + r.t, 0) / base.length
  const first = dec.filter((r) => r.w === r.f).length / dec.length
  const deck = {}
  for (const r of dec) for (const [i, id] of [[0, r.a], [1, r.b]]) { deck[id] ??= [0, 0]; deck[id][1]++; if (r.w === i) deck[id][0]++ }
  const rates = Object.values(deck).map(([w, g]) => w / g)
  out.push(`\n## ${setup}  (bot vs bot: ${base.length} games, ${turns.toFixed(1)} turns, first player ${pct(first)}, decks ${pct(Math.min(...rates))}–${pct(Math.max(...rates))})`)
  for (const strat of [...new Set(R.map((r) => r.strat))]) {
    const S = R.filter((r) => r.strat === strat && r.w !== null)
    const won = S.filter((r) => r.w === r.ch).length
    const se = Math.sqrt(0.25 / S.length)
    out.push(`  ${strat.padEnd(8)} ${pct(won / S.length).padStart(6)} ± ${pct(1.96 * se)}  (${S.length} games)`)
  }
}
console.log(out.join('\n'))
