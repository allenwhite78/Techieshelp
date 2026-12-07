/**
 * SLA and OLA builder: service hours, availability, priority targets and the
 * internal teams (OLAs) and suppliers (underpinning contracts) behind them.
 * Checks that the chain of OLA times fits inside each SLA target.
 */
export type Hours = '24x7' | 'business' | 'extended'
export type Pri = 'P1' | 'P2' | 'P3' | 'P4'
export const PRIS: Pri[] = ['P1', 'P2', 'P3', 'P4']
export type Target = { response: number; resolve: number; pct: number; clock: '24x7' | 'service' } // minutes, hours, % within target
export type Team = { name: string; kind: 'triage' | 'resolver' | 'supplier'; hours: Hours; targets: Record<Pri, { response: number; resolve: number }> }
export type Credit = { below: number; credit: number }
export type Spec = {
  service: string; provider: string; customer: string; hours: Hours; dayStart: string; dayEnd: string
  availability: number; maintenanceHours: number; maintenanceWindow: string
  targets: Record<Pri, Target>; teams: Team[]; credits: Credit[]; exclusions: string; reviewMonths: number
}

const T = (r: number, h: number, pct = 95, clock: Target['clock'] = 'service'): Target => ({ response: r, resolve: h, pct, clock })
const tt = (a: [number, number][]): Team['targets'] => ({ P1: { response: a[0][0], resolve: a[0][1] }, P2: { response: a[1][0], resolve: a[1][1] }, P3: { response: a[2][0], resolve: a[2][1] }, P4: { response: a[3][0], resolve: a[3][1] } })

export const EMPTY: Spec = {
  service: '', provider: 'IT', customer: '', hours: 'business', dayStart: '08:00', dayEnd: '18:00',
  availability: 99.5, maintenanceHours: 4, maintenanceWindow: 'Sundays 06:00–10:00',
  targets: { P1: T(15, 4, 90, '24x7'), P2: T(30, 8), P3: T(240, 24), P4: T(480, 72) },
  teams: [], credits: [], exclusions: '', reviewMonths: 12,
}

export const SAMPLE: Spec = {
  service: 'Customer Portal', provider: 'Contoso IT', customer: 'Customer Operations', hours: 'extended', dayStart: '07:00', dayEnd: '22:00',
  availability: 99.9, maintenanceHours: 4, maintenanceWindow: 'Sundays 02:00–06:00, notified 5 working days ahead',
  targets: { P1: T(15, 4, 90, '24x7'), P2: T(30, 8, 90), P3: T(240, 24, 95), P4: T(480, 80, 95) },
  teams: [
    { name: 'Service Desk', kind: 'triage', hours: '24x7', targets: tt([[10, 0.25], [15, 0.5], [60, 2], [240, 4]]) },
    { name: 'Web Platform Team', kind: 'resolver', hours: 'extended', targets: tt([[15, 2.5], [30, 5], [240, 12], [480, 48]]) },
    { name: 'Fabrikam Hosting (supplier)', kind: 'supplier', hours: '24x7', targets: tt([[15, 2], [30, 4], [240, 6], [480, 24]]) },
  ],
  credits: [{ below: 99.9, credit: 5 }, { below: 99.5, credit: 10 }, { below: 99, credit: 25 }],
  exclusions: 'Planned maintenance in the agreed window\nFaults caused by the customer’s own network or devices\nThird-party services outside IT’s control (payment provider)\nForce majeure',
  reviewMonths: 12,
}

// ---------- Service hours ----------

const mins = (t: string) => { const [h, m] = t.split(':').map(Number); return (h || 0) * 60 + (m || 0) }
export function hoursPerWeek(h: Hours, start: string, end: string): number {
  if (h === '24x7') return 168
  const day = Math.max(0, mins(end) - mins(start)) / 60
  return day * (h === 'business' ? 5 : 7)
}
export const describeHours = (h: Hours, s: string, e: string) => (h === '24x7' ? '24 hours a day, 7 days a week' : h === 'business' ? `${s}–${e} Monday to Friday, excluding bank holidays` : `${s}–${e} every day, including bank holidays`)

export function downtime(s: Spec) {
  const monthHours = (hoursPerWeek(s.hours, s.dayStart, s.dayEnd) * 52) / 12
  const allowedMin = monthHours * 60 * (1 - s.availability / 100)
  return { monthHours, allowedMin }
}
export const fmtMin = (m: number) => (m >= 120 ? `${(m / 60).toFixed(1)} hours` : `${Math.round(m)} minutes`)
export const fmtH = (h: number) => (h < 1 ? `${Math.round(h * 60)} minutes` : `${Number(h.toFixed(2))} hour${h === 1 ? '' : 's'}`)

// ---------- OLA chain ----------

export type Chain = { pri: Pri; sla: number; used: number; margin: number; parts: { team: string; hours: number }[] }

/** Worst-case time through triage → resolver(s) → supplier, in hours. Suppliers work inside the resolver’s time. */
export function chain(s: Spec): Chain[] {
  return PRIS.map((pri) => {
    const parts: { team: string; hours: number }[] = []
    for (const t of s.teams.filter((x) => x.kind !== 'supplier')) parts.push({ team: t.name, hours: t.targets[pri].response / 60 + t.targets[pri].resolve })
    const used = parts.reduce((a, b) => a + b.hours, 0)
    const sla = s.targets[pri].resolve
    return { pri, sla, used, margin: sla ? (sla - used) / sla : 0, parts }
  })
}

export type Advice = { level: 'ok' | 'warn' | 'info'; text: string }

export function checks(s: Spec): Advice[] {
  const out: Advice[] = []
  const tg = s.targets
  for (let i = 1; i < PRIS.length; i++) {
    if (tg[PRIS[i]].response < tg[PRIS[i - 1]].response || tg[PRIS[i]].resolve < tg[PRIS[i - 1]].resolve) out.push({ level: 'warn', text: `${PRIS[i]} targets are tighter than ${PRIS[i - 1]}. Lower priorities should never be promised faster.` })
  }
  if (tg.P1.resolve < 1) out.push({ level: 'warn', text: 'P1 resolution under an hour is rarely achievable; promise restoration of service or a workaround instead.' })
  if (PRIS.some((p) => tg[p].pct >= 100)) out.push({ level: 'warn', text: '100% of tickets within target can’t be guaranteed. 90 to 95% is usual, with every breach reviewed.' })
  if (s.hours !== '24x7' && tg.P1.clock === '24x7' && !s.teams.some((t) => t.kind !== 'supplier' && t.hours === '24x7')) out.push({ level: 'warn', text: 'P1 runs on a 24×7 clock but no internal team works 24×7. You need an on-call rota or a 24×7 desk to meet it.' })
  if (s.teams.length) {
    if (!s.teams.some((t) => t.kind === 'triage')) out.push({ level: 'info', text: 'No triage team (service desk). Say who logs, prioritises and routes tickets, and how fast.' })
    for (const c of chain(s)) {
      if (c.used > c.sla) out.push({ level: 'warn', text: `${c.pri}: the OLAs add up to ${fmtH(c.used)} but the SLA promises ${fmtH(c.sla)}. Tighten the OLAs or relax the SLA.` })
      else if (c.margin < 0.2 && c.sla > 0) out.push({ level: 'warn', text: `${c.pri}: only ${Math.round(c.margin * 100)}% slack between the OLAs (${fmtH(c.used)}) and the SLA (${fmtH(c.sla)}). Handovers and queues eat that quickly; aim for 20% or more.` })
    }
    const res = s.teams.filter((t) => t.kind === 'resolver')
    for (const sup of s.teams.filter((t) => t.kind === 'supplier')) {
      const worst = PRIS.filter((p) => res.some((r) => sup.targets[p].response / 60 + sup.targets[p].resolve > r.targets[p].resolve))
      if (worst.length) out.push({ level: 'warn', text: `${sup.name}: its contract allows longer than your resolver team’s target for ${worst.join(', ')}. If the fault is theirs, you’ll breach.` })
    }
    for (const t of s.teams) if (t.kind !== 'supplier' && s.hours === '24x7' && t.hours !== '24x7') out.push({ level: 'info', text: `${t.name} doesn’t work 24×7 but the service does. Say who covers out of hours.` })
  } else out.push({ level: 'info', text: 'Add the teams and suppliers behind the service to check their OLAs and contracts fit inside the SLA.' })
  if (!s.exclusions.trim()) out.push({ level: 'warn', text: 'No exclusions. Without them, planned maintenance and customer-caused faults count against you.' })
  if (s.availability >= 99.99 && s.hours !== '24x7') out.push({ level: 'info', text: 'Four nines during service hours is still very little downtime; make sure the architecture supports it.' })
  const d = downtime(s)
  if (s.hours === '24x7' && s.maintenanceHours * 60 > d.allowedMin * 4 && s.maintenanceHours > 0) out.push({ level: 'info', text: `Maintenance (${s.maintenanceHours} h a month) is much more than the unplanned downtime allowed (${fmtMin(d.allowedMin)}). On a 24×7 service customers still notice planned downtime; keep windows short, at quiet times, or make maintenance zero-downtime.` })
  const cr = [...s.credits].sort((a, b) => b.below - a.below)
  if (cr.length && cr[0].below > s.availability) out.push({ level: 'warn', text: `A credit starts below ${cr[0].below}%, above the ${s.availability}% target, so you pay credits while meeting the SLA.` })
  if (cr.some((c) => c.credit > 50)) out.push({ level: 'info', text: 'Credits above 50% of the monthly charge are unusual; most cap total credits at 10 to 30%.' })
  if (!out.some((a) => a.level === 'warn')) out.unshift({ level: 'ok', text: 'Targets are consistent and the OLA chain fits inside every SLA target.' })
  return out
}

// ---------- Documents ----------

const table = (head: string[], rows: (string | number)[][]) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.join(' | ')} |`)].join('\n')
const resp = (m: number) => (m >= 60 ? fmtH(m / 60) : `${m} minutes`)

export function sla(s: Spec): string {
  const d = downtime(s)
  const L = [
    `# Service Level Agreement: ${s.service || 'Service'}`, '',
    `Between **${s.provider || 'the provider'}** and **${s.customer || 'the customer'}**. Reviewed every ${s.reviewMonths} months.`, '',
    '## Service hours', '', `${describeHours(s.hours, s.dayStart, s.dayEnd)}.`, '',
    '## Availability', '',
    `The service will be available ${s.availability}% of service hours each calendar month: no more than ${fmtMin(d.allowedMin)} of unplanned downtime in a typical month (${Math.round(d.monthHours)} service hours).`, '',
    `Planned maintenance: ${s.maintenanceWindow || 'by agreement'}, up to ${s.maintenanceHours} hours a month, does not count as downtime.`, '',
    '## Incident response and resolution', '',
    table(['Priority', 'Response', 'Resolution', 'Measured', 'Target'], PRIS.map((p) => [p, resp(s.targets[p].response), fmtH(s.targets[p].resolve), s.targets[p].clock === '24x7' ? '24×7' : 'service hours', `${s.targets[p].pct}% of incidents`])), '',
    'Response means a person has acknowledged the incident and started work. Resolution means service is restored, by a fix or a workaround.', '',
  ]
  if (s.exclusions.trim()) L.push('## Exclusions', '', ...s.exclusions.split('\n').filter((x) => x.trim()).map((x) => `- ${x.trim()}`), '')
  if (s.credits.length) L.push('## Service credits', '', table(['Monthly availability below', 'Credit (% of monthly charge)'], [...s.credits].sort((a, b) => b.below - a.below).map((c) => [`${c.below}%`, `${c.credit}%`])), '', 'Credits are the customer’s sole financial remedy for missed availability and are claimed within 30 days of the monthly report.', '')
  L.push('## Reporting', '', 'A monthly report covers availability, incidents by priority, targets met and missed with reasons, and actions.', '')
  if (s.teams.length) L.push('## Supporting agreements', '', ...s.teams.map((t) => `- ${t.name}: ${t.kind === 'supplier' ? 'underpinning contract' : 'operational level agreement'}`), '')
  return L.join('\n')
}

export function ola(s: Spec, t: Team): string {
  const kind = t.kind === 'supplier' ? 'Underpinning contract targets' : 'Operational Level Agreement'
  const role = t.kind === 'triage' ? 'log, prioritise and route incidents to the right team' : t.kind === 'resolver' ? 'diagnose and restore service' : 'restore the components they supply'
  return [
    `# ${kind}: ${t.name}`, '', `Supports the **${s.service || 'service'}** SLA. ${t.name} will ${role}.`, '',
    `Hours: ${describeHours(t.hours, s.dayStart, s.dayEnd)}.`, '',
    table(['Priority', t.kind === 'triage' ? 'Pick up within' : 'Respond within', t.kind === 'triage' ? 'Route within' : 'Resolve within', 'SLA resolution'], PRIS.map((p) => [p, resp(t.targets[p].response), fmtH(t.targets[p].resolve), fmtH(s.targets[p].resolve)])), '',
    t.kind === 'supplier' ? 'Make sure these targets are in the supplier contract, with escalation contacts and the right to service credits.' : 'Clock stops when the ticket is reassigned with the information the next team needs. Bouncing a ticket back restarts the clock for the sending team.', '',
  ].join('\n')
}

export function csv(s: Spec): string {
  const rows = [['Agreement', 'Team', 'Priority', 'Response (min)', 'Resolve (h)'], ...PRIS.map((p) => ['SLA', s.service, p, s.targets[p].response, s.targets[p].resolve]), ...s.teams.flatMap((t) => PRIS.map((p) => [t.kind === 'supplier' ? 'UC' : 'OLA', t.name, p, t.targets[p].response, t.targets[p].resolve]))]
  return rows.map((r) => r.map((x) => (/[",]/.test(String(x)) ? `"${String(x).replace(/"/g, '""')}"` : x)).join(',')).join('\n') + '\n'
}

export const blankTeam = (kind: Team['kind'] = 'resolver'): Team => ({ name: kind === 'supplier' ? 'Supplier' : kind === 'triage' ? 'Service Desk' : 'Resolver team', kind, hours: 'business', targets: tt([[15, 2], [30, 4], [240, 16], [480, 40]]) })
