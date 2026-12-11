/**
 * Create the starter topic hubs (src/topics/starter.ts). Safe to run any time:
 *   - creates each starter topic that doesn't exist yet (matched by slug)
 *   - never changes a topic that already exists: once it's in the admin, the admin wins
 *   - links related topics after all of them exist (only where "Related topics" is empty)
 *   - prints a mapping report: items per topic and type, any tag, category or vendor slug that didn't resolve,
 *     and the tags no topic uses (for review)
 *
 * On the server:  docker compose --profile seed run --rm techieshelp-seed npm run sync:topics
 */
import { getPayload } from 'payload'
import config from '@payload-config'
import { STARTER_TOPICS } from '../topics/starter'
import { TOPIC_COLLECTIONS, topicMembers, slugClash, type TopicCandidate } from '../topics/match'

const payload = await getPayload({ config })
type Doc = { id: number; slug?: string; [k: string]: unknown }
const log = (m: string) => payload.logger.info(`[topics] ${m}`)

async function idMap(collection: 'tags' | 'categories' | 'vendors'): Promise<Map<string, number>> {
  const r = await payload.find({ collection, limit: 1000, depth: 0, select: { slug: true } as never })
  return new Map((r.docs as Doc[]).map((d) => [String(d.slug), d.id]))
}

const [tags, cats, vendors] = await Promise.all([idMap('tags'), idMap('categories'), idMap('vendors')])
const missing: string[] = []
const resolve = (m: Map<string, number>, kind: string, slugs: string[] = []) =>
  slugs.flatMap((s) => {
    const id = m.get(s)
    if (id === undefined) missing.push(`${kind} “${s}”`)
    return id === undefined ? [] : [id]
  })

let created = 0, kept = 0, skipped = 0
for (const [i, t] of STARTER_TOPICS.entries()) {
  if (slugClash(t.slug, [...cats.keys()])) {
    log(`skip ${t.slug}: it's a tool category slug`)
    skipped++
    continue
  }
  const found = await payload.find({ collection: 'topics', where: { slug: { equals: t.slug } }, limit: 1, depth: 0 })
  if (found.docs.length) {
    kept++
    continue
  }
  await payload.create({
    collection: 'topics',
    data: {
      name: t.name,
      slug: t.slug,
      published: true,
      icon: t.icon,
      order: (i + 1) * 10,
      inShort: t.inShort,
      description: t.description,
      tags: resolve(tags, 'tag', t.tags),
      categories: resolve(cats, 'category', t.categories),
      walkthroughCategories: t.walkthroughCategories ?? [],
      walkthroughNotations: t.walkthroughNotations ?? [],
      cheatSheetAreas: t.cheatSheetAreas ?? [],
      vendors: resolve(vendors, 'vendor', t.vendors),
      keywords: t.keywords ?? [],
      links: t.links ?? [],
    } as never,
  })
  created++
}

// Related topics, now that they all exist.
const all = (await payload.find({ collection: 'topics', limit: 200, depth: 0 })).docs as unknown as Doc[]
const bySlug = new Map(all.map((d) => [String(d.slug), d]))
for (const t of STARTER_TOPICS) {
  const doc = bySlug.get(t.slug)
  if (!doc || (Array.isArray(doc.related) && doc.related.length) || !t.related?.length) continue
  const related = t.related.map((s) => bySlug.get(s)?.id).filter((x): x is number => typeof x === 'number')
  if (related.length) await payload.update({ collection: 'topics', id: doc.id, data: { related } as never })
}
log(`done ✓  ${created} created, ${kept} already there (unchanged), ${skipped} skipped`)

// Mapping report, from the same rules the hub pages use.
const PUBLIC: Record<string, unknown> = {
  apps: { and: [{ _status: { equals: 'published' } }, { status: { in: ['live', 'beta'] } }] },
  articles: { _status: { equals: 'published' } },
  walkthroughs: { status: { in: ['live', 'beta'] } },
  templates: { and: [{ status: { equals: 'live' } }, { qaChecked: { equals: true } }] },
  'cheat-sheets': { status: { equals: 'live' } },
  guides: { status: { equals: 'published' } },
}
const ids = (v: unknown) => (Array.isArray(v) ? v.map((x) => (x && typeof x === 'object' ? (x as Doc).id : (x as number))) : [])
const candidates: TopicCandidate[] = []
for (const c of TOPIC_COLLECTIONS) {
  const r = await payload.find({ collection: c as never, where: PUBLIC[c] as never, limit: 2000, depth: 0, draft: false } as never)
  for (const d of r.docs as unknown as Doc[]) {
    candidates.push({ collection: c, id: d.id, title: String(d.name ?? d.title ?? d.slug), tags: ids(d.tags), categories: ids(d.categories), walkthroughCategory: (d.category as string) ?? null, notation: (d.notation as string) ?? null, area: (d.area as string) ?? null, vendors: ids(d.vendors) })
  }
}
const fresh = (await payload.find({ collection: 'topics', limit: 200, depth: 0, sort: 'order' })).docs as unknown as Doc[]
const inAny = new Set<string>()
console.log('\nTopic                          ' + TOPIC_COLLECTIONS.map((c) => c.padEnd(13)).join('') + 'total')
for (const t of fresh) {
  const rules = {
    tags: ids(t.tags), categories: ids(t.categories), walkthroughCategories: (t.walkthroughCategories as string[]) ?? [], walkthroughNotations: (t.walkthroughNotations as string[]) ?? [], cheatSheetAreas: (t.cheatSheetAreas as string[]) ?? [],
    vendors: ids(t.vendors), keywords: (t.keywords as string[]) ?? [],
    include: ((t.include as { relationTo: never; value: number }[]) ?? []).map((r) => ({ relationTo: r.relationTo, value: typeof r.value === 'object' ? (r.value as Doc).id : r.value })),
    exclude: ((t.exclude as { relationTo: never; value: number }[]) ?? []).map((r) => ({ relationTo: r.relationTo, value: typeof r.value === 'object' ? (r.value as Doc).id : r.value })),
  }
  const m = topicMembers(rules, candidates)
  m.forEach((x) => inAny.add(`${x.collection}:${x.id}`))
  console.log(String(t.slug).padEnd(31) + TOPIC_COLLECTIONS.map((c) => String(m.filter((x) => x.collection === c).length).padEnd(13)).join('') + m.length + (m.length < 6 ? '  (noindex: under 6)' : ''))
}
const usedTags = new Set(fresh.flatMap((t) => ids(t.tags).map(String)))
const unusedTags = [...tags.entries()].filter(([, id]) => !usedTags.has(String(id))).map(([s]) => s)
console.log(`\nItems in no topic hub: ${candidates.filter((c) => !inAny.has(`${c.collection}:${c.id}`)).length} of ${candidates.length} (the 14 category pages still cover every tool and article)`)
console.log(`Tags no topic uses (${unusedTags.length}): ${unusedTags.join(', ') || 'none'}`)
if (missing.length) console.log(`Not found, so left out: ${[...new Set(missing)].join(', ')}`)
process.exit(0)
