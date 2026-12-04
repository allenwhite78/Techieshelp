import { describe, expect, it } from 'vitest'
import { HEADERS, STATUSES } from './HttpReference.data'
import { parseResponse, searchHeaders, searchStatuses } from './HttpReference.logic'

describe('HTTP reference', () => {
  it('has unique codes and header names', () => {
    expect(new Set(STATUSES.map((s) => s.code)).size).toBe(STATUSES.length)
    expect(new Set(HEADERS.map((h) => h.name.toLowerCase())).size).toBe(HEADERS.length)
  })
  it('searches by number, class and words', () => {
    expect(searchStatuses('502').map((s) => s.code)).toEqual([502])
    expect(searchStatuses('5xx').every((s) => s.code >= 500)).toBe(true)
    expect(searchStatuses('cloudflare origin').map((s) => s.code)).toContain(521)
    expect(searchStatuses('timeout').map((s) => s.code)).toEqual(expect.arrayContaining([408, 504]))
  })
  it('puts exact header matches first', () => {
    expect(searchHeaders('Vary:')[0].name).toBe('Vary')
    expect(searchHeaders('cors').length).toBeGreaterThan(4)
  })
  it('explains pasted curl -I output', () => {
    const r = parseResponse('HTTP/2 504\ncontent-type: text/html\ncf-ray: 8f1-LHR\nx-weird: 1\nstrict-transport-security: max-age=1')
    expect(r.statuses.map((s) => s.code)).toEqual([504])
    expect(r.headers.map((h) => h.header.name)).toEqual(['Content-Type', 'CF-Ray', 'Strict-Transport-Security'])
    expect(r.unknown).toEqual(['x-weird'])
  })
})
