'use client'
import { useState } from 'react'
import { Check, Field, OutputBox, SourceLinks, ToolBar, useUrlState, type ToolProps } from './kit'
import { GROUP_ORDER, LAST_CHECKED, MODULE_NAMES, SOURCES, TASKS, buildScript, modulesOf, searchTasks, taskByKey, validate, type Values } from './PowerShellBuilder.logic'

const TOOL = 'powershell-admin-builder'
const GROUPS = [...new Set([...GROUP_ORDER, ...TASKS.map((t) => t.group)])]
const SAMPLE_VALUES: Values = {
  mailbox: 'sales@contoso.com', user: 'jane.doe@contoso.com', target: 'manager@contoso.com', manager: 'manager@contoso.com', owner: 'manager@contoso.com',
  group: 'SG-Finance-Users', dl: 'sales-team@contoso.com', rights: 'Reviewer', sku: 'SPE_E3', location: 'GB', recipient: 'jane.doe@contoso.com',
  message: 'I’m out of the office. For anything urgent, contact the service desk.',
  name: 'Sales Enquiries', address: 'enquiries@contoso.com', alias: 'hello@contoso.com', first: 'Jane', last: 'Doe', email: 'jo@fabrikam.com',
  source: 'sam.smith@contoso.com', newupn: 'jane.smith@contoso.com', tenant: 'contoso', site: 'https://contoso.sharepoint.com/sites/finance',
  team: 'Finance', device: 'LAPTOP-7F3K2', domain: 'contoso.com', policy: 'Default MRM Policy', rule: 'Move to RSS Feeds',
  members: 'jane.doe@contoso.com', users: 'jane.doe@contoso.com', rooms: 'boardroom1@contoso.com', entries: 'spammer@bad.example',
  warn: '45', send: '48', receive: '50', window: '180', max: '480', years: '7', quota: '100', number: '+442071234567',
  title: 'Company News', subject: 'Your invoice is overdue', department: 'Finance', text: 'This email and any attachments are confidential.',
  csvin: '.\\users.csv', teamspolicy: 'RestrictedAnonymousAccess', path: '', mailboxes: 'jane.doe@contoso.com',
}

export default function PowerShellBuilder({ query }: ToolProps) {
  // Only the task goes in the share link: addresses stay on this device.
  const [s, set] = useUrlState({ task: 'full-access' }, query)
  const task = taskByKey(s.task)
  const [search, setSearch] = useState('')
  const found = searchTasks(search)
  const shown = found.some((t) => t.key === task.key) ? found : [task, ...found]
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

      <div className="tool-grid">
        <Field label={`Find a task (${TASKS.length})`} hint="e.g. guest, room, OneDrive, phone number, BitLocker">
          {(id) => <input id={id} type="search" value={search} onChange={(e) => {
            setSearch(e.target.value)
            const first = searchTasks(e.target.value)[0]
            if (first && !searchTasks(e.target.value).some((t) => t.key === task.key)) { set({ task: first.key }); setRemove(false) }
          }} placeholder="Search tasks" autoComplete="off" />}
        </Field>
        <Field label={search ? `Task (${found.length} match${found.length === 1 ? '' : 'es'})` : 'Task'}>
          {(id) => (
            <select id={id} value={task.key} onChange={(e) => { set({ task: e.target.value }); setRemove(false) }}>
              {GROUPS.map((g) => {
                const items = shown.filter((t) => t.group === g)
                return items.length ? <optgroup key={g} label={g}>{items.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}</optgroup> : null
              })}
            </select>
          )}
        </Field>
      </div>
      <p className="muted" style={{ marginTop: -6 }}>
        {task.summary} <span className="mono" style={{ fontSize: 12.5 }}>· {modulesOf(task).map((m) => MODULE_NAMES[m]).join(' + ')} PowerShell</span>
        {task.requires && <><br /><span style={{ fontSize: 13 }}>Needs: {task.requires}</span></>}
      </p>

      <div className="tool-grid">
        {task.fields.map((f) => {
          const val = values[f.key] ?? ''
          if (f.type === 'bool') return (
            <div className="field" key={f.key}><Check label={f.label} checked={val ? val !== 'false' : !f.defaultOff} onChange={(c) => setV(f.key, c ? 'true' : 'false')} hint={f.hint} /></div>
          )
          return (
            <Field key={f.key} label={`${f.label}${f.optional ? ' (optional)' : ''}`} hint={f.hint} error={errors[f.key] ?? null} className={f.type === 'multiline' ? 'span-2' : undefined}>
              {(id) => f.type === 'select'
                ? <select id={id} value={f.options!.some((x) => x.value === val) ? val : f.options![0].value} onChange={(e) => setV(f.key, e.target.value)}>{f.options!.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
                : f.type === 'multiline'
                  ? <textarea id={id} rows={3} value={val} onChange={(e) => setV(f.key, e.target.value)} placeholder={f.placeholder} />
                  : <input id={id} className="mono" type={f.type === 'date' ? 'datetime-local' : 'text'} inputMode={f.type === 'number' ? 'numeric' : undefined} value={val} onChange={(e) => setV(f.key, e.target.value)} placeholder={f.placeholder} autoComplete="off" spellCheck={false} />}
            </Field>
          )
        })}
      </div>

      <div className="pill-row">
        {task.removable && <Check label={task.removeLabel ?? 'Remove instead of add'} checked={remove} onChange={setRemove} warn={remove} />}
        {task.whatIf && <Check label="Dry run (-WhatIf)" checked={whatIf} onChange={setWhatIf} hint="Shows what would change without changing it" />}
      </div>

      <OutputBox tool={TOOL} label="PowerShell" value={script} filename={`${task.key}.ps1`} minRows={10} />
      {!ok && <p className="muted">Fill in the highlighted fields to generate the script.</p>}

      <p className="note">
        Uses the official modules: Microsoft.Graph, ExchangeOnlineManagement (also for Security &amp; Compliance), MicrosoftTeams and the SharePoint Online Management Shell. PowerShell 7 recommended. Sign in with an account that has the right admin role; Graph asks you to consent to the listed scopes the first time.
        Addresses you type stay in your browser and aren’t added to the share link. Cmdlets checked against Microsoft Learn, {LAST_CHECKED}. Always run with -WhatIf, or on a test account, first.<SourceLinks sources={SOURCES} />
      </p>
    </div>
  )
}
