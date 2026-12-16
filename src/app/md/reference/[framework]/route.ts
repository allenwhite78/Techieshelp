import { absoluteUrl } from '@/lib/site'
import { markdownResponse } from '@/lib/twins'
import { getFramework } from '@/reference/pages'
import { referenceMarkdown } from '@/reference/markdown'
import { getReference } from '@/reference/engine/registry'
import { dataMarkdown } from '@/reference/engine/markdown'

/** Markdown twin of /reference/<framework> (served at /reference/<framework>.md): hand-built pages and data references. */
export async function GET(_req: Request, { params }: { params: Promise<{ framework: string }> }) {
  const { framework } = await params
  const path = `/reference/${framework}`
  const f = getFramework(framework)
  if (f) return markdownResponse(referenceMarkdown(f, absoluteUrl(path)), path)
  const r = getReference(framework)
  return markdownResponse(r ? dataMarkdown(r) : null, path)
}
