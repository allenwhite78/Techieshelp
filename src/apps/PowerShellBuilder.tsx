'use client'
import { useState } from 'react'
import { Check, Field, OutputBox, ToolBar, useUrlState, type ToolProps } from './kit'
import { LAST_CHECKED, TASKS, buildScript, taskByKey, validate, type Values } from './PowerShellBuilder.logic'

const TOOL = 'powershell-admin-builder'
const GROUPS = [...new Set(TASKS.map((t) => t.group))]
const SAMPLE_VALUES: Values = { mailbox: 'sales@contoso.com', user: 'jane.doe@contoso.com', target: 'manager@contoso.com', manager: 'manager@contoso.com', group: 'SG-Finance-Users', rights: 'Reviewer', sku: 'SPE_E3', location: 'GB', message: 'I’m out of the office. For anything urgent, contact the service desk.', recipient: 'jane.doe@contoso.com', days: '2' }

export default function PowerShellBuilder({ query }: ToolProps) {
  // Only the task goes in the share link: addresses stay on this device.
  const [s, set] = useUrlState({ task: 'full-access' }, query)
  const task = taskByKey(s.task)
  const [values, setValues] = useState<Values>(SAMPLE_VALUES)
  const [remove, setRemove] = useState(false)
  const [whatIf, setWhatIf] = useState(false)
  const errors = validate(task, values)
  const ok = Object.keys(errors).length === 0
  const script = ok ? buildScript(task, values, { remove, whatIf }) : ''
  const setV = (k: string, val: string) => setValues((prev) => ({ ...prev, [k]: val }))

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setValues(SAMPLE_VALUES)} onClear={() => setValues({})} share />

      <Field label="Task">
        {(id) => (
          <select id={id} value={task.key} onChange={(e) => { set({ task: e.target.value }); setRemove(false) }}>
            {GROUPS.map((g) => <optgroup key={g} label={g}>{TASKS.filter((t) => t.group === g).map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}</optgroup>)}
          </select>
        )}
      </Field>
      <p className="muted" style={{ marginTop: -6 }}>{task.summary} <span className="mono" style={{ fontSize: 12.5 }}>· {task.module === 'exo' ? 'Exchange Online PowerShell' : 'Microsoft Graph PowerShell'}</span></p>

      <div className="tool-grid">
        {task.fields.map((f) => {
          const val = values[f.key] ?? ''
          if (f.type === 'bool') return (
            <div className="field" key={f.key}><Check label={f.label} checked={val !== 'false'} onChange={(c) => setV(f.key, c ? 'true' : 'false')} hint={f.hint} /></div>
          )
          return (
            <Field key={f.key} label={`${f.label}${f.optional ? ' (optional)' : ''}`} hint={f.hint} error={errors[f.key] ?? null} className={f.type === 'multiline' ? 'span-2' : undefined}>
              {(id) => f.type === 'select'
                ? <select id={id} value={val || f.options![0].value} onChange={(e) => setV(f.key, e.target.value)}>{f.options!.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
                : f.type === 'multiline'
                  ? <textarea id={id} rows={3} value={val} onChange={(e) => setV(f.key, e.target.value)} placeholder={f.placeholder} />
                  : <input id={id} className="mono" type={f.type === 'date' ? 'datetime-local' : 'text'} value={val} onChange={(e) => setV(f.key, e.target.value)} placeholder={f.placeholder} autoComplete="off" spellCheck={false} />}
            </Field>
          )
        })}
      </div>

      <div className="pill-row">
        {task.removable && <Check label="Remove instead of add" checked={remove} onChange={setRemove} warn={remove} />}
        {task.whatIf && <Check label="Dry run (-WhatIf)" checked={whatIf} onChange={setWhatIf} hint="Shows what would change without changing it" />}
      </div>

      <OutputBox tool={TOOL} label="PowerShell" value={script} filename={`${task.key}.ps1`} minRows={10} />
      {!ok && <p className="muted">Fill in the highlighted fields to generate the script.</p>}

      <p className="note">
        Uses the ExchangeOnlineManagement and Microsoft.Graph modules (PowerShell 7 recommended). Sign in with an account that has the right admin role, such as Exchange Administrator or User Administrator; Graph asks you to consent to the listed scopes the first time.
        Addresses you type stay in your browser and aren’t added to the share link. Cmdlets checked against Microsoft Learn, {LAST_CHECKED}. Always run with -WhatIf first in production.
      </p>
    </div>
  )
}
