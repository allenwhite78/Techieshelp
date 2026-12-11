/**
 * Topic hubs (navigation handoff §5.1, N3 part 2). A topic gathers content from every type by rules an editor
 * sets on the topic itself: tags, tool/article categories, walkthrough categories, cheat-sheet areas, guide
 * vendors and title keywords, plus items added or removed by hand. Pure, so the rules are unit-tested.
 */

export const TOPIC_COLLECTIONS = ['apps', 'walkthroughs', 'guides', 'templates', 'cheat-sheets', 'articles'] as const
export type TopicCollection = (typeof TOPIC_COLLECTIONS)[number]

/** What the rules need to know about one published item. Ids are the database ids. */
export type TopicCandidate = {
  collection: TopicCollection
  id: number | string
  title: string
  tags?: (number | string)[]
  categories?: (number | string)[]
  walkthroughCategory?: string | null
  notation?: string | null
  area?: string | null
  vendors?: (number | string)[]
}

export type ItemRef = { relationTo: TopicCollection; value: number | string }

export type TopicRules = {
  tags?: (number | string)[]
  categories?: (number | string)[]
  walkthroughCategories?: string[]
  walkthroughNotations?: string[]
  cheatSheetAreas?: string[]
  vendors?: (number | string)[]
  keywords?: string[]
  include?: ItemRef[]
  exclude?: ItemRef[]
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * A keyword matches a whole word or phrase in the title, ignoring case: "AWS" matches "AWS IAM policy" but not
 * "Laws", and "C4" doesn't match "C40". Letters and digits on either side stop a match; punctuation doesn't.
 */
export function keywordRegex(keywords: string[]): RegExp | null {
  const parts = keywords.map((k) => k.trim()).filter(Boolean).map(esc)
  return parts.length ? new RegExp(`(?<![\\p{L}\\p{N}])(?:${parts.join('|')})(?![\\p{L}\\p{N}])`, 'iu') : null
}

const same = (a: number | string, b: number | string) => String(a) === String(b)
const has = (list: (number | string)[] | undefined, v: number | string) => Boolean(list?.some((x) => same(x, v)))
const refIs = (r: ItemRef, c: TopicCandidate) => r.relationTo === c.collection && same(r.value, c.id)

/** Why an item is in a topic, or null if it isn't. Exclusions win over every rule. */
export function matchReason(rules: TopicRules, c: TopicCandidate, kw: RegExp | null = keywordRegex(rules.keywords ?? [])): string | null {
  if (rules.exclude?.some((r) => refIs(r, c))) return null
  if (rules.include?.some((r) => refIs(r, c))) return 'added by hand'
  if ((c.collection === 'apps' || c.collection === 'articles') && c.tags?.some((t) => has(rules.tags, t))) return 'tag'
  if ((c.collection === 'apps' || c.collection === 'articles') && c.categories?.some((t) => has(rules.categories, t))) return 'category'
  if (c.collection === 'walkthroughs' && c.walkthroughCategory && rules.walkthroughCategories?.includes(c.walkthroughCategory)) return 'walkthrough category'
  if (c.collection === 'walkthroughs' && c.notation && rules.walkthroughNotations?.includes(c.notation)) return 'walkthrough notation'
  if (c.collection === 'cheat-sheets' && c.area && rules.cheatSheetAreas?.includes(c.area)) return 'cheat-sheet area'
  if (c.collection === 'guides' && c.vendors?.some((v) => has(rules.vendors, v))) return 'vendor'
  if (kw && kw.test(c.title)) return 'keyword'
  return null
}

export function topicMembers<C extends TopicCandidate>(rules: TopicRules, candidates: C[]): C[] {
  const kw = keywordRegex(rules.keywords ?? [])
  return candidates.filter((c) => matchReason(rules, c, kw) !== null)
}

/** A topic's slug shares /topics/<slug> with the tool categories, so it must never take one of theirs. */
export function slugClash(slug: string, categorySlugs: string[]): boolean {
  return categorySlugs.includes(slug.trim().toLowerCase())
}
