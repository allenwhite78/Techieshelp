import { markdownResponse } from '@/lib/twins'
import { absoluteUrl } from '@/lib/site'
import { asGuideData, getGuide, vendorsOf } from '@/guides/data'
import { toPublicGuide } from '@/guides/public'
import { guideMarkdown } from '@/guides/markdown'

export const dynamic = 'force-dynamic'

/** Markdown twin of /guides/<slug> (served at /guides/<slug>.md). Published guides only, default values only. */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const g = await getGuide(slug)
  const md = g && g.status === 'published' ? guideMarkdown(toPublicGuide(asGuideData(g)), { url: absoluteUrl(`/guides/${slug}`), vendorNames: vendorsOf(g).map((v) => v.name) }) : null
  return markdownResponse(md, `/guides/${slug}`)
}
