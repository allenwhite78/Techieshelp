'use client'
import { Field, OutputBox, Segmented, ToolBar, useUrlState, type ToolProps, SourceLinks } from './kit'
import { DEFAULT_RESOURCES, LAST_CHECKED, SOURCES, REGIONS, RESOURCES, generate, type Input } from './CloudNaming.logic'

const TOOL = 'cloud-naming'
const SAMPLE = { org: 'cto', workload: 'payroll', env: 'prod', region: 'uksouth', instance: 1, order: 'type-first', resources: DEFAULT_RESOURCES.join(',') }
const ENVS = ['prod', 'dev', 'test', 'uat', 'stg', 'shared', 'dr']

export default function CloudNaming({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(SAMPLE, query, '1', 'hash')
  const selected = s.resources.split(',').filter(Boolean)
  const input: Input = { org: s.org, workload: s.workload, env: s.env, region: s.region, instance: s.instance, order: s.order as Input['order'], resources: selected }
  const names = generate(input)
  const toggle = (k: string) => set({ resources: (selected.includes(k) ? selected.filter((x) => x !== k) : [...selected, k]).join(',') })
  const csv = ['resource,abbreviation,name,length,max_length,globally_unique', ...names.map((n) => `${n.rule.label},${n.rule.abbr},${n.name},${n.name.length},${n.rule.max},${n.rule.global ? 'yes' : 'no'}`)].join('\n')
  const tf = `locals {\n  names = {\n${names.map((n) => `    ${n.rule.key.padEnd(7)} = "${n.name}"`).join('\n')}\n  }\n}`

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset(SAMPLE)} onClear={() => reset({ ...SAMPLE, org: '', workload: '', resources: DEFAULT_RESOURCES.join(',') })} share />
      <div className="tool-grid">
        <Field label="Organisation / business unit (optional)" hint="Keep it to 2–4 letters">{(id) => <input id={id} className="mono" value={s.org} onChange={(e) => set({ org: e.target.value })} placeholder="cto" maxLength={10} />}</Field>
        <Field label="Workload or application" hint="Short, e.g. payroll, crm, web">{(id) => <input id={id} className="mono" value={s.workload} onChange={(e) => set({ workload: e.target.value })} placeholder="payroll" maxLength={30} />}</Field>
        <div className="field"><span className="field-label">Environment</span><div className="pill-row">{ENVS.map((e) => <button key={e} type="button" className={`pill ${s.env === e ? 'on' : ''}`} aria-pressed={s.env === e} onClick={() => set({ env: e })}>{e}</button>)}</div></div>
        <div className="tool-grid" style={{ gap: 12 }}>
          <Field label="Region">{(id) => <select id={id} value={s.region} onChange={(e) => set({ region: e.target.value })}>{REGIONS.map((r) => <option key={r.key} value={r.key}>{r.label} ({r.short})</option>)}</select>}</Field>
          <Field label="Instance">{(id) => <input id={id} type="number" min={1} max={999} value={s.instance} onChange={(e) => set({ instance: Math.max(1, Math.min(999, Number(e.target.value) || 1)) })} />}</Field>
        </div>
      </div>
      <div className="field">
        <span className="field-label">Pattern</span>
        <Segmented label="Pattern" value={s.order as Input['order']} onChange={(order) => set({ order })} options={[{ value: 'type-first', label: 'type-workload-env-region-001 (CAF)' }, { value: 'type-last', label: 'workload-env-region-001-type' }]} />
      </div>
      <div className="field">
        <span className="field-label">Resources ({selected.length})</span>
        <div className="pill-row">{RESOURCES.map((r) => <button key={r.key} type="button" className={`pill ${selected.includes(r.key) ? 'on' : ''}`} aria-pressed={selected.includes(r.key)} onClick={() => toggle(r.key)}>{r.label}</button>)}</div>
      </div>

      {names.length > 0 && (
        <div className="table-wrap">
          <table className="result" aria-live="polite">
            <thead><tr><th>Resource</th><th>Name</th><th>Length</th><th>Notes</th></tr></thead>
            <tbody>
              {names.map((n) => (
                <tr key={n.rule.key} className={n.problems.length ? 'bad' : ''}>
                  <td>{n.rule.label}</td>
                  <td className="mono accent">{n.name}</td>
                  <td className="mono">{n.name.length}/{n.rule.max}</td>
                  <td style={{ whiteSpace: 'normal', fontSize: 14 }}>
                    {[...n.problems, n.note, n.rule.global ? 'Globally unique: add a suffix if it’s taken' : '', n.rule.note].filter(Boolean).join(' · ')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="tool-cols">
        <OutputBox tool={TOOL} label="CSV" value={names.length ? csv : ''} filename="resource-names.csv" mime="text/csv" minRows={4} />
        <OutputBox tool={TOOL} label="Terraform locals" value={names.length ? tf : ''} filename="names.tf" minRows={4} />
      </div>
      <p className="note">Abbreviations follow Microsoft’s Cloud Adoption Framework. Length and character limits are from Azure’s naming rules (last checked {LAST_CHECKED}).<SourceLinks sources={SOURCES} /> Use tags, not names, for owner, cost centre and data classification.</p>
    </div>
  )
}
