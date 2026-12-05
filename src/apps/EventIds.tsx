'use client'
import { useState } from 'react'
import { Check, Field, OutputBox, Segmented, ToolBar, useUrlState, type ToolProps } from './kit'
import { EVENTS, FAILURE_CODES, KERBEROS_CODES, LOGON_TYPES, TAG_LABEL } from './EventIds.data'
import { explainCode, key, kql, powershell, search, xpath } from './EventIds.logic'

const TOOL = 'windows-event-id-lookup'
const DEFAULTS = { q: '', tag: '', sel: 'Security:4625,Security:4740', out: 'ps', hours: 24, code: '' }

export default function EventIds({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(DEFAULTS, query)
  // Computer names are environment details (principle 1.4): kept in this page only, never in the share link.
  const [computer, setComputer] = useState('')
  const found = search(s.q, s.tag)
  const selected = s.sel.split(',').filter(Boolean)
  const chosen = EVENTS.filter((e) => selected.includes(key(e)))
  const toggle = (k: string, on: boolean) => set({ sel: (on ? [...selected, k] : selected.filter((x) => x !== k)).join(',') })
  const o = { hours: Math.min(8760, Math.max(1, s.hours || 24)), computer: computer.trim(), max: 500 }
  const out = s.out === 'xpath' ? xpath(chosen, o) : s.out === 'kql' ? kql(chosen, o) : powershell(chosen, o)
  const code = explainCode(s.code)

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset({ ...DEFAULTS, q: 'logon' })} onClear={() => reset({ ...DEFAULTS, sel: '' })} share />
      <div className="tool-grid">
        <Field label="Search" hint="An ID (4625) or words (lockout, service installed, RDP)">
          {(id) => <input id={id} type="search" className="mono" value={s.q} onChange={(e) => set({ q: e.target.value })} autoComplete="off" />}
        </Field>
        <Field label="Category">
          {(id) => <select id={id} value={s.tag} onChange={(e) => set({ tag: e.target.value })}><option value="">All ({EVENTS.length})</option>{Object.entries(TAG_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>}
        </Field>
      </div>

      <div className="ref-list">
        {found.length === 0 && <p className="muted">No match in this reference. Search Microsoft Learn for the ID and its log name.</p>}
        {found.map((e) => (
          <div key={key(e)} className="err-card">
            <h3><span className="mono">{e.id}</span> {e.title} {e.severity === 'high' && <span className="kind" style={{ color: 'var(--rose)' }}>watch</span>}</h3>
            <p style={{ margin: 0, fontSize: 13.5 }} className="muted mono">{e.log}{e.provider ? ` · ${e.provider}` : ''}</p>
            <p style={{ margin: 0 }}>{e.meaning}</p>
            {e.watch && <p style={{ margin: 0 }}><b>Look for:</b> {e.watch}</p>}
            <Check label="Add to the query" checked={selected.includes(key(e))} onChange={(v) => toggle(key(e), v)} />
          </div>
        ))}
      </div>

      <h3>Decode a code</h3>
      <Field label="Status, Sub Status, Kerberos failure code or logon type" hint="From 4625, 4776, 4771 or 4624, e.g. 0xC000006A, 0x18 or 10">
        {(id) => <input id={id} className="mono" value={s.code} onChange={(e) => set({ code: e.target.value })} placeholder="0xC000006A" style={{ maxWidth: 260 }} />}
      </Field>
      {s.code && <p className={code ? '' : 'muted'}>{code ?? 'Not in the list below. Search for it on Microsoft Learn.'}</p>}
      <details className="ca-section">
        <summary><span>All logon types and failure codes</span></summary>
        <div className="ca-section-body table-wrap">
          <table className="result compact"><tbody>
            {Object.entries(LOGON_TYPES).map(([k, v]) => <tr key={k}><td className="mono">Logon type {k}</td><td>{v}</td></tr>)}
            {Object.entries(FAILURE_CODES).map(([k, v]) => <tr key={k}><td className="mono">{k}</td><td>{v}</td></tr>)}
            {Object.entries(KERBEROS_CODES).map(([k, v]) => <tr key={k}><td className="mono">Kerberos {k}</td><td>{v}</td></tr>)}
          </tbody></table>
        </div>
      </details>

      <h3>Query {chosen.length ? `${chosen.length} event${chosen.length > 1 ? 's' : ''}` : ''}</h3>
      {chosen.length === 0 ? <p className="muted">Tick “Add to the query” on the events you want.</p> : (
        <>
          <p className="muted" style={{ marginTop: -6 }}>{chosen.map((e) => e.id).join(', ')} <button type="button" className="btn ghost sm" onClick={() => set({ sel: '' })}>Clear</button></p>
          <div className="tool-grid">
            <Field label="Last (hours)">{(id) => <input id={id} className="mono" inputMode="numeric" value={s.hours} onChange={(e) => set({ hours: Number(e.target.value) || 0 })} />}</Field>
            <Field label="Computer (optional)" hint="Remote computer for PowerShell; filter for KQL. Not added to the share link">{(id) => <input id={id} className="mono" value={computer} onChange={(e) => setComputer(e.target.value)} placeholder="DC01" />}</Field>
          </div>
          <Segmented label="Output" value={s.out} onChange={(v) => set({ out: v })} options={[{ value: 'ps', label: 'PowerShell' }, { value: 'xpath', label: 'Event Viewer XML' }, { value: 'kql', label: 'Sentinel / Log Analytics KQL' }]} />
          <OutputBox tool={TOOL} label={s.out === 'xpath' ? 'Paste into Filter Current Log → XML → Edit query manually' : s.out === 'kql' ? 'KQL' : 'PowerShell'} value={out} filename={s.out === 'ps' ? 'events.ps1' : s.out === 'kql' ? 'events.kql' : 'events.xml'} minRows={8} />
        </>
      )}
      <p className="note">Many Security events only appear when the matching advanced audit policy is enabled (for example process creation, object access and directory service changes). Domain logon and lockout events are logged on domain controllers, not the user’s PC.</p>
    </div>
  )
}
