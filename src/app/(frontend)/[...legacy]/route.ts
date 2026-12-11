import { NextResponse, type NextRequest } from 'next/server'
import { getClient, getIntegrations } from '@/lib/data'
import { newsletterConfig } from '@/lib/newsletter'
import { siteUrl } from '@/lib/site'
import { getTopicList } from '@/lib/topicHubs'
import { classify, normalisePath } from '@/legacy/rules'
import { gonePageHtml } from '@/legacy/gonePage'

/**
 * Catch-all for any URL that doesn't match a page on the new site: mostly old techieshelp.com URLs
 * that still have inbound links. The rules are in `src/legacy/rules.ts`:
 *   1. Scanner probes (config files, other CMSs, secrets) → 404, not logged
 *   2. /feed → 301 to /feed.xml (old RSS readers)
 *   3. A matching entry in SEO → Redirects (the imported map, `npm run import:redirects`) → one 301/302.
 *      `/old-post/amp`, `/embed` and `/feed` follow `/old-post`'s entry.
 *   4. Everything else → 410 Gone with a small noindex page (search, topic hubs, main sections).
 * Steps 3 and 4 are logged in SEO → Legacy URL hits. Never redirect to the home page: Google treats
 * that as a soft 404 and the old page's links are wasted.
 */
export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const path = normalisePath(req.nextUrl.pathname)
  const action = classify(path)

  if (action.kind === 'junk') return new NextResponse('Not found', { status: 404, headers: { 'X-Robots-Tag': 'noindex' } })
  if (action.kind === 'feed') return NextResponse.redirect(new URL('/feed.xml', siteUrl), 301)
  if (action.kind === 'nullish') {
    // A script somewhere wrote "null" into a link. Log it so it shows up in Legacy URL hits, then 404.
    await logHit(path, req, '404 (null link bug)')
    return new NextResponse('Not found', { status: 404, headers: { 'X-Robots-Tag': 'noindex' } })
  }

  if (action.kind === 'lookup') {
    const to = await findRedirect(action.path)
    if (to) {
      await logHit(path, req, to.url)
      return NextResponse.redirect(new URL(to.url, siteUrl), to.status)
    }
  }

  await logHit(path, req, '410')
  let topics: { name: string; slug: string }[] = []
  let newsletter = false
  try {
    topics = (await getTopicList()).map((t) => ({ name: t.name, slug: t.slug ?? '' })).filter((t) => t.slug)
    newsletter = Boolean(newsletterConfig(await getIntegrations()))
  } catch {
    /* the page still works without the hub links */
  }
  return new NextResponse(gonePageHtml(path, topics, { newsletter }), {
    status: 410,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'X-Robots-Tag': 'noindex', 'Cache-Control': 'public, max-age=3600' },
  })
}

export const HEAD = GET

async function findRedirect(path: string): Promise<{ url: string; status: 301 | 302 } | null> {
  const payload = await getClient()
  const found = await payload.find({
    collection: 'redirects',
    where: { or: [{ from: { equals: path } }, { from: { equals: `${path}/` } }, { from: { equals: `${siteUrl}${path}` } }] },
    limit: 1,
    depth: 1,
    overrideAccess: true,
  })
  const r = found.docs[0]
  if (!r) return null
  let url = r.to?.url || ''
  const ref = r.to?.reference
  if (r.to?.type === 'reference' && ref && typeof ref.value === 'object' && ref.value) {
    url = `/${ref.relationTo}/${(ref.value as { slug?: string }).slug ?? ''}`
  }
  if (!url) return null
  return { url, status: r.type === '302' ? 302 : 301 }
}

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
