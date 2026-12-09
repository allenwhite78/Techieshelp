import { describe, expect, it } from 'vitest'
import JSZip from 'jszip'
import * as Docx from 'docx'
import PptxGenJS from 'pptxgenjs'
import { parseInline, parseMarkdown, plain, titleOf } from './md'
import { buildDocx } from './docx'
import { buildPptx, fixParagraphProps, packPptx, paginate } from './pptx'
import { approxMeasure, hasTable, raciTone, tablesToSvg } from './image'
import { LIBRARY, markdown as principlesMd, toChosen } from '../../Principles.data'
import { TEMPLATES, toMarkdown as raciMd } from '../../Raci.logic'

const raci = raciMd(TEMPLATES.change.matrix)
const principles = principlesMd('Contoso', LIBRARY.slice(0, 8).map(toChosen))

describe('Markdown reader', () => {
  it('reads headings, lists, tables, code and quotes', () => {
    const b = parseMarkdown('# Title\n\nIntro *text*.\n\n## Part\n\n- one\n  - two\n1. first\n\n| A | B |\n|---|:-:|\n| x \\| y | z |\n\n```\ncode\n```\n\n> quoted\n\n---')
    expect(b.map((x) => x.type)).toEqual(['heading', 'para', 'heading', 'list', 'list', 'table', 'code', 'quote', 'hr'])
    const list = b[3] as Extract<(typeof b)[number], { type: 'list' }>
    expect(list.items.map((i) => i.depth)).toEqual([0, 1])
    const t = b[5] as Extract<(typeof b)[number], { type: 'table' }>
    expect(t.align).toEqual(['left', 'center'])
    expect(t.rows[0]).toEqual(['x | y', 'z'])
    expect(titleOf(b, 'x')).toBe('Title')
  })
  it('reads inline bold, italic, code and links', () => {
    expect(parseInline('**Statement:** use `az` and [docs](https://learn.microsoft.com) _now_')).toEqual([
      { text: 'Statement:', bold: true },
      { text: ' use ' },
      { text: 'az', code: true },
      { text: ' and ' },
      { text: 'docs', href: 'https://learn.microsoft.com' },
      { text: ' ' },
      { text: 'now', italic: true },
    ])
    expect(plain('**A/R**')).toBe('A/R')
    expect(parseInline('snake_case_name and 2 * 3 * 4')).toEqual([{ text: 'snake_case_name and 2 * 3 * 4' }])
  })
})

describe('Word export', () => {
  it('builds a valid .docx with styled headings, lists and a table', async () => {
    const doc = await buildDocx(raci + '\n\n' + principles, { source: 'Techies Help' }, Docx)
    const buf = await Docx.Packer.toBuffer(doc)
    const zip = await JSZip.loadAsync(buf)
    const xml = await zip.file('word/document.xml')!.async('string')
    expect(xml).toContain('w:pStyle w:val="Title"')
    expect(xml).toContain('w:pStyle w:val="Heading2"')
    expect(xml).toContain('<w:tbl>')
    expect(xml).toContain('Approve change (CAB)')
    expect(xml).toContain('w:numId')
    expect(xml).not.toContain('**')
    const styles = await zip.file('word/styles.xml')!.async('string')
    expect(styles).toContain('w:styleId="Heading1"')
  })
})

describe('PowerPoint export', () => {
  it('puts each principle on its own slide', () => {
    const { title, pages } = paginate(principles)
    expect(title).toBe('Contoso architecture principles')
    expect(pages.length).toBeGreaterThanOrEqual(8)
    expect(pages[0].title).toMatch(/^P1\./)
  })
  it('splits a long table across slides and repeats nothing it should not', () => {
    const rows = Array.from({ length: 40 }, (_, i) => `| Task ${i + 1} with a longer description | A | R | C |`).join('\n')
    const { pages } = paginate(`# Big\n\n## Matrix\n\n| Task | One | Two | Three |\n|---|---|---|---|\n${rows}`)
    expect(pages.length).toBeGreaterThan(2)
    expect(pages.every((p) => p.table && p.table.rows.length > 0)).toBe(true)
    expect(pages.reduce((a, p) => a + p.table!.rows.length, 0)).toBe(40)
    expect(pages[1].title).toBe('Matrix (continued)')
  })
  it('builds a deck that opens: title slide, layouts and a native table', async () => {
    const pres = await buildPptx(raci, { source: 'Techies Help' }, PptxGenJS)
    const zip = await JSZip.loadAsync(await packPptx(pres, JSZip, 'nodebuffer'))
    const slides = Object.keys(zip.files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f))
    expect(slides.length).toBe(2)
    const s2 = await zip.file('ppt/slides/slide2.xml')!.async('string')
    expect(s2).toContain('<a:tbl>')
    expect(s2).toContain('Change and release')
    expect(s2).toContain('Responsible') // the legend stays on the table's slide
    expect(Object.values(zip.files).some((f) => f.dir)).toBe(false)
    expect(Object.keys(zip.files)[0]).toBe('[Content_Types].xml')
  })
  it('keeps several inline styles in one bullet', async () => {
    const pres = await buildPptx('# T\n\n## Risks\n\n- **Skills gap** (impact 3/3): training plan', {}, PptxGenJS)
    const zip = await JSZip.loadAsync(await packPptx(pres, JSZip, 'nodebuffer'))
    const s2 = await zip.file('ppt/slides/slide2.xml')!.async('string')
    const bullet = s2.match(/<a:p>(?:(?!<\/a:p>)[\s\S])*Skills gap[\s\S]*?<\/a:p>/)![0]
    expect(bullet).toContain('training plan')
    expect(bullet.match(/<a:pPr/g)!.length).toBe(1)
    expect(fixParagraphProps('<a:p><a:pPr algn="l"/><a:r><a:t>a</a:t></a:r><a:pPr indent="0"><a:buNone/></a:pPr><a:r><a:t>b</a:t></a:r></a:p>')).toBe('<a:p><a:pPr algn="l"/><a:r><a:t>a</a:t></a:r><a:r><a:t>b</a:t></a:r></a:p>')
  })
})

describe('Image export', () => {
  it('draws every table, escapes text and sizes the picture', () => {
    expect(hasTable(raci)).toBe(true)
    expect(hasTable(principles)).toBe(false)
    const { svg, width, height } = tablesToSvg(raci + '\n\n## Extra\n\n| A & B | C |\n|---|---|\n| <x> | y |', { measure: approxMeasure, tone: raciTone, source: 'Techies Help' })
    expect(svg.startsWith('<svg')).toBe(true)
    expect(svg).toContain('Approve change (CAB)')
    expect(svg).toContain('A &amp; B')
    expect(svg).toContain('&lt;x&gt;')
    expect(svg).toContain('#FDE7E9') // an Accountable cell is tinted
    expect(width).toBeGreaterThan(500)
    expect(height).toBeGreaterThan(200)
  })
  it('tints only RACI codes, not task names', () => {
    expect(raciTone('Approve change', 0, 'Task')).toBeUndefined()
    expect(raciTone('A/R', 2, 'Engineer')).toBe('#FDE7E9')
    expect(raciTone('R', 2, 'Engineer')).toBe('#E3F4EA')
    expect(raciTone('Ready', 2, 'Engineer')).toBeUndefined()
  })
})
