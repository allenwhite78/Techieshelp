'use client'
import { useState } from 'react'
import { Field, OutputBox, Segmented, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { CATEGORIES, EMPTY, SAMPLE, checks, money, renewals, summarise, toCsv, toMarkdown, type Budget, type Line } from './ItBudget.logic'

const TOOL = 'it-budget-planner'
const COLS = ['var(--violet)', 'var(--cyan)', 'var(--amber)', 'var(--lime)', 'var(--rose)', 'var(--blue)', 'var(--muted)', 'var(--violet)', 'var(--cyan)', 'var(--amber)']
const thisMonth = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` }

export default function ItBudget(_: ToolProps) {
  // Budgets are confidential: kept in this browser only.
  const [b, setB, clear] = useLocalDraft<Budget>(TOOL, EMPTY)
  const [from, setFrom] = useState(thisMonth())
  const [out, setOut] = useState<'md' | 'csv'>('md')
  const set = (p: Partial<Budget>) => setB({ ...b, ...p })
  const setL = (i: number, p: Partial<Line>) => set({ lines: b.lines.map((l, k) => (k === i ? { ...l, ...p } : l)) })
  const s = summarise(b)
  const ren = renewals(b, from)
  const maxRen = Math.max(1, ...ren.map((r) => r.total))
  const cur = b.currency
  const num = (k: keyof Budget, label: string, hint?: string) => <Field label={label} hint={hint}>{(id) => <input id={id} className="mono" type="number" min={0} value={b[k] as number} onChange={(e) => set({ [k]: Math.max(0, Number(e.target.value) || 0) } as Partial<Budget>)} />}</Field>
  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => { setB(SAMPLE); setFrom('2027-04') }} onClear={clear} />
      <div className="tool-grid">
        <Field label="Organisation">{(id) => <input id={id} value={b.org} onChange={(e) => set({ org: e.target.value })} />}</Field>
        <Field label="Financial year">{(id) => <input id={id} value={b.year} onChange={(e) => set({ year: e.target.value })} />}</Field>
        <Field label="Currency symbol">{(id) => <input id={id} value={b.currency} maxLength={3} onChange={(e) => set({ currency: e.target.value })} />}</Field>
        {num('depYears', 'Depreciate capex over (years)')}
      </div>
      <div className="tool-grid">
        {num('users', 'Users')}{num('devices', 'Devices')}{num('itStaff', 'IT staff (FTE)')}{num('revenue', 'Revenue (optional)', 'For IT spend as a share of revenue')}
      </div>

      <h3>Budget lines</h3>
      <div className="table-wrap"><table className="result itb-table">
        <thead><tr><th>Item</th><th>Category</th><th>Run / change</th><th>Opex / capex</th><th>Annual ({cur})</th><th>Renews</th><th>Owner</th><th><span className="sr-only">Actions</span></th></tr></thead>
        <tbody>{b.lines.map((l, i) => (
          <tr key={i}>
            <td><input aria-label="Item" value={l.name} onChange={(e) => setL(i, { name: e.target.value })} /></td>
            <td><select aria-label="Category" value={l.category} onChange={(e) => setL(i, { category: e.target.value as Line['category'] })}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></td>
            <td><select aria-label="Run or change" value={l.kind} onChange={(e) => setL(i, { kind: e.target.value as Line['kind'] })}><option value="run">Run</option><option value="change">Change</option></select></td>
            <td><select aria-label="Opex or capex" value={l.spend} onChange={(e) => setL(i, { spend: e.target.value as Line['spend'] })}><option value="opex">Opex</option><option value="capex">Capex</option></select></td>
            <td><input aria-label="Annual cost" className="mono" type="number" min={0} value={l.annual} onChange={(e) => setL(i, { annual: Math.max(0, Number(e.target.value) || 0) })} /></td>
            <td><input aria-label="Renewal month" type="month" value={l.renewal} onChange={(e) => setL(i, { renewal: e.target.value })} /></td>
            <td><input aria-label="Owner" value={l.owner} onChange={(e) => setL(i, { owner: e.target.value })} /></td>
            <td><button type="button" className="btn ghost sm" aria-label={`Remove ${l.name || 'line'}`} onClick={() => set({ lines: b.lines.filter((_, k) => k !== i) })}>✕</button></td>
          </tr>))}</tbody>
      </table></div>
      <button type="button" className="btn ghost sm" onClick={() => set({ lines: [...b.lines, { name: '', category: 'Software & SaaS', kind: 'run', spend: 'opex', annual: 0, renewal: '', owner: '' }] })}>+ Add line</button>

      <div className="stat-row">
        <div className="stat"><span className="stat-label">Total</span><span className="stat-value mono">{money(s.total, cur)}</span></div>
        <div className="stat"><span className="stat-label">P&amp;L charge</span><span className="stat-value mono">{money(s.pnl, cur)}</span></div>
        <div className="stat"><span className="stat-label">Per user</span><span className="stat-value mono">{money(s.perUser, cur)}</span></div>
        <div className="stat"><span className="stat-label">Per device</span><span className="stat-value mono">{money(s.perDevice, cur)}</span></div>
        <div className="stat"><span className="stat-label">Run / change</span><span className="stat-value mono">{s.total ? `${Math.round((s.run / s.total) * 100)} / ${Math.round((s.change / s.total) * 100)}` : '–'}</span></div>
      </div>
      {s.total > 0 && <>
        <div className="vram-bar" role="img" aria-label="Spend by category">{s.byCat.map((x, i) => <span key={x.c} style={{ width: `${(x.v / s.total) * 100}%`, background: COLS[i % COLS.length] }} title={`${x.c} ${money(x.v, cur)}`} />)}</div>
        <p className="vram-legend">{s.byCat.map((x, i) => <span key={x.c} style={{ display: 'contents' }}><span style={{ background: COLS[i % COLS.length] }} />{x.c} {money(x.v, cur)} ({Math.round((x.v / s.total) * 100)}%) </span>)}</p>
      </>}
      <ul className="itb-checks">{checks(b, s).map((c, i) => <li key={i} className={c.level}>{c.msg}</li>)}</ul>

      <h3>Renewals</h3>
      <Field label="Starting from">{(id) => <input id={id} type="month" value={from} onChange={(e) => setFrom(e.target.value || thisMonth())} style={{ maxWidth: 200 }} />}</Field>
      <div className="itb-ren">{ren.map((r) => (
        <div key={r.key} title={r.items.map((x) => x.name).join(', ')}>
          <span className="bar" style={{ height: `${(r.total / maxRen) * 100}%` }} />
          <small>{r.label}</small>
          {r.total > 0 && <b className="mono">{money(r.total, cur)}</b>}
        </div>))}</div>
      <ul className="itb-renlist">{ren.filter((r) => r.items.length).map((r) => <li key={r.key}><b>{r.label}:</b> {r.items.map((x) => x.name).join(', ')}. Review notice periods 3 months before.</li>)}</ul>

      <Segmented label="Export" value={out} onChange={setOut} options={[{ value: 'md', label: 'Summary (Markdown)' }, { value: 'csv', label: 'Lines (CSV)' }]} />
      <OutputBox tool={TOOL} label={out === 'md' ? 'Markdown' : 'CSV'} value={out === 'md' ? toMarkdown(b, s, from) : toCsv(b)} filename={out === 'md' ? 'it-budget.md' : 'it-budget.csv'} mime={out === 'md' ? 'text/markdown' : 'text/csv'} minRows={10} />
      <p className="note">Benchmarks are indicative ranges from published surveys and vary widely by sector, size and how much is outsourced: use them as prompts for questions, not targets. Saved in this browser only.</p>
    </div>
  )
}
