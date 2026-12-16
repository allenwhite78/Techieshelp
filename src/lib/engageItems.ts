import 'server-only'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { COLLECTION_OF, type ItemType } from './engage'
import { getClient } from './data'
import { getManifest } from '../templates/files'
import { hubCards } from '../reference/engine/registry'

const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,100}$/

/** The hand-built reference pages and every published data reference. */
const REFERENCE = new Set(hubCards().map((c) => c.id))

/** True when the item exists and the public can see it (published, not planned). */
export async function itemIsPublic(type: ItemType, slug: string): Promise<boolean> {
  if (!SLUG_RE.test(slug)) return false
  if (type === 'reference') return REFERENCE.has(slug)
  const collection = COLLECTION_OF[type]
  if (!collection) return false
  const payload = await getClient()
  const r = await payload.find({ collection: collection as never, where: { slug: { equals: slug } }, limit: 1, depth: 0, overrideAccess: false, select: { status: true, qaChecked: true } as never })
  const doc = r.docs[0] as { status?: string; qaChecked?: boolean } | undefined
  if (!doc) return false
  if (type === 'template' && !doc.qaChecked) return false
  return doc.status === undefined || ['live', 'beta', 'published'].includes(doc.status)
}

/**
 * Where /dl/<type>/<slug>/<file> sends the browser, or null if the file isn't one we publish.
 * Only files that exist are counted, so a mistyped link can't inflate a count.
 */
export function downloadTarget(type: ItemType, slug: string, file: string): string | null {
  if (!SLUG_RE.test(slug) || !/^[a-z0-9][a-z0-9._-]{0,120}$/i.test(file) || file.includes('..')) return null
  if (type === 'template') {
    const m = getManifest(slug)
    const files = [...(m?.files ?? []).map((f) => f.file), m?.pdf].filter(Boolean) as string[]
    return files.includes(file) ? `/templates/${slug}/${file}` : null
  }
  if (type === 'cheat-sheet') {
    if (file !== `${slug}.pdf` && file !== `${slug}-letter.pdf`) return null
    return existsSync(join(process.cwd(), 'public', 'cheat-sheets', 'pdf', file)) ? `/cheat-sheets/pdf/${file}` : null
  }
  if (type === 'patch-release') {
    if (!/^\d{4}-[a-z]{3}$/.test(slug)) return null
    return file === `${slug}.csv` || file === `${slug}.json` ? `/patch-tuesday/${file}` : null
  }
  return null
}
