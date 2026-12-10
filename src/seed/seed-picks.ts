/**
 * Applies the suggested starting Editor's picks (src/seed/editors-picks.ts) if there are none yet.
 * On the server:  docker compose --profile seed run --rm techieshelp-seed npm run seed:picks
 */
import { getPayload } from 'payload'
import config from '@payload-config'
import { INITIAL_PICKS } from './editors-picks'

const payload = await getPayload({ config })
const log = (m: string) => payload.logger.info(`[picks] ${m}`)
const collections = ['apps', 'articles', 'walkthroughs', 'templates', 'cheat-sheets'] as const

let existing = 0
for (const c of collections) existing += (await payload.count({ collection: c, where: { editorsPick: { equals: true } } } as never)).totalDocs
if (existing > 0) {
  log(`skipped: ${existing} Editor’s picks already set, so curation is left alone`)
  process.exit(0)
}
let set = 0
for (const [i, p] of INITIAL_PICKS.entries()) {
  const doc = (await payload.find({ collection: p.collection, where: { slug: { equals: p.slug } }, limit: 1, depth: 0 } as never)).docs[0] as { id: number } | undefined
  if (!doc) {
    log(`not found: ${p.collection}/${p.slug}`)
    continue
  }
  await payload.update({ collection: p.collection, id: doc.id, data: { editorsPick: true, editorsPickNote: p.note, editorsPickOrder: (i + 1) * 10 } as never, ...(p.collection === 'apps' || p.collection === 'articles' ? { draft: false } : {}) } as never)
  set++
}
log(`done ✓ ${set} Editor’s picks set`)
process.exit(0)
