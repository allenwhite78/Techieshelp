import 'server-only'
import { getTemplates } from '@/lib/data'
import type { Template } from '@/payload-types'
import { getCatalogueEntry } from './catalogue'
import { getTemplatePage } from './pages'
import { getManifest } from './files'
import type { CatalogueEntry } from './types'

/** Templates that are Live, QA checked, have page copy and have built files: the ones listed anywhere public. */
export async function getPublicTemplates(): Promise<{ doc: Template; entry: CatalogueEntry; inShort: string }[]> {
  const docs = await getTemplates()
  return docs.flatMap((doc) => {
    const entry = getCatalogueEntry(doc.slug)
    const page = getTemplatePage(doc.slug)
    return entry && page && getManifest(doc.slug) ? [{ doc, entry, inShort: page.inShort }] : []
  })
}
