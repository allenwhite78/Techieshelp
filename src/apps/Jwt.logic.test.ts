import { describe, expect, it } from 'vitest'
import { b64urlDecode, decodeJwt, timing, warningsFor } from './Jwt.logic'

const enc = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url')
const make = (h: unknown, p: unknown) => `${enc(h)}.${enc(p)}.sig`

describe('JWT decoder', () => {
  it('decodes header and payload, including UTF-8 and a Bearer prefix', () => {
    const r = decodeJwt(`Bearer ${make({ alg: 'RS256', typ: 'JWT' }, { sub: '123', name: 'Zoë' })}`)
    expect(r.ok).toBe(true)
    if (r.ok) { expect(r.jwt.header.alg).toBe('RS256'); expect(r.jwt.payload.name).toBe('Zoë') }
    expect(b64urlDecode(Buffer.from('a?b>').toString('base64url'))).toBe('a?b>')
  })
  it('explains bad input', () => {
    expect(decodeJwt('abc')).toMatchObject({ ok: false })
    expect(decodeJwt('a.b.c.d.e')).toMatchObject({ ok: false, error: expect.stringMatching(/JWE/) })
    expect(decodeJwt('###.###.x')).toMatchObject({ ok: false })
  })
  it('works out expiry', () => {
    expect(timing({ exp: 2000, iat: 1000 }, 1500)).toMatchObject({ state: 'valid', lifetimeMin: 17 })
    expect(timing({ exp: 1000 }, 1500).state).toBe('expired')
    expect(timing({ nbf: 2000, exp: 3000 }, 1500).state).toBe('not-yet')
    expect(timing({}, 1500).state).toBe('no-expiry')
  })
  it('warns about risky tokens', () => {
    const r = decodeJwt(make({ alg: 'none' }, { sub: 'x' }))
    if (!r.ok) throw new Error()
    const w = warningsFor(r.jwt, 0)
    expect(w.join(' ')).toMatch(/"none"/)
    expect(w.join(' ')).toMatch(/No exp/)
    expect(w.join(' ')).toMatch(/No aud/)
  })
})
