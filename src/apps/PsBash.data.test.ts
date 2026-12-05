import { describe, expect, it } from 'vitest'
import { CATS, ENTRIES, search } from './PsBash.data'

describe('PowerShell ↔ Bash reference', () => {
  it('every entry has both sides and tasks are unique per category', () => {
    for (const e of ENTRIES) { expect(e.ps.trim()).not.toBe(''); expect(e.bash.trim()).not.toBe('') }
    const keys = ENTRIES.map((e) => `${e.cat}|${e.task}`)
    expect(new Set(keys).size).toBe(keys.length)
    expect(ENTRIES.length).toBeGreaterThan(80)
    expect(CATS).toContain('Network')
  })
  it('searches across both languages', () => {
    expect(search('grep', 'all').length).toBeGreaterThan(2)
    expect(search('Get-FileHash', 'all')[0].bash).toBe('sha256sum file.iso')
    expect(search('', 'Services').every((e) => e.cat === 'Services')).toBe(true)
    expect(search('zzzz', 'all')).toEqual([])
  })
})
