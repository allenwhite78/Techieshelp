import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { TOOLS } from '../seed/roadmap'
import { WALKTHROUGHS } from '../walkthroughs/catalogue'
import { CHEATSHEETS } from './catalogue'
import { SHEETS } from './index'
import { sheetMarkdown } from './markdown'
import { ARCHI_ELEMENTS, ARCHI_RELATIONSHIPS } from '../reference/archimate'
import { archiBox, archiLine } from './notation'

const ARTICLES = join(import.meta.dirname, '../seed/articles')

describe('cheat sheet catalogue', () => {
  it('lists all 38 sheets (36 from the handoff plus the two ArchiMate 4 sheets), with unique slugs', () => {
    expect(CHEATSHEETS).toHaveLength(38)
    expect(new Set(CHEATSHEETS.map((c) => c.slug)).size).toBe(38)
  })
  it('every live entry has a built sheet, and every built sheet is live', () => {
    const live = CHEATSHEETS.filter((c) => c.status === 'live').map((c) => c.slug).sort()
    expect(Object.keys(SHEETS).sort()).toEqual(live)
    expect(live).toHaveLength(38)
  })
})

describe.each(Object.values(SHEETS))('$slug', (s) => {
  it('meets the SEO content rules', () => {
    expect(s.description.length, s.description).toBeGreaterThanOrEqual(140)
    expect(s.description.length, s.description).toBeLessThanOrEqual(160)
    expect(s.inShort.length).toBeGreaterThanOrEqual(120)
    expect(s.inShort.length).toBeLessThanOrEqual(420)
    expect(s.title.replace(/ cheat sheet$/, '').length).toBeLessThanOrEqual(60)
    expect(s.faqs.length).toBeGreaterThanOrEqual(3)
    for (const f of s.faqs) expect(f.question.endsWith('?')).toBe(true)
    expect(s.sources.length).toBeGreaterThan(0)
    for (const src of s.sources) expect(src.url).toMatch(/^https:\/\//)
  })
  it('links only to things that exist', () => {
    const tools = new Set(TOOLS.map((t) => t.slug))
    for (const t of s.tools) expect(tools.has(t), `tool ${t}`).toBe(true)
    const walks = new Set(WALKTHROUGHS.map((w) => w.slug))
    for (const w of s.walkthroughs ?? []) expect(walks.has(w), `walkthrough ${w}`).toBe(true)
    for (const a of s.articles ?? []) expect(existsSync(join(ARTICLES, `${a}.md`)), `article ${a}`).toBe(true)
    const sheets = new Set(CHEATSHEETS.map((c) => c.slug))
    for (const x of s.sheets ?? []) expect(sheets.has(x), `sheet ${x}`).toBe(true)
  })
  it('has well-formed blocks', () => {
    expect(new Set(s.blocks.map((b) => b.title)).size).toBe(s.blocks.length)
    for (const b of s.blocks) {
      if (b.kind === 'table') for (const r of b.rows) expect(r.length, `${b.title}: ${r.join(' | ')}`).toBe(b.columns.length)
      if (b.kind === 'diagram') expect(b.svg()).toMatch(/^<svg[\s\S]*<\/svg>$/)
    }
  })
  it('has a Markdown twin with every block', () => {
    const md = sheetMarkdown(s, `https://techieshelp.com/cheat-sheets/${s.slug}`, s.checked)
    expect(md).toMatch(/^# /)
    for (const b of s.blocks) expect(md).toContain(`## ${b.title}`)
    expect(md).toContain('## Questions people ask')
  })
})

describe('subnetting maths', () => {
  const t = SHEETS['subnetting-cidr']!.blocks.find((b) => b.kind === 'table' && b.title === 'IPv4 prefixes')
  it('computes masks, wildcards and host counts', () => {
    if (t?.kind !== 'table') throw new Error('missing table')
    const row = (p: string) => t.rows.find((r) => r[0] === p)!
    expect(row('/24')).toEqual(['/24', '255.255.255.0', '0.0.0.255', '256', '254', '1'])
    expect(row('/26').slice(0, 5)).toEqual(['/26', '255.255.255.192', '0.0.0.63', '64', '62'])
    expect(row('/20').slice(0, 5)).toEqual(['/20', '255.255.240.0', '0.0.15.255', '4,096', '4,094'])
    expect(row('/8')[1]).toBe('255.0.0.0')
    expect(row('/31')[4]).toMatch(/^2 /)
  })
})

describe('ArchiMate reference data', () => {
  it('covers ArchiMate 3.2: 61 elements and 11 relationships, each with a symbol', () => {
    expect(ARCHI_ELEMENTS).toHaveLength(61)
    expect(ARCHI_RELATIONSHIPS).toHaveLength(11)
    for (const e of ARCHI_ELEMENTS) {
      const svg = archiBox(e.id)
      expect(svg, e.id).toMatch(/^<svg/)
      // Every element except Grouping and Junction carries a corner icon from the shared module.
      if (!['grouping', 'junction'].includes(e.id)) expect(svg, e.id).toMatch(/<g transform/)
    }
    for (const r of ARCHI_RELATIONSHIPS) expect(archiLine(r.id)).toContain('<path d="M6 8H54"')
  })
})

describe('other version pointers (C.3, Chalks 11 Dec 2026)', () => {
  it('point at a real sheet that points back', () => {
    const all = Object.values(SHEETS)
    const withPointer = all.filter((s) => s.otherVersion)
    expect(withPointer.map((s) => s.slug).sort()).toEqual(['archimate-4-notation', 'archimate-notation'])
    for (const s of withPointer) {
      const other = all.find((o) => o.slug === s.otherVersion!.slug)
      expect(other, s.slug).toBeDefined()
      expect(other!.otherVersion?.slug).toBe(s.slug)
      expect(other!.title).toBe(s.otherVersion!.label)
    }
  })
})
