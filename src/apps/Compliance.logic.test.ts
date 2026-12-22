import { describe, expect, it } from 'vitest'
import { CONTROLS, FRAMEWORKS, readiness, toCsv, toMarkdown } from './Compliance.logic'

describe('Compliance readiness mapper', () => {
  it('maps every control to at least one framework, with unique ids', () => {
    expect(new Set(CONTROLS.map((c) => c.id)).size).toBe(CONTROLS.length)
    for (const c of CONTROLS) expect(Object.keys(c.refs).length).toBeGreaterThan(0)
  })
  it('covers all five Cyber Essentials controls', () => {
    const ce = new Set(CONTROLS.map((c) => c.refs.ce).filter(Boolean))
    for (const k of ['Firewalls', 'Secure configuration', 'Security update management', 'User access control', 'Malware protection']) expect(ce.has(k)).toBe(true)
  })
  it('scores readiness over applicable controls', () => {
    const ceControls = CONTROLS.filter((c) => c.refs.ce)
    expect(readiness('ce', {}).pct).toBeNull()
    const all = Object.fromEntries(ceControls.map((c) => [c.id, 'yes' as const]))
    expect(readiness('ce', all)).toMatchObject({ pct: 100, gaps: [] })
    const r = readiness('ce', { ...all, mfa: 'no', patch: 'partial' })
    expect(r.gaps.map((g) => g.id)).toEqual(['mfa', 'patch'])
    expect(r.pct).toBe(Math.round(((ceControls.length - 1.5) / ceControls.length) * 100))
  })
  it('exports CSV and Markdown', () => {
    const csv = toCsv(['ce', 'iso'], { mfa: 'yes' })
    expect(csv.split('\n')[0]).toBe('"area","control","status","Cyber Essentials","ISO 27001"')
    expect(csv).toContain('"A.8.5"')
    const md = toMarkdown(FRAMEWORKS.map((f) => f.key), { backup: 'no' }, 'Acme')
    expect(md).toContain('# Compliance readiness: Acme')
    expect(md).toContain('[No] Backups are protected from ransomware')
  })
  it('names only categories that exist in NIST CSF 2.0 and measures that exist in NIS2 Article 21(2)', () => {
    const csf = ['GV.OC', 'GV.RM', 'GV.RR', 'GV.PO', 'GV.OV', 'GV.SC', 'ID.AM', 'ID.RA', 'ID.IM', 'PR.AA', 'PR.AT', 'PR.DS', 'PR.PS', 'PR.IR', 'DE.CM', 'DE.AE', 'RS.MA', 'RS.AN', 'RS.CO', 'RS.MI', 'RC.RP', 'RC.CO']
    for (const c of CONTROLS) {
      for (const r of c.refs.nist?.split(', ') ?? []) expect(csf, `${c.id}: ${r}`).toContain(r)
      for (const r of c.refs.nis2?.split(', ') ?? []) expect(r, c.id).toMatch(/^(21\(2\)\([a-j]\)|Art\. (20(\(2\))?|23))$/)
    }
  })
})
