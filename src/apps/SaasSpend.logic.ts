/** SaaS subscriptions: annual cost, unused seats, overlaps and renewals. Pure functions. */

export type Billing = 'monthly' | 'annual'
export type Sub = {
  name: string
  category: string
  owner: string
  seats: number
  used: number
  price: number // per seat, in the billing period
  billing: Billing
  renewal: string // YYYY-MM-DD
  noticeDays: number
}
export type Tracker = { currency: string; subs: Sub[] }

export const CATEGORIES = ['Collaboration', 'Video meetings', 'File storage', 'Project management', 'Design', 'Development', 'CRM', 'HR', 'Finance', 'Security', 'Monitoring', 'AI assistants', 'E-signature', 'Other']

export const annual = (s: Sub) => s.seats * s.price * (s.billing === 'monthly' ? 12 : 1)
export const unused = (s: Sub) => Math.max(0, s.seats - s.used)
export const unusedCost = (s: Sub) => (s.seats ? (annual(s) * unused(s)) / s.seats : 0)
export const utilisation = (s: Sub) => (s.seats ? Math.min(100, (s.used / s.seats) * 100) : 0)

function addDays(date: string, n: number) {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000)

export type Renewal = { index: number; sub: Sub; renewal: string; noticeBy: string; daysToNotice: number; daysToRenewal: number }

/** Renewals within the window, soonest notice deadline first. */
export function renewals(subs: Sub[], today: string, windowDays = 120): Renewal[] {
  if (!today) return []
  return subs
    .map((sub, index) => ({ sub, index }))
    .filter(({ sub }) => /^\d{4}-\d{2}-\d{2}$/.test(sub.renewal))
    .map(({ sub, index }) => {
      const noticeBy = addDays(sub.renewal, -Math.max(0, sub.noticeDays))
      return { index, sub, renewal: sub.renewal, noticeBy, daysToNotice: daysBetween(today, noticeBy), daysToRenewal: daysBetween(today, sub.renewal) }
    })
    .filter((r) => r.daysToRenewal >= 0 && r.daysToRenewal <= windowDays)
    .sort((a, b) => a.daysToNotice - b.daysToNotice)
}

/** Categories with more than one tool. */
export function overlaps(subs: Sub[]): { category: string; tools: string[]; cost: number }[] {
  const by = new Map<string, Sub[]>()
  for (const s of subs) if (s.category && s.category !== 'Other') by.set(s.category, [...(by.get(s.category) ?? []), s])
  return [...by.entries()].filter(([, v]) => v.length > 1).map(([category, v]) => ({ category, tools: v.map((s) => s.name), cost: v.reduce((t, s) => t + annual(s), 0) })).sort((a, b) => b.cost - a.cost)
}

export function totals(subs: Sub[]) {
  return {
    annual: subs.reduce((t, s) => t + annual(s), 0),
    unused: subs.reduce((t, s) => t + unusedCost(s), 0),
    seats: subs.reduce((t, s) => t + s.seats, 0),
    idleSeats: subs.reduce((t, s) => t + unused(s), 0),
  }
}

export function checks(subs: Sub[]): string[] {
  const out: string[] = []
  subs.forEach((s, i) => {
    const n = s.name.trim() || `Subscription ${i + 1}`
    if (!s.owner.trim()) out.push(`${n} has no owner.`)
    if (s.used > s.seats) out.push(`${n}: more people use it (${s.used}) than you pay for (${s.seats}); check for shared logins or a true-up bill.`)
    if (s.seats >= 5 && utilisation(s) < 70) out.push(`${n}: only ${Math.round(utilisation(s))}% of seats are used.`)
    if (!s.renewal) out.push(`${n} has no renewal date.`)
  })
  return out
}

const csvCell = (v: string | number) => {
  const s = String(v)
  return /[",\n\r]/.test(s) || /^[=+\-@]/.test(s) ? `"${(/^[=+\-@]/.test(s) ? "'" : '') + s.replace(/"/g, '""')}"` : s
}
const r2 = (n: number) => (Math.round(n * 100) / 100).toFixed(2)
export function toCsv(t: Tracker): string {
  const rows = [['Tool', 'Category', 'Owner', 'Seats', 'Used', 'Price per seat', 'Billing', `Annual cost (${t.currency})`, `Unused seat cost (${t.currency})`, 'Renewal', 'Notice (days)']]
  for (const s of t.subs) rows.push([s.name, s.category, s.owner, String(s.seats), String(s.used), r2(s.price), s.billing, r2(annual(s)), r2(unusedCost(s)), s.renewal, String(s.noticeDays)])
  return rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n'
}

export const SAMPLE: Tracker = {
  currency: 'GBP',
  subs: [
    { name: 'Microsoft 365 Business Premium', category: 'Collaboration', owner: 'IT', seats: 120, used: 112, price: 18.1, billing: 'monthly', renewal: '2027-04-01', noticeDays: 0, },
    { name: 'Slack Pro', category: 'Collaboration', owner: 'Engineering', seats: 40, used: 22, price: 7.25, billing: 'monthly', renewal: '2027-02-14', noticeDays: 30 },
    { name: 'Zoom Pro', category: 'Video meetings', owner: 'Sales', seats: 15, used: 6, price: 120, billing: 'annual', renewal: '2027-01-20', noticeDays: 30 },
    { name: 'Dropbox Business', category: 'File storage', owner: 'Marketing', seats: 20, used: 9, price: 180, billing: 'annual', renewal: '2027-03-01', noticeDays: 60 },
    { name: 'Jira Software', category: 'Project management', owner: 'Engineering', seats: 35, used: 33, price: 6.8, billing: 'monthly', renewal: '2027-06-30', noticeDays: 30 },
    { name: 'Asana', category: 'Project management', owner: 'Operations', seats: 12, used: 10, price: 10.99, billing: 'monthly', renewal: '2027-01-31', noticeDays: 0 },
    { name: 'Figma Professional', category: 'Design', owner: 'Product', seats: 8, used: 8, price: 144, billing: 'annual', renewal: '2027-09-01', noticeDays: 30 },
    { name: 'DocuSign Standard', category: 'E-signature', owner: '', seats: 5, used: 2, price: 300, billing: 'annual', renewal: '2027-02-01', noticeDays: 60 },
  ],
}

export const blank = (): Sub => ({ name: '', category: 'Other', owner: '', seats: 1, used: 1, price: 0, billing: 'monthly', renewal: '', noticeDays: 30 })
