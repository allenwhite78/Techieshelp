import { describe, expect, it } from 'vitest'
import { DEFAULT_RULES } from './rules'
import { detect, findMatches, findRe, groupByType, isAllowed, replaceSpans, resolveOverlaps, setOne, setSameValue, setType, termPattern, termVariants } from './detect'
import { describeLocation, pdfPageUnit, pdfRects, unitsFor, colLetters, type TextUnit } from './units'
import { docxFixture, xlsxFixture } from './fixtures'

const unit = (text: string, id = 'text'): TextUnit => ({ id, text, location: { kind: 'text' } })
const hits = (text: string, term: string, extra: object = {}) => [...text.matchAll(termPattern({ text: term, ...extra })!)].map((m) => m[0])

describe('always-redact list', () => {
  it('builds name-order variants for a two-word name', () => {
    expect(termVariants('Jo Smith')).toEqual(['Jo Smith', 'Smith, Jo', 'J. Smith', 'J Smith'])
    expect(termVariants('Northwind')).toEqual(['Northwind'])
    expect(termVariants('  ')).toEqual([])
  })
  it('matches variants, possessives and plurals, whole words only', () => {
    const t = 'Jo Smith wrote to Smith, Jo. J. Smith’s reply and the Smiths agreed. Jo Smithson did not.'
    expect(hits(t, 'Jo Smith')).toEqual(['Jo Smith', 'Smith, Jo', 'J. Smith’s'])
    expect(hits('Northwind’s and Northwinds and Northwindy', 'Northwind')).toEqual(['Northwind’s', 'Northwinds'])
  })
  it('respects match case and whole word settings', () => {
    expect(hits('contoso Contoso', 'Contoso', { matchCase: true })).toEqual(['Contoso'])
    expect(hits('Contosoville', 'Contoso', { wholeWord: false })).toEqual(['Contoso'])
    expect(hits('Contosoville', 'Contoso')).toEqual([])
  })
  it('treats list terms as text, not patterns', () => {
    expect(hits('a.b and axb', 'a.b')).toEqual(['a.b'])
  })
})

describe('never-redact list', () => {
  it('ignores case and spacing', () => {
    expect(isAllowed(' Help@Contoso.com ', ['help@contoso.com'])).toBe(true)
    expect(isAllowed('jo@contoso.com', ['help@contoso.com'])).toBe(false)
  })
  it('drops rule matches on the list but not the reader’s own list or searches', () => {
    const cs = detect([unit('Email help@contoso.com or jo@contoso.com')], { rules: ['email'], never: ['help@contoso.com'] })
    expect(cs.map((c) => c.value)).toEqual(['jo@contoso.com'])
  })
})

describe('find', () => {
  it('finds words, phrases and patterns', () => {
    expect(findMatches('Project Falcon and project falcon', { text: 'project falcon' }).length).toBe(2)
    expect(findMatches('Project Falcon and project falcon', { text: 'Project Falcon', matchCase: true }).length).toBe(1)
    expect(findMatches('EMP-00412, EMP-1', { text: 'EMP-\\d{5}', regex: true }).map((m) => m.value)).toEqual(['EMP-00412'])
    expect(findMatches('cat catalogue', { text: 'cat', wholeWord: true }).length).toBe(1)
  })
  it('rejects empty and invalid searches', () => {
    expect(findRe({ text: '' })).toBeNull()
    expect(findRe({ text: '(', regex: true })).toBeNull()
    expect(findRe({ text: 'x*', regex: true })).toBeNull()
  })
})

describe('detection and overlaps', () => {
  it('runs the default rules over units with ids, types and reasons', () => {
    const cs = detect([unit('Jo Smith, NI AB 12 34 56 C, phone 07700 900123, host 192.0.2.10')], { rules: DEFAULT_RULES, always: [{ text: 'Jo Smith' }] })
    expect(cs.map((c) => [c.type, c.value])).toEqual([
      ['Always redact list', 'Jo Smith'],
      ['National Insurance numbers', 'AB 12 34 56 C'],
      ['UK phone numbers', '07700 900123'],
      ['IPv4 addresses', '192.0.2.10'],
    ])
    expect(cs.every((c) => c.accepted && c.reason)).toBe(true)
  })
  it('keeps the longer match where rules overlap', () => {
    const cs = detect([unit('Use https://admin:Pa55word@srv01.contoso.com/x')], { rules: ['credential-url', 'hostname', 'secret-url-credentials'] })
    // The secret wins its own span (higher priority); the URL rule loses the overlap.
    expect(cs.length).toBe(1)
    expect(cs[0].ruleId).toBe('secret-url-credentials')
  })
  it('resolveOverlaps prefers list, then search, then secrets, then longer', () => {
    const r = resolveOverlaps([
      { ruleId: 'hostname', start: 0, end: 10 },
      { ruleId: 'url', start: 0, end: 20 },
      { ruleId: 'list', start: 5, end: 8 },
      { ruleId: 'email', start: 30, end: 40 },
    ])
    expect(r.map((x) => x.ruleId)).toEqual(['list', 'email'])
  })
  it('a search is found alongside rules', () => {
    const cs = detect([unit('Project Falcon budget')], { rules: [], searches: [{ text: 'Falcon' }] })
    expect(cs[0]).toMatchObject({ type: 'Your searches', value: 'Falcon', source: 'find' })
  })
})

describe('review decisions', () => {
  const cs = detect([unit('jo@contoso.com, JO@contoso.com, 192.0.2.1', 'a'), unit('jo@contoso.com', 'b')], { rules: ['email', 'ipv4'] })
  it('accept or reject one, one value everywhere, or a whole type', () => {
    expect(setOne(cs, cs[0].id, false).filter((c) => !c.accepted).length).toBe(1)
    expect(setSameValue(cs, 'jo@contoso.com', false).filter((c) => !c.accepted).length).toBe(3)
    expect(setType(cs, 'IPv4 addresses', false).filter((c) => !c.accepted).map((c) => c.value)).toEqual(['192.0.2.1'])
  })
  it('groups by type in category order', () => {
    expect(groupByType(cs).map((g) => [g.type, g.items.length])).toEqual([['Email addresses', 3], ['IPv4 addresses', 1]])
  })
})

describe('text output styles', () => {
  const text = 'Jo emailed jo@contoso.com and jo@contoso.com again, then ann@contoso.com.'
  const spans = detect([unit(text)], { rules: ['email'] }).map((c) => ({ ...c }))
  it('bars', () => expect(replaceSpans(text, spans, 'bar')).toBe('Jo emailed ████████████ and ████████████ again, then ████████████.'))
  it('tags, with the reader’s label', () => {
    expect(replaceSpans(text, spans, 'tag')).toContain('[REDACTED] and [REDACTED]')
    expect(replaceSpans(text, spans.map((s) => ({ ...s, label: 's.40' })), 'tag')).toContain('[s.40]')
  })
  it('consistent placeholders', () => {
    expect(replaceSpans(text, spans, 'placeholder')).toBe('Jo emailed [EMAIL-1] and [EMAIL-1] again, then [EMAIL-2].')
  })
  it('placeholders are shared across units when the numbering is shared', () => {
    const n = new Map<string, string>()
    replaceSpans('a@contoso.com', [{ start: 0, end: 13, value: 'a@contoso.com', ruleId: 'email' }], 'placeholder', n)
    expect(replaceSpans('b@contoso.com a@contoso.com', [{ start: 0, end: 13, value: 'b@contoso.com', ruleId: 'email' }, { start: 14, end: 27, value: 'a@contoso.com', ruleId: 'email' }], 'placeholder', n)).toBe('[EMAIL-2] [EMAIL-1]')
  })
})

describe('text units', () => {
  it('column letters', () => {
    expect([0, 25, 26, 27, 701, 702].map(colLetters)).toEqual(['A', 'Z', 'AA', 'AB', 'ZZ', 'AAA'])
  })
  it('PDF page text joins items and maps matches back to boxes', () => {
    const u = pdfPageUnit(1, [
      { str: 'Email', transform: [10, 0, 0, 10, 72, 700], width: 25, height: 10 },
      { str: 'jo@contoso.com', transform: [10, 0, 0, 10, 100, 700], width: 70, height: 10, hasEOL: true },
      { str: 'Page 1', transform: [10, 0, 0, 10, 72, 680], width: 30, height: 10 },
    ])
    expect(u.text).toBe('Email jo@contoso.com\nPage 1')
    const [c] = detect([u], { rules: ['email'] })
    const rects = pdfRects(u, c.start, c.end)
    expect(rects.length).toBe(1)
    expect(rects[0].x).toBeCloseTo(100)
    expect(rects[0].w).toBeCloseTo(70)
    expect(describeLocation(u)).toBe('Page 1')
  })
  it('a word split across items is joined without a space', () => {
    const u = pdfPageUnit(2, [
      { str: 'conto', transform: [10, 0, 0, 10, 72, 700], width: 25, height: 10 },
      { str: 'so', transform: [10, 0, 0, 10, 97, 700], width: 10, height: 10 },
    ])
    expect(u.text).toBe('contoso')
  })
  it('Word paragraphs, Excel cells and text lines carry locations', async () => {
    const docx = await unitsFor('docx', await docxFixture())
    expect(docx.length).toBeGreaterThan(0)
    expect(docx.some((u) => u.location.kind === 'paragraph')).toBe(true)
    const xlsx = await unitsFor('xlsx', await xlsxFixture())
    const cell = xlsx.find((u) => u.location.kind === 'cell')!
    expect(describeLocation(cell)).toMatch(/^.+, [A-Z]+\d+/)
    const text = await unitsFor('text', new TextEncoder().encode('one\ntwo jo@contoso.com'))
    const [c] = detect(text, { rules: ['email'] })
    expect(describeLocation(text[0], c.start)).toBe('Line 2')
  })
})

describe('redact settings and boxes', async () => {
  const { boxFrom, clampBox, labelFor, parseLines, summary, itemsBand, carryDecisions } = await import('./redact')
  const { forStorage, newProject } = await import('./project')
  it('boxes are clamped to the page and work in any drag direction', () => {
    expect(boxFrom(0.5, 0.5, 0.2, 0.1)).toEqual({ x: 0.2, y: 0.1, w: 0.3, h: 0.4 })
    expect(clampBox({ x: 0.9, y: -0.2, w: 0.3, h: 0.1 })).toEqual({ x: 0.7, y: 0, w: 0.3, h: 0.1 })
  })
  it('labels follow the review setting', () => {
    expect(labelFor('none', ['s.40'])).toBeUndefined()
    expect(labelFor('redacted', ['s.40'])).toBe('Redacted')
    expect(labelFor('codes', ['s.40', 's.43'], 's.43')).toBe('s.43')
    expect(labelFor('codes', ['s.40', 's.43'], 'gone')).toBe('s.40')
  })
  it('list text, summaries and bands', () => {
    expect(parseLines(' Jo Bloggs \n\nJo Bloggs\nNorthwind')).toEqual(['Jo Bloggs', 'Northwind'])
    expect(summary([{ accepted: true }, { accepted: false }])).toBe('1 to redact, 1 left in')
    expect(summary([])).toBe('Nothing found yet')
    expect([0, 3, 20, 99, 500].map(itemsBand)).toEqual(['0', '1-5', '6-20', '21-100', '100+'])
  })
  it('decisions survive a re-run for the same match', () => {
    const cs = detect([unit('jo@contoso.com')], { rules: ['email'] })
    const kept = carryDecisions(cs, new Map([[cs[0].id, { accepted: false, label: 's.43' }]]))
    expect(kept[0]).toMatchObject({ accepted: false, label: 's.43' })
  })
  it('the reader’s lists are only stored when the project stores data', () => {
    const p = { ...newProject('p', 'now'), redactLists: { always: [{ text: 'Jo Bloggs' }], alwaysMatchCase: false, alwaysWholeWord: true, never: [], searches: [], custom: [] } }
    expect(forStorage(p).redactLists).toBeUndefined()
    expect(forStorage({ ...p, storeData: true }).redactLists?.always[0].text).toBe('Jo Bloggs')
  })
})
