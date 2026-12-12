import type { Source } from './kit/sources'
// Contractor day rate ↔ permanent salary, 2026/27, England, Wales and Northern Ireland.
// Compares a limited company outside IR35, an umbrella company inside IR35 and a sole trader,
// and finds the permanent salary that gives the same take-home plus pension and benefits.

export const TAX_YEAR = '2026/27'
export const LAST_CHECKED = 'December 2026'

/** Official sources for the figures (APP_PRINCIPLES 4.3), shown with the "last checked" note. */
export const SOURCES: Source[] = [
  { label: 'Income Tax rates and allowances (GOV.UK)', url: 'https://www.gov.uk/government/publications/rates-and-allowances-income-tax/income-tax-rates-and-allowances-current-and-past' },
  { label: 'Tax on dividends (GOV.UK)', url: 'https://www.gov.uk/tax-on-dividends' },
  { label: 'Corporation Tax rates (GOV.UK)', url: 'https://www.gov.uk/corporation-tax-rates' },
]

export const T = {
  personalAllowance: 12570, taperFrom: 100000,
  basicBand: 37700, additionalFrom: 125140,
  rates: { basic: 0.2, higher: 0.4, additional: 0.45 },
  dividendAllowance: 500, divRates: { basic: 0.1075, higher: 0.3575, additional: 0.3935 },
  eeNi: { from: 12570, upper: 50270, main: 0.08, above: 0.02 },
  erNi: { from: 5000, rate: 0.15 },
  class4: { from: 12570, upper: 50270, main: 0.06, above: 0.02 },
  ct: { small: 0.19, main: 0.25, lower: 50000, upper: 250000, fraction: 3 / 200 },
  levy: 0.005,
}

export function incomeTax(nonSavings: number, dividends = 0) {
  const total = nonSavings + dividends
  const pa = Math.max(0, T.personalAllowance - Math.max(0, total - T.taperFrom) / 2)
  const ns = Math.max(0, nonSavings - pa)
  const div = Math.max(0, dividends - Math.max(0, pa - nonSavings))
  const higherTop = T.additionalFrom
  const band = (from: number, amount: number, r: { basic: number; higher: number; additional: number }) => {
    let tax = 0, pos = from, left = amount
    const slice = (limit: number, rate: number) => { const take = Math.max(0, Math.min(left, limit - pos)); tax += take * rate; pos += take; left -= take }
    slice(T.basicBand, r.basic); slice(higherTop, r.higher); slice(Infinity, r.additional)
    return tax
  }
  const nsTax = band(0, ns, T.rates)
  const allowance = Math.min(div, T.dividendAllowance)
  const divTax = band(ns + allowance, div - allowance, T.divRates)
  return { pa, nsTax, divTax, total: nsTax + divTax }
}
export const employeeNi = (pay: number) => Math.max(0, Math.min(pay, T.eeNi.upper) - T.eeNi.from) * T.eeNi.main + Math.max(0, pay - T.eeNi.upper) * T.eeNi.above
export const employerNi = (pay: number) => Math.max(0, pay - T.erNi.from) * T.erNi.rate
export const class4 = (profit: number) => Math.max(0, Math.min(profit, T.class4.upper) - T.class4.from) * T.class4.main + Math.max(0, profit - T.class4.upper) * T.class4.above
export function corpTax(p: number) {
  if (p <= 0) return 0
  if (p <= T.ct.lower) return p * T.ct.small
  if (p >= T.ct.upper) return p * T.ct.main
  return p * T.ct.main - T.ct.fraction * (T.ct.upper - p)
}

export type Inputs = {
  rate: number; days: number; salary: number; expenses: number; erPension: number; draw: number
  margin: number; eePension: number; permPension: number; benefits: number; target: number
}
export const DEFAULTS: Inputs = { rate: 500, days: 220, salary: 12570, expenses: 3000, erPension: 0, draw: 100, margin: 20, eePension: 0, permPension: 5, benefits: 1500, target: 75000 }

export type Result = { label: string; revenue: number; takeHome: number; pension: number; retained: number; taxes: { label: string; amount: number }[]; lines: { label: string; amount: number }[] }

export function limited(s: Inputs, rate = s.rate): Result {
  const revenue = rate * s.days
  const salary = Math.min(s.salary, Math.max(0, revenue))
  const erNi = employerNi(salary)
  const profit = revenue - salary - erNi - s.expenses - s.erPension
  const ct = corpTax(profit)
  const afterTax = Math.max(0, profit - ct)
  const dividends = afterTax * Math.min(1, Math.max(0, s.draw / 100))
  const it = incomeTax(salary, dividends)
  const eeNi = employeeNi(salary)
  const takeHome = salary + dividends - it.total - eeNi
  return {
    label: 'Limited company, outside IR35', revenue, takeHome, pension: s.erPension, retained: afterTax - dividends,
    taxes: [{ label: 'Corporation tax', amount: ct }, { label: 'Employer NI', amount: erNi }, { label: 'Income tax on salary', amount: it.nsTax }, { label: 'Dividend tax', amount: it.divTax }, { label: 'Employee NI', amount: eeNi }],
    lines: [{ label: 'Salary', amount: salary }, { label: 'Expenses', amount: s.expenses }, { label: 'Company profit', amount: profit }, { label: 'Dividends', amount: dividends }],
  }
}

export function umbrella(s: Inputs, rate = s.rate): Result {
  const revenue = rate * s.days
  const fee = s.margin * (s.days / 5)
  const a = Math.max(0, revenue - fee)
  const p = Math.min(0.5, Math.max(0, s.eePension / 100))
  // a = gross + employer NI on (gross after sacrifice) + levy on it
  let gross = (a + T.erNi.from * T.erNi.rate) / (1 + (T.erNi.rate + T.levy) * (1 - p))
  if (gross * (1 - p) < T.erNi.from) gross = a / (1 + T.levy * (1 - p))
  const pension = gross * p
  const pay = gross - pension
  const erNi = employerNi(pay)
  const levy = pay * T.levy
  const it = incomeTax(pay)
  const eeNi = employeeNi(pay)
  return {
    label: 'Umbrella company, inside IR35', revenue, takeHome: pay - it.total - eeNi, pension, retained: 0,
    taxes: [{ label: 'Employer NI', amount: erNi }, { label: 'Apprenticeship levy', amount: levy }, { label: 'Income tax', amount: it.total }, { label: 'Employee NI', amount: eeNi }],
    lines: [{ label: 'Umbrella fees', amount: fee }, { label: 'Gross pay', amount: gross }],
  }
}

export function soleTrader(s: Inputs, rate = s.rate): Result {
  const revenue = rate * s.days
  const profit = Math.max(0, revenue - s.expenses)
  const it = incomeTax(profit)
  const c4 = class4(profit)
  return {
    label: 'Sole trader', revenue, takeHome: profit - it.total - c4, pension: 0, retained: 0,
    taxes: [{ label: 'Income tax', amount: it.total }, { label: 'Class 4 NI', amount: c4 }],
    lines: [{ label: 'Expenses', amount: s.expenses }, { label: 'Profit', amount: profit }],
  }
}

export function perm(salary: number, s: Inputs) {
  const it = incomeTax(salary)
  const ni = employeeNi(salary)
  const net = salary - it.total - ni
  const pension = salary * (s.permPension / 100)
  return { salary, net, pension, value: net + pension + s.benefits }
}

function solve(f: (x: number) => number, target: number, lo = 0, hi = 2_000_000) {
  if (f(hi) < target) return Infinity
  for (let i = 0; i < 80; i++) { const mid = (lo + hi) / 2; if (f(mid) < target) lo = mid; else hi = mid }
  return hi
}

/** Permanent salary whose take-home, employer pension and benefits match a contracting result. */
export function equivalentSalary(r: Result, s: Inputs) {
  return solve((x) => perm(x, s).value, r.takeHome + r.pension + r.retained * 0)
}
/** Day rate needed to match a permanent salary. */
export function rateFor(salary: number, s: Inputs, kind: 'limited' | 'umbrella' | 'sole') {
  const v = perm(salary, s).value
  const fn = kind === 'limited' ? limited : kind === 'umbrella' ? umbrella : soleTrader
  return solve((x) => { const r = fn(s, x); return r.takeHome + r.pension }, v, 0, 10_000)
}

export function compare(s: Inputs) {
  return [limited(s), umbrella(s), soleTrader(s)].map((r) => ({ r, equiv: equivalentSalary(r, s), totalTax: r.taxes.reduce((a, b) => a + b.amount, 0) }))
}

export function byRate(s: Inputs) {
  const base = Math.max(100, Math.round(s.rate / 50) * 50)
  return [-200, -100, -50, 0, 50, 100, 200].map((d) => base + d).filter((r) => r > 0).map((rate) => ({ rate, ltd: limited(s, rate).takeHome, umb: umbrella(s, rate).takeHome }))
}

export function notes(s: Inputs): string[] {
  const out: string[] = []
  if (s.days > 230) out.push(`${s.days} billed days a year leaves little for holidays, bank holidays, sickness, training and gaps between contracts. 200–220 is more realistic.`)
  const l = limited(s)
  if (s.salary > T.erNi.from && s.salary <= T.personalAllowance) out.push(`A £${s.salary.toLocaleString('en-GB')} salary costs £${Math.round(employerNi(s.salary)).toLocaleString('en-GB')} in employer NI (single-director companies can’t claim the Employment Allowance) but saves corporation tax and keeps your National Insurance record. Many accountants compare it with a £5,000 salary each year.`)
  if (l.lines[2].amount > T.ct.lower && l.lines[2].amount < T.ct.upper) out.push('Company profit is in the marginal relief band, where corporation tax is effectively 26.5% on the slice between £50,000 and £250,000.')
  if (s.draw >= 100 && soleTrader(s).takeHome > l.takeHome) out.push('Drawing all the profit as dividends, a sole trader keeps more at this level: corporation tax (up to 26.5% in the marginal band) plus dividend tax costs more than income tax and Class 4. A limited company pays off when profit is left in the company or paid into a pension, and many agencies and clients only engage limited companies.')
  if (s.rate * s.days > 100000) out.push('Income over £100,000 loses £1 of personal allowance for every £2, an effective 60% rate on that slice. Pension contributions from the company reduce it.')
  if (s.rate * s.days > 90000) out.push('Turnover above the VAT registration threshold means charging VAT. VAT is passed on to the client, so it isn’t included here.')
  return out
}

export const gbp = (n: number) => (Number.isFinite(n) ? `£${Math.round(n).toLocaleString('en-GB')}` : '–')
