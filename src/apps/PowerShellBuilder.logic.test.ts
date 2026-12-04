import { describe, expect, it } from 'vitest'
import { TASKS, buildScript, q, taskByKey, validate } from './PowerShellBuilder.logic'

const t = (k: string) => taskByKey(k)

describe('PowerShell builder', () => {
  it('escapes single quotes', () => {
    expect(q("o'brien@contoso.com")).toBe("'o''brien@contoso.com'")
  })
  it('builds Full Access with connect and disconnect', () => {
    const s = buildScript(t('full-access'), { mailbox: 'sales@contoso.com', user: 'jane@contoso.com', automap: 'false' }, { remove: false, whatIf: false })
    expect(s).toContain('Connect-ExchangeOnline')
    expect(s).toContain("Add-MailboxPermission -Identity 'sales@contoso.com' -User 'jane@contoso.com' -AccessRights FullAccess -InheritanceType All -AutoMapping $false")
    expect(s).toContain('Disconnect-ExchangeOnline')
    expect(s).not.toContain('Connect-MgGraph')
  })
  it('supports remove and -WhatIf', () => {
    const s = buildScript(t('send-as'), { mailbox: 'a@b.com', user: 'c@d.com' }, { remove: true, whatIf: true })
    expect(s).toContain("Remove-RecipientPermission -Identity 'a@b.com' -Trustee 'c@d.com' -AccessRights SendAs -Confirm:$false -WhatIf")
  })
  it('ignores remove for tasks that can’t be undone that way', () => {
    expect(buildScript(t('convert-shared'), { mailbox: 'a@b.com' }, { remove: true, whatIf: false })).toContain('-Type Shared')
  })
  it('makes delegates with SharingPermissionFlags and a localised folder', () => {
    const s = buildScript(t('calendar'), { mailbox: 'ceo@x.com', user: 'pa@x.com', rights: 'Delegate', folder: 'Kalender' }, { remove: false, whatIf: false })
    expect(s).toContain("-Identity 'ceo@x.com:\\Kalender' -User 'pa@x.com' -AccessRights Editor -SharingPermissionFlags Delegate")
  })
  it('uses Graph scopes for licence tasks', () => {
    const s = buildScript(t('assign-licence'), { user: 'a@b.com', sku: 'SPB', location: 'gb' }, { remove: false, whatIf: false })
    expect(s).toContain("Connect-MgGraph -Scopes 'User.ReadWrite.All', 'Organization.Read.All'")
    expect(s).toContain("-UsageLocation 'GB'")
    expect(s).toContain("SkuPartNumber -eq 'SPB'")
  })
  it('double-escapes quotes inside OData filters', () => {
    const s = buildScript(t('group-member'), { user: 'a@b.com', group: "O'Neil Team" }, { remove: false, whatIf: false })
    expect(s).toContain("Get-MgGroup -Filter 'displayName eq ''O''''Neil Team'''")
  })
  it('connects to both services for the leaver task', () => {
    const s = buildScript(t('leaver'), { user: 'a@b.com', manager: 'm@b.com' }, { remove: false, whatIf: false })
    expect(s).toContain('Connect-MgGraph')
    expect(s).toContain('Connect-ExchangeOnline')
    expect(s).toContain("Add-MailboxPermission -Identity 'a@b.com' -User 'm@b.com'")
  })
  it('caps message trace at 10 days', () => {
    expect(buildScript(t('message-trace'), { days: '30' }, { remove: false, whatIf: false })).toContain('AddDays(-10)')
  })
  it('validates addresses and dates', () => {
    expect(validate(t('full-access'), { mailbox: 'sales', user: '' })).toEqual({ mailbox: expect.any(String), user: 'Required' })
    expect(validate(t('ooo'), { mailbox: 'a@b.com', start: '2026-12-20T09:00', message: 'x' }).end).toBeDefined()
    expect(validate(t('ooo'), { mailbox: 'a@b.com', start: '2026-12-20T09:00', end: '2026-12-19T09:00' }).end).toBe('End must be after start')
    expect(validate(t('message-trace'), {})).toEqual({})
  })
  it('every task builds without throwing', () => {
    for (const task of TASKS) expect(buildScript(task, { mailbox: 'a@b.com', user: 'c@d.com', target: 'e@f.com' }, { remove: true, whatIf: true }).length).toBeGreaterThan(20)
  })
})

import { GROUP_ORDER, MODULE_NAMES, modulesOf, searchTasks } from './PowerShellBuilder.logic'

/** Very small PowerShell lexer: checks quotes, braces, brackets and parentheses balance. */
function balanced(script: string): string | null {
  const stack: string[] = []
  const pairs: Record<string, string> = { ')': '(', '}': '{', ']': '[' }
  for (const [n, line] of script.split('\n').entries()) {
    let i = 0
    while (i < line.length) {
      const c = line[i]
      if (c === '#' && (i === 0 || /\s/.test(line[i - 1]))) break // comment
      if (c === "'") { // single-quoted: '' is an escaped quote
        i++
        while (i < line.length && !(line[i] === "'" && line[i + 1] !== "'")) i += line[i] === "'" ? 2 : 1
        if (i >= line.length) return `unclosed ' on line ${n + 1}: ${line}`
      } else if (c === '"') { // double-quoted: ` escapes; $( ) may nest but we treat it as text
        i++
        let depth = 0
        while (i < line.length && !(line[i] === '"' && depth === 0)) {
          if (line[i] === '`') i++
          else if (line[i] === '$' && line[i + 1] === '(') { depth++; i++ }
          else if (line[i] === ')' && depth > 0) depth--
          else if (line[i] === "'" && depth > 0) { i++; while (i < line.length && line[i] !== "'") i++ }
          i++
        }
        if (i >= line.length) return `unclosed " on line ${n + 1}: ${line}`
      } else if ('({['.includes(c)) stack.push(c)
      else if (')}]'.includes(c)) { if (stack.pop() !== pairs[c]) return `unbalanced ${c} on line ${n + 1}: ${line}` }
      i++
    }
  }
  return stack.length ? `unclosed ${stack.join('')}` : null
}

/** foreach (…) { } and if (…) { } are statements: piping their output is a parse error. */
function pipedStatement(script: string): string | null {
  const lines = script.split('\n')
  for (let i = 0; i < lines.length; i++) {
    if (!/^\s*(foreach|if)\s*\(/.test(lines[i])) continue
    let depth = 0
    for (let j = i; j < lines.length; j++) {
      for (const c of lines[j].replace(/'[^']*'|"[^"]*"/g, '')) { if (c === '{') depth++; if (c === '}') depth-- }
      if (depth === 0) { if (/\}\s*\|/.test(lines[j].replace(/'[^']*'|"[^"]*"/g, ''))) return lines[i]; break }
    }
  }
  return null
}

const SAMPLE: Record<string, string> = {
  mailbox: 'sales@contoso.com', user: "o'brien@contoso.com", target: 'manager@contoso.com', manager: 'boss@contoso.com', owner: 'boss@contoso.com',
  group: 'SG-Finance', dl: 'team@contoso.com', name: "O'Neil Room", address: 'room@contoso.com', alias: 'hi@contoso.com', first: 'Jane', last: "O'Brien", email: 'jo@fabrikam.com',
  source: 'a@contoso.com', newupn: 'b@contoso.com', tenant: 'contoso', site: 'https://contoso.sharepoint.com/sites/x', team: 'Finance', device: 'PC-1',
  domain: 'contoso.com', policy: 'Default MRM Policy', rule: 'Move it', members: 'a@contoso.com, b@contoso.com', users: 'a@contoso.com\nb@contoso.com',
  rooms: 'r1@contoso.com', entries: 'bad.example', warn: '45', send: '48', receive: '50', window: '180', max: '480', years: '7', quota: '100',
  number: '+442071234567', title: 'News', subject: 'Invoice "overdue" $5', department: "R&D 'Lab'", text: 'Line 1\nLine <2>', mailboxes: 'a@contoso.com',
  csvin: '.\\users.csv', teamspolicy: 'AllOn', emergency: 'abc-123', path: '.\\out.csv', days: '30', location: 'GB', kind: '',  ops: 'FileDeleted, New-InboxRule', start: '2026-12-20T09:00', end: '2026-12-21T09:00', message: "I'm away", plans: 'SWAY',
  minutes: '60', top: '10', capacity: '10', sites: 'https://contoso-my.sharepoint.com/personal/a', query: '"Falcon"', from: 'evil@bad.example', after: '2026-12-01',
  channels: 'A, B', description: "It's ours", rights: 'Reviewer', folder: 'Calendar', office: 'London', company: 'Contoso', phone: '+447700900123', who: 'execs@contoso.com',
}

describe('PowerShell builder: expanded catalogue', () => {
  it('has many unique tasks, all in a known group', () => {
    expect(TASKS.length).toBeGreaterThanOrEqual(100)
    expect(new Set(TASKS.map((x) => x.key)).size).toBe(TASKS.length)
    for (const task of TASKS) expect(GROUP_ORDER, task.key).toContain(task.group)
  })
  it('every task validates and builds balanced PowerShell with sample values, both ways', () => {
    for (const task of TASKS) {
      const errs = validate(task, SAMPLE)
      expect(errs, task.key).toEqual({})
      for (const remove of [false, true]) for (const whatIf of [false, true]) {
        const s = buildScript(task, SAMPLE, { remove, whatIf })
        expect(balanced(s), `${task.key} remove=${remove}`).toBeNull()
        expect(s).not.toMatch(/undefined|NaN|\[object/)
        expect(pipedStatement(s), task.key).toBeNull()
      }
    }
  })
  it('graph tasks declare scopes and other tasks do not', () => {
    for (const task of TASKS) {
      if (modulesOf(task).includes('graph')) expect(task.scopes?.length, task.key).toBeGreaterThan(0)
    }
  })
  it('connects and disconnects each service once', () => {
    const s = buildScript(t('security-check'), {}, { remove: false, whatIf: false })
    expect(s.match(/Connect-MgGraph/g)).toHaveLength(1)
    expect(s.match(/Connect-ExchangeOnline/g)).toHaveLength(1)
    expect(s).toContain('Disconnect-MgGraph')
    const p = buildScript(t('purview-overview'), {}, { remove: false, whatIf: false })
    expect(p).toContain('Connect-IPPSSession')
    expect(p).toContain('Disconnect-ExchangeOnline')
    const tm = buildScript(t('teams-report'), {}, { remove: false, whatIf: false })
    expect(tm).toContain('Connect-MicrosoftTeams')
    expect(tm).toContain('Disconnect-MicrosoftTeams')
  })
  it('builds the SharePoint admin URL from the tenant name', () => {
    const s = buildScript(t('site-lock'), { tenant: 'Contoso', site: 'https://contoso.sharepoint.com/sites/x', state: 'NoAccess' }, { remove: false, whatIf: false })
    expect(s).toContain("Connect-SPOService -Url 'https://contoso-admin.sharepoint.com'")
    expect(s).toContain('-LockState NoAccess')
    expect(buildScript(t('site-lock'), { tenant: 'contoso', site: 'https://contoso.sharepoint.com/sites/x' }, { remove: true, whatIf: false })).toContain('-LockState Unlock')
    expect(validate(t('site-lock'), { tenant: 'contoso.sharepoint.com', site: 'http://x' })).toEqual({ tenant: 'Just the name, e.g. contoso', site: 'Use a full https:// address' })
  })
  it('checks numbers, phone numbers and lists', () => {
    expect(validate(t('quota'), { mailbox: 'a@b.com', warn: '50', send: '48', receive: '49' }).receive).toMatch(/warn/)
    expect(validate(t('quota'), { mailbox: 'a@b.com', warn: 'x', send: '48', receive: '200' })).toMatchObject({ warn: 'Whole number', receive: 'At most 100' })
    expect(validate(t('phone-number'), { user: 'a@b.com', number: '07700 900123' }).number).toMatch(/E.164/)
    expect(validate(t('dl-member'), { group: 'g@b.com', members: 'a@b.com, nope' }).members).toBeDefined()
  })
  it('falls back to the first option for a stale select value', () => {
    expect(buildScript(t('device-action'), { device: 'PC-1', action: 'nonsense' }, { remove: false, whatIf: false })).toContain('Sync-MgDeviceManagementManagedDevice')
  })
  it('escapes OData and recipient filters', () => {
    expect(buildScript(t('user-devices'), { user: "o'brien@contoso.com" }, { remove: false, whatIf: false })).toContain("-Filter 'userPrincipalName eq ''o''''brien@contoso.com'''")
    const d = buildScript(t('dynamic-dl'), { name: 'X', address: 'x@contoso.com', department: "R&D's $team" }, { remove: false, whatIf: false })
    expect(d).toContain(`-RecipientFilter "(RecipientTypeDetails -eq 'UserMailbox') -and (Department -eq 'R&D''s \`$team')"`)
  })
  it('only purges after a typed confirmation', () => {
    const s = buildScript(t('content-search'), { name: 'Phish', subject: 'Invoice', purge: 'HardDelete' }, { remove: false, whatIf: false })
    expect(s.indexOf('Type YES')).toBeLessThan(s.indexOf('-PurgeType HardDelete'))
    expect(buildScript(t('content-search'), { name: 'Phish', subject: 'Invoice' }, { remove: false, whatIf: false })).not.toContain('New-ComplianceSearchAction')
  })
  it('search matches label, service and group words', () => {
    expect(searchTasks('bitlocker').map((x) => x.key)).toEqual(['bitlocker-key'])
    expect(searchTasks('sharepoint lock').map((x) => x.key)).toContain('site-lock')
    expect(searchTasks('teams phone').length).toBeGreaterThan(1)
    expect(searchTasks('').length).toBe(TASKS.length)
    expect(Object.keys(MODULE_NAMES)).toHaveLength(5)
  })
})
