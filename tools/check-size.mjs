#!/usr/bin/env node
// Fails the build when the site gets heavier than its budget.
//
// The home page downloads index.html plus the files it links (the app script and stylesheet);
// everything else (each game, the stats page) downloads on demand. Sizes are gzip, as GitHub Pages
// serves them. Run after `npm run build`: `npm run size`.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'

const KB = 1024
/** Limits in gzipped KB. Raise one only on purpose, in the same change that needs it. */
const BUDGET = {
  homePage: 35, // index.html + app script + stylesheet
  appScript: 28,
  stylesheet: 6,
  onDemand: 50, // any single chunk loaded later (the crossword and its word banks is the largest)
}

/**
 * Chunks allowed more than `onDemand`, each for a stated reason. Trivia carries its whole bilingual
 * question bank (610 questions × 2 languages, with notes), fetched only when Trivia is opened and
 * kept by the offline cache afterwards. Downloading just the player's language would halve it.
 */
const CHUNK_BUDGET = [{ match: /^assets\/Trivia-/, kb: 64 }]

const dist = process.argv[2] ?? 'dist'
const gz = (file) => gzipSync(readFileSync(join(dist, file)), { level: 9 }).length
const html = readFileSync(join(dist, 'index.html'), 'utf8')

// files the home page itself fetches: its module script, stylesheets and modulepreloads
// (route-preload's inline script only adds a game's files when the URL names that game)
const linked = [...html.matchAll(/<(?:script[^>]*\ssrc|link[^>]*\shref)="\.\/(assets\/[^"]+)"/g)].map((m) => m[1])
const script = linked.find((f) => f.endsWith('.js'))
const stylesheet = linked.find((f) => f.endsWith('.css'))
if (!script || !stylesheet) {
  console.error(`check-size: couldn't find the app script and stylesheet in ${dist}/index.html`)
  process.exit(1)
}

const rows = []
const check = (name, bytes, limitKb) => rows.push({ name, kb: bytes / KB, limitKb, ok: bytes <= limitKb * KB })

const home = gz('index.html') + linked.reduce((sum, f) => sum + gz(f), 0)
check('home page (total)', home, BUDGET.homePage)
check(`  ${script}`, gz(script), BUDGET.appScript)
check(`  ${stylesheet}`, gz(stylesheet), BUDGET.stylesheet)
const later = readdirSync(join(dist, 'assets'))
  .map((f) => `assets/${f}`)
  .filter((f) => f.endsWith('.js') && !linked.includes(f))
  .map((f) => ({ f, bytes: gz(f) }))
  .sort((a, b) => b.bytes - a.bytes)
for (const { f, bytes } of later) check(`on demand: ${f}`, bytes, CHUNK_BUDGET.find((c) => c.match.test(f))?.kb ?? BUDGET.onDemand)

const width = Math.max(...rows.map((r) => r.name.length))
for (const r of rows) {
  console.log(`${r.ok ? '✓' : '✗'} ${r.name.padEnd(width)}  ${r.kb.toFixed(2).padStart(6)} KB  / ${r.limitKb} KB`)
}
const over = rows.filter((r) => !r.ok)
if (over.length) {
  console.error(`\n${over.length} over budget (gzipped). Make it smaller, or raise the limit in tools/check-size.mjs on purpose.`)
  process.exit(1)
}
