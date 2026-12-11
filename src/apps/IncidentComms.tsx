'use client'
import { useState } from 'react'
import Link from '../components/Link'
import { Field, OutputBox, Segmented, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { AUDIENCES, CADENCE, EMPTY, SAMPLE, STAGES, checks, message, nextTime, pack, type Audience, type Spec, type Stage } from './IncidentComms.logic'

const TOOL = 'incident-comms-builder'

export default function IncidentComms(_: ToolProps) {
  // Incident details are sensitive, so they're kept in this browser only.
  const [s, setS, clear] = useLocalDraft<Spec>(TOOL, EMPTY)
  const [aud, setAud] = useState<Audience>('status')
  const [all, setAll] = useState(false)
  const set = (p: Partial<Spec>) => setS({ ...s, ...p })
  const now = new Date()
  const m = message(s, aud, s.stage, now)
  const c = checks(s, now)
  const cad = CADENCE[s.severity]
  const text = (k: keyof Spec, label: string, hint?: string, ph?: string) => <Field label={label} hint={hint}>{(id) => <input id={id} value={s[k] as string} placeholder={ph} onChange={(e) => set({ [k]: e.target.value } as Partial<Spec>)} />}</Field>
  const area = (k: keyof Spec, label: string, hint?: string, ph?: string) => <Field label={label} hint={hint}>{(id) => <textarea id={id} rows={2} value={s[k] as string} placeholder={ph} onChange={(e) => set({ [k]: e.target.value } as Partial<Spec>)} />}</Field>
  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setS({ ...SAMPLE })} onClear={clear} />
      <div className="field"><span className="field-label">Stage</span><Segmented label="Stage" value={s.stage} onChange={(v: Stage) => set({ stage: v })} options={STAGES.map((x) => ({ value: x.key, label: x.label }))} /></div>
      <div className="tool-grid">
        {text('service', 'Service, as customers know it', 'e.g. “online checkout”, not “payments-api”')}
        {text('org', 'Organisation name')}
        <Field label="Severity" hint={`Update ${cad.label}. Audience: ${cad.who}`}>{(id) => <select id={id} value={s.severity} onChange={(e) => { const sev = e.target.value as Spec['severity']; set({ severity: sev, nextMins: CADENCE[sev].mins }) }}>{Object.keys(CADENCE).map((k) => <option key={k}>{k}</option>)}</select>}</Field>
        {text('ref', 'Incident reference')}
        <Field label="Started">{(id) => <input id={id} type="datetime-local" value={s.started} onChange={(e) => set({ started: e.target.value })} />}</Field>
        {s.stage === 'resolved' && <Field label="Resolved">{(id) => <input id={id} type="datetime-local" value={s.resolvedAt} onChange={(e) => set({ resolvedAt: e.target.value })} />}</Field>}
        <Field label="Next update in (minutes)" hint={s.nextMins ? `That’s ${nextTime(s, now)} ${s.tz}` : 'No next update promised'}>{(id) => <input id={id} className="mono" type="number" min={0} step={5} value={s.nextMins} onChange={(e) => set({ nextMins: Math.max(0, Number(e.target.value) || 0) })} />}</Field>
        {text('tz', 'Time zone label')}
      </div>
      <h3>What’s happening, in plain words</h3>
      <div className="tool-grid bc-tool">
        {area('impact', 'What customers can’t do', 'Symptoms, not systems', 'Some card payments fail at the final step')}
        {area('affected', 'Who is affected', undefined, 'About 6 in 10 online payments; stores not affected')}
        {area('workaround', 'What they can do meanwhile')}
        {s.stage !== 'investigating' && area('cause', 'Cause, in plain words', 'Only once you’re confident')}
        {s.stage === 'identified' && area('fix', 'What you’re doing to fix it')}
        {s.stage === 'identified' && text('eta', 'Expected fix time', 'Leave blank if not confident', '10:00')}
      </div>
      <details className="mb-small">
        <summary>Contacts and internal details</summary>
        <div className="tool-grid bc-tool">
          {text('statusUrl', 'Status page URL')}{text('contact', 'Customer contact')}{text('owner', 'Incident manager')}
          {area('business', 'Business impact (executives only)', 'Revenue, SLAs, regulatory, reputation')}
          {area('decisions', 'Decisions needed from executives')}
        </div>
      </details>

      {c.length > 0 && <ul className="itb-checks">{c.map((x, i) => <li key={i} className={x.level}>{x.text}</li>)}</ul>}

      <div className="field"><span className="field-label">Audience</span><Segmented label="Audience" value={aud} onChange={setAud} options={AUDIENCES.map((a) => ({ value: a.key, label: a.label }))} /></div>
      {m.subject && <OutputBox tool={TOOL} label="Subject" value={m.subject} minRows={1} />}
      <OutputBox tool={TOOL} label={`${AUDIENCES.find((a) => a.key === aud)!.label}: ${STAGES.find((x) => x.key === s.stage)!.label}${aud === 'sms' ? ` (${m.body.length} characters)` : ''}`} value={m.body} filename={`${s.ref || 'incident'}-${aud}-${s.stage}.md`} mime="text/markdown" minRows={aud === 'sms' ? 3 : 8} wrap />
      <button type="button" className="btn ghost sm" onClick={() => setAll(!all)}>{all ? 'Hide' : 'Show'} all four stages for this audience</button>
      {all && <OutputBox tool={TOOL} label="Every stage (templates to prepare in advance)" value={pack(s, aud)} filename={`${aud}-incident-templates.md`} mime="text/markdown" minRows={16} wrap />}

      <h3>Update cadence</h3>
      <div className="table-wrap"><table className="result compact">
        <thead><tr><th>Severity</th><th>Update</th><th>Who hears</th></tr></thead>
        <tbody>{Object.entries(CADENCE).map(([k, v]) => <tr key={k} className={k === s.severity ? 'on' : undefined}><td className="mono">{k}</td><td>{v.label}</td><td>{v.who}</td></tr>)}</tbody>
      </table></div>
      <p className="note">Say what people can’t do, who is affected, what they can do meanwhile and when they’ll hear next. Share causes and fix times only once you’re confident, and never blame people or suppliers in public updates. Saved in this browser only. Set severity with the <Link href="/apps/incident-priority-matrix">incident priority matrix</Link>, and write it up afterwards with the <Link href="/apps/postmortem-generator">postmortem generator</Link>.</p>
    </div>
  )
}
