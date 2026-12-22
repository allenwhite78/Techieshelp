'use client'
import { useState } from 'react'
import Link from '../components/Link'
import { Field, OutputBox, Segmented, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { EMPTY, SAMPLE, checks, csv, gbp, ics, importRows, iso, summary, type Book, type Contract, type Row, type Status } from './Renewals.logic'

const TOOL = 'contract-renewal-calendar'
const STATUS: Record<Status, string> = { 'act-now': 'Give notice now', 'decide-soon': 'Decide soon', ok: 'OK', 'locked-in': 'Renewed automatically', ended: 'Ended', invalid: 'Check dates' }

function Timeline({ rows }: { rows: Row[] }) {
  const valid = rows.filter((r) => r.termEnd)
  if (!valid.length) return null
  const now = new Date(); const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1)); const months = 19
  const end = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + months, 1))
  const W = 680, L = 170, R = 10, rowH = 22, H = 30 + valid.length * rowH
  const x = (s: string | Date) => { const t = typeof s === 'string' ? new Date(`${s}T00:00:00Z`).getTime() : s.getTime(); return L + ((W - L - R) * Math.max(0, Math.min(1, (t - start.getTime()) / (end.getTime() - start.getTime())))) }
  return (
    <svg className="bc-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Timeline of contract terms, notice deadlines and today">
      {Array.from({ length: months }, (_, m) => new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + m, 1))).map((d, m) => (
        <g key={m}><line x1={x(d)} x2={x(d)} y1={18} y2={H} stroke="currentColor" opacity={0.08} />{m % 3 === 0 && <text x={x(d) + 2} y={12} fontSize="10" fill="currentColor" opacity={0.7}>{d.toLocaleDateString('en-GB', { month: 'short', year: '2-digit', timeZone: 'UTC' })}</text>}</g>
      ))}
      {valid.map((r, i) => {
        const y = 24 + i * rowH
        const color = r.status === 'act-now' || r.status === 'locked-in' ? '#e5534b' : r.status === 'decide-soon' ? '#d9a441' : '#6b8cc7'
        return (
          <g key={r.index}>
            <text x={L - 6} y={y + 11} fontSize="11" textAnchor="end" fill="currentColor">{r.supplier.length > 26 ? `${r.supplier.slice(0, 25)}…` : r.supplier}</text>
            <rect x={x(r.termStart)} y={y + 2} width={Math.max(1, x(r.termEnd) - x(r.termStart))} height={12} rx={3} fill={color} opacity={0.3} />
            <rect x={x(r.decide)} y={y + 2} width={Math.max(1, x(r.notice) - x(r.decide))} height={12} fill={color} opacity={0.7}><title>{`Decide ${r.decide} to ${r.notice}`}</title></rect>
            <line x1={x(r.notice)} x2={x(r.notice)} y1={y} y2={y + 16} stroke={color} strokeWidth={2}><title>{`Notice by ${r.notice}`}</title></line>
          </g>
        )
      })}
      <line x1={x(now)} x2={x(now)} y1={16} y2={H} stroke="currentColor" strokeDasharray="3 3" /><text x={x(now) + 3} y={H - 4} fontSize="10" fill="currentColor">today</text>
    </svg>
  )
}

export default function Renewals(_: ToolProps) {
  // Supplier names and values are commercially sensitive: kept in this browser only.
  const [b, setB, clear] = useLocalDraft<Book>(TOOL, EMPTY)
  const [out, setOut] = useState<'ics' | 'csv'>('ics')
  const [paste, setPaste] = useState('')
  const [errs, setErrs] = useState<string[]>([])
  const set = (x: Partial<Book>) => setB({ ...b, ...x })
  const setC = (i: number, x: Partial<Contract>) => set({ contracts: b.contracts.map((c, k) => (k === i ? { ...c, ...x } : c)) })
  const s = summary(b)
  const tips = checks(b)
  const n = (v: number, on: (x: number) => void, label: string) => <input aria-label={label} className="mono" type="number" min={0} value={v} onChange={(e) => on(Math.max(0, Number(e.target.value) || 0))} />

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setB(SAMPLE)} onClear={clear} />
      <div className="tool-grid">
        <Field label="Start reviewing this many days before the notice deadline">{(id) => <input id={id} className="mono" type="number" min={7} max={365} value={b.leadDays} onChange={(e) => set({ leadDays: Math.min(365, Math.max(7, Number(e.target.value) || 90)) })} />}</Field>
      </div>

      <details className="mb-small">
        <summary>Paste contracts from a spreadsheet</summary>
        <Field label="Rows" hint="Columns: supplier, service, category, owner, start date, term (months), auto-renew (yes/no), renewal term (months), notice (days), annual value, uplift %.">
          {(id) => <textarea id={id} rows={4} className="mono" value={paste} onChange={(e) => setPaste(e.target.value)} />}
        </Field>
        <button type="button" className="btn ghost sm" disabled={!paste.trim()} onClick={() => { const r = importRows(paste); setErrs(r.errors); set({ contracts: [...b.contracts, ...r.contracts] }) }}>Add these contracts</button>
        {errs.length > 0 && <ul className="itb-checks">{errs.map((e, i) => <li key={i} className="warn">{e}</li>)}</ul>}
      </details>

      <div className="table-wrap"><table className="result compact rt-edit rn-edit">
        <thead><tr><th>Supplier</th><th>Service</th><th>Category</th><th>Owner</th><th>Start</th><th>Term (months)</th><th>Auto-renews</th><th>Renews for (months)</th><th>Notice (days)</th><th>£ a year</th><th>Uplift %</th><th><span className="sr-only">Actions</span></th></tr></thead>
        <tbody>{b.contracts.map((c, i) => (
          <tr key={i}>
            <td><input aria-label="Supplier" value={c.supplier} onChange={(e) => setC(i, { supplier: e.target.value })} /></td>
            <td><input aria-label="Service" value={c.service} onChange={(e) => setC(i, { service: e.target.value })} /></td>
            <td><input aria-label="Category" value={c.category} onChange={(e) => setC(i, { category: e.target.value })} /></td>
            <td><input aria-label="Owner" value={c.owner} onChange={(e) => setC(i, { owner: e.target.value })} /></td>
            <td><input aria-label="Start" type="date" value={c.start} onChange={(e) => setC(i, { start: e.target.value })} /></td>
            <td>{n(c.termMonths, (v) => setC(i, { termMonths: v }), 'Term months')}</td>
            <td><input type="checkbox" aria-label="Auto-renews" checked={c.autoRenew} onChange={(e) => setC(i, { autoRenew: e.target.checked })} /></td>
            <td>{n(c.renewMonths, (v) => setC(i, { renewMonths: v }), 'Renewal months')}</td>
            <td>{n(c.noticeDays, (v) => setC(i, { noticeDays: v }), 'Notice days')}</td>
            <td>{n(c.annualValue, (v) => setC(i, { annualValue: v }), 'Annual value')}</td>
            <td>{n(c.upliftPct, (v) => setC(i, { upliftPct: v }), 'Uplift')}</td>
            <td><button type="button" className="btn ghost sm" aria-label={`Remove ${c.supplier}`} onClick={() => set({ contracts: b.contracts.filter((_, k) => k !== i) })}>✕</button></td>
          </tr>
        ))}</tbody>
      </table></div>
      <button type="button" className="btn ghost sm" onClick={() => set({ contracts: [...b.contracts, { supplier: 'New supplier', service: '', category: '', owner: '', start: iso(new Date()), termMonths: 12, autoRenew: true, renewMonths: 12, noticeDays: 30, annualValue: 0, upliftPct: 0 }] })}>+ Add a contract</button>

      {s.rows.length > 0 && (
        <>
          <div className="stat-row">
            <div className="stat"><span>Give notice now</span><strong className={s.actNow ? 'bad' : ''}>{s.actNow}</strong></div>
            <div className="stat"><span>Decide soon</span><strong>{s.decideSoon}</strong></div>
            <div className="stat"><span>Annual spend</span><strong>{gbp(s.annual)}</strong></div>
            <div className="stat"><span>Up for decision in 12 months</span><strong>{gbp(s.upForDecision)}</strong></div>
          </div>
          <Timeline rows={s.rows} />
          <p className="note">Pale bar: current term. Solid bar: the review window. Line: notice deadline.</p>
          <div className="table-wrap"><table className="result compact">
            <thead><tr><th>Supplier</th><th>Term ends</th><th>Give notice by</th><th>Status</th><th>What to do</th><th>Next year</th></tr></thead>
            <tbody>{s.rows.map((r) => (
              <tr key={r.index} className={r.status === 'act-now' || r.status === 'locked-in' ? 'on' : ''}>
                <td>{r.supplier}<br /><small className="muted">{r.service}</small></td><td>{r.termEnd || '–'}</td><td>{r.notice || '–'}</td>
                <td className={r.status === 'act-now' || r.status === 'locked-in' || r.status === 'ended' ? 'bad' : ''}>{STATUS[r.status]}</td><td>{r.why}</td>
                <td className="mono">{gbp(r.nextValue)}</td>
              </tr>
            ))}</tbody>
          </table></div>
        </>
      )}

      <h3>Checks</h3>
      <ul className="itb-checks">{tips.map((a, i) => <li key={i} className={a.level}>{a.text}</li>)}</ul>

      <div className="field"><span className="field-label">Output</span>
        <Segmented label="Output" value={out} onChange={(v) => setOut(v as typeof out)} options={[{ value: 'ics', label: 'Calendar with reminders (ICS)' }, { value: 'csv', label: 'Register (CSV)' }]} />
      </div>
      <OutputBox tool={TOOL} label={out === 'ics' ? 'iCalendar' : 'CSV'} value={out === 'ics' ? ics(b) : csv(b)} filename={out === 'ics' ? 'contract-renewals.ics' : 'contract-register.csv'} mime={out === 'ics' ? 'text/calendar' : 'text/csv'} minRows={10} />
      <p className="note">Each contract gets a review reminder and a notice-deadline reminder. Check the exact notice terms in each contract: some count working days, need notice in writing, or run to the end of a billing month. Runs in your browser; your contracts stay on this device.</p>
      <p className="note">Related: plan budgets with the <Link href="/apps/it-budget-planner">IT budget planner</Link>, and check suppliers meet their targets with the <Link href="/apps/sla-ola-builder">SLA and OLA builder</Link>.</p>
    </div>
  )
}
