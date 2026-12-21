import { describe, expect, it } from 'vitest'
import { diffSeq } from './diff'
import { COMPARE_DEFAULTS, compareDocs, numberKind, pdfParagraphs, summaryLine, textParagraphs, type CompareDoc } from './compare'

/** mulberry32: a small integer-safe random generator for repeatable test data. */
const rng = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32 }
const doc = (name: string, ...paragraphs: string[]): CompareDoc => ({ name, paragraphs })
const plain = (v: { segs: { text: string }[] }[]) => v.map((p) => p.segs.map((s) => s.text).join('')).join('\n')
const marked = (v: { segs: { kind: string; text: string }[] }[]) => v.map((p) => p.segs.map((s) => (s.kind === 'ins' ? `{+${s.text}+}` : s.kind === 'del' ? `[-${s.text}-]` : s.text)).join('')).join('\n')

/** Rebuild both sequences from the runs: proves the runs are a valid edit script. */
function replay(a: string[], b: string[]) {
  const runs = diffSeq(a, b)
  const ra: string[] = [], rb: string[] = []
  let ia = 0, ib = 0
  for (const r of runs) {
    expect(r.a).toBe(ia); expect(r.b).toBe(ib)
    if (r.op !== 'ins') { ra.push(...a.slice(r.a, r.a + r.n)); ia += r.n }
    if (r.op !== 'del') { rb.push(...b.slice(r.b, r.b + r.n)); ib += r.n }
    if (r.op === 'eq') expect(a.slice(r.a, r.a + r.n)).toEqual(b.slice(r.b, r.b + r.n))
  }
  expect(ra).toEqual(a); expect(rb).toEqual(b)
  return runs
}
const lcs = (a: string[], b: string[]) => {
  const d = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0))
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = a[i - 1] === b[j - 1] ? d[i - 1][j - 1] + 1 : Math.max(d[i - 1][j], d[i][j - 1])
  return d[a.length][b.length]
}

describe('diffSeq', () => {
  it('produces a valid, minimal edit script', () => {
    const rnd = rng(7)
    for (let t = 0; t < 200; t++) {
      const a = Array.from({ length: Math.floor(rnd() * 30) }, () => 'abcde'[Math.floor(rnd() * 5)])
      const b = Array.from({ length: Math.floor(rnd() * 30) }, () => 'abcde'[Math.floor(rnd() * 5)])
      const runs = replay(a, b)
      expect(runs.filter((r) => r.op === 'eq').reduce((n, r) => n + r.n, 0)).toBe(lcs(a, b))
    }
  })
  it('handles empty sides', () => {
    expect(replay([], ['x'])).toEqual([{ op: 'ins', a: 0, b: 0, n: 1 }])
    expect(replay(['x'], [])).toEqual([{ op: 'del', a: 0, b: 0, n: 1 }])
    expect(replay([], [])).toEqual([])
  })
  it('stays fast on a long document with scattered edits', () => {
    const rnd = rng(3)
    const vocab = Array.from({ length: 4000 }, (_, i) => `w${i}`) // a document's worth of words, many repeated
    const a = Array.from({ length: 120_000 }, () => vocab[Math.floor(rnd() * rnd() * vocab.length)])
    const b = a.slice()
    for (let k = 0; k < 60; k++) b[k * 1900 + 7] = `changed${k}`
    const t = performance.now()
    const runs = replay(a, b)
    expect(performance.now() - t).toBeLessThan(4000)
    expect(runs.filter((r) => r.op === 'ins').reduce((n, r) => n + r.n, 0)).toBe(60)
  })
})

describe('compareDocs', () => {
  it('finds nothing between identical documents, whatever the layout', () => {
    const a = doc('a.docx', 'The supplier will deliver the goods.', 'Payment is due in 30 days.')
    const b = doc('b.pdf', 'The supplier will deliver', 'the goods. Payment is due   in 30 days.')
    const c = compareDocs(a, b)
    expect(c.changes).toEqual([])
    expect(summaryLine(c.summary)).toBe('No differences in the text')
  })
  it('flags changed numbers and dates separately', () => {
    const c = compareDocs(doc('a', 'Payment is due in 30 days from 1 March 2027.'), doc('b', 'Payment is due in 60 days from 1 April 2027.'))
    expect(c.changes.map((x) => [x.kind, x.before, x.after])).toEqual([['number', '30', '60'], ['date', 'March', 'April']])
    expect(c.summary.numbers).toBe(1)
    expect(c.summary.dates).toBe(1)
    const money = compareDocs(doc('a', 'A fee of £1,250.00 applies.'), doc('b', 'A fee of £1,520.00 applies.'))
    expect(money.changes).toMatchObject([{ kind: 'number', before: '1,250.00', after: '1,520.00' }])
  })
  it('reports insertions, deletions and replacements with paragraph positions', () => {
    const c = compareDocs(doc('a', 'Intro.', 'The quick brown fox jumps.'), doc('b', 'Intro.', 'The quick fox leaps high.'))
    expect(c.changes.map((x) => x.kind)).toEqual(['deletion', 'replacement'])
    expect(c.changes[0]).toMatchObject({ before: 'brown', after: '', aPara: 1 })
    expect(c.changes[1]).toMatchObject({ before: 'jumps', after: 'leaps high', bPara: 1 })
    expect(summaryLine(c.summary)).toBe('1 deletion, 1 replacement')
  })
  it('detects a moved paragraph', () => {
    const p1 = 'Clause one sets out the parties to this agreement.'
    const p2 = 'Clause two sets out what the supplier must deliver and when.'
    const p3 = 'Clause three covers payment terms and late fees.'
    const c = compareDocs(doc('a', p1, p2, p3), doc('b', p1, p3, p2))
    const moved = c.changes.filter((x) => x.kind === 'moved')
    expect(moved).toHaveLength(2)
    expect(moved[0].moveOf).toBe(moved[1].id)
    expect(c.summary.moved).toBe(1)
    expect(summaryLine(c.summary)).toBe('1 moved passage')
  })
  it('ignores typed numbering, and case when asked', () => {
    const a = doc('a', '1. Definitions apply.', '2. Term of the agreement.'), b = doc('b', '1. Definitions apply.', '3. Term of the agreement.')
    expect(compareDocs(a, b).changes).toEqual([])
    expect(compareDocs(a, b, { ...COMPARE_DEFAULTS, ignoreNumbering: false }).changes).toMatchObject([{ kind: 'number', before: '2', after: '3' }])
    expect(compareDocs(doc('a', 'The Supplier'), doc('b', 'The supplier')).changes).toHaveLength(1)
    expect(compareDocs(doc('a', 'The Supplier'), doc('b', 'The supplier'), { ...COMPARE_DEFAULTS, ignoreCase: true }).changes).toHaveLength(0)
  })
  it('treats curly and straight quotes as the same', () => {
    expect(compareDocs(doc('a', 'The supplier’s duty'), doc('b', "The supplier's duty")).changes).toEqual([])
  })
  it('builds side-by-side views that keep every character', () => {
    const a = doc('a', 'Intro.', 'The quick brown fox jumps.'), b = doc('b', 'Intro.', 'The quick fox leaps high.')
    const c = compareDocs(a, b)
    expect(plain(c.left)).toBe(a.paragraphs.join('\n'))
    expect(plain(c.right)).toBe(b.paragraphs.join('\n'))
    expect(marked(c.right)).toBe('Intro.\nThe quick fox {+leaps high+}.')
    expect(marked(c.left)).toBe('Intro.\nThe quick [-brown-] fox [-jumps-].')
    expect(c.align).toEqual([0, 1])
  })
  it('builds a redline with deletions in place and whole deleted paragraphs on their own', () => {
    const c = compareDocs(doc('a', 'Intro.', 'Old clause to remove entirely now.', 'The quick brown fox jumps.'), doc('b', 'Intro.', 'The quick fox leaps.'))
    expect(marked(c.redline)).toBe('Intro.\n[-Old clause to remove entirely now.-]\nThe quick [-brown -]fox [-jumps-]{+leaps+}.')
    expect(c.redline[1]).toMatchObject({ side: 'a', deleted: true })
  })
  it('marks a wholly new paragraph as inserted', () => {
    const c = compareDocs(doc('a', 'One.'), doc('b', 'One.', 'A brand new paragraph.'))
    expect(c.right[1].inserted).toBe(true)
    expect(c.redline[1]).toMatchObject({ side: 'b', inserted: true })
  })
})

describe('numberKind', () => {
  it('classifies', () => {
    expect(numberKind('30', '60')).toBe('number')
    expect(numberKind('lots', 'many')).toBe(null)
    expect(numberKind('ten', 'twenty')).toBe('number')
    expect(numberKind('21/12/2026', '22/12/2026')).toBe('date')
    expect(numberKind('the supplier', 'the buyer')).toBe(null)
    expect(numberKind('', '30')).toBe(null)
  })
})

describe('turning files into paragraphs', () => {
  it('splits text on blank lines', () => {
    expect(textParagraphs('One\nline wrapped.\n\nTwo.\r\n\r\n\r\nThree.')).toEqual(['One line wrapped.', 'Two.', 'Three.'])
  })
  it('rebuilds PDF paragraphs from lines, joining hyphenated words and dropping page numbers', () => {
    const page = [
      { text: 'The supplier will deliver the goods to the buyer at the agreed', y: 700, height: 10 },
      { text: 'address within ten work-', y: 688, height: 10 },
      { text: 'ing days of the order.', y: 676, height: 10 },
      { text: 'Payment is due within thirty days of the invoice date and late', y: 650, height: 10 },
      { text: 'payments carry interest.', y: 638, height: 10 },
      { text: 'Page 1 of 2', y: 40, height: 8 },
    ]
    const r = pdfParagraphs([page])
    expect(r.paragraphs).toEqual([
      'The supplier will deliver the goods to the buyer at the agreed address within ten working days of the order.',
      'Payment is due within thirty days of the invoice date and late payments carry interest.',
    ])
    expect(r.droppedPageNumbers).toBe(1)
  })
})

describe('reading files for Compare', () => {
  it('reads a Word file’s body with tracked changes accepted, and plain text by blank lines', async () => {
    const JSZip = (await import('jszip')).default
    const { docxCompareDoc, textCompareDoc } = await import('./compare-input')
    const zip = new JSZip()
    zip.file('word/document.xml', '<w:document xmlns:w="w"><w:body>'
      + '<w:p><w:r><w:t>The supplier </w:t></w:r><w:del><w:r><w:delText>must</w:delText></w:r></w:del><w:ins><w:r><w:t>shall</w:t></w:r></w:ins><w:r><w:t xml:space="preserve"> deliver.</w:t></w:r></w:p>'
      + '<w:p></w:p><w:p><w:r><w:t>Second paragraph.</w:t></w:r></w:p></w:body></w:document>')
    zip.file('word/footer1.xml', '<w:ftr xmlns:w="w"><w:p><w:r><w:t>Page footer</w:t></w:r></w:p></w:ftr>')
    const d = await docxCompareDoc('contract.docx', await zip.generateAsync({ type: 'uint8array' }))
    expect(d.paragraphs).toEqual(['The supplier shall deliver.', 'Second paragraph.'])
    expect(d.notes?.join(' ')).toMatch(/tracked change/)
    expect(d.notes?.join(' ')).toMatch(/Headers, footers/)
    expect(textCompareDoc('a.txt', new TextEncoder().encode('One\n\nTwo')).paragraphs).toEqual(['One', 'Two'])
  })
})

describe('changes that span paragraphs', () => {
  const doc2 = (...p: string[]) => ({ name: 'x', paragraphs: p })
  it('matches a moved clause even when a deleted sentence sits next to it', () => {
    const c = compareDocs(
      doc2('2. Fabrikam will pay within 30 days. Late payments carry interest at 4% a year.', '3. Either party may end this agreement with 90 days’ written notice.', '4. Each party keeps the other’s information secret for three years.'),
      doc2('2. Fabrikam will pay within 45 days.', '4. Each party keeps the other’s information secret for three years.', '3. Either party may end this agreement with 90 days’ written notice.'),
    )
    expect(c.changes.filter((x) => x.kind === 'moved')).toHaveLength(2)
    expect(c.changes.find((x) => x.kind === 'number')).toMatchObject({ before: '30', after: '45' })
    expect(c.changes.find((x) => x.kind === 'deletion')?.before).toMatch(/^Late payments carry interest at 4% a year/)
  })
  it('keeps a new clause apart from the change before it', () => {
    const c = compareDocs(
      doc2('5. Liability is limited to £250,000.', '6. English law applies.'),
      doc2('5. Liability is limited to £500,000.', '5A. Contoso will keep insurance of at least £1,000,000.', '6. English law applies.'),
    )
    expect(c.changes.find((x) => x.kind === 'number')).toMatchObject({ before: '250,000' })
    expect(c.changes.find((x) => x.kind === 'number')?.after).toMatch(/^500,000/)
    expect(c.changes.find((x) => x.kind === 'insertion')?.after).toMatch(/^Contoso will keep insurance/)
  })
  it('starts a PDF paragraph at a numbered line', () => {
    const r = pdfParagraphs([[{ text: 'Services agreement between Contoso and Fabrikam', y: 800, height: 11 }, { text: '1. Contoso shall deliver the services.', y: 786, height: 11 }, { text: '2. Fabrikam will pay.', y: 772, height: 11 }]])
    expect(r.paragraphs).toEqual(['Services agreement between Contoso and Fabrikam', '1. Contoso shall deliver the services.', '2. Fabrikam will pay.'])
  })
})

describe('clean-up of chance matches', () => {
  it('folds a lone shared word between two bigger changes into one change', () => {
    const c = compareDocs(doc('a', 'Late payments carry interest at 4% a year.'), doc('b', 'Insurance cover is required at least £1,000,000 a year.'))
    expect(c.changes.some((x) => x.before === '4%' || x.after === 'least')).toBe(false)
  })
  it('keeps a short unchanged word between small changes', () => {
    const c = compareDocs(doc('a', 'The quick brown fox jumps.'), doc('b', 'The quick fox leaps.'))
    expect(c.changes.map((x) => x.before)).toEqual(['brown', 'jumps'])
  })
  it('shows two rewritten paragraphs that share only a full stop as one deleted and one inserted', () => {
    const c = compareDocs(doc('a', 'Intro here.', 'This clause will be removed entirely.', 'End.'), doc('b', 'Intro here.', 'Fabrikam will keep insurance cover.', 'End.'))
    expect(c.redline.map((r) => (r.deleted ? 'del' : r.inserted ? 'ins' : 'same'))).toEqual(['same', 'del', 'ins', 'same'])
  })
  it('keeps the original’s spacing around a changed amount', () => {
    const c = compareDocs(doc('a', 'Limited to £250,000 a year.'), doc('b', 'Limited to £500,000 a year.'))
    expect(marked(c.redline)).toBe('Limited to £[-250,000-]{+500,000+} a year.')
  })
})

describe('a contract with renumbered clauses', () => {
  const v1 = ['1. Services. Fabrikam must deliver the services from 1 March 2027.', '2. Payment. Contoso will pay within 30 days. Late payments carry interest at 4% a year.', '3. Liability. Liability is limited to £250,000.', '4. Confidentiality. Each party will keep the other’s information secret for three years.', '5. Term. This agreement continues for 24 months unless ended under clause 6.', '6. Law. English law applies.']
  const v2 = ['1. Services. Fabrikam shall deliver the services from 1 April 2027.', '2. Payment. Contoso will pay within 45 days.', '3. Liability. Liability is limited to £500,000.', '4. Insurance. Fabrikam will keep insurance of at least £1,000,000.', '5. Term. This agreement continues for 36 months unless ended under clause 7.', '6. Confidentiality. Each party will keep the other’s information secret for three years.', '7. Law. English law applies.']
  const c = compareDocs(doc('a', ...v1), doc('b', ...v2))
  it('keeps full stops out of number and date changes', () => {
    const nums = c.changes.filter((x) => x.kind === 'number' || x.kind === 'date').map((x) => `${x.before}>${x.after}`)
    expect(nums).toEqual(expect.arrayContaining(['March>April', '30>45', '250,000>500,000', '24>36', '6>7']))
    for (const n of nums) expect(n, n).not.toMatch(/\.$|\.>/)
  })
  it('finds the moved clause', () => {
    expect(c.summary.moved).toBe(1)
  })
})
