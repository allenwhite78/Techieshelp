import { describe, expect, it } from 'vitest'
import { PDFDocument } from 'pdf-lib'
import { batchLogCsv, logPdf } from './apply'
import { BUILT_IN, policyFileName, policyJson, readPolicy, toPolicy } from './policy'
import { DEFAULT_REDACT, EMPTY_LISTS } from './redact'
import { RULE_BY_ID } from './rules'

describe('policies', () => {
  it('built-in policies only use real rules', () => {
    for (const p of BUILT_IN) for (const id of p.settings.rules) expect(RULE_BY_ID.has(id), `${p.name}: ${id}`).toBe(true)
    expect(BUILT_IN.find((p) => p.name.startsWith('Logs'))!.settings.rules).toEqual(expect.arrayContaining(['ipv4', 'hostname', 'windows-account', 'secret-jwt', 'email']))
  })
  it('round-trips through JSON', () => {
    const p = toPolicy('DSAR standard (HR)', DEFAULT_REDACT, { ...EMPTY_LISTS, always: [{ text: 'Jo Bloggs' }], never: ['helpdesk@contoso.com'], custom: [{ id: 'e', name: 'Employee IDs', pattern: 'EMP-\\d{5}', flags: 'i' }], searches: [{ text: 'Falcon', regex: false, matchCase: false, wholeWord: true }] })
    const r = readPolicy(policyJson(p))
    expect(r.ok).toBe(true)
    if (r.ok) { expect(r.policy).toEqual(p); expect(r.warnings).toEqual([]) }
    expect(policyFileName(p)).toBe('dsar-standard-hr-policy.json')
  })
  it('refuses files that aren’t policies, and drops what it doesn’t understand', () => {
    expect(readPolicy('nope')).toEqual({ ok: false, reason: 'That isn’t a JSON file.' })
    expect(readPolicy('{"a":1}').ok).toBe(false)
    expect(readPolicy('{"format":"techieshelp-redact-policy","version":2}')).toMatchObject({ ok: false })
    const r = readPolicy(JSON.stringify({ format: 'techieshelp-redact-policy', version: 1, settings: { rules: ['email', 'made-up'], textStyle: 'weird', labelMode: 'codes', codes: ['s.40', 7] }, lists: { always: ['Jo Bloggs', { text: 'Sam Lee' }, 3], custom: [{ name: 'Bad', pattern: '(' }, { name: 'Empty', pattern: 'a*' }], searches: [{ text: '' }] } }))
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.policy.settings).toEqual({ rules: ['email'], textStyle: 'tag', labelMode: 'codes', codes: ['s.40'] })
    expect(r.policy.lists.always).toEqual([{ text: 'Jo Bloggs' }, { text: 'Sam Lee' }])
    expect(r.policy.lists.custom).toEqual([])
    expect(r.policy.lists.searches).toEqual([])
    expect(r.warnings).toHaveLength(3)
  })
})

describe('logs', () => {
  const rows = [{ type: 'Email addresses', rule: 'email', location: 'Page 1', source: 'rule', value: 'jo@contoso.com', label: 's.40' }]
  it('one CSV for a batch, with one header', () => {
    const csv = batchLogCsv([{ file: 'a.pdf', rows }, { file: 'b.docx', rows }])
    const lines = csv.trim().split('\r\n')
    expect(lines).toHaveLength(3)
    expect(lines[0].startsWith('File,')).toBe(true)
    expect(lines[2].startsWith('b.docx,1,')).toBe(true)
    expect(csv).not.toContain('jo@contoso.com')
  })
  it('a PDF log with no values, over as many pages as it needs', async () => {
    const many = Array.from({ length: 120 }, (_, i) => ({ ...rows[0], location: `Page ${i + 1} with a rather long location description that will not fit` }))
    const bytes = await logPdf('case – “final”.pdf', many, '120 items removed across 40 pages; none found in the output.', new Date('2026-12-18T20:00:00Z'))
    const doc = await PDFDocument.load(bytes)
    expect(doc.getPageCount()).toBeGreaterThan(1)
    const lib = await import('pdfjs-dist/legacy/build/pdf.mjs')
    const task = lib.getDocument({ data: bytes.slice(), verbosity: 0 })
    const d = await task.promise
    const text = (await (await d.getPage(1)).getTextContent()).items.map((x) => ('str' in x ? x.str : '')).join(' ')
    await task.destroy()
    expect(text).toContain('Redaction log')
    expect(text).toContain('Email addresses')
    expect(text).not.toContain('jo@contoso.com')
  })
})
