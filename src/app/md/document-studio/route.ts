import { absoluteUrl } from '@/lib/site'
import { markdownResponse } from '@/lib/twins'
import { DOCS_APP_PATH, docsLanding, docsLandingMarkdown } from '@/docstudio/landing'

/** Markdown twin of the Document Studio landing page 'studio' (served at its path + .md). */
export async function GET() {
  const l = docsLanding('studio')
  return markdownResponse(docsLandingMarkdown(l, absoluteUrl(l.path), absoluteUrl(DOCS_APP_PATH)), l.path)
}
