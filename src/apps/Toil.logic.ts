/**
 * Toil and automation ROI: how much manual work each task costs, what
 * automating it would save, payback, and the team’s toil share against the
 * 50% ceiling from Google’s SRE book.
 */
export type Task = { name: string; perMonth: number; minutes: number; errorPct: number; fixMinutes: number; buildHours: number; upkeepHours: number; coverage: number; interrupt: boolean }
export type Plan = { rate: number; teamSize: number; hoursPerWeek: number; tasks: Task[] }

export const EMPTY: Plan = { rate: 45, teamSize: 5, hoursPerWeek: 37.5, tasks: [] }
export const SAMPLE: Plan = {
  rate: 45, teamSize: 5, hoursPerWeek: 37.5,
  tasks: [
    { name: 'New starter accounts and licences', perMonth: 25, minutes: 45, errorPct: 8, fixMinutes: 60, buildHours: 40, upkeepHours: 2, coverage: 90, interrupt: false },
    { name: 'Restarting the stuck print queue', perMonth: 40, minutes: 10, errorPct: 0, fixMinutes: 0, buildHours: 6, upkeepHours: 0.5, coverage: 100, interrupt: true },
    { name: 'Certificate renewals', perMonth: 3, minutes: 90, errorPct: 10, fixMinutes: 240, buildHours: 16, upkeepHours: 1, coverage: 95, interrupt: false },
    { name: 'Monthly patch report', perMonth: 1, minutes: 180, errorPct: 5, fixMinutes: 60, buildHours: 12, upkeepHours: 0.5, coverage: 100, interrupt: false },
    { name: 'Disk space clean-up on file servers', perMonth: 12, minutes: 20, errorPct: 2, fixMinutes: 30, buildHours: 8, upkeepHours: 0.5, coverage: 100, interrupt: true },
    { name: 'Quarterly access review exports', perMonth: 0.33, minutes: 300, errorPct: 5, fixMinutes: 120, buildHours: 30, upkeepHours: 1, coverage: 80, interrupt: false },
  ],
}

/** Minutes lost to a context switch when a task interrupts other work. */
export const SWITCH_MIN = 15

export type Row = Task & { hoursNow: number; hoursAfter: number; savedHours: number; savedMonthly: number; buildCost: number; paybackMonths: number | null; net1: number; net3: number; score: number; xkcdOk: boolean }

export function analyse(p: Plan): Row[] {
  return p.tasks.map((t) => {
    const perRun = t.minutes + (t.interrupt ? SWITCH_MIN : 0) + (t.errorPct / 100) * t.fixMinutes
    const hoursNow = (t.perMonth * perRun) / 60
    const left = 1 - Math.min(100, Math.max(0, t.coverage)) / 100
    const hoursAfter = hoursNow * left + t.upkeepHours
    const savedHours = hoursNow - hoursAfter
    const savedMonthly = savedHours * p.rate
    const buildCost = t.buildHours * p.rate
    const paybackMonths = savedMonthly > 0 ? buildCost / savedMonthly : null
    const net1 = savedMonthly * 12 - buildCost
    const net3 = savedMonthly * 36 - buildCost
    // xkcd 1205: worth it if the build takes less than five years of the time it saves.
    const xkcdOk = t.buildHours < savedHours * 60
    const score = t.buildHours > 0 ? (savedHours * 12) / t.buildHours : savedHours > 0 ? Infinity : 0
    return { ...t, hoursNow, hoursAfter, savedHours, savedMonthly, buildCost, paybackMonths, net1, net3, score, xkcdOk }
  }).sort((a, b) => b.score - a.score)
}

export function summary(p: Plan) {
  const rows = analyse(p)
  const capacity = (p.teamSize * p.hoursPerWeek * 52) / 12
  const toil = rows.reduce((s, r) => s + r.hoursNow, 0)
  const after = rows.reduce((s, r) => s + r.hoursAfter, 0)
  const build = rows.reduce((s, r) => s + r.buildHours, 0)
  const saved = toil - after
  return { capacity, toil, after, build, saved, toilPct: capacity ? toil / capacity : 0, afterPct: capacity ? after / capacity : 0, payback: saved > 0 ? build / saved : null, savedYear: saved * 12 * p.rate }
}

export const gbp = (n: number) => `${n < 0 ? '−' : ''}£${Math.round(Math.abs(n)).toLocaleString('en-GB')}`
export const hrs = (n: number) => (n < 10 ? n.toFixed(1) : Math.round(n).toLocaleString('en-GB'))
export const months = (m: number | null) => (m === null ? 'never' : m < 1 ? 'under a month' : m > 120 ? 'over 10 years' : `${m.toFixed(m < 10 ? 1 : 0)} months`)

export type Advice = { level: 'ok' | 'warn' | 'info'; text: string }

export function checks(p: Plan): Advice[] {
  const out: Advice[] = []
  if (!p.tasks.length) return [{ level: 'info', text: 'List the repetitive manual tasks your team does, or load the sample.' }]
  const s = summary(p)
  const rows = analyse(p)
  if (s.toilPct > 0.5) out.push({ level: 'warn', text: `Toil is ${Math.round(s.toilPct * 100)}% of the team’s time. Google’s SRE book caps it at 50%; above that, improvement work stops and the toil grows.` })
  else if (s.toilPct > 0.3) out.push({ level: 'info', text: `Toil is ${Math.round(s.toilPct * 100)}% of capacity. Under 50% is the SRE ceiling; many teams aim for under a third.` })
  const best = rows.filter((r) => r.paybackMonths !== null && r.paybackMonths <= 6)
  if (best.length) out.push({ level: 'ok', text: `Quick wins, paying back within 6 months: ${best.map((r) => r.name).join(', ')}.` })
  const never = rows.filter((r) => r.paybackMonths === null || r.paybackMonths > 36)
  if (never.length) out.push({ level: 'info', text: `Not worth automating on time alone: ${never.map((r) => r.name).join(', ')}. Automate only if errors, risk or audit make it worthwhile, or simplify the process instead.` })
  const errorHeavy = rows.filter((r) => r.errorPct >= 5 && r.fixMinutes > 0 && (r.perMonth * r.errorPct / 100 * r.fixMinutes) / 60 > 1)
  if (errorHeavy.length) out.push({ level: 'info', text: `Mistakes cost real time on ${errorHeavy.map((r) => r.name).join(', ')}. Automation’s consistency is worth as much as its speed here.` })
  const interrupts = rows.filter((r) => r.interrupt)
  if (interrupts.length) out.push({ level: 'info', text: `${interrupts.length} task${interrupts.length === 1 ? '' : 's'} interrupt other work; each run is counted with ${SWITCH_MIN} extra minutes to get back into what you were doing.` })
  const big = rows.filter((r) => r.buildHours > 80)
  if (big.length) out.push({ level: 'info', text: `${big.map((r) => r.name).join(', ')}: over two weeks to build. Automate the most common path first and leave the rare cases manual.` })
  if (rows.some((r) => r.coverage >= 100 && r.buildHours > 0 && r.upkeepHours === 0)) out.push({ level: 'info', text: 'Automation isn’t free to keep: APIs change and credentials expire. Allow some upkeep each month.' })
  return out
}

export function csv(p: Plan): string {
  const rows = analyse(p)
  const q = (x: string | number) => (/[",]/.test(String(x)) ? `"${String(x).replace(/"/g, '""')}"` : x)
  return ['Task,Runs a month,Hours now,Hours after,Hours saved a month,Saved a month (£),Build hours,Payback (months),Net year 1 (£),Net 3 years (£)', ...rows.map((r) => [r.name, r.perMonth, r.hoursNow.toFixed(1), r.hoursAfter.toFixed(1), r.savedHours.toFixed(1), Math.round(r.savedMonthly), r.buildHours, r.paybackMonths === null ? '' : r.paybackMonths.toFixed(1), Math.round(r.net1), Math.round(r.net3)].map(q).join(','))].join('\n') + '\n'
}

export function markdown(p: Plan): string {
  const s = summary(p)
  const rows = analyse(p)
  const L = ['# Automation business case', '',
    `The team spends about **${hrs(s.toil)} hours a month** on repetitive manual work: ${Math.round(s.toilPct * 100)}% of its capacity. Automating the tasks below would take about ${hrs(s.build)} hours and free roughly **${hrs(s.saved)} hours a month** (${gbp(s.savedYear)} a year at £${p.rate} an hour), paying back in ${months(s.payback)}.`, '',
    '| Priority | Task | Hours a month now | Saved a month | Build | Payback | Net after 1 year |', '|---|---|---|---|---|---|---|',
    ...rows.map((r, i) => `| ${i + 1} | ${r.name} | ${hrs(r.hoursNow)} | ${hrs(r.savedHours)} h (${gbp(r.savedMonthly)}) | ${r.buildHours} h | ${months(r.paybackMonths)} | ${gbp(r.net1)} |`), '',
    'Assumptions: time per run includes fixing mistakes at the stated error rate and, for interrupting tasks, 15 minutes to get back into other work. Automated tasks still need some upkeep each month.', '']
  return L.join('\n')
}
