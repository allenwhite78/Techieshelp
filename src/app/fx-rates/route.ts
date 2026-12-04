import { NextResponse } from 'next/server'
import { FALLBACK_RATES, parseEcbXml } from '@/lib/currency'

// Public reference data only: no visitor input is sent anywhere (APP_PRINCIPLES 1.1).
export const revalidate = 43200 // 12 hours

export async function GET() {
  let rates = FALLBACK_RATES
  try {
    const res = await fetch('https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml', { next: { revalidate: 43200 }, signal: AbortSignal.timeout(5000) })
    if (res.ok) rates = parseEcbXml(await res.text()) ?? FALLBACK_RATES
  } catch {
    // keep the built-in rates
  }
  return NextResponse.json(rates, { headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=43200' } })
}
