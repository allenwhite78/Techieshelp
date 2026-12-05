'use client'
import { Field, OutputBox, Segmented, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { FIELDS, SAMPLE, completeness, markdown, type Hld as HldT } from './Hld.logic'

const TOOL = 'hld-generator'
const EMPTY: HldT = Object.fromEntries([...FIELDS.map((f) => [f.key, '']), ['name', ''], ['owner', ''], ['version', '0.1'], ['status', 'Draft']]) as HldT

export default function Hld(_: ToolProps) {
  // Design details can be confidential: they stay in this browser.
  const [h, setH, clear] = useLocalDraft<HldT>('hld-generator', SAMPLE)
  const set = (p: Partial<HldT>) => setH((x) => ({ ...x, ...p }))
  const c = completeness(h)
  let section = ''

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setH(SAMPLE)} onClear={() => { clear(); setH(EMPTY) }} />
      <div className="tool-grid">
        <Field label="Solution name">{(id) => <input id={id} value={h.name} onChange={(e) => set({ name: e.target.value })} />}</Field>
        <Field label="Owner">{(id) => <input id={id} value={h.owner} onChange={(e) => set({ owner: e.target.value })} />}</Field>
        <Field label="Version">{(id) => <input id={id} className="mono" value={h.version} onChange={(e) => set({ version: e.target.value })} />}</Field>
        <div className="field"><span className="field-label">Status</span><Segmented label="Status" value={h.status} onChange={(v) => set({ status: v })} options={[{ value: 'Draft', label: 'Draft' }, { value: 'For review', label: 'For review' }, { value: 'Approved', label: 'Approved' }]} /></div>
      </div>
      <div className="usage" aria-live="polite">
        <div className="usage-bar"><span style={{ width: `${c.pct}%` }} /></div>
        <small>{c.done} of {c.total} essential sections complete{c.missing.length ? `. Still needed: ${c.missing.join(', ')}.` : '. Ready for review.'}</small>
      </div>
      {FIELDS.map((f) => {
        const head = f.section !== section ? <h3 className="tool-section-title">{f.section}</h3> : null
        section = f.section
        return (
          <div key={f.key}>
            {head}
            <Field label={`${f.label}${f.required ? '' : ' (optional)'}`} hint={f.hint}>
              {(id) => <textarea id={id} rows={f.lines ?? 2} value={h[f.key]} onChange={(e) => set({ [f.key]: e.target.value } as Partial<HldT>)} />}
            </Field>
          </div>
        )
      })}
      <OutputBox tool={TOOL} label="High-level design (Markdown)" value={markdown(h)} filename={`${(h.name || 'hld').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-hld.md`} mime="text/markdown" minRows={14} />
      <p className="note">Empty sections become TODO prompts so reviewers can see what’s missing. Lines written as “a – b – c” in Components and Integrations become tables. Paste the Markdown into Confluence, SharePoint, a Git repo or Word. Saved in this browser only.</p>
    </div>
  )
}
