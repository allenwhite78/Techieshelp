/**
 * npm run sync:legal: creates the legal and trust pages from src/seed/legal/pages.ts as drafts.
 *
 *   - a missing page is created as a draft (it can only be published once Site settings → Legal & operator is filled in)
 *   - a page still matching its last seed is updated when the seed changes, keeping its status
 *   - a page edited in the admin panel is left alone (its wording is Chalks' now)
 *   - Site settings → contact email is set to LEGAL_CONTACT_EMAIL if it's empty (never overwritten)
 *
 * Safe to run on every deploy.
 */
import { getPayload } from 'payload'
import config from '@payload-config'
import { createHash } from 'crypto'
import { normalise } from '../../lib/contentDate'
import { markdownToLexical } from '../markdown'
import { LEGAL_CONTACT_EMAIL, LEGAL_SEEDS, type LegalSeed } from './pages'

const payload = await getPayload({ config })
const log = (m: string) => payload.logger.info(`[legal] ${m}`)
type Doc = { id: number; seedHash?: string | null; [k: string]: unknown }

const EDITABLE = ['title', 'intro', 'summary', 'sections', 'changeLog']
const hashOf = (d: Record<string, unknown>) => createHash('sha256').update(JSON.stringify(normalise(Object.fromEntries(EDITABLE.map((k) => [k, d[k]]))))).digest('hex').slice(0, 32)
const noApps = () => undefined

const toData = (s: LegalSeed) => ({
  title: s.title,
  intro: s.intro,
  summary: (s.summary ?? []).map((point) => ({ point })),
  sections: s.sections.map((x) => ({ heading: x.heading, body: x.md ? markdownToLexical(x.md, noApps) : null, insert: x.insert ?? null })),
  changeLog: s.changeLog,
})

const settings = (await payload.findGlobal({ slug: 'site-settings', depth: 0 })) as { contactEmail?: string | null }
if (!settings.contactEmail?.trim()) {
  await payload.updateGlobal({ slug: 'site-settings', data: { contactEmail: LEGAL_CONTACT_EMAIL } as never })
  log(`contact email ✓  set to ${LEGAL_CONTACT_EMAIL}`)
} else log(`contact email ✓  already set (${settings.contactEmail}), left alone`)

let created = 0, updated = 0, kept = 0
for (const seed of LEGAL_SEEDS) {
  const data = toData(seed)
  const src = hashOf(data as never)
  const found = (await payload.find({ collection: 'legal-pages', where: { page: { equals: seed.page } }, limit: 1, depth: 0 })).docs[0] as unknown as Doc | undefined
  if (!found) {
    const c = (await payload.create({ collection: 'legal-pages', data: { ...data, page: seed.page, status: 'draft', reviewNote: seed.reviewNote } as never })) as unknown as Doc
    await payload.update({ collection: 'legal-pages', id: c.id, data: { seedHash: `${hashOf(c)}:${src}` } as never })
    created++
    continue
  }
  const [lastDb, lastSrc] = (found.seedHash ?? '').split(':')
  if (lastDb && lastDb !== hashOf(found)) { kept++; continue } // edited in the admin panel
  if (lastSrc === src) continue
  const u = (await payload.update({ collection: 'legal-pages', id: found.id, data: { ...data, reviewNote: seed.reviewNote } as never })) as unknown as Doc
  await payload.update({ collection: 'legal-pages', id: found.id, data: { seedHash: `${hashOf(u)}:${src}` } as never })
  updated++
}
log(`pages ✓  ${created} created, ${updated} updated, ${kept} kept (edited in the admin panel)`)
process.exit(0)
