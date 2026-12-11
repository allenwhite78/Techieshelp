/**
 * Load the legacy redirect map (data/legacy/redirects-301.csv) into SEO → Redirects. Safe to run any time:
 *   - creates a 301 for each row whose old path isn't in Redirects yet (paths are case-sensitive)
 *   - never changes or deletes an existing redirect: if one at the same path points elsewhere (an editor's
 *     choice, or an older map), it's kept and listed so you can decide in the admin
 *   - skips rows that point at themselves (the page exists on the new site)
 * Everything not in the map gets a 410 Gone from the catch-all route, so only the 301 rows live here.
 * The full map, with the 410 and 404 decisions and the 11 Dec 2026 hit counts, is
 * `claude/legacy-redirect-map.csv` in the Project.
 *
 * On the server:  docker compose --profile seed run --rm techieshelp-seed npm run import:redirects
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { getPayload } from 'payload'
import config from '@payload-config'
import { parseRedirectCsv } from '../legacy/rules'

const payload = await getPayload({ config })
const log = (m: string) => payload.logger.info(`[redirects] ${m}`)

const rows = parseRedirectCsv(readFileSync(join(process.cwd(), 'data/legacy/redirects-301.csv'), 'utf8'))
const existing = await payload.find({ collection: 'redirects', limit: 5000, depth: 0, overrideAccess: true, pagination: false })
type R = { id: number; from: string; to?: { type?: string | null; url?: string | null } | null; type?: string | null }
const byFrom = new Map((existing.docs as unknown as R[]).map((d) => [d.from, d]))

let created = 0, same = 0
const kept: string[] = []
for (const r of rows) {
  const cur = byFrom.get(r.from)
  if (!cur) {
    await payload.create({ collection: 'redirects', data: { from: r.from, to: { type: 'custom', url: r.to }, type: '301' } as never, overrideAccess: true })
    created++
    continue
  }
  const curUrl = cur.to?.type === 'custom' ? cur.to?.url : null
  if (curUrl === r.to && cur.type === '301') {
    same++
    continue
  }
  kept.push(`${r.from} → kept ${curUrl ?? `(${cur.to?.type})`} (map says ${r.to})`)
}

log(`${rows.length} rows in the map: ${created} created, ${same} already correct, ${kept.length} kept (existing redirect points elsewhere)`)
for (const k of kept) log(`  ${k}`)
process.exit(0)
