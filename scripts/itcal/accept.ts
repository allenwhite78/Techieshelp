/**
 * Accept one date change the nightly import is holding for review (src/itcal/review.ts):
 *
 *   npm run itcal:accept -- <event id> "<what you checked, e.g. Vendor page updated 3 Jan>"
 *
 * Check the vendor's own page first. Applies the change to src/itcal/data/endoflife.json and adds a line to
 * src/itcal/data/changelog.json (the public changelog of date changes, handoff §4 rule 4).
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { acceptPending, type ChangelogEntry, type ImportedFile } from '../../src/itcal/review'

const [id, note] = process.argv.slice(2)
if (!id) { console.error('Usage: npm run itcal:accept -- <event id> "<note>"'); process.exit(2) }
const DATA = join(process.cwd(), 'src/itcal/data/endoflife.json')
const LOG = join(process.cwd(), 'src/itcal/data/changelog.json')
const file = JSON.parse(readFileSync(DATA, 'utf8')) as ImportedFile
const { file: next, entry } = acceptPending(file, id, new Date().toISOString().slice(0, 10), note)
const { products, events, pending, ...head } = next
const list = (xs: unknown[]) => (xs.length ? `[\n${xs.map((x) => JSON.stringify(x)).join(',\n')}\n]` : '[]')
writeFileSync(DATA, `{${JSON.stringify(head).slice(1, -1)},\n"products": ${list(products)},\n"events": ${list(events)},\n"pending": ${list(pending)}\n}\n`)
const log = JSON.parse(readFileSync(LOG, 'utf8')) as ChangelogEntry[]
writeFileSync(LOG, JSON.stringify([entry, ...log], null, 1) + '\n')
console.log(`Accepted ${id}: ${entry.from} → ${entry.to ?? 'removed'}`)
