/**
 * Bring vendors and guides in line with the code. Safe to run any time:
 *   - creates every vendor in src/guides/vendors.ts; fills empty fields only (admin edits win)
 *   - creates every planned guide in src/guides/catalogue.ts as "planned" (coming soon, noindex)
 *   - creates or updates guides from src/seed/guides/<slug>.ts. An existing guide is only overwritten while it
 *     still matches what was last seeded (`seedHash`); if someone edited it in the admin panel, it is skipped and
 *     reported, so a fix made from a refresh task is never lost.
 *   - lock-out-risk guides are seeded as drafts with "Needs Chalks' review" ticked, whatever the seed says
 *   - related tools, walkthroughs, articles, guides and cheat sheets are filled from each seed's `related` only
 *     where that field is empty, so picks changed in the admin panel are kept
 *
 * On the server:  docker compose --profile seed run --rm techieshelp-seed npm run sync:guides
 */
import { getPayload } from 'payload'
import config from '@payload-config'
import { createHash } from 'crypto'
import { VENDORS } from '../../guides/vendors'
import { GUIDE_PLAN } from '../../guides/catalogue'
import { normalise } from '../../lib/contentDate'
import { GUIDE_SEEDS, type GuideSeed } from '.'

const payload = await getPayload({ config })
const log = (m: string) => payload.logger.info(`[guides] ${m}`)
type Doc = { id: number; [k: string]: unknown }
const empty = (v: unknown) => v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0)

/** Hash of the editable content, so we can tell whether the admin copy still matches the last seed. */
const EDITABLE = ['title', 'summary', 'outcome', 'inShort', 'keyPoints', 'guideType', 'category', 'difficulty', 'timeMinutes', 'costNote', 'costGbp', 'freeToTry', 'worksWith', 'licences', 'roles', 'prerequisites', 'blastRadius', 'productionWarning', 'lockout', 'sceneSlug', 'variables', 'steps', 'finalChecks', 'teardown', 'goodLooksLike', 'nextSteps', 'faqs']
const hashOf = (d: Record<string, unknown>) => createHash('sha256').update(JSON.stringify(normalise(Object.fromEntries(EDITABLE.map((k) => [k, d[k]]))))).digest('hex').slice(0, 32)

let vCreated = 0, vFilled = 0
const vendorIds = new Map<string, number>()
for (const v of VENDORS) {
  const found = (await payload.find({ collection: 'vendors', where: { slug: { equals: v.slug } }, limit: 1, depth: 0 })).docs[0] as unknown as Doc | undefined
  const data = { name: v.name, summary: v.summary, website: v.website, products: v.products.map((name) => ({ name })) }
  if (!found) { const c = await payload.create({ collection: 'vendors', data: { slug: v.slug, ...data } as never }); vendorIds.set(v.slug, c.id as number); vCreated++; continue }
  vendorIds.set(v.slug, found.id)
  const fill = Object.fromEntries(Object.entries(data).filter(([k]) => empty(found[k])))
  if (Object.keys(fill).length) { await payload.update({ collection: 'vendors', id: found.id, data: fill as never }); vFilled++ }
}
log(`vendors ✓  ${vCreated} created, ${vFilled} filled`)

const ids = (slugs: string[]) => slugs.map((s) => vendorIds.get(s)).filter((x): x is number => typeof x === 'number')
const findGuide = async (slug: string) => (await payload.find({ collection: 'guides', where: { slug: { equals: slug } }, limit: 1, depth: 0, draft: true } as never)).docs[0] as unknown as Doc | undefined

let planned = 0, created = 0, updated = 0, notesUpdated = 0, refiled = 0
const skipped: string[] = []
const seeded = new Set(GUIDE_SEEDS.map((g) => g.slug))

for (const p of GUIDE_PLAN) {
  if (seeded.has(p.slug) || (await findGuide(p.slug))) continue
  await payload.create({ collection: 'guides', data: { slug: p.slug, title: p.title, status: 'planned', guideType: p.guideType, category: p.category, vendors: ids(p.vendors), needsChalksReview: !!p.lockoutRisk } as never })
  planned++
}

for (const g of GUIDE_SEEDS as GuideSeed[]) {
  const plan = GUIDE_PLAN.find((p) => p.slug === g.slug)
  const lockout = !!(plan?.lockoutRisk || g.needsChalksReview)
  const { vendors, related: _r, lastReviewedAt, reviewedBy, reviewNotes, freshness: _f, createdAt: _c, updatedAt: _u, contentUpdatedAt: _cu, publishedAt: _p, chalksApproved: _a, ...content } = g
  const data: Record<string, unknown> = { ...content, vendors: ids(vendors), needsChalksReview: lockout, reviewIntervalDays: g.reviewIntervalDays ?? 180 }
  if (lockout) data.status = 'draft'
  const src = hashOf(data)
  const found = await findGuide(g.slug)
  /** seedHash = "<hash of the stored doc after the last sync>:<hash of the seed it came from>". */
  // Bookkeeping only, so it never moves the "Updated" date itself.
  const stamp = async (id: number) => {
    const doc = (await payload.findByID({ collection: 'guides', id, depth: 0, draft: true } as never)) as unknown as Doc
    await payload.update({ collection: 'guides', id, data: { seedHash: `${hashOf(doc)}:${src}` } as never, context: { keepContentDate: true } } as never)
  }
  if (!found) {
    const c = await payload.create({ collection: 'guides', data: { ...data, ...(g.status === 'published' && !lockout ? { lastReviewedAt: lastReviewedAt ?? new Date().toISOString(), reviewedBy: reviewedBy ?? 'seed', reviewNotes } : {}) } as never })
    await stamp(c.id as number)
    created++
    continue
  }
  const [dbHash, lastSrc] = String(found.seedHash ?? '').split(':')
  if (found.status !== 'planned' && dbHash && hashOf(found) !== dbHash) { skipped.push(g.slug); continue } // edited in the admin panel
  if (lastSrc === src) {
    // Review notes sit outside the content hash. Bring in seed notes only when they extend what's stored
    // (e.g. an audit paragraph added in front), so nothing written in the admin panel is lost.
    const stored = String((found as { reviewNotes?: string }).reviewNotes ?? '')
    if (reviewNotes && reviewNotes !== stored && reviewNotes.endsWith(stored)) { await payload.update({ collection: 'guides', id: found.id, data: { reviewNotes } as never }); notesUpdated++ }
    if (found.status === 'published' && !found.lastReviewedAt) await payload.update({ collection: 'guides', id: found.id, data: { lastReviewedAt: lastReviewedAt ?? new Date().toISOString(), reviewedBy: reviewedBy ?? 'seed' } as never })
    continue
  }
  // Never un-publish an approved lock-out guide by re-seeding it as a draft.
  if (lockout && found.status === 'published' && found.chalksApproved) data.status = 'published'
  // A guide published from its seed was reviewed when it was written: start its review clock now, not "never".
  const firstReview = data.status === 'published' && !found.lastReviewedAt ? { lastReviewedAt: lastReviewedAt ?? new Date().toISOString(), reviewedBy: reviewedBy ?? 'seed' } : {}
  // Only the category moved (a re-filing, e.g. into Windows and endpoints on 12 Dec 2026): not a content change,
  // so the "Updated" date stays put. Otherwise the seed changed, so the guide's content did: lets the date move
  // even on the first save after the v2 content hash.
  const refiledOnly = !!lastSrc && hashOf({ ...data, category: found.category }) === lastSrc
  if (refiledOnly) refiled++
  await payload.update({ collection: 'guides', id: found.id, data: { ...data, ...firstReview, ...(reviewNotes ? { reviewNotes } : {}) } as never, context: refiledOnly ? { keepContentDate: true } : { contentChanged: true } } as never)
  await stamp(found.id)
  updated++
}
// Related content: by slug, filled only where the admin copy is empty.
const idsBy = async (collection: 'apps' | 'walkthroughs' | 'articles' | 'guides', slugs: string[] = []) => {
  if (!slugs.length) return { ids: [] as number[], missing: [] as string[] }
  const r = await payload.find({ collection, where: { slug: { in: slugs } }, limit: slugs.length, depth: 0, ...(collection === 'guides' ? { draft: true } : {}) } as never)
  const bySlug = new Map((r.docs as unknown as (Doc & { slug: string })[]).map((d) => [d.slug, d.id]))
  return { ids: slugs.map((x) => bySlug.get(x)).filter((x): x is number => typeof x === 'number'), missing: slugs.filter((x) => !bySlug.has(x)).map((x) => `${collection}/${x}`) }
}
let linked = 0
const missing = new Set<string>()
for (const g of GUIDE_SEEDS as GuideSeed[]) {
  const found = await findGuide(g.slug)
  if (!found) continue
  const want: Record<string, unknown> = {}
  const rel: [string, 'apps' | 'walkthroughs' | 'articles' | 'guides', string[] | undefined][] = [
    ['relatedApps', 'apps', g.related.tools], ['relatedWalkthroughs', 'walkthroughs', g.related.walkthroughs],
    ['relatedArticles', 'articles', g.related.articles], ['relatedGuides', 'guides', g.related.guides],
  ]
  for (const [field, collection, slugs] of rel) {
    if (!empty(found[field]) || !slugs?.length) continue
    const r = await idsBy(collection, slugs)
    r.missing.forEach((m) => missing.add(m))
    if (r.ids.length) want[field] = r.ids
  }
  if (empty(found.relatedCheatSheets) && g.related.cheatSheets?.length) want.relatedCheatSheets = g.related.cheatSheets
  if (!Object.keys(want).length) continue
  await payload.update({ collection: 'guides', id: found.id, data: want as never })
  linked++
}
log(`related ✓  ${linked} guide(s) linked${missing.size ? `; not in the database yet (run their sync first): ${[...missing].join(', ')}` : ''}`)
log(`guides ✓  ${planned} planned, ${created} created, ${updated} updated${refiled ? ` (${refiled} only re-filed to a new category, date kept)` : ''}${notesUpdated ? `, ${notesUpdated} review notes updated` : ''}${skipped.length ? `, ${skipped.length} skipped (edited in admin: ${skipped.join(', ')})` : ''}`)
process.exit(0)
