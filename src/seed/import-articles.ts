/**
 * Imports the tool articles in src/seed/articles/*.md into the CMS. Safe to re-run:
 *   - creates any article whose slug doesn't exist yet, published, with the SEO tab filled in
 *   - links each article to its tool (relatedApps), so it shows on that tool's page
 *   - takes categories and tags from the tool in roadmap.ts
 *   - skips articles that already exist, so edits made in the admin win,
 *     unless ARTICLES_UPDATE=1 (every article) or ARTICLES_UPDATE=slug-a,slug-b (just those)
 *   - ARTICLES_FIELDS=inShort,meta limits those updates to the listed fields (any of inShort, keyTakeaways,
 *     faqs, meta, excerpt, title, content, audiences), so a content pass can refresh them without touching the rest
 *   - fills "Who it's for" (audiences) from the article's tool wherever it's empty
 *   - ARTICLES_DRAFT=1 creates new articles as drafts instead of publishing them
 *
 * Run sync:tools first if the tools aren't in the CMS yet.
 * On the server:  docker compose --profile seed run --rm techieshelp-seed npm run import:articles
 */
import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { getPayload } from 'payload'
import { parse as parseYaml } from 'yaml'
import config from '@payload-config'
import { TOOLS } from './roadmap'
import { markdownToLexical } from './markdown'
import { toolAudiences } from './audiences'

type FrontMatter = {
  title: string
  slug: string
  excerpt: string
  inShort?: string
  relatedApp: string
  seoTitle: string
  metaDescription: string
  keyTakeaways?: string[]
  faqs?: { question: string; answer: string }[]
  /** Explainer articles (Diagram Studio handoff §11): panels per H2 and numbered sources. */
  layout?: 'standard' | 'explainer'
  citations?: { title: string; url: string; publisher?: string }[]
}
type Doc = { id: number; [k: string]: unknown }

const payload = await getPayload({ config })
const log = (m: string) => payload.logger.info(`[articles] ${m}`)
const updateEnv = (process.env.ARTICLES_UPDATE ?? '').trim()
const shouldUpdate = (slug: string) => updateEnv === '1' || updateEnv.split(',').map((x) => x.trim()).includes(slug)
const asDraft = process.env.ARTICLES_DRAFT === '1'
const UPDATABLE = ['inShort', 'keyTakeaways', 'faqs', 'meta', 'excerpt', 'title', 'content', 'audiences', 'layout', 'citations']
const fieldsEnv = (process.env.ARTICLES_FIELDS ?? '').split(',').map((x) => x.trim()).filter(Boolean)
const badField = fieldsEnv.find((f) => !UPDATABLE.includes(f))
if (badField) throw new Error(`ARTICLES_FIELDS: "${badField}" isn't one of ${UPDATABLE.join(', ')}`)

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'articles')
const files = readdirSync(dir).filter((f) => f.endsWith('.md')).sort()

async function idMap(collection: 'apps' | 'categories' | 'tags'): Promise<Record<string, number>> {
  const r = await payload.find({ collection, limit: 1000, depth: 0, draft: true, pagination: false } as never)
  return Object.fromEntries((r.docs as unknown as { id: number; slug: string }[]).map((d) => [d.slug, d.id]))
}
const apps = await idMap('apps')
const cats = await idMap('categories')
const tags = await idMap('tags')

const authors = await payload.find({ collection: 'authors', limit: 1, depth: 0, sort: 'createdAt' })
const author = authors.docs[0] as unknown as Doc | undefined
if (!author) {
  log('No author found. Run the seed first (npm run seed), then try again.')
  process.exit(1)
}

let created = 0, updated = 0, skipped = 0
const now = Date.now()
for (const [i, file] of files.entries()) {
  const raw = readFileSync(path.join(dir, file), 'utf8')
  const m = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(raw)
  if (!m) {
    log(`skipped ${file}: no front matter`)
    continue
  }
  const fm = parseYaml(m[1]) as FrontMatter
  const tool = TOOLS.find((t) => t.slug === fm.relatedApp)
  const appId = apps[fm.relatedApp]
  if (!tool || appId === undefined) {
    log(`skipped ${fm.slug}: tool "${fm.relatedApp}" isn't in the CMS (run sync:tools)`)
    skipped++
    continue
  }

  const data = {
    title: fm.title,
    slug: fm.slug,
    excerpt: fm.excerpt,
    inShort: fm.inShort ?? '',
    keyTakeaways: (fm.keyTakeaways ?? []).map((point) => ({ point })),
    content: markdownToLexical(m[2], (slug) => apps[slug], { adBreakBeforeH2: 3 }),
    faqs: fm.faqs ?? [],
    layout: fm.layout ?? 'standard',
    citations: fm.citations ?? [],
    meta: { title: fm.seoTitle, description: fm.metaDescription },
    author: author.id,
    categories: tool.categories.map((c) => cats[c]).filter((x) => x !== undefined),
    tags: tool.tags.map((t) => tags[t]).filter((x) => x !== undefined),
    relatedApps: [appId],
    audiences: toolAudiences(fm.relatedApp),
  }

  const existing = (await payload.find({ collection: 'articles', where: { slug: { equals: fm.slug } }, limit: 1, depth: 0, draft: true } as never)).docs[0] as unknown as Doc | undefined
  if (existing) {
    if (!shouldUpdate(fm.slug)) {
      // Who it's for is new: fill it on existing articles without touching anything else.
      const ex = existing as { audiences?: string[] | null }
      if ((!ex.audiences || ex.audiences.length === 0) && data.audiences.length) {
        await payload.update({ collection: 'articles', id: existing.id, data: { audiences: data.audiences } as never, draft: false } as never)
        updated++
        log(`updated ${fm.slug} (audiences)`)
      } else skipped++
      continue
    }
    const patch: Record<string, unknown> = fieldsEnv.length ? Object.fromEntries(fieldsEnv.map((f) => [f, (data as Record<string, unknown>)[f]])) : { ...data }
    // Keep anything else in the SEO group (such as the image) when refreshing the title and description.
    if (patch.meta) patch.meta = { ...((existing.meta as Record<string, unknown> | undefined) ?? {}), ...(patch.meta as Record<string, unknown>) }
    await payload.update({ collection: 'articles', id: existing.id, data: patch as never, draft: false } as never)
    updated++
    log(`updated ${fm.slug}${fieldsEnv.length ? ` (${fieldsEnv.join(', ')})` : ''}`)
    continue
  }
  await payload.create({
    collection: 'articles',
    data: {
      ...data,
      _status: asDraft ? 'draft' : 'published',
      // A minute apart, so the articles list has a stable order
      ...(asDraft ? {} : { publishedAt: new Date(now - i * 60_000).toISOString() }),
    } as never,
    draft: asDraft,
  } as never)
  created++
  log(`created ${fm.slug}${asDraft ? ' (draft)' : ''}`)
}

log(`done ✓  ${created} created, ${updated} updated, ${skipped} skipped (already there or no tool)`)
process.exit(0)
