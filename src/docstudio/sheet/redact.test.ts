import { describe, expect, it } from 'vitest'
import { columnPrefix, leftBehind } from './redact'
import { applyStep, describe as say, readStep, runRecipe, type Step } from './recipe'

const T = (columns: string[], ...rows: string[][]) => ({ columns, rows })
const people = T(['Full name', 'Email', 'Notes', 'Passport'],
  ['Jo Bloggs', 'jo@contoso.com', 'Rang on 07700 900123, ask for Jo Bloggs.', '123456789'],
  ['jo  bloggs', 'JO@contoso.com', 'Card 4111 1111 1111 1111', ''],
  ['Sam Patel', '', 'Prefers email', '987654321'])

describe('redact columns', () => {
  it('takes out whole columns, with the same placeholder for the same value', () => {
    const r = applyStep(people, { type: 'redact', cols: ['Full name', 'Email'], how: 'whole', style: 'placeholder' })
    expect(r.table.rows.map((x) => x.slice(0, 2))).toEqual([['[FULL-NAME-1]', '[EMAIL-1]'], ['[FULL-NAME-1]', '[EMAIL-1]'], ['[FULL-NAME-2]', '']])
    expect(r.summary).toBe('5 cells redacted')
    expect(people.rows[0][0]).toBe('Jo Bloggs')
  })
  it('uses the rules inside cells, reading the column name as context', () => {
    const r = applyStep(people, { type: 'redact', cols: ['Notes', 'Passport'], how: 'rules', style: 'tag' })
    expect(r.table.rows[0][2]).toBe('Rang on [REDACTED], ask for Jo Bloggs.')
    expect(r.table.rows[1][2]).toBe('Card [REDACTED]')
    expect(r.table.rows[2][2]).toBe('Prefers email')
    expect(r.table.rows.map((x) => x[3])).toEqual(['[REDACTED]', '', '[REDACTED]'])
    // The same digits in a column that says nothing about passports aren't touched.
    expect(applyStep(T(['Ref'], ['123456789']), { type: 'redact', cols: ['Ref'], how: 'rules', style: 'tag' }).table.rows).toEqual([['123456789']])
  })
  it('gives bars one length, so they don’t show how long the value was', () => {
    const r = applyStep(T(['n'], ['Al'], ['Bartholomew']), { type: 'redact', cols: ['n'], how: 'whole', style: 'bar' })
    expect(new Set(r.table.rows.map((x) => x[0])).size).toBe(1)
  })
  it('finds redacted values left in other columns', () => {
    const r = applyStep(people, { type: 'redact', cols: ['Full name'], how: 'whole', style: 'tag' })
    expect(leftBehind(r.table, r.removed!)).toEqual({ count: 1, items: [{ row: 0, col: 'Notes', value: 'jo bloggs' }] })
    const all = runRecipe(people, [{ type: 'redact', cols: ['Full name'], how: 'whole', style: 'tag' }, { type: 'replace', cols: ['Notes'], find: 'Jo Bloggs', with: '', pattern: false, matchCase: false, whole: false }])
    expect(leftBehind(all.at(-1)!.table, all[0].removed!).count).toBe(0)
    expect(leftBehind(T(['a'], ['Joanna Bloggs'], ['x']), ['Jo Bloggs', 'x']).count).toBe(0)
  })
  it('saves the step without any values', () => {
    const s: Step = { type: 'redact', cols: ['Full name'], how: 'rules', style: 'bar' }
    expect(readStep(JSON.parse(JSON.stringify(s)))).toEqual(s)
    expect(readStep({ type: 'redact', cols: [] })).toBeNull()
    expect(say(s)).toBe('Redact personal details and secrets found in Full name')
    expect([columnPrefix('Été / Naïve'), columnPrefix('名前')]).toEqual(['ETE-NAIVE', 'VALUE'])
  })
  it('handles 50,000 rows', () => {
    const t = T(['Name', 'Note'], ...Array.from({ length: 50_000 }, (_, i) => [`Person ${i}`, `Call 0770090${String(i % 10_000).padStart(4, '0')}`]))
    const at = performance.now()
    const r = runRecipe(t, [{ type: 'redact', cols: ['Name'], how: 'whole', style: 'placeholder' }, { type: 'redact', cols: ['Note'], how: 'rules', style: 'placeholder' }])
    expect(leftBehind(r[1].table, [...r[0].removed!, ...r[1].removed!]).count).toBe(0)
    expect(r[0].table.rows[49_999][0]).toBe('[NAME-50000]')
    const ms = performance.now() - at
    console.log('redact 50k', Math.round(ms))
    expect(ms).toBeLessThan(15_000)
  })
})
