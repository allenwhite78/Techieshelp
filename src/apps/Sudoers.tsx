'use client'
import { Check, Field, OutputBox, ToolBar, type ToolProps } from './kit'
import { SourceLinks } from './kit/sources'
import { useLocalDraft } from './kit/local'
import { LAST_CHECKED, SOURCES, DEFAULTS, check, commands, describe, generate, type Inputs, type Rule } from './Sudoers.logic'

const TOOL = 'sudoers-builder'
const NEW: Rule = { who: '', hosts: 'ALL', runas: 'root', commands: '', nopasswd: false }

export default function Sudoers(_: ToolProps) {
  // User and group names stay in this browser.
  const [i, setI, clear] = useLocalDraft<Inputs & { explain: boolean }>('sudoers', { ...DEFAULTS, explain: true })
  const setRule = (k: number, p: Partial<Rule>) => setI((x) => ({ ...x, rules: x.rules.map((r, j) => (j === k ? { ...r, ...p } : r)) }))
  const issues = check(i)
  const errors = issues.filter((x) => x.level === 'error')

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setI({ ...DEFAULTS, explain: true })} onClear={() => { clear(); setI({ file: 'myrules', rules: [{ ...NEW }], logInput: false, timeout: 5, explain: true }) }} />
      <div className="tool-grid">
        <Field label="File name in /etc/sudoers.d" hint="Letters, numbers, - and _ only: sudo skips files with a dot">{(id) => <input id={id} className="mono" value={i.file} onChange={(e) => setI({ ...i, file: e.target.value })} />}</Field>
        <Field label="Password timeout (minutes)" hint="0 asks every time. Without this line, sudo’s own default is 5, or 15 on Debian and Ubuntu">{(id) => <input id={id} className="mono" inputMode="numeric" value={i.timeout} onChange={(e) => setI({ ...i, timeout: Math.max(0, Number(e.target.value) || 0) })} />}</Field>
      </div>
      {i.rules.map((r, k) => (
        <fieldset key={k} className="field">
          <legend className="field-label">Rule {k + 1}</legend>
          <div className="tool-grid">
            <Field label="Who" hint="A user, %group or ALL">{(id) => <input id={id} className="mono" value={r.who} onChange={(e) => setRule(k, { who: e.target.value })} placeholder="%webops" />}</Field>
            <Field label="Run as" hint="Usually root; use a service account where you can">{(id) => <input id={id} className="mono" value={r.runas} onChange={(e) => setRule(k, { runas: e.target.value })} />}</Field>
            <Field label="Commands" hint="Full paths with fixed arguments, one per line" className="span-2">{(id) => <textarea id={id} className="mono" rows={3} value={r.commands} onChange={(e) => setRule(k, { commands: e.target.value })} spellCheck={false} />}</Field>
            <Field label="Hosts" hint="ALL unless the file is shared across servers">{(id) => <input id={id} className="mono" value={r.hosts} onChange={(e) => setRule(k, { hosts: e.target.value })} />}</Field>
            <div className="field">
              <Check label="No password (NOPASSWD)" checked={r.nopasswd} onChange={(v) => setRule(k, { nopasswd: v })} hint="Needed for automation; keep the command list tight" />
              {i.rules.length > 1 && <button type="button" className="btn ghost sm" onClick={() => setI({ ...i, rules: i.rules.filter((_, j) => j !== k) })}>Remove rule</button>}
            </div>
          </div>
          <p className="note">{describe(r)}.</p>
        </fieldset>
      ))}
      <div className="tool-actions">
        <button type="button" className="btn ghost sm" onClick={() => setI({ ...i, rules: [...i.rules, { ...NEW }] })} disabled={i.rules.length >= 20}>+ Rule</button>
      </div>
      <div className="field">
        <Check label="Record sudo sessions (log_input, log_output)" checked={i.logInput} onChange={(v) => setI({ ...i, logInput: v })} hint="Replay later with sudoreplay; logs can contain secrets" />
        <Check label="Explain each rule in comments" checked={i.explain} onChange={(v) => setI({ ...i, explain: v })} />
      </div>
      <ul className="findings" aria-live="polite">
        {issues.length === 0 && <li className="ok">No obvious ways to escalate from these rules.</li>}
        {issues.map((x) => <li key={x.msg} className={x.level === 'error' ? 'bad' : 'warn'}>{x.msg}</li>)}
      </ul>
      <OutputBox tool={TOOL} label={`/etc/sudoers.d/${i.file}`} value={errors.length ? '' : generate(i, i.explain)} placeholder="Fix the errors to generate the file" filename={i.file} minRows={8} />
      <OutputBox tool={TOOL} label="Install and check" value={errors.length ? '' : commands(i)} minRows={3} />
      <p className="note">Always check with <span className="mono">visudo -c</span> before closing your root session: a syntax error in sudoers can lock everyone out of sudo. Prefer granting a script that does one job over granting an editor, interpreter or package manager. Last checked {LAST_CHECKED}.<SourceLinks sources={SOURCES} /></p>
    </div>
  )
}
