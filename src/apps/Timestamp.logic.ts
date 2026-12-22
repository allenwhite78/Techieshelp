/** Timestamp parsing and formatting across the formats engineers meet in logs. */

import type { Source } from './kit/sources'

export const LAST_CHECKED = 'December 2026'
export const STANDARDS = ['ISO 8601', 'RFC 3339', 'Windows FILETIME']
export const SOURCES: Source[] = [
  { label: 'RFC 3339: internet timestamps', url: 'https://www.rfc-editor.org/rfc/rfc3339' },
  { label: 'FILETIME (Microsoft)', url: 'https://learn.microsoft.com/openspecs/windows_protocols/ms-dtyp/2c57429b-fdd4-488f-b5fc-9e4cf020fcdf' },
  { label: 'DateTime.Ticks (.NET)', url: 'https://learn.microsoft.com/dotnet/api/system.datetime.ticks' },
]

const FILETIME_EPOCH_MS = -11644473600000 // 1601-01-01 in Unix ms
const TICKS_EPOCH_MS = -62135596800000 // 0001-01-01 in Unix ms
const COCOA_EPOCH_S = 978307200 // 2001-01-01
const EXCEL_EPOCH_MS = Date.UTC(1899, 11, 30)
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

/** Date.UTC that refuses dates that don't exist (31 February) instead of rolling them into the next month. */
function utc(y: number, mon: number, d: number, h = 0, mi = 0, s = 0): number {
  const x = new Date(Date.UTC(y, mon, d, h, mi, s))
  return x.getUTCMonth() === mon && x.getUTCDate() === d && h < 24 && mi < 60 && s < 60 ? x.getTime() : NaN
}

export type Reading = { ms: number; as: string; assumedUtc?: boolean }

/** Every plausible reading of the input, most likely first. */
export function parseTimestamp(raw: string, nowYear = new Date().getUTCFullYear(), now = Date.now()): Reading[] {
  const s = raw.trim()
  if (!s) return []
  const out: Reading[] = []
  const add = (ms: number, as: string, assumedUtc = false) => {
    if (Number.isFinite(ms) && ms > -62135596800000 && ms < 253402300800000 && !out.some((r) => r.ms === ms && r.as === as)) out.push({ ms, as, assumedUtc })
  }

  if (/^-?\d+(\.\d+)?$/.test(s)) {
    const n = Number(s)
    const digits = s.replace(/^-/, '').split('.')[0].length
    if (digits <= 11) add(n * 1000, 'Unix seconds')
    if (digits >= 12 && digits <= 14) add(n, 'Unix milliseconds')
    if (digits >= 15 && digits <= 17) add(n / 1000, 'Unix microseconds')
    if (digits >= 18 && digits <= 19) {
      add(n / 1e6, 'Unix nanoseconds')
      add(FILETIME_EPOCH_MS + n / 1e4, 'Windows FILETIME / AD timestamp (100 ns since 1601)')
      add(TICKS_EPOCH_MS + n / 1e4, '.NET ticks (100 ns since year 1)')
    }
    if (digits <= 9 && n > 0) add(COCOA_EPOCH_S * 1000 + n * 1000, 'Apple / Cocoa seconds (since 2001)')
    if (n > 20000 && n < 80000) add(EXCEL_EPOCH_MS + n * 86400000, 'Excel serial date (days since 1900)', true)
    // Most plausible first: the reading closest to today
    const mid = Date.UTC(nowYear, 6, 1)
    return out.sort((a, b) => Math.abs(a.ms - mid) - Math.abs(b.ms - mid))
  }
  if (/^0x[0-9a-f]{1,16}$/i.test(s)) {
    const n = Number(BigInt(s))
    add(FILETIME_EPOCH_MS + n / 1e4, 'Windows FILETIME (hex)')
    return out
  }
  // ISO 8601 / RFC 3339 / RFC 2822 (Date.parse handles these)
  const iso = s.match(/^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?)?(Z|[+-]\d{2}:?\d{2})?$/i)
  if (iso) {
    if (Number.isNaN(utc(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)))) return out
    const hasZone = !!iso[4]
    const t = Date.parse(hasZone ? s.replace(' ', 'T') : `${s.replace(' ', 'T')}${iso[1] ? '' : 'T00:00'}Z`)
    add(t, hasZone ? 'ISO 8601' : 'ISO 8601 (no time zone, read as UTC)', !hasZone)
    return out
  }
  // Apache / nginx: 04/Dec/2026:10:53:01 +0000
  const clf = s.match(/^(\d{1,2})\/(\w{3})\/(\d{4}):(\d{2}):(\d{2}):(\d{2})(?:\s*([+-]\d{4}))?$/)
  if (clf) {
    const mon = MONTHS.indexOf(clf[2].toLowerCase())
    if (mon >= 0) {
      const off = clf[7] ? (clf[7][0] === '-' ? -1 : 1) * (Number(clf[7].slice(1, 3)) * 60 + Number(clf[7].slice(3))) : 0
      add(utc(+clf[3], mon, +clf[1], +clf[4], +clf[5], +clf[6]) - off * 60000, 'Apache / nginx access log', !clf[7])
    }
    return out
  }
  // syslog: Dec  4 10:53:01 (no year, no zone)
  const sys = s.match(/^(\w{3})\s+(\d{1,2})\s+(\d{2}):(\d{2}):(\d{2})/)
  if (sys && MONTHS.includes(sys[1].toLowerCase())) {
    // A log line can't be from the future: in January, a December line is last year's.
    const at = (y: number) => utc(y, MONTHS.indexOf(sys[1].toLowerCase()), +sys[2], +sys[3], +sys[4], +sys[5])
    const y = nowYear === new Date(now).getUTCFullYear() && at(nowYear) > now + 86400000 ? nowYear - 1 : nowYear
    add(at(y), `syslog (no year: assumed ${y}, read as UTC)`, true)
    return out
  }
  // Windows event log / US style: 12/4/2026 10:53:01 AM
  const us = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:,?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?)?$/i)
  if (us) {
    let h = +(us[4] ?? 0)
    const mi = +(us[5] ?? 0)
    if (us[7]) h = (h % 12) + (us[7].toUpperCase() === 'PM' ? 12 : 0)
    add(utc(+us[3], +us[1] - 1, +us[2], h, mi, +(us[6] ?? 0)), 'US date M/D/YYYY (read as UTC)', true)
    if (+us[1] !== +us[2]) add(utc(+us[3], +us[2] - 1, +us[1], h, mi, +(us[6] ?? 0)), 'UK/EU date D/M/YYYY (read as UTC)', true)
    return out
  }
  const t = Date.parse(s)
  if (!Number.isNaN(t)) add(t, /(?:Z|GMT|UTC|[+-]\d{2}:?\d{2})\s*(?:\(.*\))?$/i.test(s) ? 'Date string' : 'Date string (no time zone: read in this computer’s own)')
  return out
}

export function formats(ms: number): { label: string; value: string }[] {
  const d = new Date(ms)
  // BigInt: these counts are past the point where ordinary numbers stay exact
  const since = (epoch: number) => BigInt(Math.floor(ms) - epoch) * 10000n + BigInt(Math.round((ms - Math.floor(ms)) * 1e4))
  return [
    { label: 'ISO 8601 (UTC)', value: d.toISOString() },
    { label: 'Unix seconds', value: String(Math.floor(ms / 1000)) },
    { label: 'Unix milliseconds', value: String(Math.round(ms)) },
    { label: 'Windows FILETIME / AD', value: since(FILETIME_EPOCH_MS).toString() },
    { label: '.NET ticks', value: since(TICKS_EPOCH_MS).toString() },
    { label: 'RFC 2822 / HTTP date', value: d.toUTCString() },
    { label: 'Excel serial', value: ((ms - EXCEL_EPOCH_MS) / 86400000).toFixed(6) },
  ]
}

export function inZone(ms: number, tz: string): string | null {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', { timeZone: tz, year: 'numeric', month: 'short', day: '2-digit', weekday: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false, timeZoneName: 'shortOffset' }).format(new Date(ms))
    return parts
  } catch {
    return null
  }
}

export function relative(ms: number, now = Date.now()): string {
  const diff = (ms - now) / 1000
  const a = Math.abs(diff)
  const unit = a < 60 ? [Math.round(a), 'second'] : a < 3600 ? [Math.round(a / 60), 'minute'] : a < 86400 ? [Math.round(a / 3600), 'hour'] : a < 86400 * 365 ? [Math.round(a / 86400), 'day'] : [Math.round(a / 86400 / 365.25), 'year']
  const txt = `${unit[0]} ${unit[1]}${unit[0] === 1 ? '' : 's'}`
  return diff >= 0 ? `in ${txt}` : `${txt} ago`
}

export const DEFAULT_ZONES = ['UTC', 'Europe/London', 'America/New_York', 'America/Los_Angeles', 'Asia/Kolkata', 'Australia/Sydney']
