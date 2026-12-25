import { describe, expect, it } from 'vitest'
import { CATEGORIES, EMPTY, SAMPLE, azureLifecycle, checks, csv, human, markdown, s3Lifecycle, schedule, sql, where } from './Retention.logic'

describe('retention planner', () => {
  it('has a sane catalogue', () => {
    expect(new Set(CATEGORIES.map((c) => c.id)).size).toBe(CATEGORIES.length)
    for (const c of CATEGORIES) { expect(c.months).toBeGreaterThan(0); expect(c.source.length).toBeGreaterThan(5) }
    expect(CATEGORIES.find((c) => c.id === 'nmw')!.months).toBe(72)
    expect(CATEGORIES.find((c) => c.id === 'holiday')!.basis).toBe('statutory')
  })
  it('works out locations and periods', () => {
    expect(where('hr.employees')).toBe('table')
    expect(where('s3://b/p/')).toBe('s3')
    expect(where('https://acct.blob.core.windows.net/c/x/')).toBe('azure')
    expect(where('abfss://c@acct.dfs.core.windows.net/x')).toBe('azure')
    expect(where('SharePoint HR site')).toBe('other')
    expect(human(72)).toBe('6 years')
    expect(human(1)).toBe('1 month')
    const s = schedule(SAMPLE)
    expect(s.find((r) => r.dataset.name === 'Applicants')!.months).toBe(12)
    expect(s.find((r) => r.dataset.name === 'Payroll history')!.months).toBe(72)
  })
  it('writes SQL per dialect with holds and anonymisation', () => {
    const q = sql(SAMPLE)
    expect(q).toContain("DELETE FROM hr.employees WHERE left_on < CURRENT_DATE - INTERVAL '72 months 30 days' AND COALESCE(legal_hold, FALSE) = FALSE;")
    expect(q).toContain('UPDATE sales.customers SET first_name = NULL, last_name = NULL, email = NULL, phone = NULL, address_line1 = NULL, postcode = NULL, anonymised_at = CURRENT_TIMESTAMP')
    expect(q).toContain("pay_date < CURRENT_DATE - INTERVAL '84 months 30 days'") // 72 + 12 tax year, and the grace period
    expect(q).not.toContain('web-events')
    expect(sql({ ...SAMPLE, dialect: 'bigquery' })).toContain('CAST(left_on AS DATE) < DATE_SUB(DATE_SUB(CURRENT_DATE(), INTERVAL 72 MONTH), INTERVAL 30 DAY) AND COALESCE(legal_hold, FALSE) = FALSE')
    expect(sql({ ...SAMPLE, dialect: 'snowflake' })).toContain('DATEADD(day, -30, DATEADD(month, -72, CURRENT_DATE()))')
    expect(sql(EMPTY)).toContain('No database tables')
  })
  it('keeps held rows in every dialect, and out of the archive copy', () => {
    const ds = (action: 'archive' | 'review', location: string, category = 'vat') => ({ name: 'Invoices', category, location, dateColumn: 'issued_at', months: category === 'cctv' ? 1 : 0, action, personalColumns: '', reason: '' })
    const q = sql({ ...EMPTY, dialect: 'sqlserver', datasets: [ds('archive', 'fin.invoices')] })
    expect(q).not.toContain('FALSE')
    expect(q.match(/COALESCE\(legal_hold, 0\) = 0;/g)).toHaveLength(2) // the copy and the delete
    expect(s3Lifecycle({ ...EMPTY, datasets: [ds('review', 's3://b/x/')] })).toEqual([])
    const short = JSON.parse(s3Lifecycle({ ...EMPTY, datasets: [ds('archive', 's3://b/x/', 'cctv')] })[0].json).Rules[0]
    expect(short.Transitions).toBeUndefined()
    expect(short.Expiration.Days).toBe(61)
  })
  it('writes lifecycle rules', () => {
    const s3 = s3Lifecycle(SAMPLE)
    expect(s3).toHaveLength(1)
    const j = JSON.parse(s3[0].json)
    expect(s3[0].bucket).toBe('contoso-datalake')
    expect(j.Rules[0]).toMatchObject({ Status: 'Enabled', Filter: { Prefix: 'raw/web-events/' }, Expiration: { Days: 427 + 30 } })
    const az = azureLifecycle(SAMPLE)
    const a = JSON.parse(az[0].json)
    expect(az[0].account).toBe('contosocctv')
    expect(a.rules[0].definition.filters.prefixMatch).toEqual(['exports/'])
    expect(a.rules[0].definition.actions.baseBlob.delete.daysAfterModificationGreaterThan).toBe(31 + 30)
    expect(a.rules[0].type).toBe('Lifecycle')
  })
  it('checks periods against the law and practice', () => {
    const t = checks(SAMPLE).map((a) => a.text).join('\n')
    expect(t).toMatch(/Holiday bookings: 3 years is shorter than the legal minimum of 6 years/)
    expect(t).toMatch(/No backup entry/)
    const bad = checks({ ...EMPTY, datasets: [{ name: 'X', category: 'marketing', location: 's3://b/x/', dateColumn: '', months: 120, action: 'anonymise', personalColumns: 'email', reason: '' }] }).map((a) => a.text).join('\n')
    expect(bad).toMatch(/well beyond the usual 2 years/)
    expect(bad).toMatch(/lifecycle rules count from when a file was written/)
    expect(bad).toMatch(/pseudonymised, not anonymous/)
    expect(bad).toMatch(/No owner/)
    expect(checks(EMPTY)[0].level).toBe('info')
  })
  it('exports schedule as CSV and Markdown', () => {
    const c = csv(SAMPLE).split('\n')
    expect(c[0]).toBe('Dataset,Record type,Location,Keep for,Starting,Then,Basis,Source,Reason for a different period')
    expect(c).toHaveLength(SAMPLE.datasets.length + 2)
    const m = markdown(SAMPLE)
    expect(m).toContain('# Data retention schedule: Contoso Ltd')
    expect(m).toContain('| Leavers’ HR files | Personnel files, contracts and training | 6 years | after employment ends | delete | practice |')
  })
})
