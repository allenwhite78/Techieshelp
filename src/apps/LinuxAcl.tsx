'use client'
import { useState } from 'react'
import { Check, Field, OutputBox, Segmented, ToolBar, useUrlState, type ToolProps } from './kit'
import { check, commands, explainGetfacl, permStr, preview, type Entry, type Perm } from './LinuxAcl.logic'

const TOOL = 'linux-acl-builder'
const DEFAULTS = { path: '/srv/projects', recursive: true, action: 'modify', withDefaults: true, dirs: true, owner: 'root', group: 'staff', mode: '750', e: 'user:alice:rwX,group:auditors:rX' }
const KINDS: Entry['kind'][] = ['user', 'group', 'mask', 'other', 'owner', 'owning-group']

/** Entries are stored compactly in the URL as kind:name:perm[:d]. */
const decode = (s: string): Entry[] => s.split(',').filter(Boolean).map((x) => {
  const [kind, name = '', perm = '', d] = x.split(':')
  return { kind: (KINDS.includes(kind as Entry['kind']) ? kind : 'user') as Entry['kind'], name, perm: { r: perm.includes('r'), w: perm.includes('w'), x: perm.includes('x'), X: perm.includes('X') }, isDefault: d === 'd' }
})
const encode = (es: Entry[]) => es.map((e) => `${e.kind}:${e.name}:${e.perm.r ? 'r' : ''}${e.perm.w ? 'w' : ''}${e.perm.X ? 'X' : e.perm.x ? 'x' : ''}${e.isDefault ? ':d' : ''}`).join(',')

export default function LinuxAcl({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(DEFAULTS, query, '1', 'hash')
  const [pasted, setPasted] = useState('')
  const entries = decode(s.e)
  const o = { path: s.path, recursive: s.recursive, action: (['modify', 'remove', 'set'].includes(s.action) ? s.action : 'modify') as 'modify' | 'remove' | 'set', withDefaults: s.withDefaults, dirs: s.dirs }
  const issues = check(entries, o)
  const errors = issues.filter((i) => i.level === 'error')
  const upd = (i: number, patch: Partial<Entry>) => set({ e: encode(entries.map((e, j) => (j === i ? { ...e, ...patch } : e))) })
  const setPerm = (i: number, k: keyof Perm, v: boolean) => {
    const p = { ...entries[i].perm, [k]: v }
    if (k === 'X' && v) p.x = false
    if (k === 'x' && v) p.X = false
    upd(i, { perm: p })
  }

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset(DEFAULTS)} onClear={() => { reset({ ...DEFAULTS, e: '' }); setPasted('') }} share />
      <div className="tool-grid">
        <Field label="Path">{(id) => <input id={id} className="mono" value={s.path} onChange={(e) => set({ path: e.target.value })} />}</Field>
        <div className="field">
          <Segmented label="Action" value={o.action} onChange={(v) => set({ action: v })} options={[{ value: 'modify', label: 'Add or change (-m)' }, { value: 'remove', label: 'Remove (-x)' }, { value: 'set', label: 'Replace all (--set)' }]} />
        </div>
      </div>
      <div className="pill-row">
        <Check label="It’s a folder" checked={s.dirs} onChange={(v) => set({ dirs: v })} />
        <Check label="Apply to everything inside (-R)" checked={s.recursive} onChange={(v) => set({ recursive: v })} />
        {s.dirs && o.action !== 'remove' && <Check label="New files inherit the same access (default ACL)" checked={s.withDefaults} onChange={(v) => set({ withDefaults: v })} />}
      </div>

      <div className="table-wrap">
        <table className="result compact">
          <thead><tr><th>Who</th><th>Name</th><th>r</th><th>w</th><th>x</th><th title="Execute only on folders and files already executable">X</th><th>Default</th><th /></tr></thead>
          <tbody>
            {entries.map((e, i) => (
              <tr key={i}>
                <td><select aria-label="Entry type" value={e.kind} onChange={(ev) => upd(i, { kind: ev.target.value as Entry['kind'] })}><option value="user">User</option><option value="group">Group</option><option value="mask">Mask</option><option value="other">Other</option><option value="owner">Owner (u::)</option><option value="owning-group">Owning group (g::)</option></select></td>
                <td>{(e.kind === 'user' || e.kind === 'group') ? <input aria-label="Name" className="mono" value={e.name} onChange={(ev) => upd(i, { name: ev.target.value })} style={{ minWidth: 100 }} /> : <span className="muted">—</span>}</td>
                {(['r', 'w', 'x', 'X'] as const).map((k) => <td key={k}><input type="checkbox" aria-label={k} checked={!!e.perm[k]} onChange={(ev) => setPerm(i, k, ev.target.checked)} /></td>)}
                <td><input type="checkbox" aria-label="Default" checked={e.isDefault} disabled={!s.dirs} onChange={(ev) => upd(i, { isDefault: ev.target.checked })} /></td>
                <td><button type="button" className="btn ghost sm" aria-label="Remove entry" onClick={() => set({ e: encode(entries.filter((_, j) => j !== i)) })}>✕</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="pill-row">
        <button type="button" className="btn ghost sm" onClick={() => set({ e: encode([...entries, { kind: 'user', name: '', perm: { r: true, w: false, x: false, X: true }, isDefault: false }]) })}>+ User</button>
        <button type="button" className="btn ghost sm" onClick={() => set({ e: encode([...entries, { kind: 'group', name: '', perm: { r: true, w: false, x: false, X: true }, isDefault: false }]) })}>+ Group</button>
      </div>
      <p className="muted" style={{ fontSize: 14 }}>Tip: use X rather than x with -R, so folders can be opened but ordinary files don’t become executable.</p>
      {issues.map((i) => <p key={i.msg} className={i.level === 'error' ? 'err' : 'muted'}>{i.level === 'warn' ? '⚠ ' : ''}{i.msg}</p>)}

      <OutputBox tool={TOOL} label="Commands" value={errors.length ? '' : commands(entries, o)} placeholder={errors.length ? 'Fix the problems above.' : undefined} filename="setfacl.sh" minRows={8} />

      {o.action !== 'remove' && (
        <>
          <h3>What getfacl will show</h3>
          <div className="tool-grid">
            <Field label="Current owner">{(id) => <input id={id} className="mono" value={s.owner} onChange={(e) => set({ owner: e.target.value })} />}</Field>
            <Field label="Current group">{(id) => <input id={id} className="mono" value={s.group} onChange={(e) => set({ group: e.target.value })} />}</Field>
            <Field label="Current mode" hint="e.g. 750 (see the chmod calculator)">{(id) => <input id={id} className="mono" value={s.mode} onChange={(e) => set({ mode: e.target.value })} />}</Field>
          </div>
          <pre className="mono" style={{ whiteSpace: 'pre-wrap', fontSize: 13.5 }}>{preview(entries, { owner: s.owner, group: s.group, mode: s.mode }, o)}</pre>
          <p className="muted" style={{ fontSize: 14 }}>{entries.filter((e) => !e.isDefault && e.kind !== 'mask').map((e) => `${e.kind === 'owner' ? 'owner' : e.kind === 'owning-group' ? 'owning group' : e.kind === 'other' ? 'other' : `${e.kind} ${e.name}`}: ${permStr(e.perm)}`).join(' · ')}</p>
        </>
      )}

      <h3>Explain getfacl output</h3>
      <Field label="Paste getfacl output">{(id) => <textarea id={id} className="mono" rows={5} value={pasted} onChange={(e) => setPasted(e.target.value)} placeholder={'# file: srv/projects\nuser::rwx\nuser:alice:rwx\t#effective:r-x\n…'} spellCheck={false} />}</Field>
      {pasted.trim() && (
        <div className="table-wrap"><table className="result compact"><tbody>
          {explainGetfacl(pasted).map((r, i) => <tr key={i}><td className="mono" style={{ whiteSpace: 'nowrap' }}>{r.line}</td><td style={{ whiteSpace: 'normal' }}>{r.meaning}</td></tr>)}
        </tbody></table></div>
      )}
      <p className="note">ACLs need filesystem support (ext4, XFS and Btrfs have it on by default). A “+” after the permissions in ls -l means a file has an ACL. The mask caps what named users and groups get; chmod on the group bits changes the mask.</p>
    </div>
  )
}
