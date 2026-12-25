'use client'
import { Check, Field, OutputBox, Segmented, ToolBar, useUrlState, type ToolProps } from './kit'
import { SourceLinks } from './kit/sources'
import { LAST_CHECKED, SOURCES, CALENDAR_PRESETS, DEFAULTS, install, service, timer, unitName, validate, type Opts } from './Systemd.logic'

const TOOL = 'systemd-unit-generator'
const BACKUP_SAMPLE = { ...DEFAULTS, name: 'nightly-backup', description: 'Nightly backup to S3', execStart: '/usr/local/bin/backup.sh', type: 'oneshot' as const, user: 'backup', workingDirectory: '', environment: '', environmentFile: '/etc/backup.env', timer: true, hardening: 'strict' as const, readWritePaths: '/var/backups' }

export default function Systemd({ query }: ToolProps) {
  const [o, set, reset] = useUrlState(DEFAULTS, query, '1', 'hash')
  const e = validate(o)
  const ok = Object.keys(e).length === 0
  const n = unitName(o.name)
  const txt = (k: keyof Opts, label: string, hint?: string, mono = true) => (
    <Field label={label} hint={hint} error={e[k] ?? null}>{(id) => <input id={id} className={mono ? 'mono' : undefined} value={String(o[k])} onChange={(ev) => set({ [k]: ev.target.value } as Partial<Opts>)} spellCheck={false} />}</Field>
  )
  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset(DEFAULTS)} share>
        <button type="button" className="btn ghost sm" onClick={() => reset(BACKUP_SAMPLE)}>Example: scheduled backup</button>
      </ToolBar>
      <Segmented label="Kind" value={o.timer ? 'timer' : 'service'} onChange={(v) => set({ timer: v === 'timer' })} options={[{ value: 'service', label: 'Long-running service' }, { value: 'timer', label: 'Scheduled job (service + timer)' }]} />
      <div className="tool-grid" style={{ marginTop: 14 }}>
        {txt('name', 'Unit name', `Creates ${n}.service${o.timer ? ` and ${n}.timer` : ''}`)}
        {txt('description', 'Description', undefined, false)}
        {txt('execStart', 'Command (ExecStart)', 'Absolute path to the program and its arguments')}
        {txt('workingDirectory', 'Working directory')}
        {txt('user', 'Run as user', 'A dedicated, unprivileged account. Leave empty for root')}
        {txt('group', 'Group (optional)')}
        <Field label="Environment" hint="KEY=value, one per line" error={e.environment ?? null}>{(id) => <textarea id={id} className="mono" rows={2} value={o.environment} onChange={(ev) => set({ environment: ev.target.value })} />}</Field>
        {txt('environmentFile', 'Environment file (optional)', 'For secrets: chmod 600, owned by root')}
      </div>
      {!o.timer && (
        <div className="tool-grid">
          <Field label="Type">{(id) => <select id={id} value={o.type} onChange={(ev) => set({ type: ev.target.value as Opts['type'] })}>{['simple', 'exec', 'notify', 'forking', 'oneshot'].map((t) => <option key={t}>{t}</option>)}</select>}</Field>
          <Field label="Restart">{(id) => <select id={id} value={o.restart} onChange={(ev) => set({ restart: ev.target.value as Opts['restart'] })}><option value="on-failure">on-failure (recommended)</option><option value="always">always</option><option value="on-abnormal">on-abnormal</option><option value="no">no</option></select>}</Field>
          {o.restart !== 'no' && <Field label="Wait before restarting (seconds)">{(id) => <input id={id} className="mono" type="number" min={0} value={o.restartSec} onChange={(ev) => set({ restartSec: Number(ev.target.value) || 0 })} />}</Field>}
        </div>
      )}
      {o.timer && (
        <>
          <div className="pill-row">{CALENDAR_PRESETS.map((c) => <button key={c.value} type="button" className={`pill ${o.onCalendar === c.value ? 'on' : ''}`} onClick={() => set({ onCalendar: c.value })}>{c.label}</button>)}</div>
          <div className="tool-grid">
            {txt('onCalendar', 'Schedule (OnCalendar)', 'Check it with: systemd-analyze calendar "…"')}
            {txt('randomDelay', 'Random delay (optional)', 'Spreads load, e.g. 10m')}
            <div className="field"><Check label="Catch up after downtime (Persistent)" checked={o.persistent} onChange={(v) => set({ persistent: v })} hint="Runs a missed job at next boot" /></div>
          </div>
        </>
      )}
      <div className="field">
        <span className="field-label">Sandboxing</span>
        <Segmented label="Hardening" value={o.hardening} onChange={(v) => set({ hardening: v })} options={[{ value: 'none', label: 'None' }, { value: 'basic', label: 'Basic' }, { value: 'strict', label: 'Strict' }]} />
        <small className="muted" style={{ display: 'block', marginTop: 6 }}>{o.hardening === 'strict' ? 'Read-only filesystem except the paths below, no new privileges, kernel and namespaces locked down. Test it: some apps need loosening.' : o.hardening === 'basic' ? 'No privilege escalation, private /tmp, /usr and /etc read-only, no access to /home. Safe for most apps.' : 'No restrictions.'}</small>
      </div>
      {o.hardening === 'strict' && <Field label="Writable paths" hint="One per line: data, cache, log directories">{(id) => <textarea id={id} className="mono" rows={2} value={o.readWritePaths} onChange={(ev) => set({ readWritePaths: ev.target.value })} />}</Field>}
      <Check label="Start after the network is up" checked={o.afterNetwork} onChange={(v) => set({ afterNetwork: v })} />

      <OutputBox tool={TOOL} label={`${n}.service`} value={ok ? service(o) : ''} filename={`${n}.service`} minRows={10} />
      {o.timer && <OutputBox tool={TOOL} label={`${n}.timer`} value={ok ? timer(o) : ''} filename={`${n}.timer`} minRows={6} />}
      <OutputBox tool={TOOL} label="Install and check" value={ok ? install(o) : ''} filename={`install-${n}.sh`} minRows={5} />
      <p className="note">Files go in /etc/systemd/system/. Score the sandboxing with systemd-analyze security {n}.service. Generated in your browser. Last checked {LAST_CHECKED}.<SourceLinks sources={SOURCES} /></p>
    </div>
  )
}
