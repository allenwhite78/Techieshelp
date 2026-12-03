import { describe, expect, it } from 'vitest'
import { DEFAULT_KEEP, KINDS, SAMPLE_LOG, sanitize, type Options } from './LogSanitizer.logic'

const all = (over: Partial<Options> = {}): Options => ({
  kinds: Object.fromEntries(KINDS.map((k) => [k.kind, true])) as Options['kinds'],
  style: 'tokens',
  terms: ['Contoso', 'Project Falcon'],
  keepDomains: DEFAULT_KEEP,
  ...over,
})

describe('sanitize', () => {
  const r = sanitize(SAMPLE_LOG, all())
  const out = r.output

  it('removes every sensitive value in the sample', () => {
    for (const leak of ['10.20.4.15', 'Summer2026!', 'jane.doe@contoso.com', '203.0.113.42', '3c:22:fb:9a:10:7e', '72f988bf-86f1-41af-91ab-2d7cd011db47', 'eyJhbGci', 'Zm9vYmFy', 'fe80::1c2a', 'AKIAIOSFODNN7EXAMPLE', 'jdoe', 'web-02.contoso.local', 'svc-backup', 'Falcon', 'sql01.corp']) {
      expect(out).not.toContain(leak)
    }
  })
  it('keeps structure: timestamps, masks, levels and allow-listed domains', () => {
    expect(out).toContain('2026-11-30 02:14:07 INFO')
    expect(out).toContain('255.255.255.0')
    expect(out).toContain('windows.net')
  })
  it('is consistent: the same value gets the same token', () => {
    const r2 = sanitize('a 10.0.0.1 b 10.0.0.1 c 10.0.0.2', all())
    expect(r2.output).toBe('a [IP-1] b [IP-1] c [IP-2]')
  })
  it('keeps key names but hides values', () => {
    expect(sanitize('password=hunter22 api_key: abc123def', all()).output).toBe('password=[SECRET-1] api_key: [SECRET-2]')
  })
  it('respects disabled categories and redact style', () => {
    const o = all({ kinds: { ...all().kinds, ipv4: false }, style: 'redact' })
    expect(sanitize('x 10.0.0.1 y a@b.com', o).output).toBe('x 10.0.0.1 y [REDACTED-EMAIL]')
  })
  it('does not treat timestamps or versions as addresses', () => {
    const t = sanitize('at 12:34:56 version 10.0.19045.1234 build 1.2.3', all())
    expect(t.output).toBe('at 12:34:56 version 10.0.19045.1234 build 1.2.3')
  })
  it('does not treat Windows paths as DOMAIN\\user', () => {
    expect(sanitize('C:\\Windows\\System32\\drivers', all()).output).toBe('C:\\Windows\\System32\\drivers')
  })
  it('is safe on huge input', () => {
    const big = 'line 10.0.0.1 ok\n'.repeat(50000)
    const t0 = Date.now()
    sanitize(big, all())
    expect(Date.now() - t0).toBeLessThan(3000)
  })
})
