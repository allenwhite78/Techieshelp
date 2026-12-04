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
