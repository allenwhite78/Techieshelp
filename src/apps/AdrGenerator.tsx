'use client'
import { Field, OutputBox, Segmented, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { EMPTY, SAMPLE, adrId, completeness, filename, toMadr, toNygard, type Adr, type Status } from './AdrGenerator.logic'

const TOOL = 'adr-generator'
const STATUSES: Status[] = ['Proposed', 'Accepted', 'Rejected', 'Deprecated', 'Superseded']

export default function AdrGenerator(_: ToolProps) {
  // Drafts stay in this browser only: decision records are often internal.
  const [d, setD, clear] = useLocalDraft<Adr & { format: 'madr' | 'nygard' }>('adr', { ...SAMPLE, format: 'madr' })
  const set = (p: Partial<Adr & { format: 'madr' | 'nygard' }>) => setD((x) => ({ ...x, ...p }))
  const setOpt = (i: number, p: Partial<Adr['options'][number]>) => set({ options: d.options.map((o, j) => (j === i ? { ...o, ...p } : o)) })
  const md = d.format === 'nygard' ? toNygard(d) : toMadr(d)
  const c = completeness(d)

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setD({ ...SAMPLE, format: d.format })} onClear={() => { clear(); setD({ ...EMPTY, format: d.format }) }} />

      <div className="tool-grid">
        <Field label="Title" hint="Short, starting with a verb: “Use…”, “Adopt…”, “Retire…”">{(id) => <input id={id} value={d.title} onChange={(e) => set({ title: e.target.value })} placeholder="Use PostgreSQL for the order service" />}</Field>
        <div className="tool-grid" style={{ gap: 12 }}>
          <Field label="Number">{(id) => <input id={id} type="number" min={0} value={d.number} onChange={(e) => set({ number: Math.max(0, Number(e.target.value) || 0) })} />}</Field>
          <Field label="Date">{(id) => <input id={id} type="date" value={d.date} onChange={(e) => set({ date: e.target.value })} />}</Field>
        </div>
      </div>
      <div className="field">
        <span className="field-label">Status</span>
        <Segmented label="Status" value={d.status} onChange={(status) => set({ status })} options={STATUSES.map((v) => ({ value: v, label: v }))} />
      </div>
      <div className="tool-grid">
        <Field label="Decision makers">{(id) => <input id={id} value={d.deciders} onChange={(e) => set({ deciders: e.target.value })} placeholder="Architecture review board" />}</Field>
        <Field label="Supersedes (optional)">{(id) => <input id={id} value={d.supersedes} onChange={(e) => set({ supersedes: e.target.value })} placeholder="ADR-0003" />}</Field>
      </div>
      <Field label="Context and problem" hint="What’s happening, what constraints apply, and why decide now?">{(id) => <textarea id={id} rows={4} value={d.context} onChange={(e) => set({ context: e.target.value })} />}</Field>
      <Field label="Decision drivers" hint="One per line">{(id) => <textarea id={id} rows={3} value={d.drivers} onChange={(e) => set({ drivers: e.target.value })} />}</Field>

      <div className="field">
        <span className="field-label">Options considered: pick the chosen one</span>
        <div style={{ display: 'grid', gap: 12 }}>
          {d.options.map((o, i) => (
            <fieldset key={i} className="err-card" style={{ margin: 0 }}>
              <legend className="sr-only">Option {i + 1}</legend>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <input type="radio" name="chosen" aria-label={`Choose option ${i + 1}`} checked={d.chosen === i} onChange={() => set({ chosen: i })} />
                <input aria-label={`Option ${i + 1} name`} value={o.name} onChange={(e) => setOpt(i, { name: e.target.value })} placeholder={`Option ${i + 1}`} style={{ flex: 1 }} />
                {d.options.length > 1 && <button type="button" className="btn ghost sm" aria-label={`Remove option ${i + 1}`} onClick={() => set({ options: d.options.filter((_, j) => j !== i), chosen: d.chosen >= i && d.chosen > 0 ? d.chosen - 1 : d.chosen })}>Remove</button>}
              </div>
              <div className="tool-grid" style={{ gap: 10 }}>
                <textarea aria-label={`Option ${i + 1} pros`} rows={2} value={o.pros} onChange={(e) => setOpt(i, { pros: e.target.value })} placeholder="Pros, one per line" />
                <textarea aria-label={`Option ${i + 1} cons`} rows={2} value={o.cons} onChange={(e) => setOpt(i, { cons: e.target.value })} placeholder="Cons, one per line" />
              </div>
            </fieldset>
          ))}
        </div>
        {d.options.length < 6 && <button type="button" className="btn ghost sm" style={{ marginTop: 8 }} onClick={() => set({ options: [...d.options, { name: '', pros: '', cons: '' }] })}>+ Add option</button>}
      </div>

      <Field label="Why this option" hint="The one or two reasons that tipped it">{(id) => <textarea id={id} rows={3} value={d.rationale} onChange={(e) => set({ rationale: e.target.value })} />}</Field>
      <div className="tool-grid">
        <Field label="Good consequences" hint="One per line">{(id) => <textarea id={id} rows={3} value={d.positive} onChange={(e) => set({ positive: e.target.value })} />}</Field>
        <Field label="Bad consequences / trade-offs" hint="One per line">{(id) => <textarea id={id} rows={3} value={d.negative} onChange={(e) => set({ negative: e.target.value })} />}</Field>
      </div>
      <Field label="Links" hint="Related ADRs, tickets, docs. One per line">{(id) => <textarea id={id} rows={2} value={d.links} onChange={(e) => set({ links: e.target.value })} />}</Field>

      <div className={`callout ${c.score === 100 ? 'tip' : 'info'}`} aria-live="polite">
        <strong>{adrId(d.number)} is {c.score}% complete</strong>
        {c.missing.length ? `Still missing: ${c.missing.join('; ')}.` : 'Everything a reviewer looks for is there.'}
      </div>

      <div className="field">
        <span className="field-label">Format</span>
        <Segmented label="Format" value={d.format} onChange={(format) => set({ format })} options={[{ value: 'madr', label: 'MADR 4' }, { value: 'nygard', label: 'Nygard (classic)' }]} />
      </div>
      <OutputBox tool={TOOL} label={filename(d)} value={md} filename={filename(d)} mime="text/markdown" minRows={14} />

      <p className="note">Your draft is saved in this browser only, so you can come back to it. It is never uploaded. Save the file as <span className="mono">docs/adr/{filename(d)}</span> next to the code it’s about.</p>
    </div>
  )
}
