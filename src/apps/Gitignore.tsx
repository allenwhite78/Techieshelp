'use client'
import { useState } from 'react'
import { Check, Field, OutputBox, Segmented, ToolBar, useUrlState, type ToolProps } from './kit'
import { GROUPS, TEMPLATES } from './Gitignore.data'
import { UNTRACK, editorconfig, gitignore } from './Gitignore.logic'

const TOOL = 'gitignore-generator'
const DEFAULTS = { t: 'node,nextjs,vscode,macos,windows,secrets,logs', indent: 'space', size: 2, eol: 'lf', trim: true, nl: true, max: 0 }

export default function Gitignore({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(DEFAULTS, query)
  const [extra, setExtra] = useState('')
  const [filter, setFilter] = useState('')
  const keys = s.t.split(',').filter(Boolean)
  const toggle = (k: string, on: boolean) => set({ t: (on ? [...keys, k] : keys.filter((x) => x !== k)).join(',') })
  const shown = TEMPLATES.filter((t) => !filter || t.label.toLowerCase().includes(filter.toLowerCase()))

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset(DEFAULTS)} onClear={() => { set({ t: '' }); setExtra('') }} share />
      <Field label="Filter" hint={`${TEMPLATES.length} templates`}>{(id) => <input id={id} type="search" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="python, terraform, jetbrains…" style={{ maxWidth: 320 }} />}</Field>
      <div className="tool-grid">
        {GROUPS.map((g) => {
          const items = shown.filter((t) => t.group === g)
          return items.length ? (
            <div className="field" key={g}>
              <span className="field-label">{g}</span>
              {items.map((t) => <Check key={t.key} label={t.label} checked={keys.includes(t.key)} onChange={(v) => toggle(t.key, v)} />)}
            </div>
          ) : null
        })}
      </div>
      <Field label="Your own rules (optional)" hint="One per line. Kept in this browser, not in the share link">
        {(id) => <textarea id={id} className="mono" rows={3} value={extra} onChange={(e) => setExtra(e.target.value)} placeholder={'data/raw/\n*.sqlite'} spellCheck={false} />}
      </Field>
      <OutputBox tool={TOOL} label=".gitignore" value={gitignore(keys, extra)} placeholder="Tick at least one template." filename=".gitignore" minRows={12} />

      <h3>.editorconfig</h3>
      <div className="tool-grid">
        <div className="field"><Segmented label="Indent with" value={s.indent} onChange={(v) => set({ indent: v })} options={[{ value: 'space', label: 'Spaces' }, { value: 'tab', label: 'Tabs' }]} /></div>
        <Field label="Indent size">{(id) => <select id={id} value={s.size} onChange={(e) => set({ size: Number(e.target.value) })}>{[2, 4, 8].map((n) => <option key={n} value={n}>{n}</option>)}</select>}</Field>
        <div className="field"><Segmented label="Line endings" value={s.eol} onChange={(v) => set({ eol: v })} options={[{ value: 'lf', label: 'LF (recommended)' }, { value: 'crlf', label: 'CRLF' }]} /></div>
        <Field label="Max line length (0 = none)">{(id) => <input id={id} className="mono" inputMode="numeric" value={s.max} onChange={(e) => set({ max: Number(e.target.value) || 0 })} />}</Field>
      </div>
      <Check label="Trim trailing whitespace (not in Markdown)" checked={s.trim} onChange={(v) => set({ trim: v })} />
      <Check label="End files with a newline" checked={s.nl} onChange={(v) => set({ nl: v })} />
      <OutputBox tool={TOOL} label=".editorconfig" value={editorconfig(keys, { indent: s.indent === 'tab' ? 'tab' : 'space', size: s.size, eol: s.eol === 'crlf' ? 'crlf' : 'lf', trim: s.trim, finalNewline: s.nl, maxLine: s.max })} filename=".editorconfig" minRows={10} />

      <OutputBox tool={TOOL} label="Already committed something you now want ignored?" value={UNTRACK} filename="untrack.sh" minRows={5} />
      <p className="note">.gitignore only stops untracked files being added; files already in the repository stay tracked until you remove them from the index. If you committed a secret, rotate it: deleting the file doesn’t remove it from history. Most editors read .editorconfig natively or with a plug-in.</p>
    </div>
  )
}
