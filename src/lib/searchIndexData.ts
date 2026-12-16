import 'server-only'
import { isListingOnly, liveStudios, showStudiosMenu } from '@/studio/platform/studios'
import { cachedQuery } from './contentCache'
import { getApps, getArticles, getCheatSheets, getPatchReleaseList, getWalkthroughs } from './data'
import { getTopicsWithCounts, objs } from './taxonomy'
import { AUDIENCES } from './audiences'
import type { IndexItem, SearchType } from './fuzzy'
import { FRAMEWORKS } from '../reference/pages'
import { publishedReferences, terms } from '../reference/engine/registry'
import { getSheet } from '../cheatsheets'
import { getPublicTemplates } from '../templates/public'
import { CATEGORY_LABELS as TEMPLATE_CATEGORY_LABELS, FORMAT_LABELS } from '../templates/types'
import { CATEGORY_LABELS as WALK_CATEGORY_LABELS, type WalkthroughCategory } from '../walkthroughs/types'
import { getGuides } from '../guides/data'
import { monthLabel } from '../patch-tuesday/types'

const SUMMARY_MAX = 140

/** One line, at most 140 characters, cut at a word. */
export function trimSummary(s?: string | null): string | undefined {
  const t = (s ?? '').replace(/\s+/g, ' ').trim()
  if (!t) return undefined
  if (t.length <= SUMMARY_MAX) return t
  const cut = t.slice(0, SUMMARY_MAX - 1)
  return `${cut.slice(0, cut.lastIndexOf(' ') > 80 ? cut.lastIndexOf(' ') : cut.length).replace(/[,.;:\s]+$/, '')}…`
}

type Named = { name?: string | null; title?: string | null }
const names = (arr?: unknown[] | null) => objs<Named>(arr).map((x) => x.name ?? x.title ?? '').filter(Boolean)
const audienceWords = (a?: string[] | null) => (a ?? []).map((v) => AUDIENCES.find((x) => x.value === v)?.plural ?? v)
const kw = (...parts: (string | string[] | null | undefined)[]) => {
  const s = parts.flat().filter(Boolean).join(' ').replace(/\s+/g, ' ').trim()
  return s || undefined
}

function item(t: SearchType, n: string, u: string, s: string | null | undefined, k: string | undefined, pick?: boolean | null): IndexItem {
  const out: IndexItem = { t, n, u }
  const summary = trimSummary(s)
  if (summary) out.s = summary
  if (k) out.k = k
  if (pick) out.p = 1
  return out
}

/**
 * Everything published, in the compact shape the ⌘K palette loads on first open (navigation handoff §4).
 * Cached with the rest of the content and cleared on publish.
 */
export const getSearchIndex = cachedQuery('search-index', async (): Promise<IndexItem[]> => {
  const [apps, walks, articles, sheets, templates, patches, topics, guides] = await Promise.all([
    getApps(),
    getWalkthroughs(),
    getArticles({ limit: 5000 }),
    getCheatSheets(),
    getPublicTemplates(),
    getPatchReleaseList(),
    getTopicsWithCounts(),
    getGuides().catch(() => []),
  ])
  const out: IndexItem[] = []
  for (const a of apps.filter((x) => x.status === 'live' || x.status === 'beta'))
    out.push(item('tool', a.name, `/apps/${a.slug}`, a.tagline, kw(names(a.categories), names(a.tags), audienceWords(a.audiences)), a.editorsPick))
  // Each live studio's app, and the /studios hub once there are two (CIO direction §4.8).
  // Listing-only studios (Patch Tuesday) are already in the index under their own pages.
  for (const st of liveStudios().filter((x) => !isListingOnly(x))) out.push(item('tool', `${st.name} (studio)`, st.app, st.tagline, kw('studio', st.name)))
  if (showStudiosMenu()) out.push(item('tool', 'All studios', '/studios', 'Free studios that run in your browser: no sign-up, and anything you make stays on your device', kw('studios')))
  for (const w of walks) {
    const cat = WALK_CATEGORY_LABELS[w.category as WalkthroughCategory]
    out.push(item('walkthrough', w.title, `/walkthroughs/${w.slug}`, w.summary, kw(cat, names((w as { tags?: unknown[] }).tags), audienceWords(w.audiences)), w.editorsPick))
  }
  for (const g of guides) {
    const vendors = names((g as { vendors?: unknown[] }).vendors)
    out.push(item('guide', g.title, `/guides/${g.slug}`, g.summary, kw(vendors, g.product, g.category, audienceWords(g.audiences)), g.editorsPick))
  }
  for (const { doc, entry } of templates)
    out.push(item('template', doc.title, `/templates/${doc.slug}`, doc.summary || entry.summary, kw(TEMPLATE_CATEGORY_LABELS[entry.category], FORMAT_LABELS[entry.format], audienceWords(doc.audiences)), doc.editorsPick))
  for (const c of sheets.filter((x) => getSheet(x.slug))) out.push(item('cheat-sheet', c.title, `/cheat-sheets/${c.slug}`, c.summary, kw('cheat sheet', audienceWords(c.audiences)), c.editorsPick))
  for (const f of FRAMEWORKS) out.push(item('reference', f.title, `/reference/${f.id}`, f.tagline, kw(f.id, 'reference')))
  for (const r of publishedReferences()) out.push(item('reference', r.title, `/reference/${r.id}`, r.tagline, kw(r.id, r.shortName, 'reference', ...terms(r).slice(0, 40).map((t) => t.name))))
  for (const a of articles.docs)
    out.push(item('article', a.title, `/articles/${a.slug}`, a.excerpt, kw(names(a.categories), names((a as { tags?: unknown[] }).tags), audienceWords(a.audiences)), a.editorsPick))
  for (const r of patches) out.push(item('patch', `Patch Tuesday ${monthLabel(r.slug)}`, `/patch-tuesday/${r.slug}`, r.inShort, kw('patch tuesday microsoft updates cve')))
  for (const t of topics) if (t.slug) out.push(item('topic', t.name, `/topics/${t.slug}`, (t as { description?: string | null }).description, kw('topic')))
  return out
})
