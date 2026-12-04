import { describe, expect, it } from 'vitest'
import { SAMPLE_HEADERS, addrOf, analyze, parseAuth, parseHeaders, parseReceived } from './HeaderAnalyzer.logic'

describe('parsing', () => {
  it('unfolds continuation lines and stops at the body', () => {
    const h = parseHeaders('Subject: hello\n world\nX-A: 1\n\nBody: not a header')
    expect(h).toEqual([{ name: 'Subject', value: 'hello world' }, { name: 'X-A', value: '1' }])
  })
  it('parses Received lines', () => {
    const r = parseReceived('from mta-17.mailer.example.net (198.51.100.77) by mx.contoso.com with ESMTPS id abc; Thu, 3 Dec 2026 09:14:49 +0000')
    expect(r).toMatchObject({ from: 'mta-17.mailer.example.net', fromIp: '198.51.100.77', by: 'mx.contoso.com', with: 'ESMTPS' })
    expect(r.date?.toISOString()).toBe('2026-12-03T09:14:49.000Z')
  })
  it('parses Authentication-Results', () => {
    const a = parseAuth('mx.contoso.com; spf=pass smtp.mailfrom=a.com; dkim=fail header.d=b.com; dmarc=fail action=quarantine header.from=c.com')
    expect(a.map((x) => `${x.method}=${x.result}`)).toEqual(['spf=pass', 'dkim=fail', 'dmarc=fail'])
    expect(a[2].props['header.from']).toBe('c.com')
  })
  it('extracts addresses', () => {
    expect(addrOf('"Jane" <Jane@Contoso.com>')).toEqual({ name: 'Jane', email: 'jane@contoso.com', domain: 'contoso.com' })
    expect(addrOf('bob@example.com').domain).toBe('example.com')
  })
})

describe('analyze sample (phishing)', () => {
  const a = analyze(SAMPLE_HEADERS)
  const text = a.findings.map((f) => `${f.level}:${f.text}`).join('\n')
  it('orders hops oldest first with delays', () => {
    expect(a.hops[0].fromIp).toBe('203.0.113.45')
    expect(a.hops).toHaveLength(4)
    expect(a.totalSeconds).toBe(6)
  })
  it('flags the spoofing signs', () => {
    expect(text).toMatch(/bad:DMARC fail/)
    expect(text).toMatch(/bad:The display name shows “it-desk@contoso.com”/)
    expect(text).toMatch(/warn:Replies go to a different domain/)
    expect(text).toMatch(/bad:Microsoft spam confidence level \(SCL\) 5/)
    expect(text).toMatch(/ok:SPF pass/)
  })
  it('handles empty input', () => expect(analyze('').findings[0].text).toMatch(/Paste/))
})
