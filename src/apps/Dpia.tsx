'use client'
import { Check, Field, OutputBox, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { CRITERIA, assess, record } from './Dpia.logic'

const TOOL = 'dpia-screening'
type Draft = { project: string; owner: string; ticked: string[] }
const SAMPLE: Draft = { project: 'Vehicle telematics for drivers', owner: 'Data Protection Officer', ticked: ['i8', 'e3', 'e7'] }
const GROUPS: { id: 'art35' | 'ico' | 'edpb'; title: string; hint: string }[] = [
  { id: 'art35', title: 'UK GDPR Article 35(3): always needs a DPIA', hint: '' },
  { id: 'ico', title: 'ICO list of processing likely to be high risk', hint: '' },
  { id: 'edpb', title: 'EDPB criteria: two or more usually means a DPIA', hint: '' },
]
const TEXT = { required: 'A DPIA is required', likely: 'A DPIA is likely to be required', 'not-required': 'A DPIA isn’t required' }

export default function Dpia(_: ToolProps) {
  const [d, setD, clear] = useLocalDraft<Draft>('dpia-screening', SAMPLE)
  const r = assess(d.ticked)
  const toggle = (id: string, on: boolean) => setD({ ...d, ticked: on ? [...new Set([...d.ticked, id])] : d.ticked.filter((x) => x !== id) })

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setD(SAMPLE)} onClear={() => { clear(); setD({ project: '', owner: '', ticked: [] }) }} />
      <div className="tool-grid">
        <Field label="Project or processing activity">{(id) => <input id={id} value={d.project} onChange={(e) => setD({ ...d, project: e.target.value })} />}</Field>
        <Field label="Screened by">{(id) => <input id={id} value={d.owner} onChange={(e) => setD({ ...d, owner: e.target.value })} />}</Field>
      </div>
      {GROUPS.map((g) => (
        <fieldset key={g.id} className="field">
          <legend className="field-label">{g.title}</legend>
          {CRITERIA.filter((c) => c.group === g.id).map((c) => <Check key={c.id} label={c.q} hint={`e.g. ${c.example}`} checked={d.ticked.includes(c.id)} onChange={(v) => toggle(c.id, v)} />)}
        </fieldset>
      ))}
      <p className={`status ${r.verdict === 'not-required' ? 'good' : 'bad'}`} aria-live="polite"><b>{TEXT[r.verdict]}.</b> {r.reasons.join(' ')}</p>
      <OutputBox tool={TOOL} label="Screening record (Markdown)" value={record(d.project, d.owner, d.ticked)} filename="dpia-screening.md" mime="text/markdown" minRows={10} />
      <p className="note">Based on UK GDPR Article 35, the ICO’s DPIA guidance and the EDPB criteria (last checked Dec 2026). A screening helps you decide; it isn’t legal advice, and your DPO should agree the outcome. Saved in this browser only.</p>
    </div>
  )
}
