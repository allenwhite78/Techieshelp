'use client'
import { useState } from 'react'
import Link from '../components/Link'
import { Check, Field, OutputBox, Segmented, SourceLinks, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { CLASSES, EMPTY, KINDS, LAST_CHECKED, ODPS_VERSION, SAMPLE, SOURCES, STATUSES, blocks, canvasHtml, checks, completeness, markdown, odps, type Cls, type Kind, type Spec, type Status } from './DataProduct.logic'

const TOOL = 'data-product-canvas'

export default function DataProduct(_: ToolProps) {
  // Product names, owners and systems describe your organisation, so this stays in your browser.
  const [s, setS, clear] = useLocalDraft<Spec>(TOOL, EMPTY)
  const [out, setOut] = useState<'md' | 'odps' | 'html'>('md')
  const set = (p: Partial<Spec>) => setS({ ...s, ...p })
  const txt = (k: keyof Spec, label: string, hint?: string, rows = 3, ph = '') => (
    <Field label={label} hint={hint}>{(id) => rows === 1
      ? <input id={id} value={String(s[k])} placeholder={ph} onChange={(e) => set({ [k]: e.target.value } as Partial<Spec>)} />
      : <textarea id={id} rows={rows} value={String(s[k])} placeholder={ph} onChange={(e) => set({ [k]: e.target.value } as Partial<Spec>)} />}</Field>
  )
  const c = completeness(s)
  const tips = checks(s)
  const bs = blocks(s)
  const value = out === 'md' ? markdown(s) : out === 'odps' ? odps(s) : canvasHtml(s)
  const file = (s.name || 'data-product').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'data-product'

  return (
    <div className="tool bc-tool">
      <ToolBar tool={TOOL} onSample={() => setS(SAMPLE)} onClear={clear} />
      <div className="tool-grid">
        <div>
          <h3>The product</h3>
          {txt('name', 'Name', undefined, 1, 'Customer 360')}
          {txt('domain', 'Domain', undefined, 1, 'Sales')}
          <div className="field"><span className="field-label">Type</span>
            <Segmented label="Type" value={s.kind} onChange={(v) => set({ kind: v as Kind })} options={(Object.keys(KINDS) as Kind[]).map((k) => ({ value: k, label: KINDS[k] }))} />
          </div>
          <div className="field"><span className="field-label">Status</span>
            <Segmented label="Status" value={s.status} onChange={(v) => set({ status: v as Status })} options={STATUSES.map((x) => ({ value: x, label: x[0].toUpperCase() + x.slice(1) }))} />
          </div>
          {txt('version', 'Version', undefined, 1, '1.0.0')}
          {txt('purpose', 'Purpose', 'The problem it solves, in one or two sentences.', 3)}
          {txt('consumers', 'Consumers', 'One per line: team: what they use it for.', 3, 'Finance: churn reporting')}
          {txt('useCases', 'Use cases', 'Decisions or processes it feeds, one per line.', 3)}
          {txt('limitations', 'Limitations', 'What it doesn’t do, known gaps, or what replaces it.', 2)}
          <h3>Data</h3>
          {txt('inputs', 'Input ports', 'One per line: name: source (contract id).', 3, 'crm_accounts: Dynamics 365 (contract crm-accounts v2)')}
          {txt('outputs', 'Output ports', 'One per line: name: type: location (contract id). Types: table, view, file, api, stream, dashboard, model.', 4, 'customer_profile: table: curated.customer_profile (contract cust-profile v1)')}
          {txt('entities', 'Data model', 'Key entities and their grain, one per line.', 3)}
        </div>
        <div>
          <h3>Service levels</h3>
          <Field label="Fresh within (hours)">{(id) => <input id={id} className="mono" type="number" min={0} step="any" value={s.freshnessHours} onChange={(e) => set({ freshnessHours: Math.max(0, Number(e.target.value) || 0) })} />}</Field>
          {txt('availability', 'Availability (%)', undefined, 1, '99.5')}
          {txt('quality', 'Quality rules', 'The checks consumers rely on, one per line.', 3)}
          <h3>Governance</h3>
          <div className="field"><span className="field-label">Classification</span>
            <Segmented label="Classification" value={s.classification} onChange={(v) => set({ classification: v as Cls })} options={CLASSES.map((x) => ({ value: x, label: x[0].toUpperCase() + x.slice(1) }))} />
          </div>
          <Check label="Contains personal data" checked={s.pii} onChange={(v) => set({ pii: v })} />
          {txt('retention', 'Retention', 'How long it’s kept and what happens after.', 2)}
          {txt('access', 'Access', 'How people request access and who approves.', 2)}
          <h3>Ownership and value</h3>
          {txt('owner', 'Owner', 'The one accountable person.', 1)}
          {txt('steward', 'Data steward', undefined, 1)}
          {txt('team', 'Team', undefined, 1)}
          {txt('support', 'Support', 'Channels, separated by commas.', 1, '#data-help, data@contoso.example')}
          {txt('metrics', 'Success measures', 'One per line.', 3)}
          <Field label="Run cost (£ a month)">{(id) => <input id={id} className="mono" type="number" min={0} value={s.costMonthly} onChange={(e) => set({ costMonthly: Math.max(0, Number(e.target.value) || 0) })} />}</Field>
          <Field label="Next review">{(id) => <input id={id} type="date" value={s.review} onChange={(e) => set({ review: e.target.value })} />}</Field>
        </div>
      </div>

      <h3>Canvas</h3>
      <div className="stat-row">
        <div className="stat"><span>Complete</span><strong>{c.pct}%</strong></div>
        <div className="stat"><span>Sections filled</span><strong>{c.filled} of {c.total}</strong></div>
        <div className="stat"><span>Warnings</span><strong className={tips.some((t) => t.level === 'warn') ? 'bad' : ''}>{tips.filter((t) => t.level === 'warn').length}</strong></div>
      </div>
      <div className="dpc-head"><strong>{s.name || 'Data product'}</strong> <span>{s.domain || 'Domain not set'} · {KINDS[s.kind]} · {s.status} · v{s.version.replace(/^v/, '')}</span></div>
      <div className="dpc-grid">
        {bs.map((b) => (
          <section key={b.id} className={`dpc-cell dpc-${b.id}`}>
            <h4>{b.title}</h4>
            {b.items.length ? <ul>{b.items.map((i, k) => <li key={k}>{i}</li>)}</ul> : <p className="dpc-empty">{b.prompt}</p>}
          </section>
        ))}
      </div>

      <h3>Checks</h3>
      <ul className="itb-checks">{tips.map((t, i) => <li key={i} className={t.level}>{t.text}</li>)}</ul>
      {c.missing.length > 0 && <p className="note">Still to fill: {c.missing.join(', ')}.</p>}

      <div className="field"><span className="field-label">Output</span>
        <Segmented label="Output" value={out} onChange={(v) => setOut(v as typeof out)} options={[{ value: 'md', label: 'Markdown' }, { value: 'odps', label: `ODPS ${ODPS_VERSION}` }, { value: 'html', label: 'Printable canvas' }]} />
      </div>
      <OutputBox tool={TOOL} label={out === 'md' ? 'Markdown' : out === 'odps' ? 'Open Data Product Standard YAML' : 'HTML page (A3 landscape)'} value={value} filename={out === 'md' ? `${file}.md` : out === 'odps' ? `${file}.odps.yaml` : `${file}-canvas.html`} mime={out === 'md' ? 'text/markdown' : out === 'odps' ? 'text/yaml' : 'text/html'} minRows={12} />
      <p className="note">{out === 'html' ? 'Download the page, open it in a browser and print or save as PDF. ' : ''}{out === 'odps' ? 'Ports without a contract id are marked TODO. ODPS field names checked against the Bitol standard in ' + LAST_CHECKED + '; validate against its JSON Schema before you publish. ' : ''}Runs in your browser; nothing is uploaded.<SourceLinks sources={SOURCES} /></p>
      <p className="note">Related: write the contract for each output port with the <Link href="/apps/data-contract-generator">data contract generator</Link> and its tests with the <Link href="/apps/data-quality-rules">data quality rules builder</Link>.</p>
    </div>
  )
}
