import { describe, expect, it } from 'vitest'
import { DEFAULT_INCLUDED, ISO, POLICIES, SAMPLE } from './SecurityPolicy.data'
import { ceCoverage, checks, clauseRef, isoCoverage, mappingCsv, renderPack, renderPolicy, reviewDate, soaMarkdown, type Pack } from './SecurityPolicy.logic'

const pack = (p: Partial<Pack['profile']> = {}, x: Partial<Pack> = {}): Pack => ({ profile: { ...SAMPLE, ...p }, included: DEFAULT_INCLUDED, excluded: [], extra: {}, ...x })
const msgs = (pk: Pack) => checks(pk).map((f) => `${f.level}:${f.msg}`).join('\n')

describe('Security policy generator: data', () => {
  it('has unique policy and clause ids, and every ISO reference exists', () => {
    const ids = POLICIES.flatMap((p) => p.sections.flatMap((s) => s.clauses.map((c) => c.id)))
    expect(new Set(ids).size).toBe(ids.length)
    expect(new Set(POLICIES.map((p) => p.id)).size).toBe(POLICIES.length)
    for (const p of POLICIES) for (const s of p.sections) for (const c of s.clauses) for (const i of c.iso) expect(ISO[i], `${c.id} → ${i}`).toBeDefined()
    expect(POLICIES.length).toBeGreaterThanOrEqual(15)
    expect(ids.length).toBeGreaterThan(100)
  })
  it('renders every clause text without undefined values', () => {
    for (const p of POLICIES) for (const s of p.sections) for (const c of s.clauses) expect(c.text(SAMPLE)).not.toMatch(/undefined|NaN|\$\{/)
  })
})

describe('Security policy generator: checks', () => {
  it('passes Cyber Essentials with the sample settings', () => {
    expect(checks(pack()).filter((f) => f.level === 'fail')).toEqual([])
    expect(ceCoverage(pack()).every((c) => c.status === 'met')).toBe(true)
  })
  it('flags each Cyber Essentials requirement', () => {
    expect(msgs(pack({ mfa: 'none' }))).toMatch(/fail:Cyber Essentials requires MFA/)
    expect(msgs(pack({ mfa: 'remote-admin' }))).toMatch(/fail:MFA only for admins/)
    expect(msgs(pack({ pwMin: 6 }))).toMatch(/below the Cyber Essentials minimum of 8/)
    expect(msgs(pack({ mfa: 'none', pwMin: 10, blocklist: false }))).toMatch(/at least 12 characters/)
    expect(msgs(pack({ mfa: 'none', pwMin: 10, blocklist: true }))).not.toMatch(/at least 12 characters/)
    expect(msgs(pack({ lockout: 0 }))).toMatch(/No lockout/)
    expect(msgs(pack({ lockout: 20 }))).toMatch(/no more than 10/)
    expect(msgs(pack({ patchDays: 30 }))).toMatch(/fail:.*14 days/)
    expect(msgs(pack({ adminSeparate: false }))).toMatch(/fail:.*separate administrator/)
    expect(msgs(pack({ pinMin: 4 }))).toMatch(/minimum of 6/)
    const cov = ceCoverage(pack({ patchDays: 30 }))
    expect(cov.find((c) => c.control === 'updates')!.status).toBe('at-risk')
  })
  it('gives good-practice warnings', () => {
    expect(msgs(pack({ mfaMethod: 'sms' }))).toMatch(/warn:Text message codes/)
    expect(msgs(pack({ expiryDays: 90 }))).toMatch(/NIST SP 800-63B/)
    expect(msgs(pack({ immutable: false }))).toMatch(/ransomware/)
    expect(msgs(pack({ externalForwarding: true }))).toMatch(/forwarding rules/)
    expect(msgs(pack({ sector: 'health' }))).toMatch(/DSPT/)
    expect(msgs(pack({}, { included: DEFAULT_INCLUDED.filter((x) => x !== 'backup') }))).toMatch(/no backup policy/)
  })
  it('marks a control not covered when its policies are left out', () => {
    const pk = pack({}, { included: ['infosec', 'aup'] })
    expect(ceCoverage(pk).find((c) => c.control === 'firewalls')!.status).toBe('not-covered')
  })
})

describe('Security policy generator: output', () => {
  it('renders a numbered policy with references and settings', () => {
    const auth = POLICIES.find((p) => p.id === 'auth')!
    const md = renderPolicy(auth, pack())
    expect(md).toContain('# Password and Authentication Policy')
    expect(md).toContain('| Next review | 2028-01-04 |')
    expect(md).toMatch(/3\.2\.1 Passwords must be at least 12 characters long.* _\(A\.5\.17; CE: User access control\)_/)
    expect(renderPolicy(auth, pack(), { refs: false })).not.toContain('A.5.17')
  })
  it('drops excluded and conditional clauses and renumbers', () => {
    const auth = POLICIES.find((p) => p.id === 'auth')!
    const md = renderPolicy(auth, pack({ passwordManager: false }, { excluded: ['auth-blocklist'] }))
    expect(md).not.toContain('password manager')
    expect(md).not.toContain('breached passwords are blocked')
    const lockout = auth.sections[1].clauses.find((c) => c.id === 'auth-lockout')!
    expect(clauseRef(auth, lockout, pack({}, { excluded: ['auth-blocklist'] }))).toBe('3.2.2')
  })
  it('adds the classification table, BYOD wording and extra text', () => {
    const data = POLICIES.find((p) => p.id === 'data')!
    expect(renderPolicy(data, pack({ scheme: 'gov' }))).toContain('**OFFICIAL-SENSITIVE**')
    const dev = POLICIES.find((p) => p.id === 'devices')!
    expect(renderPolicy(dev, pack({ byod: 'none' }))).toContain('Personal devices must not be used')
    expect(renderPolicy(dev, pack({ byod: 'none' }))).not.toContain('jailbroken')
    expect(renderPolicy(dev, pack({}, { extra: { devices: 'Use the blue bag.' } }))).toContain('Additional requirements\n\nUse the blue bag.')
  })
  it('builds the pack, Annex A coverage and the CSV mapping', () => {
    expect(renderPack(pack()).match(/^# /gm)!.length).toBe(POLICIES.length + 1)
    const iso = isoCoverage(pack())
    expect(iso.covered.length).toBe(Object.keys(ISO).length)
    expect(iso.covered.map((r) => r.id).slice(0, 3)).toEqual(['5.1', '5.2', '5.4'])
    expect(soaMarkdown(pack())).toContain('| A.8.13 | Information backup |')
    const csv = mappingCsv(pack())
    expect(csv.split('\r\n')[0]).toBe('Policy,Clause,Requirement,ISO 27001:2022 Annex A,Cyber Essentials')
    expect(csv).toContain('A.8.8')
    expect(reviewDate({ ...SAMPLE, effective: 'bad' })).toBe('')
  })
})
