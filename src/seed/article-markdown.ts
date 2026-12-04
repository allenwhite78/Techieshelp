/** Parse a Markdown article with YAML front matter into the fields the Articles collection needs. Pure, so it can be tested. */
import { parse } from 'yaml'

type Named = { id: number; slug: string; name: string }
export type Parsed = {
  title: string; slug: string; excerpt: string; metaTitle: string; metaDescription: string; body: string
  categoryIds: number[]; tagIds: number[]; relatedApps: string[]; featured: boolean; keyTakeaways: string[]; warnings: string[]
}

/** Topic words that should land on an existing tag rather than be dropped. */
const TAG_SYNONYMS: Record<string, string> = {
  'conditional access': 'identity', 'microsoft entra': 'identity', 'entra id': 'identity', 'zero trust': 'identity', mfa: 'identity',
  'microsoft graph': 'microsoft-365', m365: 'microsoft-365', 'office 365': 'microsoft-365', 'active directory': 'active-directory',
  k8s: 'kubernetes', 'iac': 'terraform', 'dmarc': 'email-security', 'spf': 'email-security', 'phishing': 'email-security',
}
const norm = (s: string) => s.toLowerCase().trim()
const slugify = (s: string) => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const asList = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : typeof v === 'string' ? v.split(',').map((x) => x.trim()) : []).filter(Boolean)

export function parseArticle(md: string, ref: { categories: Named[]; tags: Named[]; apps: string[] }): Parsed {
  const warnings: string[] = []
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(md)
  if (!m) throw new Error('Missing --- front matter ---')
  const fm = (parse(m[1]) ?? {}) as Record<string, unknown>
  const title = String(fm.title ?? '').trim()
  if (!title) throw new Error('Front matter needs a title')
  const slug = String(fm.slug ?? slugify(title)).trim()
  let body = m[2].replace(/^\s*#\s+.+\r?\n+/, '') // the page shows the title as its h1
  body = body.replace(/\]\(https?:\/\/(?:www\.)?techieshelp\.com(\/[^)\s]*)?\)/g, (_x, p: string | undefined) => `](${p || '/'})`)

  const metaDescription = String(fm.meta_description ?? fm.excerpt ?? '').trim()
  const excerpt = String(fm.excerpt ?? fm.meta_description ?? '').trim()
  if (!excerpt) throw new Error('Front matter needs an excerpt or meta_description')
  if (metaDescription.length > 160) warnings.push(`meta description is ${metaDescription.length} characters; Google shows about 155`)
  const metaTitle = String(fm.meta_title ?? title).trim()
  const fullTitle = /techies help/i.test(metaTitle) ? metaTitle : `${metaTitle} | Techies Help`
  if (fullTitle.length > 60) warnings.push(`search title is ${fullTitle.length} characters; aim for 60 or fewer`)

  const categoryIds: number[] = []
  for (const c of asList(fm.categories ?? fm.category)) {
    const hit = ref.categories.find((x) => norm(x.name) === norm(c) || x.slug === slugify(c) || norm(x.name).startsWith(norm(c)))
    if (hit) categoryIds.push(hit.id)
    else warnings.push(`no category called “${c}”`)
  }
  const tagIds = new Set<number>()
  for (const t of asList(fm.tags)) {
    const key = TAG_SYNONYMS[norm(t)] ?? slugify(t)
    const hit = ref.tags.find((x) => x.slug === key || norm(x.name) === norm(t))
    if (hit) tagIds.add(hit.id)
    else warnings.push(`tag “${t}” doesn’t exist yet, left out (create it in the admin if you want it)`)
  }
  const relatedApps = asList(fm.related_apps)
  for (const a of relatedApps) if (!ref.apps.includes(a)) warnings.push(`no tool with slug “${a}”`)

  return {
    title, slug, excerpt, metaTitle: fullTitle, metaDescription, body,
    categoryIds, tagIds: [...tagIds], relatedApps, featured: fm.featured === true, keyTakeaways: asList(fm.key_takeaways), warnings,
  }
}
