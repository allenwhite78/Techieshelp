import { describe, expect, it } from 'vitest'
import { ENTRIES } from './WinErrors.data'
import { decode, hresultFromWin32, lookup, parseNumbers } from './WinErrors.logic'

const names = (q: string) => lookup(q).matches.map((m) => m.entry.name)

describe('Windows error translator', () => {
  it('has unique codes per kind', () => {
    const keys = ENTRIES.map((e) => `${e.kind}:${e.code >>> 0}`)
    expect(new Set(keys).size).toBe(keys.length)
  })
  it('parses hex, decimal and signed forms', () => {
    expect(parseNumbers('0x80070005')).toEqual([0x80070005])
    expect(parseNumbers('-2147024891')).toEqual([0x80070005])
    expect(parseNumbers('80070005')).toContain(0x80070005)
    expect(parseNumbers('7B')).toEqual([0x7b])
    expect(parseNumbers('access denied')).toEqual([])
  })
  it('decodes an HRESULT wrapping a Win32 error', () => {
    const d = decode(0x80070005)
    expect(d.kind).toBe('hresult')
    expect(d.facility?.code).toBe(7)
    expect(d.win32).toBe(5)
    expect(names('0x80070005')).toContain('ERROR_ACCESS_DENIED')
  })
  it('recognises NTSTATUS', () => {
    expect(decode(0xc0000234).kind).toBe('ntstatus')
    expect(names('0xC0000234')).toEqual(['STATUS_ACCOUNT_LOCKED_OUT'])
  })
  it('finds Windows Update and servicing codes', () => {
    expect(decode(0x8024402c).facility?.name).toBe('Windows Update')
    expect(names('0x800f0922')).toEqual(['CBS_E_INSTALLERS_FAILED'])
    expect(names('0x80072EE7')).toEqual(['ERROR_INTERNET_NAME_NOT_RESOLVED'])
  })
  it('treats small hex as a stop code and decimal as Win32', () => {
    expect(names('0x7B')).toContain('INACCESSIBLE_BOOT_DEVICE')
    expect(names('1603')[0]).toBe('ERROR_INSTALL_FAILURE')
    expect(names('0x0000007E')).toContain('SYSTEM_THREAD_EXCEPTION_NOT_HANDLED')
  })
  it('searches by name and words', () => {
    expect(names('DPC_WATCHDOG_VIOLATION')[0]).toBe('DPC_WATCHDOG_VIOLATION')
    expect(names('trust relationship')).toContain('ERROR_TRUSTED_RELATIONSHIP_FAILURE')
    expect(lookup('').matches).toEqual([])
  })
  it('converts Win32 to HRESULT', () => {
    expect(hresultFromWin32(5)).toBe(0x80070005)
    expect(hresultFromWin32(1603)).toBe(0x80070643)
  })
})
