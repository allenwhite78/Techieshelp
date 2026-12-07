import { describe, expect, it } from 'vitest'
import { EMPTY, SAMPLE, checks, csv, fishbone, items, markdown } from './Rca.logic'

describe('root cause worksheet', () => {
  it('reads marked causes', () => {
    expect(items('! Root\n? Maybe\nPlain')).toEqual([{ text: 'Root', mark: 'root' }, { text: 'Maybe', mark: 'unverified' }, { text: 'Plain', mark: 'factor' }])
  })
  it('passes the sample', () => {
    const c = checks(SAMPLE)
    expect(c[0].level).toBe('ok')
    expect(c.some((a) => /unverified/.test(a.text))).toBe(true)
  })
  it('catches blame, weak actions and gaps', () => {
    expect(checks(EMPTY)[0].level).toBe('info')
    const t = checks({ ...SAMPLE, whys: ['Server went down', 'Human error by the engineer', '', '', ''], rootCause: 'Human error', actions: [{ what: 'Remind staff to be more careful', type: 'correct', owner: '', due: '' }] }).map((a) => a.text).join('\n')
    expect(t).toMatch(/2 whys/)
    expect(t).toMatch(/“Human error” is where the analysis should start/)
    expect(t).toMatch(/Weak action/)
    expect(t).toMatch(/no owner or due date/)
    expect(t).toMatch(/No preventive action/)
    expect(t).toMatch(/No detection action/)
    expect(checks({ ...SAMPLE, statement: 'It broke because of the cert' }).some((a) => /already names a cause/.test(a.text))).toBe(true)
  })
  it('writes Markdown, CSV and a fishbone SVG', () => {
    const m = markdown(SAMPLE)
    expect(m).toContain('# Problem record: Customer portal outage after certificate expiry')
    expect(m).toContain('1. **Why?** The portal’s TLS certificate expired at 07:00.')
    expect(m).toContain('No alert on certificate expiry or renewal job failure **(root cause)**')
    expect(m).toContain('| Alert 21 days before any public certificate expires (synthetic TLS check) | Detective | Platform team | 2027-03-17 |')
    expect(csv(SAMPLE).split('\n')).toHaveLength(6)
    const svg = fishbone({ ...SAMPLE, title: 'A & <B>' })
    expect(svg).toMatch(/^<svg/)
    expect(svg).toContain('A &amp; &lt;B&gt;')
    expect(svg).toContain('font-weight="700">No alert on certificate expir…')
    expect((svg.match(/<text/g) ?? []).length).toBeGreaterThan(12)
  })
})
