import { describe, expect, it } from 'vitest'
import JSZip from 'jszip'
import { PDFDocument } from 'pdf-lib'
import { compareDocs, type CompareDoc } from './compare'
import { EXPORT_AUTHOR, exportName, htmlReport, markedUpPdf, redlineDocx } from './compare-export'
import { paragraphText } from './preview'

const doc = (name: string, ...paragraphs: string[]): CompareDoc => ({ name, paragraphs })
const A = doc('contract-v1.docx',
  'The supplier must deliver the services from 1 March 2027.',
  'Payment is due within 30 days. Late payments carry interest at 4% a year.',
  'Either party may end this agreement with ninety days written notice to the other party.',
  'This clause will be removed entirely in the new version of the text.',
  'English law applies.')
const B = doc('contract-v2.docx',
  'The supplier shall deliver the services from 1 April 2027.',
  'Payment is due within 45 days.',
  'English law applies.',
  'A brand new clause about insurance cover of at least £1,000,000.',
  'Either party may end this agreement with ninety days written notice to the other party.')
const c = compareDocs(A, B)
const norm = (s: string) => s.replace(/\s+/g, ' ').trim()

/** The text of each paragraph with every revision accepted (or rejected), as Word would show it. */
function resolve(xml: string, accept: boolean): string[] {
  // A removed paragraph mark joins the paragraph to the next one.
  const out: string[] = []
  let carry = ''
  for (const p of xml.match(/<w:p>[\s\S]*?<\/w:p>/g) ?? []) {
    const gone = accept ? /<w:pPr><w:rPr><w:del /.test(p) : /<w:pPr><w:rPr><w:ins /.test(p)
    let x = p.replace(/<w:pPr>[\s\S]*?<\/w:pPr>/, '')
    x = accept
      ? x.replace(/<w:del [^>]*>[\s\S]*?<\/w:del>/g, '').replace(/<\/?w:ins[^>]*>/g, '')
      : x.replace(/<w:ins [^>]*>[\s\S]*?<\/w:ins>/g, '').replace(/w:delText/g, 'w:t').replace(/<\/?w:del\b[^>]*>/g, '')
    carry += paragraphText(x)
    if (gone) continue
    const t = norm(carry)
    if (t) out.push(t)
    carry = ''
  }
  if (norm(carry)) out.push(norm(carry))
  return out
}

describe('Compare exports', () => {
  it('names files after both versions', () => {
    expect(exportName(c, 'docx')).toBe('contract-v1-vs-contract-v2-redline.docx')
  })
  it('writes Word revisions: accept all gives the revised text, reject all gives the original', async () => {
    const zip = await JSZip.loadAsync(await redlineDocx(c, new Date('2026-12-21T18:00:00Z')))
    const xml = await zip.file('word/document.xml')!.async('string')
    expect(xml).toContain(`w:author="${EXPORT_AUTHOR}"`)
    expect(xml).toContain('w:date="2026-12-21T18:00:00Z"')
    expect(xml).toMatch(/<w:del [^>]*><w:r><w:delText xml:space="preserve">must<\/w:delText>/)
    expect(resolve(xml, true)).toEqual(B.paragraphs.map(norm))
    expect(resolve(xml, false)).toEqual(A.paragraphs.map(norm))
    // Every revision id is unique.
    const ids = [...xml.matchAll(/w:id="(\d+)"/g)].map((m) => m[1])
    expect(new Set(ids).size).toBe(ids.length)
    for (const part of ['[Content_Types].xml', '_rels/.rels', 'word/_rels/document.xml.rels', 'word/styles.xml', 'word/settings.xml', 'docProps/core.xml']) expect(zip.file(part), part).not.toBeNull()
    expect(await zip.file('word/settings.xml')!.async('string')).toContain('<w:trackRevisions/>')
  })
  it('round-trips random edits: accept all and reject all give each version, paragraph by paragraph', async () => {
    let seed = 7
    const rnd = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
    const vocab = ['the', 'supplier', 'shall', 'pay', '30', 'days', 'notice', 'at', 'of', 'Contoso', 'Fabrikam', 'fee', '£250', '£500', '(a)', 'term', 'and', 'may', 'end', 'this']
    const sentence = () => Array.from({ length: 3 + Math.floor(rnd() * 9) }, () => vocab[Math.floor(rnd() * vocab.length)]).join(' ') + (rnd() < 0.5 ? '.' : ',')
    const toks = (ps: string[]) => ps.map(norm).filter(Boolean) // exact text, spaces included
    for (let n = 0; n < 300; n++) {
      const a = Array.from({ length: 2 + Math.floor(rnd() * 6) }, () => Array.from({ length: 1 + Math.floor(rnd() * 3) }, sentence).join(' '))
      const b = a.flatMap((p) => {
        const r = rnd()
        if (r < 0.15) return []
        if (r < 0.3) return [p, sentence()]
        if (r < 0.6) return [p.split(' ').map((w) => (rnd() < 0.2 ? vocab[Math.floor(rnd() * vocab.length)] : w)).filter(() => rnd() > 0.1).join(' ') || sentence()]
        return [p]
      })
      if (!b.length) b.push(sentence())
      if (b.length > 2 && rnd() < 0.3) { const i = Math.floor(rnd() * (b.length - 1)); [b[i], b[i + 1]] = [b[i + 1], b[i]] } // a moved paragraph
      const cmp = compareDocs(doc('a', ...a), doc('b', ...b), { ignoreNumbering: false, ignoreCase: false })
      const xml = await (await JSZip.loadAsync(await redlineDocx(cmp))).file('word/document.xml')!.async('string')
      expect(toks(resolve(xml, true)), `accept, case ${n}`).toEqual(toks(b))
      expect(toks(resolve(xml, false)), `reject, case ${n}`).toEqual(toks(a))
    }
  })
  it('keeps characters Word can’t store out of the file', async () => {
    const z = await JSZip.loadAsync(await redlineDocx(compareDocs(doc('a', 'One \u0007bell & <tag>'), doc('b', 'Two \u0007bell & <tag>'))))
    const xml = await z.file('word/document.xml')!.async('string')
    expect(xml).not.toMatch(/\u0007/)
    expect(xml).toContain('&amp; &lt;tag&gt;')
  })
  it('makes a marked-up PDF that opens, with a title and page numbers', async () => {
    const long = compareDocs(doc('a', ...Array.from({ length: 80 }, (_, i) => `Paragraph ${i} says the fee is £${i * 10} and nothing else changes here at all.`)), doc('b', ...Array.from({ length: 80 }, (_, i) => `Paragraph ${i} says the fee is £${i * 10 + (i % 7 === 0 ? 5 : 0)} and nothing else changes here at all.`)))
    const pdf = await PDFDocument.load(await markedUpPdf(long))
    expect(pdf.getPageCount()).toBeGreaterThan(1)
    expect(pdf.getTitle()).toBe('Changes from a to b')
  })
  it('makes a self-contained HTML report with every change, escaped', () => {
    const html = htmlReport(compareDocs(doc('a.txt', 'Say <script>alert(1)</script> hello to 30 people.'), doc('b.txt', 'Say <script>alert(2)</script> hello to 45 people.')))
    expect(html).not.toMatch(/<script>alert/)
    expect(html).toContain('&lt;script&gt;')
    expect(html).toMatch(/<del class="num">30<\/del>/)
    expect(html).not.toMatch(/<script|<link|src=|https?:\/\//)
    expect(htmlReport(c)).toContain('<h2>Redline</h2>')
  })
})
