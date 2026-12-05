'use client'
import { Field, Segmented, ToolBar, useUrlState, type ToolProps } from './kit'
import { CATS, search } from './PsBash.data'

const TOOL = 'powershell-bash-translator'

export default function PsBash({ query }: ToolProps) {
  const [s, set, reset] = useUrlState({ q: '', cat: 'all' }, query)
  const rows = search(s.q, s.cat)
  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset({ q: 'find', cat: 'all' })} onClear={() => reset()} share />
      <Field label="Search" hint="A task (“disk space”), a cmdlet (Get-Content) or a Linux command (grep)">
        {(id) => <input id={id} value={s.q} onChange={(e) => set({ q: e.target.value })} placeholder="e.g. listening ports" autoComplete="off" />}
      </Field>
      <Segmented label="Category" value={s.cat} onChange={(v) => set({ cat: v })} options={[{ value: 'all', label: 'All' }, ...CATS.map((c) => ({ value: c, label: c }))]} />
      <p className="note" aria-live="polite">{rows.length} command{rows.length === 1 ? '' : 's'}</p>
      <div className="table-wrap">
        <table className="result compact">
          <thead><tr><th>Task</th><th>PowerShell</th><th>Bash / Linux</th></tr></thead>
          <tbody>
            {rows.map((e) => (
              <tr key={`${e.cat}${e.task}`}>
                <td>{e.task}{e.note && <><br /><small className="muted">{e.note}</small></>}</td>
                <td><code className="mono">{e.ps}</code></td>
                <td><code className="mono">{e.bash}</code></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length === 0 && <p className="tool-empty">Nothing matches. Try a broader word such as “file”, “service” or “port”.</p>}
      <p className="note">PowerShell 7 runs on Linux and macOS too, and many Linux tools (ssh, curl, tar) ship with Windows. The biggest difference is that PowerShell passes objects down the pipeline while Bash passes text.</p>
    </div>
  )
}
