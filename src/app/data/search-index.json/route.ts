import { getSearchIndex } from '@/lib/searchIndexData'

export const dynamic = 'force-dynamic'

/** The ⌘K palette's search index, loaded only when the palette first opens (navigation handoff §4). */
export async function GET() {
  const items = await getSearchIndex()
  return new Response(JSON.stringify({ v: 1, items }), {
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=300, stale-while-revalidate=3600', 'x-robots-tag': 'noindex' },
  })
}
