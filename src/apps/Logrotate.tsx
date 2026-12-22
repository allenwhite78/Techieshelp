'use client'
import { Check, Field, OutputBox, Segmented, ToolBar, useUrlState, type ToolProps } from './kit'
import { SourceLinks } from './kit/sources'
import { DEFAULTS, LAST_CHECKED, PRESETS, SOURCES, check, commands, generate, type Inputs } from './Logrotate.logic'

const TOOL = 'logrotate-generator'

export default function Logrotate({ query }: ToolProps) {
  const [s, set, reset] = useUrlState({ ...DEFAULTS, explain: true as boolean }, query, '1', 'hash')
  const i: Inputs = {
    ...s,
    frequency: (['daily', 'weekly', 'monthly', 'size'].includes(s.frequency) ? s.frequency : 'daily') as Inputs['frequency'],
    mode: s.mode === 'copytruncate' ? 'copytruncate' : 'create',
  }
  const issues = check(i)
  const errors = issues.filter((x) => x.level === 'error')
  const err = (f: keyof Inputs) => issues.filter((x) => x.field === f && x.level === 'error').map((x) => x.msg).join(' ') || null
  const txt = (k: keyof Inputs, label: string, hint?: string, placeholder?: string) => (
    <Field label={label} hint={hint} error={err(k)}>{(id) => <input id={id} className="mono" value={String(s[k])} placeholder={placeholder} onChange={(e) => set({ [k]: e.target.value } as never)} spellCheck={false} />}</Field>
  )

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset({ ...DEFAULTS, explain: true })} share />
      <div className="field">
        <span className="field-label">Start from</span>
        <div className="pill-row">{Object.entries(PRESETS).map(([k, p]) => <button key={k} type="button" className="pill" onClick={() => set({ ...DEFAULTS, size: '', su: '', ...p.inputs })}>{p.label}</button>)}</div>
      </div>
      <div className="tool-grid">
        {txt('name', 'Config name', 'Saved as /etc/logrotate.d/<name>')}
        <Field label="Log files" hint="Absolute paths, one per line; wildcards allowed (*.log)" error={err('paths')}>
          {(id) => <textarea id={id} className="mono" rows={2} value={s.paths} onChange={(e) => set({ paths: e.target.value })} spellCheck={false} />}
        </Field>
      </div>
      <Segmented label="Rotate" value={i.frequency} onChange={(v) => set({ frequency: v })} options={[{ value: 'daily', label: 'Daily' }, { value: 'weekly', label: 'Weekly' }, { value: 'monthly', label: 'Monthly' }, { value: 'size', label: 'By size' }]} />
      <div className="tool-grid" style={{ marginTop: 10 }}>
        <Field label="Keep (old files)" error={err('rotate')}>{(id) => <input id={id} className="mono" inputMode="numeric" value={s.rotate} onChange={(e) => set({ rotate: Number(e.target.value) || 0 })} />}</Field>
        {txt('size', i.frequency === 'size' ? 'Rotate when bigger than' : 'Also rotate if bigger than (optional)', 'e.g. 100M or 1G', '100M')}
        <Field label="Delete after (days, optional)">{(id) => <input id={id} className="mono" inputMode="numeric" value={s.maxage || ''} onChange={(e) => set({ maxage: Number(e.target.value) || 0 })} placeholder="0 = keep by count only" />}</Field>
        {txt('su', 'Run as (su user group)', 'Needed when the log folder is writable by a non-root user', 'myapp myapp')}
      </div>

      <Segmented label="After rotating" value={i.mode} onChange={(v) => set({ mode: v })} options={[{ value: 'create', label: 'Create a new file (app reopens it)' }, { value: 'copytruncate', label: 'Copy and truncate (app can’t reopen)' }]} />
      {i.mode === 'create' && (
        <div className="tool-grid" style={{ marginTop: 10 }}>
          {txt('createMode', 'Permissions', undefined, '0640')}
          {txt('createOwner', 'Owner', undefined, 'root')}
          {txt('createGroup', 'Group', undefined, 'adm')}
        </div>
      )}
      <div className="tool-grid" style={{ marginTop: 10 }}>
        <div className="field">
          <Check label="Compress old files (gzip)" checked={s.compress} onChange={(v) => set({ compress: v })} />
          <Check label="Delay compression by one cycle" checked={s.delaycompress} onChange={(v) => set({ delaycompress: v })} hint="Safer for apps that keep writing briefly after rotation" />
          <Check label="Date in old file names" checked={s.dateext} onChange={(v) => set({ dateext: v })} />
        </div>
        <div className="field">
          <Check label="Ignore missing logs" checked={s.missingok} onChange={(v) => set({ missingok: v })} />
          <Check label="Skip empty logs" checked={s.notifempty} onChange={(v) => set({ notifempty: v })} />
          <Check label="Explain each line in the config" checked={s.explain} onChange={(v) => set({ explain: v })} />
        </div>
      </div>
      <Field label="Run after rotating (postrotate)" hint="Usually a reload or a signal so the app reopens its log file">
        {(id) => <textarea id={id} className="mono" rows={2} value={s.postrotate} onChange={(e) => set({ postrotate: e.target.value })} spellCheck={false} />}
      </Field>

      {issues.filter((x) => x.level === 'warn').map((w) => <p key={w.msg} className="muted">⚠ {w.msg}</p>)}
      <OutputBox tool={TOOL} label={`/etc/logrotate.d/${s.name || 'name'}`} value={errors.length ? '' : generate(i, s.explain)} placeholder={errors.length ? 'Fix the highlighted fields to generate the config.' : undefined} filename={`${s.name || 'logrotate'}.conf`} minRows={12} />
      <OutputBox tool={TOOL} label="Install and test" value={errors.length ? '' : commands(i)} filename="install.sh" minRows={4} />
      <p className="note">logrotate runs once a day from a systemd timer or cron.daily, so “size” is only checked then; run it hourly if logs grow fast. Comments must sit on their own line in logrotate configs, which is why the explanations go above each directive. Last checked {LAST_CHECKED}.<SourceLinks sources={SOURCES} /></p>
    </div>
  )
}
