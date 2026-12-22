'use client'
import { useState } from 'react'
import Link from '../components/Link'
import { Field, OutputBox, Segmented, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { EMPTY, PRIS, SAMPLE, blankTeam, chain, checks, csv, downtime, fmtH, fmtMin, ola, sla, type Credit, type Hours, type Pri, type Spec, type Team } from './SlaOla.logic'

const TOOL = 'sla-ola-builder'
const HOURS: { value: Hours; label: string }[] = [{ value: 'business', label: 'Business hours' }, { value: 'extended', label: 'Extended (7 days)' }, { value: '24x7', label: '24×7' }]
const KINDS: Record<Team['kind'], string> = { triage: 'Service desk (triage)', resolver: 'Resolver team', supplier: 'Supplier (contract)' }

export default function SlaOla(_: ToolProps) {
  // Service, team and supplier names are internal, so this stays in your browser.
  const [s, setS, clear] = useLocalDraft<Spec>(TOOL, EMPTY)
  const [out, setOut] = useState<string>('sla')
  const set = (x: Partial<Spec>) => setS({ ...s, ...x })
  const setTarget = (p: Pri, x: Partial<Spec['targets'][Pri]>) => set({ targets: { ...s.targets, [p]: { ...s.targets[p], ...x } } })
  const setTeam = (i: number, x: Partial<Team>) => set({ teams: s.teams.map((t, k) => (k === i ? { ...t, ...x } : t)) })
  const setTT = (i: number, p: Pri, x: Partial<Team['targets'][Pri]>) => setTeam(i, { targets: { ...s.teams[i].targets, [p]: { ...s.teams[i].targets[p], ...x } } })
  const setCredit = (i: number, x: Partial<Credit>) => set({ credits: s.credits.map((c, k) => (k === i ? { ...c, ...x } : c)) })
  const n = (v: number, on: (x: number) => void, label: string, step: number | string = 'any') => <input aria-label={label} className="mono" type="number" min={0} step={step} value={v} onChange={(e) => on(Math.max(0, Number(e.target.value) || 0))} />
  const d = downtime(s)
  const ch = chain(s)
  const tips = checks(s)
  const outs = [{ value: 'sla', label: 'SLA' }, ...s.teams.map((t, i) => ({ value: `t${i}`, label: t.kind === 'supplier' ? `UC: ${t.name}` : `OLA: ${t.name}` })), { value: 'csv', label: 'CSV' }]
  const cur = outs.some((o) => o.value === out) ? out : 'sla'
  const value = cur === 'sla' ? sla(s) : cur === 'csv' ? csv(s) : ola(s, s.teams[Number(cur.slice(1))])

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setS(SAMPLE)} onClear={clear} />
      <div className="tool-grid">
        <Field label="Service">{(id) => <input id={id} value={s.service} placeholder="Customer Portal" onChange={(e) => set({ service: e.target.value })} />}</Field>
        <Field label="Provider">{(id) => <input id={id} value={s.provider} onChange={(e) => set({ provider: e.target.value })} />}</Field>
        <Field label="Customer">{(id) => <input id={id} value={s.customer} placeholder="Customer Operations" onChange={(e) => set({ customer: e.target.value })} />}</Field>
        <div className="field"><span className="field-label">Service hours</span>
          <Segmented label="Service hours" value={s.hours} onChange={(v) => set({ hours: v as Hours })} options={HOURS} />
        </div>
        {s.hours !== '24x7' && <>
          <Field label="Day starts">{(id) => <input id={id} type="time" value={s.dayStart} onChange={(e) => set({ dayStart: e.target.value })} />}</Field>
          <Field label="Day ends">{(id) => <input id={id} type="time" value={s.dayEnd} onChange={(e) => set({ dayEnd: e.target.value })} />}</Field>
        </>}
        <Field label="Availability target (%)" hint={`Allows ${fmtMin(d.allowedMin)} unplanned downtime a month.`}>{(id) => <input id={id} className="mono" type="number" min={90} max={100} step="0.01" value={s.availability} onChange={(e) => set({ availability: Math.min(100, Math.max(0, Number(e.target.value) || 0)) })} />}</Field>
        <Field label="Maintenance window">{(id) => <input id={id} value={s.maintenanceWindow} onChange={(e) => set({ maintenanceWindow: e.target.value })} />}</Field>
        <Field label="Maintenance (hours a month)">{(id) => <input id={id} className="mono" type="number" min={0} value={s.maintenanceHours} onChange={(e) => set({ maintenanceHours: Math.max(0, Number(e.target.value) || 0) })} />}</Field>
      </div>

      <h3>Incident targets</h3>
      <div className="table-wrap"><table className="result compact qc-edit">
        <thead><tr><th>Priority</th><th>Response (minutes)</th><th>Resolution (hours)</th><th>% within target</th><th>Clock</th></tr></thead>
        <tbody>{PRIS.map((p) => (
          <tr key={p}><td>{p}</td>
            <td>{n(s.targets[p].response, (v) => setTarget(p, { response: v }), `${p} response`, 1)}</td>
            <td>{n(s.targets[p].resolve, (v) => setTarget(p, { resolve: v }), `${p} resolution`)}</td>
            <td>{n(s.targets[p].pct, (v) => setTarget(p, { pct: Math.min(100, v) }), `${p} percent`, 1)}</td>
            <td><select aria-label={`${p} clock`} value={s.targets[p].clock} onChange={(e) => setTarget(p, { clock: e.target.value as '24x7' | 'service' })}><option value="service">Service hours</option><option value="24x7">24×7</option></select></td>
          </tr>
        ))}</tbody>
      </table></div>

      <h3>Teams and suppliers behind the service</h3>
      {s.teams.map((t, i) => (
        <div key={i} className="sla-team">
          <div className="sla-team-head">
            <input aria-label="Team name" value={t.name} onChange={(e) => setTeam(i, { name: e.target.value })} />
            <select aria-label="Role" value={t.kind} onChange={(e) => setTeam(i, { kind: e.target.value as Team['kind'] })}>{Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
            <select aria-label="Hours" value={t.hours} onChange={(e) => setTeam(i, { hours: e.target.value as Hours })}>{HOURS.map((h) => <option key={h.value} value={h.value}>{h.label}</option>)}</select>
            <button type="button" className="btn ghost sm" aria-label={`Remove ${t.name}`} onClick={() => set({ teams: s.teams.filter((_, k) => k !== i) })}>✕</button>
          </div>
          <div className="table-wrap"><table className="result compact qc-edit">
            <thead><tr><th><span className="sr-only">Measure</span></th> {PRIS.map((p) => <th key={p}>{p}</th>)}</tr></thead>
            <tbody>
              <tr><td>{t.kind === 'triage' ? 'Pick up (min)' : 'Respond (min)'}</td>{PRIS.map((p) => <td key={p}>{n(t.targets[p].response, (v) => setTT(i, p, { response: v }), `${t.name} ${p} response`, 1)}</td>)}</tr>
              <tr><td>{t.kind === 'triage' ? 'Route (h)' : 'Resolve (h)'}</td>{PRIS.map((p) => <td key={p}>{n(t.targets[p].resolve, (v) => setTT(i, p, { resolve: v }), `${t.name} ${p} resolve`)}</td>)}</tr>
            </tbody>
          </table></div>
        </div>
      ))}
      <div className="btn-row">
        {(['triage', 'resolver', 'supplier'] as const).map((k) => <button key={k} type="button" className="btn ghost sm" onClick={() => set({ teams: [...s.teams, blankTeam(k)] })}>+ {KINDS[k]}</button>)}
      </div>

      {s.teams.some((t) => t.kind !== 'supplier') && (
        <>
          <h3>Does the chain fit?</h3>
          <div className="table-wrap"><table className="result compact">
            <thead><tr><th>Priority</th><th>Teams in sequence</th><th>OLA total</th><th>SLA</th><th>Slack</th></tr></thead>
            <tbody>{ch.map((c) => (
              <tr key={c.pri} className={c.used > c.sla ? 'on' : ''}>
                <td>{c.pri}</td><td>{c.parts.map((x) => `${x.team} ${fmtH(x.hours)}`).join(' → ')}</td><td>{fmtH(c.used)}</td><td>{fmtH(c.sla)}</td>
                <td className={c.margin < 0.2 ? 'bad' : ''}>{Math.round(c.margin * 100)}%</td>
              </tr>
            ))}</tbody>
          </table></div>
          <p className="note">Worst case: each team uses its full response and resolution time in turn. Suppliers work inside the resolver’s time, so they’re checked against it instead.</p>
        </>
      )}

      <details className="mb-small">
        <summary>Exclusions and service credits</summary>
        <Field label="Exclusions" hint="One per line.">{(id) => <textarea id={id} rows={4} value={s.exclusions} onChange={(e) => set({ exclusions: e.target.value })} />}</Field>
        <div className="table-wrap"><table className="result compact qc-edit">
          <thead><tr><th>Availability below (%)</th><th>Credit (% of monthly charge)</th><th><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>{s.credits.map((c, i) => (
            <tr key={i}><td>{n(c.below, (v) => setCredit(i, { below: v }), 'Below')}</td><td>{n(c.credit, (v) => setCredit(i, { credit: v }), 'Credit')}</td>
              <td><button type="button" className="btn ghost sm" aria-label="Remove credit" onClick={() => set({ credits: s.credits.filter((_, k) => k !== i) })}>✕</button></td></tr>
          ))}</tbody>
        </table></div>
        <button type="button" className="btn ghost sm" onClick={() => set({ credits: [...s.credits, { below: s.availability, credit: 5 }] })}>+ Add a credit tier</button>
      </details>

      <h3>Checks</h3>
      <ul className="itb-checks">{tips.map((t, i) => <li key={i} className={t.level}>{t.text}</li>)}</ul>

      <div className="field"><span className="field-label">Document</span>
        <Segmented label="Document" value={cur} onChange={setOut} options={outs} />
      </div>
      <OutputBox tool={TOOL} label={cur === 'csv' ? 'CSV' : 'Markdown'} value={value} filename={cur === 'csv' ? 'sla-targets.csv' : cur === 'sla' ? 'sla.md' : `${(s.teams[Number(cur.slice(1))]?.name || 'ola').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`} mime={cur === 'csv' ? 'text/csv' : 'text/markdown'} minRows={12} />
      <p className="note">A template to adapt, not a contract: have external SLAs and supplier terms reviewed. Runs in your browser; kept only on this device.</p>
      <p className="note">Related: work out downtime for any availability with the <Link href="/apps/sla-calculator">SLA uptime calculator</Link>, set priorities with the <Link href="/apps/incident-priority-matrix">incident priority matrix</Link>, and staff out-of-hours cover with the <Link href="/apps/oncall-rota-planner">on-call rota planner</Link>.</p>
    </div>
  )
}
