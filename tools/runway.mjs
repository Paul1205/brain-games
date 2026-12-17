// How many days of new daily puzzles are left, per series (src/lib/runway.ts).
//   node tools/runway.mjs [--days 30] [--report report.md]
// Prints a table; with --report, writes a Markdown report for the issue the weekly workflow opens.
// Exits 0 either way and prints `low=N` (series under the limit) for the workflow to read.
import { writeFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { runnerImport } from 'vite'

const { values } = parseArgs({ options: { days: { type: 'string', default: '30' }, report: { type: 'string' } } })
const limit = Number(values.days)
const { module } = await runnerImport('/src/lib/runway.ts', { configFile: false, logLevel: 'error' })

const today = new Date().toISOString().slice(0, 10) // UTC; a day either way doesn't matter here
const rows = module.contentRunway(today)
const low = rows.filter((r) => r.daysLeft < limit)

for (const r of rows) console.log(`${r.daysLeft < limit ? '✗' : '✓'} ${r.series.padEnd(22)} new until ${r.lastFresh}  (${r.daysLeft} days)`)
console.log(`low=${low.length}`)

if (values.report) {
  const fmt = (d) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
  const lines = [
    `Checked on ${fmt(today)}. These daily series have fewer than ${limit} days of new content left; after the last day they start over from the beginning:`,
    '',
    ...low.map((r) => `- **${r.series}**: new until ${fmt(r.lastFresh)} (${r.daysLeft} days). To grow it, ${r.howToGrow}.`),
    '',
    '| Series | New until | Days left |',
    '| --- | --- | --- |',
    ...rows.map((r) => `| ${r.series} | ${fmt(r.lastFresh)} | ${r.daysLeft} |`),
    '',
    'Append new content only at the **end** of a play order, so no day already played changes (see the README). This issue is updated weekly by `.github/workflows/runway.yml`; close it once the content is added.',
  ]
  writeFileSync(values.report, lines.join('\n') + '\n')
}
