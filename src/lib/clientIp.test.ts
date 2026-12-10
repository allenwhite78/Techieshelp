import { describe, expect, it } from 'vitest'
import { clientIp } from './clientIp'

const req = (h: Record<string, string>) => new Request('http://x/api/whoami', { headers: h })
describe('clientIp', () => {
  it('uses the proxy-added address', () => {
    expect(clientIp(req({ 'x-forwarded-for': '198.51.100.9, 203.0.113.5' }))).toBe('203.0.113.5')
    expect(clientIp(req({ 'cf-connecting-ip': '2001:DB8::1', 'x-forwarded-for': '192.0.2.1' }))).toBe('2001:db8::1')
    expect(clientIp(req({ 'x-real-ip': '192.0.2.7' }))).toBe('192.0.2.7')
  })
  it('ignores junk', () => {
    expect(clientIp(req({ 'x-forwarded-for': '<script>' }))).toBeNull()
    expect(clientIp(req({}))).toBeNull()
  })
})
