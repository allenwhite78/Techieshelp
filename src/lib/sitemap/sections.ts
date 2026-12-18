import { LIFECYCLE_PAGES } from '@/itcal/lifecycle'
import { monthRange } from '@/itcal/month'
import { showStudiosMenu, studioById } from '@/studio/platform/studios'
import { DOCS_LANDINGS } from '@/docstudio/landing'
import type { MetadataRoute } from 'next'
import { contentDate } from '@/lib/contentDate'
import { getApps, getArticles, getCheatSheets, getPatchReleaseList, getWalkthroughs } from '@/lib/data'
import { getSheet } from '@/cheatsheets'
import { getPublicTemplates } from '@/templates/public'
import { FRAMEWORKS } from '@/reference/pages'
import { publishedReferences } from '@/reference/engine/registry'
import { getTagsWithCounts, getTopicsWithCounts } from '@/lib/taxonomy'
import { absoluteUrl } from '@/lib/site'
import { MCP_RELEASED } from '@/mcp/meta'
import { guideSitemap } from '@/guides/sitemap'
import { getHallOfFame } from '@/lib/hallOfFameData'
import { getForAudience } from '@/lib/shelves'
import { getTopicCounts } from '@/lib/topicHubs'
import { MIN_INDEXABLE, ROLES } from '@/lib/roles'
import { reviewSlug, reviewState, reviewYears } from '@/patch-tuesday/trends'

type Entries = MetadataRoute.Sitemap

/**
 * The sitemap, split by section (Search Console week 1, B.4) so Search Console reports coverage per area.
 * /sitemap.xml is the index; each section is /sitemaps/<name>.xml. Each section loads only its own data.
 */
export const SITEMAP_SECTIONS: Record<string, () => Promise<Entries>> = {
  pages: async () => {
    const [patches, hallOfFame] = await Promise.all([getPatchReleaseList(), getHallOfFame()])
    const now = new Date()
    return [
      { url: absoluteUrl('/'), lastModified: now, changeFrequency: 'daily', priority: 1 },
      { url: absoluteUrl('/apps'), lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
      { url: absoluteUrl('/articles'), lastModified: now, changeFrequency: 'daily', priority: 0.8 },
      { url: absoluteUrl('/walkthroughs'), lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
      { url: absoluteUrl('/patch-tuesday'), lastModified: patches[0] ? new Date(patches[0].contentUpdatedAt ?? patches[0].updatedAt) : now, changeFrequency: 'daily', priority: 0.8 },
      { url: absoluteUrl('/cheat-sheets'), lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
      { url: absoluteUrl('/templates'), lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
      { url: absoluteUrl('/diagram-studio'), changeFrequency: 'weekly', priority: 0.9 },
      { url: absoluteUrl('/studio'), changeFrequency: 'weekly', priority: 0.8 },
      ...(showStudiosMenu() ? [{ url: absoluteUrl('/studios'), changeFrequency: 'weekly' as const, priority: 0.8 }] : []),
      // Cloud Cost Explorer's landing page is listed once the studio is live (it's noindex until then).
      ...(studioById('cloud-costs')?.status === 'live' ? [{ url: absoluteUrl('/apps/cloud-cost-explorer'), changeFrequency: 'weekly' as const, priority: 0.9 }] : []),
      // Document Studio's landing pages, likewise once the studio is live.
      ...(studioById('documents')?.status === 'live' ? DOCS_LANDINGS.map((l) => ({ url: absoluteUrl(l.path), changeFrequency: 'weekly' as const, priority: l.id === 'studio' ? 0.9 : 0.8 })) : []),
      // IT Calendar release 3: the monthly page (and the archive up to this month), and the product lifecycle pages.
      { url: absoluteUrl('/this-month-in-it'), lastModified: now, changeFrequency: 'daily' as const, priority: 0.7 },
      ...monthRange(now.toISOString().slice(0, 10)).filter((m) => m < now.toISOString().slice(0, 7)).map((m) => ({ url: absoluteUrl(`/this-month-in-it/${m}`), changeFrequency: 'monthly' as const, priority: 0.4 })),
      { url: absoluteUrl('/end-of-support'), lastModified: now, changeFrequency: 'weekly' as const, priority: 0.7 },
      ...LIFECYCLE_PAGES.map((p) => ({ url: absoluteUrl(`/end-of-support/${p.slug}`), lastModified: now, changeFrequency: 'weekly' as const, priority: 0.6 })),
      { url: absoluteUrl('/patch-tuesday/about'), changeFrequency: 'monthly', priority: 0.4 },
      { url: absoluteUrl('/vision'), changeFrequency: 'monthly', priority: 0.6 },
      ...(MCP_RELEASED ? [{ url: absoluteUrl('/mcp'), changeFrequency: 'monthly' as const, priority: 0.6 }] : []),
      { url: absoluteUrl('/about'), changeFrequency: 'monthly', priority: 0.6 },
      { url: absoluteUrl('/advertise'), changeFrequency: 'monthly', priority: 0.4 },
      { url: absoluteUrl('/roadmap'), lastModified: now, changeFrequency: 'weekly', priority: 0.6 },
      // Domain Health Hall of Fame: only once it lists a domain (empty, it's noindex).
      ...(hallOfFame.length ? [{ url: absoluteUrl('/domain-health/hall-of-fame'), lastModified: now, changeFrequency: 'weekly' as const, priority: 0.5 }] : []),
    ]
  },
  tools: async () =>
    (await getApps())
      .filter((a) => a.status === 'live' || a.status === 'beta')
      .map((a) => ({ url: absoluteUrl(`/apps/${a.slug}`), lastModified: new Date(contentDate(a)), changeFrequency: 'weekly' as const, priority: a.status === 'live' ? 0.9 : 0.5 })),
  articles: async () =>
    (await getArticles({ limit: 5000 })).docs.map((a) => ({ url: absoluteUrl(`/articles/${a.slug}`), lastModified: new Date(contentDate(a)), changeFrequency: 'monthly' as const, priority: 0.7 })),
  guides: () => guideSitemap(),
  walkthroughs: async () =>
    (await getWalkthroughs()).map((w) => ({ url: absoluteUrl(`/walkthroughs/${w.slug}`), lastModified: new Date(contentDate(w)), changeFrequency: 'monthly' as const, priority: w.status === 'live' ? 0.8 : 0.5 })),
  'cheat-sheets': async () =>
    (await getCheatSheets()).filter((c) => getSheet(c.slug)).map((c) => ({ url: absoluteUrl(`/cheat-sheets/${c.slug}`), lastModified: new Date(contentDate(c)), changeFrequency: 'monthly' as const, priority: 0.8 })),
  templates: async () =>
    (await getPublicTemplates()).map(({ doc }) => ({ url: absoluteUrl(`/templates/${doc.slug}`), lastModified: new Date(contentDate(doc)), changeFrequency: 'monthly' as const, priority: 0.8 })),
  reference: async () => [
    { url: absoluteUrl('/reference'), changeFrequency: 'monthly', priority: 0.7 },
    ...FRAMEWORKS.map((f) => ({ url: absoluteUrl(`/reference/${f.id}`), lastModified: new Date(f.updated), changeFrequency: 'monthly' as const, priority: 0.8 })),
    ...publishedReferences().map((r) => ({ url: absoluteUrl(`/reference/${r.id}`), lastModified: new Date(r.updated), changeFrequency: 'monthly' as const, priority: 0.8 })),
  ],
  'patch-tuesday': async () => {
    const patches = await getPatchReleaseList()
    return [
      ...patches.map((r, i) => ({ url: absoluteUrl(`/patch-tuesday/${r.slug}`), lastModified: new Date(r.contentUpdatedAt ?? r.updatedAt), changeFrequency: (i === 0 ? 'daily' : 'monthly') as 'daily' | 'monthly', priority: i === 0 ? 0.9 : 0.6 })),
      ...reviewYears(patches)
        .filter((y) => reviewState(patches, y).indexable)
        .map((y) => {
          const last = patches.find((r) => r.slug.startsWith(`${y}-`))!
          return { url: absoluteUrl(`/patch-tuesday/${reviewSlug(y)}`), lastModified: new Date(last.contentUpdatedAt ?? last.updatedAt), changeFrequency: 'monthly' as const, priority: 0.7 }
        }),
    ]
  },
  hubs: async () => {
    const [cats, tags, topicCounts] = await Promise.all([getTopicsWithCounts(), getTagsWithCounts(), getTopicCounts()])
    // Topic and role hubs that are indexable (enough items), as the pages themselves decide.
    const topicHubs = topicCounts.filter((h) => h.total >= MIN_INDEXABLE)
    const roleHubs = (await Promise.all(ROLES.map(async (r) => ((await getForAudience(r.audience)).sections.reduce((n, x) => n + x.total, 0) >= MIN_INDEXABLE ? r.slug : null)))).filter((x): x is string => Boolean(x))
    const now = new Date()
    return [
      { url: absoluteUrl('/topics'), lastModified: now, changeFrequency: 'weekly', priority: 0.7 },
      { url: absoluteUrl('/tags'), lastModified: now, changeFrequency: 'weekly', priority: 0.4 },
      ...cats.map((c) => ({ url: absoluteUrl(`/topics/${c.slug}`), changeFrequency: 'weekly' as const, priority: 0.7 })),
      ...topicHubs.map((h) => ({ url: absoluteUrl(`/topics/${h.slug}`), changeFrequency: 'weekly' as const, priority: 0.6 })),
      { url: absoluteUrl('/for'), changeFrequency: 'monthly' as const, priority: 0.5 },
      ...roleHubs.map((r) => ({ url: absoluteUrl(`/for/${r}`), changeFrequency: 'weekly' as const, priority: 0.6 })),
      // Only tag pages with 2+ items (thinner ones are noindex).
      ...tags.filter((t) => t.apps + t.articles >= 2).map((t) => ({ url: absoluteUrl(`/tags/${t.slug}`), changeFrequency: 'weekly' as const, priority: 0.4 })),
    ]
  },
}
