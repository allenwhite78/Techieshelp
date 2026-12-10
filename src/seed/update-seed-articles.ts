/**
 * The two launch articles are created by the seed (src/seed/index.ts) rather than from Markdown, so the
 * article import can't refresh them. This fills in their "In short", SEO description and title and,
 * for "Techies Help is back", a third FAQ. Only those fields are written; safe to run more than once.
 *
 * On the server:  docker compose --profile seed run --rm techieshelp-seed npm run update:seed-articles
 */
import { getPayload } from 'payload'
import config from '@payload-config'
import { SEED_ARTICLE_COPY } from './seed-article-copy'

const payload = await getPayload({ config })
const log = (m: string) => payload.logger.info(`[seed-articles] ${m}`)

for (const [slug, copy] of Object.entries(SEED_ARTICLE_COPY)) {
  const found = (await payload.find({ collection: 'articles', where: { slug: { equals: slug } }, limit: 1, depth: 0, draft: true } as never)).docs[0] as unknown as
    | { id: number; meta?: Record<string, unknown>; faqs?: { question: string; answer: string }[] }
    | undefined
  if (!found) {
    log(`skipped ${slug}: not found`)
    continue
  }
  const faqs = found.faqs ?? []
  const extra = (copy.extraFaqs ?? []).filter((f) => !faqs.some((x) => x.question === f.question))
  await payload.update({
    collection: 'articles',
    id: found.id,
    data: {
      inShort: copy.inShort,
      meta: { ...(found.meta ?? {}), ...copy.meta },
      ...(extra.length ? { faqs: [...faqs.map(({ question, answer }) => ({ question, answer })), ...extra] } : {}),
    } as never,
    draft: false,
  } as never)
  log(`updated ${slug}${extra.length ? ` (+${extra.length} FAQ)` : ''}`)
}
process.exit(0)
