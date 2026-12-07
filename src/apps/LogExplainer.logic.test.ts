import { describe, expect, it } from 'vitest'
import { SAMPLE, approxTokens, buildMessages, detectType, knownCodes, prepare, putBack } from './LogExplainer.logic'

describe('local log explainer', () => {
  it('detects log types', () => {
    expect(detectType(SAMPLE)).toBe('syslog')
    expect(detectType('AADSTS50126: Error validating credentials')).toBe('entra')
    expect(detectType('Back-off restarting failed container; pod/api-7f CrashLoopBackOff')).toBe('kubernetes')
    expect(detectType('Log Name: Security\nSource: Microsoft-Windows-Security-Auditing\nEvent ID: 4625')).toBe('windows-event')
    expect(detectType('Traceback (most recent call last):\n  File "a.py", line 1')).toBe('stack-trace')
    expect(detectType('Get-Item : Cannot find path\nAt line:1 char:1\n    + CategoryInfo : ObjectNotFound')).toBe('powershell')
    expect(detectType('hello world')).toBe('generic')
  })

  it('explains known codes without a model', () => {
    const k = knownCodes(SAMPLE).map((x) => x.code)
    expect(k).toContain('HTTP 503')
    expect(knownCodes('Event ID: 4740 A user account was locked out').map((x) => x.code)).toEqual(['Event 4740'])
    expect(knownCodes('nothing to see')).toEqual([])
  })

  it('redacts, collapses repeats, keeps failures with context and fits a budget', () => {
    const p = prepare(SAMPLE, { redact: true, budget: 4000, context: 1 })
    expect(p.redacted).toBeGreaterThan(0)
    expect(p.text).not.toContain('198.51.100.23')
    expect(p.text).toContain('[repeated 3 times]')
    expect(p.text).toContain('cannot load certificate')
    expect(p.levels.error).toBeGreaterThan(2)
    const long = Array.from({ length: 400 }, (_, i) => `line ${i} ok ${'x'.repeat(i % 7)}${i % 50 === 0 ? ' ERROR disk failure' : ''}`).join('\n')
    const q = prepare(long, { redact: false, budget: 150, context: 0 })
    expect(q.truncated).toBe(true)
    expect(q.text.length).toBeLessThan(170)
    expect(q.text).toContain('…')
  })

  it('builds a prompt and puts redacted values back', () => {
    const p = prepare(SAMPLE, { redact: true, budget: 4000, context: 1 })
    const msgs = buildMessages({ type: 'syslog', known: knownCodes(SAMPLE), log: p.text, template: 'explain', question: 'Is the load balancer the problem?' })
    expect(msgs[1].content).toContain('HTTP 503')
    expect(msgs[1].content).toContain('Is the load balancer the problem?')
    const ip = p.items.find((i) => i.original === '198.51.100.23')!
    expect(putBack(`Clients like ${ip.placeholder} got 503s`, p.items)).toBe('Clients like 198.51.100.23 got 503s')
    expect(approxTokens('abcd'.repeat(10))).toBe(10)
  })
})
