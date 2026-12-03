import { sql } from '@payloadcms/db-postgres'
import { NextResponse } from 'next/server'
import { getClient } from '@/lib/data'
import { siteUrl } from '@/lib/site'
import type { Sponsor } from '@/payload-types'

export const dynamic = 'force-dynamic'

/** Counts a click and forwards to the sponsor with UTM tags. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id)
  if (!Number.isInteger(id)) return NextResponse.redirect(new URL('/', siteUrl))
  const payload = await getClient()
  const ad = await payload.findByID({ collection: 'ads', id, depth: 1, overrideAccess: true, disableErrors: true })
  const sponsor = ad?.direct?.sponsor && typeof ad.direct.sponsor === 'object' ? (ad.direct.sponsor as Sponsor) : null
  const dest = ad?.direct?.url || sponsor?.url
  if (!ad || !dest) return NextResponse.redirect(new URL('/', siteUrl))
  await payload.db.drizzle.execute(sql`update ads set clicks = coalesce(clicks, 0) + 1 where id = ${id}`)
  const url = new URL(dest)
  if (!url.searchParams.has('utm_source')) {
    url.searchParams.set('utm_source', 'techieshelp')
    url.searchParams.set('utm_medium', 'sponsorship')
    url.searchParams.set('utm_campaign', ad.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'))
  }
  return NextResponse.redirect(url, 302)
}
