import { sql } from '@payloadcms/db-postgres'
import { getClient } from '@/lib/data'

export const dynamic = 'force-dynamic'

/** Impression beacon (navigator.sendBeacon). */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id)
  if (Number.isInteger(id)) {
    const payload = await getClient()
    await payload.db.drizzle.execute(sql`update ads set impressions = coalesce(impressions, 0) + 1 where id = ${id}`)
  }
  return new Response(null, { status: 204 })
}
