'use client'
import { useState } from 'react'
import { Field, OutputBox, Segmented, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { BLANK, PRESETS, TARGETS, checks, render, type Spec, type Target } from './AgentInstructions.logic'

const TOOL = 'agent-instructions-builder'

export default function AgentInstructions(_: ToolProps) {
  // Describes your codebase, so it's kept in this browser only.
  const [s, setS, clear] = useLocalDraft<Spec>(TOOL, BLANK)
  const [t, setT] = useState<Target>('claude')
  const set = (p: Partial<Spec>) => setS({ ...s, ...p })
  const txt = (k: keyof Spec, label: string, hint?: string, rows = 4, ph?: string) => <Field label={label} hint={hint}>{(id) => <textarea id={id} rows={rows} value={s[k]} onChange={(e) => set({ [k]: e.target.value })} placeholder={ph} />}</Field>
  const inp = (k: keyof Spec, label: string, ph?: string) => <Field label={label}>{(id) => <input id={id} className="mono" value={s[k]} onChange={(e) => set({ [k]: e.target.value })} placeholder={ph} spellCheck={false} />}</Field>
  const warn = checks(s)
  return (
    <div className="tool bc-tool">
      <ToolBar tool={TOOL} onSample={() => setS(PRESETS[0].spec)} onClear={clear}>
        <select aria-label="Start from a template" value="" onChange={(e) => { const p = PRESETS.find((x) => x.key === e.target.value); if (p) setS(p.spec) }} style={{ maxWidth: 260 }}>
          <option value="">Start from a template…</option>{PRESETS.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}
        </select>
      </ToolBar>
      <div className="tool-grid">
        <Field label="Project name">{(id) => <input id={id} value={s.name} onChange={(e) => set({ name: e.target.value })} />}</Field>
        <Field label="Tech stack" hint="Languages, frameworks and versions">{(id) => <input id={id} value={s.stack} onChange={(e) => set({ stack: e.target.value })} />}</Field>
      </div>
      {txt('summary', 'What the project does', 'One or two sentences of context', 2)}
      <h3>Commands</h3>
      <div className="tool-grid">{inp('install', 'Install', 'npm ci')}{inp('dev', 'Run locally', 'npm run dev')}{inp('build', 'Build')}{inp('test', 'Test', 'npm test')}{inp('lint', 'Lint')}{inp('typecheck', 'Type check')}{inp('format', 'Format')}</div>
      <h3>Codebase and rules</h3>
      {txt('structure', 'Project structure', 'One per line: path: what lives there', 4, 'src/app: routes\nsrc/lib: shared utilities')}
      <div className="tool-grid">{txt('conventions', 'Code conventions', 'One per line')}{txt('dos', 'Always', 'One per line')}{txt('donts', 'Never', 'One per line')}{txt('testing', 'Testing')}{txt('security', 'Security')}{txt('git', 'Git and pull requests')}{txt('review', 'Before finishing, check', 'A short checklist')}{txt('docs', 'Other docs to read', 'path: what it explains')}</div>
      {warn.length > 0 && <ul className="itb-checks">{warn.map((w, i) => <li key={i} className={w.level}>{w.msg}</li>)}</ul>}

      <h3>Output</h3>
      <Segmented label="File" value={t} onChange={setT} options={(Object.keys(TARGETS) as Target[]).map((k) => ({ value: k, label: TARGETS[k].label }))} />
      <p className="mb-small">Save as <code>{TARGETS[t].path}</code>. {TARGETS[t].note}</p>
      <OutputBox tool={TOOL} label={TARGETS[t].path} value={s.name || s.summary || s.test ? render(s, t) : ''} filename={TARGETS[t].path.split('/').pop()} mime="text/markdown" minRows={14} placeholder="Fill in the form or start from a template" />
      <p className="note">Short, specific instructions work best: exact commands, real paths and rules about the mistakes agents actually make. Review the file like code and keep it in version control. Saved in this browser only.</p>
    </div>
  )
}
