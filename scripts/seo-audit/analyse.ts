/**
 * SEO and AI-readiness checks for one rendered page (claude/seo-schema-standard.md, retrofit handoff §2).
 * Pure: HTML in, findings out. The audit runner (scripts/seo-audit/run.ts) and the CI guard both use it.
 * Regex-based on purpose: it only reads our own server-rendered HTML, and keeps the audit dependency-free.
 */

export type PageType =
  | 'home' | 'tool' | 'article' | 'walkthrough' | 'patch-month' | 'cheat-sheet' | 'template' | 'reference' | 'guide' | 'index' | 'topic' | 'tag' | 'static' | 'search' | 'embed'

export type Level = 'hard' | 'soft'
export type Finding = { rule: string; level: Level; detail: string }

export type PageReport = {
  path: string
  type: PageType
  /** True when the URL should be indexable (it is in the sitemap). */
  indexable: boolean
  status: number
  title: string
  description: string
  h1Count: number
  canonical: string | null
  noindex: boolean
  ogImage: boolean
  ldTypes: string[]
  ldValid: boolean
  dateModified: boolean
  inShort: string | null
  faqCount: number
  faqMarkedUp: boolean
  headings: number
  headingsWithId: number
  internalLinks: number
  updatedVisible: boolean
  markdownAlternate: boolean
  entityIssues: string[]
  findings: Finding[]
}

/** Content page types that must carry an "In short" block and a Markdown twin. */
export const CONTENT_TYPES: PageType[] = ['tool', 'article', 'walkthrough', 'patch-month', 'cheat-sheet', 'template', 'reference', 'guide']

export function pageTypeOf(path: string): PageType {
  const p = path.split(/[?#]/)[0].replace(/\/$/, '') || '/'
  if (p === '/') return 'home'
  if (p.startsWith('/embed/')) return 'embed'
  if (p === '/search') return 'search'
  if (p === '/apps' || p === '/articles' || p === '/walkthroughs' || p === '/topics' || p === '/tags' || p === '/patch-tuesday' || p === '/cheat-sheets' || p === '/templates' || p === '/reference' || p === '/guides' || p === '/guides/vendors' || p.startsWith('/guides/vendor/')) return 'index'
  if (p.startsWith('/reference/')) return 'reference'
  if (p.startsWith('/cheat-sheets/')) return 'cheat-sheet'
  if (p.startsWith('/templates/')) return 'template'
  if (/^\/patch-tuesday\/\d{4}-[a-z]{3}$/.test(p)) return 'patch-month'
  if (p.startsWith('/apps/')) return 'tool'
  if (p.startsWith('/articles/')) return 'article'
  if (p.startsWith('/walkthroughs/')) return 'walkthrough'
  if (p.startsWith('/guides/')) return 'guide'
  if (p.startsWith('/topics/')) return 'topic'
  if (p.startsWith('/tags/')) return 'tag'
  return 'static'
}

/** The JSON-LD @types each page type must have (standard §2). */
export const EXPECTED_LD: Partial<Record<PageType, string[]>> = {
  home: ['WebSite', 'Organization'],
  tool: ['WebApplication', 'FAQPage', 'BreadcrumbList'],
  article: ['TechArticle', 'BreadcrumbList'],
  walkthrough: ['TechArticle', 'LearningResource', 'FAQPage', 'BreadcrumbList'],
  'patch-month': ['TechArticle', 'Dataset', 'FAQPage', 'BreadcrumbList'],
  'cheat-sheet': ['TechArticle', 'FAQPage', 'BreadcrumbList'],
  template: ['CreativeWork', 'FAQPage', 'BreadcrumbList'],
  reference: ['TechArticle', 'DefinedTermSet', 'FAQPage', 'BreadcrumbList'],
  guide: ['TechArticle', 'HowTo', 'FAQPage', 'BreadcrumbList'],
  index: ['CollectionPage', 'ItemList', 'BreadcrumbList'],
  topic: ['CollectionPage', 'ItemList', 'BreadcrumbList'],
  tag: ['CollectionPage', 'ItemList', 'BreadcrumbList'],
}

/** Outdated Microsoft product names to report (never auto-replaced). [pattern, current name, ok-if-page-also-says]. */
export const ENTITY_RULES: [RegExp, string, RegExp | null][] = [
  [/\bAzure (?:AD|Active Directory)\b/, 'Microsoft Entra ID', /\bEntra\b/],
  [/\bOffice 365\b/, 'Microsoft 365 (where the suite is meant)', /\bMicrosoft 365\b/],
  [/\b(?:Microsoft )?Endpoint Manager\b|\bMEM\b/, 'Microsoft Intune', /\bIntune\b/],
  [/\bWindows Defender ATP\b|\bMicrosoft Defender ATP\b/, 'Microsoft Defender for Endpoint', null],
  [/\bAzure Sentinel\b/, 'Microsoft Sentinel', null],
  [/\bAzure Security Center\b/, 'Microsoft Defender for Cloud', null],
  [/\bMicrosoft Cloud App Security\b|\bMCAS\b/, 'Microsoft Defender for Cloud Apps', null],
  [/\bWindows Virtual Desktop\b/, 'Azure Virtual Desktop', null],
]

const decode = (s: string) =>
  s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&nbsp;/g, ' ')

const attr = (tag: string, name: string) => {
  const m = tag.match(new RegExp(`\\s${name}=("([^"]*)"|'([^']*)')`, 'i'))
  return m ? decode(m[2] ?? m[3] ?? '') : null
}

const metaContent = (html: string, key: string, by: 'name' | 'property' = 'name') => {
  for (const m of html.matchAll(/<meta\b[^>]*>/gi)) if (attr(m[0], by) === key) return attr(m[0], 'content')
  return null
}

export const stripTags = (html: string) =>
  decode(html.replace(/<script\b[\s\S]*?<\/script>/gi, ' ').replace(/<style\b[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()

function ldNodes(html: string): { types: string[]; valid: boolean; dateModified: boolean } {
  const types = new Set<string>()
  let valid = true
  let dateModified = false
  const walk = (n: unknown) => {
    if (!n || typeof n !== 'object') return
    if (Array.isArray(n)) return n.forEach(walk)
    const o = n as Record<string, unknown>
    const t = o['@type']
    for (const x of Array.isArray(t) ? t : t ? [t] : []) types.add(String(x))
    if (o.dateModified) dateModified = true
    if (o['@graph']) walk(o['@graph'])
    if (o.mainEntity && typeof o.mainEntity === 'object' && !Array.isArray(o.mainEntity)) walk(o.mainEntity)
  }
  for (const m of html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) {
    try { walk(JSON.parse(m[1])) } catch { valid = false }
  }
  return { types: [...types], valid, dateModified }
}

/** The inner HTML of every <div class="prose …"> block, with nested divs balanced. */
export function proseBlocks(html: string): string[] {
  const out: string[] = []
  const re = /<div\b[^>]*class="[^"]*\bprose\b[^"]*"[^>]*>/gi
  let m: RegExpExecArray | null
  while ((m = re.exec(html))) {
    let depth = 1
    const tag = /<\/?div\b[^>]*>/gi
    tag.lastIndex = m.index + m[0].length
    let t: RegExpExecArray | null
    while (depth && (t = tag.exec(html))) depth += t[0][1] === '/' ? -1 : 1
    out.push(html.slice(m.index + m[0].length, tag.lastIndex))
    re.lastIndex = tag.lastIndex
  }
  return out
}

const mainOf = (html: string) => html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] ?? html

export function analysePage(input: { path: string; html: string; status: number; indexable: boolean; markdownStatus?: number | null }): PageReport {
  const { path, html, status, indexable } = input
  const type = pageTypeOf(path)
  const main = mainOf(html)
  const title = decode(html.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? '').trim()
  const description = metaContent(html, 'description') ?? ''
  const robots = metaContent(html, 'robots') ?? ''
  const canonicalTag = [...html.matchAll(/<link\b[^>]*rel="canonical"[^>]*>/gi)]
  const canonical = canonicalTag[0] ? attr(canonicalTag[0][0], 'href') : null
  const ld = ldNodes(html)
  const inShortM = main.match(/<[a-z]+\b[^>]*data-in-short[^>]*>([\s\S]*?)<\/(?:div|section|aside)>/i)
  const inShort = inShortM ? stripTags(inShortM[1]).replace(/^In short\s*/i, '') : null
  const faqBlock = main.match(/<div class="faq"[^>]*>([\s\S]*?)<\/div>/i)?.[1] ?? ''
  const faqCount = (faqBlock.match(/<details\b/gi) ?? []).length
  // Section headings that people link to: everything inside rich-text bodies (.prose) plus page section titles (h2.sub).
  const headingTags = [...proseBlocks(main).flatMap((b) => [...b.matchAll(/<h([23])\b([^>]*)>/gi)]), ...main.matchAll(/<h(2)\b([^>]*class="[^"]*\bsub\b[^"]*"[^>]*)>/gi)]
  const internal = new Set<string>()
  for (const m of main.matchAll(/<a\b[^>]*href="(\/(?:apps|articles|walkthroughs|topics|tags|guides|cheat-sheets|templates|reference|patch-tuesday)\/[^"#?]+)"/gi)) {
    if (m[1].replace(/\/$/, '') !== path.replace(/\/$/, '')) internal.add(m[1])
  }
  const text = stripTags(main)
  const entityIssues = ENTITY_RULES.filter(([re, , ok]) => re.test(text) && !(ok && ok.test(text))).map(([re, now]) => `${text.match(re)?.[0]} → ${now}`)

  const r: PageReport = {
    path, type, indexable, status, title, description,
    h1Count: (main.match(/<h1\b/gi) ?? []).length + (html.replace(main, '').match(/<h1\b/gi) ?? []).length,
    canonical,
    noindex: /noindex/i.test(robots),
    ogImage: !!metaContent(html, 'og:image', 'property'),
    ldTypes: ld.types,
    ldValid: ld.valid,
    dateModified: ld.dateModified,
    inShort,
    faqCount,
    faqMarkedUp: ld.types.includes('FAQPage'),
    headings: headingTags.length,
    headingsWithId: headingTags.filter((h) => /\sid="/.test(h[2])).length,
    internalLinks: internal.size,
    updatedVisible: /\b(?:Last updated|Updated)\b/.test(text),
    markdownAlternate: /<link\b[^>]*type="text\/markdown"/i.test(html),
    entityIssues,
    findings: [],
  }
  r.findings = rules(r, input.markdownStatus ?? null)
  return r
}

/** Title as written, without the " · Techies Help" suffix the layout adds. */
export const baseTitle = (t: string) => t.replace(/\s+·\s+Techies Help$/, '')

function rules(r: PageReport, mdStatus: number | null): Finding[] {
  const f: Finding[] = []
  const hard = (rule: string, detail: string) => f.push({ rule, level: 'hard', detail })
  const soft = (rule: string, detail: string) => f.push({ rule, level: 'soft', detail })
  const content = CONTENT_TYPES.includes(r.type)

  if (r.status !== 200) { hard('status', `HTTP ${r.status}`); return f }
  if (r.h1Count !== 1) hard('one-h1', `${r.h1Count} H1s`)
  if (r.type !== 'embed') {
    if (!r.canonical) hard('canonical', 'missing')
    else if (new URL(r.canonical, 'https://x').pathname.replace(/\/$/, '') !== (r.path.split('?')[0].replace(/\/$/, '') || '')) hard('canonical', `points to ${r.canonical}`)
  }
  if (!r.ldValid) hard('jsonld-valid', 'a JSON-LD block does not parse')
  if (r.indexable && r.noindex) hard('noindex', 'live page is noindex')
  if (!r.indexable && !r.noindex && (r.type === 'tool' || r.type === 'walkthrough' || r.type === 'cheat-sheet' || r.type === 'template' || r.type === 'guide' || r.type === 'tag' || r.type === 'search' || r.type === 'embed')) hard('noindex', 'unlisted page should be noindex')

  if (r.indexable) {
    for (const t of EXPECTED_LD[r.type] ?? []) if (!r.ldTypes.includes(t)) hard('jsonld-type', `missing ${t}`)
    if (content && !r.dateModified) hard('date-modified', 'JSON-LD has no dateModified')
    if (content && !r.inShort) hard('in-short', 'no "In short" block')
    if ((r.type === 'tool' || r.type === 'walkthrough' || r.type === 'patch-month' || r.type === 'cheat-sheet' || r.type === 'template' || r.type === 'reference' || r.type === 'guide') && r.faqCount < 3) hard('faqs', `${r.faqCount} FAQs (min 3)`)
    if (r.faqCount > 0 && !r.faqMarkedUp) hard('faqs', 'FAQs not marked up as FAQPage')
    if (content && mdStatus !== null && mdStatus !== 200) hard('markdown-twin', `.md returned ${mdStatus}`)
    if (content && !r.markdownAlternate) hard('markdown-twin', 'no rel=alternate text/markdown link')

    const t = baseTitle(r.title)
    if (t.length > 60) soft('title-length', `${t.length} chars`)
    if (r.description.length < 140 || r.description.length > 160) soft('description-length', `${r.description.length} chars`)
    if (!r.ogImage) soft('og-image', 'missing')
    if (r.inShort && (r.inShort.length < 120 || r.inShort.length > 400)) soft('in-short-length', `${r.inShort.length} chars`)
    if (content && r.internalLinks < 3) soft('internal-links', `${r.internalLinks} links to other items`)
    if (content && r.headings > 0 && r.headingsWithId < r.headings) soft('anchors', `${r.headings - r.headingsWithId} of ${r.headings} H2/H3 without an id`)
    if (content && !r.updatedVisible) soft('updated-date', 'no visible updated date')
    if (r.type === 'article' && r.faqCount > 0 && r.faqCount < 3) soft('faqs', `${r.faqCount} FAQs`)
    for (const e of r.entityIssues) soft('entity-name', e)
  }
  return f
}

/** Duplicate titles and descriptions across indexable pages. */
export function duplicates(pages: PageReport[]) {
  const by = (key: (p: PageReport) => string) => {
    const m = new Map<string, string[]>()
    for (const p of pages.filter((x) => x.indexable && x.status === 200)) {
      const k = key(p).trim().toLowerCase()
      if (k) m.set(k, [...(m.get(k) ?? []), p.path])
    }
    return [...m.entries()].filter(([, v]) => v.length > 1).map(([k, v]) => ({ value: k, paths: v }))
  }
  return { titles: by((p) => baseTitle(p.title)), descriptions: by((p) => p.description) }
}
