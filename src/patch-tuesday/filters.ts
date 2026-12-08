/** CVE table filter state, shared by the page, the client table and the CSV route. Client-safe (no data). */

/** Filter state for the CVE table, shared by the page (server render), the client controls and the CSV route. */
export type CveFilter = { family: string; severity: string; impact: string; flag: string; q: string; sort: string }
export const FILTER_DEFAULTS: CveFilter = { family: '', severity: '', impact: '', flag: '', q: '', sort: 'priority' }
export const FLAG_OPTIONS = [
  { value: 'exploited', label: 'Exploited' },
  { value: 'disclosed', label: 'Publicly disclosed' },
  { value: 'kev', label: 'In CISA KEV' },
  { value: 'more-likely', label: 'Exploitation more likely' },
  { value: 'no-action', label: 'No action needed (cloud)' },
] as const
export const SORT_OPTIONS = [
  { value: 'priority', label: 'Priority' },
  { value: 'cvss', label: 'CVSS (high first)' },
  { value: 'id', label: 'CVE ID' },
] as const
