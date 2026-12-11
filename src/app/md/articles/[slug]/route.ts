import { getArticle } from '@/lib/data'
import { articleMarkdown, markdownResponse } from '@/lib/twins'
import { pinsFor } from '@/lib/articlePins'

export const dynamic = 'force-dynamic'

/** Markdown twin of /articles/<slug> (served at /articles/<slug>.md). Published articles only. */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const a = await getArticle(slug)
  return markdownResponse(a ? articleMarkdown(a, await pinsFor(a.id, a.title)) : null, `/articles/${slug}`)
}
