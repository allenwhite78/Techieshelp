import { describe, expect, it } from 'vitest'
import { parseMode, parseUmask, toChmodSymbolic, toOctal, toSymbolic, umaskDefaults, warnings } from './Chmod.logic'

describe('chmod calculator', () => {
  it('converts both ways', () => {
    expect(toSymbolic(0o755)).toBe('rwxr-xr-x')
    expect(toOctal(0o755)).toBe('755')
    expect(toSymbolic(0o4755)).toBe('rwsr-xr-x')
    expect(toSymbolic(0o1777)).toBe('rwxrwxrwt')
    expect(toSymbolic(0o2644)).toBe('rw-r-Sr--')
    expect(toOctal(0o2775)).toBe('2775')
    expect(toChmodSymbolic(0o4750)).toBe('u=rwxs,g=rx,o=')
  })
  it('parses numeric and symbolic modes', () => {
    expect(parseMode('0644')).toBe(0o644)
    expect(parseMode('4755')).toBe(0o4755)
    expect(parseMode('-rwsr-xr-x')).toBe(0o4755)
    expect(parseMode('drwxrwxrwt')).toBe(0o1777)
    expect(parseMode('rw-r-Sr--')).toBe(0o2644)
    expect(parseMode('999')).toBeNull()
    expect(parseMode('rwx')).toBeNull()
  })
  it('applies umask', () => {
    expect(parseUmask('022')).toBe(0o22)
    expect(umaskDefaults(0o22)).toEqual({ file: 0o644, dir: 0o755 })
    expect(umaskDefaults(0o77)).toEqual({ file: 0o600, dir: 0o700 })
    expect(parseUmask('0778')).toBeNull()
  })
  it('warns about risky bits', () => {
    expect(warnings(0o777)[0]).toMatch(/World-writable/)
    expect(warnings(0o644)).toEqual([])
  })
  it('reads ls output with an ACL or SELinux mark', () => {
    expect(parseMode('-rwxr-xr-x+')).toBe(0o755)
    expect(parseMode('drwxr-sr-x.')).toBe(0o2755)
  })
})
