/**
 * Publish Markdown articles from content/articles/*.md.
 *
 * Front matter: title, slug, excerpt, meta_title, meta_description, category, tags, related_apps, featured, key_takeaways.
 * The leading "# Title" line is dropped (the page renders the title). Links to techieshelp.com become site-relative.
 * Existing articles (same slug) are left alone, so edits made in the admin win, unless IMPORT_FORCE=1 or IMPORT_FORCE=<slug>.
 *
 * On the server:  docker compose --profile seed run --rm techieshelp-seed npm run import:articles
 */
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { getPayload } from 'payload'
import config from '@payload-config'
import { convertMarkdownToLexical, editorConfigFactory } from '@payloadcms/richtext-lexical'
import { parseArticle } from './article-markdown'

const payload = await getPayload({ config })
const log = (m: string) => payload.logger.info(`[articles] ${m}`)
const force = (process.env.IMPORT_FORCE ?? '').trim()
const forced = (slug: string) => force === '1' || force.split(',').map((x) => x.trim()).includes(slug)
const dir = path.resolve(process.cwd(), 'content/articles')

const editorConfig = await editorConfigFactory.fromField({
  field: (payload.collections.articles.config.fields as unknown[]).flatMap(function walk(f: unknown): unknown[] {
    const x = f as { name?: string; type?: string; tabs?: { fields: unknown[] }[]; fields?: unknown[] }
    if (x.name === 'content' && x.type === 'richText') return [x]
    return [...(x.tabs ?? []).flatMap((t) => t.fields.flatMap(walk)), ...(x.fields ?? []).flatMap(walk)]
  })[0] as never,
})

const all = <T,>(collection: 'categories' | 'tags' | 'apps' | 'authors') => payload.find({ collection, limit: 500, depth: 0 }).then((r) => r.docs as unknown as T[])
const [cats, tags, apps, authors] = await Promise.all([
  all<{ id: number; slug: string; name: string }>('categories'),
  all<{ id: number; slug: string; name: string }>('tags'),
  all<{ id: number; slug: string }>('apps'),
  all<{ id: number }>('authors'),
])
if (!authors.length) throw new Error('Create an author in the admin first.')

let created = 0, updated = 0, skipped = 0
for (const file of readdirSync(dir).filter((f) => f.endsWith('.md')).sort()) {
  const a = parseArticle(readFileSync(path.join(dir, file), 'utf8'), {
    categories: cats, tags, apps: apps.map((x) => x.slug),
  })
  for (const w of a.warnings) log(`${file}: ${w}`)
  const existing = (await payload.find({ collection: 'articles', where: { slug: { equals: a.slug } }, limit: 1, depth: 0, draft: true })).docs[0] as { id: number } | undefined
  if (existing && !forced(a.slug)) { skipped++; log(`exists, skipped: ${a.slug} (IMPORT_FORCE=${a.slug} to overwrite)`); continue }

  const data = {
    title: a.title,
    slug: a.slug,
    excerpt: a.excerpt,
    content: convertMarkdownToLexical({ editorConfig, markdown: a.body }),
    keyTakeaways: a.keyTakeaways.map((point) => ({ point })),
    categories: a.categoryIds,
    tags: a.tagIds,
    relatedApps: apps.filter((x) => a.relatedApps.includes(x.slug)).map((x) => x.id),
    featured: a.featured,
    meta: { title: a.metaTitle, description: a.metaDescription },
    _status: 'published',
  }
  if (existing) {
    await payload.update({ collection: 'articles', id: existing.id, data: data as never })
    updated++
    log(`updated: ${a.slug}`)
  } else {
    await payload.create({ collection: 'articles', data: { ...data, author: authors[0].id } as never })
    created++
    log(`created: /articles/${a.slug}`)
  }
}
log(`done ✓ ${created} created, ${updated} updated, ${skipped} skipped`)
process.exit(0)
