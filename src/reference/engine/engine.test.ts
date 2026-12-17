import { describe, expect, it } from 'vitest'
import { REFERENCES } from '../data'
import { FRAMEWORKS } from '../pages'
import { SAMPLE_CATALOGUE, SAMPLE_FRAMEWORK } from './fixtures'
import { getReference, hubCards, problems, publishedReferences, terms, usedSourceKeys } from './registry'
import { brokenLinks, resolveLinks } from './links'
import { dataMarkdown, cellText } from './markdown'
import { referenceLd } from '../../lib/seo'
import type { ReferenceData } from './types'

describe('every data reference', () => {
  it('has unique ids', () => {
    expect(new Set(REFERENCES.map((r) => r.id)).size).toBe(REFERENCES.length)
  })
  for (const r of REFERENCES) {
    it(`${r.id}: sources, anchors and links all check out`, () => {
      expect(problems(r)).toEqual([])
    })
  }
})

describe('the engine, on the fixtures', () => {
  it('passes a correct catalogue and framework', () => {
    expect(problems(SAMPLE_CATALOGUE)).toEqual([])
    expect(problems(SAMPLE_FRAMEWORK)).toEqual([])
  })

  it('catches missing sources, unknown keys, duplicate anchors and dead links', () => {
    const bad: ReferenceData = {
      ...SAMPLE_CATALOGUE,
      id: 'c4',
      items: [
        { id: 'faqs', name: 'Clash', category: 'compute', summary: 'x' },
        { id: 'dup', name: 'One', category: 'nope', summary: 'x', equivalents: { aws: { name: 'A', src: [] }, gcp: { name: 'G', src: ['zzz'] } } },
        { id: 'dup', name: 'Two', category: 'compute', summary: 'x', src: ['a'], links: { tools: ['no-such-tool'], guides: ['entra-id-tenant-security-baseline'] } },
      ],
    }
    const p = problems(bad).join('\n')
    expect(p).toMatch(/taken by a hand-built/)
    expect(p).toMatch(/anchor "faqs" clashes/)
    expect(p).toMatch(/anchor "dup" is used twice/)
    expect(p).toMatch(/faqs has no source/)
    expect(p).toMatch(/unknown category nope/)
    expect(p).toMatch(/unknown provider gcp/)
    expect(p).toMatch(/the aws cell has no source/)
    expect(p).toMatch(/unknown source zzz/)
    expect(p).toMatch(/tool no-such-tool/)
    // A guide that's still a draft isn't public, so it can't be linked.
    expect(p).toMatch(/guide entra-id-tenant-security-baseline/)
  })

  it('checks framework depth and node sources', () => {
    const bad: ReferenceData = { ...SAMPLE_FRAMEWORK, levels: ['Function'], nodes: [{ id: 'x', name: 'X', summary: 'y', children: [{ id: 'y', name: 'Y', summary: 'z', src: ['s'] }] }] }
    const p = problems(bad).join('\n')
    expect(p).toMatch(/x has no source/)
    expect(p).toMatch(/y: deeper than the levels/)
  })

  it('resolves links to live content with titles and URLs', () => {
    const l = resolveLinks(SAMPLE_CATALOGUE.items[0]!.links)
    expect(l.map((x) => x.href)).toEqual(['/apps/vm-size-converter', '/guides/aws-ec2-session-manager', '/studio#template=aws-three-tier'])
    expect(l.every((x) => x.title.length > 3)).toBe(true)
    expect(resolveLinks({ references: ['c4#container'] })[0]).toMatchObject({ href: '/reference/c4#container' })
    expect(brokenLinks({ references: ['sample-catalogue'] })).toEqual(['reference sample-catalogue'])
  })

  it('lists every term once, at every depth', () => {
    expect(terms(SAMPLE_FRAMEWORK).map((t) => t.id)).toEqual(['protect', 'pr-backup', 'pr-bk-01', 'detect'])
    expect(terms(SAMPLE_FRAMEWORK)[2]!.name).toBe('PR.BK-01 Backups are tested')
    expect(usedSourceKeys(SAMPLE_CATALOGUE)).toEqual(['a', 'b'])
  })

  it('writes a Markdown twin with every item, cell and source', () => {
    const md = dataMarkdown(SAMPLE_CATALOGUE)
    expect(md).toMatch(/^# Sample catalogue/)
    expect(md).toContain('| Virtual machines | Servers you rent by the hour. | Amazon EC2 | Azure Virtual Machines |')
    expect(md).toContain('| Object storage | Files kept as objects in buckets. | Amazon S3 | — |')
    expect(md).toContain('Old Service (retiring: Ends 31 Dec 2027)')
    expect(md).toContain('No direct equivalent')
    expect(md).toContain('[Fixture source B](https://example.com/b)')
    expect(md).toContain('Canonical: ')
    const fw = dataMarkdown(SAMPLE_FRAMEWORK)
    expect(fw).toContain('#### PR.BK-01: Backups are tested')
    expect(fw).toContain('What good looks like: A restore test at least every quarter.')
    expect(cellText(null)).toBe('—')
  })

  it('makes DefinedTermSet JSON-LD with an anchor per term', () => {
    const ld = referenceLd({ path: '/reference/sample-framework', title: 't', description: 'd', dateModified: '2026-12-16', setName: 'S', terms: terms(SAMPLE_FRAMEWORK).map((t) => ({ name: t.name, description: t.summary, anchor: t.id })), body: '' })
    const set = ld[1] as { hasDefinedTerm: { url: string }[] }
    expect(set.hasDefinedTerm.map((t) => t.url.split('#')[1])).toEqual(['protect', 'pr-backup', 'pr-bk-01', 'detect'])
  })

  it('only published references get pages; the hand-built three always do', () => {
    const all = [SAMPLE_CATALOGUE, { ...SAMPLE_FRAMEWORK, published: true }]
    expect(publishedReferences(all).map((r) => r.id)).toEqual(['sample-framework'])
    expect(getReference('sample-catalogue', all)).toBeNull()
    expect(hubCards(all).map((c) => c.id)).toEqual([...FRAMEWORKS.map((f) => f.id), 'sample-framework'])
    expect(hubCards(all).find((c) => c.id === 'sample-framework')!.group).toBe('security')
  })
})

describe('framework page weight (raised by C2 for R5)', () => {
  it('renders the tree as escaped HTML with every node anchored once', async () => {
    const { frameworkHtml } = await import('./frameworkHtml')
    const { flatNodes } = await import('./registry')
    const evil = { ...SAMPLE_FRAMEWORK, nodes: [{ ...SAMPLE_FRAMEWORK.nodes[0]!, name: 'A <b>"bold"</b> & co' }, ...SAMPLE_FRAMEWORK.nodes.slice(1)] }
    const html = frameworkHtml(evil)
    expect(html).toContain('A &lt;b&gt;&quot;bold&quot;&lt;/b&gt; &amp; co')
    expect(html).not.toContain('<b>"bold"</b>')
    for (const { node } of flatNodes(evil.nodes)) expect(html.split(`id='${node.id}'`).length - 1, node.id).toBe(1)
    expect(html).not.toContain('data-text')
  })
  it('keeps the structured data small on large frameworks', async () => {
    const { ldSummary, LD_MAX_BODY, LD_MAX_TERMS } = await import('./registry')
    const many = Array.from({ length: 40 }, (_, i) => ({ id: `t${i}`, name: `Tactic ${i}`, summary: 'x'.repeat(200), children: Array.from({ length: 20 }, (_, j) => ({ id: `t${i}-${j}`, name: `Technique ${j}`, summary: 'y'.repeat(200), children: [{ id: `t${i}-${j}-s`, name: 'Sub', summary: 'z' }] })) }))
    const big = { ...SAMPLE_FRAMEWORK, nodes: many }
    const s = ldSummary(big)
    expect(s.terms.length).toBeLessThanOrEqual(LD_MAX_TERMS)
    expect(s.terms.every((t) => !t.id.endsWith('-s'))).toBe(true)
    expect(s.body.length).toBeLessThan(LD_MAX_BODY + 200)
    expect(ldSummary(SAMPLE_FRAMEWORK).terms.length).toBe(terms(SAMPLE_FRAMEWORK).length)
  })
})
