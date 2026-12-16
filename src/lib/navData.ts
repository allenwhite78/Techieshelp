import 'server-only'
import { cachedQuery } from './contentCache'
import { getClient } from './data'
import { getTopicsWithCounts } from './taxonomy'
import { mergeNav, type NavConfig, type NavData, type NavSource } from './nav'
import { hubCards } from '../reference/engine/registry'
import { CATEGORY_LABELS, type WalkthroughCategory } from '../walkthroughs/types'
import { categoryShown } from './newCategories'
import { monthLabel } from '../patch-tuesday/types'
import { CATEGORY_LABELS as TEMPLATE_CATEGORY_LABELS, type TemplateCategory } from '../templates/types'

type Count = (args: Record<string, unknown>) => Promise<{ totalDocs: number }>

/** Published-item counts for every menu source, cached with the rest of the content and refreshed on publish. */
export const getNavData = cachedQuery('nav-data', async (): Promise<NavData> => {
  const p = await getClient()
  const count = (collection: string, where: Record<string, unknown>) =>
    (p.count as unknown as Count)({ collection, where }).then((r) => r.totalDocs).catch(() => 0)

  const [apps, walks, sheets, articles, tplDocs, tplWord, tplPpt, patches, topics, latest, guides, newestArticles, legal] = await Promise.all([
    p.find({ collection: 'apps', where: { and: [{ _status: { equals: 'published' } }, { status: { in: ['live', 'beta'] } }] }, limit: 1000, depth: 0, select: { slug: true } as never, draft: false } as never),
    p.find({ collection: 'walkthroughs', where: { status: { in: ['live', 'beta'] } }, limit: 1000, depth: 0, select: { category: true } as never } as never),
    count('cheat-sheets', { status: { equals: 'live' } }),
    count('articles', { _status: { equals: 'published' } }),
    p.find({ collection: 'templates', where: { and: [{ status: { equals: 'live' } }, { qaChecked: { equals: true } }] }, limit: 1000, depth: 0, select: { category: true } as never } as never).catch(() => ({ docs: [] })),
    count('templates', { and: [{ status: { equals: 'live' } }, { qaChecked: { equals: true } }, { format: { equals: 'word' } }] }),
    count('templates', { and: [{ status: { equals: 'live' } }, { qaChecked: { equals: true } }, { format: { equals: 'powerpoint' } }] }),
    count('patch-releases', { status: { equals: 'published' } }),
    getTopicsWithCounts(),
    p.find({ collection: 'patch-releases', where: { status: { equals: 'published' } }, sort: '-releaseDate', limit: 1, depth: 0, select: { slug: true } as never } as never).catch(() => ({ docs: [] })),
    // Setup guides (build chat 2) use a `status` select (planned | draft | published), not Payload drafts.
    count('guides', { status: { equals: 'published' } }),
    p.find({ collection: 'articles', where: { _status: { equals: 'published' } }, sort: '-publishedAt', limit: 5, depth: 0, select: { title: true, slug: true } as never, draft: false } as never).catch(() => ({ docs: [] })),
    // Legal and trust pages (build chat 2): their footer links appear once each page is published.
    p.find({ collection: 'legal-pages', where: { status: { equals: 'published' } }, limit: 10, depth: 0, select: { page: true } as never } as never).catch(() => ({ docs: [] })),
  ])
  const legalPublished = new Set((legal.docs as unknown as { page: string }[]).map((d) => d.page))

  const liveTools = (apps.docs as unknown as { slug: string }[]).map((d) => d.slug)
  const perCat = new Map<string, number>()
  for (const w of walks.docs as unknown as { category: string }[]) perCat.set(w.category, (perCat.get(w.category) ?? 0) + 1)
  const tplCats = (tplDocs.docs as unknown as { category: TemplateCategory }[]).map((d) => d.category)
  const tplAll = tplCats.length
  const latestSlug = (latest.docs as unknown as { slug: string }[])[0]?.slug

  const counts: Record<NavSource, number> = {
    apps: liveTools.length,
    walkthroughs: walks.docs.length,
    reference: hubCards().length,
    cheatSheets: sheets,
    articles,
    topics: topics.length,
    guides,
    templates: tplAll,
    templatesWord: tplWord,
    templatesPowerpoint: tplPpt,
    patchTuesday: patches,
    toolkit: 0,
    legalTerms: legalPublished.has('terms') ? 1 : 0,
    legalAccessibility: legalPublished.has('accessibility') ? 1 : 0,
    legalSecurity: legalPublished.has('security') ? 1 : 0,
    legalLicences: legalPublished.has('licences') ? 1 : 0,
  }
  return {
    counts,
    liveTools,
    categories: topics.filter((t) => t.apps > 0).map((t) => ({ slug: t.slug ?? '', name: t.name, icon: t.icon, count: t.apps })),
    walkthroughCategories: [...perCat.entries()]
      .filter(([key, n]) => categoryShown(key, n))
      .map(([key, n]) => ({ key, label: CATEGORY_LABELS[key as WalkthroughCategory] ?? key, count: n }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6),
    templateCategories: (Object.keys(TEMPLATE_CATEGORY_LABELS) as TemplateCategory[])
      .map((key) => ({ key, label: TEMPLATE_CATEGORY_LABELS[key], count: tplCats.filter((c) => c === key).length }))
      .filter((c) => c.count > 0),
    articleTopics: topics.filter((t) => t.articles > 0 && t.slug).sort((a, b) => b.articles - a.articles).map((t) => ({ slug: t.slug ?? '', name: t.name, count: t.articles })),
    latestArticles: (newestArticles.docs as unknown as { slug: string; title: string }[]).map((a) => ({ slug: a.slug, title: a.title })),
    latestPatch: latestSlug ? { slug: latestSlug, label: monthLabel(latestSlug) } : null,
  }
})

/** The navigation global merged over the code defaults. */
export const getNavConfig = cachedQuery('nav-config-v2', async (): Promise<NavConfig> => {
  const p = await getClient()
  const g = await p.findGlobal({ slug: 'navigation' as never, depth: 0 }).catch(() => null)
  return mergeNav(g as Parameters<typeof mergeNav>[0])
})
