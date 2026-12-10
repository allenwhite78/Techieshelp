import { headers } from 'next/headers'
import { getClient } from '../lib/data'
import { isEditor } from '../access'
import type { LegalPage } from '../payload-types'
import type { LegalPageKey } from './pages'

/**
 * A legal page for this request: the published version for everyone, or the draft for a signed-in editor (so Chalks
 * can preview the wording before the operator details are in). null when there's nothing this visitor may see.
 */
export async function getLegalPage(page: LegalPageKey): Promise<{ doc: LegalPage; preview: boolean } | null> {
  const payload = await getClient()
  let editor = false
  try {
    const { user } = await payload.auth({ headers: await headers() })
    editor = isEditor(user as { role?: string } | null)
  } catch { /* not signed in */ }
  const r = await payload.find({
    collection: 'legal-pages',
    where: editor ? { page: { equals: page } } : { and: [{ page: { equals: page } }, { status: { equals: 'published' } }] },
    limit: 1,
    depth: 0,
    overrideAccess: editor,
  })
  const doc = r.docs[0] as LegalPage | undefined
  return doc ? { doc, preview: doc.status !== 'published' } : null
}

/** Which legal pages are published, for the footer. */
export async function publishedLegalPages(): Promise<Set<LegalPageKey>> {
  const payload = await getClient()
  const r = await payload.find({ collection: 'legal-pages', where: { status: { equals: 'published' } }, limit: 10, depth: 0, select: { page: true } })
  return new Set(r.docs.map((d) => (d as { page: LegalPageKey }).page))
}
