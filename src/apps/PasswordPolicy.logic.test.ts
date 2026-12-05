import { describe, expect, it } from 'vitest'
import { DEFAULTS, assess, policyText, score, settings, type Policy } from './PasswordPolicy.logic'

const modern: Policy = { minLength: 15, maxLength: 0, mfa: 'all', complexity: false, expiryDays: 0, history: 5, blocklist: true, lockoutThreshold: 10, lockoutMinutes: 15, allowPaste: true, hints: false, securityQuestions: false, truncates: false, spaces: true }

describe('Password policy checker', () => {
  it('flags the classic legacy policy', () => {
    const f = assess(DEFAULTS)
    const v = Object.fromEntries(f.map((x) => [x.area, x.verdict]))
    expect(v).toMatchObject({ 'Minimum length': 'improve', 'Maximum length': 'conflict', 'Complexity rules': 'conflict', Expiry: 'conflict', Blocklist: 'conflict', 'Paste and password managers': 'conflict', 'Security questions': 'conflict' })
    expect(score(f)).toBeLessThan(40)
  })
  it('passes a NIST-aligned policy', () => {
    expect(assess(modern).every((x) => x.verdict === 'good')).toBe(true)
    expect(score(assess(modern))).toBe(100)
  })
  it('needs 15 characters only when the password is the only factor', () => {
    const len = (p: Policy) => assess(p).find((x) => x.area === 'Minimum length')!.verdict
    expect(len({ ...modern, minLength: 10, mfa: 'all' })).toBe('good')
    expect(len({ ...modern, minLength: 10, mfa: 'some' })).toBe('improve')
    expect(len({ ...modern, minLength: 6 })).toBe('conflict')
  })
  it('lockout thresholds', () => {
    const lo = (n: number) => assess({ ...modern, lockoutThreshold: n }).find((x) => x.area === 'Lockout and throttling')!.verdict
    expect([lo(0), lo(3), lo(10), lo(150)]).toEqual(['conflict', 'improve', 'good', 'conflict'])
  })
  it('generates settings and a policy statement', () => {
    expect(settings(modern)).toContain('-MinPasswordLength 12 -ComplexityEnabled $false -MaxPasswordAge 0')
    expect(settings({ ...modern, mfa: 'none' })).toContain("New-ADFineGrainedPasswordPolicy -Name 'Passphrase-15'")
    expect(policyText(modern)).toContain('at least 12 characters')
  })
})
