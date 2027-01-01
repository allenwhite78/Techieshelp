import { describe, expect, it } from 'vitest'
import { example, fixedLength, groupSettings, namingRequirement, toMarkdown, toPowerShell, validate, type Spec } from './M365Governance.logic'

const base: Spec = {
  org: 'Contoso', tenant: 'contoso', prefix: 'GRP-[Department]-', suffix: '-[CountryOrRegion]', blockedWords: 'CEO, Payroll', creation: 'group', creatorsGroup: 'Teams Creators',
  guests: 'existing', guestOwners: false, expiryDays: 365, expiryContact: 'it@contoso.com', minOwners: 2, labels: true, guidelinesUrl: '',
  sharing: 'ExternalUserSharingOnly', defaultLink: 'Direct', guestExpiryDays: 90,
}

describe('M365 governance generator', () => {
  it('builds the naming policy and an example', () => {
    expect(namingRequirement(base)).toBe('GRP-[Department]-[GroupName]-[CountryOrRegion]')
    expect(example(base)).toBe('GRP-Finance-Finance Reporting-UK')
    expect(fixedLength(base)).toBe(6)
  })
  it('validates', () => {
    expect(validate(base)).toEqual([])
    expect(validate({ ...base, prefix: '[Dept]-' })[0]).toMatch(/\[Dept\]/)
    expect(validate({ ...base, prefix: '[GroupName]' })[0]).toMatch(/Leave/)
    expect(validate({ ...base, expiryDays: 10 })[0]).toMatch(/30 days/)
    expect(validate({ ...base, creatorsGroup: '' })[0]).toMatch(/security group/)
    expect(validate({ ...base, creatorsGroup: "x'y" })[0]).toMatch(/quotes/)
  })
  it('maps guest choices to Group.Unified settings', () => {
    const g = Object.fromEntries(groupSettings(base))
    expect(g.EnableGroupCreation).toBe('false')
    expect(g.AllowToAddGuests).toBe('false')
    expect(g.AllowGuestsToAccessGroups).toBe('true')
    expect(g.CustomBlockedWordsList).toBe('CEO,Payroll')
    expect(Object.fromEntries(groupSettings({ ...base, guests: 'none' })).AllowGuestsToAccessGroups).toBe('false')
  })
  it('writes PowerShell and a policy document', () => {
    const ps = toPowerShell(base)
    expect(ps).toContain("GroupCreationAllowedGroupId")
    expect(ps).toContain('groupLifetimeInDays = 365')
    expect(ps).toContain('Set-SPOTenant -SharingCapability ExternalUserSharingOnly -DefaultSharingLinkType Direct')
    expect(ps).toContain('-ExternalUserExpireInDays 90')
    expect(toPowerShell({ ...base, expiryDays: 0 })).not.toContain('groupLifecyclePolicies')
    const md = toMarkdown(base)
    expect(md).toContain('Only members of **Teams Creators**')
    expect(md).not.toMatch(/\n\n\n/)
  })
  it('names the group in the error, not the code', () => {
    expect(toPowerShell(base)).toContain("throw 'Group not found: Teams Creators'")
    expect(toPowerShell(base)).not.toContain('${s.')
  })
})
