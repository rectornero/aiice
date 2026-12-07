// Turns the output of the draft-ratings simulation into the MEASURED table of src/game/modes/ratings.ts.
//   for i in 0 1 2 3; do RATINGS=1 SHARD=$i GAMES=2500 npx vitest run src/game/modes/ratings.sim.test.ts > r-$i.log & done; wait
//   node scripts/draft-ratings.mjs r-*.log            (prints Domain win rates and the new table)
//   node scripts/draft-ratings.mjs --write r-*.log    (also rewrites MEASURED in ratings.ts)
// A card's score is the win rate of the drafted decks that held it minus its Domain's average (so the bots
// draft every Domain), mapped onto the scale the table used before (same mean and spread). Cards seen in
// fewer than MIN_GAMES decks are left out and fall back to the formula.
import { readFileSync, writeFileSync } from 'node:fs'

const MIN_GAMES = 150
const args = process.argv.slice(2)
const write = args.includes('--write')
const logs = args.filter((a) => a !== '--write')
const file = new URL('../src/game/modes/ratings.ts', import.meta.url)
const src = readFileSync(file, 'utf8')
const cardsSrc = readFileSync(new URL('../src/game/cards.ts', import.meta.url), 'utf8')

const tally = {}
const domains = {}
for (const f of logs) {
  for (const line of readFileSync(f, 'utf8').split('\n')) {
    const [tag, json] = [line.slice(0, line.indexOf(' ')), line.slice(line.indexOf(' ') + 1)]
    if (tag !== 'RATING' && tag !== 'DOMAINS') continue
    const into = tag === 'RATING' ? tally : domains
    for (const [k, [w, g]] of Object.entries(JSON.parse(json))) {
      const t = (into[k] ??= [0, 0])
      t[0] += w
      t[1] += g
    }
  }
}

// Domain of each card, read from the card table (`id: 'SOFA-001', ... domain: 'Music'`)
const domainOf = {}
for (const m of cardsSrc.matchAll(/id: '(SOFA-\d+)'[^\n]*?domain: '(\w+)'/g)) domainOf[m[1]] = m[2]
for (const m of cardsSrc.matchAll(/'(SOFA-\d+)'[^\n]*?'(Music|Fate|Nature)'/g)) domainOf[m[1]] ??= m[2]

const dom = {}
for (const [id, [w, g]] of Object.entries(tally)) {
  const d = domainOf[id] ?? '?'
  const t = (dom[d] ??= [0, 0])
  t[0] += w
  t[1] += g
}
const domAvg = Object.fromEntries(Object.entries(dom).map(([d, [w, g]]) => [d, w / g]))

const old = Object.fromEntries([...src.matchAll(/'(SOFA-\d+)': ([\d.]+)/g)].map((m) => [m[1], Number(m[2])]))
const oldVals = Object.values(old)
const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length
const sd = (xs) => Math.sqrt(mean(xs.map((x) => (x - mean(xs)) ** 2)))
const [oldMean, oldSd] = [mean(oldVals), sd(oldVals)]

const resid = {}
for (const [id, [w, g]] of Object.entries(tally)) if (g >= MIN_GAMES) resid[id] = w / g - domAvg[domainOf[id] ?? '?']
const rv = Object.values(resid)
const [rMean, rSd] = [mean(rv), sd(rv)]
const rating = {}
for (const id of Object.keys(resid).sort((a, b) => Number(a.slice(5)) - Number(b.slice(5)))) {
  const r = oldMean + ((resid[id] - rMean) / rSd) * oldSd
  rating[id] = Math.round(Math.min(5, Math.max(0, r)) * 100) / 100
}

console.log('Deck main Domains (drafted decks):')
for (const [k, [w, g]] of Object.entries(domains).sort((a, b) => b[1][1] - a[1][1]))
  console.log(`  ${k.padEnd(14)} ${((100 * w) / g).toFixed(1)}%  (${g} decks)`)
console.log('Card win rate by Domain:', Object.entries(domAvg).map(([d, v]) => `${d} ${(100 * v).toFixed(1)}%`).join(', '))
console.log(`Rated ${Object.keys(rating).length} cards (${Object.keys(tally).length - Object.keys(rating).length} under ${MIN_GAMES} games)`)
const changed = Object.keys(rating).filter((id) => old[id] === undefined)
console.log(`New to the table: ${changed.length}`)

if (write) {
  const body = Object.entries(rating).map(([id, r]) => `  '${id}': ${r},`).join('\n')
  const out = src.replace(/export const MEASURED: Record<string, number> = \{\n[\s\S]*?\n\}/, `export const MEASURED: Record<string, number> = {\n${body}\n}`)
  writeFileSync(file, out)
  console.log('ratings.ts updated')
}
