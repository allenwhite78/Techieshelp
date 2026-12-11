import { readFileSync } from 'fs'
import { join } from 'path'
import { describe, expect, it } from 'vitest'
import { SECURITY_TXT_EXPIRES, securityTxt } from './securityTxt'
import { missingOperatorDetails, sectionAnchors } from './pages'
import thirdParty from './third-party.json'

describe('security.txt', () => {
  it('has not expired and isn’t within 30 days of expiry (renew SECURITY_TXT_EXPIRES)', () => {
    const days = (Date.parse(SECURITY_TXT_EXPIRES) - Date.now()) / 86_400_000
    expect(days, 'security.txt expires within 30 days: move SECURITY_TXT_EXPIRES forward (at most a year)').toBeGreaterThan(30)
    expect(days, 'RFC 9116 recommends an expiry less than a year ahead').toBeLessThanOrEqual(400)
  })
  it('has the RFC 9116 fields, with Contact first', () => {
    const t = securityTxt('security@contoso.example')
    expect(t.split('\n')[0]).toBe('Contact: mailto:security@contoso.example')
    for (const f of ['Expires:', 'Preferred-Languages: en', 'Canonical:', 'Policy:']) expect(t).toContain(f)
    expect(t).toMatch(/Expires: \d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z/)
  })
  it('leaves out the Policy line until /security is published', () => {
    expect(securityTxt('security@contoso.example', false)).not.toContain('Policy:')
  })
})

describe('third-party licences', () => {
  it('lists exactly the packages in package.json (run npm run legal:licences after changing dependencies)', () => {
    const pkg = JSON.parse(readFileSync(join(__dirname, '..', '..', 'package.json'), 'utf8')) as { dependencies: Record<string, string> }
    expect(thirdParty.map((r) => r.name).sort()).toEqual(Object.keys(pkg.dependencies).sort())
    for (const r of thirdParty) expect(r.license, r.name).toBeTruthy()
  })
})

describe('operator details', () => {
  it('blocks publishing until name, address and email are set, plus retention for privacy', () => {
    expect(missingOperatorDetails({}, 'terms')).toEqual(['Operator name', 'Operator address', 'Contact email (Brand tab)'])
    const full = { operatorName: 'A', operatorAddress: 'B', contactEmail: 'c@contoso.example' }
    expect(missingOperatorDetails(full, 'terms')).toEqual([])
    expect(missingOperatorDetails(full, 'privacy')).toEqual(['Server log retention', 'Analytics data retention'])
    expect(missingOperatorDetails({ ...full, serverLogRetention: 'x', analyticsRetention: '14 months' }, 'privacy')).toEqual([])
  })
  it('gives each section a unique anchor', () => {
    expect(sectionAnchors(['Your rights', 'Cookies & storage', 'Your rights'])).toEqual(['your-rights', 'cookies-and-storage', 'your-rights-2'])
  })
})
