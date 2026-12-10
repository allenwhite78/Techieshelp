import { countDownload } from '@/lib/itemStats'
import { isBot, isItemType } from '@/lib/engage'
import { itemIsPublic } from '@/lib/engageItems'
import { allow } from '@/lib/rateLimit'

export const dynamic = 'force-dynamic'

/**
 * Beacon for files built in the browser (tool exports, runbook .docx), which can't go through /dl/.
 * Body: { itemType, itemId, format }. Counted like /dl/: bots and more than 20 of the same file
 * from one connection in an hour aren't counted. Nothing personal is stored.
 */
export async function POST(req: Request) {
  const ok = new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } })
  if (isBot(req.headers.get('user-agent'))) return ok
  let body: Record<string, unknown>
  try {
    body = JSON.parse(await req.text()) as Record<string, unknown>
  } catch {
    return new Response(null, { status: 400 })
  }
  const { itemType, itemId } = body
  const format = String(body.format ?? '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12) || 'file'
  if (!isItemType(itemType) || typeof itemId !== 'string') return new Response(null, { status: 400 })
  if (!allow(req, `dl:${itemType}:${itemId}:${format}`, 20, 'hour')) return ok
  if (!(await itemIsPublic(itemType, itemId))) return new Response(null, { status: 404 })
  await countDownload(itemType, itemId, format)
  return ok
}
