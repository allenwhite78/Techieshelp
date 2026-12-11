import { getApp } from '@/lib/data'
import { getArticlesWhere } from '@/lib/taxonomy'
import { markdownResponse, toolMarkdown } from '@/lib/twins'

export const dynamic = 'force-dynamic'

/** Markdown twin of /apps/<slug> (served at /apps/<slug>.md). Live and beta tools only. */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const app = await getApp(slug)
  const ok = app && (app.status === 'live' || app.status === 'beta')
  const reading = ok ? await getArticlesWhere({ relatedApps: { contains: app.id } }, 2) : []
  return markdownResponse(ok ? toolMarkdown(app, reading) : null, `/apps/${slug}`)
}
