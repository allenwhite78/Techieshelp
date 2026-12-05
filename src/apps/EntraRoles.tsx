'use client'
import { useState } from 'react'
import { Field, OutputBox, Segmented, ToolBar, useUrlState, type ToolProps } from './kit'
import { AREAS, ROLES, pimCommand, search } from './EntraRoles.data'

const TOOL = 'entra-role-finder'

export default function EntraRoles({ query }: ToolProps) {
  const [s, set, reset] = useUrlState({ q: 'reset password', area: 'all' }, query)
  const [picked, setPicked] = useState<string | null>(null)
  const rows = search(s.q, s.area)
  const pickRole = picked && ROLES[picked] ? picked : null

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset({ q: 'bitlocker', area: 'all' })} onClear={() => reset({ q: '', area: 'all' })} share />
      <Field label="What does the admin need to do?" hint="e.g. reset MFA, read sign-in logs, release quarantine, assign licences">
        {(id) => <input id={id} value={s.q} onChange={(e) => set({ q: e.target.value })} autoComplete="off" />}
      </Field>
      <div className="field"><span className="field-label">Area</span><Segmented label="Area" value={s.area} onChange={(v) => set({ area: v })} options={[{ value: 'all', label: 'All' }, ...AREAS.map((a) => ({ value: a, label: a }))]} /></div>
      <p className="note" aria-live="polite">{rows.length} task{rows.length === 1 ? '' : 's'}</p>
      <div className="table-wrap">
        <table className="result compact">
          <thead><tr><th>Task</th><th>Least-privileged role</th><th>Also works</th></tr></thead>
          <tbody>
            {rows.map((t) => {
              const r = ROLES[t.least]
              return (
                <tr key={t.task}>
                  <td>{t.task}<br /><small className="muted">{t.area}{t.note ? ` · ${t.note}` : ''}</small></td>
                  <td>{r ? <button type="button" className={`pill ${pickRole === t.least ? 'on' : ''}`} onClick={() => setPicked(t.least)}>{t.least}</button> : t.least}{r?.privileged && <small className="bad-text"> privileged</small>}</td>
                  <td>{t.alternatives.length ? t.alternatives.join(', ') : '—'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {rows.length === 0 && <p className="tool-empty">No matching task. Try fewer words, such as “mailbox” or “licence”.</p>}
      {pickRole && (
        <>
          <dl className="kv">
            <dt>Role</dt><dd>{pickRole}{ROLES[pickRole].privileged ? ' (Microsoft marks this role as privileged)' : ''}</dd>
            <dt>Can</dt><dd>{ROLES[pickRole].scope}</dd>
          </dl>
          <OutputBox tool={TOOL} label="Make someone eligible through PIM (Microsoft Graph PowerShell)" value={pimCommand(pickRole, 'helpdesk.user@contoso.com')} minRows={8} />
        </>
      )}
      <p className="note">Assign roles as eligible through Privileged Identity Management (Entra ID P2) so people activate them only when needed, and use administrative units to limit user and group roles to part of the organisation. Based on Microsoft’s least-privileged-roles guidance, last checked Dec 2026.</p>
    </div>
  )
}
