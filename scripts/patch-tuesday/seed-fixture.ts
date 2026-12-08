/**
 * CI and local development only: builds November 2026 from the committed fixtures and saves it as a published
 * release, so the SEO guard and local previews have a real Patch Tuesday month to check. Never run against
 * the live site (the bot owns that data).  npm run payload run scripts/patch-tuesday/seed-fixture.ts
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { getPayload } from 'payload'
import config from '@payload-config'
import { buildRelease } from './build'
import { documentsForMonth } from './cvrf'
import { parseHealth } from './scrape/health'
import { parseHistory } from './scrape/history'
import { parseKb } from './scrape/kb'
import { parseWindows11Lifecycle } from './scrape/lifecycle'

if (/techieshelp\.com/.test(process.env.NEXT_PUBLIC_SERVER_URL ?? '') && process.env.NODE_ENV === 'production' && !process.env.CI) {
  console.error('Refusing to seed fixture data outside CI or local development.')
  process.exit(1)
}

const FX = join(import.meta.dirname, 'fixtures')
const html = (f: string) => readFileSync(join(FX, 'html', f), 'utf8')
const index: { file: string; finalUrl: string }[] = JSON.parse(readFileSync(join(FX, 'index.json'), 'utf8')).files
const urlOf = (f: string) => index.find((x) => x.file === f)!.finalUrl
const list = JSON.parse(readFileSync(join(FX, 'cvrf', 'cvrf-updates.json'), 'utf8')).value
const month = '2026-Nov'
const documents = documentsForMonth(list, month)
const kbPages = new Map(
  ([['KB5132061', 'kb-1.html'], ['KB5131080', 'kb-2.html'], ['KB5131090', 'kb-3.html'], ['KB5131096', 'kb-5131096.html']] as const).map(([kb, f]) => [kb, { url: urlOf(f), page: parseKb(html(f), urlOf(f)) }]),
)
const health = new Map(
  ['health-status-windows-11-24h2.html', 'health-status-windows-11-25h2.html', 'health-status-windows-server-2025.html', 'health-status-windows-server-2022.html', 'health-status-windows-10-22h2.html'].map((f) => {
    const h = parseHealth(html(f), urlOf(f))
    return [h.version, { url: urlOf(f), issues: h.issues }] as const
  }),
)
const { release, valid, problems } = buildRelease({
  month,
  documents,
  docs: documents.map((d) => JSON.parse(gunzipSync(readFileSync(join(FX, 'cvrf', `cvrf-${d.ID}.json.gz`))).toString())),
  kev: JSON.parse(readFileSync(join(FX, 'kev.json'), 'utf8')).vulnerabilities,
  history: ['history-win11-24h2.html', 'history-server-2022.html', 'history-win10-22h2.html'].flatMap((f) => parseHistory(html(f), urlOf(f)).entries),
  kbPages,
  health,
  lifecycle: parseWindows11Lifecycle(html('lifecycle-windows11.html')),
  previous: null,
  problems: [],
  now: '2026-12-08T08:00:00.000Z',
})
if (!valid) {
  console.error('Fixture release failed validation', problems)
  process.exit(1)
}
const payload = await getPayload({ config })
const existing = await payload.find({ collection: 'patch-releases', where: { slug: { equals: release.slug } }, limit: 1 })
const data = { slug: release.slug, title: release.title, releaseDate: release.releaseDate, status: 'published' as const, lastSyncedAt: release.lastSyncedAt, data: release as unknown as Record<string, unknown> }
if (existing.docs[0]) await payload.update({ collection: 'patch-releases', id: existing.docs[0].id, data })
else await payload.create({ collection: 'patch-releases', data })
console.log(`[patch-tuesday] fixture ${release.slug} saved: ${release.stats.total} CVEs`)
process.exit(0)
