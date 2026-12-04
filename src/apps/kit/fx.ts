'use client'
import { useEffect, useState } from 'react'
import { CURRENCIES, FALLBACK_RATES, type CurrencyCode, type Rates } from '@/lib/currency'

let cache: Promise<Rates> | null = null

/** Latest ECB rates from /fx-rates (public data, no inputs sent). Falls back to the built-in set. */
export function useFxRates(): Rates {
  const [rates, setRates] = useState<Rates>(FALLBACK_RATES)
  useEffect(() => {
    cache ??= fetch('/fx-rates').then((r) => (r.ok ? r.json() : FALLBACK_RATES)).catch(() => FALLBACK_RATES)
    let live = true
    cache.then((r: Rates) => { if (live && r?.perEur?.USD) setRates(r) })
    return () => { live = false }
  }, [])
  return rates
}

const REGION: Record<string, CurrencyCode> = { GB: 'GBP', US: 'USD', CA: 'CAD', AU: 'AUD', NZ: 'NZD', CH: 'CHF', SE: 'SEK', NO: 'NOK', DK: 'DKK', PL: 'PLN', JP: 'JPY', SG: 'SGD', IN: 'INR', ZA: 'ZAR', IE: 'EUR', DE: 'EUR', FR: 'EUR', ES: 'EUR', IT: 'EUR', NL: 'EUR', BE: 'EUR', AT: 'EUR', PT: 'EUR', FI: 'EUR', GR: 'EUR', LU: 'EUR', SK: 'EUR', SI: 'EUR', EE: 'EUR', LV: 'EUR', LT: 'EUR', HR: 'EUR', CY: 'EUR', MT: 'EUR' }

/** Best guess at the visitor's currency from the browser language (e.g. en-GB → GBP). */
export function guessCurrency(): CurrencyCode {
  if (typeof navigator === 'undefined') return 'USD'
  for (const lang of navigator.languages ?? [navigator.language]) {
    const region = lang.split('-')[1]?.toUpperCase()
    if (region && REGION[region]) return REGION[region]
  }
  return 'USD'
}

export { CURRENCIES }
