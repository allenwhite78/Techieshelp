'use client'
import { Check, Field, OutputBox, Segmented, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { DEFAULTS, SYSTEMS, checklist, markdown, powershell, type Inputs } from './Jml.logic'

const TOOL = 'jml-access-checklist'

export default function Jml(_: ToolProps) {
  // Names and email addresses stay in this browser.
  const [i, setI, clear] = useLocalDraft<Inputs>('jml-checklist', DEFAULTS)
  const set = (p: Partial<Inputs>) => setI((x) => ({ ...x, ...p }))
  const items = checklist(i)
  const upnErr = i.upn && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(i.upn) ? 'Enter a user principal name, e.g. alex@contoso.com' : null

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setI(DEFAULTS)} onClear={() => { clear(); setI({ ...DEFAULTS, upn: '', manager: '', groups: '', oldGroups: '' }) }} />
      <Segmented label="Stage" value={i.stage} onChange={(v) => set({ stage: v })} options={[{ value: 'joiner', label: 'Joiner' }, { value: 'mover', label: 'Mover' }, { value: 'leaver', label: 'Leaver' }]} />
      <div className="tool-grid" style={{ marginTop: 10 }}>
        <Field label="User" error={upnErr}>{(id) => <input id={id} className="mono" value={i.upn} onChange={(e) => set({ upn: e.target.value.trim() })} />}</Field>
        <Field label="Manager">{(id) => <input id={id} className="mono" value={i.manager} onChange={(e) => set({ manager: e.target.value.trim() })} />}</Field>
        <div className="field"><span className="field-label">Role type</span><Segmented label="Role type" value={i.role} onChange={(v) => set({ role: v })} options={[{ value: 'standard', label: 'Standard' }, { value: 'manager', label: 'Manager' }, { value: 'admin', label: 'IT admin' }, { value: 'contractor', label: 'Contractor' }]} /></div>
        {i.stage === 'joiner' && <Field label="Licence SKU" hint="e.g. SPE_E3, SPB (Business Premium)">{(id) => <input id={id} className="mono" value={i.licenceSku} onChange={(e) => set({ licenceSku: e.target.value.replace(/[^\w-]/g, '') })} />}</Field>}
        {i.stage !== 'leaver' && <Field label={i.stage === 'mover' ? 'New groups' : 'Groups'} hint="One per line">{(id) => <textarea id={id} rows={2} value={i.groups} onChange={(e) => set({ groups: e.target.value })} />}</Field>}
        {i.stage === 'mover' && <Field label="Groups to remove" hint="One per line">{(id) => <textarea id={id} rows={2} value={i.oldGroups} onChange={(e) => set({ oldGroups: e.target.value })} />}</Field>}
      </div>
      <div className="field">
        <span className="field-label">Systems they use</span>
        <div className="check-grid">{SYSTEMS.map((s) => <Check key={s.key} label={s.label} checked={i.systems.includes(s.key)} onChange={(v) => set({ systems: v ? [...i.systems, s.key] : i.systems.filter((x) => x !== s.key) })} />)}</div>
        <Check label="Company laptop" checked={i.laptop} onChange={(v) => set({ laptop: v })} />
        <Check label="Phone with company data" checked={i.phone} onChange={(v) => set({ phone: v })} />
        {i.stage === 'leaver' && <Check label="Immediate or hostile leaver" checked={i.immediate} onChange={(v) => set({ immediate: v })} warn hint="Cut access at the moment the person is told" />}
      </div>
      <div className="table-wrap" aria-live="polite">
        <table className="result compact">
          <thead><tr><th>#</th><th>Step</th><th>Owner</th><th>When</th></tr></thead>
          <tbody>{items.map((x, k) => <tr key={k}><td className="mono">{k + 1}</td><td>{x.step}</td><td>{x.owner}</td><td>{x.when}</td></tr>)}</tbody>
        </table>
      </div>
      <OutputBox tool={TOOL} label="Checklist (Markdown, for a ticket)" value={markdown(i)} filename={`${i.stage}-checklist.md`} mime="text/markdown" minRows={6} />
      <OutputBox tool={TOOL} label="PowerShell (Microsoft Graph and Exchange Online)" value={upnErr ? '' : powershell(i)} filename={`${i.stage}.ps1`} minRows={12} />
      <p className="note">Drive access from groups tied to roles so movers lose old access automatically, and consider Entra ID Lifecycle Workflows to run these steps from HR dates. Review the commands before running them. Saved in this browser only.</p>
    </div>
  )
}
