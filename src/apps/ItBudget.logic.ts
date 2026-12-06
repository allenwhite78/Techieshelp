/**
 * IT budget: lines by category, run vs change and capex vs opex, unit costs, renewals by month,
 * and indicative benchmarks (clearly ranges, not targets).
 */
export const CATEGORIES = ['People', 'End-user devices', 'Software & SaaS', 'Cloud & hosting', 'Network & telecoms', 'Security', 'Infrastructure & data centre', 'Support & services', 'Projects', 'Training'] as const
export type Category = (typeof CATEGORIES)[number]
export type Line = { name: string; category: Category; kind: 'run' | 'change'; spend: 'opex' | 'capex'; annual: number; renewal: string; owner: string }
export type Budget = { org: string; year: string; currency: string; users: number; devices: number; itStaff: number; revenue: number; depYears: number; lines: Line[] }

const L = (name: string, category: Category, annual: number, o: Partial<Line> = {}): Line => ({ name, category, kind: 'run', spend: 'opex', annual, renewal: '', owner: '', ...o })
export const SAMPLE: Budget = {
  org: 'Contoso Ltd', year: '2027/28', currency: '£', users: 450, devices: 520, itStaff: 7, revenue: 48_000_000, depYears: 3,
  lines: [
    L('IT team salaries and on-costs', 'People', 455000, { owner: 'Head of IT' }),
    L('Contractor: network engineer', 'People', 45000, { kind: 'change' }),
    L('Laptop refresh (one third of the fleet)', 'End-user devices', 165000, { spend: 'capex' }),
    L('Mobile phones and contracts', 'End-user devices', 38000, { renewal: '2027-09' }),
    L('Microsoft 365 E3', 'Software & SaaS', 172000, { renewal: '2027-07', owner: 'Head of IT' }),
    L('Service desk tool', 'Software & SaaS', 24000, { renewal: '2027-05' }),
    L('Finance system', 'Software & SaaS', 62000, { renewal: '2028-01' }),
    L('Azure subscriptions', 'Cloud & hosting', 96000),
    L('Backup service', 'Cloud & hosting', 18000, { renewal: '2027-11' }),
    L('WAN and internet circuits', 'Network & telecoms', 54000, { renewal: '2028-03' }),
    L('Wi-Fi upgrade (two sites)', 'Network & telecoms', 42000, { kind: 'change', spend: 'capex' }),
    L('Endpoint protection and MDR', 'Security', 39000, { renewal: '2027-10' }),
    L('Penetration test', 'Security', 12000, { renewal: '2027-06' }),
    L('Cyber Essentials Plus', 'Security', 4500, { renewal: '2027-08' }),
    L('Managed service: out-of-hours support', 'Support & services', 30000, { renewal: '2027-04' }),
    L('Service desk replacement project', 'Projects', 85000, { kind: 'change' }),
    L('Certifications and courses', 'Training', 14000),
  ],
}
export const EMPTY: Budget = { ...SAMPLE, org: '', lines: [L('', 'Software & SaaS', 0)], users: 100, devices: 110, itStaff: 2, revenue: 0 }

const sum = (xs: Line[]) => xs.reduce((s, x) => s + (x.annual || 0), 0)

export function summarise(b: Budget) {
  const total = sum(b.lines)
  const byCat = CATEGORIES.map((c) => ({ c, v: sum(b.lines.filter((l) => l.category === c)) })).filter((x) => x.v > 0).sort((a, c) => c.v - a.v)
  const run = sum(b.lines.filter((l) => l.kind === 'run')), change = total - run
  const capex = sum(b.lines.filter((l) => l.spend === 'capex')), opex = total - capex
  // Profit and loss view: capex is spread over its useful life as depreciation.
  const pnl = opex + capex / Math.max(1, b.depYears)
  return {
    total, byCat, run, change, capex, opex, pnl,
    perUser: b.users ? total / b.users : 0, perDevice: b.devices ? total / b.devices : 0,
    usersPerIt: b.itStaff ? b.users / b.itStaff : 0, revenuePct: b.revenue ? (total / b.revenue) * 100 : 0,
  }
}
export type Summary = ReturnType<typeof summarise>

/** Renewals grouped by month for the year from `from` (YYYY-MM). */
export function renewals(b: Budget, from: string) {
  const [y, m] = from.split('-').map(Number)
  return Array.from({ length: 12 }, (_, k) => {
    const d = new Date(y, m - 1 + k, 1)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    const items = b.lines.filter((l) => l.renewal === key)
    return { key, label: d.toLocaleDateString('en-GB', { month: 'short', year: '2-digit' }), items, total: sum(items) }
  })
}

/** Indicative ranges only; sector and size move them a lot. */
export const BENCH = {
  runShare: [65, 80], revenuePct: [2, 6], usersPerIt: [40, 100], peopleShare: [30, 50],
}
export function checks(b: Budget, s: Summary): { level: 'ok' | 'warn' | 'info'; msg: string }[] {
  const out: { level: 'ok' | 'warn' | 'info'; msg: string }[] = []
  if (!s.total) return out
  const runPct = (s.run / s.total) * 100
  out.push(runPct > BENCH.runShare[1] ? { level: 'warn', msg: `${runPct.toFixed(0)}% goes on running things; typical ranges are ${BENCH.runShare[0]}–${BENCH.runShare[1]}%. Little is left to improve or change the estate.` } : runPct < BENCH.runShare[0] ? { level: 'info', msg: `${runPct.toFixed(0)}% run, ${(100 - runPct).toFixed(0)}% change: a heavy investment year. Check the run costs that new projects will add next year.` } : { level: 'ok', msg: `Run ${runPct.toFixed(0)}% / change ${(100 - runPct).toFixed(0)}%: within the usual range.` })
  if (s.revenuePct) out.push(s.revenuePct > BENCH.revenuePct[1] ? { level: 'info', msg: `IT is ${s.revenuePct.toFixed(1)}% of revenue, above the ${BENCH.revenuePct[0]}–${BENCH.revenuePct[1]}% seen in many non-tech organisations. Normal for digital, financial and regulated businesses.` } : { level: 'ok', msg: `IT is ${s.revenuePct.toFixed(1)}% of revenue.` })
  if (s.usersPerIt) out.push(s.usersPerIt > BENCH.usersPerIt[1] ? { level: 'warn', msg: `${s.usersPerIt.toFixed(0)} users per IT staff member is stretched for an in-house team (often ${BENCH.usersPerIt[0]}–${BENCH.usersPerIt[1]}), unless much is outsourced.` } : { level: 'ok', msg: `${s.usersPerIt.toFixed(0)} users per IT staff member.` })
  const people = s.byCat.find((x) => x.c === 'People')?.v ?? 0
  if (people && (people / s.total) * 100 > 60) out.push({ level: 'info', msg: `People are ${((people / s.total) * 100).toFixed(0)}% of the budget, so savings elsewhere will make little difference.` })
  const noOwner = b.lines.filter((l) => l.annual > s.total * 0.05 && !l.owner).length
  if (noOwner) out.push({ level: 'warn', msg: `${noOwner} line${noOwner === 1 ? '' : 's'} over 5% of the budget ha${noOwner === 1 ? 's' : 've'} no owner.` })
  const security = s.byCat.find((x) => x.c === 'Security')?.v ?? 0
  if (security / s.total < 0.05) out.push({ level: 'warn', msg: `Security is ${((security / s.total) * 100).toFixed(1)}% of the budget. Many organisations now spend 6–10%, though some security costs sit in other lines.` })
  if (!b.lines.some((l) => l.category === 'Training')) out.push({ level: 'info', msg: 'No training budget: skills fall behind quickly, and certifications often lapse.' })
  return out
}

export const money = (v: number, c = '£') => `${v < 0 ? '−' : ''}${c}${Math.round(Math.abs(v)).toLocaleString('en-GB')}`
const csvCell = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)
export function toCsv(b: Budget): string {
  return ['Item,Category,Run or change,Capex or opex,Annual cost,Renewal,Owner', ...b.lines.map((l) => [l.name, l.category, l.kind, l.spend, String(l.annual), l.renewal, l.owner].map(csvCell).join(','))].join('\n') + '\n'
}
export function toMarkdown(b: Budget, s: Summary, from: string): string {
  const c = b.currency
  const pct = (v: number) => (s.total ? `${((v / s.total) * 100).toFixed(0)}%` : '–')
  const ren = renewals(b, from).filter((r) => r.items.length)
  return `# IT budget ${b.year}${b.org ? `: ${b.org}` : ''}

**Total:** ${money(s.total, c)} · **P&L charge:** ${money(s.pnl, c)} (capex spread over ${b.depYears} years)

| Measure | Value |
|---|---|
| Run / change | ${money(s.run, c)} (${pct(s.run)}) / ${money(s.change, c)} (${pct(s.change)}) |
| Opex / capex | ${money(s.opex, c)} / ${money(s.capex, c)} |
| Per user (${b.users}) | ${money(s.perUser, c)} |
| Per device (${b.devices}) | ${money(s.perDevice, c)} |
${s.revenuePct ? `| Share of revenue | ${s.revenuePct.toFixed(1)}% |\n` : ''}
## By category

| Category | Annual | Share |
|---|---|---|
${s.byCat.map((x) => `| ${x.c} | ${money(x.v, c)} | ${pct(x.v)} |`).join('\n')}

## Lines

| Item | Category | Type | Annual | Renewal | Owner |
|---|---|---|---|---|---|
${b.lines.filter((l) => l.name || l.annual).map((l) => `| ${l.name} | ${l.category} | ${l.kind}, ${l.spend} | ${money(l.annual, c)} | ${l.renewal || '–'} | ${l.owner || '–'} |`).join('\n')}
${ren.length ? `\n## Renewals in the next 12 months\n\n${ren.map((r) => `- **${r.label}:** ${r.items.map((i) => i.name).join(', ')} (${money(r.total, c)})`).join('\n')}\n` : ''}`
}
