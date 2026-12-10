import 'server-only'
import type { ItemType } from './engage'
import { cachedQuery } from './contentCache'
import { getClient } from './data'

/** One card on a home shelf or the toolkit page: the same shape for every content type. */
export type ShelfItem = { type: ItemType; slug: string; title: string; summary: string; href: string; date: string | null; pick?: boolean; pickNote?: string | null; pickOrder?: number | null }

type Row = Record<string, unknown> & { slug: string }

const KIND: Record<string, ItemType> = { apps: 'app', articles: 'article', walkthroughs: 'walkthrough', templates: 'template', 'cheat-sheets': 'cheat-sheet' }
const BASE: Record<string, string> = { apps: '/apps', articles: '/articles', walkthroughs: '/walkthroughs', templates: '/templates', 'cheat-sheets': '/cheat-sheets' }

/** What the public can see, per collection. */
const PUBLIC_WHERE: Record<string, Record<string, unknown>> = {
  apps: { and: [{ _status: { equals: 'published' } }, { status: { in: ['live', 'beta'] } }] },
  articles: { _status: { equals: 'published' } },
  walkthroughs: { status: { in: ['live', 'beta'] } },
  templates: { and: [{ status: { equals: 'live' } }, { qaChecked: { equals: true } }] },
  'cheat-sheets': { status: { equals: 'live' } },
}
const SELECT: Record<string, Record<string, true>> = {
  apps: { name: true, slug: true, tagline: true, liveAt: true, createdAt: true, editorsPick: true, editorsPickNote: true, editorsPickOrder: true },
  articles: { title: true, slug: true, excerpt: true, publishedAt: true, createdAt: true, editorsPick: true, editorsPickNote: true, editorsPickOrder: true },
  walkthroughs: { title: true, slug: true, summary: true, createdAt: true, editorsPick: true, editorsPickNote: true, editorsPickOrder: true },
  templates: { title: true, slug: true, summary: true, createdAt: true, editorsPick: true, editorsPickNote: true, editorsPickOrder: true },
  'cheat-sheets': { title: true, slug: true, summary: true, createdAt: true, editorsPick: true, editorsPickNote: true, editorsPickOrder: true },
}

function toItem(collection: string, d: Row): ShelfItem {
  const title = String(d.name ?? d.title ?? d.slug) + (collection === 'templates' ? ' template' : collection === 'cheat-sheets' ? ' cheat sheet' : '')
  const date = (collection === 'apps' ? d.liveAt ?? d.createdAt : collection === 'articles' ? d.publishedAt ?? d.createdAt : d.createdAt) as string | null
  return {
    type: KIND[collection],
    slug: d.slug,
    title,
    summary: String(d.tagline ?? d.excerpt ?? d.summary ?? ''),
    href: `${BASE[collection]}/${d.slug}`,
    date: date ?? null,
    pick: Boolean(d.editorsPick),
    pickNote: (d.editorsPickNote as string | null) ?? null,
    pickOrder: (d.editorsPickOrder as number | null) ?? null,
  }
}

async function load(collection: string, extra: Record<string, unknown> | null, sort: string, limit: number): Promise<ShelfItem[]> {
  const p = await getClient()
  const where = extra ? { and: [PUBLIC_WHERE[collection], extra] } : PUBLIC_WHERE[collection]
  const r = await p.find({ collection: collection as never, where: where as never, sort, limit, depth: 0, select: SELECT[collection] as never, draft: false } as never)
  return (r.docs as unknown as Row[]).map((d) => toItem(collection, d))
}

/** Editor's picks across every content type, in the editor's order. */
export const getEditorsPicks = cachedQuery('editors-picks', async (): Promise<ShelfItem[]> => {
  const all = (await Promise.all(Object.keys(PUBLIC_WHERE).map((c) => load(c, { editorsPick: { equals: true } }, 'editorsPickOrder', 50)))).flat()
  return all.sort((a, b) => (a.pickOrder ?? 9999) - (b.pickOrder ?? 9999) || a.title.localeCompare(b.title))
})

/** Recently added across every content type: tools by when they went live, articles by publication date. */
export const getRecentlyAdded = cachedQuery('recently-added', async (limit: number = 12): Promise<ShelfItem[]> => {
  const sorts: Record<string, string> = { apps: '-liveAt', articles: '-publishedAt', walkthroughs: '-createdAt', templates: '-createdAt', 'cheat-sheets': '-createdAt' }
  const all = (await Promise.all(Object.keys(PUBLIC_WHERE).map((c) => load(c, null, sorts[c], limit)))).flat()
  return all.filter((i) => i.date).sort((a, b) => (b.date ?? '').localeCompare(a.date ?? '')).slice(0, limit)
})
