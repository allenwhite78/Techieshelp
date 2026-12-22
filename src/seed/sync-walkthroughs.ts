/**
 * Bring the walkthroughs collection in line with src/walkthroughs (catalogue + scenes). Safe to run any time:
 *   - creates a page for every walkthrough in the catalogue (planned ones too, listed as coming soon)
 *   - updates status, category, notation, scene and order from the code
 *   - fills title, summary, intro, In short, key points, FAQs and related links only where they're empty (admin edits win)
 *
 * On the server:  docker compose --profile seed run --rm techieshelp-seed npm run sync:walkthroughs
 *
 * WALKTHROUGHS_ADD_TOOLS=1 also adds tools that the code lists for a walkthrough but its related tools don't have
 * yet (it never removes one). Use it once after a PR adds tool links to walkthroughs that already had some.
 *   docker compose --profile seed run --rm -e WALKTHROUGHS_ADD_TOOLS=1 techieshelp-seed npm run sync:walkthroughs
 *
 * SYNC_FORCE_CONTENT=slug-a,slug-b replaces In short, key points and FAQs for those walkthroughs with the code's
 * version. Use it after a PR corrects them. It overwrites admin edits to those three fields.
 */
import { getPayload } from 'payload'
import config from '@payload-config'
import { WALKTHROUGHS } from '../walkthroughs/catalogue'
import { SCENES } from '../walkthroughs/scenes'
import { CONTENT } from '../walkthroughs/content'
import { audiencesForTools } from './audiences'

const payload = await getPayload({ config })
const log = (m: string) => payload.logger.info(`[walkthroughs] ${m}`)
type Doc = { id: number; [k: string]: unknown }
const empty = (v: unknown) => v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0)

async function idsBySlug(collection: 'apps' | 'articles' | 'walkthroughs', slugs: string[] = []): Promise<number[]> {
  if (!slugs.length) return []
  const r = await payload.find({ collection, where: { slug: { in: slugs } }, limit: slugs.length, depth: 0, draft: false } as never)
  return (r.docs as unknown as Doc[]).map((d) => d.id)
}

let created = 0, updated = 0, toolLinks = 0
const ADD_TOOLS = process.env.WALKTHROUGHS_ADD_TOOLS === '1'
const FORCE = new Set((process.env.SYNC_FORCE_CONTENT ?? '').split(',').map((s) => s.trim()).filter(Boolean))
const unknownForced = [...FORCE].filter((s) => !CONTENT[s])
if (unknownForced.length) log(`SYNC_FORCE_CONTENT: no walkthrough content for ${unknownForced.join(', ')}`)
const QUIET_KEYS = new Set(['category', 'order', 'relatedApps'])
const idOf = (v: unknown) => (typeof v === 'object' && v !== null ? (v as Doc).id : (v as number))
// Pass 1: every page exists. Pass 2: links between walkthroughs (they need each other's ids).
for (const pass of [1, 2]) {
  for (const [i, w] of WALKTHROUGHS.entries()) {
    const scene = SCENES[w.slug]
    const found = (await payload.find({ collection: 'walkthroughs', where: { slug: { equals: w.slug } }, limit: 1, depth: 0 })).docs[0] as unknown as Doc | undefined
    if (pass === 1) {
      const managed = { status: w.status, category: w.category, notation: w.notation, sceneSlug: w.slug, order: (i + 1) * 10 }
      const fill: Record<string, unknown> = {}
      if (!found || empty(found.title)) fill.title = scene?.title ?? w.title
      if (!found || empty(found.summary)) fill.summary = scene?.summary ?? ''
      if (!found || empty(found.intro)) fill.intro = w.intro ?? ''
      const c = CONTENT[w.slug]
      const force = FORCE.has(w.slug)
      if (c && (!found || force || empty(found.inShort))) fill.inShort = c.inShort
      if (c && (!found || force || empty(found.keyPoints))) fill.keyPoints = c.keyPoints.map((point) => ({ point }))
      if (c && (!found || force || empty(found.faqs))) fill.faqs = c.faqs
      if (!found || empty(found.relatedApps)) fill.relatedApps = await idsBySlug('apps', scene?.related.tools)
      else if (ADD_TOOLS && scene?.related.tools?.length) {
        const have = (found.relatedApps as unknown[]).map(idOf)
        const missing = (await idsBySlug('apps', scene.related.tools)).filter((id) => !have.includes(id))
        if (missing.length) { fill.relatedApps = [...have, ...missing]; toolLinks += missing.length }
      }
      if (!found || empty(found.relatedArticles)) fill.relatedArticles = await idsBySlug('articles', scene?.related.articles)
      if (!found || empty(found.relatedCheatSheets)) fill.relatedCheatSheets = scene?.related.cheatSheets ?? []
      // Who it's for: from the tools it relates to, where empty (admin choices win)
      if ((!found || empty(found.audiences)) && audiencesForTools(scene?.related.tools).length) fill.audiences = audiencesForTools(scene?.related.tools)
      if (!found) { await payload.create({ collection: 'walkthroughs', data: { slug: w.slug, ...managed, ...fill } as never }); created++ }
      else {
        const data: Record<string, unknown> = { ...managed, ...fill }
        // Re-filing (category), re-ordering and added tool links aren't content changes: keep the "Updated" date.
        const norm = (v: unknown) => JSON.stringify(Array.isArray(v) ? v.map(idOf) : v ?? null)
        const changed = Object.keys(data).filter((k) => norm(found[k]) !== norm(data[k]))
        const quiet = changed.length > 0 && changed.every((k) => QUIET_KEYS.has(k))
        await payload.update({ collection: 'walkthroughs', id: found.id, data: data as never, ...(quiet ? { context: { keepContentDate: true } } : {}) } as never)
        updated++
      }
    } else if (found && scene?.related.walkthroughs?.length && empty(found.relatedWalkthroughs)) {
      await payload.update({ collection: 'walkthroughs', id: found.id, data: { relatedWalkthroughs: await idsBySlug('walkthroughs', scene.related.walkthroughs) } as never })
    }
  }
}
log(`done ✓  ${created} created, ${updated} updated${ADD_TOOLS ? `, ${toolLinks} tool links added` : ''}`)
process.exit(0)
