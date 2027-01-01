import { describe, expect, it } from 'vitest'
import { SAMPLE, check, powershell, table } from './Purview.logic'

describe('Purview label planner', () => {
  it('the sample is valid', () => {
    expect(check(SAMPLE)).toEqual([])
  })
  it('PowerShell creates parents before children and publishes everything', () => {
    const ps = powershell(SAMPLE)
    expect(ps.indexOf('-Name "Confidential"')).toBeLessThan(ps.indexOf('-Name "Confidential-All-Employees"'))
    expect(ps).toContain('-ParentId (Get-Label -Identity "Confidential").Guid')
    expect(ps).toContain('-EncryptionProtectionType UserDefined')
    expect(ps).toContain('New-ComplianceTag -Name "Finance records – 7 years" -RetentionAction KeepAndDelete -RetentionDuration 2555 -RetentionType CreationAgeInDays -IsRecordLabel $true')
    expect(ps).toContain('-PublishComplianceTag "Finance records – 7 years,HR records – 6 years,')
  })
  it('flags common mistakes', () => {
    const bad = { ...SAMPLE, sens: [...SAMPLE.sens, { name: 'Public2', parent: '', tooltip: '', encrypt: true, footer: '', watermark: '', audience: '' }, { name: 'Extra', parent: '', tooltip: 'x', encrypt: false, footer: '', watermark: '', audience: '' }, { name: 'Orphan', parent: 'Nope', tooltip: 'x', encrypt: false, footer: '', watermark: '', audience: '' }] }
    const msgs = check(bad).map((x) => x.msg)
    expect(msgs.some((m) => /no more than five/.test(m))).toBe(true)
    expect(msgs.some((m) => /isn’t a top-level label/.test(m))).toBe(true)
    expect(msgs.some((m) => /doesn’t say who can open/.test(m))).toBe(true)
    expect(check({ ...SAMPLE, ret: [{ name: 'X', years: 0, action: 'delete', trigger: 'created', record: false }] })[0].msg).toMatch(/1–100 years/)
  })
  it('summary table', () => {
    expect(table(SAMPLE)).toContain('| Confidential › Specific People |')
  })
  it('makes a label with labels inside it a group, and doesn’t publish the group', () => {
    const ps = powershell(SAMPLE)
    expect(ps).toMatch(/-Name "Confidential" .* -IsLabelGroup\n/)
    expect(ps).not.toMatch(/-Labels [^\n]*"Confidential"[,\s]/)
  })
})
