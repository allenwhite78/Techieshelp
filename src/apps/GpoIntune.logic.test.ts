import { describe, expect, it } from 'vitest'
import { MAPPINGS } from './GpoIntune.data'
import { SAMPLE_XML, analyse, conflicts, decode, lookup, norm, parseReport, search, summary, toCsv, toMarkdown, type Item } from './GpoIntune.logic'

const item = (p: Partial<Item>): Item => ({ gpo: 'G', scope: 'Computer', kind: 'template', name: '', value: '', category: '', ...p })

describe('GPO to Intune mapper: data', () => {
  it('has unique ids and well-formed CSP paths', () => {
    expect(new Set(MAPPINGS.map((m) => m.id)).size).toBe(MAPPINGS.length)
    expect(MAPPINGS.length).toBeGreaterThan(120)
    for (const m of MAPPINGS) if (m.csp) expect(m.csp, m.id).toMatch(/^\.\/(Device\/)?Vendor\/MSFT\/[A-Za-z]/)
  })
  it('has no duplicate names except where a category tells them apart', () => {
    const seen = new Map<string, Set<string>>()
    for (const m of MAPPINGS) for (const n of [m.gpo, ...(m.aliases ?? [])]) if (!m.category) seen.set(norm(n), (seen.get(norm(n)) ?? new Set()).add(m.id))
    expect([...seen].filter(([, ids]) => ids.size > 1)).toEqual([])
  })
})

describe('GPO to Intune mapper: parsing', () => {
  const items = parseReport(SAMPLE_XML)
  it('reads both GPOs, both scopes and every kind of setting', () => {
    expect(new Set(items.map((i) => i.gpo))).toEqual(new Set(['Contoso Workstation Baseline', 'Contoso Laptop Security']))
    expect(items.find((i) => i.kind === 'account' && i.name === 'MinimumPasswordLength')?.value).toBe('14')
    expect(items.find((i) => i.kind === 'right')).toMatchObject({ name: 'SeDenyRemoteInteractiveLogonRight', value: 'BUILTIN\\Guests' })
    expect(items.find((i) => i.name === 'Network security: LAN Manager authentication level')?.value).toBe('Send NTLMv2 response only. Refuse LM & NTLM')
    expect(items.find((i) => i.name === 'EnableGuestAccount')?.value).toBe('0')
    expect(items.find((i) => i.kind === 'audit' && i.name === 'Audit Logon')?.value).toBe('Success and failure')
    expect(items.find((i) => i.name === 'Turn off Autoplay')).toMatchObject({ value: 'Enabled; Turn off Autoplay on: All drives', category: 'Windows Components/AutoPlay Policies' })
    expect(items.find((i) => i.name === 'Drive Maps')).toMatchObject({ scope: 'User', value: 'H:' })
    expect(items.find((i) => i.name === 'Restricted Groups')?.value).toBe('BUILTIN\\Administrators')
    expect(items.filter((i) => i.scope === 'User').map((i) => i.name)).toContain('Prohibit access to Control Panel and PC settings')
  })
  it('decodes entities and ignores non-report text', () => {
    expect(decode('A &amp; B &#x41; &#66;')).toBe('A & B A B')
    expect(parseReport('hello')).toEqual([])
  })
})

describe('GPO to Intune mapper: mapping', () => {
  const rows = analyse(parseReport(SAMPLE_XML))
  const row = (name: string) => rows.find((r) => r.name === name)!
  it('maps exact matches, aliases and categories', () => {
    expect(row('MinimumPasswordLength')).toMatchObject({ target: 'catalog', csp: './Device/Vendor/MSFT/Policy/Config/DeviceLock/MinDevicePasswordLength', match: 'exact' })
    expect(row('Specify intranet Microsoft update service location').target).toBe('replace')
    expect(row('Specify the maximum log file size (KB)').csp).toMatch(/MaximumFileSizeSecurityLog$/)
    expect(row('Drive Maps').target).toBe('script')
    expect(row('Restricted Groups').target).toBe('endpoint')
    expect(row('Join Microsoft MAPS').target).toBe('endpoint')
    expect(row('EnableGuestAccount').csp).toMatch(/Accounts_EnableGuestAccountStatus$/)
  })
  it('falls back to general guidance', () => {
    expect(row('Turn off the Windows Welcome Experience')).toMatchObject({ target: 'catalog', match: 'general' })
    expect(lookup(item({ name: 'Anything', category: 'Microsoft Edge/Downloads' }))).toMatchObject({ match: 'category', intune: 'Settings catalog > Microsoft Edge > Downloads' })
    expect(lookup(item({ name: 'Disable all apps from Microsoft Store', category: 'Microsoft Word 2016/Options' })).mapping?.id).toBe('office')
    expect(lookup(item({ kind: 'extension', name: 'Mystery' })).target).toBe('none')
  })
  it('summarises and finds conflicts between GPOs', () => {
    const s = summary(rows)
    expect(s.gpos).toHaveLength(2)
    expect(s.total).toBe(rows.length)
    const c = conflicts(rows)
    expect(c).toHaveLength(1)
    expect(c[0].map((r) => r.value).sort()).toEqual(['10', '5'])
  })
  it('searches and exports', () => {
    expect(search('sedebugprivilege').map((m) => m.id)).toEqual(['ur-debug'])
    expect(search('', 'BitLocker').length).toBeGreaterThan(4)
    expect(search('', '', 'replace').every((m) => m.target === 'replace')).toBe(true)
    expect(toCsv(rows).split('\r\n')[0]).toBe('GPO,Scope,Setting,Value,Category,Intune approach,Where in Intune,CSP,Notes,Match')
    const md = toMarkdown(rows)
    expect(md).toContain('## Settings catalog')
    expect(md).toContain('## Conflicting values')
  })
})
