/**
 * Bring the cheat-sheets collection in line with src/cheatsheets. Safe to run any time:
 *   - creates a page for every sheet in the catalogue (planned ones too, listed as coming soon)
 *   - updates title, status, area and order from the code
 *   - fills related tools, articles and walkthroughs only where they're empty (admin edits win)
 *
 * On the server:  docker compose --profile seed run --rm techieshelp-seed npm run sync:cheatsheets
 */
import { getPayload } from 'payload'
import config from '@payload-config'
import { CHEATSHEETS } from '../cheatsheets/catalogue'
import { SHEETS } from '../cheatsheets'
import { audiencesForTools } from './audiences'

const payload = await getPayload({ config })
type Doc = { id: number; [k: string]: unknown }
const empty = (v: unknown) => v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0)

async function idsBySlug(collection: 'apps' | 'articles' | 'walkthroughs', slugs: string[] = []): Promise<number[]> {
  if (!slugs.length) return []
  const r = await payload.find({ collection, where: { slug: { in: slugs } }, limit: slugs.length, depth: 0 } as never)
  const bySlug = new Map((r.docs as unknown as (Doc & { slug: string })[]).map((d) => [d.slug, d.id]))
  return slugs.map((s) => bySlug.get(s)).filter((x): x is number => typeof x === 'number')
}

let created = 0
let updated = 0
for (const [i, c] of CHEATSHEETS.entries()) {
  const sheet = SHEETS[c.slug]
  const found = (await payload.find({ collection: 'cheat-sheets', where: { slug: { equals: c.slug } }, limit: 1, depth: 0 })).docs[0] as unknown as Doc | undefined
  const managed = { title: c.title, status: sheet ? c.status : 'planned', area: c.area, order: (i + 1) * 10 }
  const fill: Record<string, unknown> = {}
  if (sheet && (!found || empty(found.relatedApps))) fill.relatedApps = await idsBySlug('apps', sheet.tools)
  if (sheet && (!found || empty(found.relatedArticles))) fill.relatedArticles = await idsBySlug('articles', sheet.articles)
  if (sheet && (!found || empty(found.relatedWalkthroughs))) fill.relatedWalkthroughs = await idsBySlug('walkthroughs', sheet.walkthroughs)
  if (sheet && (!found || empty(found.audiences)) && audiencesForTools(sheet.tools).length) fill.audiences = audiencesForTools(sheet.tools)
  if (!found) {
    await payload.create({ collection: 'cheat-sheets', data: { slug: c.slug, ...managed, ...fill } as never })
    created++
  } else {
    await payload.update({ collection: 'cheat-sheets', id: found.id, data: { ...managed, ...fill } as never })
    updated++
  }
}
payload.logger.info(`[cheatsheets] done ✓  ${created} created, ${updated} updated`)
process.exit(0)
