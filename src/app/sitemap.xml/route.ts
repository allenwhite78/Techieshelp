import { SITEMAP_SECTIONS } from '@/lib/sitemap/sections'
import { indexXml } from '@/lib/sitemap/xml'

/** The sitemap index (Search Console week 1, B.4). The URL stays /sitemap.xml, so nothing that points here changes. */
export const dynamic = 'force-dynamic'

export function GET() {
  return new Response(indexXml(Object.keys(SITEMAP_SECTIONS)), {
    headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
  })
}
