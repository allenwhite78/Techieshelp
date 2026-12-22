'use client'
import { Field, OutputBox, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { BLANK, KIND_LABEL, SAMPLE, checks, dur, languageCheck, markdown, metrics, type Action, type Doc, type Event, type EventKind, type Factor } from './Postmortem.logic'

const TOOL = 'postmortem-generator'

export default function Postmortem(_: ToolProps) {
  // Incident details are internal, so the draft is kept in this browser only.
  const [d, setD, clear] = useLocalDraft<Doc>(TOOL, BLANK)
  const set = (p: Partial<Doc>) => setD({ ...d, ...p })
  const setE = (i: number, p: Partial<Event>) => set({ events: d.events.map((e, k) => (k === i ? { ...e, ...p } : e)) })
  const setF = (i: number, p: Partial<Factor>) => set({ factors: d.factors.map((e, k) => (k === i ? { ...e, ...p } : e)) })
  const setA = (i: number, p: Partial<Action>) => set({ actions: d.actions.map((e, k) => (k === i ? { ...e, ...p } : e)) })
  const m = metrics(d)
  const blame = languageCheck(d)
  const warn = checks(d)
  const txt = (k: keyof Doc, label: string, hint?: string, rows = 3) => <Field label={label} hint={hint}>{(id) => <textarea id={id} rows={rows} value={d[k] as string} onChange={(e) => set({ [k]: e.target.value } as Partial<Doc>)} />}</Field>
  const x = (onClick: () => void, label: string) => <button type="button" className="btn ghost sm" aria-label={label} onClick={onClick}>✕</button>
  return (
    <div className="tool bc-tool">
      <ToolBar tool={TOOL} onSample={() => setD(SAMPLE)} onClear={clear} />
      <div className="tool-grid">
        <Field label="Title">{(id) => <input id={id} value={d.title} onChange={(e) => set({ title: e.target.value })} />}</Field>
        <Field label="Incident date">{(id) => <input id={id} type="date" value={d.date} onChange={(e) => set({ date: e.target.value })} />}</Field>
        <Field label="Severity">{(id) => <select id={id} value={d.severity} onChange={(e) => set({ severity: e.target.value })}>{['SEV1', 'SEV2', 'SEV3', 'SEV4'].map((s) => <option key={s}>{s}</option>)}</select>}</Field>
        <Field label="Status">{(id) => <select id={id} value={d.status} onChange={(e) => set({ status: e.target.value as Doc['status'] })}>{['Draft', 'In review', 'Final'].map((s) => <option key={s}>{s}</option>)}</select>}</Field>
        <Field label="Authors">{(id) => <input id={id} value={d.authors} onChange={(e) => set({ authors: e.target.value })} />}</Field>
      </div>
      {txt('summary', 'Summary', 'What happened, for how long, and the effect, in two or three sentences', 2)}
      <div className="tool-grid">{txt('impact', 'Impact', 'Numbers where you have them: failed requests, orders, money, SLA breach', 2)}<Field label="Who was affected">{(id) => <input id={id} value={d.usersAffected} onChange={(e) => set({ usersAffected: e.target.value })} />}</Field></div>

      <h3>Timeline</h3>
      <div className="stat-row">
        <div className="stat"><span className="stat-label">Time to detect</span><span className="stat-value mono">{dur(m.ttd)}</span></div>
        <div className="stat"><span className="stat-label">Time to mitigate</span><span className="stat-value mono">{dur(m.ttm)}</span></div>
        <div className="stat"><span className="stat-label">Time to resolve</span><span className="stat-value mono">{dur(m.ttr)}</span></div>
      </div>
      <div className="pm-list">{d.events.map((e, i) => (
        <div key={i} className="pm-event">
          <input aria-label="Time" type="datetime-local" value={e.at} onChange={(ev) => setE(i, { at: ev.target.value })} />
          <select aria-label="Event type" value={e.kind} onChange={(ev) => setE(i, { kind: ev.target.value as EventKind })}>{(Object.keys(KIND_LABEL) as EventKind[]).map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}</select>
          <input aria-label="What happened" value={e.text} onChange={(ev) => setE(i, { text: ev.target.value })} placeholder="What happened" />
          {x(() => set({ events: d.events.filter((_, k) => k !== i) }), 'Remove event')}
        </div>))}
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="btn ghost sm" onClick={() => set({ events: [...d.events, { at: d.events[d.events.length - 1]?.at ?? '', kind: d.events.length ? 'action' : 'start', text: '' }] })}>+ Add event</button>
          <button type="button" className="btn ghost sm" onClick={() => set({ events: [...d.events].sort((a, b) => (a.at || '').localeCompare(b.at || '')) })}>Sort by time</button>
        </div>
      </div>

      <h3>Why it happened</h3>
      <Field label="Trigger" hint="The event that set it off. Not the root cause: look for the conditions that let it cause harm">{(id) => <input id={id} value={d.trigger} onChange={(e) => set({ trigger: e.target.value })} />}</Field>
      <div className="pm-list">{d.factors.map((f, i) => (
        <div key={i} className="pm-factor">
          <select aria-label="Factor type" value={f.kind} onChange={(e) => setF(i, { kind: e.target.value as Factor['kind'] })}>{['Technical', 'Process', 'Detection', 'Change', 'Dependency', 'Communication'].map((k) => <option key={k}>{k}</option>)}</select>
          <input aria-label="Contributing factor" value={f.text} onChange={(e) => setF(i, { text: e.target.value })} placeholder="A condition that allowed this, or made it worse" />
          {x(() => set({ factors: d.factors.filter((_, k) => k !== i) }), 'Remove factor')}
        </div>))}
        <button type="button" className="btn ghost sm" onClick={() => set({ factors: [...d.factors, { kind: 'Technical', text: '' }] })}>+ Add contributing factor</button>
      </div>
      <div className="tool-grid">{txt('wentWell', 'What went well', 'One per line')}{txt('wentBadly', 'What didn’t go well', 'One per line')}{txt('lucky', 'Where we got lucky', 'One per line')}</div>

      <h3>Actions</h3>
      <div className="table-wrap"><table className="result itb-table">
        <thead><tr><th>Action</th><th>Type</th><th>Owner</th><th>Priority</th><th>Due</th><th>Ticket</th><th><span className="sr-only">Actions</span></th></tr></thead>
        <tbody>{d.actions.map((a, i) => (
          <tr key={i}>
            <td><input aria-label="Action" value={a.text} onChange={(e) => setA(i, { text: e.target.value })} /></td>
            <td><select aria-label="Type" value={a.type} onChange={(e) => setA(i, { type: e.target.value as Action['type'] })}>{['Prevent', 'Detect', 'Mitigate', 'Process'].map((k) => <option key={k}>{k}</option>)}</select></td>
            <td><input aria-label="Owner" value={a.owner} onChange={(e) => setA(i, { owner: e.target.value })} /></td>
            <td><select aria-label="Priority" value={a.priority} onChange={(e) => setA(i, { priority: e.target.value as Action['priority'] })}>{['P1', 'P2', 'P3'].map((k) => <option key={k}>{k}</option>)}</select></td>
            <td><input aria-label="Due" type="date" value={a.due} onChange={(e) => setA(i, { due: e.target.value })} /></td>
            <td><input aria-label="Ticket" value={a.ticket} onChange={(e) => setA(i, { ticket: e.target.value })} /></td>
            <td>{x(() => set({ actions: d.actions.filter((_, k) => k !== i) }), 'Remove action')}</td>
          </tr>))}</tbody>
      </table></div>
      <button type="button" className="btn ghost sm" onClick={() => set({ actions: [...d.actions, { text: '', type: 'Prevent', owner: '', due: '', priority: 'P2', ticket: '' }] })}>+ Add action</button>
      {txt('lessons', 'Lessons learned', 'One per line')}

      {blame.length > 0 && <div className="callout warning"><strong>Blameless language</strong>Found: {blame.map((b, i) => <code key={i} style={{ marginRight: 6 }}>{b}</code>)}. Describe what the system allowed and why the action made sense at the time, rather than what a person should have done.</div>}
      {warn.length > 0 && <ul className="vram-warn">{warn.map((w, i) => <li key={i}>{w}</li>)}</ul>}
      <OutputBox tool={TOOL} label="Postmortem (Markdown)" value={markdown(d)} filename={`postmortem-${d.date || 'draft'}.md`} mime="text/markdown" minRows={12} />
      <p className="note">Based on the blameless postmortem practice from the Google SRE book and PagerDuty’s incident response guide. Times are in your local time zone. Saved in this browser only.</p>
    </div>
  )
}
