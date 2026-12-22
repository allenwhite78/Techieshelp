'use client'
/**
 * Engagement → Site stats → Dashboard (claude/proposal-site-stats.md §5). Reads /api/site-stats/dashboard, which
 * only reads the daily and monthly totals. Each chart has a plain summary and a "View as table" switch (the Cost
 * Explorer's ChartFrame). Visitors are counted per day, so totals over a range are daily visitors added up.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import ChartFrame, { Tip } from '@/cost/ui/charts/ChartFrame'
import { OTHER } from '@/stats/config'
import { change, PAGE_TYPE_LABEL, PAGE_TYPES, presetRange, REF_GROUP_LABEL, type Dashboard, type PageType, type Preset, type RefGroup } from '@/stats/dashboard'
import { LANDING_SOURCE_LABEL, LANDING_SOURCES, type LandingSource } from '@/stats/sources'
import './site-stats.css'

const nf = (n: number) => n.toLocaleString('en-GB')
const today = () => new Date().toISOString().slice(0, 10)
const label = (at: string, grain: Dashboard['grain']) => new Date(`${at}T00:00:00Z`).toLocaleDateString('en-GB', grain === 'month' ? { month: 'short', year: 'numeric', timeZone: 'UTC' } : { day: 'numeric', month: 'short', timeZone: 'UTC' })
const PRESETS: [Exclude<Preset, 'custom'>, string][] = [['7d', '7 days'], ['30d', '30 days'], ['90d', '90 days'], ['12m', '12 months']]
const EVENT_LABEL = (e: string) => e.replace(/_/g, ' ')

/* ---------- Charts ---------- */

const W = 1100, H = 300, PAD = { l: 64, r: 16, t: 14, b: 30 }

function Trend({ d, metric }: { d: Dashboard; metric: 'views' | 'visitors' }) {
  const [hover, setHover] = useState<number | null>(null)
  const [width, setWidth] = useState(W)
  const box = useRef<SVGSVGElement>(null)
  const prevKey = metric === 'views' ? 'previousViews' : 'previousVisitors'
  const pts = d.series
  const top = Math.max(1, ...pts.map((p) => Math.max(p[metric], p[prevKey])))
  const mag = 10 ** Math.floor(Math.log10(top / 4)), step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s * 4 >= top) ?? mag * 10
  const max = Math.max(1, Math.ceil(step * 4))
  const x = (i: number) => PAD.l + (pts.length < 2 ? 0.5 : i / (pts.length - 1)) * (W - PAD.l - PAD.r)
  const y = (v: number) => PAD.t + (1 - v / max) * (H - PAD.t - PAD.b)
  const path = (f: (p: Dashboard['series'][number]) => number) => pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(f(p)).toFixed(1)}`).join('')
  const ticks = [0, 1, 2, 3, 4].map((t) => Math.round(step * t))
  const every = Math.max(1, Math.ceil(pts.length / 8))
  const move = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = box.current!.getBoundingClientRect()
    setWidth(r.width)
    const px = ((e.clientX - r.left) / r.width) * W
    const i = Math.round(((px - PAD.l) / (W - PAD.l - PAD.r)) * (pts.length - 1))
    setHover(i >= 0 && i < pts.length ? i : null)
  }
  const h = hover !== null ? pts[hover] : null
  const name = metric === 'views' ? 'Page views' : 'Visitors'
  const total = metric === 'views' ? d.totals.views : d.totals.visitors, before = metric === 'views' ? d.totals.previousViews : d.totals.previousVisitors
  return (
    <ChartFrame
      title={`${name} per ${d.grain}`}
      summary={<p>{nf(total)} {metric === 'views' ? 'page views' : 'visitors (each day’s visitors, added up)'} from {d.range.from} to {d.range.to}: {change(total, before)} on the {nf(before)} in the same number of days before. The dashed line is that earlier period.</p>}
      table={<table className="ce-table"><thead><tr><th scope="col">{d.grain === 'month' ? 'Month' : 'Day'}</th><th scope="col" className="num">{name}</th><th scope="col" className="num">Period before</th></tr></thead><tbody>{pts.map((p) => <tr key={p.at}><th scope="row">{label(p.at, d.grain)}</th><td className="num">{nf(p[metric])}</td><td className="num">{nf(p[prevKey])}</td></tr>)}</tbody></table>}
    >
      <div className="ss-plot">
        <svg ref={box} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${name} per ${d.grain}, with the period before as a dashed line`} onPointerMove={move} onPointerLeave={() => setHover(null)}>
          {ticks.map((t) => <g key={t}><line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} className="ss-grid" /><text x={PAD.l - 8} y={y(t) + 4} textAnchor="end" className="ss-axis">{nf(t)}</text></g>)}
          {pts.map((p, i) => (i % every === 0 ? <text key={p.at} x={x(i)} y={H - 8} textAnchor="middle" className="ss-axis">{label(p.at, d.grain)}</text> : null))}
          <path d={path((p) => p[prevKey])} className="ss-line-prev" />
          <path d={path((p) => p[metric])} className="ss-line" />
          {h && hover !== null && <><line x1={x(hover)} x2={x(hover)} y1={PAD.t} y2={H - PAD.b} className="ss-cross" /><circle cx={x(hover)} cy={y(h[metric])} r={4} className="ss-dot" /></>}
        </svg>
        {h && hover !== null && <Tip x={(x(hover) / W) * width} y={(y(h[metric]) / W) * width} width={width}><b>{label(h.at, d.grain)}</b><br />{name}: {nf(h[metric])}<br />Period before: {nf(h[prevKey])}</Tip>}
      </div>
    </ChartFrame>
  )
}

/** A ranked list with a bar per row (bars scaled to the largest value). */
function Bars({ title, rows, summary, unit = 'views', empty }: { title: string; rows: { key: string; label: React.ReactNode; value: number; note?: React.ReactNode }[]; summary: React.ReactNode; unit?: string; empty: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value))
  const table = <table className="ce-table"><thead><tr><th scope="col">{title}</th><th scope="col" className="num">{unit}</th></tr></thead><tbody>{rows.map((r) => <tr key={r.key}><th scope="row">{r.label}</th><td className="num">{nf(r.value)}</td></tr>)}</tbody></table>
  return (
    <ChartFrame title={title} summary={summary} table={table}>
      {rows.length ? (
        <ul className="ss-bars">
          {rows.map((r) => (
            <li key={r.key}>
              <span className="ss-bar-label">{r.label}</span>
              <span className="ss-bar-track" aria-hidden><span className="ss-bar" style={{ width: `${Math.max(1, (r.value / max) * 100)}%` }} /></span>
              <span className="ss-bar-value">{nf(r.value)}{r.note ? <span className="ss-note"> {r.note}</span> : null}</span>
            </li>
          ))}
        </ul>
      ) : <p className="ss-muted">{empty}</p>}
    </ChartFrame>
  )
}

/* ---------- The dashboard ---------- */

export function SiteStatsDashboard() {
  const [preset, setPreset] = useState<Preset>('30d')
  const [custom, setCustom] = useState(() => presetRange('30d', today()))
  const range = useMemo(() => (preset === 'custom' ? custom : presetRange(preset, today())), [preset, custom])
  const [d, setD] = useState<Dashboard | null>(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [metric, setMetric] = useState<'views' | 'visitors'>('views')
  const [type, setType] = useState<PageType | 'all'>('all')
  const [group, setGroup] = useState<RefGroup | 'all'>('all')

  const [source, setSource] = useState<LandingSource | 'all'>('all')

  const load = useCallback(async () => {
    if (!range.from || !range.to || range.from > range.to) { setErr('Choose a start date on or before the end date.'); return }
    setBusy(true)
    try {
      const r = await fetch(`/api/site-stats/dashboard?from=${range.from}&to=${range.to}`, { credentials: 'same-origin' })
      const j = await r.json()
      if (!r.ok) throw new Error(j.error ?? `HTTP ${r.status}`)
      setD(j as Dashboard); setErr('')
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Couldn’t load the dashboard.')
    } finally { setBusy(false) }
  }, [range])
  useEffect(() => { void load() }, [load])

  const pages = d ? (type === 'all' ? d.pages : d.pages.filter((p) => p.type === type)).slice(0, 25) : []
  const refs = d ? (group === 'all' ? d.referrers : d.referrers.filter((r) => r.group === group)).slice(0, 20) : []
  const studioEvents = d ? d.events.filter((e) => e.type === 'tools' || e.type === 'studios').flatMap((e) => e.events.map((x) => ({ path: e.path, ...x }))).sort((a, b) => b.count - a.count).slice(0, 40) : []
  const landings = d ? (source === 'all' ? d.landings : d.landings.filter((l) => l.source === source)).slice(0, 25) : []

  return (
    <div className="ss-dash">
      <div className="ss-toolbar" role="group" aria-label="Date range">
        {PRESETS.map(([k, l]) => <button key={k} type="button" className={`ss-btn${preset === k ? ' on' : ''}`} aria-pressed={preset === k} onClick={() => setPreset(k)}>{l}</button>)}
        <button type="button" className={`ss-btn${preset === 'custom' ? ' on' : ''}`} aria-pressed={preset === 'custom'} onClick={() => setPreset('custom')}>Custom</button>
        {preset === 'custom' && <>
          <label>From <input type="date" value={custom.from} onChange={(e) => setCustom({ ...custom, from: e.target.value })} /></label>
          <label>To <input type="date" value={custom.to} onChange={(e) => setCustom({ ...custom, to: e.target.value })} /></label>
        </>}
        <span className="ss-muted" aria-live="polite">{busy ? 'Loading…' : d ? `${d.range.from} to ${d.range.to}` : ''}</span>
      </div>
      {err && <p role="alert" className="ss-alert">{err}</p>}
      {d && <>
        {d.monthlyOnly && <p className="ss-info">Part of this range only has monthly totals (older days are rolled up after the retention period), so whole months are counted for it.</p>}
        <div className="ss-tiles">
          <div className="ss-tile"><span>Page views</span><b>{nf(d.totals.views)}</b><small>{change(d.totals.views, d.totals.previousViews)} on the period before</small></div>
          <div className="ss-tile"><span>Visitors</span><b>{nf(d.totals.visitors)}</b><small>{change(d.totals.visitors, d.totals.previousVisitors)}; each day’s visitors, added up</small></div>
          <div className="ss-tile"><span>From AI assistants</span><b>{nf(d.referrerGroups.find((g) => g.group === 'ai')?.views ?? 0)}</b><small>page views with an AI assistant as referrer</small></div>
          <div className="ss-tile"><span>Pages not found</span><b>{nf(d.notFound.reduce((n, x) => n + x.views, 0))}</b><small>404 views</small></div>
        </div>

        <div className="ss-toolbar" role="group" aria-label="Chart shows">
          <button type="button" className={`ss-btn${metric === 'views' ? ' on' : ''}`} aria-pressed={metric === 'views'} onClick={() => setMetric('views')}>Page views</button>
          <button type="button" className={`ss-btn${metric === 'visitors' ? ' on' : ''}`} aria-pressed={metric === 'visitors'} onClick={() => setMetric('visitors')}>Visitors</button>
        </div>
        <Trend d={d} metric={metric} />

        <Bars title="Page views by type of page" empty="No page views in this range." unit="Page views"
          rows={d.byType.map((t) => ({ key: t.type, label: PAGE_TYPE_LABEL[t.type], value: t.views }))}
          summary={<p>{d.byType[0] ? `${PAGE_TYPE_LABEL[d.byType[0].type]} had the most page views (${nf(d.byType[0].views)}).` : 'Nothing yet.'} Counted from the top {nf(d.pages.length)} pages.</p>} />

        <section className="ce-card">
          <div className="ce-card-head"><h2>Top pages</h2>
            <label className="ss-filter">Type <select value={type} onChange={(e) => setType(e.target.value as PageType | 'all')}><option value="all">All pages</option>{PAGE_TYPES.map((t) => <option key={t} value={t}>{PAGE_TYPE_LABEL[t]}</option>)}</select></label>
          </div>
          <div className="ce-table-wrap" tabIndex={0} role="region" aria-label="Top pages">
            <table className="ce-table">
              <thead><tr><th scope="col">Page</th><th scope="col">Type</th><th scope="col" className="num">Page views</th><th scope="col" className="num">Visitors</th><th scope="col" className="num">Change</th></tr></thead>
              <tbody>{pages.length ? pages.map((p) => <tr key={p.path}><th scope="row"><a href={p.path} target="_blank" rel="noreferrer">{p.path}</a></th><td>{PAGE_TYPE_LABEL[p.type]}</td><td className="num">{nf(p.views)}</td><td className="num">{nf(p.visitors)}</td><td className="num">{change(p.views, p.previousViews)}</td></tr>) : <tr><td colSpan={5}>No page views for this type in this range.</td></tr>}</tbody>
            </table>
          </div>
        </section>

        <div className="ss-grid2">
          <Bars title="Referrers" empty="No referrers in this range." unit="Page views"
            rows={refs.map((r) => ({ key: r.value, label: <>{r.value} <span className="ss-tag">{REF_GROUP_LABEL[r.group]}</span></>, value: r.views }))}
            summary={<>
              <p>{d.referrerGroups.map((g) => `${REF_GROUP_LABEL[g.group]}: ${nf(g.views)}`).join(' · ')}. Visits with no referrer (typed or bookmarked) aren’t listed.</p>
              <label className="ss-filter">Show <select value={group} onChange={(e) => setGroup(e.target.value as RefGroup | 'all')}><option value="all">All referrers</option>{(['ai', 'search', 'other'] as const).map((g) => <option key={g} value={g}>{REF_GROUP_LABEL[g]}</option>)}</select></label>
            </>} />
          <div>
            <Bars title="Devices" empty="No data." unit="Page views" rows={d.devices.map((x) => ({ key: x.value, label: x.value, value: x.views }))} summary={<p>{d.devices[0] ? `Most page views came from ${d.devices[0].value} devices.` : 'Nothing yet.'}</p>} />
            <Bars title="Browsers" empty="No data." unit="Page views" rows={d.browsers.slice(0, 8).map((x) => ({ key: x.value, label: x.value, value: x.views }))} summary={<p>{d.browsers[0] ? `${d.browsers[0].value} was the most used browser.` : 'Nothing yet.'}</p>} />
          </div>
        </div>

        <section className="ce-card">
          <div className="ce-card-head"><h2>Where visitors from search and AI land</h2>
            <label className="ss-filter">From <select value={source} onChange={(e) => setSource(e.target.value as LandingSource | 'all')}><option value="all">All sources</option>{LANDING_SOURCES.map((s) => <option key={s} value={s}>{LANDING_SOURCE_LABEL[s]}</option>)}</select></label>
          </div>
          <p>{d.landingTotals.map((t) => `${LANDING_SOURCE_LABEL[t.source]}: ${nf(t.views)}`).join(' · ')}.</p>
          <p className="ss-muted">The first page of each visit that came from another site. Visitors are each day’s visitors, added up. What people searched for isn’t passed on, so it isn’t here: use Search Console for that.</p>
          <div className="ce-table-wrap" tabIndex={0} role="region" aria-label="Landing pages by source">
            <table className="ce-table">
              <thead><tr><th scope="col">Landing page</th><th scope="col">From</th><th scope="col" className="num">Landings</th><th scope="col" className="num">Visitors (daily)</th></tr></thead>
              <tbody>{landings.length ? landings.map((l) => <tr key={`${l.source} ${l.path}`}><th scope="row">{l.path === OTHER ? 'Other pages' : <a href={l.path} target="_blank" rel="noreferrer">{l.path}</a>}</th><td>{LANDING_SOURCE_LABEL[l.source]}</td><td className="num">{nf(l.views)}</td><td className="num">{nf(l.visitors)}</td></tr>) : <tr><td colSpan={4}>No landings from {source === 'all' ? 'other sites' : LANDING_SOURCE_LABEL[source]} in this range.</td></tr>}</tbody>
            </table>
          </div>
        </section>

        <section className="ce-card">
          <div className="ce-card-head"><h2>Tool and studio events</h2></div>
          <p className="ss-muted">The same event names the site sends to Google Analytics, counted per page. Visitors are each day’s visitors, added up.{d.eventVisitorsPartial ? ' Some events in this range were counted before visitors were, so their visitors are too low or blank.' : ''}</p>
          <div className="ce-table-wrap" tabIndex={0} role="region" aria-label="Tool and studio events">
            <table className="ce-table">
              <thead><tr><th scope="col">Page</th><th scope="col">Event</th><th scope="col" className="num">Times</th><th scope="col" className="num">Visitors (daily)</th></tr></thead>
              <tbody>{studioEvents.length ? studioEvents.map((e) => <tr key={`${e.path} ${e.event}`}><th scope="row">{e.path}</th><td>{EVENT_LABEL(e.event)}</td><td className="num">{nf(e.count)}</td><td className="num">{e.visitors === null ? '–' : nf(e.visitors)}</td></tr>) : <tr><td colSpan={4}>No events in this range.</td></tr>}</tbody>
            </table>
          </div>
          <h3>Return visits to studios</h3>
          <p className="ss-muted">Site stats can’t recognise anyone from one day to the next (the visitor hash resets every midnight), so return visits are counted from events that only happen when someone comes back to saved work.</p>
          <ul>{d.returns.map((r) => <li key={r.event}>{r.label}: <b>{nf(r.count)}</b></li>)}</ul>
        </section>

        <div className="ss-grid2">
          <section className="ce-card">
            <div className="ce-card-head"><h2>Pages not found (404)</h2></div>
            <div className="ce-table-wrap" tabIndex={0} role="region" aria-label="Pages not found">
              <table className="ce-table"><thead><tr><th scope="col">Path</th><th scope="col" className="num">Views</th></tr></thead>
                <tbody>{d.notFound.length ? d.notFound.slice(0, 20).map((x) => <tr key={x.value}><th scope="row">{x.value}</th><td className="num">{nf(x.views)}</td></tr>) : <tr><td colSpan={2}>None in this range.</td></tr>}</tbody></table>
            </div>
          </section>
          <section className="ce-card">
            <div className="ce-card-head"><h2>Legacy URL hits</h2></div>
            <p className="ss-muted">Old blog addresses, all time (from SEO → Legacy URL hits). Map busy ones in Redirects.</p>
            <div className="ce-table-wrap" tabIndex={0} role="region" aria-label="Legacy URL hits">
              <table className="ce-table"><thead><tr><th scope="col">Old path</th><th scope="col" className="num">Hits</th><th scope="col">Last seen</th></tr></thead>
                <tbody>{d.legacy.length ? d.legacy.map((x) => <tr key={x.path}><th scope="row">{x.path}</th><td className="num">{nf(x.hits)}</td><td>{x.lastSeen?.slice(0, 10) ?? '–'}</td></tr>) : <tr><td colSpan={3}>None recorded.</td></tr>}</tbody></table>
            </div>
          </section>
        </div>

        <p className="ss-muted">Size, retention, export and clearing are on the <b>Settings</b> tab.</p>
      </>}
    </div>
  )
}
