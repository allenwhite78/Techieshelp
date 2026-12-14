import 'server-only'
import { getClient } from '@/lib/data'
import { cachedQuery } from '@/lib/contentCache'

/** Published guides by slug (title), for linking from the lifecycle and monthly pages: drafts would 404. */
export const publishedGuides = cachedQuery('itcal-published-guides', async (): Promise<Record<string, string>> => {
  const p = await getClient()
  const r = await p.find({ collection: 'guides', where: { status: { equals: 'published' } }, limit: 1000, depth: 0, select: { slug: true, title: true } })
  return Object.fromEntries((r.docs as { slug?: string; title?: string }[]).filter((d) => d.slug && d.title).map((d) => [d.slug!, d.title!]))
})
