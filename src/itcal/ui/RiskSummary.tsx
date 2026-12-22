'use client'

import type { ItEvent, ProductInfo } from '../model'
import { displayDate, eventTitle, type Risk } from '../logic'

/**
 * Risk horizon summary (handoff §6.4): for the active stack, how many versions are already out of support, end
 * within 90 days and within a year under the reader's chosen deadline, and a small chart of exposure over the
 * next three years. Recalculated live. The chart has a text summary; colour is never the only signal.
 */
export default function RiskSummary({ risk, products, onSelect }: { risk: Risk; products: Map<string, ProductInfo>; onSelect: (e: ItEvent) => void }) {
  if (!risk.total && !risk.unknown.length) return null
  const max = Math.max(1, ...risk.exposure.map((q) => q.count))
  const card = (label: string, list: Risk['ended'], tone: string) => (
    <div className={`ic-risk-card ${tone}`}>
      <strong className="ic-risk-n">{list.length}</strong>
      <span>{label}</span>
      {list.length > 0 && <ul>{list.slice(0, 3).map(({ e }) => <li key={e.id}><button type="button" className="linkish" onClick={() => onSelect(e)}>{eventTitle(e, products)}</button> <span className="muted small">{displayDate(e)}</span></li>)}{list.length > 3 && <li className="muted small">and {list.length - 3} more</li>}</ul>}
    </div>
  )
  const last = risk.exposure[risk.exposure.length - 1]
  return (
    <section className="ic-risk" aria-label="Risk horizon for your stack">
      {card('out of support now', risk.ended, 'ended')}
      {card('end within 90 days', risk.within90, 'soon')}
      {card('end within a year', risk.withinYear, 'year')}
      <figure className="ic-risk-chart">
        <svg viewBox={`0 0 ${risk.exposure.length * 22} 60`} role="img" aria-label={`Versions past their deadline by quarter: ${risk.exposure.map((q) => `${q.label} ${q.count}`).join(', ')}`}>
          {risk.exposure.map((q, i) => {
            const h = (q.count / max) * 46
            return <g key={q.label}><rect x={i * 22 + 3} y={50 - h} width={16} height={Math.max(h, 1)} rx={2} className={q.count ? 'bar' : 'bar zero'} /><title>{`${q.label}: ${q.count} of ${risk.total}`}</title></g>
          })}
          <text x="0" y="59" className="axis">{risk.exposure[0]?.label}</text>
          <text x={risk.exposure.length * 22} y="59" textAnchor="end" className="axis">{last?.label}</text>
        </svg>
        <figcaption className="muted small">{!risk.total ? 'Nothing in this stack has an end date yet.' : <>By {last?.label}, {last?.count ?? 0} of {risk.total} version{risk.total === 1 ? '' : 's'} in this stack will be past the deadline you chose{risk.unknown.length ? `; ${risk.unknown.length} ${risk.unknown.length === 1 ? 'has' : 'have'} no end date yet` : ''}.</>}</figcaption>
      </figure>
    </section>
  )
}
