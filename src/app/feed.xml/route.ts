import { getArticles, getCheatSheets, getPatchReleaseList, getSettings, getWalkthroughs } from '@/lib/data'
import { getSheet } from '@/cheatsheets'
import { getPublicTemplates } from '@/templates/public'
import { absoluteUrl, siteUrl } from '@/lib/site'
import { guideFeedEntries } from '@/guides/sitemap'

export const dynamic = 'force-dynamic'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export async function GET() {
  const [s, res, walks, patches, sheetDocs] = await Promise.all([getSettings(), getArticles({ limit: 30 }), getWalkthroughs(), getPatchReleaseList(), getCheatSheets()])
  const templates = await getPublicTemplates()
  const guides = await guideFeedEntries()
  // Articles and walkthroughs together, newest first.
  const entries = [
    ...res.docs.map((a) => ({ title: a.title, url: absoluteUrl(`/articles/${a.slug}`), date: a.publishedAt ?? a.createdAt, text: a.excerpt, cat: 'Article' })),
    ...patches.slice(0, 6).map((r) => ({ title: r.title, url: absoluteUrl(`/patch-tuesday/${r.slug}`), date: `${r.releaseDate.slice(0, 10)}T18:00:00Z`, text: r.inShort, cat: 'Patch Tuesday' })),
    ...sheetDocs.filter((c) => getSheet(c.slug)).map((c) => ({ title: `Cheat sheet: ${c.title}`, url: absoluteUrl(`/cheat-sheets/${c.slug}`), date: c.createdAt, text: getSheet(c.slug)!.summary, cat: 'Cheat sheet' })),
    ...templates.map(({ doc, entry }) => ({ title: `Template: ${entry.title}`, url: absoluteUrl(`/templates/${entry.slug}`), date: doc.createdAt, text: doc.summary || entry.summary, cat: 'Template' })),
    ...guides,
    ...walks.map((w) => ({ title: `Walkthrough: ${w.title}`, url: absoluteUrl(`/walkthroughs/${w.slug}`), date: w.createdAt, text: w.summary ?? '', cat: 'Walkthrough' })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 40)
  const items = entries
    .map((e) => `<item><title>${esc(e.title)}</title><link>${e.url}</link><guid isPermaLink="true">${e.url}</guid><pubDate>${new Date(e.date).toUTCString()}</pubDate><category>${e.cat}</category><description>${esc(e.text)}</description></item>`)
    .join('')
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${esc(s.siteName)}</title><link>${siteUrl}</link><description>${esc(s.description ?? '')}</description><language>en-gb</language><atom:link href="${absoluteUrl('/feed.xml')}" rel="self" type="application/rss+xml"/>${items}</channel></rss>`
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8', 'Cache-Control': 'public, max-age=900' } })
}
