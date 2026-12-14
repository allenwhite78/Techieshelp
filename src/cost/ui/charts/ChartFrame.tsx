'use client'
import { useId, useState, type ReactNode } from 'react'

/**
 * Every Cost Explorer chart: a title that says what it shows, a plain-text summary for everyone (and screen
 * readers), and a "View as table" switch (quality bar §4).
 */
export default function ChartFrame({ title, summary, table, actions, children }: { title: string; summary: ReactNode; table: ReactNode; actions?: ReactNode; children: ReactNode }) {
  const [asTable, setAsTable] = useState(false)
  const id = useId()
  return (
    <section className="ce-card ce-chart" aria-labelledby={`${id}-h`}>
      <div className="ce-card-head">
        <h2 id={`${id}-h`}>{title}</h2>
        <div className="ce-chart-actions">
          {actions}
          <button type="button" className="btn ghost sm" aria-pressed={asTable} onClick={() => setAsTable(!asTable)}>{asTable ? 'View as chart' : 'View as table'}</button>
        </div>
      </div>
      <div className="ce-chart-summary">{summary}</div>
      {asTable ? <div className="ce-table-wrap" tabIndex={0} role="region" aria-label={`${title}: table`}>{table}</div> : children}
    </section>
  )
}

/** A small tooltip positioned inside a chart's box. */
export function Tip({ x, y, width, children }: { x: number; y: number; width: number; children: ReactNode }) {
  const left = Math.min(Math.max(x + 12, 0), Math.max(width - 220, 0))
  return <div className="ce-tip" role="status" style={{ left, top: Math.max(y - 10, 0) }}>{children}</div>
}
