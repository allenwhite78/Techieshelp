import { describe, expect, it } from 'vitest'
import { DEFAULTS, blueprint, toMarkdown } from './Iam.logic'

const text = (i = DEFAULTS) => blueprint(i).flatMap((s) => s.items.map((x) => x.text)).join('\n')

describe('IAM blueprint', () => {
  it('adds CIAM only when there are customers', () => {
    expect(text()).not.toMatch(/customer identity/)
    expect(text({ ...DEFAULTS, users: ['customers'] })).toMatch(/customer identity/)
  })
  it('uses PKCE for SPAs and managed identities for workloads', () => {
    const t = text({ ...DEFAULTS, apps: ['spa', 'servers'] })
    expect(t).toMatch(/PKCE/)
    expect(t).toMatch(/managed identities/)
  })
  it('raises MFA strength for high assurance', () => {
    expect(text({ ...DEFAULTS, assurance: 'high' })).toMatch(/Phishing-resistant MFA for everyone/)
  })
  it('suggests a cloud IdP when there is none', () => {
    expect(text({ ...DEFAULTS, idp: 'none' })).toMatch(/Adopt a cloud identity provider/)
    expect(toMarkdown(DEFAULTS, blueprint(DEFAULTS))).toMatch(/^# Identity & access blueprint/)
  })
})
