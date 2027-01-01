import { describe, expect, it } from 'vitest'
import { DEFAULTS, checklist, markdown, powershell } from './Jml.logic'

describe('joiner, mover, leaver checklist', () => {
  it('leaver blocks sign-in first and converts the mailbox', () => {
    const c = checklist(DEFAULTS)
    expect(c[0].step).toMatch(/Block sign-in/)
    expect(c.some((x) => /Convert the mailbox/.test(x.step))).toBe(true)
    const ps = powershell(DEFAULTS)
    expect(ps.indexOf('AccountEnabled:$false')).toBeLessThan(ps.indexOf('Set-Mailbox'))
    expect(ps).toContain('Set-Mailbox -Identity "alex.taylor@contoso.com" -Type Shared')
    expect(ps.indexOf('Set-Mailbox')).toBeLessThan(ps.indexOf('RemoveLicenses $skus'))
  })
  it('immediate leaver and admin extras', () => {
    const c = checklist({ ...DEFAULTS, immediate: true, role: 'admin' })
    expect(c[0].when).toBe('Leaving time')
    expect(c.some((x) => /rotate any shared/.test(x.step))).toBe(true)
  })
  it('joiner uses groups, TAP and contractor expiry', () => {
    const j = { ...DEFAULTS, stage: 'joiner' as const, role: 'contractor' as const }
    expect(checklist(j).some((x) => /account expiry/.test(x.step))).toBe(true)
    const ps = powershell(j)
    expect(ps).toContain("displayName eq 'Sales - UK'")
    expect(ps).toContain('New-MgUserAuthenticationTemporaryAccessPassMethod')
  })
  it('mover removes old groups; names with quotes are escaped', () => {
    const ps = powershell({ ...DEFAULTS, stage: 'mover', oldGroups: "O'Brien's Team" })
    expect(ps).toContain("displayName eq 'O''Brien''s Team'")
    expect(markdown({ ...DEFAULTS, stage: 'mover' })).toContain('# Mover checklist')
  })
  it('asks for the permissions it uses, and escapes $ in values', () => {
    expect(powershell({ ...DEFAULTS, stage: 'joiner', role: 'contractor' })).toContain('User-LifeCycleInfo.ReadWrite.All')
    expect(powershell(DEFAULTS)).not.toContain('left Contoso')
    expect(powershell({ ...DEFAULTS, upn: 'a$b@contoso.com' })).toContain('a`$b@contoso.com')
  })
})
