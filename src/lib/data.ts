import 'server-only'
import { slotKeys } from './adSlots'
import { cache } from 'react'
import { getPayload, type Where } from 'payload'
import config from '@payload-config'
import { unstable_cache } from 'next/cache'
import { cachedQuery, singleFlight } from './contentCache'
import type { Ad, App, Article, CheatSheet, Integration, Template, PatchRelease as PatchReleaseRow, SiteSetting, Walkthrough } from '@/payload-types'
import { PATCH_TAG } from '@/collections/PatchReleases'
import type { PatchRelease as PatchReleaseData } from '@/patch-tuesday/types'

export const getClient = cache(async () => getPayload({ config }))

export const getSettings = cache(
  cachedQuery('settings', async (): Promise<SiteSetting> => {
    const p = await getClient()
    return p.findGlobal({ slug: 'site-settings', depth: 1 })
  }),
)

/** Which diagram notations the admin has left on (Site settings → Diagram notations). Missing values mean on. */
export async function getNotations(): Promise<import('@/apps/kit').NotationSettings> {
  const s = (await getSettings().catch(() => null)) as Record<string, unknown> | null
  const on = (k: string) => s?.[k] !== false
  const archimate = on('notationArchimate')
  return { archimate, archimate4: archimate && on('notationArchimate4'), aws: on('notationAws'), azure: on('notationAzure') }
}

export const getIntegrations = cache(
  cachedQuery('integrations', async (): Promise<Integration> => {
    const p = await getClient()
    return p.findGlobal({ slug: 'integrations', depth: 0 })
  }),
)

const published: Where = { _status: { equals: 'published' } }

/** Published tools. Planned (roadmap-only) tools are excluded unless includePlanned is set. */
/**
 * Tool lists never need a tool's guide, FAQs, features or how-to, and populating `relatedApps` at depth 1 pulled
 * every related tool in full as well: with ~190 tools that blew the 192 MB heap (Dec 2026). List queries drop those
 * fields and populate relationships with just what cards and links show. Only single tool pages and llms-full.txt
 * load full documents.
 */
export const APP_LIST_SELECT = { body: false, features: false, howTo: false, faqs: false, relatedApps: false, meta: false } as const
export const LIST_POPULATE = {
  categories: { name: true, slug: true, icon: true, accent: true, order: true },
  tags: { name: true, slug: true },
  apps: { name: true, slug: true, tagline: true, icon: true, status: true, accent: true },
} as const

type AppsOpts = { featured?: boolean; limit?: number; includePlanned?: boolean; full?: boolean }
async function queryApps(opts: AppsOpts): Promise<App[]> {
  const p = await getClient()
  const and: Where[] = [published]
  if (!opts.includePlanned) and.push({ status: { not_equals: 'planned' } })
  if (opts.featured) and.push({ featured: { equals: true } })
  const where: Where = { and }
  const res = await p.find({ collection: 'apps', where, sort: 'order', limit: opts.limit ?? 2000, depth: 1, populate: LIST_POPULATE as never, ...(opts.full ? {} : { select: APP_LIST_SELECT as never }) })
  return res.docs as App[]
}
const cachedApps = cachedQuery('apps-list', (key: string) => queryApps(JSON.parse(key) as AppsOpts))

/** Tool lists (lean, cached). `full` loads complete documents uncached: only llms-full.txt needs that. */
export async function getApps(opts: AppsOpts = {}): Promise<App[]> {
  return opts.full ? queryApps(opts) : cachedApps(JSON.stringify({ featured: opts.featured, limit: opts.limit, includePlanned: opts.includePlanned }))
}

/** The few tools the footer links to: names and slugs only. */
export const getFooterTools = cachedQuery('footer-tools', async (limit: number = 6): Promise<Pick<App, 'id' | 'name' | 'slug' | 'status'>[]> => {
  const p = await getClient()
  const res = await p.find({ collection: 'apps', where: { and: [published, { status: { in: ['live', 'beta'] } }] }, sort: 'order', limit, depth: 0, select: { name: true, slug: true, status: true } })
  return res.docs as Pick<App, 'id' | 'name' | 'slug' | 'status'>[]
})

export const getApp = cache(async (slug: string): Promise<App | null> => {
  const p = await getClient()
  const res = await p.find({ collection: 'apps', where: { and: [published, { slug: { equals: slug } }] }, limit: 1, depth: 2 })
  return res.docs[0] ?? null
})

/** Article lists don't need the body; only article pages and llms-full.txt load it (`full`). */
export const ARTICLE_LIST_SELECT = { content: false, keyTakeaways: false, relatedApps: false, meta: false } as const

type ArticlesOpts = { limit?: number; page?: number; category?: string | number; exclude?: number; full?: boolean; audience?: string | null; sort?: 'newest' | 'recommended' }
const cachedArticles = cachedQuery('articles-list', (key: string) => queryArticles(JSON.parse(key) as ArticlesOpts))

/** Article lists (lean and cached). `full` loads complete documents uncached: only llms-full.txt needs that. */
export async function getArticles(opts: ArticlesOpts = {}) {
  if (opts.full) return queryArticles(opts)
  const { limit, page, category, exclude, audience, sort } = opts
  return cachedArticles(JSON.stringify({ limit, page, category, exclude, audience, sort }))
}

async function queryArticles(opts: ArticlesOpts) {
  const p = await getClient()
  const and: Where[] = [published]
  if (opts.category) and.push({ categories: { in: [opts.category] } })
  if (opts.exclude) and.push({ id: { not_equals: opts.exclude } })
  if (opts.audience) and.push({ audiences: { in: [opts.audience] } })
  // Recommended (the /articles default): Editor's picks first, in their order, then newest.
  const sort = opts.sort === 'recommended' ? ['-editorsPick', 'editorsPickOrder', '-publishedAt'] : '-publishedAt'
  return p.find({ collection: 'articles', where: { and }, sort: sort as never, limit: opts.limit ?? 12, page: opts.page ?? 1, depth: 1, populate: LIST_POPULATE as never, ...(opts.full ? {} : { select: ARTICLE_LIST_SELECT as never }) })
}

export const getArticle = cache(async (slug: string): Promise<Article | null> => {
  const p = await getClient()
  const res = await p.find({ collection: 'articles', where: { and: [published, { slug: { equals: slug } }] }, limit: 1, depth: 2 })
  return res.docs[0] ?? null
})

export const getCategory = cache(async (slug: string) => {
  const p = await getClient()
  const res = await p.find({ collection: 'categories', where: { slug: { equals: slug } }, limit: 1 })
  return res.docs[0] ?? null
})

export async function getCategories() {
  const p = await getClient()
  return (await p.find({ collection: 'categories', limit: 100, sort: 'order' })).docs
}

export async function getSupporters() {
  const p = await getClient()
  return (await p.find({ collection: 'sponsors', where: { showInSupportersStrip: { equals: true } }, limit: 12, depth: 1 })).docs
}

export const getPrimaryAuthor = cache(async () => {
  const p = await getClient()
  return (await p.find({ collection: 'authors', limit: 1, sort: 'createdAt', depth: 1 })).docs[0] ?? null
})

/** Active ads for a slot, filtered by schedule and targeting. */
export async function getAdsForSlot(slot: string, ctx: { appId?: number; categoryIds?: number[] } = {}): Promise<Ad[]> {
  const p = await getClient()
  const now = new Date().toISOString()
  // An ad must never take a page down: if the query fails (for example, a slot value the database
  // enum doesn't know yet because the migration hasn't run), log it and render no ad.
  const res = await p.find({
    collection: 'ads',
    where: {
      and: [
        { active: { equals: true } },
        { or: slotKeys(slot).map((k) => ({ slots: { contains: k } })) },
        { or: [{ startDate: { exists: false } }, { startDate: { less_than_equal: now } }] },
        { or: [{ endDate: { exists: false } }, { endDate: { greater_than_equal: now } }] },
      ],
    },
    limit: 50,
    depth: 2,
    overrideAccess: true,
  }).catch((err: unknown) => {
    console.error(`[ads] slot ${slot} query failed:`, err instanceof Error ? err.message : err)
    return { docs: [] as Ad[] }
  })
  const idOf = (v: unknown) => (typeof v === 'object' && v !== null ? (v as { id: number }).id : (v as number))
  return res.docs.filter((ad) => {
    const apps = (ad.onlyApps ?? []).map(idOf)
    const cats = (ad.onlyCategories ?? []).map(idOf)
    if (apps.length && (!ctx.appId || !apps.includes(ctx.appId))) return false
    if (cats.length && !(ctx.categoryIds ?? []).some((c) => cats.includes(c))) return false
    return true
  })
}

const shown: Where = { status: { in: ['beta', 'live'] } }

/** Walkthroughs, ordered. Planned ones only when asked for (the index lists them as coming soon). */
/**
 * Walkthrough lists (cached, depth 0). Populating relations here pulled about 7 MB of related tools and
 * articles for 200 walkthroughs on every request, which made the walkthroughs page and its filters slow.
 * List pages and feeds only need the walkthrough's own fields.
 */
const cachedWalkthroughs = cachedQuery('walkthroughs-list', async (includePlanned: boolean, limit: number): Promise<Walkthrough[]> => {
  const p = await getClient()
  const res = await p.find({ collection: 'walkthroughs', where: includePlanned ? {} : shown, sort: 'order', limit, depth: 0 })
  return res.docs
})
export async function getWalkthroughs(opts: { includePlanned?: boolean; limit?: number } = {}): Promise<Walkthrough[]> {
  return cachedWalkthroughs(Boolean(opts.includePlanned), opts.limit ?? 500)
}
export const getWalkthrough = cache(async (slug: string): Promise<Walkthrough | null> => {
  const p = await getClient()
  const res = await p.find({ collection: 'walkthroughs', where: { slug: { equals: slug } }, limit: 1, depth: 2 })
  return res.docs[0] ?? null
})
/** Walkthroughs that list a tool as related, for the tool's page. */
export async function getWalkthroughsForApp(appId: number): Promise<Walkthrough[]> {
  const p = await getClient()
  const res = await p.find({ collection: 'walkthroughs', where: { and: [shown, { relatedApps: { contains: appId } }] }, limit: 6, depth: 0 })
  return res.docs
}

export async function search(q: string) {
  const p = await getClient()
  const like = { like: q }
  // "patch tuesday" lists the months; "november 2026" finds one.
  const ptWhere: Where = /patch|tuesday/i.test(q) ? {} : { title: like }
  const [apps, articles, cats, tags, walkthroughs, patches] = await Promise.all([
    p.find({ collection: 'apps', where: { and: [published, { or: [{ name: like }, { tagline: like }, { summary: like }] }] }, limit: 20, depth: 1, populate: LIST_POPULATE as never, select: APP_LIST_SELECT as never }),
    p.find({ collection: 'articles', where: { and: [published, { or: [{ title: like }, { excerpt: like }] }] }, limit: 20, depth: 1, populate: LIST_POPULATE as never, select: ARTICLE_LIST_SELECT as never }),
    p.find({ collection: 'categories', where: { name: like }, limit: 10 }),
    p.find({ collection: 'tags', where: { name: like }, limit: 20 }),
    p.find({ collection: 'walkthroughs', where: { and: [shown, { or: [{ title: like }, { summary: like }] }] }, limit: 20, depth: 0 }),
    p.find({ collection: 'patch-releases', where: { and: [{ status: { equals: 'published' } }, ptWhere] }, sort: '-releaseDate', limit: 12, depth: 0, select: { title: true, slug: true, releaseDate: true } }).catch(() => ({ docs: [] })),
  ])
  return { apps: apps.docs as App[], articles: articles.docs as Article[], categories: cats.docs, tags: tags.docs, walkthroughs: walkthroughs.docs, patches: patches.docs as { title: string; slug: string; releaseDate: string }[] }
}

/* ---------------------------------------------------------------- Patch Tuesday */

/** A release as the pages use it: the bot's data plus the few CMS fields people can edit. */
export type PatchReleaseDoc = {
  slug: string
  title: string
  releaseDate: string
  contentUpdatedAt: string | null
  updatedAt: string
  createdAt: string
  editorNote: unknown
  meta?: { title?: string | null; description?: string | null; image?: unknown } | null
  downloadsTotal: number
  data: PatchReleaseData
}

const toDoc = (d: PatchReleaseRow): PatchReleaseDoc => ({
  slug: d.slug,
  title: d.title,
  releaseDate: d.releaseDate,
  contentUpdatedAt: d.contentUpdatedAt ?? null,
  updatedAt: d.updatedAt,
  createdAt: d.createdAt,
  editorNote: d.editorNote ?? null,
  meta: d.meta ?? null,
  downloadsTotal: d.downloadsTotal ?? 0,
  data: d.data as PatchReleaseData,
})

/** Published releases, newest first, without the heavy CVE data (for the hub, archive, sitemap and feeds). */
export const getPatchReleaseList = singleFlight('patch-release-list', unstable_cache(
  async (): Promise<{ slug: string; title: string; releaseDate: string; contentUpdatedAt: string | null; updatedAt: string; stats: PatchReleaseData['stats']; inShort: string }[]> => {
    const p = await getPayload({ config })
    const res = await p.find({ collection: 'patch-releases', where: { status: { equals: 'published' } }, sort: '-releaseDate', limit: 240, depth: 0, overrideAccess: false })
    return res.docs.map((d) => {
      const data = d.data as PatchReleaseData
      return { slug: d.slug, title: d.title, releaseDate: d.releaseDate, contentUpdatedAt: d.contentUpdatedAt ?? null, updatedAt: d.updatedAt, stats: data.stats, inShort: data.inShort }
    })
  },
  ['patch-release-list'],
  { tags: [PATCH_TAG], revalidate: 3600 },
))

export const getPatchRelease = singleFlight('patch-release', unstable_cache(
  async (slug: string): Promise<PatchReleaseDoc | null> => {
    const p = await getPayload({ config })
    const res = await p.find({ collection: 'patch-releases', where: { and: [{ slug: { equals: slug } }, { status: { equals: 'published' } }] }, limit: 1, depth: 1, overrideAccess: false })
    return res.docs[0] ? toDoc(res.docs[0]) : null
  },
  ['patch-release'],
  { tags: [PATCH_TAG], revalidate: 3600 },
))

/** Full data for every published release in a year, oldest first (at most 12 reads, each cached). */
export async function getPatchReleasesForYear(year: number): Promise<PatchReleaseDoc[]> {
  const list = (await getPatchReleaseList()).filter((x) => x.slug.startsWith(`${year}-`))
  const docs = await Promise.all(list.map((x) => getPatchRelease(x.slug)))
  return docs.filter((d): d is PatchReleaseDoc => Boolean(d)).sort((a, b) => a.releaseDate.localeCompare(b.releaseDate))
}

/** Hand-written "Lessons for next year" for an annual review, or null. */
export const getPatchReviewLessons = cachedQuery('patch-review-lessons', async (year: number): Promise<string | null> => {
  const p = await getClient()
  const g = await p.findGlobal({ slug: 'patch-tuesday-reviews', depth: 0 })
  const text = g.years?.find((y) => y.year === year)?.lessons?.trim()
  return text || null
})

/* ---------------------------------------------------------------- Cheat sheets */

export async function getCheatSheets(opts: { includePlanned?: boolean } = {}): Promise<CheatSheet[]> {
  const p = await getClient()
  const res = await p.find({ collection: 'cheat-sheets', where: opts.includePlanned ? {} : { status: { equals: 'live' } }, sort: 'order', limit: 200, depth: 0 })
  return res.docs
}
export const getCheatSheet = cache(async (slug: string): Promise<CheatSheet | null> => {
  const p = await getClient()
  const res = await p.find({ collection: 'cheat-sheets', where: { slug: { equals: slug } }, limit: 1, depth: 1 })
  return res.docs[0] ?? null
})
/* ---------------------------------------------------------------- Templates */

/** Public means Live in the code AND ticked "QA checked" by an editor after testing in real Office. */
export const isPublicTemplate = (t: Pick<Template, 'status' | 'qaChecked'>) => t.status === 'live' && t.qaChecked === true

export async function getTemplates(opts: { includeUnpublished?: boolean } = {}): Promise<Template[]> {
  const p = await getClient()
  const res = await p.find({ collection: 'templates', where: opts.includeUnpublished ? {} : { and: [{ status: { equals: 'live' } }, { qaChecked: { equals: true } }] }, sort: 'order', limit: 200, depth: 0 })
  return res.docs
}
export const getTemplate = cache(async (slug: string): Promise<Template | null> => {
  const p = await getClient()
  const res = await p.find({ collection: 'templates', where: { slug: { equals: slug } }, limit: 1, depth: 1 })
  return res.docs[0] ?? null
})

/** Live cheat sheets that list a tool as related, for the tool's page. */
export async function getCheatSheetsForApp(appId: number): Promise<CheatSheet[]> {
  const p = await getClient()
  const res = await p.find({ collection: 'cheat-sheets', where: { and: [{ status: { equals: 'live' } }, { relatedApps: { contains: appId } }] }, limit: 6, depth: 0 })
  return res.docs
}
