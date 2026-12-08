import { absoluteUrl } from '@/lib/site'
import { markdownResponse } from '@/lib/twins'
import { getFramework } from '@/reference/pages'
import { referenceMarkdown } from '@/reference/markdown'

/** Markdown twin of /reference/<framework> (served at /reference/<framework>.md). */
export async function GET(_req: Request, { params }: { params: Promise<{ framework: string }> }) {
  const { framework } = await params
  const f = getFramework(framework)
  const path = `/reference/${framework}`
  return markdownResponse(f ? referenceMarkdown(f, absoluteUrl(path)) : null, path)
}
