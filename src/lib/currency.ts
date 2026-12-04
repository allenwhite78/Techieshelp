/**
 * Currencies and exchange rates for price tools.
 * Rates are European Central Bank reference rates (units per 1 EUR). /fx-rates serves the latest
 * set (cached for 12 hours); FALLBACK_RATES is used until it loads or if the ECB is unreachable.
 */

export type CurrencyCode = 'USD' | 'GBP' | 'EUR' | 'CAD' | 'AUD' | 'NZD' | 'CHF' | 'SEK' | 'NOK' | 'DKK' | 'PLN' | 'JPY' | 'SGD' | 'INR' | 'ZAR'

export const CURRENCIES: { code: CurrencyCode; name: string; locale: string }[] = [
  { code: 'USD', name: 'US dollar', locale: 'en-US' },
  { code: 'GBP', name: 'Pound sterling', locale: 'en-GB' },
  { code: 'EUR', name: 'Euro', locale: 'en-IE' },
  { code: 'CAD', name: 'Canadian dollar', locale: 'en-CA' },
  { code: 'AUD', name: 'Australian dollar', locale: 'en-AU' },
  { code: 'NZD', name: 'New Zealand dollar', locale: 'en-NZ' },
  { code: 'CHF', name: 'Swiss franc', locale: 'de-CH' },
  { code: 'SEK', name: 'Swedish krona', locale: 'sv-SE' },
  { code: 'NOK', name: 'Norwegian krone', locale: 'nb-NO' },
  { code: 'DKK', name: 'Danish krone', locale: 'da-DK' },
  { code: 'PLN', name: 'Polish złoty', locale: 'pl-PL' },
  { code: 'JPY', name: 'Japanese yen', locale: 'ja-JP' },
  { code: 'SGD', name: 'Singapore dollar', locale: 'en-SG' },
  { code: 'INR', name: 'Indian rupee', locale: 'en-IN' },
  { code: 'ZAR', name: 'South African rand', locale: 'en-ZA' },
]

export type Rates = { date: string; source: string; perEur: Record<string, number> }

export const FALLBACK_RATES: Rates = {
  date: '2026-12-02',
  source: 'ECB reference rates (built-in)',
  perEur: { EUR: 1, USD: 1.0856, GBP: 0.83385, CAD: 1.5477, AUD: 1.6386, NZD: 2.0022, CHF: 0.9223, SEK: 11.228, NOK: 10.684, DKK: 7.4734, PLN: 4.4228, JPY: 175.17, SGD: 1.4055, INR: 100.949, ZAR: 18.9029 },
}

export const isCurrency = (c: string): c is CurrencyCode => CURRENCIES.some((x) => x.code === c)

/** How many units of `to` one US dollar buys. */
export function usdRate(to: string, rates: Rates = FALLBACK_RATES): number {
  const usd = rates.perEur.USD
  const target = rates.perEur[to]
  if (!usd || !target) return 1
  return target / usd
}

/** Convert a USD amount. `override` (units of `to` per USD) wins when it's a positive number. */
export function fromUsd(amount: number, to: string, rates: Rates = FALLBACK_RATES, override = 0): number {
  if (to === 'USD') return amount
  return amount * (override > 0 ? override : usdRate(to, rates))
}

export function formatMoney(amount: number, code: string, decimals?: number): string {
  const cur = CURRENCIES.find((c) => c.code === code) ?? CURRENCIES[0]
  const zeroDecimal = code === 'JPY'
  const d = decimals ?? (zeroDecimal ? 0 : 2)
  try {
    return new Intl.NumberFormat(cur.locale, { style: 'currency', currency: cur.code, minimumFractionDigits: d, maximumFractionDigits: d }).format(amount)
  } catch {
    return `${cur.code} ${amount.toFixed(d)}`
  }
}

/** Parse the ECB daily XML (eurofxref-daily.xml). Returns null if it doesn't look right. */
export function parseEcbXml(xml: string): Rates | null {
  const date = xml.match(/time=['"](\d{4}-\d{2}-\d{2})['"]/)?.[1]
  const perEur: Record<string, number> = { EUR: 1 }
  for (const m of xml.matchAll(/currency=['"]([A-Z]{3})['"]\s+rate=['"]([\d.]+)['"]/g)) {
    const n = Number(m[2])
    if (Number.isFinite(n) && n > 0) perEur[m[1]] = n
  }
  if (!date || !perEur.USD || !perEur.GBP) return null
  return { date, source: 'European Central Bank reference rates', perEur }
}
