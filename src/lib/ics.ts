/**
 * iCalendar (.ics, RFC 5545) files built in the browser. Shared by the IT deadline calendar (all-day deadline
 * events with reminders) and, later, Cloud Cost Explorer's monthly "import this month's bill" reminder (a
 * repeating event). Pure, so it's unit-tested; nothing is sent anywhere.
 */

export type IcsReminder = { daysBefore: number }

export type IcsEvent = {
  /** Stable, unique id, so re-importing updates the event instead of duplicating it. */
  uid: string
  title: string
  /** All-day events: the date as YYYY-MM-DD. */
  date: string
  description?: string
  url?: string
  /** A repeating event, e.g. { freq: 'MONTHLY', count: 12 }. */
  repeat?: { freq: 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY'; count?: number; interval?: number }
  reminders?: IcsReminder[]
}

const PRODID = '-//Techies Help//techieshelp.com//EN'

/** Escape text per RFC 5545 §3.3.11. */
export function escapeText(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')
}

/** Fold lines longer than 75 octets (RFC 5545 §3.1), never splitting a multi-byte character. */
export function fold(line: string): string {
  const enc = new TextEncoder()
  if (enc.encode(line).length <= 75) return line
  const parts: string[] = []
  let cur = ''
  let bytes = 0
  for (const ch of line) {
    const n = enc.encode(ch).length
    const limit = parts.length === 0 ? 75 : 74 // continuation lines start with a space
    if (bytes + n > limit) {
      parts.push(cur)
      cur = ''
      bytes = 0
    }
    cur += ch
    bytes += n
  }
  parts.push(cur)
  return parts.join('\r\n ')
}

const ymd = (date: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error(`Expected YYYY-MM-DD, got ${date}`)
  return date.replace(/-/g, '')
}

/** The day after a YYYY-MM-DD date (DTEND of an all-day event is exclusive). */
export function nextDay(date: string): string {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + 1)
  return d.toISOString().slice(0, 10)
}

const stamp = (now: Date) => now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')

export function buildIcs(events: IcsEvent[], opts: { calendarName?: string; now?: Date } = {}): string {
  const now = stamp(opts.now ?? new Date())
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:${PRODID}`, 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH']
  if (opts.calendarName) lines.push(`X-WR-CALNAME:${escapeText(opts.calendarName)}`)
  for (const e of events) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${e.uid}`,
      `DTSTAMP:${now}`,
      `DTSTART;VALUE=DATE:${ymd(e.date)}`,
      `DTEND;VALUE=DATE:${ymd(nextDay(e.date))}`,
      `SUMMARY:${escapeText(e.title)}`,
      'TRANSP:TRANSPARENT',
    )
    if (e.description) lines.push(`DESCRIPTION:${escapeText(e.description)}`)
    if (e.url) lines.push(`URL:${e.url}`)
    if (e.repeat) lines.push(`RRULE:FREQ=${e.repeat.freq}${e.repeat.interval ? `;INTERVAL=${e.repeat.interval}` : ''}${e.repeat.count ? `;COUNT=${e.repeat.count}` : ''}`)
    for (const r of e.reminders ?? []) {
      const d = Math.max(0, Math.round(r.daysBefore))
      lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escapeText(e.title)}`, d ? `TRIGGER:-P${d}D` : 'TRIGGER:PT0S', 'END:VALARM')
    }
    lines.push('END:VEVENT')
  }
  lines.push('END:VCALENDAR')
  return lines.map(fold).join('\r\n') + '\r\n'
}
