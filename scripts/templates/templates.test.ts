import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import JSZip from 'jszip'
import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'
import { buildPowerPoint, type DeckTemplate } from '../../templates/build/powerpoint'
import { buildWord, type WordTemplate } from '../../templates/build/word'
import { ICONS } from '../../templates/build/icons'
import { toMarkdown } from '../../templates/build/text'
import { TEMPLATES } from '../../src/templates/catalogue'

const DIR = path.join(process.cwd(), 'templates/content')
const all = readdirSync(DIR).filter((f) => f.endsWith('.yaml')).map((f) => ({ file: f, t: parse(readFileSync(path.join(DIR, f), 'utf8')) as WordTemplate | DeckTemplate }))
const text = async (buf: Buffer, part: string) => (await JSZip.loadAsync(buf)).file(part)!.async('string')

describe('template content', () => {
  it.each(all)('$file: slug matches and summary is sane', ({ file, t }) => {
    expect(`${t.slug}.yaml`).toBe(file)
    expect(t.version).toMatch(/^\d+\.\d+$/)
    expect(t.summary.length).toBeLessThanOrEqual(200)
  })
  it('uses only fictional, generic placeholders (no real organisations)', () => {
    for (const { t } of all) expect(JSON.stringify(t)).not.toMatch(/arriva|orbus/i)
  })
})

describe('template licences', () => {
  it.each(all)('$file: the catalogue and the YAML agree on the licence', ({ t }) => {
    const entry = TEMPLATES.find((e) => e.slug === t.slug)
    expect((entry?.licence ?? 'cc-by-4.0')).toBe((t as WordTemplate).licence ?? 'cc-by-4.0')
  })
  it('share-alike templates carry their credit and change notice into every format', async () => {
    const sa = all.map(({ t }) => t as WordTemplate).filter((t) => t.licence === 'cc-by-sa-4.0')
    expect(sa.map((t) => t.slug)).toEqual(['arc42-architecture-document'])
    for (const t of sa) {
      const notice = (t.attribution ?? []).join(' ')
      expect(notice).toMatch(/Gernot Starke and Peter Hruschka/)
      expect(notice).toMatch(/arc42\.org/)
      expect(notice).toMatch(/CC BY-SA 4\.0/)
      expect(notice).toMatch(/Changes by Techies Help/)
      const doc = await text(await buildWord(t, 'a4', 'docx'), 'word/document.xml')
      expect(doc).toContain('Gernot Starke and Peter Hruschka')
      expect(doc).not.toContain('Delete this line in your own documents')
      expect(toMarkdown(t)).toContain('Gernot Starke and Peter Hruschka')
      expect(toMarkdown(t)).not.toContain('need to keep this line')
    }
  })
})

describe('Word templates', () => {
  const words = all.filter(({ t }) => t.format === 'word').map(({ t }) => t as WordTemplate)
  it.each(words)('$slug builds a proper template', async (t) => {
    const buf = await buildWord(t, 'a4', 'dotx')
    const zip = await JSZip.loadAsync(buf)
    expect(Object.values(zip.files).some((f) => f.dir)).toBe(false)
    expect(await text(buf, '[Content_Types].xml')).toContain('wordprocessingml.template.main+xml')
    const doc = await text(buf, 'word/document.xml')
    expect(doc).not.toContain('⟦cc⟧')
    expect((doc.match(/<w:sdt>/g) ?? []).length).toBeGreaterThan(20)
    expect(doc).toContain('TOC \\h \\o &quot;1-3&quot;')
    const styles = await text(buf, 'word/styles.xml')
    for (const id of ['THGrid', 'Guidance', 'Note', 'Warning', 'Code', 'Quote', 'Caption', 'TableText', 'PlaceholderText']) expect(styles).toContain(`w:styleId="${id}"`)
    expect(styles).toMatch(/w:styleId="Heading1"[\s\S]*?<w:numPr><w:ilvl w:val="0"\/><w:numId w:val="90"\/>/)
    expect(await text(buf, 'word/theme/theme1.xml')).toContain('name="techieshelp clean"')
    expect(await text(buf, 'docProps/app.xml')).toContain(`<Template>techieshelp.com ${t.name} v${t.version}</Template>`)
    expect(await text(buf, 'docProps/core.xml')).not.toMatch(/<dc:creator>[^<]+</)
  })
  it('Letter variant uses US Letter page size', async () => {
    const doc = await text(await buildWord(words[0]!, 'letter', 'docx'), 'word/document.xml')
    expect(doc).toMatch(/<w:pgSz w:w="12240" w:h="15840"/)
  })
})

describe('PowerPoint templates', () => {
  const decks = all.filter(({ t }) => t.format === 'powerpoint').map(({ t }) => t as DeckTemplate)
  it.each(decks)('$slug builds a proper template', async (t) => {
    const buf = await buildPowerPoint(t, 'potx')
    const zip = await JSZip.loadAsync(buf)
    expect(await text(buf, '[Content_Types].xml')).toContain('presentationml.template.main+xml')
    const layouts = Object.keys(zip.files).filter((n) => /slideLayouts\/slideLayout\d+\.xml$/.test(n))
    const names = await Promise.all(layouts.map(async (n) => (await zip.file(n)!.async('string')).match(/<p:cSld name="([^"]+)"/)?.[1]))
    expect(names.filter((n) => n?.startsWith('TH ')).length).toBe(14)
    const slides = Object.keys(zip.files).filter((n) => /ppt\/slides\/slide\d+\.xml$/.test(n))
    const notes = Object.keys(zip.files).filter((n) => /notesSlides\/notesSlide\d+\.xml$/.test(n))
    expect(slides.length).toBe(t.slides.length)
    expect(notes.length).toBe(slides.length)
    expect(await text(buf, 'ppt/tableStyles.xml')).toContain('styleName="TH Grid"')
    expect(await text(buf, 'ppt/theme/theme1.xml')).toContain('name="techieshelp clean"')
  })
  it('has around 40 in-house icons', () => {
    expect(Object.keys(ICONS).length).toBeGreaterThanOrEqual(40)
  })
})
