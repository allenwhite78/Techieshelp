import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { parse as parseYaml } from 'yaml'
import { TOOLS } from './roadmap'
import { inline, markdownToLexical } from './markdown'

type N = { type?: string; text?: string; format?: number; children?: N[]; fields?: Record<string, unknown>; tag?: string }
const apps = (slug: string) => (TOOLS.some((t) => t.slug === slug) ? 7 : undefined)
const walk = (n: N, f: (n: N) => void) => {
  f(n)
  n.children?.forEach((c) => walk(c, f))
}

describe('inline markdown', () => {
  it('handles bold, italic, code and links', () => {
    const nodes = inline('a **b** *c* `d` [e](https://example.com)', apps) as N[]
    expect(nodes.map((n) => n.type)).toEqual(['text', 'text', 'text', 'text', 'text', 'text', 'text', 'link'])
    expect(nodes[1]).toMatchObject({ text: 'b', format: 1 })
    expect(nodes[3]).toMatchObject({ text: 'c', format: 2 })
    expect(nodes[5]).toMatchObject({ text: 'd', format: 16 })
    expect(nodes[7].fields).toMatchObject({ linkType: 'custom', url: 'https://example.com', newTab: true })
  })
  it('links tool URLs internally, including inside bold', () => {
    const [bold] = inline('**[Open it →](https://techieshelp.com/apps/cidr-subnet-planner)**', apps) as N[]
    expect(bold.type).toBe('link')
    expect(bold.fields).toMatchObject({ linkType: 'internal', doc: { relationTo: 'apps', value: 7 } })
    expect(bold.children?.[0]).toMatchObject({ text: 'Open it →', format: 1 })
  })
  it('keeps asterisks inside code', () => {
    const nodes = inline('`*/5 * * * *` runs often', apps) as N[]
    expect(nodes[0]).toMatchObject({ text: '*/5 * * * *', format: 16 })
  })
})

describe('every article', () => {
  const dir = path.join(__dirname, 'articles')
  const files = readdirSync(dir).filter((f) => f.endsWith('.md'))
  it('has at most one article per tool, each for a live or beta tool', () => {
    const fms = files.map((f) => parseYaml(readFileSync(path.join(dir, f), 'utf8').split('\n---\n')[0].slice(4)) as { relatedApp: string; layout?: string })
    // Explainers answer one question and can sit alongside a tool's main article, so they don't count here.
    const tools = fms.filter((fm) => fm.layout !== 'explainer').map((fm) => fm.relatedApp)
    const live = TOOLS.filter((t) => t.status === 'live' || t.status === 'beta').map((t) => t.slug)
    expect(new Set(tools).size).toBe(tools.length)
    // Tools without an article yet are listed, not failed, so new tools can ship before their article.
    const missing = live.filter((s) => !tools.includes(s))
    if (missing.length) console.warn(`${missing.length} live tools have no article yet: ${missing.join(', ')}`)
    expect(fms.map((fm) => fm.relatedApp).filter((t) => !live.includes(t))).toEqual([])
  })
  for (const f of files) {
    it(`${f} converts cleanly with valid SEO`, () => {
      const [fmRaw, body] = readFileSync(path.join(dir, f), 'utf8').slice(4).split('\n---\n')
      const fm = parseYaml(fmRaw) as Record<string, unknown>
      for (const k of ['title', 'slug', 'excerpt', 'relatedApp', 'seoTitle', 'metaDescription']) expect(fm[k], k).toBeTruthy()
      expect(String(fm.seoTitle).length).toBeLessThanOrEqual(60)
      expect(String(fm.seoTitle)).toMatch(/ \| Techies Help$/)
      expect(String(fm.metaDescription).length).toBeGreaterThanOrEqual(140)
      expect(String(fm.metaDescription).length).toBeLessThanOrEqual(160)
      // "In short": answer-first, 2–3 sentences (the SEO audit flags under 120 or over 400 characters)
      expect(String(fm.inShort ?? '').length, 'inShort').toBeGreaterThanOrEqual(120)
      expect(String(fm.inShort ?? '').length, 'inShort').toBeLessThanOrEqual(400)
      expect(TOOLS.some((t) => t.slug === fm.relatedApp)).toBe(true)

      const doc = markdownToLexical(body, apps, { adBreakBeforeH2: 3 })
      let leftover = ''
      let internal = 0
      walk(doc.root as unknown as N, (n) => {
        if (n.type === 'text' && /\*\*|\]\(|^#|```/.test(n.text ?? '')) leftover = n.text ?? ''
        if (n.type === 'link' && (n.fields as { linkType?: string }).linkType === 'internal') internal++
        if (n.type === 'link' && (n.fields as { linkType?: string }).linkType === 'custom') expect(String(n.fields?.url)).not.toMatch(/techieshelp\.com\/apps/)
      })
      expect(leftover, 'unconverted markdown').toBe('')
      expect(internal).toBeGreaterThan(0)
      expect(doc.root.children.some((c) => (c as N).type === 'heading' && (c as N).tag === 'h1')).toBe(false)
      expect(doc.root.children.filter((c) => (c as N).fields?.blockType === 'adBreak')).toHaveLength(1)
    })
  }
})

describe('explainer markdown', () => {
  it('turns ::walkthrough lines into Walkthrough step blocks and keeps [^n] markers as text', () => {
    const doc = markdownToLexical('Intro with a source.[^2]\n\n::walkthrough tls-13-handshake 7\n\n## Next', () => undefined)
    const kids = doc.root.children as N[]
    expect(kids[1]?.fields).toMatchObject({ blockType: 'walkthroughStep', walkthrough: 'tls-13-handshake', step: 7 })
    let t = ''
    walk(kids[0] as N, (n) => { if (n.type === 'text') t += n.text })
    expect(t).toContain('[^2]')
  })
})
