import { NextResponse, type NextRequest } from 'next/server'
import { getClient } from '@/lib/data'
import { siteUrl } from '@/lib/site'

/**
 * Catch-all for any URL that doesn't match a page on the new site — mostly old techieshelp.com URLs
 * that still have inbound links. Order:
 *   1. A matching entry in SEO → Redirects (301/302 to a specific new page)
 *   2. Obvious bot/junk probes (wp-login.php, .env…) → 404
 *   3. Everything else → 301 to the homepage, and the hit is logged in SEO → Legacy URL hits
 */
const JUNK = /(\.(php|asp|aspx|env|git|sql|bak|zip|ini|log)$)|(^\/(wp-|xmlrpc|cgi-bin|\.well-known\/(?!security)))|(\/\.)/i

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const path = decodeURIComponent(req.nextUrl.pathname).replace(/\/+$/, '') || '/'
  const payload = await getClient()

  const found = await payload.find({
    collection: 'redirects',
    where: { or: [{ from: { equals: path } }, { from: { equals: `${path}/` } }, { from: { equals: `${siteUrl}${path}` } }] },
    limit: 1,
    depth: 1,
    overrideAccess: true,
  })
  const r = found.docs[0]
  if (r) {
    let to = r.to?.url || '/'
    const ref = r.to?.reference
    if (r.to?.type === 'reference' && ref && typeof ref.value === 'object' && ref.value) {
      to = `/${ref.relationTo}/${(ref.value as { slug?: string }).slug ?? ''}`
    }
    await logHit(path, req, to)
    return NextResponse.redirect(new URL(to, siteUrl), r.type === '302' ? 302 : 301)
  }

  if (JUNK.test(path)) return new NextResponse('Not found', { status: 404 })

  await logHit(path, req, '/')
  return NextResponse.redirect(new URL('/', siteUrl), 301)
}

export const HEAD = GET

async function logHit(path: string, req: NextRequest, to: string) {
  try {
    const payload = await getClient()
    const existing = await payload.find({ collection: 'legacy-hits', where: { path: { equals: path } }, limit: 1, overrideAccess: true })
    const data = {
      lastSeen: new Date().toISOString(),
      lastReferrer: req.headers.get('referer')?.slice(0, 500) || req.headers.get('user-agent')?.slice(0, 120) || '',
      redirectedTo: to,
    }
    if (existing.docs[0]) {
      await payload.update({
        collection: 'legacy-hits',
        id: existing.docs[0].id,
        data: { ...data, hits: (existing.docs[0].hits ?? 0) + 1 },
        overrideAccess: true,
      })
    } else {
      await payload.create({ collection: 'legacy-hits', data: { path: path.slice(0, 500), hits: 1, ...data }, overrideAccess: true })
    }
  } catch (e) {
    console.error('legacy hit log failed', e)
  }
}
