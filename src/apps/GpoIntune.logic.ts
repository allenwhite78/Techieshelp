import { MAPPINGS, TARGET_LABEL, type Mapping, type Target } from './GpoIntune.data'

export type Kind = 'template' | 'account' | 'security' | 'right' | 'audit' | 'firewall' | 'preference' | 'extension'
export type Item = { gpo: string; scope: 'Computer' | 'User'; kind: Kind; name: string; value: string; category: string }
export type Row = Item & { mapping?: Mapping; target: Target; intune: string; csp: string; note: string; match: 'exact' | 'category' | 'general' }

const ENT: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }
export const decode = (s: string) => s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e: string) => (e[0] === '#' ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : ENT[e] ?? m)).trim()
const first = (xml: string, tag: string) => { const m = xml.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([^<]*)</${tag}>`)); return m ? decode(m[1]) : '' }
const blocks = (xml: string, tag: string) => [...xml.matchAll(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, 'g'))].map((m) => m[1])
const attrs = (xml: string, tag: string, attr: string) => [...xml.matchAll(new RegExp(`<${tag}\\b[^>]*\\s${attr}="([^"]*)"`, 'g'))].map((m) => decode(m[1]))

const AUDIT = ['No auditing', 'Success', 'Failure', 'Success and failure']
const FOLDERS: Record<string, string> = {
  '{B4BFCC3A-DB2C-424C-B029-7FE99A87C641}': 'Desktop',
  '{FDD39AD0-238F-46AF-ADB4-6C85480369C7}': 'Documents',
  '{33E71FF3-ED2D-4D6D-A4A5-D4F4F98A2B1A}': 'Pictures',
  '{625B53C3-AB48-4EC1-BA1F-A1EF4146FC19}': 'Start Menu',
  '{1777F761-68AD-4D8A-87BD-30B759FA33DD}': 'Favorites',
  '{374DE290-123F-4565-9164-39C4925E467B}': 'Downloads',
  '{3EB685DB-65F9-4CF6-A03A-E3EF65729F3D}': 'AppData (Roaming)',
}

/** Parse Get-GPOReport -ReportType Xml output (one GPO or -All). */
export function parseReport(raw: string): Item[] {
  // Drop namespace prefixes (q1:, q2: …) so tags can be matched by local name.
  const xml = raw.replace(/<(\/?)[A-Za-z_][\w.-]*:/g, '<$1').replace(/<!--[\s\S]*?-->/g, '')
  const gpos = blocks(xml, 'GPO')
  const items: Item[] = []
  for (const g of gpos.length ? gpos : [xml]) {
    const gpo = first(g.split(/<(Computer|User)>/)[0], 'Name') || 'GPO'
    for (const scope of ['Computer', 'User'] as const) {
      for (const sec of blocks(g, scope)) {
        for (const ext of [...sec.matchAll(/<Extension\b([^>]*)>([\s\S]*?)<\/Extension>/g)]) {
          const type = (ext[1].match(/type="(?:[\w]+:)?([^"]+)"/)?.[1] ?? '').trim()
          const body = ext[2]
          const add = (kind: Kind, name: string, value = '', category = '') => name && items.push({ gpo, scope, kind, name, value, category })
          for (const p of blocks(body, 'Policy')) {
            const subs = ['DropDownList', 'Numeric', 'EditText', 'CheckBox'].flatMap((t) => blocks(p, t).map((b) => {
              const v = b.match(/<Value>([\s\S]*?)<\/Value>/)?.[1] ?? ''
              const val = first(v, 'Name') || decode(v.replace(/<[^>]+>/g, '')) || first(b, 'State')
              return `${first(b, 'Name').replace(/:$/, '')}: ${val}`
            }))
            add('template', first(p, 'Name'), [first(p, 'State'), ...subs.slice(0, 3)].filter(Boolean).join('; '), first(p, 'Category'))
          }
          for (const a of blocks(body, 'Account')) add('account', first(a, 'Name'), first(a, 'SettingNumber') || first(a, 'SettingBoolean') || first(a, 'SettingString'))
          for (const s of blocks(body, 'SecurityOptions')) {
            const disp = s.match(/<Display>([\s\S]*?)<\/Display>/)?.[1] ?? ''
            const name = first(disp, 'Name') || first(s, 'SystemAccessPolicyName') || first(s, 'KeyName').split('\\').pop() || ''
            add('security', name, first(disp, 'DisplayString') || first(disp, 'DisplayNumber') || first(disp, 'DisplayBoolean') || first(s, 'SettingString') || first(s, 'SettingNumber'))
          }
          for (const r of blocks(body, 'UserRightsAssignment')) add('right', first(r, 'Name'), blocks(r, 'Member').map((m) => first(m, 'Name')).filter(Boolean).join(', '))
          for (const a of blocks(body, 'AuditSetting')) add('audit', first(a, 'SubcategoryName'), AUDIT[Number(first(a, 'SettingValue'))] ?? first(a, 'SettingValue'))
          for (const rg of blocks(body, 'RestrictedGroups')) add('preference', 'Restricted Groups', first(rg, 'Name'))
          if (/Firewall/i.test(type)) {
            for (const prof of ['DomainProfile', 'PrivateProfile', 'PublicProfile']) for (const b of blocks(body, prof)) {
              const en = b.match(/<EnableFirewall>([\s\S]*?)<\/EnableFirewall>/)?.[1]
              if (en !== undefined) add('firewall', 'EnableFirewall', `${prof.replace('Profile', '')}: ${first(en, 'Value') || decode(en)}`)
            }
            const inbound = (body.match(/<InboundFirewallRules\b/g) ?? []).length
            const outbound = (body.match(/<OutboundFirewallRules\b/g) ?? []).length
            if (inbound + outbound) add('firewall', 'FirewallRule', `${inbound} inbound, ${outbound} outbound rules`)
          }
          for (const d of attrs(body, 'Drive', 'name')) add('preference', 'Drive Maps', d)
          for (const pr of [...attrs(body, 'SharedPrinter', 'name'), ...attrs(body, 'PortPrinter', 'name'), ...attrs(body, 'PrinterConnection', 'name')]) add('preference', 'Printers', pr)
          for (const sc of blocks(body, 'Script')) add('preference', 'Scripts', `${first(sc, 'Type')} ${first(sc, 'Command')}`.trim())
          for (const m of blocks(body, 'MsiApplication')) add('preference', 'Software installation', first(m, 'Name'))
          for (const f of blocks(body, 'Folder')) { const id = first(f, 'Id').toUpperCase(); add('preference', 'Folder Redirection', FOLDERS[id] ?? id) }
          for (const t of [...attrs(body, 'Task', 'name'), ...attrs(body, 'TaskV2', 'name'), ...attrs(body, 'ImmediateTaskV2', 'name')]) add('preference', 'Scheduled Tasks', t)
          for (const rg of attrs(body, 'Registry', 'name')) add('preference', 'Registry preferences', rg)
          for (const f of [...attrs(body, 'File', 'name'), ...attrs(body, 'Shortcut', 'name')]) add('preference', 'Files and Shortcuts', f)
          for (const gr of attrs(body, 'Group', 'name')) add('preference', 'Local Users and Groups', gr)
          for (const e of attrs(body, 'EnvironmentVariable', 'name')) add('preference', 'Environment variables', e)
          if (/WLanSvc|Wireless/i.test(type)) add('preference', 'Wireless Network (IEEE 802.11) Policies', (body.match(/<Name>([^<]*)<\/Name>/g) ?? []).length ? first(body, 'Name') : 'Wireless profile')
          if (/PublicKey/i.test(type) && /AutoEnrollment/i.test(body)) add('preference', 'Certificate Services Client - Auto-Enrollment', first(body, 'EnrollmentPolicyConfigured') || 'Configured')
          if (/Proxy/i.test(type)) add('preference', 'Proxy settings', '')
          const known = /SecuritySettings|Registry|AuditSettings|Firewall|DriveMap|Printer|Scripts|SoftwareInstallation|FolderRedirection|ScheduledTask|Files|Shortcut|LocalUsersAndGroups|EnvironmentVariable|WLanSvc|Wireless|PublicKey|Proxy|InternetExplorer/i
          if (type && !known.test(type)) add('extension', type.replace(/Settings$/, ''), '')
        }
      }
    }
  }
  return items
}

export const norm = (s: string) => s.toLowerCase().replace(/[’‘]/g, "'").replace(/\(windows 10 \[version 1511\] and later\)/, '').replace(/[^a-z0-9]+/g, '')

const index = new Map<string, Mapping[]>()
for (const m of MAPPINGS) for (const n of [m.gpo, ...(m.aliases ?? [])]) index.set(norm(n), [...(index.get(norm(n)) ?? []), m])

const CATEGORY_FALLBACKS = MAPPINGS.filter((m) => ['office', 'chrome', 'ie'].includes(m.id))

export function lookup(item: Item): Row {
  const hits = index.get(norm(item.name)) ?? []
  const exact = hits.find((m) => m.category?.test(item.category)) ?? hits.find((m) => !m.category)
  const base = { ...item, csp: '', note: '' }
  if (exact) return { ...base, mapping: exact, target: exact.target, intune: exact.intune, csp: exact.csp ?? '', note: exact.note, match: 'exact' }
  if (item.kind === 'template' && /Microsoft Edge/i.test(item.category)) return { ...base, target: 'catalog', intune: `Settings catalog > Microsoft Edge > ${item.category.replace(/^.*Microsoft Edge\/?/, '') || item.name}`, note: 'All Edge policies are in the Settings catalog under the same names.', match: 'category' }
  const byCat = item.kind === 'template' ? CATEGORY_FALLBACKS.find((m) => m.category?.test(item.category)) : undefined
  if (byCat) return { ...base, mapping: byCat, target: byCat.target, intune: byCat.intune, note: byCat.note, match: 'category' }
  const general: Record<Kind, [Target, string, string]> = {
    template: ['catalog', `Settings catalog > Administrative Templates > ${item.category || 'search by name'}`, 'Most Windows Administrative Templates are in the Settings catalog: search for the setting name. Third-party ADMX files can be imported into Intune.'],
    account: ['catalog', 'Settings catalog > Device Lock (local passwords) or Entra ID password policy', 'Account policies for domain accounts don’t apply to Entra ID accounts.'],
    security: ['catalog', 'Settings catalog > Local Policies Security Options', 'Search the Local Policies Security Options category for this name.'],
    right: ['catalog', 'Settings catalog > User Rights', 'User rights take SIDs rather than names, and replace the existing list.'],
    audit: ['catalog', 'Settings catalog > Auditing', 'Each advanced audit subcategory has a matching Audit CSP setting.'],
    firewall: ['endpoint', 'Endpoint security > Firewall', ''],
    preference: ['script', 'Platform script, Remediation or Win32 app', 'Group Policy Preferences have no direct Intune equivalent.'],
    extension: ['none', 'Review manually', 'This client-side extension isn’t in the mapping list; check whether it’s still needed.'],
  }
  const [t, where, note] = general[item.kind]
  return { ...base, target: t, intune: where, note, match: 'general' }
}

export const analyse = (items: Item[]) => items.map(lookup)

export function summary(rows: Row[]) {
  const by = Object.fromEntries((Object.keys(TARGET_LABEL) as Target[]).map((t) => [t, 0])) as Record<Target, number>
  for (const r of rows) by[r.target]++
  const gpos = [...new Set(rows.map((r) => r.gpo))]
  const direct = rows.filter((r) => r.target === 'catalog' || r.target === 'endpoint' || r.target === 'profile').length
  return { by, gpos, total: rows.length, direct, exact: rows.filter((r) => r.match === 'exact').length }
}

/** The same setting configured differently in two GPOs: in Intune these become conflicts. */
export function conflicts(rows: Row[]) {
  const map = new Map<string, Row[]>()
  for (const r of rows) {
    if (r.kind === 'preference' || r.kind === 'extension') continue
    const k = `${r.scope}|${r.kind}|${norm(r.name)}|${r.category}`
    map.set(k, [...(map.get(k) ?? []), r])
  }
  return [...map.values()].filter((rs) => new Set(rs.map((r) => r.gpo)).size > 1 && new Set(rs.map((r) => r.value)).size > 1)
}

/** Search the mapping table. */
export function search(q: string, area = '', target = '') {
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean)
  return MAPPINGS.filter((m) => (!area || m.area === area) && (!target || m.target === target) && terms.every((t) => `${m.gpo} ${(m.aliases ?? []).join(' ')} ${m.intune} ${m.csp ?? ''} ${m.note} ${m.area}`.toLowerCase().includes(t)))
}

const csvCell = (v: string) => (/[",\n\r]/.test(v) || /^[=+\-@]/.test(v) ? `"${(/^[=+\-@]/.test(v) ? "'" : '') + v.replace(/"/g, '""')}"` : v)
export function toCsv(rows: Row[]): string {
  const out = [['GPO', 'Scope', 'Setting', 'Value', 'Category', 'Intune approach', 'Where in Intune', 'CSP', 'Notes', 'Match']]
  for (const r of rows) out.push([r.gpo, r.scope, r.name, r.value, r.category, TARGET_LABEL[r.target], r.intune, r.csp, r.note, r.match])
  return out.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n'
}

const md = (s: string) => s.replace(/\|/g, '\\|').replace(/\n/g, ' ')
export function toMarkdown(rows: Row[]): string {
  const s = summary(rows)
  const out = ['# Group Policy to Intune migration report', '', `${s.total} settings in ${s.gpos.length} GPO${s.gpos.length === 1 ? '' : 's'} (${s.gpos.join(', ')}). ${s.direct} have a direct Intune policy equivalent.`, '']
  for (const t of Object.keys(TARGET_LABEL) as Target[]) {
    const rs = rows.filter((r) => r.target === t)
    if (!rs.length) continue
    out.push(`## ${TARGET_LABEL[t]} (${rs.length})`, '', '| GPO | Setting | Value | Where in Intune | Notes |', '| --- | --- | --- | --- | --- |')
    for (const r of rs) out.push(`| ${md(r.gpo)} | ${md(r.name)}${r.scope === 'User' ? ' (user)' : ''} | ${md(r.value)} | ${md(r.intune)}${r.csp ? `<br>\`${r.csp}\`` : ''} | ${md(r.note)} |`)
    out.push('')
  }
  const cs = conflicts(rows)
  if (cs.length) out.push('## Conflicting values', '', ...cs.map((g) => `- ${g[0].name}: ${g.map((r) => `${r.gpo} = ${r.value}`).join('; ')}`), '')
  out.push('## Next steps', '', '1. Check the same GPOs in Intune Group Policy analytics to confirm the CSP support for your Windows build.', '2. Build Settings catalog and Endpoint security profiles, grouped by purpose rather than by GPO.', '3. Pilot on a test group, compare with the GPO result, then remove the GPOs from the pilot devices’ OU (or set the MDMWinsOverGP policy for co-managed devices).')
  return out.join('\n') + '\n'
}

export const SAMPLE_XML = `<?xml version="1.0" encoding="utf-16"?>
<report xmlns="http://www.microsoft.com/GroupPolicy/Types/Report">
<GPO xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns="http://www.microsoft.com/GroupPolicy/Settings">
  <Name>Contoso Workstation Baseline</Name>
  <Computer>
    <Enabled>true</Enabled>
    <ExtensionData>
      <Extension xmlns:q1="http://www.microsoft.com/GroupPolicy/Settings/Security" xsi:type="q1:SecuritySettings">
        <q1:Account><q1:Name>MinimumPasswordLength</q1:Name><q1:SettingNumber>14</q1:SettingNumber><q1:Type>Password</q1:Type></q1:Account>
        <q1:Account><q1:Name>LockoutBadCount</q1:Name><q1:SettingNumber>10</q1:SettingNumber><q1:Type>Account Lockout</q1:Type></q1:Account>
        <q1:UserRightsAssignment><q1:Name>SeDenyRemoteInteractiveLogonRight</q1:Name><q1:Member><q1:Name>BUILTIN\\Guests</q1:Name></q1:Member></q1:UserRightsAssignment>
        <q1:SecurityOptions><q1:KeyName>MACHINE\\Software\\Microsoft\\Windows\\CurrentVersion\\Policies\\System\\InactivityTimeoutSecs</q1:KeyName><q1:SettingNumber>900</q1:SettingNumber><q1:Display><q1:Name>Interactive logon: Machine inactivity limit</q1:Name><q1:Units>seconds</q1:Units><q1:DisplayNumber>900</q1:DisplayNumber></q1:Display></q1:SecurityOptions>
        <q1:SecurityOptions><q1:KeyName>MACHINE\\System\\CurrentControlSet\\Control\\Lsa\\LmCompatibilityLevel</q1:KeyName><q1:SettingNumber>5</q1:SettingNumber><q1:Display><q1:Name>Network security: LAN Manager authentication level</q1:Name><q1:DisplayString>Send NTLMv2 response only. Refuse LM &amp; NTLM</q1:DisplayString></q1:Display></q1:SecurityOptions>
        <q1:SecurityOptions><q1:SystemAccessPolicyName>EnableGuestAccount</q1:SystemAccessPolicyName><q1:SettingNumber>0</q1:SettingNumber></q1:SecurityOptions>
        <q1:RestrictedGroups><q1:GroupName><q1:Name>BUILTIN\\Administrators</q1:Name></q1:GroupName></q1:RestrictedGroups>
      </Extension>
      <Name>Security</Name>
    </ExtensionData>
    <ExtensionData>
      <Extension xmlns:q2="http://www.microsoft.com/GroupPolicy/Settings/Registry" xsi:type="q2:RegistrySettings">
        <q2:Policy><q2:Name>Turn off Autoplay</q2:Name><q2:State>Enabled</q2:State><q2:Category>Windows Components/AutoPlay Policies</q2:Category><q2:DropDownList><q2:Name>Turn off Autoplay on:</q2:Name><q2:State>Enabled</q2:State><q2:Value><q2:Name>All drives</q2:Name></q2:Value></q2:DropDownList></q2:Policy>
        <q2:Policy><q2:Name>Specify intranet Microsoft update service location</q2:Name><q2:State>Enabled</q2:State><q2:Category>Windows Components/Windows Update/Manage updates offered from Windows Server Update Service</q2:Category><q2:EditText><q2:Name>Set the intranet update service for detecting updates:</q2:Name><q2:State>Enabled</q2:State><q2:Value>https://wsus.contoso.example:8531</q2:Value></q2:EditText></q2:Policy>
        <q2:Policy><q2:Name>Specify the maximum log file size (KB)</q2:Name><q2:State>Enabled</q2:State><q2:Category>Windows Components/Event Log Service/Security</q2:Category><q2:Numeric><q2:Name>Maximum Log Size (KB)</q2:Name><q2:State>Enabled</q2:State><q2:Value>196608</q2:Value></q2:Numeric></q2:Policy>
        <q2:Policy><q2:Name>Configure the home page URL</q2:Name><q2:State>Enabled</q2:State><q2:Category>Microsoft Edge/Startup, home page and new tab page</q2:Category></q2:Policy>
        <q2:Policy><q2:Name>Turn off the Windows Welcome Experience</q2:Name><q2:State>Enabled</q2:State><q2:Category>Windows Components/Cloud Content</q2:Category></q2:Policy>
        <q2:Policy><q2:Name>Silently move Windows known folders to OneDrive</q2:Name><q2:State>Enabled</q2:State><q2:Category>OneDrive</q2:Category></q2:Policy>
      </Extension>
      <Name>Registry</Name>
    </ExtensionData>
    <ExtensionData>
      <Extension xmlns:q3="http://www.microsoft.com/GroupPolicy/Settings/Auditing" xsi:type="q3:AuditSettings">
        <q3:AuditSetting><q3:PolicyTarget>System</q3:PolicyTarget><q3:SubcategoryName>Audit Credential Validation</q3:SubcategoryName><q3:SettingValue>3</q3:SettingValue></q3:AuditSetting>
        <q3:AuditSetting><q3:PolicyTarget>System</q3:PolicyTarget><q3:SubcategoryName>Audit Logon</q3:SubcategoryName><q3:SettingValue>3</q3:SettingValue></q3:AuditSetting>
      </Extension>
      <Name>Advanced Audit Configuration</Name>
    </ExtensionData>
  </Computer>
  <User>
    <Enabled>true</Enabled>
    <ExtensionData>
      <Extension xmlns:q4="http://www.microsoft.com/GroupPolicy/Settings/DriveMaps" xsi:type="q4:DriveMapSettings">
        <q4:DriveMapSettings><q4:Drive clsid="{935D1B74-9CB8-4e3c-9914-7DD559B7A417}" name="H:" status="H:"><q4:Properties action="U" path="\\\\files.contoso.example\\home" letter="H"/></q4:Drive></q4:DriveMapSettings>
      </Extension>
      <Name>Drive Maps</Name>
    </ExtensionData>
    <ExtensionData>
      <Extension xmlns:q5="http://www.microsoft.com/GroupPolicy/Settings/Registry" xsi:type="q5:RegistrySettings">
        <q5:Policy><q5:Name>Prohibit access to Control Panel and PC settings</q5:Name><q5:State>Enabled</q5:State><q5:Category>Control Panel</q5:Category></q5:Policy>
      </Extension>
      <Name>Registry</Name>
    </ExtensionData>
  </User>
</GPO>
<GPO xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns="http://www.microsoft.com/GroupPolicy/Settings">
  <Name>Contoso Laptop Security</Name>
  <Computer>
    <Enabled>true</Enabled>
    <ExtensionData>
      <Extension xmlns:q1="http://www.microsoft.com/GroupPolicy/Settings/Registry" xsi:type="q1:RegistrySettings">
        <q1:Policy><q1:Name>Require additional authentication at startup</q1:Name><q1:State>Enabled</q1:State><q1:Category>Windows Components/BitLocker Drive Encryption/Operating System Drives</q1:Category></q1:Policy>
        <q1:Policy><q1:Name>Join Microsoft MAPS</q1:Name><q1:State>Enabled</q1:State><q1:Category>Windows Components/Microsoft Defender Antivirus/MAPS</q1:Category></q1:Policy>
      </Extension>
      <Name>Registry</Name>
    </ExtensionData>
    <ExtensionData>
      <Extension xmlns:q2="http://www.microsoft.com/GroupPolicy/Settings/Security" xsi:type="q2:SecuritySettings">
        <q2:Account><q2:Name>LockoutBadCount</q2:Name><q2:SettingNumber>5</q2:SettingNumber><q2:Type>Account Lockout</q2:Type></q2:Account>
      </Extension>
      <Name>Security</Name>
    </ExtensionData>
  </Computer>
  <User><Enabled>true</Enabled></User>
</GPO>
</report>`
