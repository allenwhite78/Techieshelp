import { describe, expect, it } from 'vitest'
import { FIELDS, SAMPLE, completeness, markdown } from './Hld.logic'

describe('HLD generator', () => {
  it('the sample is complete and renders tables for components', () => {
    expect(completeness(SAMPLE).pct).toBe(100)
    const md = markdown(SAMPLE)
    expect(md).toContain('# Customer Self-Service Portal: high-level design')
    expect(md).toContain('| Component | Responsibility | Technology |')
    expect(md).toContain('| Web front end | customer UI | Next.js on App Service |')
    expect(md).toContain('- Payments (stay in the existing billing system)')
    expect(md).not.toContain('TODO')
  })
  it('empty sections become TODOs and are reported', () => {
    const empty = { ...SAMPLE, security: '', risks: ' ' }
    const c = completeness(empty)
    expect(c.missing).toEqual(['Security', 'Risks and mitigations'])
    expect(markdown(empty)).toContain('> **TODO:** Authentication, authorisation')
    expect(markdown(empty)).toContain('_Incomplete: Security, Risks and mitigations._')
  })
  it('every section heading appears once', () => {
    const md = markdown(SAMPLE)
    for (const s of new Set(FIELDS.map((f) => f.section))) expect(md.split(`## ${s}\n`).length).toBe(2)
  })
})
