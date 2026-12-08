import { getPatchReleaseList } from '@/lib/data'
import { absoluteUrl } from '@/lib/site'

export const dynamic = 'force-dynamic'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** RSS for Patch Tuesday only: one item per month, updated when the bot finds changes. */
export async function GET() {
  const list = await getPatchReleaseList()
  const items = list
    .slice(0, 24)
    .map((r) => {
      const url = absoluteUrl(`/patch-tuesday/${r.slug}`)
      return `<item><title>${esc(r.title)}</title><link>${url}</link><guid isPermaLink="true">${url}</guid><pubDate>${new Date(`${r.releaseDate.slice(0, 10)}T18:00:00Z`).toUTCString()}</pubDate><category>Patch Tuesday</category><description>${esc(r.inShort)}</description></item>`
    })
    .join('')
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>Patch Tuesday · Techies Help</title><link>${absoluteUrl('/patch-tuesday')}</link><description>Microsoft's monthly security updates: what to patch first, how to install them and known issues.</description><language>en-gb</language><atom:link href="${absoluteUrl('/patch-tuesday/feed.xml')}" rel="self" type="application/rss+xml"/>${items}</channel></rss>`
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8', 'Cache-Control': 'public, max-age=900' } })
}
