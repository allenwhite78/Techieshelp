import 'server-only'
import type { Topic } from '@/payload-types'
import { cachedQuery } from './contentCache'
import { getClient } from './data'
import { getTopicCandidates, type ShelfItem } from './shelves'
import { TOPIC_COLLECTIONS, topicMembers, type ItemRef, type TopicCollection, type TopicRules } from '../topics/match'

/** Hub order: tools first, then the formats people act on, then reading (same as role hubs). */
export type TopicSection = { collection: TopicCollection; items: ShelfItem[]; total: number }
export type TopicHub = {
  topic: Topic
  sections: TopicSection[]
  startHere: ShelfItem[]
  total: number
  related: Pick<Topic, 'name' | 'slug' | 'icon'>[]
}

const ids = (v: unknown): (number | string)[] => (Array.isArray(v) ? v.map((x) => (x && typeof x === 'object' ? (x as { id: number }).id : (x as number))) : [])
const refs = (v: unknown): ItemRef[] =>
  Array.isArray(v)
    ? v
        .filter((r): r is { relationTo: TopicCollection; value: unknown } => Boolean(r && typeof r === 'object' && 'relationTo' in r))
        .map((r) => ({ relationTo: r.relationTo, value: r.value && typeof r.value === 'object' ? (r.value as { id: number }).id : (r.value as number) }))
    : []

export function rulesOf(t: Topic): TopicRules {
  return {
    tags: ids(t.tags),
    categories: ids(t.categories),
    walkthroughCategories: (t.walkthroughCategories ?? []) as string[],
    walkthroughNotations: (t.walkthroughNotations ?? []) as string[],
    cheatSheetAreas: (t.cheatSheetAreas ?? []) as string[],
    vendors: ids(t.vendors),
    keywords: (t.keywords ?? []) as string[],
    include: refs(t.include),
    exclude: refs(t.exclude),
  }
}

/** Published topics, in editor order. */
export const getTopicList = cachedQuery('topic-hubs', async (): Promise<Topic[]> => {
  const p = await getClient()
  const r = await p.find({ collection: 'topics', where: { published: { equals: true } }, sort: 'order', limit: 200, depth: 0 }).catch(() => ({ docs: [] as Topic[] }))
  return r.docs as Topic[]
})

/** Item counts per published topic, for the /topics index and the sitemap. */
export const getTopicCounts = cachedQuery('topic-hub-counts', async (): Promise<{ slug: string; name: string; icon: string | null | undefined; inShort: string; total: number }[]> => {
  const [topics, candidates] = await Promise.all([getTopicList(), getTopicCandidates()])
  return topics.map((t) => ({ slug: t.slug ?? '', name: t.name, icon: t.icon, inShort: t.inShort, total: topicMembers(rulesOf(t), candidates).length }))
})

const byPick = (a: ShelfItem, b: ShelfItem) => Number(Boolean(b.pick)) - Number(Boolean(a.pick)) || (a.pickOrder ?? 9999) - (b.pickOrder ?? 9999) || (b.date ?? '').localeCompare(a.date ?? '')

export async function getTopicHub(slug: string): Promise<TopicHub | null> {
  const topics = await getTopicList()
  const topic = topics.find((t) => t.slug === slug)
  if (!topic) return null
  const candidates = await getTopicCandidates()
  const members = topicMembers(rulesOf(topic), candidates)
  const sections = TOPIC_COLLECTIONS.map((collection) => {
    const all = members.filter((m) => m.collection === collection).map((m) => m.item).sort(byPick)
    return { collection, items: all, total: all.length }
  }).filter((s) => s.total > 0)
  const find = (r: ItemRef) => candidates.find((c) => c.collection === r.relationTo && String(c.id) === String(r.value))?.item
  const startHere = refs(topic.startHere).map(find).filter((x): x is ShelfItem => Boolean(x)).slice(0, 3)
  const relatedIds = new Set(ids(topic.related).map(String))
  const related = topics.filter((t) => relatedIds.has(String(t.id))).map((t) => ({ name: t.name, slug: t.slug, icon: t.icon }))
  return { topic, sections, startHere, total: members.length, related }
}
