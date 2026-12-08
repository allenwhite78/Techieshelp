import { getTemplate, isPublicTemplate } from '@/lib/data'
import { contentDate } from '@/lib/contentDate'
import { absoluteUrl, siteUrl } from '@/lib/site'
import { markdownResponse } from '@/lib/twins'
import { getCatalogueEntry, getTemplatePage } from '@/templates'
import { getManifest } from '@/templates/files'
import { templateMarkdown } from '@/templates/markdown'

export const dynamic = 'force-dynamic'

/** Markdown twin of /templates/<slug> (served at /templates/<slug>.md). Public templates only. */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const [doc, entry, page, manifest] = [await getTemplate(slug), getCatalogueEntry(slug), getTemplatePage(slug), getManifest(slug)]
  const path = `/templates/${slug}`
  const ok = doc && entry && page && manifest && isPublicTemplate(doc)
  return markdownResponse(ok ? templateMarkdown(entry, page, manifest, absoluteUrl(path), contentDate(doc), siteUrl) : null, path)
}
