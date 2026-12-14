/**
 * SEO / AI audit (retrofit handoff R1, CI guard R5).
 *
 *   npx tsx scripts/seo-audit/run.ts [--base http://localhost:3000] [--out reports] [--ci] [--date 2026-12-07]
 *
 * Crawls every URL in the sitemap, the index pages, and unlisted pages linked from them (planned tools, thin
 * tags), plus /search and one embed. Writes reports/seo-audit-<date>.md and .json. With --ci it exits 1 on
 * any hard-rule finding and prints them; soft rules are warnings only.
 */
import { mkdirSync, writeFileSync } from 'fs'
import { analysePage, CONTENT_TYPES, duplicates, pageTypeOf, type PageReport, type PageType } from './analyse'

const args = process.argv.slice(2)
const opt = (k: string, d: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d }
const BASE = opt('base', 'http://localhost:3000').replace(/\/$/, '')
const OUT = opt('out', 'reports')
const DATE = opt('date', new Date().toISOString().slice(0, 10))
const CI = args.includes('--ci')

const get = async (path: string) => {
  const res = await fetch(BASE + path, { redirect: 'manual', headers: { 'user-agent': 'techieshelp-seo-audit' } })
  return { status: res.status, text: res.status === 200 ? await res.text() : '', headers: res.headers }
}

async function pool<T, R>(items: T[], n: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length)
  let i = 0
  await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k]) } }))
  return out
}

async function main() {
  const sm = await get('/sitemap.xml')
  if (sm.status !== 200) throw new Error(`sitemap.xml returned ${sm.status}`)
  // /sitemap.xml is a sitemap index (one sitemap per section); read every section it lists.
  const locs = (xml: string) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
  let pageLocs = locs(sm.text)
  if (sm.text.includes('<sitemapindex')) {
    pageLocs = []
    for (const child of locs(sm.text)) {
      const c = await get(new URL(child).pathname)
      if (c.status !== 200) throw new Error(`${child} returned ${c.status}`)
      pageLocs.push(...locs(c.text))
    }
  }
  const listed = new Set(pageLocs.map((u) => new URL(u).pathname.replace(/\/$/, '') || '/'))
  const indexes = ['/', '/apps', '/articles', '/walkthroughs', '/topics', '/tags', '/roadmap', '/vision', '/about', '/advertise']
  const discovered = new Set<string>()
  for (const p of ['/apps', '/tags', '/walkthroughs', '/roadmap', '/templates', '/guides']) {
    const r = await get(p)
    for (const m of r.text.matchAll(/href="(\/(?:apps|tags|walkthroughs|topics|articles|cheat-sheets|templates|guides)\/[a-z0-9-]+)"/g)) discovered.add(m[1])
  }
  const paths = [...new Set([...listed, ...indexes, ...discovered, '/search', '/embed/walkthroughs/kerberos-authentication', '/embed/it-calendar'])].sort()

  const reports = await pool(paths, 4, async (path): Promise<PageReport> => {
    const r = await get(path)
    const type = pageTypeOf(path)
    const indexable = listed.has(path)
    let markdownStatus: number | null = null
    if (indexable && CONTENT_TYPES.includes(type) && r.status === 200) {
      const md = await get(`${path}.md`)
      markdownStatus = md.status === 200 && !(md.headers.get('content-type') ?? '').includes('text/markdown') ? 415 : md.status
    }
    return analysePage({ path, html: r.text, status: r.status, indexable, markdownStatus })
  })

  // Site-wide checks (standard §4): sitemap hygiene, llms.txt coverage, Markdown twin contents.
  const site: string[] = []
  for (const p of listed) if (/^\/(embed|search|md)(\/|$)/.test(p) || p.endsWith('.md')) site.push(`sitemap lists ${p}`)
  const llms = await get('/llms.txt')
  const live = reports.filter((r) => r.indexable && CONTENT_TYPES.includes(r.type))
  if (llms.status !== 200) site.push(`llms.txt returned ${llms.status}`)
  // llms.txt lists the latest six Patch Tuesday months by design (standard §5.6), so months aren't checked here.
  else for (const r of live.filter((x) => x.type !== 'patch-month')) if (!llms.text.includes(`${r.path}.md)`)) site.push(`llms.txt is missing ${r.path}.md`)
  for (const r of reports.filter((x) => !x.indexable && x.type !== 'search' && x.type !== 'embed')) if (llms.text.includes(`${r.path}.md)`) || llms.text.includes(`${r.path})`)) site.push(`llms.txt lists unlisted ${r.path}`)
  const full = await get('/llms-full.txt')
  if (full.status !== 200) site.push(`llms-full.txt returned ${full.status}`)
  // One twin per content type: H1, the In short text, every step/FAQ, and nothing from the page chrome.
  for (const t of CONTENT_TYPES) {
    const r = live.find((x) => x.type === t)
    if (!r) continue
    const md = (await get(`${r.path}.md`)).text
    if (!/^# \S/m.test(md)) site.push(`${r.path}.md has no H1`)
    if (r.inShort && !md.replace(/\s+/g, ' ').includes(r.inShort.slice(0, 60))) site.push(`${r.path}.md lacks the In short text`)
    if (/<script|gtag|googletagmanager|adsbygoogle/i.test(md)) site.push(`${r.path}.md contains scripts or analytics`)
  }
  const siteFindings = site.map((d) => ({ path: '(site)', f: { rule: 'site', level: 'hard' as const, detail: d } }))

  mkdirSync(OUT, { recursive: true })
  const md = report(reports) + (site.length ? `\n## Site-wide findings\n\n${site.map((x) => `- ${x}`).join('\n')}\n` : '\n## Site-wide findings\n\nNone: the sitemap has no embeds, search or twins; llms.txt lists every live tool, article and walkthrough twin; llms-full.txt and the sample twins are clean.\n')
  writeFileSync(`${OUT}/seo-audit-${DATE}.md`, md)
  writeFileSync(`${OUT}/seo-audit-${DATE}.json`, JSON.stringify(reports, null, 1))
  const hard = [...reports.flatMap((p) => p.findings.filter((f) => f.level === 'hard').map((f) => `${p.path}  [${f.rule}] ${f.detail}`)), ...siteFindings.map((x) => `(site)  ${x.f.detail}`)]
  const soft = reports.reduce((n, p) => n + p.findings.filter((f) => f.level === 'soft').length, 0)
  console.log(`[seo-audit] ${reports.length} pages · ${hard.length} hard · ${soft} soft → ${OUT}/seo-audit-${DATE}.md`)
  if (CI && hard.length) {
    console.log(hard.slice(0, 200).join('\n'))
    process.exit(1)
  }
}

const pct = (n: number, d: number) => (d ? `${Math.round((100 * n) / d)}%` : '–')
const esc = (s: string) => s.replace(/\|/g, '\\|')

function report(pages: PageReport[]): string {
  const live = pages.filter((p) => p.indexable && p.status === 200)
  const types: PageType[] = ['home', 'tool', 'article', 'walkthrough', 'patch-month', 'cheat-sheet', 'template', 'reference', 'index', 'topic', 'tag', 'static']
  const L: string[] = []
  const hardAll = pages.flatMap((p) => p.findings.filter((f) => f.level === 'hard').map((f) => ({ p, f })))
  const softAll = pages.flatMap((p) => p.findings.filter((f) => f.level === 'soft').map((f) => ({ p, f })))
  L.push(`# SEO and AI audit: ${DATE}`, '')
  L.push(`Generated by \`scripts/seo-audit/run.ts\` against \`${BASE}\`. Rules come from \`claude/seo-schema-standard.md\` and the retrofit handoff §2. **Hard** rules fail CI (R5); **soft** rules are warnings and the R3/R4 work lists.`, '')
  L.push(`- Pages audited: **${pages.length}** (${live.length} indexable, ${pages.length - live.length} unlisted: planned tools, thin tags, search, embed)`)
  L.push(`- Hard findings: **${hardAll.length}** on ${new Set(hardAll.map((x) => x.p.path)).size} pages`)
  L.push(`- Soft findings: **${softAll.length}** on ${new Set(softAll.map((x) => x.p.path)).size} pages`, '')

  L.push('## Pass rate by page type (indexable pages)', '')
  L.push('| Type | Pages | One H1 | Canonical | JSON-LD types | dateModified | Breadcrumbs | In short | ≥3 FAQs | FAQ markup | Heading ids | ≥3 links | Updated shown | .md twin | Title ≤60 | Desc 140–160 |')
  L.push('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|')
  for (const t of types) {
    const ps = live.filter((p) => p.type === t)
    if (!ps.length) continue
    const ok = (rule: string) => pct(ps.filter((p) => !p.findings.some((f) => f.rule === rule)).length, ps.length)
    const has = (fn: (p: PageReport) => boolean) => pct(ps.filter(fn).length, ps.length)
    const content = CONTENT_TYPES.includes(t)
    L.push(`| ${t} | ${ps.length} | ${ok('one-h1')} | ${ok('canonical')} | ${ok('jsonld-type')} | ${has((p) => p.dateModified)} | ${has((p) => p.ldTypes.includes('BreadcrumbList'))} | ${content ? has((p) => !!p.inShort) : '–'} | ${has((p) => p.faqCount >= 3)} | ${has((p) => p.faqCount === 0 || p.faqMarkedUp)} | ${content ? has((p) => p.headings === p.headingsWithId) : '–'} | ${content ? has((p) => p.internalLinks >= 3) : '–'} | ${content ? has((p) => p.updatedVisible) : '–'} | ${content ? ok('markdown-twin') : '–'} | ${ok('title-length')} | ${ok('description-length')} |`)
  }
  L.push('')

  L.push('## Hard findings by rule', '')
  const byRule = new Map<string, { p: PageReport; d: string }[]>()
  for (const { p, f } of hardAll) byRule.set(`${f.rule}: ${f.detail.replace(/\d+/g, 'n')}`, [...(byRule.get(`${f.rule}: ${f.detail.replace(/\d+/g, 'n')}`) ?? []), { p, d: f.detail }])
  if (!byRule.size) L.push('None.', '')
  else {
    L.push('| Rule | Pages | Examples |', '|---|---|---|')
    for (const [k, v] of [...byRule.entries()].sort((a, b) => b[1].length - a[1].length)) L.push(`| ${esc(k)} | ${v.length} | ${v.slice(0, 4).map((x) => `\`${x.p.path}\``).join(', ')}${v.length > 4 ? ' …' : ''} |`)
    L.push('')
  }

  const dup = duplicates(pages)
  L.push('## Duplicate titles and descriptions', '')
  if (!dup.titles.length && !dup.descriptions.length) L.push('None.', '')
  for (const d of dup.titles) L.push(`- Title “${esc(d.value)}”: ${d.paths.map((p) => `\`${p}\``).join(', ')}`)
  for (const d of dup.descriptions) L.push(`- Description “${esc(d.value.slice(0, 80))}…”: ${d.paths.map((p) => `\`${p}\``).join(', ')}`)
  L.push('')

  L.push('## Outdated product names (report only, fixed in R3/R4)', '')
  const ents = live.filter((p) => p.entityIssues.length)
  if (!ents.length) L.push('None.', '')
  else { L.push('| Page | Found |', '|---|---|'); for (const p of ents) L.push(`| \`${p.path}\` | ${esc(p.entityIssues.join('; '))} |`); L.push('') }

  const workList = (t: PageType, head: string) => {
    const ps = live.filter((p) => p.type === t)
    L.push(`## ${head}`, '')
    L.push('| Page | Title len | Desc len | In short len | FAQs | Links | Heading ids | Soft findings |', '|---|---|---|---|---|---|---|---|')
    for (const p of ps) {
      const s = p.findings.filter((f) => f.level === 'soft' && f.rule !== 'entity-name').map((f) => f.rule)
      L.push(`| \`${p.path}\` | ${p.title.replace(/\s+·\s+Techies Help$/, '').length} | ${p.description.length} | ${p.inShort?.length ?? '–'} | ${p.faqCount} | ${p.internalLinks} | ${p.headingsWithId}/${p.headings} | ${s.join(', ') || 'ok'} |`)
    }
    L.push('')
  }
  workList('tool', 'Tools: R3 work list')
  workList('article', 'Articles: R4 work list')
  workList('walkthrough', 'Walkthroughs')

  L.push('## Unlisted pages (should be noindex)', '')
  L.push('| Page | Type | noindex |', '|---|---|---|')
  for (const p of pages.filter((x) => !x.indexable)) L.push(`| \`${p.path}\` | ${p.type} | ${p.noindex ? 'yes' : '**no**'} |`)
  L.push('')
  return L.join('\n')
}

main().catch((e) => { console.error(e); process.exit(1) })
