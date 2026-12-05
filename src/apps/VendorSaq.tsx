'use client'
import { useState } from 'react'
import { Field, OutputBox, Segmented, ToolBar, useUrlState, type ToolProps } from './kit'
import { DEFAULTS, TIER_TEXT, build, toCsv, toMarkdown, type Profile } from './VendorSaq.logic'

const TOOL = 'vendor-security-questionnaire'

export default function VendorSaq({ query }: ToolProps) {
  // The supplier name stays out of the share link; the risk profile is shareable.
  const [s, set, reset] = useUrlState({ service: DEFAULTS.service, data: DEFAULTS.data, access: DEFAULTS.access, critical: DEFAULTS.critical, volume: DEFAULTS.volume }, query)
  const [supplier, setSupplier] = useState(DEFAULTS.supplier)
  const [fmt, setFmt] = useState<'md' | 'csv'>('md')
  const p = { ...s, supplier } as Profile
  const b = build(p)
  const seg = <K extends keyof typeof s>(k: K, label: string, options: { value: string; label: string }[]) => (
    <div className="field"><span className="field-label">{label}</span><Segmented label={label} value={s[k] as string} onChange={(v) => set({ [k]: v } as Partial<typeof s>)} options={options} /></div>
  )

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => { reset(); setSupplier(DEFAULTS.supplier) }} share />
      <Field label="Supplier">{(id) => <input id={id} value={supplier} onChange={(e) => setSupplier(e.target.value)} />}</Field>
      {seg('service', 'What do they provide?', [{ value: 'saas', label: 'SaaS' }, { value: 'managed', label: 'Managed service' }, { value: 'software', label: 'Software' }, { value: 'hardware', label: 'Hardware' }, { value: 'professional', label: 'Consultancy' }])}
      {seg('data', 'Our data they’ll hold or see', [{ value: 'none', label: 'None' }, { value: 'internal', label: 'Internal' }, { value: 'personal', label: 'Personal data' }, { value: 'special', label: 'Special category' }, { value: 'payment', label: 'Payment cards' }])}
      {seg('access', 'Access to our systems', [{ value: 'none', label: 'None' }, { value: 'onsite', label: 'On site' }, { value: 'remote', label: 'Remote access' }, { value: 'admin', label: 'Admin rights' }])}
      {seg('critical', 'If they fail', [{ value: 'low', label: 'Minor impact' }, { value: 'medium', label: 'Disruption' }, { value: 'high', label: 'Critical service stops' }])}
      {seg('volume', 'Volume of records or people', [{ value: 'small', label: 'Small' }, { value: 'large', label: 'Large' }])}

      <p className={`status ${b.tier === 1 ? 'good' : 'bad'}`} aria-live="polite"><b>Risk tier {b.tier}</b>: the supplier {b.why.join(', ')}. {TIER_TEXT[b.tier]}</p>
      <p className="note">{b.questions.length} questions selected, each mapped to ISO 27001:2022 Annex A and, where relevant, Cyber Essentials.</p>
      <div className="table-wrap">
        <table className="result compact">
          <thead><tr><th>ID</th><th>Question</th><th>ISO 27001</th></tr></thead>
          <tbody>{b.questions.map((q) => <tr key={q.id}><td className="mono">{q.id}</td><td>{q.q}{q.evidence && <small className="muted"> Evidence: {q.evidence}</small>}</td><td className="mono">{q.iso}</td></tr>)}</tbody>
        </table>
      </div>
      <Segmented label="Export format" value={fmt} onChange={setFmt} options={[{ value: 'md', label: 'Document (Markdown)' }, { value: 'csv', label: 'Spreadsheet (CSV with answer columns)' }]} />
      <OutputBox tool={TOOL} label={fmt === 'md' ? 'Questionnaire' : 'CSV'} value={fmt === 'md' ? toMarkdown(p) : toCsv(p)} filename={`${(supplier || 'supplier').replace(/[^\w-]+/g, '-').toLowerCase()}-security-questionnaire.${fmt === 'md' ? 'md' : 'csv'}`} mime={fmt === 'csv' ? 'text/csv' : 'text/markdown'} minRows={10} />
      <p className="note">Ask for a certificate first: a current ISO 27001 or SOC 2 Type II report answers many questions, so you can focus on the gaps. Align the tiers with your own risk appetite and supplier policy.</p>
    </div>
  )
}
