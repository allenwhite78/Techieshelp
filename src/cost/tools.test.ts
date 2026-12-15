import { describe, expect, it } from 'vitest'
import { nodeEngine } from '../engines/sql/node'
import { importFile } from './import/import'
import { sampleCsv } from './sample'
import { QUERY_LIBRARY, checkReadOnly, commitmentDates, commitmentIcs, csvName, monthlyReminderIcs, toCsv } from './tools'
import type { Commitment } from './business'

describe('SQL console guard', () => {
  it('allows reading queries', () => {
    for (const q of ['SELECT 1', 'select * from costs;', 'WITH a AS (SELECT 1) SELECT * FROM a', 'FROM costs LIMIT 5', 'DESCRIBE costs', "SELECT 'drop table x' AS s", '-- delete\nSELECT 1', 'SELECT replace(ServiceName, \'a\', \'b\') FROM costs'])
      expect(checkReadOnly(q), q).toBeNull()
  })
  it('refuses anything that changes the database or settings, and more than one statement', () => {
    expect(checkReadOnly('')).toMatch(/Type a query/)
    expect(checkReadOnly('DROP TABLE costs')).toMatch(/only reads/)
    expect(checkReadOnly('SELECT 1; DROP TABLE costs')).toMatch(/one query/)
    expect(checkReadOnly('WITH x AS (DELETE FROM costs RETURNING *) SELECT * FROM x')).toMatch(/DELETE/)
    expect(checkReadOnly('SET enable_external_access = true')).toMatch(/only reads/)
    expect(checkReadOnly("SELECT * FROM costs WHERE 1=1 /* x */ ; ATTACH 'y'")).toMatch(/one query/)
  })
  it('every library query passes the guard and runs on the sample', async () => {
    const e = await nodeEngine()
    const r = await importFile(e, 'f', new TextEncoder().encode(sampleCsv(new Date(Date.UTC(2026, 11, 14)))))
    if (!r.ok) throw new Error(r.error)
    for (const q of QUERY_LIBRARY) {
      expect(checkReadOnly(q.sql), q.id).toBeNull()
      const rows = await e.query(q.sql)
      expect(rows.length, q.id).toBeGreaterThan(0)
    }
  }, 60_000)
})

describe('CSV', () => {
  it('quotes, guards formulas and keeps numbers as numbers', () => {
    const csv = toCsv([{ a: 'x,y', b: 1.5, c: '=SUM(A1)', d: null, e: 'say "hi"', f: -3 }])
    expect(csv.startsWith('﻿')).toBe(true)
    expect(csv).toContain('a,b,c,d,e,f\r\n"x,y",1.5,\'=SUM(A1),,"say ""hi""",-3\r\n')
    expect(csvName('Contoso: prod', 'line-items', '2026-11')).toBe('contoso-prod-line-items-2026-11.csv')
  })
})

describe('calendar', () => {
  it('makes a 12-month repeating reminder on a day every month has', () => {
    const ics = monthlyReminderIcs('Contoso', 31, new Date(Date.UTC(2026, 11, 14)))
    expect(ics).toContain('DTSTART;VALUE=DATE:20261228')
    expect(ics).toContain('RRULE:FREQ=MONTHLY;COUNT=12')
    expect(monthlyReminderIcs('Contoso', 5, new Date(Date.UTC(2026, 11, 14)))).toContain('DTSTART;VALUE=DATE:20270105')
  })
  it('turns commitments with end dates into stable IT Calendar dates and an .ics', () => {
    const c: Commitment[] = [
      { id: 'ri-vm-erp', name: 'ERP VM reservation', type: 'Reservation', provider: 'Microsoft', ends: '2026-12-31', endsFromBill: true, used: 90, unused: 10, utilisation: 0.9, firstSeen: '2026-06-01' },
      { id: 'x', name: 'No date', type: 'Savings Plan', provider: 'AWS', endsFromBill: false, used: 1, unused: 0, utilisation: 1, firstSeen: '2026-06-01' },
    ]
    const d = commitmentDates('p1', 'Contoso', c)
    expect(d).toEqual([{ id: 'cost-p1-ri-vm-erp', title: 'Reservation ends: ERP VM reservation', date: '2026-12-31', type: 'contract', repeat: 'none', notes: expect.stringContaining('90%') }])
    expect(commitmentIcs('Contoso', d)).toContain('UID:cost-p1-ri-vm-erp@techieshelp.com')
  })
})

describe('browser engine decimals', () => {
  it('scales Arrow decimal digits into numbers', async () => {
    const { decimalNumber } = await import('../engines/sql/browser')
    expect(decimalNumber('110713', 2)).toBe(1107.13)
    expect(decimalNumber('-5', 2)).toBe(-0.05)
    expect(decimalNumber('42', 0)).toBe(42)
  })
})
