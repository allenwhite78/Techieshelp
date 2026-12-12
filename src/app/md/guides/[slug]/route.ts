import { markdownResponse } from '@/lib/twins'
import { absoluteUrl } from '@/lib/site'
import { asGuideData, getGuide, getGuides, vendorsOf } from '@/guides/data'
import { reachableNextSteps, toPublicGuide } from '@/guides/public'
import { guideMarkdown } from '@/guides/markdown'

export const dynamic = 'force-dynamic'

/** Markdown twin of /guides/<slug> (served at /guides/<slug>.md). Published guides only, default values only. */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const g = await getGuide(slug)
  let md: string | null = null
  if (g && g.status === 'published') {
    const reachable = new Set((await getGuides({ includePlanned: true })).map((x) => x.slug))
    const pub = toPublicGuide(asGuideData(g))
    md = guideMarkdown({ ...pub, nextSteps: reachableNextSteps(pub.nextSteps, reachable) }, { url: absoluteUrl(`/guides/${slug}`), vendorNames: vendorsOf(g).map((v) => v.name) })
  }
  return markdownResponse(md, `/guides/${slug}`)
}
