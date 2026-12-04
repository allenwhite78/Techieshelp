import { describe, expect, it } from 'vitest'
import { ADMIN_ROLE_IDS, PHISHING_RESISTANT } from './CaPlanner.data'
import {
  DEFAULT_SETTINGS, DEFAULT_TEMPLATES, TEMPLATES, autoLocations, buildScript, buildSet, compile, decompile, emptySpec, explain, lint, locationBody,
  locationIssues, needsBeta, parseCountries, parseImport, spec, type Body, type Settings,
} from './CaPlanner.logic'

const P2: Settings = { ...DEFAULT_SETTINGS, licence: 'p2', wid: true, mdca: true, irm: true }
const ctx = { breakGlass: 'CA-Exclude-BreakGlass', state: 'enabledForReportingButNotEnforced' as const }
const c = (b: Body, path: string) => path.split('.').reduce<unknown>((o, k) => (o as Body)?.[k], b)

describe('Conditional Access planner: templates', () => {
  it('builds nothing without a licence', () => {
    expect(buildSet({ ...DEFAULT_SETTINGS, licence: 'none' }, DEFAULT_TEMPLATES, [], [])).toEqual([])
  })
  it('has unique template keys and every template compiles without errors on a full licence', () => {
    expect(new Set(TEMPLATES.map((t) => t.key)).size).toBe(TEMPLATES.length)
    expect(TEMPLATES.length).toBeGreaterThanOrEqual(35)
    for (const t of TEMPLATES) {
      const s = t.build(P2)
      const errors = lint(s, P2, ['Blocked countries', 'Allowed countries']).filter((x) => x.level === 'error')
      expect(errors, t.key).toEqual([])
      const body = compile(s, ctx)
      expect(c(body, 'conditions.clientAppTypes'), t.key).toBeDefined()
      expect(body.grantControls || body.sessionControls, t.key).toBeTruthy()
    }
  })
  it('numbers policies, uses report-only and excludes break-glass everywhere except workload policies', () => {
    const built = buildSet(P2, TEMPLATES.map((t) => t.key), [], [])
    expect(built[0].body.displayName).toMatch(/^CA001-/)
    for (const b of built) {
      expect(b.body.state).toBe('enabledForReportingButNotEnforced')
      if (!b.spec.workload.on) expect(JSON.stringify(b.body), b.code).toContain('{{group:CA-Exclude-BreakGlass}}')
    }
  })
  it('respects licences and add-ons', () => {
    const p1 = buildSet(DEFAULT_SETTINGS, TEMPLATES.map((t) => t.key), [], [])
    expect(p1.some((b) => b.needs.includes('P2'))).toBe(false)
    expect(p1.some((b) => b.spec.workload.on)).toBe(false)
    expect(p1.some((b) => b.spec.session.mdca)).toBe(false)
  })
  it('admins template targets the 14 roles with phishing-resistant strength', () => {
    const b = compile(TEMPLATES.find((t) => t.key === 'admin-pr-mfa')!.build(P2), ctx)
    expect(c(b, 'conditions.users.includeRoles')).toEqual(ADMIN_ROLE_IDS)
    expect(ADMIN_ROLE_IDS).toHaveLength(14)
    expect(c(b, 'grantControls.authenticationStrength.id')).toBe(PHISHING_RESISTANT)
    expect(c(b, 'grantControls.builtInControls')).toBeUndefined()
  })
  it('compiles guests with the external-user schema', () => {
    const b = compile(TEMPLATES.find((t) => t.key === 'guests-apps')!.build(P2), ctx)
    expect(c(b, 'conditions.users.includeGuestsOrExternalUsers.externalTenants.membershipKind')).toBe('all')
    expect(String(c(b, 'conditions.users.includeGuestsOrExternalUsers.guestOrExternalUserTypes'))).toContain('b2bCollaborationGuest')
    expect(c(b, 'conditions.applications.excludeApplications')).toEqual(['Office365'])
  })
  it('compiles workload identity, device code and token protection policies', () => {
    const wid = compile(TEMPLATES.find((t) => t.key === 'sp-locations')!.build(P2), ctx)
    expect(c(wid, 'conditions.users.includeUsers')).toEqual(['None'])
    expect(c(wid, 'conditions.clientApplications.includeServicePrincipals')).toEqual(['ServicePrincipalsInMyTenant'])
    expect(c(wid, 'conditions.locations')).toEqual({ includeLocations: ['All'], excludeLocations: ['AllTrusted'] })
    const dc = compile(TEMPLATES.find((t) => t.key === 'device-code')!.build(P2), ctx)
    expect(c(dc, 'conditions.authenticationFlows.transferMethods')).toBe('deviceCodeFlow')
    const tp = compile(TEMPLATES.find((t) => t.key === 'token-protection')!.build(P2), ctx)
    expect(c(tp, 'sessionControls.secureSignInSession.isEnabled')).toBe(true)
    expect(needsBeta(tp)).toBe(true)
    expect(needsBeta(dc)).toBe(false)
  })
  it('risk remediation uses AND with an authentication strength', () => {
    const b = compile(TEMPLATES.find((t) => t.key === 'user-risk')!.build(P2), ctx)
    expect(c(b, 'grantControls')).toMatchObject({ operator: 'AND', builtInControls: ['riskRemediation'], authenticationStrength: { id: '00000000-0000-0000-0000-000000000002' } })
    expect(c(b, 'conditions.userRiskLevels')).toEqual(['high'])
  })
})

describe('Conditional Access planner: builder and lint', () => {
  it('turns names into placeholders and keeps GUIDs and keywords', () => {
    const s = spec('X', { users: { include: 'select', includeUsers: 'jane@contoso.com\n11111111-2222-3333-4444-555555555555', includeGroups: 'Finance', excludeGroups: 'Contractors' }, locations: { include: 'select', includeNames: 'Head office', excludeTrusted: false, excludeNames: '' } })
    const b = compile(s, ctx)
    expect(c(b, 'conditions.users.includeUsers')).toEqual(['{{user:jane@contoso.com}}', '11111111-2222-3333-4444-555555555555'])
    expect(c(b, 'conditions.users.excludeGroups')).toEqual(['{{group:CA-Exclude-BreakGlass}}', '{{group:Contractors}}'])
    expect(c(b, 'conditions.locations.includeLocations')).toEqual(['{{location:Head office}}'])
  })
  it('round-trips every template through decompile', () => {
    for (const t of TEMPLATES) {
      const s = t.build(P2)
      const b = compile(s, ctx)
      const back = decompile(b, 'CA-Exclude-BreakGlass')
      expect(compile(back.spec, ctx), t.key).toEqual(b)
      expect(back.ignored, t.key).toEqual([])
    }
  })
  it('imports a Graph export, mapping the retired approved-app grant', () => {
    const exported = { value: [{ displayName: 'Old', state: 'enabled', conditions: { users: { includeUsers: ['GuestsOrExternalUsers'] }, applications: { includeApplications: ['Office365'] }, clientAppTypes: ['all'], platforms: { includePlatforms: ['iOS', 'android'] } }, grantControls: { operator: 'OR', builtInControls: ['approvedApplication', 'compliantApplication'] } }] }
    const [p] = parseImport(JSON.stringify(exported))
    const { spec: s, ignored } = decompile(p)
    expect(s.users.includeGuests).toHaveLength(6)
    expect(s.grant.controls).toEqual(['compliantApplication'])
    expect(ignored[0]).toMatch(/approvedApplication/)
    expect(() => parseImport('{"foo":1}')).toThrow(/Conditional Access/)
  })
  it('explains a policy in plain English', () => {
    const e = explain(TEMPLATES.find((t) => t.key === 'legacy-block')!.build(P2), 'BG').join(' ')
    expect(e).toContain('Applies to everyone, except break-glass group “BG”')
    expect(e).toContain('from Exchange ActiveSync or other clients')
    expect(e).toContain('BLOCK')
  })
  it('catches policies Graph would reject or that lock people out', () => {
    const msgs = (s: ReturnType<typeof emptySpec>, set = P2) => lint(s, set).map((x) => `${x.level}: ${x.msg}`).join('\n')
    expect(msgs(spec('X', { grant: { mode: 'block', operator: 'OR', controls: [], strength: '', terms: '' }, users: { excludeBreakGlass: false } }))).toMatch(/error: This blocks everyone from everything[\s\S]*Nobody is excluded|Nobody is excluded[\s\S]*error: This blocks everyone/)
    expect(msgs(spec('X', { grant: { mode: 'grant', operator: 'OR', controls: ['mfa'], strength: PHISHING_RESISTANT, terms: '' } }))).toMatch(/error: Use either “Require MFA” or an authentication strength/)
    expect(msgs(spec('X', { grant: { mode: 'grant', operator: 'OR', controls: ['passwordChange'], strength: '', terms: '' } }))).toMatch(/only works with a user-risk condition[\s\S]*must be combined/)
    expect(msgs(spec('X', { target: { apps: 'Office365' }, grant: { mode: 'none', operator: 'OR', controls: [], strength: '', terms: '' }, session: { persistent: 'never' } }))).toMatch(/error: Persistent browser session only works/)
    expect(msgs(spec('X', { grant: { mode: 'grant', operator: 'OR', controls: ['compliantApplication'], strength: '', terms: '' } }))).toMatch(/only exist on iOS and Android/)
    expect(msgs(spec('X', { signInRisk: ['high'] }), DEFAULT_SETTINGS)).toMatch(/Entra ID P2/)
    expect(msgs(spec('X', { session: { sif: 'hours', sifValue: '30' } }))).toMatch(/1–23 hours/)
    expect(msgs(spec('X', { users: { include: 'select', includeUsers: 'not-an-email' } }))).toMatch(/isn’t a user principal name/)
    expect(msgs(spec('X', { workload: { on: true, include: 'all', includeSps: '', excludeSps: '' } }))).toMatch(/can only block/)
  })
})

describe('Conditional Access planner: locations and script', () => {
  it('validates and builds named locations', () => {
    expect(locationIssues({ name: 'Office', kind: 'ip', trusted: true, ranges: '203.0.113.0/24\n10.0.0.0/8\nnope', countries: '', unknown: false, gps: false }))
      .toEqual(['“nope” isn’t a CIDR range (e.g. 203.0.113.10/32).', '10.0.0.0/8 is a private range: Entra sees your public IP, so this will never match.'])
    const ip = locationBody({ name: 'Office', kind: 'ip', trusted: true, ranges: '203.0.113.0/24\n2001:db8::/48', countries: '', unknown: false, gps: false })
    expect(ip).toMatchObject({ isTrusted: true, ipRanges: [{ '@odata.type': '#microsoft.graph.iPv4CidrRange' }, { '@odata.type': '#microsoft.graph.iPv6CidrRange' }] })
    const cn = locationBody({ name: 'X', kind: 'country', trusted: false, ranges: '', countries: 'ru kp', unknown: true, gps: true })
    expect(cn).toMatchObject({ countriesAndRegions: ['RU', 'KP'], includeUnknownCountriesAndRegions: true, countryLookupMethod: 'authenticatorAppGps' })
    expect(parseCountries('ru, KP;xx1')).toEqual({ codes: ['RU', 'KP'], invalid: ['XX1'] })
  })
  it('script creates locations, resolves placeholders and uses beta only where needed', () => {
    const set = { ...P2, blockCountries: 'RU, KP' }
    const sel = ['block-countries', 'token-protection', 'all-mfa', 'guests-terms']
    const built = buildSet(set, sel, [], [])
    const locs = autoLocations(set, sel)
    const s = buildScript(set, built, locs)
    expect(s).toContain("'@odata.type': '#microsoft.graph.countryNamedLocation'".replace(/'/g, '"'))
    expect(s).toContain('function Resolve-Refs')
    expect(s).toContain('Agreement.Read.All')
    expect(s).toContain('@{ beta = $true; json = @\'')
    expect(s).toContain("'beta/identity/conditionalAccess/policies'")
    expect(s).toContain('{{location:Blocked countries}}')
    // every here-string is closed at the start of a line
    expect((s.match(/@'\n/g) ?? []).length).toBe((s.match(/\n'@/g) ?? []).length)
  })
})
