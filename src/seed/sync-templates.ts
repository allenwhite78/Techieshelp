/**
 * Bring the templates collection in line with src/templates. Safe to run any time:
 *   - creates a page for every template in the catalogue (planned ones too, listed as coming soon)
 *   - updates title, status, format, category and order from the code
 *   - fills related tools, articles, walkthroughs and cheat sheets only where they're empty (admin edits win)
 *   - never touches "QA checked": that's the manual gate (the SEO guard in CI sets CI_MARK_TEMPLATES_QA=1 so it
 *     can audit the live pages; never set it on the server)
 *
 * `npm run approve:templates` is the same sync plus two extras, for when the owner has reviewed the files and wants to
 * skip ticking each one by hand:
 *   - ticks "QA checked" on every live template that has a page (planned ones stay unticked, so a template that goes
 *     live later still waits for its own check) and adds a dated QA note
 *   - adds any related tool, article, walkthrough or cheat sheet from the code that's missing, keeping the ones added
 *     in the admin
 *
 * On the server:  docker compose --profile seed run --rm techieshelp-seed npm run sync:templates
 *                 docker compose --profile seed run --rm techieshelp-seed npm run approve:templates
 */
import { getPayload } from 'payload'
import config from '@payload-config'
import { TEMPLATES } from '../templates/catalogue'
import { getTemplatePage } from '../templates/pages'
import { audiencesForTools } from './audiences'

const payload = await getPayload({ config })
type Doc = { id: number; [k: string]: unknown }
const empty = (v: unknown) => v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0)

async function idsBySlug(collection: 'apps' | 'articles' | 'walkthroughs' | 'cheat-sheets', slugs: string[] = []): Promise<number[]> {
  if (!slugs.length) return []
  const r = await payload.find({ collection, where: { slug: { in: slugs } }, limit: slugs.length, depth: 0 } as never)
  const bySlug = new Map((r.docs as unknown as (Doc & { slug: string })[]).map((d) => [d.slug, d.id]))
  return slugs.map((s) => bySlug.get(s)).filter((x): x is number => typeof x === 'number')
}

const approve = process.argv.includes('--approve')
const idsOf = (v: unknown): number[] =>
  Array.isArray(v) ? v.map((x) => (typeof x === 'object' && x ? (x as Doc).id : x)).filter((x): x is number => typeof x === 'number') : []
const union = (a: number[], b: number[]) => [...new Set([...a, ...b])]
const today = new Date().toISOString().slice(0, 10)

let created = 0
let updated = 0
let approved = 0
for (const [i, t] of TEMPLATES.entries()) {
  const page = getTemplatePage(t.slug)
  const found = (await payload.find({ collection: 'templates', where: { slug: { equals: t.slug } }, limit: 1, depth: 0 })).docs[0] as unknown as Doc | undefined
  const managed: Record<string, unknown> = { title: t.title, status: page ? t.status : 'planned', format: t.format, category: t.category, order: (i + 1) * 10 }
  if (process.env.CI_MARK_TEMPLATES_QA === '1' && process.env.CI === 'true') managed.qaChecked = Boolean(page && t.status === 'live')
  const fill: Record<string, unknown> = {}
  if (page && (!found || empty(found.relatedApps))) fill.relatedApps = await idsBySlug('apps', page.tools)
  if (page && (!found || empty(found.relatedArticles))) fill.relatedArticles = await idsBySlug('articles', page.articles)
  if (page && (!found || empty(found.relatedWalkthroughs))) fill.relatedWalkthroughs = await idsBySlug('walkthroughs', page.walkthroughs)
  if (page && (!found || empty(found.relatedCheatSheets))) fill.relatedCheatSheets = await idsBySlug('cheat-sheets', page.cheatsheets)
  if (page && (!found || empty(found.audiences)) && audiencesForTools(page.tools).length) fill.audiences = audiencesForTools(page.tools)
  if (approve && page && found) {
    fill.relatedApps = union(idsOf(found.relatedApps), await idsBySlug('apps', page.tools))
    fill.relatedArticles = union(idsOf(found.relatedArticles), await idsBySlug('articles', page.articles))
    fill.relatedWalkthroughs = union(idsOf(found.relatedWalkthroughs), await idsBySlug('walkthroughs', page.walkthroughs))
    fill.relatedCheatSheets = union(idsOf(found.relatedCheatSheets), await idsBySlug('cheat-sheets', page.cheatsheets))
  }
  if (approve && page && t.status === 'live' && !found?.qaChecked) {
    managed.qaChecked = true
    const note = `Approved in bulk on ${today} after the owner reviewed the files.`
    managed.qaNotes = found?.qaNotes ? `${found.qaNotes}\n${note}` : note
    approved++
  }
  if (!found) {
    await payload.create({ collection: 'templates', data: { slug: t.slug, ...managed, ...fill } as never })
    created++
  } else {
    await payload.update({ collection: 'templates', id: found.id, data: { ...managed, ...fill } as never })
    updated++
  }
}
payload.logger.info(`[templates] done ✓  ${created} created, ${updated} updated${approve ? `, ${approved} QA approved` : ''}`)
process.exit(0)
