import type { TrendRow } from './trends'

type Key = 'total' | 'critical' | 'exploited'

/**
 * One measure per month as a server-rendered SVG bar chart: one hue, thin bars with rounded data ends,
 * a recessive baseline, the latest value labelled, and a native tooltip per month (hit area is the whole column).
 * The figure has a text summary for screen readers; the table under the charts holds every number.
 */
export default function TrendChart({ rows, k, title, unit }: { rows: TrendRow[]; k: Key; title: string; unit: string }) {
  if (!rows.length) return null
  const W = 720
  const H = 200
  const top = 26
  const bottom = 36
  const plotH = H - top - bottom
  const max = Math.max(1, ...rows.map((r) => r[k]))
  const col = W / rows.length
  const barW = Math.min(36, Math.max(10, col - 14))
  const last = rows[rows.length - 1]!
  const peak = rows.reduce((m, r) => (r[k] > m[k] ? r : m), rows[0]!)
  const summary = `${title}: ${rows.length} month${rows.length === 1 ? '' : 's'} from ${rows[0]!.label} to ${last.label}. Latest ${last[k]} ${unit}; highest ${peak[k]} in ${peak.label}.`
  const bar = (x: number, y: number, w: number, h: number) => {
    if (h <= 0) return ''
    const r = Math.min(4, w / 2, h)
    return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`
  }
  return (
    <figure className="pt-trend">
      <figcaption>{title}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={summary}>
        <line x1="0" x2={W} y1={top + plotH} y2={top + plotH} className="pt-trend-base" />
        {rows.map((r, i) => {
          const h = Math.round((r[k] / max) * plotH)
          const x = i * col + (col - barW) / 2
          const y = top + plotH - h
          const isLast = i === rows.length - 1
          return (
            <g key={r.slug} className={['pt-trend-col', isLast && 'last', rows.length > 6 && (rows.length - 1 - i) % 2 === 1 && 'alt'].filter(Boolean).join(' ')}>
              <title>{`${r.label}: ${r[k].toLocaleString('en-GB')} ${unit}`}</title>
              <rect x={i * col} y={0} width={col} height={H} className="pt-trend-hit" />
              <path d={bar(x, y, barW, Math.max(h, r[k] > 0 ? 2 : 0))} className="pt-trend-bar" />
              {(isLast || r === peak) && (
                <text x={x + barW / 2} y={y - 7} textAnchor="middle" className="pt-trend-val">
                  {r[k].toLocaleString('en-GB')}
                </text>
              )}
              <text x={i * col + col / 2} y={H - 6} textAnchor="middle" className="pt-trend-x">
                {r.short}
              </text>
            </g>
          )
        })}
      </svg>
    </figure>
  )
}

/** Every number behind the charts, for screen readers and anyone who prefers a table. */
export function TrendTable({ rows, caption }: { rows: TrendRow[]; caption: string }) {
  return (
    <div className="table-wrap">
      <table className="result pt-trend-table">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            <th scope="col">Month</th>
            <th scope="col">Fixes</th>
            <th scope="col">Critical</th>
            <th scope="col">Exploited</th>
            <th scope="col">Publicly disclosed</th>
            <th scope="col">In CISA KEV</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.slug}>
              <th scope="row">
                <a href={`/patch-tuesday/${r.slug}`}>{r.label}</a>
              </th>
              <td>{r.total.toLocaleString('en-GB')}</td>
              <td>{r.critical}</td>
              <td>{r.exploited}</td>
              <td>{r.disclosed}</td>
              <td>{r.kev}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
