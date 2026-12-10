/**
 * Client-side search for the ⌘K palette (navigation handoff §4): typo-tolerant, title-weighted, with synonyms.
 * Pure functions so it is easy to test; nothing here sends the query anywhere.
 */
import { synonymsOf } from './searchSynonyms'

export type SearchType = 'tool' | 'walkthrough' | 'guide' | 'template' | 'cheat-sheet' | 'reference' | 'article' | 'topic' | 'patch'

/** One entry in /data/search-index.json. Short keys keep the file small. */
export type IndexItem = {
  /** type */
  t: SearchType
  /** title */
  n: string
  /** url path */
  u: string
  /** one-line summary, at most 140 characters */
  s?: string
  /** category, tags and other keywords, space separated */
  k?: string
  /** editor's pick */
  p?: 1
}

export const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9./+#-]+/g, ' ')
    .trim()

const words = (s: string) => s.split(/[\s./+-]+/).filter(Boolean)

/** Edit distance with an early exit: returns max + 1 as soon as the distance must exceed `max`. */
export function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]
    let rowMin = i
    for (let j = 1; j <= b.length; j++) {
      const v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
      cur.push(v)
      if (v < rowMin) rowMin = v
    }
    if (rowMin > max) return max + 1
    prev = cur
  }
  return prev[b.length]
}

const allowedTypos = (len: number) => (len >= 8 ? 2 : len >= 4 ? 1 : 0)

type Prepared = { item: IndexItem; title: string; titleWords: string[]; kw: string; kwWords: string[]; summary: string }

export function prepare(items: IndexItem[]): Prepared[] {
  return items.map((item) => {
    const title = norm(item.n)
    const kw = norm(item.k ?? '')
    return { item, title, titleWords: words(title), kw, kwWords: words(kw), summary: norm(item.s ?? '') }
  })
}

/** Query terms, each with its synonyms. Two-word phrases with synonyms ("azure ad") are kept together. */
export function queryTerms(q: string): string[][] {
  const toks = words(norm(q))
  const out: string[][] = []
  for (let i = 0; i < toks.length; i++) {
    const pair = i + 1 < toks.length ? `${toks[i]} ${toks[i + 1]}` : ''
    if (pair && synonymsOf(pair).length) {
      out.push([pair, ...synonymsOf(pair)])
      i++
    } else out.push([toks[i], ...synonymsOf(toks[i])])
  }
  return out
}

function termScore(p: Prepared, alt: string, isSynonym: boolean): number {
  const k = isSynonym ? 0.8 : 1
  if (alt.includes(' ')) {
    if (p.title.includes(alt)) return 8 * k
    if (p.kw.includes(alt)) return 5 * k
    return p.summary.includes(alt) ? 2 * k : 0
  }
  if (p.titleWords.includes(alt)) return 10 * k
  if (p.titleWords.some((w) => w.startsWith(alt))) return 8 * k
  if (p.kwWords.includes(alt)) return 6 * k
  if (alt.length >= 3 && p.title.includes(alt)) return 6 * k
  if (p.kwWords.some((w) => w.startsWith(alt))) return 4 * k
  const typos = allowedTypos(alt.length)
  if (typos && !isSynonym) {
    // compare against the word, or the start of the word the same length as the term (prefix with a typo)
    const near = (w: string) => editDistance(alt, w, typos) <= typos || (w.length > alt.length && editDistance(alt, w.slice(0, alt.length), typos) <= typos)
    if (p.titleWords.some(near)) return 5
    if (p.kwWords.some(near)) return 3
  }
  if (alt.length >= 3 && p.summary.includes(alt)) return 2 * k
  return 0
}

export type Hit = { item: IndexItem; score: number }

/** Every query term must match somewhere. Title matches outrank keywords and summaries; picks get a nudge. */
export function searchIndex(prepared: Prepared[], q: string): Hit[] {
  const terms = queryTerms(q)
  if (!terms.length) return []
  const whole = norm(q)
  const hits: Hit[] = []
  for (const p of prepared) {
    let total = 0
    let ok = true
    for (const alts of terms) {
      let best = 0
      alts.forEach((alt, i) => {
        best = Math.max(best, termScore(p, alt, i > 0))
      })
      if (!best) {
        ok = false
        break
      }
      total += best
    }
    if (!ok) continue
    if (p.title === whole) total += 12
    else if (p.title.startsWith(whole)) total += 8
    if (p.item.p) total += 2
    if (p.item.t === 'tool') total += 1
    hits.push({ item: p.item, score: total })
  }
  return hits.sort((a, b) => b.score - a.score || a.item.n.localeCompare(b.item.n))
}

export const GROUP_ORDER: SearchType[] = ['tool', 'walkthrough', 'guide', 'template', 'cheat-sheet', 'reference', 'article', 'patch', 'topic']
export const GROUP_LABELS: Record<SearchType, string> = {
  tool: 'Tools',
  walkthrough: 'Walkthroughs',
  guide: 'Setup guides',
  template: 'Templates',
  'cheat-sheet': 'Cheat sheets',
  reference: 'Reference',
  article: 'Articles',
  patch: 'Patch Tuesday',
  topic: 'Topics',
}
export const TYPE_LABELS: Record<SearchType, string> = {
  tool: 'Tool',
  walkthrough: 'Walkthrough',
  guide: 'Setup guide',
  template: 'Template',
  'cheat-sheet': 'Cheat sheet',
  reference: 'Reference',
  article: 'Article',
  patch: 'Patch Tuesday',
  topic: 'Topic',
}

/** Results grouped by type in a fixed order, up to `perGroup` each; groups ordered by their best hit. */
export function groupHits(hits: Hit[], perGroup = 5): { type: SearchType; items: IndexItem[] }[] {
  const by = new Map<SearchType, Hit[]>()
  for (const h of hits) {
    const list = by.get(h.item.t) ?? []
    if (list.length < perGroup) list.push(h)
    by.set(h.item.t, list)
  }
  return [...by.entries()]
    .sort((a, b) => b[1][0].score - a[1][0].score || GROUP_ORDER.indexOf(a[0]) - GROUP_ORDER.indexOf(b[0]))
    .map(([type, list]) => ({ type, items: list.map((h) => h.item) }))
}
