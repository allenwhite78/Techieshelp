import type { PatchRelease } from './types'

/** Small server-rendered pieces shared by the hub and the month pages. */

export function StatTiles({ stats }: { stats: PatchRelease['stats'] }) {
  const tiles = [
    { label: 'Fixes', value: stats.total },
    { label: 'Critical', value: stats.critical, tone: stats.critical ? 'warn' : '' },
    { label: 'Exploited', value: stats.exploited, tone: stats.exploited ? 'bad' : '' },
    { label: 'Publicly disclosed', value: stats.disclosed, tone: stats.disclosed ? 'warn' : '' },
  ]
  return (
    <div className="stats pt-stats">
      {tiles.map((t) => (
        <div key={t.label} className={t.tone ? `pt-${t.tone}` : undefined}>
          <b>{t.value.toLocaleString('en-GB')}</b>
          <span>{t.label}</span>
        </div>
      ))}
    </div>
  )
}

/** A labelled horizontal bar list: readable as a list without CSS, a small chart with it. */
export function BarList({ title, items }: { title: string; items: { label: string; count: number }[] }) {
  const max = Math.max(1, ...items.map((i) => i.count))
  return (
    <figure className="pt-bars">
      <figcaption>{title}</figcaption>
      <ul>
        {items.slice(0, 8).map((i) => (
          <li key={i.label}>
            <span className="pt-bar-label">{i.label}</span>
            <span className="pt-bar" aria-hidden="true">
              <span style={{ width: `${Math.max(2, Math.round((i.count / max) * 100))}%` }} />
            </span>
            <span className="pt-bar-n">{i.count.toLocaleString('en-GB')}</span>
          </li>
        ))}
      </ul>
    </figure>
  )
}

export function SevChip({ s }: { s: string | null }) {
  if (!s) return <span className="muted">—</span>
  return <span className={`chip pt-sev pt-sev-${s.toLowerCase()}`}>{s}</span>
}

export function StatusChip({ status }: { status: string }) {
  const tone = /^resolved/i.test(status) ? 'ok' : /mitigated/i.test(status) ? 'warn' : /confirmed|investigating/i.test(status) ? 'bad' : ''
  return <span className={`chip pt-status${tone ? ` pt-${tone}` : ''}`}>{status}</span>
}
