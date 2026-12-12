'use client'
import { useEffect, useMemo, useState } from 'react'
import Link from '../components/Link'
import { Check, Segmented, SourceLinks, ToolBar, downloadText, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { DEADLINES, KIND_HELP, KIND_LABEL, type DeadlineKind } from './DeadlineCalendar.data'
import { LAST_CHECKED, SOURCES, VENDORS, byMonth, daysUntil, deadlinesCsv, deadlinesIcs, displayDate, filterDeadlines, type Filter } from './DeadlineCalendar.logic'

const TOOL = 'it-deadline-calendar'
const TONE: Record<DeadlineKind, string> = {
  'end-of-support': 'var(--rose)',
  'esu-end': 'var(--rose)',
  retirement: 'var(--amber)',
  'end-of-servicing': 'var(--amber)',
  change: 'var(--cyan)',
  regulation: 'var(--violet)',
}
const REMINDERS: Record<string, number[]> = { none: [], '30': [30], '90-30': [90, 30] }

/** Today as YYYY-MM-DD in the visitor's own time zone. */
const todayLocal = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function countdown(days: number): string {
  if (days < 0) return `${-days} day${days === -1 ? '' : 's'} ago`
  if (days === 0) return 'today'
  if (days < 60) return `in ${days} day${days === 1 ? '' : 's'}`
  return `in about ${Math.round(days / 30.4)} months`
}

export default function DeadlineCalendar(_: ToolProps) {
  // "Products we run" is a list of public product ids, remembered in this browser only (useLocalDraft, th:it-deadline-calendar).
  const [saved, setSaved, forget] = useLocalDraft<{ mine: string[] }>(TOOL, { mine: [] })
  const mine = useMemo(() => new Set(saved.mine), [saved.mine])
  const [f, setF] = useState<Filter>({ q: '', vendor: '', kind: '', mineOnly: false, showPast: false })
  const [reminder, setReminder] = useState<'none' | '30' | '90-30'>('90-30')
  // "Today" comes from the visitor's own clock after hydration, so the server and browser render the same list.
  // Until then nothing is hidden as past and no countdowns show.
  const [today, setToday] = useState<string | null>(null)
  useEffect(() => {
    const id = window.setTimeout(() => setToday(todayLocal()), 0)
    return () => window.clearTimeout(id)
  }, [])

  const list = filterDeadlines(today ? f : { ...f, showPast: true }, mine, today ?? '1970-01-01')
  const months = byMonth(list)
  const toggle = (id: string) => setSaved((s) => ({ mine: s.mine.includes(id) ? s.mine.filter((x) => x !== id) : [...s.mine, id] }))
  const exportList = f.mineOnly || !mine.size ? list : list.filter((d) => mine.has(d.id))
  const set = (p: Partial<Filter>) => setF((x) => ({ ...x, ...p }))

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onClear={() => setF({ q: '', vendor: '', kind: '', mineOnly: false, showPast: false })} />

      <div className="tool-grid">
        <label className="field"><span>Search</span><input type="search" value={f.q} onChange={(e) => set({ q: e.target.value })} placeholder="e.g. Windows Server, SQL, vSphere, TLS" /></label>
        <label className="field"><span>Vendor</span>
          <select value={f.vendor} onChange={(e) => set({ vendor: e.target.value })}><option value="">All vendors</option>{VENDORS.map((v) => <option key={v}>{v}</option>)}</select>
        </label>
        <label className="field"><span>Type</span>
          <select value={f.kind} onChange={(e) => set({ kind: e.target.value as Filter['kind'] })}><option value="">All types</option>{(Object.keys(KIND_LABEL) as DeadlineKind[]).map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}</select>
        </label>
      </div>
      <div className="row" style={{ gap: 18, flexWrap: 'wrap' }}>
        <Check label={<>Only products we run ({mine.size})</>} checked={f.mineOnly} onChange={(v) => set({ mineOnly: v })} />
        <Check label="Show dates that have passed" checked={f.showPast} onChange={(v) => set({ showPast: v })} />
        {mine.size > 0 && <button type="button" className="btn ghost sm" onClick={forget}>Forget my products</button>}
      </div>
      <p className="muted">Tick ☆ on the products you run. Your list is remembered in this browser only and never sent to us.</p>

      {months.length === 0 && <p className="callout info"><strong>Nothing matches</strong>{f.mineOnly && !mine.size ? 'You haven’t marked any products yet: untick “Only products we run” and use the ☆ next to each one.' : 'Try clearing the search or filters.'}</p>}

      {months.map(({ month, items }) => (
        <section key={month} aria-labelledby={`m-${month.replace(/\s/g, '-')}`} className="deadline-month">
          <h3 className="sub" id={`m-${month.replace(/\s/g, '-')}`}>{month}</h3>
          <ul className="deadline-list">
            {items.map((d) => {
              const days = today ? daysUntil(d.date, today) : null
              return (
                <li key={d.id} id={d.id} className={`deadline${mine.has(d.id) ? ' mine' : ''}`}>
                  <button type="button" className="icon-btn deadline-star" aria-pressed={mine.has(d.id)} aria-label={`${mine.has(d.id) ? 'Remove' : 'Mark'} ${d.product} ${mine.has(d.id) ? 'from' : 'as'} a product we run`} onClick={() => toggle(d.id)}>{mine.has(d.id) ? '★' : '☆'}</button>
                  <div>
                    <div className="deadline-head">
                      <strong>{d.product}</strong>
                      <span className="chip" title={KIND_HELP[d.kind]}><span aria-hidden="true" style={{ color: TONE[d.kind] }}>●</span> {KIND_LABEL[d.kind]}</span>
                    </div>
                    <div className="muted mono deadline-date"><time dateTime={d.date}>{displayDate(d)}</time> · {d.vendor}{d.precision !== 'month' && days !== null && <> · {countdown(days)}</>}</div>
                    <p>{d.note}</p>
                    {d.extension && <p className="deadline-ext"><b>Extension:</b> {d.extension}</p>}
                    <p className="deadline-links">
                      <a href={d.source.url} target="_blank" rel="noopener noreferrer">{d.source.label}</a>
                      {d.help?.map((h) => <span key={h.href}> · <Link href={h.href}>{h.label} →</Link></span>)}
                    </p>
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      ))}

      {exportList.length > 0 && (
        <div className="card" style={{ padding: '14px 18px', marginTop: 16 }}>
          <h3 className="sub" style={{ marginTop: 0 }}>Add {exportList.length === 1 ? 'it' : 'them'} to your calendar</h3>
          <p className="muted" style={{ marginTop: 0 }}>{mine.size && !f.mineOnly ? `Your ${exportList.length} marked product${exportList.length === 1 ? '' : 's'} in the current view` : `The ${exportList.length} date${exportList.length === 1 ? '' : 's'} shown`}, as all-day events with the source and what to do in each one. Opens in Outlook, Google Calendar and Apple Calendar.</p>
          <Segmented label="Reminders" value={reminder} onChange={setReminder} options={[{ value: '90-30', label: '90 and 30 days before' }, { value: '30', label: '30 days before' }, { value: 'none', label: 'On the day only' }]} />
          <p style={{ marginBottom: 0 }}>
            <button type="button" className="btn sm" onClick={() => downloadText('it-deadlines.ics', deadlinesIcs(exportList, REMINDERS[reminder]!), 'text/calendar')}>Download .ics</button>{' '}
            <button type="button" className="btn ghost sm" onClick={() => downloadText('it-deadlines.csv', deadlinesCsv(exportList), 'text/csv')}>Download CSV</button>
          </p>
        </div>
      )}

      <p className="note">
        {DEADLINES.length} dates, each checked against the vendor’s or regulator’s own page, last checked {LAST_CHECKED}. Vendors add and move dates during the year; we re-check the sources and update this list.
        For the story behind each date, read <Link href="/articles/it-end-of-support-dates">IT end-of-support dates 2027, month by month</Link>.<SourceLinks sources={SOURCES} />
      </p>
    </div>
  )
}
