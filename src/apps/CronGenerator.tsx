'use client'
import { useEffect, useMemo, useState } from 'react'
import { track } from '@/lib/track'
import { Field, OutputBox, ToolBar, useUrlState, type ToolProps } from './kit'
import { SourceLinks } from './kit/sources'
import { LAST_CHECKED, PRESETS, SOURCES, describe, englishToCron, looksLikeCron, nextRuns, parseCron, toSystemd, toWindows } from './CronGenerator.logic'

const TOOL = 'cron-generator'
const SAMPLE = { schedule: 'every weekday at 9:30', command: '/usr/local/bin/backup.sh', task: 'Nightly backup', wincmd: 'C:\\Scripts\\backup.ps1' }
const EMPTY = { schedule: '', command: '', task: '', wincmd: '' }

export default function CronGenerator({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(SAMPLE, query)
  // "now" is only known in the browser; render next runs after mount to avoid SSR/clock mismatch
  const [now, setNow] = useState<Date | null>(null)
  useEffect(() => setNow(new Date()), [])

  const fromEnglish = useMemo(() => (s.schedule && !looksLikeCron(s.schedule) ? englishToCron(s.schedule) : null), [s.schedule])
  const expr = fromEnglish ?? s.schedule
  const spec = useMemo(() => (expr ? parseCron(expr) : null), [expr])
  const error =
    !s.schedule ? null
    : !looksLikeCron(s.schedule) && !fromEnglish ? 'I couldn’t read that. Try “every weekday at 9:30”, “every 15 minutes”, “on the 1st of every month at 1am” or a cron expression like 0 2 * * *'
    : typeof spec === 'string' ? spec
    : null
  const ok = spec && typeof spec !== 'string' ? spec : null
  const runs = ok && now ? nextRuns(ok, now, 5) : []
  const tz = typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone : ''
  const sd = ok ? toSystemd(ok) : null
  const win = ok ? toWindows(ok, s.wincmd, s.task) : null
  const unit = (s.task || 'my-task').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'my-task'

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset(SAMPLE)} onClear={() => reset(EMPTY)} share />

      <Field
        label="Schedule: plain English or cron"
        error={error}
        hint={fromEnglish ? <>Understood as <code className="mono accent">{fromEnglish}</code></> : 'e.g. “every Monday and Friday at 17:30” or */10 * * * *'}
      >
        {(id) => <input id={id} value={s.schedule} onChange={(e) => set({ schedule: e.target.value })} className="mono" spellCheck={false} placeholder="every day at 2am" aria-invalid={Boolean(error)} />}
      </Field>
      <div className="pill-row" aria-label="Common schedules">
        {PRESETS.map((p) => (
          <button key={p.value} type="button" className={`pill ${expr === p.value ? 'on' : ''}`} onClick={() => { set({ schedule: p.value }); track('app_use', { app: TOOL, action: 'preset' }) }}>
            {p.label}
          </button>
        ))}
      </div>

      <div className="tool-cols">
        <div style={{ display: 'grid', gap: 12, alignContent: 'start' }}>
          <div className="field-label">Cron expression</div>
          <div className="big-result" aria-live="polite">{ok ? ok.expr : '—'}</div>
          <p style={{ margin: 0, fontSize: 18 }}>{ok ? describe(ok) : '\u00a0'}</p>
          {ok && !ok.reboot && (
            <div className="table-wrap" style={{ marginTop: 6 }}>
              <table className="result" aria-label="Next runs">
                <thead><tr><th>Next runs</th><th>{tz}</th></tr></thead>
                <tbody>
                  {(runs.length ? runs : Array.from({ length: 5 }, () => null)).map((r, i) => (
                    <tr key={i}>
                      <td className="muted">{i + 1}</td>
                      <td className="mono">{r ? r.toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '\u00a0'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <div style={{ display: 'grid', gap: 12 }}>
          <dl className="kv">
            {['Minute', 'Hour', 'Day of month', 'Month', 'Day of week'].map((label, i) => (
              <div key={label} style={{ display: 'contents' }}>
                <dt>{label}</dt>
                <dd>{ok && !ok.reboot ? ok.expr.split(' ')[i] : '—'}</dd>
              </div>
            ))}
          </dl>
          <Field label="Command (Linux / macOS)">
            {(id) => <input id={id} value={s.command} onChange={(e) => set({ command: e.target.value })} className="mono" placeholder="/usr/local/bin/backup.sh" />}
          </Field>
        </div>
      </div>

      {ok && (
        <>
          <div className="tool-cols">
            <OutputBox tool={TOOL} label="crontab line" value={`${ok.expr} ${s.command || '/path/to/command'}`} filename="crontab.txt" minRows={2} />
            <OutputBox
              tool={TOOL}
              label={`systemd timer (${unit}.timer)`}
              value={sd?.onCalendar ? `[Unit]\nDescription=${s.task || 'My task'}\n\n[Timer]\nOnCalendar=${sd.onCalendar}\nPersistent=true\n\n[Install]\nWantedBy=timers.target` : `[Timer]\nOnBootSec=1min`}
              filename={`${unit}.timer`}
              minRows={2}
            />
          </div>
          {sd?.caveat && <div className="alert">{sd.caveat}</div>}

          <div className="tool-section-title">Windows Task Scheduler</div>
          <div className="tool-grid">
            <Field label="Task name">{(id) => <input id={id} value={s.task} onChange={(e) => set({ task: e.target.value })} placeholder="Nightly backup" />}</Field>
            <Field label="Program or script" hint=".ps1 scripts are run with powershell.exe -File">{(id) => <input id={id} value={s.wincmd} onChange={(e) => set({ wincmd: e.target.value })} className="mono" placeholder="C:\Scripts\backup.ps1" />}</Field>
          </div>
          {win && 'error' in win ? (
            <div className="alert">{win.error}</div>
          ) : win ? (
            <div className="tool-cols">
              <OutputBox tool={TOOL} label="PowerShell (run as administrator)" value={win.ps} filename="register-task.ps1" minRows={4} />
              <OutputBox tool={TOOL} label="schtasks (cmd)" value={win.schtasks} filename="create-task.cmd" minRows={4} wrap />
            </div>
          ) : null}
        </>
      )}
      <p className="note">Cron runs in the server’s time zone (usually UTC on cloud VMs). The next-run times above use your browser’s time zone ({tz || 'local'}). Last checked {LAST_CHECKED}.<SourceLinks sources={SOURCES} /></p>
    </div>
  )
}
