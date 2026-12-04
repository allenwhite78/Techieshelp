/**
 * Cron & Scheduled Task Generator — pure logic.
 * Parses standard 5-field cron (Vixie/cronie semantics), turns plain English into cron,
 * describes schedules, computes next runs, and translates to systemd and Windows Task Scheduler.
 */

export type FieldName = 'minute' | 'hour' | 'dom' | 'month' | 'dow'
const RANGES: Record<FieldName, [number, number]> = { minute: [0, 59], hour: [0, 23], dom: [1, 31], month: [1, 12], dow: [0, 7] }
const LABEL: Record<FieldName, string> = { minute: 'minute', hour: 'hour', dom: 'day of month', month: 'month', dow: 'day of week' }
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']
const DOWS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT']
export const DOW_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
export const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

export const MACROS: Record<string, string> = {
  '@yearly': '0 0 1 1 *', '@annually': '0 0 1 1 *', '@monthly': '0 0 1 * *', '@weekly': '0 0 * * 0',
  '@daily': '0 0 * * *', '@midnight': '0 0 * * *', '@hourly': '0 * * * *',
}

export type Spec = {
  expr: string // normalised 5-field expression
  fields: Record<FieldName, string>
  sets: Record<FieldName, number[]>
  star: Record<FieldName, boolean>
  reboot?: boolean
}

function parseField(raw: string, name: FieldName): number[] | string {
  const [lo, hi] = RANGES[name]
  const out = new Set<number>()
  const names = name === 'month' ? MONTHS : name === 'dow' ? DOWS : null
  const num = (t: string): number | null => {
    const u = t.toUpperCase()
    if (names) {
      const i = names.indexOf(u.slice(0, 3))
      if (i >= 0 && /^[A-Z]{3,}$/.test(u)) return name === 'month' ? i + 1 : i
    }
    if (!/^\d+$/.test(t)) return null
    return Number(t)
  }
  for (const part of raw.split(',')) {
    if (!part) return `Empty value in the ${LABEL[name]} field`
    const [rangePart, stepPart] = part.split('/')
    let step = 1
    if (stepPart !== undefined) {
      if (!/^\d+$/.test(stepPart) || Number(stepPart) < 1) return `Invalid step “/${stepPart}” in the ${LABEL[name]} field`
      step = Number(stepPart)
    }
    let a: number, b: number
    if (rangePart === '*' || rangePart === '?') {
      a = lo
      b = name === 'dow' ? 6 : hi
    } else if (rangePart.includes('-')) {
      const [x, y] = rangePart.split('-')
      const nx = num(x), ny = num(y)
      if (nx === null || ny === null) return `Invalid range “${rangePart}” in the ${LABEL[name]} field`
      a = nx
      b = ny
    } else {
      const n = num(rangePart)
      if (n === null) return `“${rangePart}” isn’t valid in the ${LABEL[name]} field`
      a = n
      b = stepPart !== undefined ? (name === 'dow' ? 6 : hi) : n
    }
    if (a < lo || b > hi || a > hi || b < lo) return `The ${LABEL[name]} must be between ${lo} and ${hi}${name === 'dow' ? ' (0 or 7 = Sunday)' : ''}`
    if (a > b) return `Range “${rangePart}” in the ${LABEL[name]} field runs backwards`
    for (let i = a; i <= b; i += step) out.add(name === 'dow' && i === 7 ? 0 : i)
  }
  return [...out].sort((x, y) => x - y)
}

/** Parse a cron expression. Returns a plain-English error string on failure. */
export function parseCron(input: string): Spec | string {
  const t = input.trim().replace(/\s+/g, ' ')
  if (!t) return 'Enter a cron expression or describe the schedule in English'
  if (t.toLowerCase() === '@reboot') {
    const sets = { minute: [], hour: [], dom: [], month: [], dow: [] }
    return { expr: '@reboot', fields: { minute: '', hour: '', dom: '', month: '', dow: '' }, sets, star: { minute: false, hour: false, dom: false, month: false, dow: false }, reboot: true }
  }
  const expr = MACROS[t.toLowerCase()] ?? t
  const parts = expr.split(' ')
  if (parts.length === 6) return 'That has 6 fields. Standard cron uses 5 (minute hour day month weekday); 6-field formats with seconds (Quartz, Spring) aren’t supported'
  if (parts.length !== 5) return `A cron expression has 5 fields (minute hour day month weekday); this has ${parts.length}`
  const names: FieldName[] = ['minute', 'hour', 'dom', 'month', 'dow']
  const sets = {} as Record<FieldName, number[]>
  const star = {} as Record<FieldName, boolean>
  const fields = {} as Record<FieldName, string>
  for (let i = 0; i < 5; i++) {
    const r = parseField(parts[i], names[i])
    if (typeof r === 'string') return r
    sets[names[i]] = r
    fields[names[i]] = parts[i]
    star[names[i]] = parts[i] === '*' || parts[i] === '?'
  }
  return { expr, fields, sets, star }
}

export const looksLikeCron = (s: string) => /^@\w+$/.test(s.trim()) || /^[\d*?/,\-A-Za-z]+(\s+[\d*?/,\-A-Za-z]+){4,5}$/.test(s.trim()) && /[\d*]/.test(s.split(/\s+/)[0] ?? '')

function dayMatches(s: Spec, d: Date): boolean {
  const dom = s.sets.dom.includes(d.getDate())
  const dow = s.sets.dow.includes(d.getDay())
  if (s.star.dom && s.star.dow) return true
  if (s.star.dom) return dow
  if (s.star.dow) return dom
  return dom || dow // Vixie cron: either field may match when both are restricted
}

/** Next `n` run times after `from`, in the browser's local time zone. */
export function nextRuns(s: Spec, from: Date, n = 5): Date[] {
  if (s.reboot) return []
  const out: Date[] = []
  const d = new Date(from.getTime())
  d.setSeconds(0, 0)
  d.setMinutes(d.getMinutes() + 1)
  let guard = 0
  while (out.length < n && guard++ < 200000) {
    if (!s.sets.month.includes(d.getMonth() + 1)) { d.setMonth(d.getMonth() + 1, 1); d.setHours(0, 0, 0, 0); continue }
    if (!dayMatches(s, d)) { d.setDate(d.getDate() + 1); d.setHours(0, 0, 0, 0); continue }
    if (!s.sets.hour.includes(d.getHours())) { d.setHours(d.getHours() + 1, 0, 0, 0); continue }
    if (!s.sets.minute.includes(d.getMinutes())) { d.setMinutes(d.getMinutes() + 1, 0, 0); continue }
    out.push(new Date(d.getTime()))
    d.setMinutes(d.getMinutes() + 1, 0, 0)
  }
  return out
}

// ───────── Describe ─────────
const pad = (n: number) => String(n).padStart(2, '0')
const andList = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`)
const isStepFrom = (set: number[], lo: number, hi: number): number | null => {
  if (set.length < 2 || set[0] !== lo) return null
  const step = set[1] - set[0]
  for (let i = 1; i < set.length; i++) if (set[i] - set[i - 1] !== step) return null
  return set[set.length - 1] + step > hi ? step : null
}
const contiguous = (set: number[]) => set.length > 2 && set.every((v, i) => i === 0 || v === set[i - 1] + 1)
const time12 = (h: number, m: number) => `${pad(h)}:${pad(m)}`

export function describe(s: Spec): string {
  if (s.reboot) return 'Once, every time the system starts'
  const { minute: M, hour: H, dom: D, month: Mo, dow: W } = s.sets
  let time: string
  const mStep = isStepFrom(M, 0, 59)
  if (s.star.minute && s.star.hour) time = 'every minute'
  else if (mStep && s.star.hour) time = `every ${mStep} minutes`
  else if (mStep && contiguous(H)) time = `every ${mStep} minutes between ${pad(H[0])}:00 and ${pad(H[H.length - 1])}:59`
  else if (M.length === 1 && s.star.hour) time = M[0] === 0 ? 'every hour, on the hour' : `at ${M[0]} minutes past every hour`
  else if (M.length === 1 && isStepFrom(H, 0, 23)) time = `every ${isStepFrom(H, 0, 23)} hours at ${pad(M[0])} minutes past`
  else if (M.length === 1 && contiguous(H) && H.length > 6) time = `at ${pad(M[0])} minutes past every hour from ${pad(H[0])}:00 to ${pad(H[H.length - 1])}:00`
  else if (M.length * H.length <= 6) time = `at ${andList(H.flatMap((h) => M.map((m) => time12(h, m))))}`
  else time = `at minute ${andList(M.map(String))} past hour ${andList(H.map(String))}`

  const dowText = () =>
    contiguous(W) ? `${DOW_NAMES[W[0]]} to ${DOW_NAMES[W[W.length - 1]]}` : andList(W.map((d) => `${DOW_NAMES[d]}s`))
  const ord = (n: number) => `${n}${n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'}`
  const domText = () => (D.length === 1 ? `on the ${ord(D[0])} of the month` : `on the ${andList(D.map(ord))} of the month`)
  let day = ''
  if (s.star.dom && !s.star.dow) day = W.length === 7 ? '' : `on ${dowText()}`
  else if (!s.star.dom && s.star.dow) day = domText()
  else if (!s.star.dom && !s.star.dow) day = `${domText()}, and also on ${dowText()}`

  const month = s.star.month ? '' : `in ${contiguous(Mo) ? `${MONTH_NAMES[Mo[0] - 1]} to ${MONTH_NAMES[Mo[Mo.length - 1] - 1]}` : andList(Mo.map((m) => MONTH_NAMES[m - 1]))}`
  const text = [time, day, month].filter(Boolean).join(', ')
  return text.charAt(0).toUpperCase() + text.slice(1)
}

// ───────── Plain English → cron ─────────
const DAY_RE = '(mon|tue|wed|thu|fri|sat|sun)[a-z]*'
function parseTime(t: string): [number, number] | null {
  const m = t.trim().match(/^(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?$/i)
  if (!m) {
    if (/^midnight$/i.test(t.trim())) return [0, 0]
    if (/^noon|midday$/i.test(t.trim())) return [12, 0]
    return null
  }
  let h = Number(m[1])
  const min = Number(m[2] ?? 0)
  const ap = m[3]?.toLowerCase()
  if (ap === 'pm' && h < 12) h += 12
  if (ap === 'am' && h === 12) h = 0
  if (h > 23 || min > 59) return null
  return [h, min]
}
const dayIndex = (d: string) => ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'].indexOf(d.slice(0, 3).toLowerCase())

/** Best-effort translation of common English schedules. Returns null if not understood. */
export function englishToCron(input: string): string | null {
  const s = input.toLowerCase().replace(/[,]/g, ' ').replace(/\s+/g, ' ').replace(/^(run |runs |execute )/, '').trim()
  if (!s) return null
  let m: RegExpMatchArray | null
  const at = s.match(/\bat ([0-9:.]+\s*(?:am|pm)?|midnight|noon|midday)\b/)
  const tm = at ? parseTime(at[1]) : null
  const hm = tm ?? [0, 0]

  if ((m = s.match(/^every (\d+) min(ute)?s?\b(?: (?:between|from) (\S+) (?:and|to) (\S+))?(?: on weekdays| monday to friday)?/))) {
    const n = Number(m[1])
    if (n < 1 || n > 59) return null
    const hours = m[3] && m[4] ? `${parseTime(m[3])?.[0]}-${(parseTime(m[4])?.[0] ?? 1) - 1}` : '*'
    const dow = /weekday|monday to friday/.test(s) ? '1-5' : '*'
    return `*/${n} ${hours} * * ${dow}`
  }
  if (/^every minute$/.test(s)) return '* * * * *'
  if ((m = s.match(/^every (\d+) hours?/))) return `${hm[1]} */${m[1]} * * *`
  if (/^(every hour|hourly)/.test(s)) return `${(m = s.match(/(\d+) min(ute)?s? past/)) ? m[1] : 0} * * * *`
  if (/(every weekday|weekdays|monday to friday|mon-fri)/.test(s)) return `${hm[1]} ${hm[0]} * * 1-5`
  if (/(every weekend|weekends|saturday and sunday)/.test(s)) return `${hm[1]} ${hm[0]} * * 6,0`
  if ((m = s.match(new RegExp(`^(?:every |on )?(${DAY_RE}(?:(?: and | |/)${DAY_RE})*)`)))) {
    const days = [...m[1].matchAll(new RegExp(DAY_RE, 'g'))].map((d) => dayIndex(d[0])).filter((d) => d >= 0)
    if (days.length) return `${hm[1]} ${hm[0]} * * ${[...new Set(days)].join(',')}`
  }
  if ((m = s.match(/(?:on )?the (\d{1,2})(?:st|nd|rd|th)?(?: and (\d{1,2})(?:st|nd|rd|th)?)? (?:day )?of (?:every|each|the) month/)) || (m = s.match(/^(?:every month|monthly) on the (\d{1,2})(?:st|nd|rd|th)?/))) {
    const days = [m[1], m[2]].filter(Boolean).map(Number)
    if (days.some((d) => d < 1 || d > 31)) return null
    return `${hm[1]} ${hm[0]} ${days.join(',')} * *`
  }
  if (/^(every month|monthly)/.test(s)) return `${hm[1]} ${hm[0]} 1 * *`
  if (/^(every year|yearly|annually)/.test(s)) return `${hm[1]} ${hm[0]} 1 1 *`
  if (/^(every day|daily|each day|every night|nightly)/.test(s) || (tm && /^at /.test(s))) return `${hm[1]} ${hm[0]} * * *`
  if (/^twice a day/.test(s)) return '0 0,12 * * *'
  return null
}

// ───────── Translations ─────────
const DOW_SD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
function sdField(set: number[], star: boolean, lo: number, hi: number, fmt: (n: number) => string = (n) => String(n)): string {
  if (star) return '*'
  const step = isStepFrom(set, lo, hi)
  if (step) return `${fmt(lo)}/${step}`
  if (contiguous(set)) return `${fmt(set[0])}..${fmt(set[set.length - 1])}`
  return set.map(fmt).join(',')
}

/** systemd OnCalendar= equivalent. */
export function toSystemd(s: Spec): { onCalendar: string; caveat?: string } {
  if (s.reboot) return { onCalendar: '', caveat: 'Use OnBootSec= in the timer instead of OnCalendar.' }
  const dow = s.star.dow ? '' : `${sdField(s.sets.dow, false, 0, 6, (n) => DOW_SD[n])} `
  const date = `*-${sdField(s.sets.month, s.star.month, 1, 12, pad)}-${sdField(s.sets.dom, s.star.dom, 1, 31, pad)}`
  const time = `${sdField(s.sets.hour, s.star.hour, 0, 23, pad)}:${sdField(s.sets.minute, s.star.minute, 0, 59, pad)}:00`
  return {
    onCalendar: `${dow}${date} ${time}`,
    caveat: !s.star.dom && !s.star.dow ? 'cron runs when EITHER the day-of-month OR weekday matches; systemd requires BOTH. Create two timers to match cron exactly.' : undefined,
  }
}

export type WinResult = { ps: string; schtasks: string } | { error: string }

/** Windows Task Scheduler equivalent, for the patterns Task Scheduler can express. */
export function toWindows(s: Spec, command: string, taskName: string): WinResult {
  const name = taskName.replace(/'/g, "''") || 'My task'
  const isPs1 = /\.ps1"?$/i.test(command.trim())
  const exe = command.trim() || 'C:\\Scripts\\task.cmd'
  const action = isPs1
    ? `$action  = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument '-NoProfile -ExecutionPolicy Bypass -File "${exe.replace(/"/g, '')}"'`
    : `$action  = New-ScheduledTaskAction -Execute '${exe.replace(/'/g, "''")}'`
  const tr = isPs1 ? `powershell.exe -NoProfile -File \\"${exe.replace(/"/g, '')}\\"` : exe
  const reg = `Register-ScheduledTask -TaskName '${name}' -Action $action -Trigger $trigger -User 'SYSTEM' -RunLevel Highest`
  const st = (sc: string, extra: string) => `schtasks /Create /TN "${taskName || 'My task'}" /TR "${tr}" /SC ${sc}${extra} /RU SYSTEM /RL HIGHEST /F`
  const { minute: M, hour: H, dom: D, dow: W } = s.sets
  const allDays = s.star.dom && s.star.dow
  if (s.reboot) return { ps: `${action}\n$trigger = New-ScheduledTaskTrigger -AtStartup\n${reg}`, schtasks: st('ONSTART', '') }
  if (!s.star.month) return { error: 'Task Scheduler can’t limit a daily or weekly trigger to certain months. Use a monthly trigger (schtasks /SC MONTHLY /M …) or split it into several tasks.' }
  const mStep = isStepFrom(M, 0, 59)
  if (mStep && s.star.hour && allDays)
    return {
      ps: `${action}\n# Repeats indefinitely on Windows 10 / Server 2016 and later\n$trigger = New-ScheduledTaskTrigger -Once -At '00:00' -RepetitionInterval (New-TimeSpan -Minutes ${mStep})\n${reg}`,
      schtasks: st('MINUTE', ` /MO ${mStep}`),
    }
  if (M.length === 1 && s.star.hour && allDays)
    return {
      ps: `${action}\n$trigger = New-ScheduledTaskTrigger -Once -At '00:${pad(M[0])}' -RepetitionInterval (New-TimeSpan -Hours 1)\n${reg}`,
      schtasks: st('HOURLY', ` /ST 00:${pad(M[0])}`),
    }
  if (M.length === 1 && H.length === 1) {
    const at = `${pad(H[0])}:${pad(M[0])}`
    if (allDays) return { ps: `${action}\n$trigger = New-ScheduledTaskTrigger -Daily -At '${at}'\n${reg}`, schtasks: st('DAILY', ` /ST ${at}`) }
    if (s.star.dom) {
      const days = W.map((d) => DOW_NAMES[d])
      return {
        ps: `${action}\n$trigger = New-ScheduledTaskTrigger -Weekly -DaysOfWeek ${days.join(',')} -At '${at}'\n${reg}`,
        schtasks: st('WEEKLY', ` /D ${W.map((d) => DOW_SD[d].toUpperCase()).join(',')} /ST ${at}`),
      }
    }
    if (s.star.dow)
      return {
        ps: `# New-ScheduledTaskTrigger has no monthly option; use schtasks (below), or a CIM trigger.\n${action}\n# Create with schtasks, then manage with Get-ScheduledTask / Set-ScheduledTask`,
        schtasks: st('MONTHLY', ` /D ${D.join(',')} /ST ${at}`),
      }
  }
  return { error: 'This schedule can’t be expressed as a single Task Scheduler trigger. Split it into simpler schedules (for example one task per time of day).' }
}

export const PRESETS: { label: string; value: string }[] = [
  { label: 'Every 5 minutes', value: '*/5 * * * *' },
  { label: 'Every hour', value: '0 * * * *' },
  { label: 'Daily at 02:00', value: '0 2 * * *' },
  { label: 'Weekdays at 09:00', value: '0 9 * * 1-5' },
  { label: 'Every 15 min, office hours', value: '*/15 9-17 * * 1-5' },
  { label: 'Sundays at 03:30', value: '30 3 * * 0' },
  { label: '1st of the month', value: '0 1 1 * *' },
  { label: 'At reboot', value: '@reboot' },
]
