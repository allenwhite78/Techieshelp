import type { Source } from './kit/sources'
import { ENTRIES, FACILITIES, type ErrorEntry, type Kind } from './WinErrors.data'

export const LAST_CHECKED = 'December 2026'

/** Official sources for the dated facts (APP_PRINCIPLES 4.3), shown with the "last checked" note. */
export const SOURCES: Source[] = [
  { label: '[MS-ERREF] Windows Error Codes: HRESULT, Win32 and NTSTATUS values (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/openspecs/windows_protocols/ms-erref/1bc92ddf-b79e-413c-bbaa-99a5281a6c90' },
  { label: 'Bug check code reference (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/windows-hardware/drivers/debugger/bug-check-code-reference2' },
]
export const KIND_LABEL: Record<Kind, string> = { win32: 'Win32 error', hresult: 'HRESULT', ntstatus: 'NTSTATUS', stop: 'Stop code (BSOD)', setup: 'Windows setup' }

export const hex = (n: number, pad = 8) => '0x' + (n >>> 0).toString(16).toUpperCase().padStart(pad, '0')

export type Decoded = {
  value: number
  hex: string
  decimal: string
  signed: string
  kind: 'hresult' | 'ntstatus' | 'small'
  severity?: string
  facility?: { code: number; name: string }
  code?: number
  win32?: number // when the HRESULT wraps a Win32 error
}

export type Match = { entry: ErrorEntry; via: string }
export type Result = { query: string; decoded: Decoded[]; matches: Match[]; words: boolean }

/** Every plausible numeric reading of what was typed: 0x… is hex, digits are decimal (and hex too), a–f means hex. */
export function parseNumbers(raw: string): number[] {
  const s = raw.trim().replace(/[\s,_]/g, '').replace(/^stop:?/i, '').replace(/[hH]$/, '')
  if (!s) return []
  const out: number[] = []
  const add = (n: number) => { if (Number.isFinite(n) && n >= -2147483648 && n <= 0xffffffff && !out.includes(n >>> 0)) out.push(n >>> 0) }
  if (/^0x[0-9a-f]{1,8}$/i.test(s)) add(parseInt(s.slice(2), 16))
  else if (/^-\d{1,10}$/.test(s)) add(parseInt(s, 10))
  else if (/^\d{1,10}$/.test(s)) { add(parseInt(s, 10)); if (s.length >= 3) add(parseInt(s, 16)) }
  else if (/^[0-9a-f]{1,8}$/i.test(s)) add(parseInt(s, 16))
  return out
}

export function decode(v: number): Decoded {
  const u = v >>> 0
  const d: Decoded = { value: u, hex: hex(u), decimal: String(u), signed: String(u | 0), kind: 'small' }
  if (u >= 0x80000000) {
    const sev = u >>> 30
    const isNt = sev === 3 && ((u >>> 16) & 0xfff) === 0
    d.kind = isNt ? 'ntstatus' : 'hresult'
    d.severity = isNt ? 'Error' : sev === 3 ? 'Error (customer/NT bit set)' : 'Failure'
    const fac = isNt ? (u >>> 16) & 0xfff : (u >>> 16) & 0x7ff
    d.facility = { code: fac, name: FACILITIES[fac] ?? (isNt ? 'NT (generic)' : 'Unknown / vendor-specific') }
    d.code = u & 0xffff
    if (!isNt && fac === 7) d.win32 = d.code
  }
  return d
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

export function lookup(raw: string): Result {
  const query = raw.trim()
  const res: Result = { query, decoded: [], matches: [], words: false }
  if (!query) return res
  const seen = new Set<ErrorEntry>()
  const push = (entry: ErrorEntry | undefined, via: string) => { if (entry && !seen.has(entry)) { seen.add(entry); res.matches.push({ entry, via }) } }
  const nums = parseNumbers(query)
  const explicitHex = /^\s*0x/i.test(query) || /[a-f]/i.test(query.replace(/^\s*stop:?/i, ''))
  for (const n of nums) {
    const d = decode(n)
    res.decoded.push(d)
    for (const e of ENTRIES.filter((e) => e.code >>> 0 === n && e.kind !== 'win32')) push(e, 'exact')
    if (d.win32 != null) push(ENTRIES.find((e) => e.kind === 'win32' && e.code === d.win32), `${d.hex} wraps Win32 error ${d.win32}`)
    if (n < 0x10000) {
      // A small number may be a Win32 error (decimal) or a stop code (hex)
      push(ENTRIES.find((e) => e.kind === 'win32' && e.code === n), explicitHex ? `Win32 error ${n} (${hex(n, 0).toLowerCase()})` : 'exact')
      push(ENTRIES.find((e) => e.kind === 'stop' && e.code === n), `stop code ${hex(n)}`)
    }
  }
  if (!nums.length || !res.matches.length) {
    // Name or keyword search, e.g. "IRQL", "access denied", "ERROR_FILE_NOT_FOUND"
    const words = norm(query).split(' ').filter((w) => w.length > 1)
    if (words.length) {
      res.words = !nums.length
      const scored = ENTRIES.map((e) => {
        const hay = `${norm(e.name)} ${norm(e.meaning)}`
        const nameHit = norm(e.name).includes(words.join(' '))
        const all = words.every((w) => hay.includes(w))
        return { e, score: nameHit ? 2 : all ? 1 : 0 }
      }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score)
      for (const x of scored.slice(0, 12)) push(x.e, 'search')
    }
  }
  return res
}

/** The HRESULT form of a Win32 error, as Windows Update and many apps report it. */
export const hresultFromWin32 = (code: number) => (code <= 0 ? code : ((code & 0xffff) | (7 << 16) | 0x80000000) >>> 0)

export const learnSearch = (q: string) => `https://learn.microsoft.com/en-us/search/?terms=${encodeURIComponent(q)}`
