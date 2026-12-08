'use client'
import { useEffect, useMemo } from 'react'
import { useUrlState, type Query } from '@/apps/kit/url-state'
import { FILTER_DEFAULTS, FLAG_OPTIONS, SORT_OPTIONS, type CveFilter } from './view'

type Opt = { value: string; label: string }

/**
 * Filters and sorts the server-rendered CVE table in place (rows carry data-* attributes), so the table is
 * in the HTML for search engines and screen readers, and the browser never downloads the data twice.
 * State is in the URL (?family=…&severity=…) so a filtered view can be shared; the CSV link follows it.
 */
export default function CveFilters({ slug, query, families, severities, impacts, total }: { slug: string; query: Query; families: Opt[]; severities: Opt[]; impacts: Opt[]; total: number }) {
  const [s, set] = useUrlState<CveFilter>(FILTER_DEFAULTS, query)

  const csv = useMemo(() => {
    const q = new URLSearchParams()
    for (const [k, v] of Object.entries(s)) if (v && k !== 'sort' && v !== FILTER_DEFAULTS[k as keyof CveFilter]) q.set(k, String(v))
    const qs = q.toString()
    return `/patch-tuesday/${slug}.csv${qs ? `?${qs}` : ''}`
  }, [s, slug])

  useEffect(() => {
    const body = document.getElementById('cve-rows')
    if (!body) return
    const rows = [...body.querySelectorAll<HTMLTableRowElement>('tr[data-cve]')]
    const q = s.q.trim().toLowerCase()
    let shown = 0
    for (const tr of rows) {
      const d = tr.dataset
      const ok =
        (!s.family || (d.families ?? '').split(' ').includes(s.family)) &&
        (!s.severity || d.severity === s.severity) &&
        (!s.impact || d.impact === s.impact) &&
        (!s.flag || (d.flags ?? '').split(' ').includes(s.flag)) &&
        (!q || (d.search ?? '').includes(q))
      tr.hidden = !ok
      if (ok) shown++
    }
    const key = (tr: HTMLTableRowElement) => (s.sort === 'cvss' ? -Number(tr.dataset.cvss ?? 0) : s.sort === 'id' ? Number(tr.dataset.order ?? 0) : Number(tr.dataset.priority ?? 0))
    const sorted = [...rows].sort((a, b) => key(a) - key(b) || Number(a.dataset.order) - Number(b.dataset.order))
    if (sorted.some((tr, i) => tr !== rows[i])) body.append(...sorted)
    const count = document.getElementById('cve-count')
    if (count) count.textContent = shown === total ? `${total.toLocaleString('en-GB')} CVEs` : `${shown.toLocaleString('en-GB')} of ${total.toLocaleString('en-GB')} CVEs`
  }, [s, total])

  const select = (label: string, key: keyof CveFilter, opts: readonly Opt[], all = 'All') => (
    <label className="pt-filter">
      <span>{label}</span>
      <select value={s[key]} onChange={(e) => set({ [key]: e.target.value } as Partial<CveFilter>)}>
        {all && <option value="">{all}</option>}
        {opts.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  )

  return (
    <div className="pt-filters" role="search" aria-label="Filter the CVE table">
      {select('Product', 'family', families)}
      {select('Severity', 'severity', severities)}
      {select('Impact', 'impact', impacts)}
      {select('Show only', 'flag', FLAG_OPTIONS, 'Everything')}
      <label className="pt-filter">
        <span>Search</span>
        <input type="search" value={s.q} placeholder="CVE, title or KB" onChange={(e) => set({ q: e.target.value })} />
      </label>
      {select('Sort by', 'sort', SORT_OPTIONS, '')}
      <a className="btn ghost sm" href={csv} download>
        Download CSV
      </a>
    </div>
  )
}
