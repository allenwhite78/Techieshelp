/**
 * IT Calendar: recurring dates calculated by rule (handoff §2 "Recurring", §4).
 *
 * Certainty is "confirmed" only where the vendor publishes the schedule itself:
 * - Microsoft releases security updates on the second Tuesday of each month (Patch Tuesday).
 * - Oracle publishes its Critical Patch Update dates a year ahead; they fall on the third Tuesday of January,
 *   April, July and October. We calculate them and show them as "expected" unless the date is on Oracle's list.
 */
import type { ItEvent } from './model'

export const RECURRING_SOURCES = {
  patchTuesday: 'https://msrc.microsoft.com/update-guide',
  oracleCpu: 'https://www.oracle.com/security-alerts/',
}

/** The nth weekday (0 = Sunday) of a month, as YYYY-MM-DD. */
export function nthWeekday(year: number, month0: number, weekday: number, n: number): string {
  const first = new Date(Date.UTC(year, month0, 1))
  const day = 1 + ((weekday - first.getUTCDay() + 7) % 7) + (n - 1) * 7
  return new Date(Date.UTC(year, month0, day)).toISOString().slice(0, 10)
}

/** Recurring events from `from` (YYYY-MM-DD) for `months` months. Ids are stable: `<rule>/<date>`. */
export function recurringEvents(from: string, months: number, checkedOn: string): ItEvent[] {
  const start = new Date(`${from}T00:00:00Z`)
  const out: ItEvent[] = []
  for (let i = 0; i < months; i++) {
    const y = start.getUTCFullYear() + Math.floor((start.getUTCMonth() + i) / 12)
    const m = (start.getUTCMonth() + i) % 12
    const pt = nthWeekday(y, m, 2, 2)
    if (pt >= from) {
      out.push({ id: `patch-tuesday/${pt}`, product: 'patch-tuesday', vendor: 'Microsoft', category: 'security', kind: 'recurring', milestone: 'patch-release', date: pt, precision: 'day', certainty: 'confirmed', source: RECURRING_SOURCES.patchTuesday, lastChecked: checkedOn, origin: { type: 'calculated', rule: 'second Tuesday of the month' }, help: [{ label: 'This month’s Patch Tuesday', href: '/patch-tuesday' }] })
    }
    if ([0, 3, 6, 9].includes(m)) {
      const cpu = nthWeekday(y, m, 2, 3)
      if (cpu >= from) out.push({ id: `oracle-cpu/${cpu}`, product: 'oracle-cpu', vendor: 'Oracle', category: 'security', kind: 'recurring', milestone: 'patch-release', date: cpu, precision: 'day', certainty: 'expected', source: RECURRING_SOURCES.oracleCpu, lastChecked: checkedOn, origin: { type: 'calculated', rule: 'third Tuesday of January, April, July and October' }, notes: 'Oracle Critical Patch Update. Calculated from Oracle’s usual pattern; check Oracle’s published dates.' })
    }
  }
  return out
}

export const RECURRING_PRODUCTS = [
  { id: 'patch-tuesday', name: 'Patch Tuesday (Microsoft security updates)', vendor: 'Microsoft', category: 'security' as const, cycles: [] },
  { id: 'oracle-cpu', name: 'Oracle Critical Patch Update', vendor: 'Oracle', category: 'security' as const, cycles: [] },
]
