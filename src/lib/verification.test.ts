import { describe, expect, it } from 'vitest'
import { metaTagsError, parseMetaTags, verificationToken, verificationTokens } from './verification'

describe('site verification', () => {
  it('pulls the code out of a pasted meta tag, TXT value or bare code', () => {
    expect(verificationToken('<meta name="google-site-verification" content="AbC123_-xyz987" />')).toBe('AbC123_-xyz987')
    expect(verificationToken('google-site-verification=AbC123_-xyz987')).toBe('AbC123_-xyz987')
    expect(verificationToken('  AbC123_-xyz987 ')).toBe('AbC123_-xyz987')
    expect(verificationToken("<meta name='msvalidate.01' content='0123456789ABCDEF0123456789ABCDEF'>")).toBe('0123456789ABCDEF0123456789ABCDEF')
  })
  it('rejects anything that could break out of the attribute', () => {
    expect(verificationToken('"><script>alert(1)</script>')).toBe('')
    expect(verificationToken('abc def ghi')).toBe('')
    expect(verificationToken('')).toBe('')
  })
  it('handles several codes', () => {
    expect(verificationTokens('code_one_123\ncode_two_456\ncode_one_123')).toEqual(['code_one_123', 'code_two_456'])
    expect(verificationTokens('<meta name="google-site-verification" content="aaaaaa111"><meta name="google-site-verification" content="bbbbbb222">')).toEqual(['aaaaaa111', 'bbbbbb222'])
  })
  it('parses other verification tags and blocks dangerous names', () => {
    const input = '<meta name="p:domain_verify" content="1a2b3c4d5e6f"/>\nfacebook-domain-verification: abcdef123456\n<meta http-equiv="refresh" content="0;url=https://evil">\nrobots: noindex12345'
    expect(parseMetaTags(input)).toEqual([{ name: 'p:domain_verify', content: '1a2b3c4d5e6f' }, { name: 'facebook-domain-verification', content: 'abcdef123456' }])
    expect(metaTagsError(input)).toMatch(/^2 line/)
    expect(metaTagsError('yandex-verification: 0123456789abcdef')).toBeNull()
    expect(parseMetaTags('p:domain_verify: 1a2b3c4d5e6f')).toEqual([{ name: 'p:domain_verify', content: '1a2b3c4d5e6f' }])
  })
})
