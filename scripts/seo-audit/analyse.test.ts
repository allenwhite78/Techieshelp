import { describe, expect, it } from 'vitest'
import { analysePage, duplicates, pageTypeOf, proseBlocks } from './analyse'

const ld = (o: object) => `<script type="application/ld+json">${JSON.stringify(o)}</script>`
const page = (o: { head?: string; main: string }) => `<html><head><title>CIDR Planner · Techies Help</title>
<meta name="description" content="${'x'.repeat(150)}"><meta property="og:image" content="/og"><link rel="canonical" href="https://techieshelp.com/apps/cidr">
<link rel="alternate" type="text/markdown" href="https://techieshelp.com/apps/cidr.md">${o.head ?? ''}</head><body><main>${o.main}</main></body></html>`

const toolLd = ld({ '@context': 'https://schema.org', '@graph': [{ '@type': 'WebApplication', dateModified: 'x' }, { '@type': 'FAQPage' }, { '@type': 'BreadcrumbList' }] })
const faqs = '<div class="faq"><details id="faq-a"></details><details id="faq-b"></details><details id="faq-c"></details></div>'
const good = page({ main: `<h1>CIDR</h1>${toolLd}<section class="in-short" data-in-short><span>In short</span><p>${'Plans subnets. '.repeat(10)}</p></section><div class="prose"><h2 id="why">Why</h2><div><h3 id="how">How</h3></div></div>${faqs}<a href="/apps/a">a</a><a href="/apps/b">b</a><a href="/articles/c">c</a><p>Last updated 1 Dec</p>` })

describe('SEO audit page checks', () => {
  it('classifies paths', () => {
    expect(pageTypeOf('/')).toBe('home')
    expect(pageTypeOf('/apps/x')).toBe('tool')
    expect(pageTypeOf('/embed/walkthroughs/x')).toBe('embed')
    expect(pageTypeOf('/articles')).toBe('index')
  })
  it('passes a well-formed tool page with no hard findings', () => {
    const r = analysePage({ path: '/apps/cidr', html: good, status: 200, indexable: true, markdownStatus: 200 })
    expect(r.findings.filter((f) => f.level === 'hard')).toEqual([])
    expect(r.faqCount).toBe(3)
    expect(r.headingsWithId).toBe(r.headings)
    expect(r.internalLinks).toBe(3)
  })
  it('fails the hard rules: two H1s, no In short, bad JSON-LD, missing twin', () => {
    const bad = good.replace('<h1>CIDR</h1>', '<h1>A</h1><h1>B</h1>').replace(/<section class="in-short"[\s\S]*?<\/section>/, '') + '<script type="application/ld+json">{oops</script>'
    const rules = analysePage({ path: '/apps/cidr', html: bad, status: 200, indexable: true, markdownStatus: 404 }).findings.filter((f) => f.level === 'hard').map((f) => f.rule)
    expect(rules).toEqual(expect.arrayContaining(['one-h1', 'in-short', 'jsonld-valid', 'markdown-twin']))
  })
  it('requires noindex on unlisted tool pages and forbids it on live ones', () => {
    const noindex = good.replace('</head>', '<meta name="robots" content="noindex, follow"></head>')
    expect(analysePage({ path: '/apps/cidr', html: noindex, status: 200, indexable: true }).findings.some((f) => f.rule === 'noindex')).toBe(true)
    expect(analysePage({ path: '/apps/cidr', html: good, status: 200, indexable: false }).findings.some((f) => f.rule === 'noindex')).toBe(true)
    expect(analysePage({ path: '/apps/cidr', html: noindex, status: 200, indexable: false }).findings.some((f) => f.rule === 'noindex')).toBe(false)
  })
  it('flags a canonical that points elsewhere', () => {
    const r = analysePage({ path: '/apps/other', html: good, status: 200, indexable: true, markdownStatus: 200 })
    expect(r.findings.some((f) => f.rule === 'canonical')).toBe(true)
  })
  it('reports outdated product names unless the current name is also used', () => {
    const old = good.replace('<p>Last updated', '<p>Sync users to Azure AD. Last updated')
    expect(analysePage({ path: '/apps/cidr', html: old, status: 200, indexable: true }).entityIssues).toHaveLength(1)
    const both = good.replace('<p>Last updated', '<p>Microsoft Entra ID (formerly Azure AD). Last updated')
    expect(analysePage({ path: '/apps/cidr', html: both, status: 200, indexable: true }).entityIssues).toHaveLength(0)
  })
  it('extracts nested prose blocks and finds duplicate titles', () => {
    expect(proseBlocks('<div class="prose"><div><h2>a</h2></div><h3>b</h3></div><h2>c</h2>')[0]).toContain('<h3>b</h3>')
    const a = analysePage({ path: '/apps/cidr', html: good, status: 200, indexable: true })
    const b = { ...a, path: '/apps/x' }
    expect(duplicates([a, b]).titles[0].paths).toEqual(['/apps/cidr', '/apps/x'])
  })
})
