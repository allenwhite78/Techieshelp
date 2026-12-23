import { describe, expect, it } from 'vitest'
import { compareTables, matchLists, mergeTables, safeName, splitTable, summarise, toNumber } from './combine'
import { DEFAULT_NEAR } from './duplicates'

const T = (columns: string[], ...rows: string[][]) => ({ columns, rows })

describe('match two lists', () => {
  const staff = T(['ID', 'Name'], ['001', 'Jo Smith'], ['002', 'Sam O’Brien'], ['', 'Nobody'], ['004', 'Alex McDonald'], ['001', 'Jo again'])
  const kit = T(['Staff ID', 'Laptop', 'Name'], ['001 ', 'A1', 'x'], ['001', 'A2', 'x'], ['009', 'Z9', 'x'], ['', 'Spare', ''])
  it('looks up the first match and lists what’s on one side only', () => {
    const r = matchLists(staff, kit, { on: [['ID', 'Staff ID']], bring: ['Laptop', 'Name'], near: null })!
    expect(r.all).toEqual(T(['ID', 'Name', 'Laptop', 'Name (2)'], ['001', 'Jo Smith', 'A1', 'x'], ['002', 'Sam O’Brien', '', ''], ['', 'Nobody', '', ''], ['004', 'Alex McDonald', '', ''], ['001', 'Jo again', 'A1', 'x']))
    expect(r.matched.rows).toHaveLength(2)
    expect(r.onlyLeft.rows.map((x) => x[1])).toEqual(['Sam O’Brien', 'Nobody', 'Alex McDonald'])
    // The repeat of 001 isn't "only there"; the blank one is.
    expect(r.onlyRight.rows.map((x) => x[1])).toEqual(['Z9', 'Spare'])
    expect(r).toMatchObject({ exact: 2, nearly: 0 })
    expect(r.notes.join(' ')).toMatch(/1 row in the other list repeats.*1 row here has nothing/)
  })
  it('matches on two columns, and never mixes them up', () => {
    const r = matchLists(T(['a', 'b'], ['x', 'yz'], ['xy', 'z']), T(['c', 'd', 'v'], ['XY', 'Z', '1']), { on: [['a', 'c'], ['b', 'd']], bring: ['v'], near: null })!
    expect(r.all.rows).toEqual([['x', 'yz', ''], ['xy', 'z', '1']])
  })
  it('takes the most alike near match, says how alike, and flags ties', () => {
    const r = matchLists(T(['Company'], ['Contosso Ltd'], ['Fabrikam'], ['Litware Inc'], ['Zzz']), T(['Co', 'Ref'], ['CONTOSO LIMITED', '1'], ['Fabrikam', '2'], ['Inc, Litware', '3'], ['Contoooooso Limited', '4']), { on: [['Company', 'Co']], bring: ['Ref'], near: DEFAULT_NEAR })!
    expect(r.all.columns).toEqual(['Company', 'Match', 'Ref'])
    expect(r.all.rows).toEqual([['Contosso Ltd', '93% alike', '1'], ['Fabrikam', 'Exact', '2'], ['Litware Inc', 'Same words', '3'], ['Zzz', 'None', '']])
    const tie = matchLists(T(['n'], ['abcdefghij']), T(['n'], ['abcdefghix'], ['abcdefghiy']), { on: [['n', 'n']], bring: [], near: { ...DEFAULT_NEAR, alike: 0.9 } })!
    expect(tie.all.rows[0][1]).toBe('90% alike, more than one')
    expect(tie.notes.join(' ')).toMatch(/more than one equally good/)
  })
  it('stops when too much is alike', () => {
    const many = T(['n'], ...Array.from({ length: 3000 }, (_, i) => [`Person ${i} Example`]))
    expect(matchLists(many, T(['n'], ...Array.from({ length: 3000 }, (_, i) => [`Person ${i} Exampl`])), { on: [['n', 'n']], bring: [], near: DEFAULT_NEAR }, 10_000)).toBeNull()
  })
})

describe('compare two versions', () => {
  it('lists changed cells, added and removed rows, and columns only one side has', () => {
    const r = compareTables(T(['ID', 'Name', 'Old'], ['1', 'Jo', 'a'], ['2', 'Sam', 'b'], ['3', 'Al', 'c']), T(['Name', 'id', 'New'], ['Jo', '1', 'q'], ['Samuel', '2', 'r'], ['Pat', '4', 's']), ['ID'])
    expect(r.changed).toEqual(T(['ID', 'Column', 'Before', 'After'], ['2', 'Name', 'Sam', 'Samuel']))
    expect(r.added.rows).toEqual([['Pat', '4', 's']])
    expect(r.removed.rows).toEqual([['3', 'Al', 'c']])
    expect(r).toMatchObject({ changedRows: 1, same: 1 })
    expect(r.notes).toEqual(['Only in the old version: Old. That column wasn’t compared.', 'Only in the new version: New. That column wasn’t compared.'])
  })
  it('pairs repeated keys in order and says so', () => {
    const r = compareTables(T(['k', 'v'], ['a', '1'], ['a', '2']), T(['k', 'v'], ['a', '1'], ['a', '3'], ['a', '4']), ['k'])
    expect(r.changed.rows).toEqual([['a', 'v', '2', '3']])
    expect(r.added.rows).toEqual([['a', '4']])
    expect(r.notes.join()).toMatch(/shares a key/)
  })
  it('can ignore capitals and spaces', () => {
    const [a, b] = [T(['k', 'v'], ['1', 'York ']), T(['k', 'v'], ['1', 'YORK'])]
    expect(compareTables(a, b, ['k']).changedRows).toBe(1)
    expect(compareTables(a, b, ['k'], { loose: true }).changedRows).toBe(0)
  })
})

describe('merge and split', () => {
  it('lines columns up by name and says what’s missing', () => {
    const r = mergeTables([{ name: 'jan.csv', table: T(['A', 'B'], ['1', '2']) }, { name: 'feb.csv', table: T(['b', 'C'], ['3', '4']) }], { source: true })
    expect(r.table).toEqual(T(['Source file', 'A', 'B', 'C'], ['jan.csv', '1', '2', ''], ['feb.csv', '', '3', '4']))
    expect(r.notes).toEqual(['jan.csv has no C. Left blank for its rows.', 'feb.csv has no A. Left blank for its rows.'])
  })
  it('splits by value with file names every system accepts, losing no rows', () => {
    const t = T(['Site', 'n'], ['York', '1'], ['york ', '2'], ['A/B: "x"', '3'], ['', '4'], ['CON', '5'], ['A-B- -x-', '6'], ['../etc', '7'])
    const r = splitTable(t, 'Site')
    expect(r.map((p) => p.name)).toEqual(['York', 'A-B- -x-', 'blank', '_CON', 'A-B- -x- (2)', '..-etc'])
    expect(r.flatMap((p) => p.table.rows)).toHaveLength(7)
    expect(['a.', 'x'.repeat(200), '...', 'com1.txt'].map(safeName)).toEqual(['a', 'x'.repeat(80), '_blank', '_com1.txt'])
  })
})

describe('summarise', () => {
  it('reads numbers as people type them, and refuses unclear ones', () => {
    expect(['£1,234.50', '(12)', '5%', '-3', '-£4', '£-4', '.5', '1 000', '12€'].map(toNumber)).toEqual([1234.5, -12, 0.05, -3, -4, -4, 0.5, 1000, 12])
    for (const v of ['1.234,50', '12/5', 'n/a', '', '1,23', '(-3)', '1e5', '12 items', '--3']) expect(toNumber(v), v).toBeNull()
  })
  const t = T(['Site', 'When', 'Cost'], ['York', '2026-12-01', '£0.10'], ['york', '2026-12-31', '£0.20'], ['Leeds', '2027-01-02', '£5'], ['Leeds', '2027-01-03', 'tbc'], ['', '2027-01-04', ''])
  it('groups, totals and orders', () => {
    const s = summarise(t, { by: ['Site'], measure: 'sum', of: 'Cost', period: 'value', order: 'biggest' })
    expect(s.table).toEqual(T(['Site', 'Sum of Cost', 'Rows'], ['Leeds', '5', '2'], ['York', '0.3', '2'], ['', '', '1']))
    expect(s.bars).toEqual([{ label: 'Leeds', value: 5 }, { label: 'York', value: 0.3 }])
    expect(s.notes).toEqual(['1 cell in Cost isn’t a number and was left out.', '1 cell in Cost is blank and was left out.'])
    expect(summarise(t, { by: ['Site'], measure: 'average', of: 'Cost', period: 'value', order: 'name' }).table.rows.map((r) => r[1])).toEqual(['', '5', '0.15'])
  })
  it('groups dates by month, and warns about mixed currencies and unread dates', () => {
    expect(summarise(t, { by: ['When'], measure: 'count', of: '', period: 'month', order: 'name' }).table.rows).toEqual([['2026-12', '2'], ['2027-01', '3']])
    expect(summarise(T(['a', 'b'], ['x', '£1'], ['x', '$1']), { by: ['a'], measure: 'max', of: 'b', period: 'value', order: 'name' }).notes[0]).toMatch(/mixes currencies/)
    expect(summarise(T(['a'], ['01/02/2026']), { by: ['a'], measure: 'count', of: '', period: 'year', order: 'name' }).notes[0]).toMatch(/Standardise/)
  })
})
