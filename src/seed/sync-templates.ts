/**
 * Bring the templates collection in line with src/templates. Safe to run any time:
 *   - creates a page for every template in the catalogue (planned ones too, listed as coming soon)
 *   - updates title, status, format, category and order from the code
 *   - fills related tools, articles, walkthroughs and cheat sheets only where they're empty (admin edits win)
 *   - never touches "QA checked": that's the manual gate (the SEO guard in CI sets CI_MARK_TEMPLATES_QA=1 so it
 *     can audit the live pages; never set it on the server)
 *
 * On the server:  docker compose --profile seed run --rm techieshelp-seed npm run sync:templates
 */
import { getPayload } from 'payload'
import config from '@payload-config'
import { TEMPLATES } from '../templates/catalogue'
import { getTemplatePage } from '../templates/pages'

const payload = await getPayload({ config })
type Doc = { id: number; [k: string]: unknown }
const empty = (v: unknown) => v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0)

async function idsBySlug(collection: 'apps' | 'articles' | 'walkthroughs' | 'cheat-sheets', slugs: string[] = []): Promise<number[]> {
  if (!slugs.length) return []
  const r = await payload.find({ collection, where: { slug: { in: slugs } }, limit: slugs.length, depth: 0 } as never)
  const bySlug = new Map((r.docs as unknown as (Doc & { slug: string })[]).map((d) => [d.slug, d.id]))
  return slugs.map((s) => bySlug.get(s)).filter((x): x is number => typeof x === 'number')
}

let created = 0
let updated = 0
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
  if (!found) {
    await payload.create({ collection: 'templates', data: { slug: t.slug, ...managed, ...fill } as never })
    created++
  } else {
    await payload.update({ collection: 'templates', id: found.id, data: { ...managed, ...fill } as never })
    updated++
  }
}
payload.logger.info(`[templates] done ✓  ${created} created, ${updated} updated`)
process.exit(0)
