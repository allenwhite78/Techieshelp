'use client'
import { useState } from 'react'
import { Check, Field, OutputBox, Segmented, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { DEFAULT_ANSWERS, DEFAULT_CONFIG, DEFAULT_TARGETS, IMPACT_HELP, PRESETS, P_LABEL, URGENCY_HELP, addTime, checks, classify, fmtDuration, matrixMarkdown, type Answers, type Config, type Priority } from './IncidentPriority.logic'

const TOOL = 'incident-priority-matrix'
const PCOL: Record<Priority, string> = { 1: 'var(--rose)', 2: 'var(--amber)', 3: 'var(--lime)', 4: 'var(--cyan)', 5: 'var(--muted)' }
const pad = (n: number) => String(n).padStart(2, '0')
const localInput = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
const fmt = (d: Date) => d.toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

export default function IncidentPriority(_: ToolProps) {
  // The matrix and targets are your organisation's policy, so they're kept in this browser.
  const [c, setC, clearC] = useLocalDraft<Config>(TOOL, DEFAULT_CONFIG)
  const [a, setA] = useState<Answers>(DEFAULT_ANSWERS)
  const [start, setStart] = useState('')
  const [view, setView] = useState<'classify' | 'configure'>('classify')
  const r = classify(a, c)
  const warn = checks(c)
  const t = c.targets[r.priority]
  const startDate = start ? new Date(start) : null
  const due = startDate && !Number.isNaN(startDate.getTime()) ? { response: addTime(startDate, t.response, t.hours, c.dayStart, c.dayEnd), resolution: addTime(startDate, t.resolution, t.hours, c.dayStart, c.dayEnd) } : null

  const setSize = (size: 3 | 4) => setC({ ...c, ...PRESETS[size] })
  const cycle = (i: number, j: number) => { const m = c.matrix.map((row) => [...row]) as Priority[][]; m[i][j] = ((m[i][j] % 5) + 1) as Priority; setC({ ...c, matrix: m }) }
  const setTarget = (p: Priority, patch: Partial<Config['targets'][Priority]>) => setC({ ...c, targets: { ...c.targets, [p]: { ...c.targets[p], ...patch } } })
  const setA2 = (patch: Partial<Answers>) => setA({ ...a, ...patch })

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => { setC(DEFAULT_CONFIG); setA({ users: 'site', critical: true, regulated: false, vip: false, workaround: false, growing: false, deadline: true, request: false }); setStart(localInput(new Date(2026, 11, 4, 16, 45))) }} onClear={() => { clearC(); setA(DEFAULT_ANSWERS); setStart('') }} />
      <Segmented label="Mode" value={view} onChange={setView} options={[{ value: 'classify', label: 'Classify an incident' }, { value: 'configure', label: 'Set up the matrix' }]} />

      <div className="ip-layout">
        <div>
          <div className="table-wrap"><table className="result compact ip-matrix">
            <thead><tr><th>Impact ↓ · Urgency →</th>{c.urgency.map((u, j) => <th key={j}>{u}</th>)}</tr></thead>
            <tbody>{c.matrix.map((row, i) => (
              <tr key={i}><th>{c.impact[i]}</th>{row.map((p, j) => {
                const hit = view === 'classify' && i === r.impact && j === r.urgency
                return <td key={j} className={hit ? 'hit' : undefined} style={{ '--pc': PCOL[p] } as React.CSSProperties}>
                  {view === 'configure' ? <button type="button" className="ip-cell" onClick={() => cycle(i, j)} aria-label={`${c.impact[i]} impact, ${c.urgency[j]} urgency: P${p}. Click to change`}>P{p}</button> : <span className="ip-cell">P{p}</span>}
                </td>
              })}</tr>))}</tbody>
          </table></div>
          {view === 'configure' && <p className="muted" style={{ fontSize: 14 }}>Click a cell to change its priority.</p>}
        </div>

        {view === 'classify' ? (
          <div className="ip-form">
            <Field label="Who is affected?">{(id) => <select id={id} value={a.users} onChange={(e) => setA2({ users: e.target.value as Answers['users'] })}><option value="org">The whole organisation or all customers</option><option value="site">A site, department or many users</option><option value="team">A team or small group</option><option value="one">One person</option></select>}</Field>
            <Check label="A business-critical service is affected" checked={a.critical} onChange={(critical) => setA2({ critical })} hint="Payments, orders, patient care, production lines…" />
            <Check label="Safety, security, legal or regulatory risk" checked={a.regulated} onChange={(regulated) => setA2({ regulated })} />
            <Check label="A VIP or customer-facing role" checked={a.vip} onChange={(vip) => setA2({ vip })} />
            <Check label="There is a workaround" checked={a.workaround} onChange={(workaround) => setA2({ workaround })} />
            <Check label="The damage is growing" checked={a.growing} onChange={(growing) => setA2({ growing })} hint="Spreading outage, data loss, money lost by the minute" />
            <Check label="A deadline is close" checked={a.deadline} onChange={(deadline) => setA2({ deadline })} hint="Payroll run, month end, a launch today" />
            <Check label="It’s really a service request" checked={a.request} onChange={(request) => setA2({ request })} />
          </div>
        ) : (
          <div className="ip-form">
            <Segmented label="Matrix size" value={String(c.size) as '3' | '4'} onChange={(v) => setSize(Number(v) as 3 | 4)} options={[{ value: '3', label: '3 × 3' }, { value: '4', label: '4 × 4' }]} />
            <div className="tool-grid">
              {c.impact.map((x, i) => <Field key={`i${i}`} label={`Impact ${i + 1}`} hint={IMPACT_HELP[c.size][i]}>{(id) => <input id={id} value={x} onChange={(e) => { const v = [...c.impact]; v[i] = e.target.value; setC({ ...c, impact: v }) }} />}</Field>)}
            </div>
            <div className="tool-grid">
              {c.urgency.map((x, i) => <Field key={`u${i}`} label={`Urgency ${i + 1}`} hint={URGENCY_HELP[c.size][i]}>{(id) => <input id={id} value={x} onChange={(e) => { const v = [...c.urgency]; v[i] = e.target.value; setC({ ...c, urgency: v }) }} />}</Field>)}
            </div>
          </div>
        )}
      </div>

      {view === 'classify' && <>
        <div className="callout ip-verdict" style={{ '--c': PCOL[r.priority] } as React.CSSProperties}>
          <strong>P{r.priority} · {P_LABEL[r.priority]}{t.major ? ' · major incident' : ''}</strong>
          Impact <b>{c.impact[r.impact]}</b> × urgency <b>{c.urgency[r.urgency]}</b>. Respond within {fmtDuration(t.response, t.hours)}, resolve within {fmtDuration(t.resolution, t.hours)}{t.update ? `, update every ${fmtDuration(t.update, t.hours)}` : ''}{t.hours === '24x7' ? ', around the clock' : ', in business hours'}.
          <ul>{r.reasons.map((x, i) => <li key={i}>{x}</li>)}</ul>
          {t.major && <p style={{ margin: '6px 0 0' }}>Invoke the major incident process: name an incident manager, open a bridge, and start stakeholder updates.</p>}
        </div>
        <div className="tool-grid">
          <Field label="Logged at" hint="To work out the due times">{(id) => <input id={id} type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} />}</Field>
          {due && <div className="stat"><span className="stat-label">Response due</span><span className="stat-value mf-small">{fmt(due.response)}</span></div>}
          {due && <div className="stat"><span className="stat-label">Resolution due</span><span className="stat-value mf-small">{fmt(due.resolution)}</span></div>}
        </div>
      </>}

      {view === 'configure' && <>
        <h3>Targets</h3>
        <div className="tool-grid">
          <Field label="Business day starts">{(id) => <input id={id} type="time" value={c.dayStart} onChange={(e) => setC({ ...c, dayStart: e.target.value })} />}</Field>
          <Field label="Business day ends">{(id) => <input id={id} type="time" value={c.dayEnd} onChange={(e) => setC({ ...c, dayEnd: e.target.value })} />}</Field>
        </div>
        <div className="table-wrap"><table className="result ip-targets">
          <thead><tr><th>Priority</th><th>Response (min)</th><th>Resolution (min)</th><th>Update every (min)</th><th>Hours</th><th>Major</th></tr></thead>
          <tbody>{([1, 2, 3, 4, 5] as Priority[]).map((p) => { const x = c.targets[p]; return (
            <tr key={p}><th style={{ color: PCOL[p] }}>P{p} {P_LABEL[p]}</th>
              {(['response', 'resolution', 'update'] as const).map((k) => <td key={k}><input aria-label={`P${p} ${k}`} type="number" className="mono" min={0} value={x[k]} onChange={(e) => setTarget(p, { [k]: Math.max(0, Number(e.target.value) || 0) })} /><small className="muted"> {fmtDuration(x[k], x.hours)}</small></td>)}
              <td><select aria-label={`P${p} hours`} value={x.hours} onChange={(e) => setTarget(p, { hours: e.target.value as '24x7' | 'business' })}><option value="24x7">24×7</option><option value="business">Business</option></select></td>
              <td><input type="checkbox" aria-label={`P${p} major incident`} checked={x.major} onChange={(e) => setTarget(p, { major: e.target.checked })} /></td>
            </tr>) })}</tbody>
        </table></div>
        <button type="button" className="btn ghost sm" onClick={() => setC({ ...c, targets: DEFAULT_TARGETS })}>Reset targets</button>
      </>}

      {warn.length > 0 && <div className="callout warning"><strong>Check your matrix</strong><ul>{warn.map((w, i) => <li key={i}>{w}</li>)}</ul></div>}
      <OutputBox tool={TOOL} label="Markdown" value={matrixMarkdown(c)} filename="incident-priority-matrix.md" mime="text/markdown" minRows={8} exports={{ image: true }} />
      <p className="note">Priority follows the ITIL impact × urgency model. Business-hours due times skip weekends and England and Wales bank holidays for 2026–27 (check gov.uk for later years). Your matrix and targets are saved in this browser only.</p>
    </div>
  )
}
