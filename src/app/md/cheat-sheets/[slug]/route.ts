import { getCheatSheet } from '@/lib/data'
import { contentDate } from '@/lib/contentDate'
import { absoluteUrl } from '@/lib/site'
import { markdownResponse } from '@/lib/twins'
import { getSheet } from '@/cheatsheets'
import { sheetMarkdown } from '@/cheatsheets/markdown'

export const dynamic = 'force-dynamic'

/** Markdown twin of /cheat-sheets/<slug> (served at /cheat-sheets/<slug>.md). Live sheets only. */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const doc = await getCheatSheet(slug)
  const sheet = getSheet(slug)
  const path = `/cheat-sheets/${slug}`
  return markdownResponse(doc && sheet && doc.status === 'live' ? sheetMarkdown(sheet, absoluteUrl(path), contentDate(doc)) : null, path)
}
