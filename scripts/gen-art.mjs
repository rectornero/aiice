// Card art with OpenAI GPT Images. Reads a prompt file (docs/art-prompts/*.json) and writes one PNG per item.
//   OPENAI_API_KEY=... node scripts/gen-art.mjs docs/art-prompts/nature-wave.json [outDir] [--only SOFA-101,SOFA-102] [--extra]
// Skips files that already exist, so a rerun only fills the gaps. Never commit the key.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const [file, outArg, ...rest] = process.argv.slice(2)
if (!file) throw new Error('usage: node scripts/gen-art.mjs <prompts.json> [outDir] [--only ids] [--extra]')
const key = process.env.OPENAI_API_KEY
if (!key) throw new Error('OPENAI_API_KEY is not set')
const spec = JSON.parse(readFileSync(file, 'utf8'))
const out = outArg && !outArg.startsWith('--') ? outArg : 'art-out'
const onlyAt = rest.indexOf('--only')
const only = onlyAt >= 0 ? new Set(rest[onlyAt + 1].split(',')) : null
const items = [...spec.items, ...(rest.includes('--extra') || only ? spec.extra ?? [] : [])].filter((x) => !only || only.has(x.id))
mkdirSync(out, { recursive: true })

for (const it of items) {
  const path = join(out, `${it.id}.png`)
  if (existsSync(path)) { console.log(`skip ${it.id}`); continue }
  const body = { model: spec.model, size: it.size ?? spec.size, quality: 'high', n: 1, prompt: `${spec.style}\n\nSubject: ${it.prompt}` }
  const res = await fetch('https://api.openai.com/v1/images/generations', {
    method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  })
  const json = await res.json()
  if (!res.ok) { console.error(`${it.id}: ${res.status} ${json.error?.message ?? ''}`); continue }
  writeFileSync(path, Buffer.from(json.data[0].b64_json, 'base64'))
  console.log(`ok ${it.id} → ${path}`)
}
