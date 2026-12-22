'use client'
import { Field, OutputBox, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { SAMPLE, check, powershell, table, type Plan, type Ret, type Sens } from './Purview.logic'

const TOOL = 'purview-label-planner'
const NEW_S: Sens = { name: '', parent: '', tooltip: '', encrypt: false, footer: '', watermark: '', audience: '' }
const NEW_R: Ret = { name: '', years: 3, action: 'delete', trigger: 'modified', record: false }

export default function Purview(_: ToolProps) {
  const [p, setP, clear] = useLocalDraft<Plan>('purview-labels', SAMPLE)
  const setS = (k: number, v: Partial<Sens>) => setP((x) => ({ ...x, sens: x.sens.map((s, j) => (j === k ? { ...s, ...v } : s)) }))
  const setR = (k: number, v: Partial<Ret>) => setP((x) => ({ ...x, ret: x.ret.map((r, j) => (j === k ? { ...r, ...v } : r)) }))
  const issues = check(p)
  const errors = issues.filter((x) => x.level === 'error')
  const tops = p.sens.filter((s) => !s.parent).map((s) => s.name).filter(Boolean)

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setP(SAMPLE)} onClear={() => { clear(); setP({ org: '', sens: [{ ...NEW_S, name: 'General' }], ret: [] }) }} />
      <Field label="Organisation">{(id) => <input id={id} value={p.org} onChange={(e) => setP({ ...p, org: e.target.value })} />}</Field>
      <h3 className="tool-section-title">Sensitivity labels (in priority order, least sensitive first)</h3>
      <div className="table-wrap">
        <table className="result compact">
          <thead><tr><th>Label</th><th>Sub-label of</th><th>Tooltip</th><th>Encrypt</th><th>Who can open</th><th>Footer</th><th>Watermark</th><th><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>
            {p.sens.map((s, k) => (
              <tr key={k}>
                <td><input aria-label={`Label ${k + 1} name`} value={s.name} onChange={(e) => setS(k, { name: e.target.value })} /></td>
                <td><select aria-label={`Label ${k + 1} parent`} value={s.parent} onChange={(e) => setS(k, { parent: e.target.value })}><option value="">—</option>{tops.filter((t) => t !== s.name).map((t) => <option key={t} value={t}>{t}</option>)}</select></td>
                <td><input aria-label={`Label ${k + 1} tooltip`} value={s.tooltip} onChange={(e) => setS(k, { tooltip: e.target.value })} /></td>
                <td><input type="checkbox" aria-label={`Encrypt ${s.name}`} checked={s.encrypt} onChange={(e) => setS(k, { encrypt: e.target.checked })} /></td>
                <td><input aria-label={`Who can open ${s.name}`} value={s.audience} disabled={!s.encrypt} placeholder={s.encrypt ? 'Group or User-defined' : ''} onChange={(e) => setS(k, { audience: e.target.value })} /></td>
                <td><input aria-label={`Footer for ${s.name}`} value={s.footer} onChange={(e) => setS(k, { footer: e.target.value })} /></td>
                <td><input aria-label={`Watermark for ${s.name}`} value={s.watermark} onChange={(e) => setS(k, { watermark: e.target.value })} /></td>
                <td><button type="button" className="icon-btn" aria-label={`Remove ${s.name}`} onClick={() => setP({ ...p, sens: p.sens.filter((_, j) => j !== k) })}>×</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="tool-actions"><button type="button" className="btn ghost sm" onClick={() => setP({ ...p, sens: [...p.sens, { ...NEW_S }] })}>+ Sensitivity label</button></div>

      <h3 className="tool-section-title">Retention labels</h3>
      <div className="table-wrap">
        <table className="result compact">
          <thead><tr><th>Label</th><th>Years</th><th>Counted from</th><th>At the end</th><th>Record</th><th><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>
            {p.ret.map((r, k) => (
              <tr key={k}>
                <td><input aria-label={`Retention label ${k + 1}`} value={r.name} onChange={(e) => setR(k, { name: e.target.value })} /></td>
                <td><input aria-label={`Years for ${r.name}`} className="mono" inputMode="numeric" value={r.years} onChange={(e) => setR(k, { years: Number(e.target.value) || 0 })} style={{ width: 64 }} /></td>
                <td><select aria-label={`Start for ${r.name}`} value={r.trigger} onChange={(e) => setR(k, { trigger: e.target.value as Ret['trigger'] })}><option value="created">Creation</option><option value="modified">Last modified</option><option value="labelled">When labelled</option></select></td>
                <td><select aria-label={`Action for ${r.name}`} value={r.action} onChange={(e) => setR(k, { action: e.target.value as Ret['action'] })}><option value="delete">Delete</option><option value="review">Disposition review</option><option value="keep">Do nothing</option></select></td>
                <td><input type="checkbox" aria-label={`${r.name} is a record`} checked={r.record} onChange={(e) => setR(k, { record: e.target.checked })} /></td>
                <td><button type="button" className="icon-btn" aria-label={`Remove ${r.name}`} onClick={() => setP({ ...p, ret: p.ret.filter((_, j) => j !== k) })}>×</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="tool-actions"><button type="button" className="btn ghost sm" onClick={() => setP({ ...p, ret: [...p.ret, { ...NEW_R }] })}>+ Retention label</button></div>

      <ul className="findings" aria-live="polite">
        {issues.length === 0 && <li className="ok">No problems found in the plan.</li>}
        {issues.map((x) => <li key={x.msg} className={x.level === 'error' ? 'bad' : 'warn'}>{x.msg}</li>)}
      </ul>
      <p className="note">Marking a label as a record locks content against editing and deletion until the period ends; use it only where you must prove content wasn’t changed.</p>
      <OutputBox tool={TOOL} label="Plan summary (Markdown)" value={errors.length ? '' : table(p)} filename="purview-label-plan.md" mime="text/markdown" minRows={8} />
      <OutputBox tool={TOOL} label="Create it with PowerShell" value={errors.length ? '' : powershell(p)} placeholder="Fix the errors to generate the script" filename="purview-labels.ps1" minRows={12} />
      <p className="note">Test labels with a pilot group before publishing to everyone: encryption changes who can open files, and record labels can’t simply be removed. Sensitivity labels need Microsoft 365 E3 or E5 (or the Purview add-ons) for automatic labelling. Saved in this browser only.</p>
    </div>
  )
}
