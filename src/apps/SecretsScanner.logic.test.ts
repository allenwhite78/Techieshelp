import { describe, expect, it } from 'vitest'
import { mask, redact, sample, scan, summary } from './SecretsScanner.logic'

const ids = (t: string) => scan(t).findings.filter((f) => !f.placeholder).map((f) => f.rule.id)

describe('secrets scanner', () => {
  it('finds every secret in the sample and ignores placeholders', () => {
    const r = scan(sample())
    const real = r.findings.filter((f) => !f.placeholder).map((f) => f.rule.id)
    expect(real).toEqual(['url-credentials', 'aws-access-key', 'aws-secret', 'github-token', 'conn-password', 'private-key'])
    expect(summary(r.findings).placeholders).toBe(2)
  })
  it('reports line and column', () => {
    const f = scan('a\nb token="' + 'abcdefgh12345678' + '"').findings[0]
    expect(f.line).toBe(2)
    expect(f.col).toBe(10)
  })
  it('recognises other providers', () => {
    expect(ids('k = AIza' + 'SyD4x9Kq2LmN8pR5tV7wX0yZ1aB3cE6fG9h')).toEqual(['google-api-key'])
    expect(ids('s = ' + 'abc' + '8Q~' + 'Zx9Kq2LmN8pR5tV7wX0yZ1aB3cE6fG9hJ')).toEqual(['azure-client-secret'])
    expect(ids('AccountKey=' + 'A'.repeat(86) + '==')).toEqual(['azure-storage'])
    expect(ids('eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.dozjgNryP4J3jVmNHl0w5N_XgL0n3I9PlFUP0THsR8U')).toEqual(['jwt'])
  })
  it('does not flag documentation examples', () => {
    expect(ids('AKIAIOSFODNN7EXAMPLE')).toEqual([])
    expect(ids('password = "' + 'xxxxxxxxxx' + '"')).toEqual([])
  })
  it('redacts values and private key blocks', () => {
    const t = sample()
    const out = redact(t, scan(t).findings)
    expect(out).toContain('[REDACTED:github-token]')
    expect(out).toContain('postgres://app:[REDACTED:url-credentials]@')
    expect(out).not.toContain('b3BlbnNzaC1rZXkt')
    expect(out).toContain('API_KEY="${API_KEY}"')
  })
  it('masks and copes with huge or empty input', () => {
    expect(mask('abcdefghijkl')).toBe('abcd******kl')
    expect(scan('').findings).toEqual([])
    expect(scan('x'.repeat(2_100_000)).truncated).toBe(true)
  })
})
