/**
 * Certification path planner: a role and the certifications you already hold
 * give an ordered plan with study time, target exam dates, cost and the
 * renewal calendar that follows.
 */
import { BY_ID, ROLES, type Cert } from './CertPath.data'

export type Held = { id: string; earned: string }
export type Input = { role: string; extra: string[]; skip: string[]; held: Held[]; hoursPerWeek: number; start: string; buffer: number }
export const DEFAULTS: Input = { role: 'azadmin', extra: [], skip: [], held: [], hoursPerWeek: 5, start: '', buffer: 1 }

const day = 86400000
const iso = (d: Date) => d.toISOString().slice(0, 10)
const parse = (s: string) => { const d = new Date(`${s}T00:00:00Z`); return Number.isNaN(d.getTime()) ? null : d }
const addYears = (s: string, y: number) => { const d = parse(s)!; d.setUTCFullYear(d.getUTCFullYear() + y); return iso(d) }

/** Whether an exam can no longer be taken on a day (YYYY-MM-DD). */
export const retired = (c: Cert, on: string) => !!c.retires && on > c.retires

export type Step = { cert: Cert; from: string; exam: string; weeks: number; blocked: string | null }

export function plan(i: Input, today = new Date()) {
  const role = ROLES.find((r) => r.id === i.role) ?? ROLES[0]
  const heldIds = new Set(i.held.map((h) => h.id))
  const now = iso(today)
  const ids = [...role.path, ...i.extra].filter((id, k, a) => a.indexOf(id) === k && BY_ID[id] && !retired(BY_ID[id], now) && !heldIds.has(id) && !i.skip.includes(id))
  // Prerequisites first.
  const ordered: string[] = []
  const visit = (id: string) => { if (ordered.includes(id) || heldIds.has(id)) return; for (const n of BY_ID[id].needs ?? []) if (!heldIds.has(n)) visit(n); ordered.push(id) }
  ids.forEach(visit)
  let cursor = parse(i.start) ?? new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()))
  const steps: Step[] = ordered.map((id) => {
    const c = BY_ID[id]
    const weeks = Math.max(1, Math.ceil(c.hours / Math.max(1, i.hoursPerWeek)))
    const from = iso(cursor)
    const examD = new Date(cursor.getTime() + weeks * 7 * day)
    cursor = new Date(examD.getTime() + Math.max(0, i.buffer) * 7 * day)
    const missing = (c.needs ?? []).filter((n) => !heldIds.has(n) && !ordered.slice(0, ordered.indexOf(id)).includes(n))
    return { cert: c, from, exam: iso(examD), weeks, blocked: missing.length ? missing.map((n) => BY_ID[n].code).join(', ') : null }
  })
  const hours = steps.reduce((s, x) => s + x.cert.hours, 0)
  const fees = steps.reduce((s, x) => s + x.cert.fee, 0)
  const end = steps.length ? steps[steps.length - 1].exam : null
  return { role, steps, hours, fees, end, months: end ? (parse(end)!.getTime() - parse(steps[0].from)!.getTime()) / (30.44 * day) : 0 }
}

export type Renew = { code: string; name: string; due: string; how: string; source: 'held' | 'plan' }

/** Renewal dates for held certs and planned ones, over the next few years. */
export function renewals(i: Input, today = new Date(), horizonYears = 4): Renew[] {
  const out: Renew[] = []
  const limit = new Date(today.getTime() + horizonYears * 365 * day)
  const add = (c: Cert, earned: string, source: Renew['source']) => {
    if (!c.renewal.years || !parse(earned)) return
    let due = addYears(earned, c.renewal.years)
    while (parse(due)! < today) due = addYears(due, c.renewal.years)
    for (let k = 0; k < 6 && parse(due)! <= limit && !retired(c, due); k++) { out.push({ code: c.code, name: c.name, due, how: c.renewal.how, source }); due = addYears(due, c.renewal.years) }
  }
  for (const h of i.held) if (BY_ID[h.id]) add(BY_ID[h.id], h.earned, 'held')
  for (const s of plan(i, today).steps) add(s.cert, s.exam, 'plan')
  return out.sort((a, b) => a.due.localeCompare(b.due))
}

export type Advice = { level: 'ok' | 'warn' | 'info'; text: string }

export function checks(i: Input, today = new Date()): Advice[] {
  const out: Advice[] = []
  const p = plan(i, today)
  if (!p.steps.length) return [{ level: 'ok', text: 'You already hold everything on this path. Pick another role or add certifications.' }]
  if (i.hoursPerWeek < 3) out.push({ level: 'warn', text: `${i.hoursPerWeek} hours a week stretches each exam over months, and you forget the early material. Five or more works better.` })
  if (p.months > 24) out.push({ level: 'info', text: `The plan runs ${Math.round(p.months)} months. Certifications and exams change in that time; plan the first two or three in detail and revisit the rest.` })
  for (const s of p.steps) {
    if (s.cert.id === 'cissp' || s.cert.id === 'cism') out.push({ level: 'info', text: `${s.cert.code}: ${s.cert.note}` })
    if (s.cert.renewal.years === 1) continue
  }
  if (p.steps.some((s) => s.cert.vendor === 'Microsoft' && s.cert.renewal.years === 1)) out.push({ level: 'info', text: 'Microsoft associate and expert certifications expire after a year, but renewal is a free online assessment. Put the dates in your calendar.' })
  const late = p.steps.filter((s) => retired(s.cert, s.exam))
  if (late.length) out.push({ level: 'warn', text: `${late.map((s) => `${s.cert.code} retires on ${s.cert.retires}`).join(', ')}, before your target exam date. Take it sooner or pick its replacement.` })
  for (const h of i.held) {
    const c = BY_ID[h.id]
    if (!c?.retires) continue
    out.push({ level: 'info', text: retired(c, iso(today)) ? `${c.code} retired on ${c.retires}, so it can’t be renewed. It stays valid until it expires.` : `${c.code} retires on ${c.retires}. If you can renew it before then, do: afterwards it only lasts until it expires.` })
  }
  const k8s = p.steps.filter((s) => ['cka', 'ckad', 'cks'].includes(s.cert.id))
  if (k8s.length) out.push({ level: 'info', text: 'Kubernetes certifications are hands-on, in a live cluster, and valid for two years. Practise with a local cluster rather than reading.' })
  const levels = p.steps.map((s) => s.cert.level)
  if (levels[0] >= 3 && !i.held.length) out.push({ level: 'warn', text: `Starting with ${p.steps[0].cert.code}, a ${levels[0] === 4 ? 'senior' : 'professional'} certification, with none held. Most people pass an associate exam first.` })
  const tooSoon = renewals(i, today).filter((r) => r.source === 'held' && (parse(r.due)!.getTime() - today.getTime()) / day < 90)
  if (tooSoon.length) out.push({ level: 'warn', text: `Renewal due within 90 days: ${tooSoon.map((r) => `${r.code} (${r.due})`).join(', ')}.` })
  const blocked = p.steps.filter((s) => s.blocked)
  if (blocked.length) out.push({ level: 'warn', text: `${blocked.map((s) => s.cert.code).join(', ')} needs ${blocked.map((s) => s.blocked).join(', ')} to be awarded.` })
  out.push({ level: 'info', text: 'Hands-on experience matters more than the certificate. Build something real for each exam: a lab, a home project or a work task.' })
  if (!out.some((a) => a.level === 'warn')) out.unshift({ level: 'ok', text: `${p.steps.length} certifications over about ${Math.max(1, Math.round(p.months))} months at ${i.hoursPerWeek} hours a week.` })
  return out
}

// ---------- Output ----------

export const usd = (n: number) => `$${n.toLocaleString('en-US')}`

export function markdown(i: Input, today = new Date()): string {
  const p = plan(i, today)
  const r = renewals(i, today)
  const L = [`# Certification plan: ${p.role.name}`, '', p.role.why, '', `About ${p.hours} hours of study at ${i.hoursPerWeek} hours a week; exam fees roughly ${usd(p.fees)} (US list prices).`, '',
    '| # | Certification | Vendor | Study from | Exam by | Hours | Renewal |', '|---|---|---|---|---|---|---|',
    ...p.steps.map((s, k) => `| ${k + 1} | ${s.cert.code} ${s.cert.name} | ${s.cert.vendor} | ${s.from} | ${s.exam} | ${s.cert.hours} | ${s.cert.renewal.years ? `${s.cert.renewal.years === 1 ? 'Yearly' : `Every ${s.cert.renewal.years} years`}` : 'None'} |`), '']
  if (r.length) L.push('## Renewals', '', ...r.map((x) => `- **${x.due}** ${x.code}: ${x.how}`), '')
  return L.join('\n')
}

export function csv(i: Input, today = new Date()): string {
  const p = plan(i, today)
  const q = (x: string | number) => (/[",]/.test(String(x)) ? `"${String(x).replace(/"/g, '""')}"` : x)
  return ['Order,Vendor,Exam,Certification,Study from,Exam by,Study hours,Approx fee (USD),Renewal', ...p.steps.map((s, k) => [k + 1, s.cert.vendor, s.cert.code, s.cert.name, s.from, s.exam, s.cert.hours, s.cert.fee, s.cert.renewal.how].map(q).join(','))].join('\n') + '\n'
}

const esc = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`)
export function ics(i: Input, today = new Date()): string {
  const p = plan(i, today)
  const stamp = today.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '')
  const ev = (uid: string, date: string, summary: string, desc: string, alarmDays: number) => {
    const d = date.replace(/-/g, ''), next = iso(new Date(parse(date)!.getTime() + day)).replace(/-/g, '')
    return ['BEGIN:VEVENT', `UID:${uid}@techieshelp.com`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${next}`, `SUMMARY:${esc(summary)}`, `DESCRIPTION:${esc(desc)}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(summary)}`, `TRIGGER:-P${alarmDays}D`, 'END:VALARM', 'END:VEVENT']
  }
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Techies Help//Certification plan//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Certification plan']
  p.steps.forEach((s, k) => L.push(...ev(`cert-exam-${k}-${s.cert.id}`, s.exam, `Exam target: ${s.cert.code} ${s.cert.name}`, `Start studying ${s.from}. About ${s.cert.hours} hours.`, 14)))
  renewals(i, today).forEach((r, k) => L.push(...ev(`cert-renew-${k}-${r.code.replace(/[^A-Za-z0-9]/g, '')}-${r.due}`, r.due, `Renew ${r.code}`, r.how, r.how.startsWith('Free online') ? 60 : 90)))
  L.push('END:VCALENDAR')
  return L.join('\r\n') + '\r\n'
}
