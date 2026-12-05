'use client'
import { Field, OutputBox, Segmented, ToolBar, useUrlState, type ToolProps } from './kit'
import { AREAS, connect, needsAdminConsent, search } from './GraphPerms.data'

const TOOL = 'graph-permission-finder'

export default function GraphPerms({ query }: ToolProps) {
  const [s, set, reset] = useUrlState({ q: 'mail', area: 'all', type: 'delegated' }, query)
  const rows = search(s.q, s.area)
  const type = s.type === 'application' ? 'application' : 'delegated'

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset({ q: 'sign-in', area: 'all', type: 'application' })} onClear={() => reset({ q: '', area: 'all', type: 'delegated' })} share />
      <Field label="Search" hint="A task (send mail), an endpoint (/auditLogs/signIns) or a cmdlet (Get-MgUser)">
        {(id) => <input id={id} value={s.q} onChange={(e) => set({ q: e.target.value })} autoComplete="off" />}
      </Field>
      <div className="tool-grid">
        <div className="field"><span className="field-label">Area</span><Segmented label="Area" value={s.area} onChange={(v) => set({ area: v })} options={[{ value: 'all', label: 'All' }, ...AREAS.map((a) => ({ value: a, label: a }))]} /></div>
        <div className="field"><span className="field-label">Your app runs</span><Segmented label="Permission type" value={type} onChange={(v) => set({ type: v })} options={[{ value: 'delegated', label: 'As a signed-in user (delegated)' }, { value: 'application', label: 'As itself (application)' }]} /></div>
      </div>
      <div className="table-wrap" aria-live="polite">
        <table className="result compact">
          <thead><tr><th>Task</th><th>Request</th><th>Least-privileged permission</th><th>Admin consent</th><th>PowerShell</th></tr></thead>
          <tbody>
            {rows.map((c) => {
              const perm = type === 'delegated' ? c.delegated : c.application
              return (
                <tr key={c.what} className={perm ? '' : 'dim'}>
                  <td>{c.what}{c.note && <><br /><small className="muted">{c.note}</small></>}</td>
                  <td className="mono"><b>{c.method}</b> {c.path}</td>
                  <td className="mono">{perm ?? `Not supported as ${type}`}</td>
                  <td>{perm ? (needsAdminConsent(perm, type) ? 'Yes' : 'No') : '—'}</td>
                  <td className="mono">{c.cmdlet}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {rows.length === 0 && <p className="tool-empty">Nothing matches. Try “user”, “group”, “mail” or “device”.</p>}
      <OutputBox tool={TOOL} label="Connect with exactly these permissions" value={connect(rows, type)} minRows={2} wrap />
      <p className="note">Delegated permissions are limited to what the signed-in user can already do; application permissions apply to the whole tenant, so scope them (Sites.Selected, Exchange RBAC for Applications) wherever possible. From the Graph API reference, last checked Dec 2026; confirm on the endpoint’s page before granting.</p>
    </div>
  )
}
