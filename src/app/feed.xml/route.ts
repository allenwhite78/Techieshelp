import { getArticles, getSettings } from '@/lib/data'
import { absoluteUrl, siteUrl } from '@/lib/site'

export const dynamic = 'force-dynamic'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export async function GET() {
  const [s, res] = await Promise.all([getSettings(), getArticles({ limit: 30 })])
  const items = res.docs
    .map((a) => {
      const url = absoluteUrl(`/articles/${a.slug}`)
      return `<item><title>${esc(a.title)}</title><link>${url}</link><guid isPermaLink="true">${url}</guid><pubDate>${new Date(a.publishedAt ?? a.createdAt).toUTCString()}</pubDate><description>${esc(a.excerpt)}</description></item>`
    })
    .join('')
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${esc(s.siteName)}</title><link>${siteUrl}</link><description>${esc(s.description ?? '')}</description><language>en-gb</language><atom:link href="${absoluteUrl('/feed.xml')}" rel="self" type="application/rss+xml"/>${items}</channel></rss>`
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8', 'Cache-Control': 'public, max-age=900' } })
}
