import { beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('server-only', () => ({}))
import { allow, resetLimits } from './rateLimit'

const req = (ip: string) => new Request('http://x/', { headers: { 'x-forwarded-for': ip } })

describe('allow', () => {
  beforeEach(() => resetLimits())
  it('caps hits per client and scope', () => {
    for (let i = 0; i < 20; i++) expect(allow(req('192.0.2.1'), 'dl:a', 20, 'hour')).toBe(true)
    expect(allow(req('192.0.2.1'), 'dl:a', 20, 'hour')).toBe(false)
    expect(allow(req('192.0.2.1'), 'dl:b', 20, 'hour')).toBe(true)
    expect(allow(req('192.0.2.2'), 'dl:a', 20, 'hour')).toBe(true)
  })
  it('allows one vote per item per day', () => {
    expect(allow(req('198.51.100.7'), 'vote:app:x', 1, 'day')).toBe(true)
    expect(allow(req('198.51.100.7'), 'vote:app:x', 1, 'day')).toBe(false)
  })
})
