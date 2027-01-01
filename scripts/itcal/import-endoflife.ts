/**
 * IT Calendar nightly import (handoff §4): read endoflife.date's product files and merge them into
 * src/itcal/data/endoflife.json through the review gate (src/itcal/review.ts).
 *
 *   npx tsx scripts/itcal/import-endoflife.ts --src <path to endoflife.date checkout> [--revision <sha>] [--summary <file>]
 *
 * Writes the data file, and with --summary a Markdown PR body. The workflow opens a PR only if the
 * data file changed. Stops with exit code 1, writing nothing, if the import would drop too many dates at once. Nothing here talks to our site or any reader.
 */
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { importAll, parseProductFile, type EolProduct } from '../../src/itcal/endoflife'
import { archiveSince, mergeImport, prSummary, tooManyDropped, type ImportedFile } from '../../src/itcal/review'
import { SCHEMA_VERSION } from '../../src/itcal/model'

const arg = (k: string) => { const i = process.argv.indexOf(`--${k}`); return i > -1 ? process.argv[i + 1] : undefined }
const src = arg('src')
if (!src) { console.error('Usage: --src <endoflife.date checkout>'); process.exit(2) }

const OUT = join(process.cwd(), 'src/itcal/data/endoflife.json')
const now = new Date()
const today = now.toISOString().slice(0, 10)
// GA dates are kept for 12 months, end dates for longer.
const since = archiveSince(now)
const gaSince = new Date(now.getTime() - 365 * 86_400_000).toISOString().slice(0, 10)

const dir = join(src, 'products')
const files: EolProduct[] = []
for (const f of readdirSync(dir).filter((n) => n.endsWith('.md'))) {
  const p = parseProductFile(f.replace(/\.md$/, ''), readFileSync(join(dir, f), 'utf8'))
  if (p) files.push(p)
}
const fresh = importAll(files, { since, gaSince, checkedOn: today, revision: arg('revision') })
const published: ImportedFile | undefined = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : undefined
const merged = mergeImport(published, { schema: SCHEMA_VERSION, feed: 'endoflife.date', revision: arg('revision'), importedAt: now.toISOString(), since, ...fresh }, gaSince)
const problem = tooManyDropped(published, merged)
if (problem) { console.error(`::error::${problem}`); process.exit(1) }

/** One product and one event per line: small, reviewable diffs in the nightly PR. */
function serialise(f: ImportedFile): string {
  const { products, events, pending, ...head } = f
  const list = (xs: unknown[]) => (xs.length ? `[\n${xs.map((x) => JSON.stringify(x)).join(',\n')}\n]` : '[]')
  const meta = JSON.stringify(head).slice(1, -1)
  return `{${meta},\n"products": ${list(products)},\n"events": ${list(events)},\n"pending": ${list(pending)}\n}\n`
}

// Keep the file byte-stable when nothing but the run time changed, so the workflow doesn't open empty PRs.
const strip = (f: ImportedFile | undefined) => f && JSON.stringify({ ...f, importedAt: '', revision: '', events: f.events.map((e) => ({ ...e, lastChecked: '', origin: { ...e.origin, revision: '' } })) })
if (strip(published) === strip(merged.file)) {
  console.log(`No changes (${merged.file.products.length} products, ${merged.file.events.length} events).`)
} else {
  writeFileSync(OUT, serialise(merged.file))
  console.log(`Wrote ${OUT}: ${merged.file.products.length} products, ${merged.file.events.length} events, ${merged.added.length} added, ${merged.file.pending.length} pending review.`)
}
const summary = arg('summary')
if (summary) writeFileSync(summary, prSummary(merged))
