import { describe, expect, it } from 'vitest'
import { EEEU, SAMPLE, TEMPLATES, checks, kindOf, libUrl, matrix, matrixCsv, planMarkdown, pnpScript, scopes, siteGrants, type Plan, type Site } from './SpPermissions.logic'

const plan = (sites: Site[]): Plan => ({ tenant: 'contoso', domain: 'contoso.com', sites })
const msgs = (p: Plan) => checks(p).map((f) => `${f.level}|${f.where}|${f.msg}`).join('\n')

describe('SharePoint permission planner', () => {
  it('classifies principals', () => {
    expect(['Owners', 'members', EEEU, 'Everyone', 'a@contoso.com', 'b@sub.contoso.com', 'x@fabrikam.example', 'y_fabrikam.example#EXT#@contoso.com', 'HR Team'].map((w) => kindOf(w, 'contoso.com'))).toEqual(['owners', 'members', 'eeeu', 'everyone', 'user', 'user', 'guest', 'guest', 'group'])
  })
  it('works out inheritance down to nested folders', () => {
    const hr = TEMPLATES.hr.site
    expect(siteGrants(hr).map((g) => g.who)).toEqual(['Owners', 'Members', 'Visitors'])
    expect(siteGrants(TEMPLATES.project.site).map((g) => g.who)).toEqual(['Owners', 'Members'])
    const sc = scopes(hr)
    expect(sc.map((s) => [s.label, s.unique])).toEqual([['HR Confidential', true], ['Policies and templates', false], ['Employee relations', true], ['Employee relations/Cases 2027', false], ['Employee relations/Cases 2027/Board level', true]])
    expect(sc[3].grants.map((g) => g.who)).toEqual(['Owners', 'HR Business Partners'])
    const m = matrix(hr, 'contoso.com')
    expect(m.people[0]).toBe('Owners')
    expect(m.cell('Members', sc[2])).toBe('')
    expect(m.cell('Members', sc[1])).toBe('Edit')
  })
  it('flags oversharing and risky structures', () => {
    const t = msgs(SAMPLE)
    expect(t).toMatch(/risk\|Templates\|“Everyone except external users” has Read: everyone in the organisation can reach it on a confidential site/)
    expect(t).toMatch(/warn\|Employee relations\/Cases 2027\/Board level\|hr\.director@contoso\.com is granted directly/)
    expect(t).toMatch(/risk\|Employee relations\/Cases 2027\/Board level\|Unique permissions on a nested folder/)
    expect(t).toMatch(/info\|Management\|.*private or shared channel/)
    const bad: Site = { ...TEMPLATES.department.site, owners: 'one@contoso.com', members: EEEU, sharing: 'anyone', libraries: [{ name: 'Docs', inherit: false, grants: [{ who: 'x@fabrikam.example', level: 'Full Control' }], folders: [] }] }
    const b = msgs(plan([bad]))
    expect(b).toMatch(/warn\|Owners\|Fewer than two owners/)
    expect(b).toMatch(/risk\|Members\|.*everyone in the organisation can edit/)
    expect(b).toMatch(/risk\|Sharing\|Confidential sites shouldn’t allow/)
    expect(b).toMatch(/warn\|Docs\|Unique permissions without Owners/)
    expect(b).toMatch(/warn\|Docs\|x@fabrikam.example has Full Control/)
    expect(msgs(plan([bad, { ...bad }]))).toMatch(/Another site already uses/)
  })
  it('notices unique permissions identical to the parent', () => {
    const s: Site = { ...TEMPLATES.project.site, libraries: [{ name: 'Same', inherit: false, grants: [{ who: 'Owners', level: 'Full Control' }, { who: 'Members', level: 'Edit' }], folders: [] }] }
    expect(msgs(plan([s]))).toMatch(/identical to the parent/)
  })
  it('writes PnP PowerShell', () => {
    const ps = pnpScript(SAMPLE, true)
    expect(ps).toContain("New-PnPSite -Type TeamSite -Title 'Finance' -Alias 'finance' -IsPublic:$false -Wait")
    expect(ps).toContain('New-PnPSite -Type TeamSiteWithoutMicrosoft365Group -Title \'HR Confidential\' -Url "$root/sites/hr-confidential" -Wait')
    expect(ps).toContain('Set-PnPTenantSite -Identity "$root/sites/project-phoenix" -SharingCapability ExistingExternalUserSharingOnly -DefaultSharingLinkType Direct')
    expect(ps).toContain("Set-PnPList -Identity 'Management' -BreakRoleInheritance -CopyRoleAssignments:$false -ClearSubscopes")
    expect(ps).toContain("Set-PnPListPermission -Identity 'Management' -Group $owners.Title -AddRole 'Full Control'")
    expect(ps).toContain(`Set-PnPListPermission -Identity 'Management' -User "c:0t.c|tenant|$((Get-PnPEntraIDGroup -Identity 'Finance Managers').Id)" -AddRole 'Edit'`)
    expect(ps).toContain('$tenantId = "<your tenant ID>"')
    expect(ps).toContain("Set-PnPFolderPermission -List 'Employee relations' -Identity 'Employeerelations/Cases 2027/Board level' -Group $owners.Title -AddRole 'Full Control' -ClearExisting")
    expect(ps).toContain("Add-PnPGroupMember -Group $members.Title -LoginName \"c:0t.c|tenant|$((Get-PnPEntraIDGroup -Identity 'HR Team').Id)\"")
    expect(pnpScript(SAMPLE, false)).not.toContain('New-PnPSite')
    expect(libUrl('Documents')).toBe('Shared Documents')
  })
  it('exports the plan and matrix', () => {
    expect(planMarkdown(SAMPLE)).toContain('| Person or group | Finance | Documents | Management 🔒 | Templates 🔒 |')
    expect(matrixCsv(SAMPLE).split('\r\n')[0]).toBe('Site,Location,Inheritance,Person or group,Type,Permission')
  })
})
