import { countDownload } from '@/lib/itemStats'
import { isBot, isItemType } from '@/lib/engage'
import { downloadTarget, itemIsPublic } from '@/lib/engageItems'
import { allow } from '@/lib/rateLimit'

export const dynamic = 'force-dynamic'

type Params = { params: Promise<{ type: string; slug: string; file: string }> }

/**
 * Every published file download goes through here (engagement handoff §3): count it, then 302 to the file.
 * Not counted: HEAD requests, crawlers and link-preview fetchers, and more than 20 downloads of the same file from
 * the same connection in an hour (those are still served). Repeat downloads by a real person do count.
 */
async function handle(req: Request, { params }: Params, count: boolean) {
  const { type, slug, file } = await params
  if (!isItemType(type)) return new Response('Not found', { status: 404 })
  const target = downloadTarget(type, slug, file)
  if (!target || !(await itemIsPublic(type, slug))) return new Response('Not found', { status: 404 })
  if (count && !isBot(req.headers.get('user-agent')) && allow(req, `dl:${type}:${slug}:${file}`, 20, 'hour')) {
    try {
      await countDownload(type, slug, file)
    } catch {
      // Never let counting stop the download.
    }
  }
  return new Response(null, { status: 302, headers: { location: target, 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } })
}

export const GET = (req: Request, ctx: Params) => handle(req, ctx, true)
export const HEAD = (req: Request, ctx: Params) => handle(req, ctx, false)
