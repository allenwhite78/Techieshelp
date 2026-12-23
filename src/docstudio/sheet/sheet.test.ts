import JSZip from 'jszip'
import { describe, expect, it } from 'vitest'
import { buildXlsx } from '../../itcal/export/xlsx'
import { countFormulas, excelValue, formatKind, looksLikeFormula, numberText, openSpreadsheet, serialText, toCsv, toTable } from './table'
import { dateEvidence, fixDate, fixEmail, fixName, fixPhone, fixPostcode } from './standardise'
import { distance, exactDuplicates, likeness, nearDuplicates, normalise, similarPairs } from './duplicates'
import { applyStep, describe as say, findRegex, readRecipe, recipeJson, reusable, runRecipe, toRecipe, type Step } from './recipe'

const enc = (s: string) => new TextEncoder().encode(s)
const val = (f: ReturnType<typeof fixDate>) => (f.ok ? f.value : `✗ ${f.why}`)
const T = (columns: string[], ...rows: string[][]) => ({ columns, rows })

describe('reading and writing', () => {
  it('names blank and repeated columns, pads short rows and drops the empty tail', () => {
    const t = toTable([['Name', '', 'name', 'Name'], ['Jo'], ['Sam', 'x', 'y', 'z'], ['', ''], []])
    expect(t.columns).toEqual(['Name', 'Column 2', 'name (2)', 'Name (3)'])
    expect(t.rows).toEqual([['Jo', '', '', ''], ['Sam', 'x', 'y', 'z']])
    expect(toTable([['a', 'b']], false)).toEqual({ columns: ['Column 1', 'Column 2'], rows: [['a', 'b']] })
    expect(toTable([])).toEqual({ columns: [], rows: [] })
  })

  it('keeps leading zeros, long numbers and codes in a CSV exactly', async () => {
    const l = await openSpreadsheet('csv', enc('Ref;Note\r\n007;"a ""quoted"" one"\r\n12345678901234567890;1E5\r\n'))
    expect(l.delimiter).toBe(';')
    const t = toTable((await l.read(0)).rows)
    expect(t.rows).toEqual([['007', 'a "quoted" one'], ['12345678901234567890', '1E5']])
    expect(toCsv(t, { delimiter: ';' })).toBe('\uFEFFRef;Note\r\n007;"a ""quoted"" one"\r\n12345678901234567890;1E5\r\n')
  })

  it('says when a CSV isn’t UTF-8', async () => {
    expect((await (await openSpreadsheet('csv', new Uint8Array([65, 44, 0xa3, 10]))).read(0)).notes[0]).toMatch(/UTF-8/)
  })

  it('reads a workbook: dates, times, numbers, formulas, hidden rows and merged cells', async () => {
    const zip = new JSZip()
    zip.file('xl/workbook.xml', '<workbook><sheets><sheet name="One &amp; two" sheetId="1" r:id="r1"/><sheet name="Old" state="hidden" sheetId="2" r:id="r1"/></sheets></workbook>')
    zip.file('xl/_rels/workbook.xml.rels', '<Relationships><Relationship Id="r1" Type="x/worksheet" Target="worksheets/sheet1.xml"/></Relationships>')
    zip.file('xl/styles.xml', '<styleSheet><numFmts count="2"><numFmt numFmtId="164" formatCode="dd/mm/yyyy;@"/><numFmt numFmtId="165" formatCode="&quot;day&quot; 0.00"/></numFmts><cellStyleXfs><xf numFmtId="14"/></cellStyleXfs><cellXfs count="5"><xf numFmtId="0"/><xf numFmtId="164"/><xf numFmtId="22"/><xf numFmtId="20"/><xf numFmtId="165"/></cellXfs></styleSheet>')
    zip.file('xl/sharedStrings.xml', '<sst><si><t>When</t></si><si><r><t>Ri</t></r><r><t xml:space="preserve">ch </t></r><rPh sb="0" eb="1"><t>NO</t></rPh></si></sst>')
    zip.file('xl/worksheets/sheet1.xml', '<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="C1" t="s"><v>1</v></c></row><row r="3" hidden="1"><c r="A3" s="1"><v>46378</v></c><c r="B3" s="2"><v>46378.586805555555</v></c><c r="C3" s="3"><v>0.5</v></c><c r="D3" s="4"><f>1+1</f><v>0.30000000000000004</v></c><c r="E3" t="b"><v>1</v></c><c r="F3" t="e"><v>#N/A</v></c><c r="G3" t="inlineStr"><is><t>007</t></is></c></row></sheetData><mergeCells count="1"><mergeCell ref="A1:B1"/></mergeCells></worksheet>')
    const l = await openSpreadsheet('xlsx', await zip.generateAsync({ type: 'uint8array' }))
    expect(l.sheets).toEqual([{ name: 'One & two', hidden: false }, { name: 'Old', hidden: true }])
    const g = await l.read(0)
    expect(g.rows).toEqual([['When', '', 'Rich '], [], ['2026-12-22', '2026-12-22 14:05', '12:00', '0.3', 'TRUE', '#N/A', '007']])
    expect(g.notes.join(' ')).toMatch(/1 cell has a formula.*error.*1 hidden row.*1 merged area/)
  })

  it('knows date formats from others, and both of Excel’s day counts', () => {
    expect(['d mmm yyyy', '[$-809]dd mmmm yyyy', 'yyyy\\-mm\\-dd', 'hh:mm', '[h]:mm', 'dd/mm/yy hh:mm', 'General', '0.00', '#,##0 "days"', '[Red]0', '@', '£#,##0'].map(formatKind))
      .toEqual(['date', 'date', 'date', 'time', 'time', 'datetime', null, null, null, null, null, null])
    expect(serialText(1, 'date')).toBe('1900-01-01')
    expect(serialText(61, 'date')).toBe('1900-03-01')
    expect(serialText(46378 - 1462, 'date', true)).toBe('2026-12-22')
    expect(serialText(1.5, 'time')).toBe('36:00')
    expect(serialText(46378.999999, 'datetime')).toBe('2026-12-23')
    expect(['1.1000000000000001', '1E+20', '12', '-0.5', 'x'].map(numberText)).toEqual(['1.1', '100000000000000000000', '12', '-0.5', 'x'])
  })

  it('writes real numbers and dates to Excel, and reads its own file back unchanged', async () => {
    expect(['12', '-3.50', '007', '1234567890123456', '2026-12-22', '2026-02-30', '1E5', '', '0', '+44'].map(excelValue))
      .toEqual([12, -3.5, '007', '1234567890123456', { date: '2026-12-22' }, '2026-02-30', '1E5', null, 0, '+44'])
    const bytes = (await buildXlsx([{ name: 'Data', columns: [{ header: 'A' }, { header: 'B' }], rows: [['2026-12-22', '007'].map(excelValue), ['9.99', 'x & y'].map(excelValue)] }], JSZip)) as Uint8Array
    const g = await (await openSpreadsheet('xlsx', bytes instanceof Uint8Array ? bytes : new Uint8Array(await (bytes as Blob).arrayBuffer()))).read(0)
    expect(g.rows).toEqual([['A', 'B'], ['2026-12-22', '007'], ['9.99', 'x & y']])
  })

  it('spots cells a spreadsheet would run as a formula, but not numbers', () => {
    expect(['=1+1', '@SUM(A1)', '+cmd', '-2+3', '-12.50', '+44 20 7946 0958', '-5%', 'a=b', ''].map(looksLikeFormula)).toEqual([true, true, true, true, false, false, false, false, false])
    const t = T(['a'], ['=HYPERLINK("x")'], ['-1'])
    expect(countFormulas(t)).toBe(1)
    expect(toCsv(t, { guard: true })).toContain(`"'=HYPERLINK(""x"")"`)
    expect(toCsv(t)).not.toContain("'=")
  })
})

describe('standardise', () => {
  it('reads dates in many styles', () => {
    for (const [raw, iso] of [['25/12/2026', '2026-12-25'], ['5.1.26', '2026-01-05'], ['2026-12-25T09:30:00Z', '2026-12-25 09:30:00Z'], ['25/12/2026 14:05', '2026-12-25 14:05'], ['3rd March 2026', '2026-03-03'], ['Tue, 3 Mar 2026', '2026-03-03'], ['March 3, 2026', '2026-03-03'], ['3-Mar-26', '2026-03-03'], ['9 Sept 2026', '2026-09-09'], ['20261225', '2026-12-25'], ['1st of May 2026', '2026-05-01'], ['31/12/29', '2029-12-31'], ['01/01/30', '1930-01-01'], ['29/02/2028', '2028-02-29']])
      expect(val(fixDate(raw, 'dmy', 'iso')), raw).toBe(iso)
    expect(val(fixDate('12/25/2026', 'mdy', 'dmy'))).toBe('25/12/2026')
    expect(val(fixDate('2026-03-04', 'dmy', 'long'))).toBe('4 Mar 2026')
  })
  it('refuses what it can’t be sure of', () => {
    for (const raw of ['29/02/2026', '12/25/2026', '46378', 'next week', '31 Smarch 2026', '2026-13-01', '1/2']) expect(fixDate(raw, 'dmy', 'iso').ok, raw).toBe(false)
  })
  it('works out day or month first only from proof', () => {
    expect(dateEvidence(['03/04/2026', '13/04/2026', '05/05/2026'])).toMatchObject({ dmy: 1, mdy: 0, ambiguous: 1, order: 'dmy', example: '03/04/2026' })
    expect(dateEvidence(['04/13/2026', '13/04/2026']).order).toBeNull()
    expect(dateEvidence(['03/04/2026']).order).toBeNull()
  })

  it('formats UK phone numbers by area code', () => {
    // Ofcom's numbers for drama use, and the codes with unusual lengths.
    for (const [raw, out] of [['02079460958', '020 7946 0958'], ['+44 (0)20 7946 0958', '020 7946 0958'], ['0044 20 79460958', '020 7946 0958'], ['442079460958', '020 7946 0958'], ['01632 960 123', '01632 960123'], ['0113-496-0123', '0113 496 0123'], ['0191 4980123', '0191 498 0123'], ['07700 900123', '07700 900123'], ['7700900123', '07700 900123'], ['08081570123', '0808 157 0123'], ['0800 123456', '0800 123456'], ['01539512345', '015395 12345'], ['0120412345', '01204 12345'], ['(020) 7946 0958', '020 7946 0958']])
      expect(val(fixPhone(raw, 'national')), raw).toBe(out)
    expect(val(fixPhone('07700900123', 'e164'))).toBe('+447700900123')
    expect(val(fixPhone('020 7946 0958', 'international'))).toBe('+44 20 7946 0958')
    expect(fixPhone('7700900123', 'national')).toMatchObject({ note: 'leading 0 put back' })
    for (const raw of ['+1 212 555 0100', '7946 0958', '020 7946 0958 ext 12', '020 7946', '06123 456789', 'none', '02079460958 / 07700900123']) expect(fixPhone(raw, 'national').ok, raw).toBe(false)
  })

  it('formats UK postcodes', () => {
    for (const [raw, out] of [['sr51su', 'SR5 1SU'], ['ec1a  1bb', 'EC1A 1BB'], ['W1A1HQ', 'W1A 1HQ'], ['m1 1ae', 'M1 1AE'], ['DN551PT', 'DN55 1PT'], ['gir0aa', 'GIR 0AA'], ['N1P 2FG', 'N1P 2FG']]) expect(val(fixPostcode(raw)), raw).toBe(out)
    for (const raw of ['SR5', 'SR5 1S', 'QA1 1AA', 'SR5 1CI', 'AI1 1AA', '90210', '']) expect(fixPostcode(raw).ok, raw).toBe(false)
  })

  it('tidies emails and names without touching deliberate capitals', () => {
    expect(val(fixEmail(' <Jo.Smith@Contoso.COM> '))).toBe('jo.smith@contoso.com')
    for (const raw of ['jo@contoso', 'jo contoso.com', 'a@b.com; c@d.com', 'jo..s@contoso.com']) expect(fixEmail(raw).ok, raw).toBe(false)
    for (const [raw, out] of [['JO SMITH', 'Jo Smith'], ['anne-marie o’neill', 'Anne-Marie O’Neill'], ["PAT O'BRIEN", "Pat O'Brien"], ['ewan mcdonald', 'Ewan McDonald'], ['Ann MacLeod', 'Ann MacLeod'], ['ludwig VAN der berg', 'Ludwig van der Berg'], ['van der berg, jo', 'Van der Berg, Jo'], ['JO LE', 'Jo Le'], ['JOHN SMITH III', 'John Smith III'], ['émile zola', 'Émile Zola'], ['j. smith', 'J. Smith']]) expect(val(fixName(raw)), raw).toBe(out)
    expect(fixName('jo2 smith').ok).toBe(false)
  })
})

describe('duplicates', () => {
  it('finds exact repeats, first or last kept, blanks left alone', () => {
    const rows = [['Jo', 'A'], ['jo ', 'a'], ['', ''], ['', ''], ['JO', 'B']]
    expect(exactDuplicates(rows, [0, 1], { keep: 'first', ignoreCase: true })).toEqual([1])
    expect(exactDuplicates(rows, [0], { keep: 'last', ignoreCase: true })).toEqual([0, 1])
    expect(exactDuplicates(rows, [0], { keep: 'first', ignoreCase: false })).toEqual([])
  })
  it('measures edits', () => {
    expect(distance('kitten', 'sitting', 9)).toBe(3)
    expect(distance('kitten', 'sitting', 2)).toBe(3)
    expect(likeness('', '')).toBe(1)
    expect(normalise('Müller & Sons, Ltd.', { anyOrder: true, business: true })).toBe('limited muller sons')
  })
  it('misses no pair that comparing everything with everything finds', () => {
    let seed = 7
    const rnd = (k: number) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor((seed / 2147483648) * k) }
    const base = Array.from({ length: 60 }, () => Array.from({ length: 1 + rnd(28) }, () => 'abcde '[rnd(6)]).join(''))
    const set = new Set(base)
    for (const b of base) for (let e = 0; e < 4; e++) { const a = [...b]; for (let k = 0; k <= rnd(4); k++) { const at = rnd(a.length + 1); if (rnd(3) === 0) a.splice(at, 1); else if (rnd(2)) a.splice(at, 0, 'abcde'[rnd(5)]); else a[Math.min(at, a.length)] = 'abcde'[rnd(5)] } set.add(a.join('')) }
    const values = [...set].filter(Boolean)
    for (const alike of [0.7, 0.8, 0.85, 0.9, 0.95]) {
      const want: string[] = []
      values.forEach((a, i) => values.forEach((b, j) => { if (i < j) { const n = Math.max(a.length, b.length); if (distance(a, b, n) <= Math.floor((1 - alike) * n + 1e-9)) want.push(`${i},${j}`) } }))
      const got = similarPairs(values, alike)!.map(([a, b]) => `${Math.min(a, b)},${Math.max(a, b)}`)
      expect(new Set(got).size).toBe(got.length)
      expect(got.sort()).toEqual(want.sort())
      expect(want.length).toBeGreaterThan(5)
    }
  })
  it('matches a plain edit distance on random pairs, at every limit', () => {
    const plain = (a: string, b: string) => { let p = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const r = [i]; for (let j = 1; j <= b.length; j++) r[j] = Math.min(p[j] + 1, r[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = r } return p[b.length] }
    let seed = 3
    const rnd = (k: number) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor((seed / 2147483648) * k) }
    for (let i = 0; i < 4000; i++) { const [a, b] = [0, 0].map(() => Array.from({ length: rnd(12) }, () => 'abc'[rnd(3)]).join('')); const d = plain(a, b); for (const max of [0, 1, 2, 4, 12]) expect(distance(a, b, max), `${a}|${b}|${max}`).toBe(Math.min(d, max + 1)) }
  })
  it('stops, rather than hanging, when nearly everything is alike', () => {
    const rows = Array.from({ length: 20_000 }, (_, i) => [`Person ${i} Example`])
    const at = performance.now()
    expect(nearDuplicates(rows, [0], undefined, 500_000)).toBeNull()
    expect(performance.now() - at).toBeLessThan(5000)
  })
  it('groups near matches for review', () => {
    const g = nearDuplicates([['Contoso Ltd'], ['Fabrikam'], ['CONTOSO LIMITED'], ['Contosso Ltd'], ['Smith, Jo'], ['Jo Smith'], ['']], [0])!
    expect(g.map((x) => x.rows)).toEqual([[4, 5], [0, 2, 3]])
    expect(g[0].score).toBe(1)
    expect(g[1].score).toBeLessThan(1)
  })
})

describe('recipes', () => {
  const t = T(['Name', 'Place', 'When'], [' Jo\u00a0 Smith ', 'York, UK', '03/04/2026'], ['sam', 'Leeds', '13/04/2026'], ['', '', ''], ['sam', 'Leeds', 'soon'])
  it('runs each step, says what changed and never edits the original', () => {
    const before = JSON.stringify(t)
    const steps: Step[] = [
      { type: 'trim', cols: null }, { type: 'empty', rows: true, cols: false }, { type: 'split', col: 'Place', by: ',', keep: false },
      { type: 'standardise', col: 'When', kind: 'date', order: 'dmy', dateOut: 'iso' }, { type: 'dedupe', cols: ['name', 'Place 1'], keep: 'first', ignoreCase: true },
      { type: 'join', cols: ['Place 1', 'Place 2'], by: ' / ', name: 'Where', keep: false }, { type: 'rename', col: 'When', to: 'Date' },
    ]
    const r = runRecipe(t, steps)
    expect(r.map((x) => x.summary)).toEqual(['1 cell changed', '1 row removed', '2 new columns', '2 cells changed; 1 left as it was', '1 row removed', '1 new column, 2 columns removed', '1 column renamed'])
    expect(r.at(-1)!.table).toEqual(T(['Name', 'Where', 'Date'], ['Jo Smith', 'York / UK', '2026-04-03'], ['sam', 'Leeds', '2026-04-13']))
    expect(r[3].problems).toEqual([{ row: 2, col: 'When', value: 'soon', why: 'Not a date the workbench recognises.' }])
    expect(r[0].changed).toEqual(new Set(['0:0']))
    expect(JSON.stringify(t)).toBe(before)
    expect(runRecipe(t, steps, r, 5)[4]).toBe(r[4])
  })
  it('skips a step whose column isn’t in this file', () => {
    const r = applyStep(t, { type: 'fill', cols: ['Region'] })
    expect(r.table).toBe(t)
    expect(r.skipped).toMatch(/no column called Region/)
  })
  it('fills down, changes case, replaces text and patterns', () => {
    const f = T(['A', 'B'], ['x', '1 pence'], ['', '2 pence'], [' ', '$&'])
    expect(applyStep(f, { type: 'fill', cols: ['A'] }).table.rows.map((r) => r[0])).toEqual(['x', 'x', 'x'])
    expect(applyStep(f, { type: 'replace', cols: ['B'], find: 'PENCE', with: '$&p', pattern: false, matchCase: false, whole: false }).table.rows[0][1]).toBe('1 $&p')
    expect(applyStep(f, { type: 'replace', cols: ['B'], find: '^(\\d) pence$', with: '£0.0$1', pattern: true, matchCase: true, whole: false }).table.rows.map((r) => r[1])).toEqual(['£0.01', '£0.02', '$&'])
    expect(applyStep(f, { type: 'case', cols: ['A'], to: 'upper' }).table.rows[0][0]).toBe('X')
    expect(findRegex({ type: 'replace', cols: null, find: '(', with: '', pattern: true, matchCase: false, whole: false })).toMatch(/valid/)
    expect(findRegex({ type: 'replace', cols: null, find: 'x*', with: '', pattern: true, matchCase: false, whole: false })).toMatch(/nothing/)
  })
  it('saves and reads back, leaving out rows picked by hand', () => {
    const steps: Step[] = [{ type: 'trim', cols: null }, { type: 'drop', rows: [2], why: 'Remove 1 row' }, { type: 'standardise', col: 'Tel', kind: 'phone', phoneOut: 'e164' }, { type: 'dedupe', cols: null, keep: 'last', ignoreCase: false }]
    const r = readRecipe(recipeJson(toRecipe('Monthly', steps)))
    expect(r).toMatchObject({ ok: true, warnings: [], recipe: { name: 'Monthly', steps: reusable(steps) } })
    expect(readRecipe('{"format":"techieshelp-spreadsheet-recipe","version":1,"steps":[{"type":"trim","cols":null},{"type":"run","code":"x"}]}')).toMatchObject({ ok: true, warnings: ['1 step couldn’t be read and was left out.'] })
    for (const bad of ['x', '{}', 'null', '{"format":"techieshelp-spreadsheet-recipe","version":1,"steps":[]}']) expect(readRecipe(bad).ok).toBe(false)
    expect(steps.map(say)).toEqual(['Trim spaces in every column', 'Remove 1 row', 'UK phone numbers in Tel as +442079460958', 'Remove exact duplicates by every column, keeping the last'])
  })
  it('handles 50,000 rows quickly', () => {
    const rows = Array.from({ length: 50_000 }, (_, i) => [`Person ${i % 40_000}`, `0770090${String(i % 10_000).padStart(4, '0')}`, `${1 + (i % 28)}/${1 + (i % 12)}/2026`, 'x '])
    const at = performance.now()
    const r = runRecipe(T(['Name', 'Tel', 'When', 'X'], ...rows), [{ type: 'trim', cols: null }, { type: 'standardise', col: 'Tel', kind: 'phone' }, { type: 'standardise', col: 'When', kind: 'date', order: 'dmy' }, { type: 'dedupe', cols: ['Name'], keep: 'first', ignoreCase: true }])
    expect(r.at(-1)!.table.rows).toHaveLength(40_000)
    expect(performance.now() - at).toBeLessThan(8000)
  })
})
