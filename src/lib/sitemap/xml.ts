import type { MetadataRoute } from 'next'
import { absoluteUrl } from '@/lib/site'

type Entries = MetadataRoute.Sitemap

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')
const iso = (d: string | Date | undefined) => (d ? new Date(d).toISOString() : null)

/** A <urlset> for one section. Duplicate URLs (a topic that's both a category and a hub) are listed once. */
export function urlsetXml(entries: Entries): string {
  const seen = new Set<string>()
  const rows = entries
    .filter((e) => (seen.has(e.url) ? false : (seen.add(e.url), true)))
    .map((e) => {
      const lm = iso(e.lastModified)
      return `<url><loc>${esc(e.url)}</loc>${lm ? `<lastmod>${lm}</lastmod>` : ''}${e.changeFrequency ? `<changefreq>${e.changeFrequency}</changefreq>` : ''}${e.priority != null ? `<priority>${e.priority}</priority>` : ''}</url>`
    })
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.join('\n')}\n</urlset>\n`
}

export function indexXml(names: string[]): string {
  const rows = names.map((n) => `<sitemap><loc>${esc(absoluteUrl(`/sitemaps/${n}.xml`))}</loc></sitemap>`)
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.join('\n')}\n</sitemapindex>\n`
}
