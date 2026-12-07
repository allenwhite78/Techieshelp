import { describe as group, expect, it } from 'vitest'
import { SAMPLE, SETTINGS } from './TeamsPolicy.data'
import { alignScript, cloneScript, compare, describe, detectType, findings, parse, psValue, toCsv, toMarkdown } from './TeamsPolicy.logic'

group('Teams policy comparer', () => {
  const ps = parse(SAMPLE)
  it('has unique setting names per type', () => {
    for (const list of Object.values(SETTINGS)) expect(new Set(list.map((s) => s.name)).size).toBe(list.length)
  })
  it('parses Format-List output, ignoring housekeeping fields', () => {
    expect(ps.map((p) => p.identity)).toEqual(['Global', 'Tag:Contoso-Sales', 'Tag:Contoso-Board'])
    expect(ps[1].values.AutoAdmittedUsers).toBe('Everyone')
    expect(ps[0].values.Description).toBeUndefined()
    expect(parse('Identity : Global\nAllowedThings : {a,\n                b}\nX : 1')[0].values.AllowedThings).toBe('{a, b}')
  })
  it('parses JSON output', () => {
    const j = parse(JSON.stringify([{ Identity: 'Global', AllowGiphy: true, GiphyRatingType: 'Moderate', Key: 'x' }, { Identity: 'Tag:Lax', AllowGiphy: true, GiphyRatingType: 'NoRestriction' }]))
    expect(j[0].values).toEqual({ AllowGiphy: 'True', GiphyRatingType: 'Moderate' })
    expect(detectType(j)).toBe('messaging')
    expect(findings(j, 'messaging').map((f) => f.policy)).toEqual(['Tag:Lax'])
  })
  it('detects type, compares and explains values', () => {
    expect(detectType(ps)).toBe('meeting')
    const rows = compare(ps, 'meeting')
    expect(rows[0].name).toBe('AutoAdmittedUsers')
    expect(rows.find((r) => r.name === 'AutoAdmittedUsers')!.values).toEqual(['EveryoneInCompanyExcludingGuests', 'Everyone', 'InvitedUsers'])
    expect(rows.find((r) => r.name === 'MediaBitRateKb')!.differs).toBe(false)
    expect(describe(rows[0].def, 'InvitedUsers')).toBe('People who were invited')
  })
  it('finds risks, most serious first', () => {
    const fs = findings(ps, 'meeting')
    expect(fs[0].level).toBe('risk')
    const sales = fs.filter((f) => f.policy === 'Tag:Contoso-Sales').map((f) => f.setting)
    expect(sales).toEqual(expect.arrayContaining(['AutoAdmittedUsers', 'AllowAnonymousUsersToStartMeeting', 'AllowAnonymousUsersToDialOut', 'AllowExternalParticipantGiveRequestControl', 'NewMeetingRecordingExpirationDays', 'AllowPSTNUsersToBypassLobby']))
    expect(fs.filter((f) => f.policy === 'Tag:Contoso-Board' && f.level === 'risk')).toEqual([])
  })
  it('writes PowerShell literals and scripts', () => {
    expect([psValue('True'), psValue('false'), psValue('-1'), psValue("O'Brien"), psValue('{a, b}')]).toEqual(['$true', '$false', '-1', "'O''Brien'", null])
    const s = alignScript(ps, 'meeting', 0, 1)
    expect(s).toContain('$settings = @{')
    expect(s).toContain("  AutoAdmittedUsers = 'EveryoneInCompanyExcludingGuests'  # Who can bypass the lobby: Everyone -> EveryoneInCompanyExcludingGuests")
    expect(s).toContain("Set-CsTeamsMeetingPolicy -Identity 'Contoso-Sales' @settings")
    expect(s).not.toContain('MediaBitRateKb')
    expect(alignScript(ps, 'meeting', 1, 0)).toContain('-Identity Global @settings')
    expect(alignScript([ps[0], ps[0]], 'meeting', 0, 1)).toContain('Nothing to change')
    const c = cloneScript(ps[2], 'meeting', 'Exec')
    expect(c).toContain("New-CsTeamsMeetingPolicy -Identity 'Exec'")
    expect(c).toContain('-PolicyType TeamsMeetingPolicy')
  })
  it('exports Markdown and CSV', () => {
    const md = toMarkdown(ps, 'meeting', true)
    expect(md).toContain('| Who can bypass the lobby (`AutoAdmittedUsers`) | EveryoneInCompanyExcludingGuests | **Everyone** | **InvitedUsers** |')
    expect(md).toContain('## Findings')
    expect(toCsv(ps, 'meeting').split('\r\n')[0]).toBe('Setting,Description,Global,Tag:Contoso-Sales,Tag:Contoso-Board,Differs')
  })
})
