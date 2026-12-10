import { describe, expect, it } from 'vitest'
import { validateScene } from '../walkthroughs/validate'
import { SAMPLE_HEADERS, analyze } from './HeaderAnalyzer.logic'
import { aligned, emailAuthScene, emailFacts, masker, orgDomain } from './HeaderAnalyzer.scene'

const GOOGLE = `Received: from mail-sor-f41.google.com (mail-sor-f41.google.com. [209.85.220.41])
        by mx.google.com with SMTPS id abc; Tue, 1 Dec 2026 10:00:02 -0800 (PST)
Authentication-Results: mx.google.com;
       dkim=pass header.i=@fabrikam.com header.s=s2026 header.b=AbCd;
       spf=pass (google.com: domain of alerts@fabrikam.com designates 209.85.220.41 as permitted sender) smtp.mailfrom=alerts@fabrikam.com;
       dmarc=pass (p=REJECT sp=REJECT dis=NONE) header.from=fabrikam.com
Received-SPF: pass (google.com: domain of alerts@fabrikam.com designates 209.85.220.41 as permitted sender) client-ip=209.85.220.41;
From: Fabrikam Alerts <alerts@fabrikam.com>
To: someone@contoso.com
Subject: Weekly report
Date: Tue, 1 Dec 2026 10:00:00 -0800`

describe('emailFacts', () => {
  it('reads the sample (Microsoft format)', () => {
    const f = emailFacts(analyze(SAMPLE_HEADERS))
    expect(f).toMatchObject({ fromDomain: 'contoso.com', envelopeDomain: 'mailer.example.net', senderIp: '198.51.100.77', dkimDomain: 'mailer.example.net', action: 'quarantine' })
    expect(f.dmarc?.result).toBe('fail')
  })
  it('reads Google-format results, the policy and the client IP', () => {
    const f = emailFacts(analyze(GOOGLE))
    expect(f).toMatchObject({ fromDomain: 'fabrikam.com', envelopeDomain: 'fabrikam.com', senderIp: '209.85.220.41', receiver: 'mx.google.com', policy: 'reject', selector: 's2026' })
  })
})

describe('alignment', () => {
  it('compares organisational domains', () => {
    expect(orgDomain('mail.news.contoso.co.uk')).toBe('contoso.co.uk')
    expect(aligned('bounce.contoso.com', 'contoso.com')).toBe(true)
    expect(aligned('mailer.example.net', 'contoso.com')).toBe(false)
  })
})

describe('masking', () => {
  it('keeps one placeholder per organisation and uses documentation addresses', () => {
    const m = masker(true)
    expect(m.domain('contoso.com', 'sender')).toBe('sender.example')
    expect(m.domain('mail.contoso.com')).toBe('mail.sender.example')
    expect(m.ip('203.0.113.9')).toBe('192.0.2.10')
    expect(m.ip('203.0.113.9')).toBe('192.0.2.10')
    expect(m.ip('2603:10a6::1')).toMatch(/^2001:db8::/)
  })
  it('passes values through when off', () => {
    expect(masker(false).domain('contoso.com')).toBe('contoso.com')
  })
})

describe('emailAuthScene', () => {
  it('builds a valid scene for both header styles, masked and not', () => {
    for (const raw of [SAMPLE_HEADERS, GOOGLE]) for (const mask of [true, false]) {
      const s = emailAuthScene(analyze(raw), { mask })!
      expect(validateScene(s).filter((i) => i.level === 'error')).toEqual([])
    }
  })
  it('never shows real domains, hosts or IPs when masked', () => {
    for (const raw of [SAMPLE_HEADERS, GOOGLE]) {
      const json = JSON.stringify(emailAuthScene(analyze(raw), { mask: true }))
      for (const real of ['contoso', 'fabrikam', 'mailer.example.net', 'google', 'outlook', '198.51.100.77', '209.85.220.41', 's2026']) expect(json, real).not.toContain(real)
    }
  })
  it('shows the real values when unmasked', () => {
    const json = JSON.stringify(emailAuthScene(analyze(GOOGLE), { mask: false }))
    expect(json).toContain('fabrikam.com')
    expect(json).toContain('209.85.220.41')
  })
  it('ends in quarantine for the spoofed sample and delivery for the good one', () => {
    expect(emailAuthScene(analyze(SAMPLE_HEADERS), { mask: true })!.steps.at(-1)!.title).toBe('Verdict: quarantined')
    expect(emailAuthScene(analyze(GOOGLE), { mask: true })!.steps.at(-1)!.title).toBe('Verdict: delivered')
  })
  it('returns null without any authentication results', () => {
    expect(emailAuthScene(analyze('From: a@b.com\nTo: c@d.com'), { mask: true })).toBeNull()
  })
})
