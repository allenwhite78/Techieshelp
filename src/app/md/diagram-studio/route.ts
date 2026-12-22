import { withAbout } from '@/apps/about'
import { absoluteUrl } from '@/lib/site'
import { markdownResponse } from '@/lib/twins'
import { getNotations } from '@/lib/data'
import { landingContent, landingMarkdown } from '@/studio/landing'

export const dynamic = 'force-dynamic'

/** Markdown twin of /diagram-studio (served at /diagram-studio.md). */
export async function GET() {
  const n = await getNotations()
  const c = landingContent({ c4: true, archimate: n.archimate, archimate4: n.archimate4, aws: n.aws, azure: n.azure })
  return markdownResponse(withAbout(landingMarkdown(c, absoluteUrl('/diagram-studio'), absoluteUrl('/studio')), 'studio:diagram'), '/diagram-studio')
}
