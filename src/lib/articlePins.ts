import 'server-only'
import { getClient } from './data'
import { cachedQuery } from './contentCache'
import { ids } from './taxonomy'

export type Pin = { href: string; title: string; rank?: number }
type Pins = Record<string, { guides: Pin[]; sheets: Pin[] }>

/**
 * Which published guides and live cheat sheets pin each article (their "Related articles"), so the article
 * can link back near the top (focus plan C.3 follow-up, Chalks 11 Dec 2026). One lean, cached query per
 * collection for the whole site, rather than a lookup per article view. Keyed by article id as a string,
 * because Maps aren't cacheable.
 */
export const getArticlePins = cachedQuery('article-pins', async (): Promise<Pins> => {
  const p = await getClient()
  const [guides, sheets] = await Promise.all([
    p.find({ collection: 'guides', where: { status: { equals: 'published' } }, limit: 500, depth: 0, select: { slug: true, title: true, relatedArticles: true } }),
    p.find({ collection: 'cheat-sheets', where: { status: { equals: 'live' } }, limit: 500, depth: 0, select: { slug: true, title: true, relatedArticles: true } }),
  ])
  const out: Pins = {}
  const add = (kind: 'guides' | 'sheets', d: { slug?: string | null; title?: string | null; relatedArticles?: unknown[] | null }, base: string) => {
    if (!d.slug || !d.title) return
    // rank = where this article sits in the guide's or sheet's own list: first-listed means it's the main topic.
    ids(d.relatedArticles).forEach((id, rank) => (out[String(id)] ??= { guides: [], sheets: [] })[kind].push({ href: `${base}/${d.slug}`, title: d.title!, rank }))
  }
  for (const d of guides.docs as { slug?: string; title?: string; relatedArticles?: unknown[] }[]) add('guides', d, '/guides')
  for (const d of sheets.docs as { slug?: string; title?: string; relatedArticles?: unknown[] }[]) add('sheets', d, '/cheat-sheets')
  for (const v of Object.values(out)) for (const list of [v.guides, v.sheets]) list.sort((x, y) => (x.rank ?? 0) - (y.rank ?? 0) || x.title.localeCompare(y.title))
  return out
})

const words = (t: string) => new Set(t.toLowerCase().match(/[a-z0-9]+/g)?.filter((w) => w.length > 2 && !['the', 'and', 'for', 'with', 'cheat', 'sheet', 'guide'].includes(w)) ?? [])

/** Pins for one article, closest title match first (a guide can pin several articles; this keeps the obvious pair first). */
export async function pinsFor(articleId: number, articleTitle = ''): Promise<{ guides: Pin[]; sheets: Pin[] }> {
  const p = (await getArticlePins())[String(articleId)] ?? { guides: [], sheets: [] }
  const mine = words(articleTitle)
  const score = (x: Pin) => [...words(x.title)].filter((w) => mine.has(w)).length
  const order = (list: Pin[]) => [...list].sort((x, y) => score(y) - score(x) || (x.rank ?? 0) - (y.rank ?? 0) || x.title.localeCompare(y.title))
  return { guides: order(p.guides), sheets: order(p.sheets) }
}
