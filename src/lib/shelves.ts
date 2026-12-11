import 'server-only'
import type { ItemType } from './engage'
import { cachedQuery } from './contentCache'
import { getClient } from './data'
import { TOPIC_COLLECTIONS, type TopicCandidate } from '../topics/match'
import { TEMPLATES } from '../templates'
import { getSheet } from '../cheatsheets'

/** One card on a home shelf or the toolkit page: the same shape for every content type. */
export type ShelfItem = { type: ItemType; slug: string; title: string; summary: string; href: string; date: string | null; pick?: boolean; pickNote?: string | null; pickOrder?: number | null }

type Row = Record<string, unknown> & { slug: string }

const KIND: Record<string, ItemType> = { apps: 'app', articles: 'article', walkthroughs: 'walkthrough', templates: 'template', 'cheat-sheets': 'cheat-sheet', guides: 'guide' }
const BASE: Record<string, string> = { apps: '/apps', articles: '/articles', walkthroughs: '/walkthroughs', templates: '/templates', 'cheat-sheets': '/cheat-sheets', guides: '/guides' }
/** The home shelves' collections (guides join them when chat 2 decides; role hubs include guides now). */
const SHELF_COLLECTIONS = ['apps', 'articles', 'walkthroughs', 'templates', 'cheat-sheets']

/** What the public can see, per collection. */
const PUBLIC_WHERE: Record<string, Record<string, unknown>> = {
  apps: { and: [{ _status: { equals: 'published' } }, { status: { in: ['live', 'beta'] } }] },
  articles: { _status: { equals: 'published' } },
  walkthroughs: { status: { in: ['live', 'beta'] } },
  templates: { and: [{ status: { equals: 'live' } }, { qaChecked: { equals: true } }] },
  'cheat-sheets': { status: { equals: 'live' } },
  guides: { status: { equals: 'published' } },
}
const SELECT: Record<string, Record<string, true>> = {
  apps: { name: true, slug: true, tagline: true, liveAt: true, createdAt: true, editorsPick: true, editorsPickNote: true, editorsPickOrder: true },
  articles: { title: true, slug: true, excerpt: true, publishedAt: true, createdAt: true, editorsPick: true, editorsPickNote: true, editorsPickOrder: true },
  walkthroughs: { title: true, slug: true, summary: true, createdAt: true, editorsPick: true, editorsPickNote: true, editorsPickOrder: true },
  templates: { title: true, slug: true, summary: true, createdAt: true, editorsPick: true, editorsPickNote: true, editorsPickOrder: true },
  'cheat-sheets': { title: true, slug: true, summary: true, createdAt: true, editorsPick: true, editorsPickNote: true, editorsPickOrder: true },
  guides: { title: true, slug: true, summary: true, createdAt: true, editorsPick: true, editorsPickNote: true, editorsPickOrder: true },
}

/** Templates and cheat sheets keep their descriptions in code; use them when the admin's summary is empty. */
function fallbackSummary(collection: string, slug: string): string {
  if (collection === 'templates') return TEMPLATES.find((t) => t.slug === slug)?.summary ?? ''
  if (collection === 'cheat-sheets') return getSheet(slug)?.summary ?? ''
  return ''
}

function toItem(collection: string, d: Row): ShelfItem {
  const title = String(d.name ?? d.title ?? d.slug) + (collection === 'templates' ? ' template' : collection === 'cheat-sheets' ? ' cheat sheet' : '')
  const date = (collection === 'apps' ? d.liveAt ?? d.createdAt : collection === 'articles' ? d.publishedAt ?? d.createdAt : d.createdAt) as string | null
  return {
    type: KIND[collection],
    slug: d.slug,
    title,
    summary: String(d.tagline ?? d.excerpt ?? d.summary ?? '') || fallbackSummary(collection, d.slug),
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
  const all = (await Promise.all(SHELF_COLLECTIONS.map((c) => load(c, { editorsPick: { equals: true } }, 'editorsPickOrder', 50)))).flat()
  return all.sort((a, b) => (a.pickOrder ?? 9999) - (b.pickOrder ?? 9999) || a.title.localeCompare(b.title))
})

/** Recently added across every content type: tools by when they went live, articles by publication date. */
export const getRecentlyAdded = cachedQuery('recently-added', async (limit: number = 12): Promise<ShelfItem[]> => {
  const sorts: Record<string, string> = { apps: '-liveAt', articles: '-publishedAt', walkthroughs: '-createdAt', templates: '-createdAt', 'cheat-sheets': '-createdAt' }
  const all = (await Promise.all(SHELF_COLLECTIONS.map((c) => load(c, null, sorts[c], limit)))).flat()
  return all.filter((i) => i.date).sort((a, b) => (b.date ?? '').localeCompare(a.date ?? '')).slice(0, limit)
})

/** Role hub order: tools first, then the formats people act on, then reading. */
export const ROLE_COLLECTIONS = ['apps', 'walkthroughs', 'guides', 'templates', 'cheat-sheets', 'articles'] as const
export type RoleSection = { collection: (typeof ROLE_COLLECTIONS)[number]; items: ShelfItem[]; total: number }

/**
 * Everything tagged for one audience (navigation handoff §5.2), per content type: editor's picks first,
 * then newest. `total` counts all of them; `items` is the first 6.
 */
export const getForAudience = cachedQuery('for-audience', async (audience: string): Promise<{ sections: RoleSection[]; picks: ShelfItem[] }> => {
  const sorts: Record<string, string> = { apps: '-liveAt', articles: '-publishedAt', walkthroughs: '-createdAt', templates: '-createdAt', 'cheat-sheets': '-createdAt', guides: '-createdAt' }
  const lists = await Promise.all(ROLE_COLLECTIONS.map((c) => load(c, { audiences: { in: [audience] } }, sorts[c], 500).catch(() => [] as ShelfItem[])))
  const byPick = (a: ShelfItem, b: ShelfItem) => Number(Boolean(b.pick)) - Number(Boolean(a.pick)) || (a.pickOrder ?? 9999) - (b.pickOrder ?? 9999)
  const sections = ROLE_COLLECTIONS.map((collection, i) => ({ collection, items: [...lists[i]].sort(byPick).slice(0, 6), total: lists[i].length })).filter((s) => s.total > 0)
  const picks = lists.flat().filter((x) => x.pick).sort((a, b) => (a.pickOrder ?? 9999) - (b.pickOrder ?? 9999) || a.title.localeCompare(b.title)).slice(0, 8)
  return { sections, picks }
})


/* ------------------------------------------------------------------ Topic hubs (N3 part 2) */

const RULE_FIELDS: Record<string, Record<string, true>> = {
  apps: { tags: true, categories: true },
  articles: { tags: true, categories: true },
  walkthroughs: { category: true, notation: true },
  'cheat-sheets': { area: true },
  guides: { vendors: true },
  templates: {},
}
const idList = (v: unknown): (number | string)[] => (Array.isArray(v) ? v.map((x) => (x && typeof x === 'object' ? (x as { id: number | string }).id : (x as number | string))) : [])

/** Every published item with what the topic rules need. One cached load serves every hub. */
export const getTopicCandidates = cachedQuery('topic-candidates', async (): Promise<(TopicCandidate & { item: ShelfItem })[]> => {
  const p = await getClient()
  const lists = await Promise.all(
    TOPIC_COLLECTIONS.map(async (collection) => {
      const r = await p
        .find({ collection: collection as never, where: PUBLIC_WHERE[collection] as never, limit: 2000, depth: 0, select: { ...SELECT[collection], ...RULE_FIELDS[collection] } as never, draft: false } as never)
        .catch(() => ({ docs: [] }))
      return (r.docs as unknown as Row[]).map((d) => {
        const item = toItem(collection, d)
        return {
          collection,
          id: d.id as number,
          title: String(d.name ?? d.title ?? d.slug),
          tags: idList(d.tags),
          categories: idList(d.categories),
          walkthroughCategory: (d.category as string | undefined) ?? null,
          notation: (d.notation as string | undefined) ?? null,
          area: (d.area as string | undefined) ?? null,
          vendors: idList(d.vendors),
          item,
        }
      })
    }),
  )
  return lists.flat()
})
