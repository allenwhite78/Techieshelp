import 'server-only'
import { cache } from 'react'
import { getPayload, type Where } from 'payload'
import config from '@payload-config'
import type { Ad, App, Article, Integration, SiteSetting, Walkthrough } from '@/payload-types'

export const getClient = cache(async () => getPayload({ config }))

export const getSettings = cache(async (): Promise<SiteSetting> => {
  const p = await getClient()
  return p.findGlobal({ slug: 'site-settings', depth: 1 })
})

export const getIntegrations = cache(async (): Promise<Integration> => {
  const p = await getClient()
  return p.findGlobal({ slug: 'integrations', depth: 0 })
})

const published: Where = { _status: { equals: 'published' } }

/** Published tools. Planned (roadmap-only) tools are excluded unless includePlanned is set. */
export async function getApps(opts: { featured?: boolean; limit?: number; includePlanned?: boolean } = {}): Promise<App[]> {
  const p = await getClient()
  const and: Where[] = [published]
  if (!opts.includePlanned) and.push({ status: { not_equals: 'planned' } })
  if (opts.featured) and.push({ featured: { equals: true } })
  const where: Where = { and }
  const res = await p.find({ collection: 'apps', where, sort: 'order', limit: opts.limit ?? 2000, depth: 1 })
  return res.docs
}

export const getApp = cache(async (slug: string): Promise<App | null> => {
  const p = await getClient()
  const res = await p.find({ collection: 'apps', where: { and: [published, { slug: { equals: slug } }] }, limit: 1, depth: 2 })
  return res.docs[0] ?? null
})

export async function getArticles(opts: { limit?: number; page?: number; category?: string | number; exclude?: number } = {}) {
  const p = await getClient()
  const and: Where[] = [published]
  if (opts.category) and.push({ categories: { in: [opts.category] } })
  if (opts.exclude) and.push({ id: { not_equals: opts.exclude } })
  return p.find({ collection: 'articles', where: { and }, sort: '-publishedAt', limit: opts.limit ?? 12, page: opts.page ?? 1, depth: 1 })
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
  const res = await p.find({
    collection: 'ads',
    where: {
      and: [
        { active: { equals: true } },
        { slots: { contains: slot } },
        { or: [{ startDate: { exists: false } }, { startDate: { less_than_equal: now } }] },
        { or: [{ endDate: { exists: false } }, { endDate: { greater_than_equal: now } }] },
      ],
    },
    limit: 50,
    depth: 2,
    overrideAccess: true,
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
export async function getWalkthroughs(opts: { includePlanned?: boolean; limit?: number } = {}): Promise<Walkthrough[]> {
  const p = await getClient()
  const res = await p.find({ collection: 'walkthroughs', where: opts.includePlanned ? {} : shown, sort: 'order', limit: opts.limit ?? 200, depth: 1 })
  return res.docs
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
  const [apps, articles, cats, tags, walkthroughs] = await Promise.all([
    p.find({ collection: 'apps', where: { and: [published, { or: [{ name: like }, { tagline: like }, { summary: like }] }] }, limit: 20, depth: 1 }),
    p.find({ collection: 'articles', where: { and: [published, { or: [{ title: like }, { excerpt: like }] }] }, limit: 20, depth: 1 }),
    p.find({ collection: 'categories', where: { name: like }, limit: 10 }),
    p.find({ collection: 'tags', where: { name: like }, limit: 20 }),
    p.find({ collection: 'walkthroughs', where: { and: [shown, { or: [{ title: like }, { summary: like }] }] }, limit: 20, depth: 0 }),
  ])
  return { apps: apps.docs, articles: articles.docs, categories: cats.docs, tags: tags.docs, walkthroughs: walkthroughs.docs }
}
