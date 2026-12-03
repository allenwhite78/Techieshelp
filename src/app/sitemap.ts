import type { MetadataRoute } from 'next'
import { getApps, getArticles, getCategories } from '@/lib/data'
import { absoluteUrl } from '@/lib/site'

export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [apps, articles, cats] = await Promise.all([getApps(), getArticles({ limit: 5000 }), getCategories()])
  const now = new Date()
  return [
    { url: absoluteUrl('/'), lastModified: now, changeFrequency: 'daily', priority: 1 },
    { url: absoluteUrl('/apps'), lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: absoluteUrl('/articles'), lastModified: now, changeFrequency: 'daily', priority: 0.8 },
    { url: absoluteUrl('/vision'), changeFrequency: 'monthly', priority: 0.6 },
    { url: absoluteUrl('/about'), changeFrequency: 'monthly', priority: 0.6 },
    { url: absoluteUrl('/advertise'), changeFrequency: 'monthly', priority: 0.4 },
    ...apps.map((a) => ({ url: absoluteUrl(`/apps/${a.slug}`), lastModified: new Date(a.updatedAt), changeFrequency: 'weekly' as const, priority: a.status === 'live' ? 0.9 : 0.5 })),
    ...articles.docs.map((a) => ({ url: absoluteUrl(`/articles/${a.slug}`), lastModified: new Date(a.updatedAt), changeFrequency: 'monthly' as const, priority: 0.7 })),
    ...cats.map((c) => ({ url: absoluteUrl(`/topics/${c.slug}`), changeFrequency: 'weekly' as const, priority: 0.5 })),
  ]
}
