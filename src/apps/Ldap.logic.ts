import type { Source } from './kit/sources'

/** LDAP / Active Directory filter builder. */

export const LAST_CHECKED = 'December 2026'
export const STANDARDS = ['RFC 4515 (LDAP filters)']
export const SOURCES: Source[] = [
  { label: 'Search filter syntax (Microsoft)', url: 'https://learn.microsoft.com/windows/win32/adsi/search-filter-syntax' },
  { label: 'lockoutTime (Microsoft)', url: 'https://learn.microsoft.com/windows/win32/adschema/a-lockouttime' },
  { label: 'lastLogonTimestamp (Microsoft)', url: 'https://learn.microsoft.com/windows/win32/adschema/a-lastlogontimestamp' },
]

export type ObjectType = 'user' | 'computer' | 'group' | 'contact' | 'any'
export const OBJECT_FILTER: Record<ObjectType, string> = {
  user: '(objectCategory=person)(objectClass=user)',
  computer: '(objectCategory=computer)',
  group: '(objectCategory=group)',
  contact: '(objectClass=contact)',
  any: '',
}
export const CMDLET: Record<ObjectType, string> = { user: 'Get-ADUser', computer: 'Get-ADComputer', group: 'Get-ADGroup', contact: 'Get-ADObject', any: 'Get-ADObject' }

const BIT_AND = '1.2.840.113556.1.4.803'
const IN_CHAIN = '1.2.840.113556.1.4.1941'

/** RFC 4515 escaping for values. Keeps * when wildcards are allowed. */
export function esc(v: string, wildcard = false): string {
  return v.replace(/[\\()\0*]/g, (c) => (c === '*' && wildcard ? '*' : '\\' + c.charCodeAt(0).toString(16).padStart(2, '0')))
}

/** Windows FILETIME for "N days ago" (what lastLogonTimestamp and pwdLastSet store). */
export function fileTimeDaysAgo(days: number, now = Date.now()): string {
  return ((BigInt(Math.round(now - days * 86400000)) + 11644473600000n) * 10000n).toString()
}

export type CondKey = 'disabled' | 'enabled' | 'locked' | 'pwdNeverExpires' | 'pwdNotRequired' | 'inactive' | 'neverLoggedOn' | 'pwdOld' | 'mustChange' | 'memberOf' | 'memberOfNested' | 'adminCount' | 'hasSpn' | 'noDescription' | 'nameLike' | 'mailLike' | 'os' | 'expired' | 'emptyGroup' | 'custom'

export type Cond = { key: CondKey; label: string; for: ObjectType[]; needs?: 'days' | 'dn' | 'text'; placeholder?: string; props?: string[] }
export const CONDITIONS: Cond[] = [
  { key: 'disabled', label: 'Account is disabled', for: ['user', 'computer'] },
  { key: 'enabled', label: 'Account is enabled', for: ['user', 'computer'] },
  { key: 'locked', label: 'Locked out, now or since last sign-in (lockoutTime set)', for: ['user'], props: ['lockoutTime'] },
  { key: 'pwdNeverExpires', label: 'Password never expires', for: ['user'] },
  { key: 'pwdNotRequired', label: 'Password not required (PASSWD_NOTREQD)', for: ['user', 'computer'] },
  { key: 'inactive', label: 'No logon in the last N days', for: ['user', 'computer'], needs: 'days', placeholder: '90', props: ['lastLogonTimestamp'] },
  { key: 'neverLoggedOn', label: 'Never logged on', for: ['user', 'computer'], props: ['lastLogonTimestamp'] },
  { key: 'pwdOld', label: 'Password not changed in N days', for: ['user', 'computer'], needs: 'days', placeholder: '365', props: ['pwdLastSet'] },
  { key: 'mustChange', label: 'Must change password at next logon', for: ['user'], props: ['pwdLastSet'] },
  { key: 'memberOf', label: 'Direct member of group (DN)', for: ['user', 'computer', 'group', 'contact', 'any'], needs: 'dn', placeholder: 'CN=Finance,OU=Groups,DC=corp,DC=example,DC=com' },
  { key: 'memberOfNested', label: 'Member of group, including nested (DN)', for: ['user', 'computer', 'group', 'contact', 'any'], needs: 'dn', placeholder: 'CN=Domain Admins,CN=Users,DC=corp,DC=example,DC=com' },
  { key: 'adminCount', label: 'Protected by AdminSDHolder (adminCount=1)', for: ['user', 'group'], props: ['adminCount'] },
  { key: 'hasSpn', label: 'Has a service principal name (Kerberoastable if a user)', for: ['user', 'computer'], props: ['servicePrincipalName'] },
  { key: 'noDescription', label: 'Description is empty', for: ['user', 'computer', 'group'] },
  { key: 'nameLike', label: 'Name matches (* wildcard)', for: ['user', 'computer', 'group', 'contact', 'any'], needs: 'text', placeholder: 'svc_*' },
  { key: 'mailLike', label: 'Email matches (* wildcard)', for: ['user', 'group', 'contact'], needs: 'text', placeholder: '*@contoso.com', props: ['mail'] },
  { key: 'os', label: 'Operating system matches (* wildcard)', for: ['computer'], needs: 'text', placeholder: '*Server 2012*', props: ['operatingSystem'] },
  { key: 'expired', label: 'Account has expired', for: ['user'], props: ['accountExpires'] },
  { key: 'emptyGroup', label: 'Group has no members', for: ['group'] },
  { key: 'custom', label: 'Custom clause', for: ['user', 'computer', 'group', 'contact', 'any'], needs: 'text', placeholder: '(department=Sales)' },
]

export type Selected = { key: CondKey; value?: string }

export function clause(c: Selected, now = Date.now()): string | null {
  const v = (c.value ?? '').trim()
  const days = Math.max(0, Math.floor(Number(v) || 0))
  switch (c.key) {
    case 'disabled': return `(userAccountControl:${BIT_AND}:=2)`
    case 'enabled': return `(!(userAccountControl:${BIT_AND}:=2))`
    case 'locked': return '(lockoutTime>=1)'
    case 'pwdNeverExpires': return `(userAccountControl:${BIT_AND}:=65536)`
    case 'pwdNotRequired': return `(userAccountControl:${BIT_AND}:=32)`
    case 'inactive': return days ? `(lastLogonTimestamp<=${fileTimeDaysAgo(days, now)})` : null
    case 'neverLoggedOn': return '(!(lastLogonTimestamp=*))'
    case 'pwdOld': return days ? `(pwdLastSet<=${fileTimeDaysAgo(days, now)})` : null
    case 'mustChange': return '(pwdLastSet=0)'
    case 'memberOf': return v ? `(memberOf=${esc(v)})` : null
    case 'memberOfNested': return v ? `(memberOf:${IN_CHAIN}:=${esc(v)})` : null
    case 'adminCount': return '(adminCount=1)'
    case 'hasSpn': return '(servicePrincipalName=*)'
    case 'noDescription': return '(!(description=*))'
    case 'nameLike': return v ? `(|(sAMAccountName=${esc(v, true)})(name=${esc(v, true)}))` : null
    case 'mailLike': return v ? `(mail=${esc(v, true)})` : null
    case 'os': return v ? `(operatingSystem=${esc(v, true)})` : null
    case 'expired': return `(&(accountExpires>=1)(accountExpires<=${fileTimeDaysAgo(0, now)}))`
    case 'emptyGroup': return '(!(member=*))'
    case 'custom': return /^\(.*\)$/.test(v) && balanced(v) ? v : null
  }
}

export function balanced(s: string): boolean {
  let d = 0
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '\\') { i++; continue }
    if (s[i] === '(') d++
    if (s[i] === ')' && --d < 0) return false
  }
  return d === 0
}

export function buildFilter(type: ObjectType, conds: Selected[], mode: 'and' | 'or', now = Date.now()): string {
  const parts = conds.map((c) => clause(c, now)).filter((x): x is string => !!x)
  const base = OBJECT_FILTER[type]
  const body = parts.length > 1 && mode === 'or' ? `(|${parts.join('')})` : parts.join('')
  const all = base + body
  if (!all) return '(objectClass=*)'
  const count = (all.match(/^\(|\)\(/g) ?? []).length
  return count > 1 || (base && body) ? `(&${all})` : all
}

export function powershell(type: ObjectType, filter: string, searchBase: string, conds: Selected[]): string {
  const props = [...new Set(conds.flatMap((c) => CONDITIONS.find((x) => x.key === c.key)?.props ?? []))]
  const q = (s: string) => `'${s.replace(/'/g, "''")}'`
  const lines = [
    `${CMDLET[type]} -LDAPFilter ${q(filter)}${searchBase.trim() ? ` -SearchBase ${q(searchBase.trim())}` : ''}${props.length ? ` -Properties ${props.join(', ')}` : ''} |`,
    `  Select-Object Name, ${type === 'user' ? 'SamAccountName, Enabled, ' : type === 'computer' ? 'DNSHostName, Enabled, ' : ''}DistinguishedName${props.length ? ', ' + props.map((p) => (/(Timestamp|pwdLastSet|lockoutTime|accountExpires)/.test(p) ? `@{n='${p}';e={[datetime]::FromFileTime($_.${p})}}` : p)).join(', ') : ''} |`,
    `  Export-Csv .\\ad-report.csv -NoTypeInformation`,
  ]
  return lines.join('\n')
}

export function ldapsearch(filter: string, searchBase: string): string {
  return `ldapsearch -H ldaps://dc01.corp.example.com -D 'svc_ldap@corp.example.com' -W -b '${(searchBase.trim() || 'DC=corp,DC=example,DC=com').replace(/'/g, "'\\''")}' '${filter.replace(/'/g, "'\\''")}' cn sAMAccountName`
}
