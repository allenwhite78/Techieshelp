import { describe, expect, it } from 'vitest'
import { ADMIN_ROLES, BREAK_GLASS, DEFAULTS, PHISHING_RESISTANT_STRENGTH, buildPolicies, buildScript, parseCountries } from './CaPlanner.logic'

describe('Conditional Access planner', () => {
  it('builds nothing without a P1 licence', () => {
    expect(buildPolicies({ ...DEFAULTS, licence: 'none' })).toEqual([])
  })
  it('creates numbered, report-only policies that all exclude break-glass', () => {
    const p = buildPolicies(DEFAULTS)
    expect(p[0].code).toBe('CA001')
    for (const x of p) {
      expect(x.body.state).toBe('enabledForReportingButNotEnforced')
      expect(JSON.stringify(x.body)).toContain(BREAK_GLASS)
      expect(String(x.body.displayName)).toMatch(/^CA\d{3}-/)
    }
  })
  it('leaves out P2 risk policies on P1', () => {
    expect(buildPolicies({ ...DEFAULTS, licence: 'p1' }).some((x) => x.needs === 'P2')).toBe(false)
    expect(buildPolicies({ ...DEFAULTS, licence: 'p2' }).filter((x) => x.needs === 'P2')).toHaveLength(2)
  })
  it('uses phishing-resistant strength for admins and covers every admin role', () => {
    const admin = buildPolicies(DEFAULTS)[0].body as { grantControls: { authenticationStrength: { id: string } }; conditions: { users: { includeRoles: string[] } } }
    expect(admin.grantControls.authenticationStrength.id).toBe(PHISHING_RESISTANT_STRENGTH)
    expect(admin.conditions.users.includeRoles).toHaveLength(ADMIN_ROLES.length)
  })
  it('blocks legacy clients only', () => {
    const legacy = buildPolicies(DEFAULTS).find((x) => x.title.includes('LegacyAuth'))!.body as { conditions: { clientAppTypes: string[] }; grantControls: { builtInControls: string[] } }
    expect(legacy.conditions.clientAppTypes).toEqual(['exchangeActiveSync', 'other'])
    expect(legacy.grantControls.builtInControls).toEqual(['block'])
  })
  it('validates countries and adds a named location to the script', () => {
    expect(parseCountries('ru, KP;xx1 IR')).toEqual({ codes: ['RU', 'KP', 'IR'], invalid: ['XX1'] })
    const o = { ...DEFAULTS, blockCountries: 'RU, KP' }
    const s = buildScript(o, buildPolicies(o))
    expect(s).toContain("countriesAndRegions = @('RU', 'KP')")
    expect(s).toContain('{{BLOCKED_COUNTRIES_LOCATION_ID}}')
  })
  it('honours the prefix and the enable switch', () => {
    const p = buildPolicies({ ...DEFAULTS, prefix: 'POL', enable: true })
    expect(p[0].body.displayName).toMatch(/^POL001-/)
    expect(p[0].body.state).toBe('enabled')
  })
  it('script uses single-quoted here-strings that ConvertFrom-Json can read', () => {
    const s = buildScript(DEFAULTS, buildPolicies(DEFAULTS))
    expect(s).toContain("@'\n{")
    expect(s).toContain("\n'@")
    expect(s).toContain('New-MgIdentityConditionalAccessPolicy')
  })
})
