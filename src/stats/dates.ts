/** Retention dates for Site stats (§4). Pure, so they're tested without a database. */

/** The first of the month `months` months before `today`'s month: daily rows before it are rolled up. */
export function dailyCutoff(today: string, months: number): string {
  const d = new Date(`${today.slice(0, 7)}-01T00:00:00Z`)
  d.setUTCMonth(d.getUTCMonth() - months)
  return d.toISOString().slice(0, 10)
}
/** The first of the month `years` years before `today`'s month, or null for "forever". */
export function monthlyCutoff(today: string, years: number | 'forever'): string | null {
  if (years === 'forever') return null
  return dailyCutoff(today, years * 12)
}
/** The month after `day`'s month, but never later than the first of `today`'s month (the current month never rolls up early). */
export function earlyCutoff(day: string, today: string): string | null {
  const next = dailyCutoff(day, -1)
  const thisMonth = `${today.slice(0, 7)}-01`
  return next <= thisMonth && day < thisMonth ? next : null
}

export const todayUtc = (now = new Date()) => now.toISOString().slice(0, 10)

/** `day` moved by `n` days. */
export const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10)
