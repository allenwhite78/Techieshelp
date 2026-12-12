import { buildIcs, type IcsEvent } from '../lib/ics'
import { DEADLINES, KIND_LABEL, type Deadline, type DeadlineKind } from './DeadlineCalendar.data'

export { LAST_CHECKED, SOURCES } from './DeadlineCalendar.data'

const SITE = 'https://techieshelp.com'
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

export const VENDORS = [...new Set(DEADLINES.map((d) => d.vendor))]

export type Filter = { q: string; vendor: string; kind: '' | DeadlineKind; mineOnly: boolean; showPast: boolean }

/** Whole days from today (YYYY-MM-DD, local) to the deadline; negative once it has passed. */
export function daysUntil(date: string, today: string): number {
  return Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000)
}

export function displayDate(d: Pick<Deadline, 'date' | 'precision'>): string {
  const [y, m, day] = d.date.split('-').map(Number) as [number, number, number]
  return d.precision === 'month' ? `${MONTHS[m - 1]} ${y}` : `${day} ${MONTHS[m - 1]} ${y}`
}

export function filterDeadlines(f: Filter, mine: Set<string>, today: string, list: Deadline[] = DEADLINES): Deadline[] {
  const q = f.q.trim().toLowerCase()
  return list
    .filter((d) => (f.showPast || daysUntil(d.date, today) >= 0) && (!f.vendor || d.vendor === f.vendor) && (!f.kind || d.kind === f.kind) && (!f.mineOnly || mine.has(d.id)))
    .filter((d) => !q || `${d.product} ${d.vendor} ${d.note} ${KIND_LABEL[d.kind]}`.toLowerCase().includes(q))
    .sort((a, b) => a.date.localeCompare(b.date) || a.product.localeCompare(b.product))
}

/** Group by month for the list ("January 2027"). */
export function byMonth(list: Deadline[]): { month: string; items: Deadline[] }[] {
  const out: { month: string; items: Deadline[] }[] = []
  for (const d of list) {
    const [y, m] = d.date.split('-').map(Number) as [number, number]
    const month = `${MONTHS[m - 1]} ${y}`
    const last = out[out.length - 1]
    if (last?.month === month) last.items.push(d)
    else out.push({ month, items: [d] })
  }
  return out
}

/** One all-day event per deadline, with reminders the given number of days before, plus on the day. */
export function deadlinesIcs(list: Deadline[], reminderDays: number[], now?: Date): string {
  const events: IcsEvent[] = list.map((d) => ({
    uid: `${d.id}@techieshelp.com`,
    title: `${d.product}: ${KIND_LABEL[d.kind].toLowerCase()}${d.precision === 'month' ? ' (during this month)' : ''}`,
    date: d.date,
    description: [d.note, d.extension ? `Extension: ${d.extension}` : '', `Source: ${d.source.url}`, ...(d.help ?? []).map((h) => `${h.label}: ${SITE}${h.href}`), `From the IT deadline calendar: ${SITE}/apps/it-deadline-calendar`].filter(Boolean).join('\n'),
    url: d.source.url,
    reminders: [...reminderDays.map((n) => ({ daysBefore: n })), { daysBefore: 0 }],
  }))
  return buildIcs(events, { calendarName: 'IT deadlines (Techies Help)', now })
}

export function deadlinesCsv(list: Deadline[]): string {
  const cell = (v: string) => {
    const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v
    return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
  }
  const rows = [['Date', 'Vendor', 'Product', 'Type', 'Extension', 'What to do', 'Source']]
  for (const d of list) rows.push([displayDate(d), d.vendor, d.product, KIND_LABEL[d.kind], d.extension ?? '', d.note, d.source.url])
  return rows.map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n'
}
