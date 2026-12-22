'use client'
import { useState } from 'react'
import { Check, Field, OutputBox, Segmented, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { CASE_LABELS, PRESETS, awsScp, awsTagPolicy, azureDefinitions, gcpKey, keyFor, toAzureCli, toMarkdown, validate, type Case, type Spec, type Tag } from './TagStrategy.logic'

const TOOL = 'tag-strategy-builder'
const SAMPLE: Spec = { org: '', convention: 'pascal', enforce: 'audit', azure: true, aws: true, gcp: false, tags: PRESETS.standard.tags }
type Out = 'md' | 'azure' | 'azjson' | 'awstag' | 'scp'

export default function TagStrategy(_: ToolProps) {
  // Cost centres and team names are internal, so the standard stays in this browser.
  const [s, setS, clear] = useLocalDraft<Spec>('tags', SAMPLE)
  const [out, setOut] = useState<Out>('md')
  const set = (p: Partial<Spec>) => setS((x) => ({ ...x, ...p }))
  const setTag = (i: number, p: Partial<Tag>) => set({ tags: s.tags.map((t, j) => (j === i ? { ...t, ...p } : t)) })
  const { errors, warnings } = validate(s)
  const outputs: { value: Out; label: string; show: boolean }[] = [
    { value: 'md', label: 'Standard (Markdown)', show: true },
    { value: 'azure', label: 'Azure Policy (CLI)', show: s.azure },
    { value: 'azjson', label: 'Azure Policy (JSON)', show: s.azure },
    { value: 'awstag', label: 'AWS tag policy', show: s.aws },
    { value: 'scp', label: 'AWS SCP', show: s.aws && s.tags.some((t) => t.required) },
  ]
  const shown = outputs.filter((o) => o.show)
  const cur = shown.some((o) => o.value === out) ? out : 'md'
  const value = cur === 'md' ? toMarkdown(s) : cur === 'azure' ? toAzureCli(s) : cur === 'azjson' ? JSON.stringify(azureDefinitions(s), null, 2) : cur === 'awstag' ? JSON.stringify(awsTagPolicy(s), null, 2) : JSON.stringify(awsScp(s), null, 2)
  const file = { md: 'tagging-standard.md', azure: 'tagging-policy.sh', azjson: 'tagging-policy-definitions.json', awstag: 'tag-policy.json', scp: 'require-tags-scp.json' }[cur]

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setS(SAMPLE)} onClear={clear} />
      <div className="field">
        <span className="field-label">Start from</span>
        <div className="pill-row">{Object.entries(PRESETS).map(([k, p]) => <button key={k} type="button" className="pill" onClick={() => set({ tags: structuredClone(p.tags) })}>{p.label}</button>)}</div>
      </div>
      <div className="tool-grid">
        <Field label="Organisation" hint="Optional, for the document title">{(id) => <input id={id} value={s.org} onChange={(e) => set({ org: e.target.value })} />}</Field>
        <Field label="Key convention">{(id) => <select id={id} value={s.convention} onChange={(e) => set({ convention: e.target.value as Case })}>{(Object.keys(CASE_LABELS) as Case[]).map((c) => <option key={c} value={c}>{CASE_LABELS[c]}</option>)}</select>}</Field>
      </div>
      <div className="field" role="group" aria-label="Clouds">
        <span className="field-label">Clouds</span>
        <div className="pill-row">
          <Check label="Azure" checked={s.azure} onChange={(v) => set({ azure: v })} />
          <Check label="AWS" checked={s.aws} onChange={(v) => set({ aws: v })} />
          <Check label="Google Cloud" checked={s.gcp} onChange={(v) => set({ gcp: v })} />
        </div>
      </div>
      <Segmented label="Enforcement" value={s.enforce} onChange={(v) => set({ enforce: v })} options={[{ value: 'audit', label: 'Audit (report only)' }, { value: 'deny', label: 'Deny (block)' }]} />

      <div className="table-wrap">
        <table className="result compact">
          <thead><tr><th>Tag name</th><th>Key</th><th>Required</th><th>Allowed values</th><th>Example</th><th>Purpose</th><th><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>
            {s.tags.map((t, i) => (
              <tr key={i}>
                <td><input aria-label={`Tag ${i + 1} name`} value={t.name} onChange={(e) => setTag(i, { name: e.target.value })} style={{ minWidth: 130 }} /></td>
                <td className="mono">{keyFor(t.name, s.convention)}{s.gcp && gcpKey(t.name) !== keyFor(t.name, s.convention) && <><br /><small className="muted">GCP: {gcpKey(t.name)}</small></>}</td>
                <td><input type="checkbox" aria-label={`${t.name} required`} checked={t.required} onChange={(e) => setTag(i, { required: e.target.checked })} /></td>
                <td><input aria-label={`${t.name} allowed values`} placeholder="Any" value={t.values} onChange={(e) => setTag(i, { values: e.target.value })} style={{ minWidth: 150 }} /></td>
                <td><input aria-label={`${t.name} example`} value={t.example} onChange={(e) => setTag(i, { example: e.target.value })} style={{ minWidth: 110 }} /></td>
                <td><input aria-label={`${t.name} purpose`} value={t.purpose} onChange={(e) => setTag(i, { purpose: e.target.value })} style={{ minWidth: 200 }} /></td>
                <td><button type="button" className="btn ghost sm" aria-label={`Remove ${t.name}`} onClick={() => set({ tags: s.tags.filter((_, j) => j !== i) })}>✕</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="pill-row"><button type="button" className="btn ghost sm" onClick={() => set({ tags: [...s.tags, { name: '', required: false, values: '', example: '', purpose: '' }] })}>+ Tag</button></div>
      <p className="muted" style={{ fontSize: 14 }}>Allowed values are comma-separated. Leave empty to allow any value.</p>

      {warnings.length > 0 && <div className="callout tip"><strong>Suggestions</strong><ul style={{ margin: '6px 0 0', paddingLeft: 20 }}>{warnings.map((w) => <li key={w}>{w}</li>)}</ul></div>}
      {errors.length > 0 ? <div className="err-card" role="alert"><ul style={{ margin: 0, paddingLeft: 20 }}>{errors.map((e) => <li key={e}>{e}</li>)}</ul></div> : <>
        <Segmented label="Output" value={cur} onChange={setOut} options={shown.map(({ value: v, label }) => ({ value: v, label }))} />
        <OutputBox tool={TOOL} label={shown.find((o) => o.value === cur)?.label ?? ''} value={value} filename={file} minRows={14} />
      </>}
      <p className="note">
        Azure: required tags are enforced on resource groups and copied down to resources, so people tag once. AWS: the tag policy fixes key case and values, and the SCP blocks untagged EC2 launches; activate the tags for cost allocation in Billing.
        Start with Audit, fix what it finds, then switch to Deny. Your standard is saved in this browser only.
      </p>
    </div>
  )
}
