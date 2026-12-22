'use client'
import { useState } from 'react'
import { Field, OutputBox, ToolBar, useUrlState, type ToolProps } from './kit'
import { SourceLinks } from './kit/sources'
import { LAST_CHECKED, PRESETS, SGID, SOURCES, STICKY, SUID, parseMode, parseUmask, toChmodSymbolic, toOctal, toSymbolic, umaskDefaults, warnings } from './Chmod.logic'

const TOOL = 'chmod-calculator'
const WHO = [{ k: 'Owner (u)', shift: 6 }, { k: 'Group (g)', shift: 3 }, { k: 'Others (o)', shift: 0 }]
const PERM = [{ k: 'Read', b: 4 }, { k: 'Write', b: 2 }, { k: 'Execute', b: 1 }]

export default function Chmod({ query }: ToolProps) {
  const [s, set, reset] = useUrlState({ mode: '755', umask: '022', path: 'file' }, query)
  const mode = parseMode(s.mode) ?? 0o755
  const [text, setText] = useState<string | null>(null)
  const setMode = (m: number) => { set({ mode: toOctal(m) }); setText(null) }
  const flip = (bit: number) => setMode(mode ^ bit)
  const um = parseUmask(s.umask)
  const def = um == null ? null : umaskDefaults(um)
  const target = s.path.trim() || 'file'
  const q = /[\s'"$`\\]/.test(target) ? `'${target.replace(/'/g, "'\\''")}'` : target
  const cmds = [
    `chmod ${toOctal(mode)} ${q}`,
    `chmod ${toChmodSymbolic(mode)} ${q}`,
    `# Directories ${toOctal(mode)}, files without execute, recursively:`,
    `find ${q} -type d -exec chmod ${toOctal(mode)} {} +`,
    `find ${q} -type f -exec chmod ${toOctal(mode & ~0o111 & 0o7777)} {} +`,
    `# Check: stat -c '%a %A %n' ${q}`,
  ].join('\n')

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => { reset({ mode: '755', umask: '022', path: 'file' }); setText(null) }} share />
      <div className="tool-grid">
        <Field label="Permissions" hint="Type 755, 0644, 4755, rwxr-xr-x or paste from ls -l (-rw-r--r--)" error={text != null && parseMode(text) == null ? 'Not a valid mode' : null}>
          {(id) => <input id={id} className="mono" value={text ?? s.mode} onChange={(e) => { setText(e.target.value); const m = parseMode(e.target.value); if (m != null) set({ mode: toOctal(m) }) }} spellCheck={false} />}
        </Field>
        <Field label="Path (for the commands)">{(id) => <input id={id} className="mono" value={s.path} onChange={(e) => set({ path: e.target.value })} spellCheck={false} />}</Field>
      </div>
      <div className="pill-row">{PRESETS.map((p) => <button key={p.mode} type="button" className={`pill ${mode === p.mode ? 'on' : ''}`} onClick={() => setMode(p.mode)}>{toOctal(p.mode)} · {p.label}</button>)}</div>

      <div className="table-wrap" style={{ marginTop: 14 }}>
        <table className="result compact">
          <thead><tr><th><span className="sr-only">Who</span></th>{PERM.map((p) => <th key={p.k}>{p.k}</th>)}<th>Value</th></tr></thead>
          <tbody>
            {WHO.map((w) => (
              <tr key={w.k}>
                <td>{w.k}</td>
                {PERM.map((p) => {
                  const bit = p.b << w.shift
                  return <td key={p.k}><input type="checkbox" aria-label={`${w.k} ${p.k}`} checked={!!(mode & bit)} onChange={() => flip(bit)} style={{ width: 18, height: 18 }} /></td>
                })}
                <td className="mono">{(mode >> w.shift) & 7}</td>
              </tr>
            ))}
            <tr>
              <td>Special</td>
              {[{ k: 'setuid', b: SUID }, { k: 'setgid', b: SGID }, { k: 'sticky', b: STICKY }].map((x) => (
                <td key={x.k}><label style={{ display: 'inline-flex', gap: 6, alignItems: 'center', fontSize: 13 }}><input type="checkbox" checked={!!(mode & x.b)} onChange={() => flip(x.b)} /> {x.k}</label></td>
              ))}
              <td className="mono">{(mode >> 9) & 7}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="callout tip" aria-live="polite">
        <strong className="mono" style={{ fontSize: 22, textTransform: 'none', letterSpacing: 0 }}>{toOctal(mode)} · {toSymbolic(mode)}</strong>
        Owner can {describe((mode >> 6) & 7)}; group can {describe((mode >> 3) & 7)}; others can {describe(mode & 7)}.
      </div>
      {warnings(mode).map((w) => <p key={w} className="callout warning" style={{ margin: '6px 0' }}>{w}</p>)}

      <OutputBox tool={TOOL} label="Commands" value={cmds} filename="chmod.sh" minRows={6} />

      <h3>umask</h3>
      <div className="tool-grid">
        <Field label="umask" hint="Run umask to see yours. 022 is common; 027 or 077 is stricter" error={um == null ? 'Three octal digits, e.g. 022' : null}>{(id) => <input id={id} className="mono" value={s.umask} onChange={(e) => set({ umask: e.target.value })} />}</Field>
        {def && <dl className="decode" style={{ alignSelf: 'center', margin: 0 }}>
          <dt>New files</dt><dd>{toOctal(def.file)} · {toSymbolic(def.file)}</dd>
          <dt>New folders</dt><dd>{toOctal(def.dir)} · {toSymbolic(def.dir)}</dd>
        </dl>}
      </div>
      <p className="note">Files start from 666 and directories from 777; the umask removes bits. On a directory, GNU chmod with a number such as 755 doesn’t clear an existing setuid or setgid bit: use <span className="mono">g-s</span> or <span className="mono">00755</span>. Nothing leaves your browser. Last checked {LAST_CHECKED}.<SourceLinks sources={SOURCES} /></p>
    </div>
  )
}

function describe(bits: number) {
  const parts = [bits & 4 && 'read', bits & 2 && 'write', bits & 1 && 'execute'].filter(Boolean) as string[]
  return parts.length ? parts.join(', ') : 'do nothing'
}
