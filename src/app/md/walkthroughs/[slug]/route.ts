import { getWalkthrough } from '@/lib/data'
import { markdownResponse, walkthroughMarkdown } from '@/lib/twins'

export const dynamic = 'force-dynamic'

/** Markdown twin of /walkthroughs/<slug> (served at /walkthroughs/<slug>.md). Built walkthroughs only. */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const w = await getWalkthrough(slug)
  return markdownResponse(w && w.status !== 'planned' ? walkthroughMarkdown(w) : null, `/walkthroughs/${slug}`)
}
