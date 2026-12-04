import { describe, expect, it } from 'vitest'
import { balanced, buildFilter, clause, esc, fileTimeDaysAgo, powershell } from './Ldap.logic'

const NOW = Date.UTC(2026, 11, 4)

describe('LDAP filter builder', () => {
  it('escapes values per RFC 4515', () => {
    expect(esc('Sales (UK)*')).toBe('Sales \\28UK\\29\\2a')
    expect(esc('svc_*', true)).toBe('svc_*')
    expect(esc('a\\b')).toBe('a\\5cb')
  })
  it('makes FILETIME thresholds', () => {
    expect(fileTimeDaysAgo(0, Date.UTC(2024, 11, 4))).toBe('133777440000000000')
  })
  it('builds common filters', () => {
    expect(buildFilter('user', [{ key: 'disabled' }], 'and')).toBe('(&(objectCategory=person)(objectClass=user)(userAccountControl:1.2.840.113556.1.4.803:=2))')
    expect(buildFilter('user', [{ key: 'enabled' }, { key: 'inactive', value: '90' }], 'and', NOW)).toBe(`(&(objectCategory=person)(objectClass=user)(!(userAccountControl:1.2.840.113556.1.4.803:=2))(lastLogonTimestamp<=${fileTimeDaysAgo(90, NOW)}))`)
    expect(buildFilter('computer', [], 'and')).toBe('(objectCategory=computer)')
    expect(buildFilter('any', [{ key: 'hasSpn' }], 'and')).toBe('(servicePrincipalName=*)')
    expect(buildFilter('any', [], 'and')).toBe('(objectClass=*)')
    expect(buildFilter('group', [{ key: 'emptyGroup' }, { key: 'noDescription' }], 'or')).toBe('(&(objectCategory=group)(|(!(member=*))(!(description=*))))')
  })
  it('uses the in-chain rule for nested membership and ignores incomplete input', () => {
    expect(clause({ key: 'memberOfNested', value: 'CN=Domain Admins,CN=Users,DC=corp,DC=com' })).toBe('(memberOf:1.2.840.113556.1.4.1941:=CN=Domain Admins,CN=Users,DC=corp,DC=com)')
    expect(clause({ key: 'inactive', value: '' })).toBeNull()
    expect(clause({ key: 'custom', value: '(department=Sales' })).toBeNull()
    expect(balanced('(a=\\28)')).toBe(true)
  })
  it('writes PowerShell with the right cmdlet and properties', () => {
    const ps = powershell('user', '(x=1)', 'OU=Staff,DC=corp,DC=com', [{ key: 'inactive', value: '30' }])
    expect(ps).toContain("Get-ADUser -LDAPFilter '(x=1)' -SearchBase 'OU=Staff,DC=corp,DC=com' -Properties lastLogonTimestamp")
    expect(ps).toContain('[datetime]::FromFileTime($_.lastLogonTimestamp)')
  })
})
