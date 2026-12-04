import { describe, expect, it } from 'vitest'
import { LIBRARY, cleanFlags, collect, explain } from './Regex.logic'

const lib = (name: string) => LIBRARY.find((p) => p.name.startsWith(name))!
const run = (name: string) => collect(lib(name).pattern, lib(name).flags, lib(name).sample).matches.map((m) => m.text)

describe('regex tester', () => {
  it('library patterns compile and match their samples', () => {
    for (const p of LIBRARY) expect(collect(p.pattern, p.flags, p.sample).matches.length, p.name).toBeGreaterThan(0)
  })
  it('IPv4 rejects out-of-range octets', () => {
    expect(run('IPv4 address')).toEqual(['10.0.12.7', '192.168.1.254'])
  })
  it('finds GUIDs, SIDs, MACs and syslog lines', () => {
    expect(run('GUID')).toEqual(['3fa85f64-5717-4562-b3fc-2c963f66afa6'])
    expect(run('Windows SID')).toHaveLength(2)
    expect(run('MAC')).toEqual(['00:1A:2B:3C:4D:5E', '001a.2b3c.4d5f'])
    expect(run('syslog')).toHaveLength(2)
  })
  it('returns groups and named groups', () => {
    const r = collect(lib('HTTP status').pattern, 'g', lib('HTTP status').sample)
    expect(r.matches).toHaveLength(1)
    expect(r.matches[0].named?.status).toBe('503')
  })
  it('handles empty matches and caps', () => {
    expect(collect('x*', 'g', 'abc').matches.length).toBe(4)
    expect(collect('a', 'g', 'a'.repeat(50), 10)).toMatchObject({ capped: true })
    expect(() => collect('(', 'g', 'x')).toThrow()
  })
  it('explains constructs and warns about nested quantifiers', () => {
    const e = explain('^(\\d+)+$')
    expect(e.join('\n')).toMatch(/digit/)
    expect(e.join('\n')).toMatch(/exponential/)
    expect(cleanFlags('ggimxz')).toBe('gim')
  })
})
