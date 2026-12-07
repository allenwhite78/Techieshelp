import { describe, expect, it } from 'vitest'
import { EMPTY, SAMPLE, checks, html, lines, markdown, plain, readability, syllables } from './KbArticle.logic'

describe('KB article builder', () => {
  it('counts syllables and reading ease', () => {
    expect(syllables('cat')).toBe(1)
    expect(syllables('password')).toBe(2)
    expect(syllables('credential')).toBe(3)
    expect(readability('Close Outlook. Open it again.').flesch).toBeGreaterThan(60)
    expect(readability('The utilisation of comprehensive authentication methodologies necessitates considerable organisational deliberation.').flesch).toBeLessThan(20)
  })
  it('cleans list markers', () => { expect(lines('1. Open\n- Close\n\n• Restart')).toEqual(['Open', 'Close', 'Restart']) })
  it('passes the sample', () => {
    const c = checks(SAMPLE)
    expect(c[0].level).toBe('ok')
  })
  it('flags the usual problems', () => {
    expect(checks(EMPTY)[0].level).toBe('info')
    const t = checks({ ...EMPTY, title: 'INC0012345 issue with VPN', steps: 'You need to utilise the client in order to authenticate. Then click on connect; then wait, then restart', symptoms: '' }).map((a) => a.text).join('\n')
    expect(t).toMatch(/No symptoms/)
    expect(t).toMatch(/Ticket numbers/)
    expect(t).toMatch(/utilise → use/)
    expect(t).toMatch(/click on → select/)
    expect(t).toMatch(/Start each step/)
    expect(checks({ ...SAMPLE, steps: 'Type password: Hunter2 into the box' }).some((a) => /password is in the article/.test(a.text))).toBe(true)
  })
  it('writes Markdown, HTML and plain text', () => {
    const now = new Date('2026-12-07T00:00:00Z')
    const md = markdown(SAMPLE, now)
    expect(md).toContain('# Outlook keeps asking for my password')
    expect(md).toContain('## Resolution\n\n1. Close Outlook')
    expect(md).toContain('Review by 2027-12-07')
    const h = html({ ...SAMPLE, title: 'A <b>' }, now)
    expect(h).toContain('<h1>A &lt;b&gt;</h1>')
    expect(h).toContain('<ol><li>Close Outlook</li>')
    expect(h).toContain('<a href="https://intranet.contoso.example/kb/0012">')
    expect(plain(SAMPLE)).toContain('Try this:\n1. Close Outlook')
  })
})
