import { describe, expect, it } from 'vitest'
import { policy, settings, toJson, toPowerShell, validate, type Spec } from './IntuneCompliance.logic'

const base: Spec = { level: 'standard', windows: true, macos: true, ios: true, android: true, winOs: '10.0.19045', macOs: '15.0', iosOs: '18.0', androidOs: '13.0', graceHours: 24, mde: false, prefix: 'CP' }
const keys = (p: Parameters<typeof settings>[0], s: Spec) => settings(p, s).map((r) => r.key)

describe('Intune compliance baseline', () => {
  it('adds settings as the level rises', () => {
    expect(keys('windows', { ...base, level: 'basic' })).not.toContain('secureBootEnabled')
    expect(keys('windows', base)).toContain('secureBootEnabled')
    expect(keys('windows', base)).not.toContain('tpmRequired')
    expect(keys('windows', { ...base, level: 'strict' })).toContain('tpmRequired')
    expect(settings('ios', { ...base, level: 'strict' }).find((r) => r.key === 'passcodeMinimumLength')?.value).toBe(8)
  })
  it('only adds Defender risk at standard and above', () => {
    expect(keys('windows', { ...base, level: 'basic', mde: true })).not.toContain('deviceThreatProtectionEnabled')
    expect(settings('windows', { ...base, level: 'strict', mde: true }).find((r) => r.key === 'deviceThreatProtectionRequiredSecurityLevel')?.value).toBe('secured')
  })
  it('builds a Graph body with the right type and a block action', () => {
    const p = policy('android', base) as Record<string, unknown> & { scheduledActionsForRule: { scheduledActionConfigurations: { gracePeriodHours: number }[] }[] }
    expect(p['@odata.type']).toBe('#microsoft.graph.androidWorkProfileCompliancePolicy')
    expect(p.osMinimumVersion).toBe('13.0')
    expect(p.scheduledActionsForRule[0].scheduledActionConfigurations[0].gracePeriodHours).toBe(24)
    expect(JSON.parse(toJson(base))).toHaveLength(4)
  })
  it('validates versions and platforms', () => {
    expect(validate(base)).toEqual([])
    expect(validate({ ...base, winOs: 'latest' })[0]).toMatch(/Windows/)
    expect(validate({ ...base, level: 'basic', winOs: 'latest' })).toEqual([])
    expect(validate({ ...base, windows: false, macos: false, ios: false, android: false })).toContain('Choose at least one platform.')
    expect(validate({ ...base, prefix: "a'b" })[0]).toMatch(/quotes/)
  })
  it('writes PowerShell with one here-string per policy', () => {
    const ps = toPowerShell({ ...base, ios: false, android: false })
    expect(ps.match(/@'\n/g)).toHaveLength(2)
    expect(ps).toContain('Invoke-MgGraphRequest -Method POST -Uri $uri')
  })
  it('uses the beta endpoint and asks for up-to-date signatures', () => {
    expect(toPowerShell(base)).toContain('graph.microsoft.com/beta/deviceManagement')
    expect(settings('windows', { ...base, level: 'strict' }).find((r) => r.key === 'signatureOutOfDate')?.value).toBe(true)
  })
})
