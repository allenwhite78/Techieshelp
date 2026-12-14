/** Display helpers. Money arrives as exact decimal strings; it's rounded only for display. */
export function money(v: string | null | undefined, currency: string | null | undefined, opts: { exact?: boolean } = {}): string {
  if (v == null) return '–'
  const n = Number(v)
  const cur = currency && /^[A-Z]{3}$/.test(currency) ? currency : undefined
  try {
    return new Intl.NumberFormat('en-GB', cur ? { style: 'currency', currency: cur, minimumFractionDigits: 2, maximumFractionDigits: opts.exact ? 10 : 2 } : { minimumFractionDigits: 2, maximumFractionDigits: opts.exact ? 10 : 2 }).format(n)
  } catch { return n.toFixed(2) }
}

export function monthName(period: string): string {
  const [y, m] = period.split('-').map(Number) as [number, number]
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })
}

export const percent = (p: number | null) => (p == null ? '' : `${p > 0 ? '+' : ''}${p.toFixed(1)}%`)
export const bytes = (n: number) => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(0)} KB` : `${(n / 1048576).toFixed(1)} MB`)
