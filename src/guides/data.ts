/**
 * Guide queries for the public pages. Server-only. Pages get guides through `toPublicGuide`, so review
 * fields never reach the HTML, twins or JSON-LD.
 */
import { cache } from 'react'
import { getClient } from '@/lib/data'
import { cachedQuery } from '@/lib/contentCache'
import type { Guide, Vendor } from '@/payload-types'
import type { GuideData } from './types'

/**
 * The fields list pages (index, vendor hubs, sitemap, feed, llms.txt, search) use. Steps, variables, FAQs and
 * the rest of a guide's body never load for a list: loading 58 whole guides with their related guides populated
 * took tens of MB per request, and a few readers on /guides at once ran the server out of memory (11 Dec 2026).
 */
export const GUIDE_LIST_SELECT = {
  slug: true, title: true, summary: true, status: true, category: true, difficulty: true, timeMinutes: true, costNote: true,
  freeToTry: true, startHere: true, editorsPick: true, product: true, audiences: true, vendors: true,
  relatedApps: true, relatedWalkthroughs: true, relatedCheatSheets: true,
  publishedAt: true, contentUpdatedAt: true, updatedAt: true, createdAt: true,
} as const
const GUIDE_LIST_POPULATE = {
  vendors: { name: true, slug: true },
  apps: { body: false, features: false, howTo: false, faqs: false, relatedApps: false, meta: false },
  walkthroughs: { title: true, slug: true, summary: true, status: true, category: true, notation: true, order: true, sceneSlug: true },
} as const

const listGuides = cachedQuery('guides-list', async (includePlanned: boolean): Promise<Guide[]> => {
  const p = await getClient()
  const res = await p.find({
    collection: 'guides',
    where: { status: { in: includePlanned ? ['published', 'planned'] : ['published'] } },
    sort: 'title', limit: 1000, depth: 1, select: GUIDE_LIST_SELECT as never, populate: GUIDE_LIST_POPULATE as never,
  })
  return res.docs as Guide[]
})

/** Published guides only (drafts never; planned ones only when asked, for "coming soon"). List fields only. */
export const getGuides = (opts: { includePlanned?: boolean } = {}): Promise<Guide[]> => listGuides(Boolean(opts.includePlanned))

export const getGuide = cache(async (slug: string): Promise<Guide | null> => {
  const p = await getClient()
  const res = await p.find({ collection: 'guides', where: { and: [{ slug: { equals: slug } }, { status: { in: ['published', 'planned'] } }] }, limit: 1, depth: 2 })
  return res.docs[0] ?? null
})

export async function getVendors(): Promise<Vendor[]> {
  const p = await getClient()
  return (await p.find({ collection: 'vendors', sort: 'name', limit: 500, depth: 0 })).docs
}

export const getVendor = cache(async (slug: string): Promise<Vendor | null> => {
  const p = await getClient()
  return (await p.find({ collection: 'vendors', where: { slug: { equals: slug } }, limit: 1, depth: 0 })).docs[0] ?? null
})

/** A vendor hub is indexable (and shown in menus) only with at least 3 published guides (part 2 §4). */
export const HUB_MIN_GUIDES = 3

export const vendorsOf = (g: Pick<Guide, 'vendors'>): Vendor[] => (g.vendors ?? []).filter((v): v is Vendor => typeof v === 'object' && v !== null)

/** Published guide counts by vendor slug. */
export function vendorCounts(guides: Guide[]): Map<string, number> {
  const m = new Map<string, number>()
  for (const g of guides) if (g.status === 'published') for (const v of vendorsOf(g)) m.set(v.slug, (m.get(v.slug) ?? 0) + 1)
  return m
}

/** The Payload document as the engine's GuideData (field names match; arrays may be null). */
export const asGuideData = (g: Guide) => g as unknown as GuideData
