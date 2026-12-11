import { contentDate } from '@/lib/contentDate'
import type { MetadataRoute } from 'next'
import { getApps, getArticles, getCheatSheets, getPatchReleaseList, getWalkthroughs } from '@/lib/data'
import { getSheet } from '@/cheatsheets'
import { getPublicTemplates } from '@/templates/public'
import { FRAMEWORKS } from '@/reference/pages'
import { getTagsWithCounts, getTopicsWithCounts } from '@/lib/taxonomy'
import { absoluteUrl } from '@/lib/site'
import { MCP_RELEASED } from '@/mcp/meta'
import { guideSitemap } from '@/guides/sitemap'
import { getHallOfFame } from '@/lib/hallOfFameData'
import { getForAudience } from '@/lib/shelves'
import { getTopicCounts } from '@/lib/topicHubs'
import { MIN_INDEXABLE, ROLES } from '@/lib/roles'
import { reviewSlug, reviewState, reviewYears } from '@/patch-tuesday/trends'

export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [apps, articles, cats, tags, walkthroughs, patches, sheets] = await Promise.all([getApps(), getArticles({ limit: 5000 }), getTopicsWithCounts(), getTagsWithCounts(), getWalkthroughs(), getPatchReleaseList(), getCheatSheets()])
  const templates = await getPublicTemplates()
  const hallOfFame = await getHallOfFame()
  const guides = await guideSitemap()
  // Role hubs that are indexable (enough items), as the page itself decides.
  const topicHubs = (await getTopicCounts()).filter((h) => h.total >= MIN_INDEXABLE)
  const roleHubs = (await Promise.all(ROLES.map(async (r) => ((await getForAudience(r.audience)).sections.reduce((n, x) => n + x.total, 0) >= MIN_INDEXABLE ? r.slug : null)))).filter((x): x is string => Boolean(x))
  const now = new Date()
  return [
    { url: absoluteUrl('/'), lastModified: now, changeFrequency: 'daily', priority: 1 },
    { url: absoluteUrl('/apps'), lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: absoluteUrl('/articles'), lastModified: now, changeFrequency: 'daily', priority: 0.8 },
    { url: absoluteUrl('/walkthroughs'), lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    { url: absoluteUrl('/patch-tuesday'), lastModified: patches[0] ? new Date(patches[0].contentUpdatedAt ?? patches[0].updatedAt) : now, changeFrequency: 'daily', priority: 0.8 },
    { url: absoluteUrl('/cheat-sheets'), lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    { url: absoluteUrl('/templates'), lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    { url: absoluteUrl('/reference'), changeFrequency: 'monthly', priority: 0.7 },
    { url: absoluteUrl('/diagram-studio'), changeFrequency: 'weekly', priority: 0.9 },
    { url: absoluteUrl('/studio'), changeFrequency: 'weekly', priority: 0.8 },
    ...FRAMEWORKS.map((f) => ({ url: absoluteUrl(`/reference/${f.id}`), lastModified: new Date(f.updated), changeFrequency: 'monthly' as const, priority: 0.8 })),
    { url: absoluteUrl('/patch-tuesday/about'), changeFrequency: 'monthly', priority: 0.4 },
    { url: absoluteUrl('/topics'), lastModified: now, changeFrequency: 'weekly', priority: 0.7 },
    { url: absoluteUrl('/tags'), lastModified: now, changeFrequency: 'weekly', priority: 0.4 },
    { url: absoluteUrl('/vision'), changeFrequency: 'monthly', priority: 0.6 },
    ...(MCP_RELEASED ? [{ url: absoluteUrl('/mcp'), changeFrequency: 'monthly' as const, priority: 0.6 }] : []),
    { url: absoluteUrl('/about'), changeFrequency: 'monthly', priority: 0.6 },
    { url: absoluteUrl('/advertise'), changeFrequency: 'monthly', priority: 0.4 },
    { url: absoluteUrl('/roadmap'), lastModified: now, changeFrequency: 'weekly', priority: 0.6 },
    // Domain Health Hall of Fame: only once it lists a domain (empty, it's noindex).
    ...(hallOfFame.length ? [{ url: absoluteUrl('/domain-health/hall-of-fame'), lastModified: now, changeFrequency: 'weekly' as const, priority: 0.5 }] : []),
    ...apps.filter((a) => a.status === 'live' || a.status === 'beta').map((a) => ({ url: absoluteUrl(`/apps/${a.slug}`), lastModified: new Date(contentDate(a)), changeFrequency: 'weekly' as const, priority: a.status === 'live' ? 0.9 : 0.5 })),
    ...walkthroughs.map((w) => ({ url: absoluteUrl(`/walkthroughs/${w.slug}`), lastModified: new Date(contentDate(w)), changeFrequency: 'monthly' as const, priority: w.status === 'live' ? 0.8 : 0.5 })),
    ...sheets.filter((c) => getSheet(c.slug)).map((c) => ({ url: absoluteUrl(`/cheat-sheets/${c.slug}`), lastModified: new Date(contentDate(c)), changeFrequency: 'monthly' as const, priority: 0.8 })),
    ...templates.map(({ doc }) => ({ url: absoluteUrl(`/templates/${doc.slug}`), lastModified: new Date(contentDate(doc)), changeFrequency: 'monthly' as const, priority: 0.8 })),
    ...patches.map((r, i) => ({ url: absoluteUrl(`/patch-tuesday/${r.slug}`), lastModified: new Date(r.contentUpdatedAt ?? r.updatedAt), changeFrequency: (i === 0 ? 'daily' : 'monthly') as 'daily' | 'monthly', priority: i === 0 ? 0.9 : 0.6 })),
    ...reviewYears(patches)
      .filter((y) => reviewState(patches, y).indexable)
      .map((y) => {
        const last = patches.find((r) => r.slug.startsWith(`${y}-`))!
        return { url: absoluteUrl(`/patch-tuesday/${reviewSlug(y)}`), lastModified: new Date(last.contentUpdatedAt ?? last.updatedAt), changeFrequency: 'monthly' as const, priority: 0.7 }
      }),
    ...guides,
    ...articles.docs.map((a) => ({ url: absoluteUrl(`/articles/${a.slug}`), lastModified: new Date(contentDate(a)), changeFrequency: 'monthly' as const, priority: 0.7 })),
    ...cats.map((c) => ({ url: absoluteUrl(`/topics/${c.slug}`), changeFrequency: 'weekly' as const, priority: 0.7 })),
    ...topicHubs.map((h) => ({ url: absoluteUrl(`/topics/${h.slug}`), changeFrequency: 'weekly' as const, priority: 0.6 })),
    { url: absoluteUrl('/for'), changeFrequency: 'monthly' as const, priority: 0.5 },
    ...roleHubs.map((r) => ({ url: absoluteUrl(`/for/${r}`), changeFrequency: 'weekly' as const, priority: 0.6 })),
    // only tag pages with 2+ items (thinner ones are noindex)
    ...tags.filter((t) => t.apps + t.articles >= 2).map((t) => ({ url: absoluteUrl(`/tags/${t.slug}`), changeFrequency: 'weekly' as const, priority: 0.4 })),
  ]
}
