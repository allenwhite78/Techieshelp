'use client'
import { useMemo, useState } from 'react'
import { useUrlState, type Query } from '@/apps/kit/url-state'
import { FILTER_DEFAULTS, FLAG_OPTIONS, SORT_OPTIONS, type CveFilter } from './filters'

type Opt = { value: string; label: string }

/**
 * One CVE as compact tuple, so the page ships the data once (as props) instead of a server-rendered React
 * tree plus its hydration payload. Months now carry 1,000+ CVEs.
 * [id, title, family label, families (space-separated ids), severity, impact, cvss, flags, kbs, KEV due, priority rank, MSRC url]
 */
export type Row = [string, string, string, string, string, string, number | null, string, string, string, number, string]

/** Rows drawn on first load (and in the server HTML). The rest appear with "Show all". */
const FIRST = 300

export default function CveTable({ slug, query, rows, families, severities, impacts }: { slug: string; query: Query; rows: Row[]; families: Opt[]; severities: Opt[]; impacts: Opt[] }) {
  const [s, set] = useUrlState<CveFilter>(FILTER_DEFAULTS, query)
  const [all, setAll] = useState(false)

  const shown = useMemo(() => {
    const q = s.q.trim().toLowerCase()
    const out = rows.filter(([id, title, , fams, sev, impact, , flags, kbs]) => {
      if (s.family && !fams.split(' ').includes(s.family)) return false
      if (s.severity && sev !== s.severity) return false
      if (s.impact && impact !== s.impact) return false
      if (s.flag && !flags.split(' ').includes(s.flag)) return false
      if (q && !`${id} ${title} ${kbs}`.toLowerCase().includes(q)) return false
      return true
    })
    const num = (id: string) => Number(id.split('-')[2])
    if (s.sort === 'cvss') out.sort((a, b) => (b[6] ?? 0) - (a[6] ?? 0) || num(a[0]) - num(b[0]))
    else if (s.sort === 'id') out.sort((a, b) => Number(a[0].split('-')[1]) - Number(b[0].split('-')[1]) || num(a[0]) - num(b[0]))
    else out.sort((a, b) => a[10] - b[10])
    return out
  }, [rows, s])

  const csv = useMemo(() => {
    const q = new URLSearchParams()
    for (const [k, v] of Object.entries(s)) if (v && k !== 'sort') q.set(k, String(v))
    const qs = q.toString()
    return `/patch-tuesday/${slug}.csv${qs ? `?${qs}` : ''}`
  }, [s, slug])

  const visible = all ? shown : shown.slice(0, FIRST)
  const select = (label: string, key: keyof CveFilter, opts: readonly Opt[], anyLabel = 'All') => (
    <label className="pt-filter">
      <span>{label}</span>
      <select value={s[key]} onChange={(e) => set({ [key]: e.target.value } as Partial<CveFilter>)}>
        {anyLabel && <option value="">{anyLabel}</option>}
        {opts.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  )

  return (
    <>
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
      <p className="muted" aria-live="polite">
        {shown.length === rows.length ? `${rows.length.toLocaleString('en-GB')} CVEs` : `${shown.length.toLocaleString('en-GB')} of ${rows.length.toLocaleString('en-GB')} CVEs`}
        {visible.length < shown.length ? `, showing the first ${visible.length.toLocaleString('en-GB')}` : ''}
      </p>
      <div className="table-wrap pt-cves" tabIndex={0} role="region" aria-label="CVE table">
        <table className="pt-table">
          <thead>
            <tr>
              <th scope="col">CVE</th>
              <th scope="col">Title</th>
              <th scope="col">Product</th>
              <th scope="col">Severity</th>
              <th scope="col">Impact</th>
              <th scope="col">CVSS</th>
              <th scope="col">Exploited</th>
              <th scope="col">Disclosed</th>
              <th scope="col">KEV</th>
              <th scope="col">KB</th>
            </tr>
          </thead>
          <tbody>
            {visible.map(([id, title, fam, , sev, impact, cvss, flags, kbs, kev, , url]) => {
              const f = flags.split(' ')
              return (
                <tr key={id} className={f.includes('exploited') || f.includes('kev') ? 'pt-hot' : undefined}>
                  <td className="mono">
                    <a href={url} rel="noopener" target="_blank">
                      {id}
                    </a>
                  </td>
                  <td>{title}</td>
                  <td>{fam}</td>
                  <td>{sev ? <span className={`chip pt-sev pt-sev-${sev.toLowerCase()}`}>{sev}</span> : '—'}</td>
                  <td>{impact || '—'}</td>
                  <td className="mono">{cvss ?? '—'}</td>
                  <td>{f.includes('exploited') ? 'Yes' : 'No'}</td>
                  <td>{f.includes('disclosed') ? 'Yes' : 'No'}</td>
                  <td>{f.includes('kev') ? `Yes${kev ? ` (due ${kev})` : ''}` : 'No'}</td>
                  <td className="mono">{f.includes('no-action') ? <span className="muted">No action</span> : kbs || '—'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {visible.length < shown.length && (
        <p>
          <button type="button" className="btn ghost sm" onClick={() => setAll(true)}>
            Show all {shown.length.toLocaleString('en-GB')} CVEs
          </button>
        </p>
      )}
    </>
  )
}
