/**
 * Bring the live site's tools in line with src/seed/roadmap.ts and tool-content.ts
 * after a release. Safe to run any time:
 *   - creates any new categories, tags and tools
 *   - updates each tool's status, wave, processing, component and ordering
 *   - fills features / how-to / FAQs only where they are empty (admin edits win),
 *     unless SYNC_FORCE_CONTENT=1 (every tool), SYNC_FORCE_CONTENT=slug-a,slug-b (just those) or SYNC_FORCE_CONTENT=batch:r3-1
 *     (a named batch in content-batches.ts); forcing also refreshes the summary and the SEO title and description
 *   - fills each tool's SEO title and meta description from tool-seo.ts where they are empty
 *   - renames a tool listed in RENAMED_FROM only while its name is still the old one
 *   - never touches names, taglines, summaries, body text, SEO or sponsorship you edited in the admin
 *
 * On the server:  docker compose --profile seed run --rm techieshelp-seed npm run sync:tools
 */
import { getPayload } from 'payload'
import config from '@payload-config'
import { CATEGORIES, TAGS, TOOLS } from './roadmap'
import { TOOL_CONTENT } from './tool-content'
import { BRAND, TOOL_SEO } from './tool-seo'
import { forcedFrom } from './content-batches'
import { toolAudiences } from './audiences'

const payload = await getPayload({ config })
const log = (m: string) => payload.logger.info(`[sync] ${m}`)
const forceEnv = (process.env.SYNC_FORCE_CONTENT ?? '').trim()
const forced = forcedFrom(forceEnv)
type Doc = { id: number; [k: string]: unknown }

async function findBy(collection: 'categories' | 'tags' | 'apps', field: string, value: string): Promise<Doc | undefined> {
  const r = await payload.find({ collection, where: { [field]: { equals: value } }, limit: 1, depth: 0, draft: true } as never)
  return r.docs[0] as unknown as Doc | undefined
}

const cats: Record<string, number> = {}
for (const [i, c] of CATEGORIES.entries()) {
  const found = await findBy('categories', 'slug', c.slug)
  cats[c.slug] = found?.id ?? ((await payload.create({ collection: 'categories', data: { ...c, order: (i + 1) * 10 } as never })) as unknown as Doc).id
  if (!found) log(`created category ${c.slug}`)
}
const tags: Record<string, number> = {}
for (const [slug, name, description] of TAGS) {
  const found = await findBy('tags', 'slug', slug)
  tags[slug] = found?.id ?? ((await payload.create({ collection: 'tags', data: { slug, name, description } as never })) as unknown as Doc).id
  if (!found) log(`created tag ${slug}`)
}

/** Tools renamed in roadmap.ts: slug → the old name. The sync renames a tool only if its name is still the old one. */
const RENAMED_FROM: Record<string, string> = {
  'it-deadline-calendar': 'IT Deadline Calendar', // brand review fix 4, 21 Dec 2026
}

let created = 0, updated = 0
for (const [i, t] of TOOLS.entries()) {
  const content = TOOL_CONTENT[t.slug]
  const managed = {
    status: t.status,
    wave: t.wave,
    processing: t.processing ?? 'browser',
    component: content?.component ?? 'placeholder',
    featured: t.status !== 'planned',
    order: (t.status === 'live' ? 0 : t.status === 'coming-soon' ? 100 : 500) + Number(t.wave) * 10 + i,
  }
  const existing = await findBy('apps', 'slug', t.slug)
  if (!existing) {
    await payload.create({
      collection: 'apps',
      data: {
        name: t.name, slug: t.slug, tagline: t.tagline, summary: t.summary, icon: t.icon,
        accent: CATEGORIES.find((c) => c.slug === t.categories[0])?.accent ?? 'cyan',
        appType: 'internal',
        categories: t.categories.map((c) => cats[c]),
        tags: t.tags.map((g) => tags[g]).filter(Boolean),
        linkKeywords: t.linkKeywords ?? [],
        audience: t.audience,
        audiences: toolAudiences(t.slug),
        ...(t.status === 'live' ? { liveAt: new Date().toISOString() } : {}),
        ...managed,
        ...(content ? { features: content.features, howTo: content.howTo, faqs: content.faqs } : {}),
        ...(TOOL_SEO[t.slug] ? { meta: { title: TOOL_SEO[t.slug].title + BRAND, description: TOOL_SEO[t.slug].description } } : {}),
        _status: 'published',
      } as never,
    })
    created++
    log(`created ${t.slug} (${t.status})`)
    continue
  }
  const empty = (k: string) => !Array.isArray(existing[k]) || (existing[k] as unknown[]).length === 0
  const fill = content
    ? Object.fromEntries((['features', 'howTo', 'faqs'] as const).filter((k) => forced(t.slug) || empty(k)).map((k) => [k, content[k]]))
    : {}
  // Who it's for: fill from the old free-text audience where empty (admin choices win).
  const aud = toolAudiences(t.slug)
  if (aud.length && (!Array.isArray(existing.audiences) || existing.audiences.length === 0)) (fill as Record<string, unknown>).audiences = aud
  // When it went live, for "Recently added". Tools already live keep the date they were first created.
  if (t.status === 'live' && !existing.liveAt) (fill as Record<string, unknown>).liveAt = existing.status === 'live' ? existing.createdAt : new Date().toISOString()
  // Forced content passes also refresh the summary (shown as "In short").
  if (forced(t.slug) && existing.summary !== t.summary) (fill as Record<string, unknown>).summary = t.summary
  // Renames: only when the admin still holds the exact old name, so a name edited in the admin always wins.
  if (RENAMED_FROM[t.slug] === existing.name && existing.name !== t.name) (fill as Record<string, unknown>).name = t.name
  // SEO title and description: fill only the empty ones, so admin edits win
  const meta = (existing.meta ?? {}) as { title?: string | null; description?: string | null; image?: unknown }
  const seo = TOOL_SEO[t.slug]
  const seoFill: Record<string, string> = {}
  if (seo && (forced(t.slug) || !meta.title?.trim())) seoFill.title = seo.title + BRAND
  if (seo && (forced(t.slug) || !meta.description?.trim())) seoFill.description = seo.description
  if (Object.keys(seoFill).length) (fill as Record<string, unknown>).meta = { ...meta, ...seoFill }
  // Cross-listing: add roadmap categories and tags the tool doesn't have yet (never removes admin choices).
  const ids = (k: string) => ((existing[k] as unknown[] | undefined) ?? []).map((x) => (typeof x === 'object' && x ? (x as Doc).id : x) as number)
  const haveC = ids('categories'), haveT = ids('tags')
  const addC = t.categories.map((c) => cats[c]).filter((id) => id && !haveC.includes(id))
  const addT = t.tags.map((g) => tags[g]).filter((id) => id && !haveT.includes(id))
  if (addC.length) (fill as Record<string, unknown>).categories = [...haveC, ...addC]
  if (addT.length) (fill as Record<string, unknown>).tags = [...haveT, ...addT]
  const changed = Object.entries(managed).some(([k, v]) => existing[k] !== v) || Object.keys(fill).length > 0
  if (!changed) continue
  await payload.update({ collection: 'apps', id: existing.id, data: { ...managed, ...fill, _status: 'published' } as never })
  updated++
  log(`updated ${t.slug}: ${existing.status} → ${t.status}${Object.keys(fill).length ? ` (+${Object.keys(fill).map((k) => (k === 'meta' ? `seo ${Object.keys(seoFill).join('+')}` : k)).join(', ')})` : ''}`)
}

log(`done ✓ ${created} created, ${updated} updated, ${TOOLS.length - created - updated} unchanged`)
process.exit(0)
