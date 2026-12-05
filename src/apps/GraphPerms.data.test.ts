import { describe, expect, it } from 'vitest'
import { CALLS, connect, needsAdminConsent, search } from './GraphPerms.data'

describe('Graph permission finder', () => {
  it('every call has at least one permission and a cmdlet', () => {
    for (const c of CALLS) { expect(c.delegated || c.application, c.what).toBeTruthy(); expect(c.cmdlet).toMatch(/-Mg/); expect(c.path.startsWith('/')).toBe(true) }
  })
  it('searches by path, cmdlet and words', () => {
    expect(search('auditLogs/signIns', 'all')[0].application).toBe('AuditLog.Read.All')
    expect(search('Send-MgUserMail', 'all')).toHaveLength(1)
    expect(search('bitlocker', 'all')[0].application).toBeNull()
  })
  it('admin consent and connect commands', () => {
    expect(needsAdminConsent('User.Read', 'delegated')).toBe(false)
    expect(needsAdminConsent('User.Read.All', 'delegated')).toBe(true)
    expect(needsAdminConsent('Mail.Send', 'application')).toBe(true)
    expect(connect(search('user', 'Users').slice(0, 2), 'delegated')).toBe('Connect-MgGraph -Scopes "User.Read", "User.ReadBasic.All"')
  })
})
