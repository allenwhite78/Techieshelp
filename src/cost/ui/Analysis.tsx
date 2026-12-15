'use client'
/**
 * Cost Explorer's views: the shared filter bar and saved views, and the tabs Overview (cost cockpit), What changed
 * (waterfall and summary), Spend map and Calendar (C2), then Teams, Tags, Commitments, Budgets and Unit costs (C3,
 * ./Business.tsx). Every view reads the same filtered `costs` table.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import type { SqlEngine } from '@/engines/sql/engine'
import { track } from '@/lib/track'
import { DIMENSION_LABEL, NO_FILTERS, whereFor, allDays, dailySeries, dayItems, filterOptions, movers, periodTotal, serviceDays, spendTree, tagKeys, tagValues, type CostFilters, type Day, type Dimension, type MapNode, type Mover } from '../analysis'
import { findAnomalies, forecastMonth, summarise, waterfall, type Anomaly, type Forecast, type Sensitivity } from '../insights'
import { compare, type PeriodTotal } from '../months'
import { comparePeriod, cryptoId, type CostProject, type SavedCostView } from '../project'
import { money as fmt, monthName, percent } from './format'
import HeatCalendar from './charts/HeatCalendar'
import SpendMap, { type Zoom } from './charts/SpendMap'
import TrendChart from './charts/TrendChart'
import Waterfall from './charts/Waterfall'
import { BudgetsView, CommitmentsView, TagsView, TeamsView, UnitCostsView } from './Business'
import SqlConsole, { download } from './SqlConsole'
import Boards from './Boards'
import { PINNABLE, WIDGETS, boardsOf, pin } from '../review'
import { CommandPalette, ShortcutHelp, useStudioKeys, type Command } from '@/studio/platform/CommandPalette'
import { csvName, monthlyReminderIcs, toCsv } from '../tools'
import { lit } from '@/engines/sql/engine'
import { COSTS_TABLE, COST_COLUMNS } from '../model'
import { PERIOD_EXPR } from '../months'
import { notesIn } from '../business'

export type Tab = 'overview' | 'boards' | 'changes' | 'map' | 'calendar' | 'teams' | 'tags' | 'commitments' | 'budgets' | 'units' | 'sql' | 'bills'
export const TABS: { id: Tab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'boards', label: 'Boards' },
  { id: 'changes', label: 'What changed' },
  { id: 'map', label: 'Spend map' },
  { id: 'calendar', label: 'Calendar' },
  { id: 'teams', label: 'Teams' },
  { id: 'tags', label: 'Tags' },
  { id: 'commitments', label: 'Commitments' },
  { id: 'budgets', label: 'Budgets' },
  { id: 'units', label: 'Unit costs' },
  { id: 'sql', label: 'SQL' },
  { id: 'bills', label: 'Bills' },
]
const BUSINESS_TABS = new Set<Tab>(['boards', 'teams', 'tags', 'commitments', 'budgets', 'units', 'sql'])

type Data = {
  currency: string
  currencies: number
  total: number
  compareTotal?: number
  current: Day[]
  previous: Day[]
  history: Day[]
  forecast: Forecast
  anomalies: Anomaly[]
  movers: Mover[]
  tree: MapNode[]
}

type Props = {
  engine: SqlEngine
  project: CostProject
  /** Switch views (keyboard shortcuts and the command palette). */
  onTab: (t: Tab) => void
  /** Load the sample project (command palette). */
  onSample?: () => void
  totals: PeriodTotal[]
  version: number
  tab: Tab
  onProject: (p: CostProject) => void
  undatedRows: number
}

export default function Analysis({ engine, project, totals, version, tab, onTab, onSample, onProject, undatedRows }: Props) {
  const periods = useMemo(() => [...new Set(totals.map((t) => t.period))].sort(), [totals])
  const [period, setPeriod] = useState(periods.at(-1) ?? '')
  // The monthly loop: when a newer month's bill arrives, show that month (compared with the one before).
  const latest = periods.at(-1) ?? ''
  const seenLatest = useRef(latest)
  useEffect(() => {
    if (latest && latest !== seenLatest.current) { seenLatest.current = latest; setPeriod(latest) }
    else if (!periods.includes(period)) setPeriod(latest)
  }, [periods, period, latest])
  const filters = project.filters ?? NO_FILTERS
  const settings = project.settings
  const mode = project.compareTo ?? 'previous'
  const prev = period ? comparePeriod(period, mode, periods) : undefined
  const [dim, setDim] = useState<Dimension>('service')
  const [data, setData] = useState<Data | null>(null)
  const [day, setDay] = useState<{ day: string; items: Record<string, unknown>[] } | null>(null)
  const sensitivity = project.sensitivity ?? 'normal'

  useEffect(() => {
    if (!period) return
    let live = true
    void (async () => {
      const t = await periodTotal(engine, filters, settings, period)
      const ct = prev ? await periodTotal(engine, filters, settings, prev) : []
      const currency = t[0]?.currency ?? ct[0]?.currency ?? 'GBP'
      const history = await allDays(engine, filters, settings)
      const [current, previous, sd, mv, tree] = await Promise.all([
        dailySeries(engine, filters, settings, period),
        prev ? dailySeries(engine, filters, settings, prev) : Promise.resolve([]),
        serviceDays(engine, filters, settings),
        prev ? movers(engine, filters, settings, dim, period, prev) : Promise.resolve([]),
        spendTree(engine, filters, settings, period),
      ])
      if (!live) return
      setData({
        currency, currencies: t.length,
        total: Number(t.find((x) => x.currency === currency)?.total ?? 0),
        compareTotal: prev ? Number(ct.find((x) => x.currency === currency)?.total ?? 0) : undefined,
        current, previous, history,
        forecast: forecastMonth(history.filter((d) => d.day <= (current.at(-1)?.day ?? `${period}-31`)), period),
        anomalies: findAnomalies(sd, period, sensitivity, 5, project.serviceSensitivity ?? {}),
        movers: mv, tree,
      })
    })()
    return () => { live = false }
  }, [engine, version, period, prev, dim, JSON.stringify(filters), JSON.stringify(settings), sensitivity, JSON.stringify(project.serviceSensitivity ?? {})]) // eslint-disable-line react-hooks/exhaustive-deps

  const money = (n: number) => fmt(String(n), data?.currency)
  const setFilters = (f: CostFilters) => onProject({ ...project, filters: f })
  const openDay = async (d: string) => setDay({ day: d, items: await dayItems(engine, filters, settings, d) })

  const [palette, setPalette] = useState(false)
  const [help, setHelp] = useState(false)
  const [reminderDay, setReminderDay] = useState(5)
  const step = (d: number) => { const i = periods.indexOf(period) + d; if (periods[i]) setPeriod(periods[i]!) }
  useStudioKeys({
    onPalette: () => setPalette(true),
    onHelp: () => setHelp(true),
    onKey: (k) => {
      if (k === '[') { step(-1); return true }
      if (k === ']') { step(1); return true }
      const n = k === '0' ? 9 : Number(k) - 1
      if (/^[0-9]$/.test(k) && TABS[n]) { onTab(TABS[n]!.id); return true }
      return false
    },
  })

  const exportCsv = async (what: 'line-items' | 'daily' | 'services') => {
    const where = `${whereFor(filters, settings)} AND ${PERIOD_EXPR} = ${lit(period)}`
    const c = settings.costBasis === 'billed' ? 'BilledCost' : 'EffectiveCost'
    const sql = what === 'line-items'
      ? `SELECT ${COST_COLUMNS.map(([n]) => n).join(', ')} FROM ${COSTS_TABLE} WHERE ${where} ORDER BY ChargePeriodStart, ServiceName`
      : what === 'daily'
        ? `SELECT strftime(ChargePeriodStart, '%Y-%m-%d') AS day, ROUND(SUM(${c}), 2) AS cost FROM ${COSTS_TABLE} WHERE ${where} GROUP BY 1 ORDER BY 1`
        : `SELECT ServiceName AS service, ROUND(SUM(${c}), 2) AS cost FROM ${COSTS_TABLE} WHERE ${where} GROUP BY 1 ORDER BY cost DESC`
    const rows = await engine.query<Record<string, unknown>>(sql)
    download(csvName(project.name, what, period), toCsv(rows))
    track('cost_report_exported', { type: 'csv' })
  }
  const [pinned, setPinned] = useState('')
  const pinCard = (k: keyof typeof WIDGETS) => {
    const r = pin(project, k)
    if (!r.already) { onProject(r.project); track('cost_card_pinned') }
    setPinned(r.already ? `${WIDGETS[k].label} is already on “${r.board.name}”.` : `${WIDGETS[k].label} pinned to “${r.board.name}”.`)
    setTimeout(() => setPinned(''), 5000)
  }
  const reminder = () => { download(`cloud-costs-monthly-reminder.ics`, monthlyReminderIcs(project.name, reminderDay), 'text/calendar;charset=utf-8'); track('cost_reminder_downloaded') }

  if (!period) return null
  const commands: Command[] = [
    ...TABS.map((t, i) => ({ id: `tab-${t.id}`, group: 'Go to', label: t.label, keys: i < 10 ? String((i + 1) % 10) : undefined, run: () => onTab(t.id) })),
    ...periods.map((p) => ({ id: `m-${p}`, group: 'Month', label: monthName(p), run: () => setPeriod(p) })),
    ...(project.views ?? []).map((v) => ({ id: `v-${v.id}`, group: 'Saved views', label: v.name, run: () => { onProject({ ...project, filters: v.filters }); if (v.tab) onTab(v.tab as Tab) } })),
    { id: 'csv-items', group: 'Export', label: `Line items for ${monthName(period)} (CSV)`, run: () => void exportCsv('line-items') },
    { id: 'csv-daily', group: 'Export', label: `Daily totals for ${monthName(period)} (CSV)`, run: () => void exportCsv('daily') },
    { id: 'csv-services', group: 'Export', label: `Cost by service for ${monthName(period)} (CSV)`, run: () => void exportCsv('services') },
    { id: 'ics', group: 'Export', label: 'Monthly reminder to import bills (.ics)', run: reminder },
    ...(PINNABLE[tab] ?? []).map((k) => ({ id: `pin-${k}`, group: `Pin to ${boardsOf(project).find((b) => b.id === project.activeBoard)?.name ?? boardsOf(project)[0]!.name}`, label: WIDGETS[k].label, run: () => pinCard(k) })),
    { id: 'clear', group: 'Filters', label: 'Clear all filters', run: () => onProject({ ...project, filters: NO_FILTERS }) },
    ...(onSample ? [{ id: 'sample', group: 'Project', label: 'Open the sample project', run: onSample }] : []),
    { id: 'help', group: 'Help', label: 'Keyboard shortcuts', keys: '?', run: () => setHelp(true) },
  ]
  const common = { engine, project, onProject, period, filters, money, version }
  const notes = notesIn(project.annotations, period)
  const addNote = (d: string, text: string) => { onProject({ ...project, annotations: [...(project.annotations ?? []), { id: cryptoId(), day: d, text }] }); track('cost_note_added') }
  const label = monthName(period)
  const prevLabel = prev ? monthName(prev) : undefined
  const change = data && data.compareTotal !== undefined ? compare(String(data.total), String(data.compareTotal)) : null
  const summary = data ? summarise({ current: data.total, previous: data.compareTotal ?? 0, currentLabel: label, previousLabel: prevLabel ?? 'the month before', movers: data.movers, unusualDays: new Set(data.anomalies.map((a) => a.day)).size, money }) : []

  return (
    <>
      <FilterBar engine={engine} project={project} periods={periods} period={period} setPeriod={setPeriod} filters={filters} setFilters={setFilters} onProject={onProject} tab={tab} />
      <div className="ce-controls ce-pad-x ce-toolbar">
        <details className="ce-more">
          <summary className="btn ghost sm">Export</summary>
          <div className="ce-menu" style={{ left: 0, right: 'auto', minWidth: 280 }} onClick={(e) => { if ((e.target as HTMLElement).closest('button')) (e.currentTarget.parentElement as HTMLDetailsElement).open = false }}>
            <button type="button" className="btn ghost sm" onClick={() => void exportCsv('line-items')}>Line items for {label} (CSV)</button>
            <button type="button" className="btn ghost sm" onClick={() => void exportCsv('daily')}>Daily totals for {label} (CSV)</button>
            <button type="button" className="btn ghost sm" onClick={() => void exportCsv('services')}>Cost by service for {label} (CSV)</button>
            <hr />
            <label className="ce-inline small">Remind me on day <input type="number" min={1} max={28} value={reminderDay} onChange={(e) => setReminderDay(Number(e.target.value) || 5)} style={{ width: 56 }} /> of each month</label>
            <button type="button" className="btn ghost sm" onClick={reminder}>Monthly reminder to import bills (.ics)</button>
          </div>
        </details>
        {PINNABLE[tab] && (
          <details className="ce-more">
            <summary className="btn ghost sm">Pin to board</summary>
            <div className="ce-menu" style={{ left: 0, right: 'auto', minWidth: 240 }} onClick={(e) => { if ((e.target as HTMLElement).closest('button')) (e.currentTarget.parentElement as HTMLDetailsElement).open = false }}>
              {PINNABLE[tab]!.map((k) => <button key={k} type="button" className="btn ghost sm" onClick={() => pinCard(k)}>{WIDGETS[k].label}</button>)}
            </div>
          </details>
        )}
        <button type="button" className="btn ghost sm" onClick={() => setPalette(true)} aria-keyshortcuts="Control+K Meta+K">Commands <kbd>Ctrl K</kbd></button>
        <button type="button" className="btn ghost sm" onClick={() => setHelp(true)} aria-keyshortcuts="Shift+Slash">Shortcuts <kbd>?</kbd></button>
      </div>
      {pinned && <p className="small ce-pad-x" role="status">{pinned} <button type="button" className="linkish" onClick={() => onTab('boards')}>Open the board</button></p>}
      <CommandPalette open={palette} onClose={() => setPalette(false)} commands={commands} title="Cost Explorer commands" />
      <ShortcutHelp open={help} onClose={() => setHelp(false)} shortcuts={[
        { keys: 'Ctrl K  /  ⌘ K', does: 'Open the command palette' },
        { keys: '1 … 9, 0', does: 'Switch views (Overview is 1, the tenth view is 0)' },
        { keys: '[  and  ]', does: 'Previous and next month' },
        { keys: 'Ctrl Enter', does: 'Run the query (SQL view)' },
        { keys: '?', does: 'This list' },
        { keys: 'Esc', does: 'Close a dialog or the day panel' },
      ]} />
      {data && data.currencies > 1 && <p className="muted small ce-pad-x">This view has more than one billing currency; charts show {data.currency}. Filter by account to see the others.</p>}
      {BUSINESS_TABS.has(tab) ? (
        <>
          {tab === 'boards' && <Boards engine={engine} project={project} onProject={onProject} period={period} periods={periods} version={version} />}
          {tab === 'teams' && <TeamsView {...common} />}
          {tab === 'tags' && <TagsView {...common} />}
          {tab === 'commitments' && <CommitmentsView {...common} />}
          {tab === 'budgets' && <BudgetsView {...common} />}
          {tab === 'units' && <UnitCostsView {...common} />}
          {tab === 'sql' && <SqlConsole engine={engine} project={project} onProject={onProject} />}
        </>
      ) : !data ? <p className="ce-pad-x" aria-busy="true">Working it out…</p> : (
        <>
          {tab === 'overview' && (
            <>
              <section className="ce-tiles" aria-label={`${label} at a glance`}>
                <Tile label={data.forecast.complete ? `${label} total` : `${label} so far`} value={money(data.total)} spark={data.current}>
                  {settings.costBasis === 'billed' ? 'Invoiced (billed) cost' : 'Amortized (effective) cost'}
                </Tile>
                <Tile label={prevLabel ? `Compared with ${prevLabel}` : 'Compared with last month'} value={change?.change ? `${change.change.startsWith('-') ? '−' : '+'}${money(Math.abs(Number(change.change)))}` : '–'} tone={change?.change ? (change.change.startsWith('-') ? 'down' : 'up') : undefined} spark={data.previous}>
                  {change?.percent != null ? percent(change.percent) : prevLabel ? '' : 'Add that month’s bill to compare'}
                </Tile>
                <Tile label={data.forecast.complete ? 'Month complete' : 'Estimated month end'} value={money(data.forecast.total)}>
                  {data.forecast.complete ? 'The bill covers every day of the month' : `Estimate: ${money(data.forecast.low)} to ${money(data.forecast.high)}`}
                </Tile>
                <Tile label="Unusual days" value={String(new Set(data.anomalies.map((a) => a.day)).size)} tone={data.anomalies.length ? 'warn' : undefined}>
                  {data.anomalies[0] ? `Biggest: ${data.anomalies[0].service} on ${data.anomalies[0].day}` : 'Nothing out of the ordinary'}
                </Tile>
                <Tile label="Rows without a date" value={undatedRows.toLocaleString('en-GB')}>
                  {undatedRows ? 'In totals, not in daily charts' : 'Every row placed on the timeline'}
                </Tile>
              </section>
              <section className="ce-card ce-story-card" aria-label="In short"><div className="ce-story">{summary.map((p) => <p key={p}>{p}</p>)}</div></section>
              <TrendChart current={data.current} previous={data.previous} forecast={data.forecast} anomalies={data.anomalies} notes={notes} currentLabel={label} previousLabel={prevLabel} money={money} onDay={(d) => void openDay(d)} />
              {notes.length > 0 && (
                <section className="ce-card" aria-labelledby="ce-notes-h">
                  <h2 id="ce-notes-h">Notes on {label}</h2>
                  <ul className="ce-notes">{notes.map((n) => <li key={n.id}><b>{n.day}</b><span>{n.text}</span><button type="button" className="linkish" onClick={() => onProject({ ...project, annotations: (project.annotations ?? []).filter((x) => x.id !== n.id) })} aria-label={`Delete the note on ${n.day}`}>Delete</button></li>)}</ul>
                </section>
              )}
              <div className="ce-controls ce-pad-x">
                <label>Unusual-day sensitivity <select value={sensitivity} onChange={(e) => onProject({ ...project, sensitivity: e.target.value as Sensitivity })}><option value="low">Low (only big spikes)</option><option value="normal">Normal</option><option value="high">High (more days flagged)</option></select></label>
                <ServiceSensitivity project={project} onProject={onProject} services={[...new Set(data.tree.map((t) => t.service))].slice(0, 12)} />
                <span className="muted small">Open a day from the Calendar, or an unusual day on the chart, to add a note (a migration, a launch); notes stay in this project.</span>
              </div>
            </>
          )}
          {tab === 'changes' && (
            prev ? (
              <Waterfall steps={waterfall(data.movers, data.compareTotal ?? 0, data.total, prevLabel!, label)} summary={summary} money={money}
                dimensionPicker={<label className="ce-inline">By <select value={dim} onChange={(e) => setDim(e.target.value as Dimension)}>{(['service', 'account', 'region', 'provider', 'resource', 'charge'] as Dimension[]).map((d) => <option key={d} value={d}>{DIMENSION_LABEL[d]}</option>)}</select></label>} />
            ) : <section className="ce-card"><p>Add {mode === 'year' ? 'the same month last year' : `${monthName(previousOf(period))}’s`} bill to see what changed.</p></section>
          )}
          {tab === 'map' && <SpendMap nodes={data.tree} zoom={filters.zoom ?? {}} onZoom={(z: Zoom) => setFilters({ ...filters, zoom: z.provider ? z : undefined })} money={money} />}
          {tab === 'calendar' && <HeatCalendar days={data.history} unusual={new Set(data.anomalies.map((a) => a.day))} money={money} onDay={(d) => void openDay(d)} />}
        </>
      )}
      {day && (
        <div className="ce-drawer" role="dialog" aria-modal="false" aria-labelledby="ce-day-h">
          <div className="ce-card-head"><h2 id="ce-day-h">{day.day}</h2><button type="button" className="btn ghost sm" onClick={() => setDay(null)}>Close</button></div>
          <NoteForm day={day.day} notes={(project.annotations ?? []).filter((n) => n.day === day.day)} onAdd={(t) => addNote(day.day, t)} />
          <p className="muted small">The 50 largest line items that day, with the filters applied.</p>
          <div className="ce-table-wrap" tabIndex={0} role="region" aria-label="Line items">
            <table className="ce-table">
              <thead><tr><th scope="col">Service</th><th scope="col">Resource</th><th scope="col">Account</th><th scope="col" className="num">Cost</th></tr></thead>
              <tbody>{day.items.map((r, i) => <tr key={i}><td>{String(r.ServiceName ?? '')}</td><td>{String(r.ResourceName ?? r.ChargeDescription ?? '')}</td><td>{String(r.SubAccountName ?? '')}</td><td className="num">{money(Number(r.cost))}</td></tr>)}</tbody>
            </table>
          </div>
        </div>
      )}
    </>
  )
}

function NoteForm({ day, notes, onAdd }: { day: string; notes: { id: string; text: string }[]; onAdd: (t: string) => void }) {
  const [text, setText] = useState('')
  return (
    <form className="ce-form" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { onAdd(text.trim()); setText('') } }}>
      {notes.map((n) => <p key={n.id} className="small" style={{ margin: 0, flexBasis: '100%' }}>📌 {n.text}</p>)}
      <label style={{ flex: 1 }}>Note for {day}<input type="text" value={text} maxLength={200} onChange={(e) => setText(e.target.value)} placeholder="Migration to Graviton started" /></label>
      <button type="submit" className="btn sm" disabled={!text.trim()}>Add note</button>
    </form>
  )
}

function ServiceSensitivity({ project, onProject, services }: { project: CostProject; onProject: (p: CostProject) => void; services: string[] }) {
  const own = project.serviceSensitivity ?? {}
  const n = Object.keys(own).length
  return (
    <details className="ce-more">
      <summary className="btn ghost sm">Per service{n ? ` (${n})` : ''}</summary>
      <div className="ce-menu" style={{ minWidth: 300, left: 0, right: 'auto' }}>
        <p className="muted small" style={{ margin: 0 }}>Make one service more or less sensitive than the rest. Highlights only; nothing is sent anywhere.</p>
        {services.map((s) => (
          <label key={s} className="ce-inline" style={{ justifyContent: 'space-between' }}>{s}
            <select value={own[s] ?? ''} onChange={(e) => { const next = { ...own }; if (e.target.value) next[s] = e.target.value as Sensitivity; else delete next[s]; onProject({ ...project, serviceSensitivity: next }) }}>
              <option value="">Same as the rest</option><option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option>
            </select>
          </label>
        ))}
      </div>
    </details>
  )
}

const previousOf = (p: string) => { const [y, m] = p.split('-').map(Number) as [number, number]; return new Date(Date.UTC(y, m - 2, 1)).toISOString().slice(0, 7) }

function Tile({ label, value, children, spark, tone }: { label: string; value: string; children?: React.ReactNode; spark?: Day[]; tone?: 'up' | 'down' | 'warn' }) {
  const max = Math.max(1, ...(spark ?? []).map((d) => d.cost))
  const pts = (spark ?? []).map((d, i, a) => `${((i / Math.max(1, a.length - 1)) * 96 + 2).toFixed(1)},${(26 - (d.cost / max) * 22).toFixed(1)}`).join(' ')
  return (
    <div className={`ce-tile-card${tone ? ` ${tone}` : ''}`}>
      <span className="ce-tile-label">{label}</span>
      <b className="ce-tile-number">{value}</b>
      <span className="muted small">{children}</span>
      {spark && spark.length > 1 && <svg className="ce-spark" viewBox="0 0 100 28" aria-hidden="true"><polyline points={pts} /></svg>}
    </div>
  )
}

/** The shared filter bar: month, comparison, provider/account/service/region, a tag, the map's zoom, saved views. */
function FilterBar({ engine, project, periods, period, setPeriod, filters, setFilters, onProject, tab }: { engine: SqlEngine; project: CostProject; periods: string[]; period: string; setPeriod: (p: string) => void; filters: CostFilters; setFilters: (f: CostFilters) => void; onProject: (p: CostProject) => void; tab: Tab }) {
  const [opts, setOpts] = useState<Record<'provider' | 'account' | 'service' | 'region', string[]>>({ provider: [], account: [], service: [], region: [] })
  const [keys, setKeys] = useState<string[]>([])
  const [values, setValues] = useState<string[]>([])
  useEffect(() => {
    void (async () => {
      const [provider, account, service, region] = await Promise.all((['provider', 'account', 'service', 'region'] as const).map((d) => filterOptions(engine, d, project.settings)))
      setOpts({ provider: provider!, account: account!, service: service!, region: region! })
      setKeys(await tagKeys(engine))
    })()
  }, [engine, project.files.length, project.settings])
  useEffect(() => { if (filters.tag?.key) void tagValues(engine, filters.tag.key).then(setValues); else setValues([]) }, [engine, filters.tag?.key])
  const field = { provider: 'providers', account: 'accounts', service: 'services', region: 'regions' } as const
  const active = filters.providers.length + filters.accounts.length + filters.services.length + filters.regions.length + (filters.tag?.key ? 1 : 0) + (filters.zoom?.provider ? 1 : 0)
  const saveView = () => {
    const name = window.prompt('Name this view', 'My view')
    if (!name?.trim()) return
    const v: SavedCostView = { id: cryptoId(), name: name.trim(), filters, tab }
    onProject({ ...project, views: [...(project.views ?? []), v] })
    track('cost_view_saved', {})
  }
  return (
    <div className="ce-filters" role="search" aria-label="Filters">
      <label className="ce-inline">Month <select value={period} onChange={(e) => setPeriod(e.target.value)}>{[...periods].reverse().map((p) => <option key={p} value={p}>{monthName(p)}</option>)}</select></label>
      <label className="ce-inline">Compare with <select value={project.compareTo ?? 'previous'} onChange={(e) => onProject({ ...project, compareTo: e.target.value as 'previous' | 'year' })}><option value="previous">the month before</option><option value="year">the same month last year</option></select></label>
      {(['provider', 'account', 'service', 'region'] as const).map((d) => (
        <MultiPick key={d} label={DIMENSION_LABEL[d]} options={opts[d]} chosen={filters[field[d]]} onChange={(v) => setFilters({ ...filters, [field[d]]: v })} />
      ))}
      <label className="ce-inline">Tag <select value={filters.tag?.key ?? ''} onChange={(e) => setFilters({ ...filters, tag: e.target.value ? { key: e.target.value, value: '' } : undefined })}><option value="">Any</option>{keys.map((k) => <option key={k} value={k}>{k}</option>)}</select></label>
      {filters.tag?.key && <label className="ce-inline"><span className="sr-only">Tag value</span><select value={filters.tag.value} onChange={(e) => setFilters({ ...filters, tag: { key: filters.tag!.key, value: e.target.value } })}><option value="">Choose a value</option>{values.map((v) => <option key={v} value={v}>{v}</option>)}</select></label>}
      {filters.zoom?.provider && <span className="ce-chip">Map: {[filters.zoom.provider, filters.zoom.account, filters.zoom.service].filter(Boolean).join(' › ')} <button type="button" aria-label="Clear the map zoom" onClick={() => setFilters({ ...filters, zoom: undefined })}>×</button></span>}
      {active > 0 && <button type="button" className="btn ghost sm" onClick={() => setFilters(NO_FILTERS)}>Clear filters</button>}
      <span className="sd-spacer" />
      <details className="ce-more">
        <summary className="btn ghost sm">Saved views{project.views?.length ? ` (${project.views.length})` : ''}</summary>
        <div className="ce-menu">
          <button type="button" className="btn ghost sm" onClick={saveView}>Save this view…</button>
          {(project.views ?? []).map((v) => (
            <span key={v.id} className="ce-view-row">
              <button type="button" className="btn ghost sm" onClick={(e) => { setFilters(v.filters); (e.currentTarget.closest('details') as HTMLDetailsElement).open = false }}>{v.name}</button>
              <button type="button" className="linkish" aria-label={`Delete ${v.name}`} onClick={() => onProject({ ...project, views: (project.views ?? []).filter((x) => x.id !== v.id) })}>×</button>
            </span>
          ))}
        </div>
      </details>
    </div>
  )
}

function MultiPick({ label, options, chosen, onChange }: { label: string; options: string[]; chosen: string[]; onChange: (v: string[]) => void }) {
  const [q, setQ] = useState('')
  const shown = options.filter((o) => o.toLowerCase().includes(q.toLowerCase())).slice(0, 60)
  return (
    <details className="ce-more ce-pick">
      <summary className={`btn ghost sm${chosen.length ? ' on' : ''}`}>{label}{chosen.length ? `: ${chosen.length === 1 ? chosen[0] : chosen.length}` : ''}</summary>
      <div className="ce-menu ce-pick-menu">
        {options.length > 8 && <input type="search" placeholder={`Find a ${label.toLowerCase()}`} aria-label={`Find a ${label.toLowerCase()}`} value={q} onChange={(e) => setQ(e.target.value)} />}
        {shown.map((o) => <label key={o}><input type="checkbox" checked={chosen.includes(o)} onChange={(e) => onChange(e.target.checked ? [...chosen, o] : chosen.filter((x) => x !== o))} /> {o}</label>)}
        {!options.length && <span className="muted small">Nothing to choose</span>}
        {chosen.length > 0 && <button type="button" className="linkish" onClick={() => onChange([])}>Clear</button>}
      </div>
    </details>
  )
}
