/**
 * Guide entries for the shared sitemap, llms.txt and RSS feed, kept here so those shared files only need a
 * one-line hook each (setup guides part 2 §1.2). Published guides only; vendor hubs only once indexable.
 */
import type { MetadataRoute } from 'next'
import { absoluteUrl } from '@/lib/site'
import { HUB_MIN_GUIDES, asGuideData, getGuides, getVendors, vendorCounts } from './data'
import { updatedDate } from './public'

export async function guideSitemap(): Promise<MetadataRoute.Sitemap> {
  const [guides, vendors] = await Promise.all([getGuides(), getVendors()])
  if (!guides.length) return []
  const counts = vendorCounts(guides)
  const latest = new Date(Math.max(...guides.map((g) => new Date(updatedDate(asGuideData(g))).getTime())))
  return [
    { url: absoluteUrl('/guides'), lastModified: latest, changeFrequency: 'weekly', priority: 0.8 },
    ...guides.map((g) => ({ url: absoluteUrl(`/guides/${g.slug}`), lastModified: new Date(updatedDate(asGuideData(g))), changeFrequency: 'monthly' as const, priority: 0.8 })),
    ...([...counts.values()].some((n) => n >= HUB_MIN_GUIDES) ? [{ url: absoluteUrl('/guides/vendors'), changeFrequency: 'weekly' as const, priority: 0.5 }] : []),
    ...vendors.filter((v) => (counts.get(v.slug) ?? 0) >= HUB_MIN_GUIDES).map((v) => ({ url: absoluteUrl(`/guides/vendor/${v.slug}`), changeFrequency: 'weekly' as const, priority: 0.6 })),
  ]
}

export async function guideLlmsLines(): Promise<string[]> {
  const guides = await getGuides()
  if (!guides.length) return []
  return ['## Setup guides', `- [All setup guides](${absoluteUrl('/guides')}): step-by-step setup with portal, CLI and IaC steps, checks and rollback`, ...guides.map((g) => `- [${g.title}](${absoluteUrl(`/guides/${g.slug}.md`)}): ${(g.summary ?? '').replace(/\s+/g, ' ')}`), '']
}

export async function guideFeedEntries() {
  const guides = await getGuides()
  return guides.map((g) => ({ title: `Setup guide: ${g.title}`, url: absoluteUrl(`/guides/${g.slug}`), date: g.publishedAt ?? g.createdAt, text: g.summary ?? '', cat: 'Setup guide' }))
}
