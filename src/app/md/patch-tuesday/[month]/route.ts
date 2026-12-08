import { getPatchRelease } from '@/lib/data'
import { absoluteUrl } from '@/lib/site'
import { markdownResponse } from '@/lib/twins'
import { releaseMarkdown } from '@/patch-tuesday/view'

export const dynamic = 'force-dynamic'

/** Markdown twin of /patch-tuesday/<yyyy-mmm> (served at /patch-tuesday/<yyyy-mmm>.md). */
export async function GET(_req: Request, { params }: { params: Promise<{ month: string }> }) {
  const { month } = await params
  const doc = await getPatchRelease(month)
  const path = `/patch-tuesday/${month}`
  return markdownResponse(doc ? releaseMarkdown(doc.data, absoluteUrl(path), doc.contentUpdatedAt ?? doc.updatedAt) : null, path)
}
