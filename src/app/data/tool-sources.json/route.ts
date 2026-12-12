import { getApps } from '@/lib/data'
import { absoluteUrl } from '@/lib/site'
import { TOOL_SOURCES, isoMonth } from '@/apps/sources-index'

export const dynamic = 'force-dynamic'

/**
 * Every live or beta tool that shows a "last checked" date: the date (ISO month and as shown), its official
 * sources, and the page. Read by the site-wide freshness job (stale dates, dead source links). No user data.
 */
export async function GET() {
  const apps = await getApps()
  const tools = apps
    .filter((a) => a.slug && a.component && TOOL_SOURCES[a.component])
    .map((a) => {
      const t = TOOL_SOURCES[a.component!]!
      return { slug: a.slug!, url: absoluteUrl(`/apps/${a.slug}`), lastChecked: isoMonth(t.lastChecked), lastCheckedText: t.lastChecked, sources: t.sources.map((s) => ({ label: s.label, url: s.url })) }
    })
    .sort((x, y) => x.slug.localeCompare(y.slug))
  return new Response(JSON.stringify({ v: 1, generated: new Date().toISOString(), tools }, null, 2), {
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=3600', 'x-robots-tag': 'noindex' },
  })
}
