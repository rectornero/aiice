// Runs src/game/botlab.test.ts on 4 shards in parallel and adds them up.
//   node scripts/botlab.mjs <policy A> <policy B> [games per pairing and seat] [seed]
// Policies: easy | legacy | normal | normal{json} | hard | hard{json}. Prints A's win rate with a 95% margin.
import { spawn } from 'node:child_process'
import { cpus } from 'node:os'

const [A = 'normal', B = 'legacy', games = '2', seed = '1'] = process.argv.slice(2)
const n = Number(process.env.SHARDS ?? Math.min(4, cpus().length))
const t0 = Date.now()
const runs = Array.from({ length: n }, (_, i) => new Promise((resolve, reject) => {
  const child = spawn('npx', ['vitest', 'run', 'src/game/botlab.test.ts'], {
    env: { ...process.env, BOTLAB: '1', A, B, GAMES: games, SEED: seed, SHARD: `${i}/${n}` },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  let out = ''
  child.stdout.on('data', (d) => (out += d))
  child.stderr.on('data', (d) => (out += d))
  child.on('close', () => {
    const m = /BOTLAB (\d+) (\d+) (\d+) ([\d.]+)/.exec(out)
    m ? resolve(m.slice(1).map(Number)) : reject(new Error(out.slice(-2000)))
  })
}))
const res = await Promise.all(runs)
const [a, b, d] = [0, 1, 2].map((k) => res.reduce((s, r) => s + r[k], 0))
const ms = res.reduce((s, r) => s + r[3], 0) / res.length
const g = a + b + d
const p = (a + d / 2) / g
const moe = 1.96 * Math.sqrt((p * (1 - p)) / g)
console.log(`${A} vs ${B}: ${a}-${b}-${d} of ${g} → ${(100 * p).toFixed(1)}% ±${(100 * moe).toFixed(1)}  (${ms.toFixed(1)} ms/move, ${((Date.now() - t0) / 1000).toFixed(0)} s)`)
