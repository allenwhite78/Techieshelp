'use client'
import { useEffect, useState } from 'react'
import { Field, OutputBox, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { CATEGORIES, SAMPLE, annual, blank, checks, overlaps, renewals, toCsv, totals, unusedCost, utilisation, type Billing, type Sub, type Tracker } from './SaasSpend.logic'

const TOOL = 'saas-spend-tracker'

export default function SaasSpend(_: ToolProps) {
  // Your subscriptions and spend stay in this browser only.
  const [t, setT, clear] = useLocalDraft<Tracker>('saas-spend', SAMPLE)
  const [today, setToday] = useState('')
  useEffect(() => setToday(new Date().toISOString().slice(0, 10)), [])
  const setSub = (i: number, p: Partial<Sub>) => setT((x) => ({ ...x, subs: x.subs.map((s, j) => (j === i ? { ...s, ...p } : s)) }))
  const cur = /^[A-Z]{3}$/.test(t.currency) ? t.currency : 'GBP'
  const money = (v: number) => v.toLocaleString('en-GB', { style: 'currency', currency: cur, maximumFractionDigits: 0 })
  const tot = totals(t.subs)
  const ren = renewals(t.subs, today)
  const ov = overlaps(t.subs)
  const issues = checks(t.subs)
  const num = (v: number, fn: (n: number) => void, label: string, w = 70) => <input aria-label={label} className="mono" type="number" min={0} step="any" value={v} onChange={(e) => fn(Number(e.target.value) || 0)} style={{ width: w }} />

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setT(SAMPLE)} onClear={() => { clear(); setT({ currency: t.currency, subs: [blank()] }) }} />
      <Field label="Currency">{(id) => <input id={id} className="mono" maxLength={3} value={t.currency} onChange={(e) => setT((x) => ({ ...x, currency: e.target.value.toUpperCase() }))} style={{ width: 90 }} />}</Field>

      <div className="stat-row">
        <div className="stat"><span className="stat-label">Annual spend</span><span className="stat-value mono">{money(tot.annual)}</span></div>
        <div className="stat"><span className="stat-label">Spent on unused seats</span><span className="stat-value mono">{money(tot.unused)}</span></div>
        <div className="stat"><span className="stat-label">Unused seats</span><span className="stat-value mono">{tot.idleSeats} / {tot.seats}</span></div>
        <div className="stat"><span className="stat-label">Renewing in 120 days</span><span className="stat-value mono">{ren.length}</span></div>
      </div>

      <div className="table-wrap">
        <table className="result compact">
          <thead><tr><th>Tool</th><th>Category</th><th>Owner</th><th>Seats</th><th>Used</th><th>Price per seat</th><th>Billed</th><th>Renewal</th><th>Notice (days)</th><th>Per year</th><th>Used</th><th><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>
            {t.subs.map((s, i) => (
              <tr key={i}>
                <td><input aria-label={`Subscription ${i + 1} name`} value={s.name} onChange={(e) => setSub(i, { name: e.target.value })} style={{ minWidth: 170 }} /></td>
                <td><select aria-label={`${s.name} category`} value={s.category} onChange={(e) => setSub(i, { category: e.target.value })}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></td>
                <td><input aria-label={`${s.name} owner`} value={s.owner} onChange={(e) => setSub(i, { owner: e.target.value })} style={{ width: 110 }} /></td>
                <td>{num(s.seats, (n) => setSub(i, { seats: n }), `${s.name} seats`)}</td>
                <td>{num(s.used, (n) => setSub(i, { used: n }), `${s.name} seats used`)}</td>
                <td>{num(s.price, (n) => setSub(i, { price: n }), `${s.name} price per seat`, 90)}</td>
                <td><select aria-label={`${s.name} billing`} value={s.billing} onChange={(e) => setSub(i, { billing: e.target.value as Billing })}><option value="monthly">Monthly</option><option value="annual">Yearly</option></select></td>
                <td><input aria-label={`${s.name} renewal date`} type="date" value={s.renewal} onChange={(e) => setSub(i, { renewal: e.target.value })} /></td>
                <td>{num(s.noticeDays, (n) => setSub(i, { noticeDays: n }), `${s.name} notice period`, 60)}</td>
                <td className="mono">{money(annual(s))}</td>
                <td className="mono" style={{ color: s.seats >= 5 && utilisation(s) < 70 ? 'var(--amber)' : undefined }}>{Math.round(utilisation(s))}%</td>
                <td><button type="button" className="btn ghost sm" aria-label={`Remove ${s.name}`} onClick={() => setT((x) => ({ ...x, subs: x.subs.filter((_, j) => j !== i) }))}>✕</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="pill-row"><button type="button" className="btn ghost sm" onClick={() => setT((x) => ({ ...x, subs: [...x.subs, blank()] }))}>+ Subscription</button></div>

      <h3>Upcoming renewals</h3>
      {ren.length === 0 ? <p className="muted">Nothing renews in the next 120 days.</p> : (
        <ul className="ref-list" style={{ paddingLeft: 20 }}>
          {ren.map((r) => (
            <li key={r.index}>
              <strong>{r.sub.name}</strong> renews {r.renewal} ({r.daysToRenewal} days, {money(annual(r.sub))} a year).{' '}
              {r.sub.noticeDays > 0 && (r.daysToNotice < 0 ? <span style={{ color: 'var(--rose)' }}>The {r.sub.noticeDays}-day notice deadline ({r.noticeBy}) has passed.</span> : <span style={{ color: r.daysToNotice <= 30 ? 'var(--amber)' : undefined }}>Give notice by {r.noticeBy} ({r.daysToNotice} days).</span>)}
              {unusedCost(r.sub) > 0 && <> Cut {r.sub.seats - r.sub.used} unused seats to save {money(unusedCost(r.sub))}.</>}
            </li>
          ))}
        </ul>
      )}

      {ov.length > 0 && <>
        <h3>Overlapping tools</h3>
        <ul className="ref-list" style={{ paddingLeft: 20 }}>{ov.map((o) => <li key={o.category}><strong>{o.category}:</strong> {o.tools.join(', ')} ({money(o.cost)} a year together). Could one of them do the job?</li>)}</ul>
      </>}
      {issues.length > 0 && <div className="callout tip"><strong>Worth checking</strong><ul style={{ margin: '6px 0 0', paddingLeft: 20 }}>{issues.map((m) => <li key={m}>{m}</li>)}</ul></div>}

      <OutputBox tool={TOOL} label="CSV" value={toCsv(t)} filename="saas-subscriptions.csv" mime="text/csv" minRows={6} />
      <p className="note">Enter prices as you pay them, per seat, excluding VAT. Sample prices are illustrative, not quotes. Get “used” from each tool’s admin console (active users in the last 30 or 90 days). Your list is saved in this browser only.</p>
    </div>
  )
}
