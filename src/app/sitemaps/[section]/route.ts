import { SITEMAP_SECTIONS } from '@/lib/sitemap/sections'
import { urlsetXml } from '@/lib/sitemap/xml'

/** One section of the sitemap: /sitemaps/tools.xml, /sitemaps/guides.xml and so on (listed in /sitemap.xml). */
export const dynamic = 'force-dynamic'

export async function GET(_req: Request, { params }: { params: Promise<{ section: string }> }) {
  const name = (await params).section.replace(/\.xml$/, '')
  const build = Object.hasOwn(SITEMAP_SECTIONS, name) ? SITEMAP_SECTIONS[name] : undefined
  if (!build || !(await params).section.endsWith('.xml')) return new Response('Not found', { status: 404 })
  return new Response(urlsetXml(await build()), {
    headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
  })
}
