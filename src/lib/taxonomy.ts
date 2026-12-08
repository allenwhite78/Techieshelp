import 'server-only'
import { cache } from 'react'
import type { Where } from 'payload'
import type { App, Article, Category, Tag } from '@/payload-types'
import { APP_LIST_SELECT, ARTICLE_LIST_SELECT, getClient, LIST_POPULATE } from './data'
import { cachedQuery } from './contentCache'

const published: Where = { _status: { equals: 'published' } }
export const idOf = (v: unknown): number | null =>
  v == null ? null : typeof v === 'object' ? ((v as { id: number }).id ?? null) : (v as number)
export const ids = (arr?: unknown[] | null): number[] => (arr ?? []).map(idOf).filter((x): x is number => x != null)
export const objs = <T,>(arr?: unknown[] | null): T[] => (arr ?? []).filter((x): x is T => typeof x === 'object' && x !== null)

/** Lightweight index of what is tagged/categorised with what — used for counts and "related" scoring. */
/** The raw category and tag ids of every published tool and article (cached; Maps aren't cacheable). */
const taxonomyRows = cachedQuery('taxonomy-rows', async () => {
  const p = await getClient()
  const [apps, articles] = await Promise.all([
    p.find({ collection: 'apps', where: { and: [published, { status: { not_equals: 'planned' } }] }, limit: 1000, depth: 0, select: { categories: true, tags: true } }),
    p.find({ collection: 'articles', where: published, limit: 5000, depth: 0, select: { categories: true, tags: true } }),
  ])
  const slim = (docs: { categories?: unknown[] | null; tags?: unknown[] | null }[]) => docs.map((d) => ({ categories: ids(d.categories), tags: ids(d.tags) }))
  return { apps: slim(apps.docs), articles: slim(articles.docs) }
})

export const getTaxonomyIndex = cache(async () => {
  const rows = await taxonomyRows()
  const count = (docs: { categories: number[]; tags: number[] }[], key: 'categories' | 'tags') => {
    const m = new Map<number, number>()
    for (const d of docs) for (const id of d[key]) m.set(id, (m.get(id) ?? 0) + 1)
    return m
  }
  return {
    appsPerCategory: count(rows.apps, 'categories'),
    articlesPerCategory: count(rows.articles, 'categories'),
    appsPerTag: count(rows.apps, 'tags'),
    articlesPerTag: count(rows.articles, 'tags'),
  }
})

export const getAllCategories = cache(
  cachedQuery('categories', async (): Promise<Category[]> => {
    const p = await getClient()
    return (await p.find({ collection: 'categories', limit: 100, sort: 'order', depth: 0 })).docs
  }),
)

export const getAllTags = cache(
  cachedQuery('tags', async (): Promise<Tag[]> => {
    const p = await getClient()
    return (await p.find({ collection: 'tags', limit: 1000, sort: 'name', depth: 0 })).docs
  }),
)

export const getTag = cache(async (slug: string): Promise<Tag | null> => {
  const p = await getClient()
  return (await p.find({ collection: 'tags', where: { slug: { equals: slug } }, limit: 1 })).docs[0] ?? null
})

/** Topics (categories) and tags that actually have published content, with counts. */
export async function getTopicsWithCounts() {
  const [cats, idx] = await Promise.all([getAllCategories(), getTaxonomyIndex()])
  return cats
    .map((c) => ({ ...c, apps: idx.appsPerCategory.get(c.id) ?? 0, articles: idx.articlesPerCategory.get(c.id) ?? 0 }))
    .filter((c) => c.apps + c.articles > 0)
}
export async function getTagsWithCounts() {
  const [tags, idx] = await Promise.all([getAllTags(), getTaxonomyIndex()])
  return tags
    .map((t) => ({ ...t, apps: idx.appsPerTag.get(t.id) ?? 0, articles: idx.articlesPerTag.get(t.id) ?? 0 }))
    .filter((t) => t.apps + t.articles > 0)
}

export async function getAppsWhere(where: Where, limit = 100): Promise<App[]> {
  const p = await getClient()
  return (await p.find({ collection: 'apps', where: { and: [published, { status: { not_equals: 'planned' } }, where] }, sort: 'order', limit, depth: 1, populate: LIST_POPULATE as never, select: APP_LIST_SELECT as never })).docs as App[]
}
export async function getArticlesWhere(where: Where, limit = 50): Promise<Article[]> {
  const p = await getClient()
  return (await p.find({ collection: 'articles', where: { and: [published, where] }, sort: '-publishedAt', limit, depth: 1, populate: LIST_POPULATE as never, select: ARTICLE_LIST_SELECT as never })).docs as Article[]
}

/** Score candidates by shared tags (×3) and categories (×1); keep the best `limit`. */
function rank<T extends { id: number; tags?: unknown[] | null; categories?: unknown[] | null }>(
  items: T[],
  tagIds: number[],
  catIds: number[],
  limit: number,
): T[] {
  return items
    .map((it) => ({
      it,
      score: ids(it.tags).filter((t) => tagIds.includes(t)).length * 3 + ids(it.categories).filter((c) => catIds.includes(c)).length,
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.it)
}

/** Related articles: hand-picked first, then by shared tags/categories. */
export async function relatedArticles(opts: { excludeId?: number; tagIds: number[]; catIds: number[]; pinned?: Article[]; limit?: number }) {
  const limit = opts.limit ?? 3
  const pinned = (opts.pinned ?? []).filter((a) => a.id !== opts.excludeId).slice(0, limit)
  if (pinned.length >= limit || (!opts.tagIds.length && !opts.catIds.length)) return pinned
  const or: Where[] = []
  if (opts.tagIds.length) or.push({ tags: { in: opts.tagIds } })
  if (opts.catIds.length) or.push({ categories: { in: opts.catIds } })
  const pool = await getArticlesWhere({ and: [{ or }, { id: { not_in: [opts.excludeId ?? 0, ...pinned.map((a) => a.id)] } }] }, 30)
  return [...pinned, ...rank(pool, opts.tagIds, opts.catIds, limit - pinned.length)]
}

/** Related tools: hand-picked first, then by shared tags/categories. */
export async function relatedApps(opts: { excludeId?: number; tagIds: number[]; catIds: number[]; pinned?: App[]; limit?: number }) {
  const limit = opts.limit ?? 3
  const pinned = (opts.pinned ?? []).filter((a) => a.id !== opts.excludeId && a._status === 'published').slice(0, limit)
  if (pinned.length >= limit || (!opts.tagIds.length && !opts.catIds.length)) return pinned
  const or: Where[] = []
  if (opts.tagIds.length) or.push({ tags: { in: opts.tagIds } })
  if (opts.catIds.length) or.push({ categories: { in: opts.catIds } })
  const pool = await getAppsWhere({ and: [{ or }, { id: { not_in: [opts.excludeId ?? 0, ...pinned.map((a) => a.id)] } }] }, 30)
  return [...pinned, ...rank(pool, opts.tagIds, opts.catIds, limit - pinned.length)]
}

/** Previous (older) and next (newer) article for sequential navigation. */
export async function adjacentArticles(a: Article) {
  if (!a.publishedAt) return { prev: null, next: null }
  const p = await getClient()
  const [prev, next] = await Promise.all([
    p.find({ collection: 'articles', where: { and: [published, { publishedAt: { less_than: a.publishedAt } }] }, sort: '-publishedAt', limit: 1, depth: 0, select: { title: true, slug: true } }),
    p.find({ collection: 'articles', where: { and: [published, { publishedAt: { greater_than: a.publishedAt } }] }, sort: 'publishedAt', limit: 1, depth: 0, select: { title: true, slug: true } }),
  ])
  return { prev: prev.docs[0] ?? null, next: next.docs[0] ?? null }
}

export type AutoLinkTarget = { phrase: string; href: string; key: string }

/** Phrases that auto-link to tools inside article/guide text. */
export const getAutoLinkTargets = cache(async (): Promise<AutoLinkTarget[]> => {
  const p = await getClient()
  const apps = await p.find({ collection: 'apps', where: { and: [published, { status: { in: ['live', 'beta'] } }] }, limit: 500, depth: 0, select: { name: true, slug: true, linkKeywords: true } })
  const out: AutoLinkTarget[] = []
  for (const a of apps.docs) {
    const href = `/apps/${a.slug}`
    for (const phrase of [a.name, ...(a.linkKeywords ?? [])]) {
      if (phrase && phrase.trim().length > 2) out.push({ phrase: phrase.trim(), href, key: href })
    }
  }
  return out.sort((x, y) => y.phrase.length - x.phrase.length)
})

/** URL for any document a rich-text internal link can point at. */
export function docHref(relationTo: string, doc: unknown): string {
  const slug = typeof doc === 'object' && doc ? (doc as { slug?: string }).slug : undefined
  if (!slug) return '#'
  switch (relationTo) {
    case 'apps': return `/apps/${slug}`
    case 'articles': return `/articles/${slug}`
    case 'categories': return `/topics/${slug}`
    case 'tags': return `/tags/${slug}`
    default: return '#'
  }
}
