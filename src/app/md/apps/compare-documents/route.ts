import { withAbout } from '@/apps/about'
import { absoluteUrl } from '@/lib/site'
import { markdownResponse } from '@/lib/twins'
import { DOCS_APP_PATH, docsLanding, docsLandingMarkdown } from '@/docstudio/landing'

/** Markdown twin of the Document Studio landing page 'compare' (served at its path + .md). */
export async function GET() {
  const l = docsLanding('compare')
  return markdownResponse(withAbout(docsLandingMarkdown(l, absoluteUrl(l.path), absoluteUrl(DOCS_APP_PATH)), 'studio:documents'), l.path)
}
