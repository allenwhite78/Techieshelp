/**
 * On-call rota planner: fair primary/secondary rotation around leave, weekends
 * and bank holidays, with fairness stats, allowance costs and an ICS calendar.
 */
import { BANK_HOLIDAYS } from './IncidentPriority.logic'

export type Person = { name: string; away: string } // away: "2027-01-04..2027-01-08, 2027-02-14"
export type Plan = {
  team: string; start: string; weeks: number; days: number; handover: string
  secondary: boolean; people: Person[]
  rateWeekday: number; rateWeekend: number; rateBank: number // £ per day on call
}

export const EMPTY: Plan = { team: '', start: '', weeks: 12, days: 7, handover: '09:00', secondary: true, people: [], rateWeekday: 0, rateWeekend: 0, rateBank: 0 }
export const SAMPLE: Plan = {
  team: 'Platform', start: '2027-01-04', weeks: 13, days: 7, handover: '09:00', secondary: true,
  rateWeekday: 25, rateWeekend: 50, rateBank: 75,
  people: [
    { name: 'Asha', away: '2027-02-15..2027-02-19' },
    { name: 'Ben', away: '' },
    { name: 'Chloe', away: '2027-03-29..2027-04-02' },
    { name: 'Dev', away: '2027-01-04..2027-01-08' },
    { name: 'Erin', away: '' },
    { name: 'Femi', away: '2027-03-01..2027-03-12' },
  ],
}

const pad = (n: number) => String(n).padStart(2, '0')
export const isoDate = (d: Date) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86400000)
const parse = (s: string) => { const d = new Date(`${s}T00:00:00Z`); return Number.isNaN(d.getTime()) ? null : d }

/** Expand "a..b, c" into a set of ISO dates. */
export function awayDays(s: string): { days: Set<string>; errors: string[] } {
  const days = new Set<string>(), errors: string[] = []
  for (const part of s.split(/[,;\n]/).map((x) => x.trim()).filter(Boolean)) {
    const [a, b] = part.split(/\s*(?:\.\.|to|–)\s*/)
    const from = parse(a), to = b ? parse(b) : from
    if (!from || !to || to < from) { errors.push(`“${part}” isn’t a date or range (use 2027-01-04..2027-01-08)`); continue }
    for (let d = from; d <= to; d = addDays(d, 1)) days.add(isoDate(d))
  }
  return { days, errors }
}

export type DayKind = 'weekday' | 'weekend' | 'bank'
export const kindOf = (d: Date): DayKind => (BANK_HOLIDAYS.includes(isoDate(d)) ? 'bank' : d.getUTCDay() === 0 || d.getUTCDay() === 6 ? 'weekend' : 'weekday')
const WEIGHT: Record<DayKind, number> = { weekday: 1, weekend: 1.5, bank: 2 }

export type Shift = { from: string; to: string; dates: string[]; primary: string | null; secondary: string | null; weekend: number; bank: number }
export type Stat = { name: string; primary: number; secondary: number; days: number; weekend: number; bank: number; load: number; cost: number; backToBack: number }

export function build(p: Plan) {
  const start = parse(p.start)
  const people = p.people.filter((x) => x.name.trim())
  const away = people.map((x) => awayDays(x.away))
  const errors = away.flatMap((a, i) => a.errors.map((e) => `${people[i].name}: ${e}`))
  if (!start || !people.length || p.days < 1) return { shifts: [] as Shift[], stats: [] as Stat[], errors, gaps: 0 }
  const total = Math.max(1, Math.round(p.weeks * 7))
  const load = new Map(people.map((x) => [x.name, 0]))
  const stats: Stat[] = people.map((x) => ({ name: x.name, primary: 0, secondary: 0, days: 0, weekend: 0, bank: 0, load: 0, cost: 0, backToBack: 0 }))
  const shifts: Shift[] = []
  let lastP: string | null = null, lastS: string | null = null, gaps = 0
  for (let off = 0; off < total; off += p.days) {
    const dates: Date[] = []
    for (let k = 0; k < p.days && off + k < total; k++) dates.push(addDays(start, off + k))
    const ds = dates.map(isoDate)
    const w = dates.reduce((s, d) => s + WEIGHT[kindOf(d)], 0)
    const free = people.filter((_, i) => ds.every((d) => !away[i].days.has(d)))
    const pick = (exclude: (string | null)[], avoid: string | null): string | null => {
      const pool = free.filter((x) => !exclude.includes(x.name))
      if (!pool.length) return null
      const rested = pool.filter((x) => x.name !== avoid)
      const from = rested.length ? rested : pool
      return [...from].sort((a, b) => load.get(a.name)! - load.get(b.name)! || people.indexOf(a) - people.indexOf(b))[0].name
    }
    const primary: string | null = pick([], lastP)
    // Secondary carries half the load; prefer last week's primary (they know what's going on), else least loaded.
    const secondary: string | null = p.secondary ? (lastP && lastP !== primary && free.some((x) => x.name === lastP) ? lastP : pick([primary], lastS)) : null
    if (!primary) gaps++
    if (p.secondary && !secondary) gaps++
    for (const [who, share, role] of [[primary, 1, 'primary'], [secondary, 0.5, 'secondary']] as const) {
      if (!who) continue
      load.set(who, load.get(who)! + w * share)
      const st = stats.find((x) => x.name === who)!
      st[role]++
      if (role === 'primary') {
        st.days += dates.length
        for (const d of dates) {
          const k = kindOf(d)
          if (k === 'weekend') st.weekend++
          if (k === 'bank') st.bank++
          st.cost += k === 'bank' ? p.rateBank : k === 'weekend' ? p.rateWeekend : p.rateWeekday
        }
        if (who === lastP) st.backToBack++
      }
    }
    shifts.push({ from: ds[0], to: ds[ds.length - 1], dates: ds, primary, secondary, weekend: dates.filter((d) => kindOf(d) === 'weekend').length, bank: dates.filter((d) => kindOf(d) === 'bank').length })
    lastP = primary; lastS = secondary
  }
  for (const st of stats) st.load = Math.round(load.get(st.name)! * 10) / 10
  return { shifts, stats, errors, gaps }
}

export type Advice = { level: 'ok' | 'warn' | 'info'; text: string }

export function checks(p: Plan): Advice[] {
  const { shifts, stats, errors, gaps } = build(p)
  const out: Advice[] = errors.map((e) => ({ level: 'warn' as const, text: e }))
  const n = p.people.filter((x) => x.name.trim()).length
  if (!n) return [{ level: 'info', text: 'Add the people on the rota, or load the sample.' }]
  if (!parse(p.start)) out.push({ level: 'warn', text: 'Set a start date.' })
  if (gaps) out.push({ level: 'warn', text: `${gaps} slot${gaps === 1 ? '' : 's'} with nobody available. Move leave, borrow someone from another team, or shorten the rotation.` })
  const need = p.secondary ? 6 : 4
  if (n < need) out.push({ level: 'warn', text: `${n} people for ${p.secondary ? 'primary and secondary' : 'primary'} cover means being on call ${p.secondary ? 'or backing up ' : ''}about one week in ${Math.max(1, Math.floor(n / (p.secondary ? 1.5 : 1)))}. Google’s SRE guidance suggests at least 8 people for a single-site 24×7 rota; below 5 or 6, burnout is likely.` })
  const b2b = stats.reduce((s, x) => s + x.backToBack, 0)
  if (b2b) out.push({ level: 'warn', text: `${b2b} back-to-back primary shift${b2b === 1 ? '' : 's'} (${stats.filter((x) => x.backToBack).map((x) => x.name).join(', ')}), forced by leave. Check whether they can be swapped.` })
  if (stats.length > 1 && shifts.length) {
    const loads = stats.map((x) => x.load), max = Math.max(...loads), min = Math.min(...loads), avg = loads.reduce((a, b) => a + b, 0) / loads.length
    if (avg > 0 && (max - min) / avg > 0.5) out.push({ level: 'warn', text: `Load is uneven: ${stats.find((x) => x.load === max)!.name} carries ${max} weighted days against ${min} for ${stats.find((x) => x.load === min)!.name}, usually because of leave. Plan longer, or rebalance the next quarter.` })
    const banks = stats.filter((x) => x.bank > 0)
    if (shifts.some((s) => s.bank) && banks.length === 1 && stats.length > 2) out.push({ level: 'info', text: `${banks[0].name} covers every bank holiday in this period. Balance it against the next period’s holidays.` })
  }
  if (p.days > 7) out.push({ level: 'info', text: `${p.days}-day rotations are long; a week is the norm because fatigue builds over consecutive nights.` })
  if (p.days < 7 && p.days !== 1) out.push({ level: 'info', text: 'Short rotations mean more handovers. Make each handover a written note of open incidents, changes and anything flaky.' })
  if (!p.rateWeekday && !p.rateWeekend) out.push({ level: 'info', text: 'No on-call allowance set. Paying for availability, plus time off after a disturbed night, is standard practice and keeps the rota sustainable.' })
  out.push({ level: 'info', text: 'Under the Working Time Regulations, time on call at home usually counts as working time only when the restrictions are tight (very short response times). Check your contracts and rest breaks after call-outs.' })
  if (!out.some((a) => a.level === 'warn')) out.unshift({ level: 'ok', text: `${shifts.length} rotations covered with no gaps or back-to-back shifts.` })
  return out
}

// ---------- Exports ----------

export function csv(p: Plan): string {
  const { shifts } = build(p)
  return ['From,To,Primary,Secondary,Weekend days,Bank holidays', ...shifts.map((s) => [s.from, s.to, s.primary ?? 'UNCOVERED', p.secondary ? s.secondary ?? 'UNCOVERED' : '', s.weekend, s.bank].join(','))].join('\n') + '\n'
}

export function markdown(p: Plan): string {
  const { shifts, stats } = build(p)
  const L = [`# ${p.team || 'On-call'} rota`, '', `Rotations of ${p.days} day${p.days === 1 ? '' : 's'}, handover at ${p.handover}.`, '', `| From | To | Primary${p.secondary ? ' | Secondary' : ''} | Notes |`, `|---|---|---${p.secondary ? '|---' : ''}|---|`]
  for (const s of shifts) L.push(`| ${s.from} | ${s.to} | ${s.primary ?? '**uncovered**'}${p.secondary ? ` | ${s.secondary ?? '**uncovered**'}` : ''} | ${s.bank ? `${s.bank} bank holiday${s.bank > 1 ? 's' : ''}` : ''} |`)
  L.push('', '## Fairness', '', '| Person | Primary | Secondary | Weekend days | Bank holidays | Allowance |', '|---|---|---|---|---|---|')
  for (const s of stats) L.push(`| ${s.name} | ${s.primary} | ${s.secondary} | ${s.weekend} | ${s.bank} | £${s.cost.toLocaleString('en-GB')} |`)
  return L.join('\n') + '\n'
}

const icsEsc = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, '\\n')
const stamp = (date: string, time: string) => `${date.replace(/-/g, '')}T${time.replace(':', '')}00`

export function ics(p: Plan, now = new Date()): string {
  const { shifts } = build(p)
  const dtstamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '')
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Techies Help//On-call rota//EN', 'CALSCALE:GREGORIAN', `X-WR-CALNAME:${icsEsc(`${p.team || 'On-call'} rota`)}`, 'X-WR-TIMEZONE:Europe/London']
  shifts.forEach((s, i) => {
    const end = isoDate(addDays(new Date(`${s.to}T00:00:00Z`), 1))
    for (const [role, who] of [['Primary', s.primary], ['Secondary', p.secondary ? s.secondary : null]] as const) {
      if (!who) continue
      L.push('BEGIN:VEVENT', `UID:rota-${i}-${role.toLowerCase()}-${s.from}@techieshelp.com`, `DTSTAMP:${dtstamp}`,
        `DTSTART;TZID=Europe/London:${stamp(s.from, p.handover)}`, `DTEND;TZID=Europe/London:${stamp(end, p.handover)}`,
        `SUMMARY:${icsEsc(`On call (${role}): ${who}`)}`, `DESCRIPTION:${icsEsc(`${p.team || 'On-call'} rota. Hand over at ${p.handover}.`)}`, 'TRANSP:TRANSPARENT', 'END:VEVENT')
    }
  })
  L.push('END:VCALENDAR')
  return L.join('\r\n') + '\r\n'
}
