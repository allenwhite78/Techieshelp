'use client'
import { useState } from 'react'
import { Check, Field, OutputBox, Segmented, SourceLinks, ToolBar, useDebounced, useUrlState, type ToolProps } from './kit'
import { DEFAULTS, DOCKERIGNORE, ENTRIES, LAST_CHECKED, LINT_SAMPLE, SOURCES, VERSIONS, generate, lint, type Inputs, type Stack } from './Dockerfile.logic'

const TOOL = 'dockerfile-generator'
const STACKS: { value: Stack; label: string }[] = [{ value: 'node', label: 'Node.js' }, { value: 'python', label: 'Python' }, { value: 'dotnet', label: '.NET' }, { value: 'go', label: 'Go' }, { value: 'java', label: 'Java' }, { value: 'static', label: 'Static site' }]

export default function Dockerfile({ query }: ToolProps) {
  const [s, set, reset] = useUrlState({ ...DEFAULTS, mode: 'generate' } as Inputs & { mode: string }, query)
  const [text, setText] = useState('')
  const t = useDebounced(text, 200)
  const stack = (s.stack in VERSIONS ? s.stack : 'node') as Stack
  const i: Inputs = { ...s, stack }
  const findings = t.trim() ? lint(t.slice(0, 200_000)) : []

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => { reset(); setText(LINT_SAMPLE) }} onClear={() => setText('')} share={s.mode === 'generate'} />
      <Segmented label="Mode" value={s.mode} onChange={(v) => set({ mode: v })} options={[{ value: 'generate', label: 'Generate a Dockerfile' }, { value: 'lint', label: 'Check my Dockerfile' }]} />
      {s.mode === 'generate' ? (
        <>
          <div className="field" style={{ marginTop: 10 }}><span className="field-label">Stack</span><Segmented label="Stack" value={stack} onChange={(v) => set({ stack: v, version: VERSIONS[v], entry: ENTRIES[v] })} options={STACKS} /></div>
          <div className="tool-grid">
            <Field label="Runtime version">{(id) => <input id={id} className="mono" value={s.version} onChange={(e) => set({ version: e.target.value.replace(/[^\w.-]/g, '') })} />}</Field>
            <Field label="Port">{(id) => <input id={id} className="mono" inputMode="numeric" value={s.port} onChange={(e) => set({ port: Math.min(65535, Math.max(1, Number(e.target.value) || 1)) })} />}</Field>
            <Field label={stack === 'python' ? 'WSGI app (module:object)' : stack === 'go' ? 'Package to build' : stack === 'static' ? 'Build output folder' : 'Entry file'}>{(id) => <input id={id} className="mono" value={s.entry} onChange={(e) => set({ entry: e.target.value.replace(/[^\w./:-]/g, '') })} />}</Field>
            <Field label="Health check path" hint="Blank for none">{(id) => <input id={id} className="mono" value={s.healthPath} onChange={(e) => set({ healthPath: e.target.value.replace(/[^\w./-]/g, '') })} />}</Field>
          </div>
          {(stack === 'node' || stack === 'dotnet') && <Check label={stack === 'node' ? 'Distroless runtime image' : 'Chiseled (distroless) runtime image'} checked={s.distroless} onChange={(v) => set({ distroless: v })} hint="No shell or package manager in production: smaller and fewer CVEs, harder to debug" />}
          <OutputBox tool={TOOL} label="Dockerfile" value={generate(i)} filename="Dockerfile" minRows={18} />
          <OutputBox tool={TOOL} label=".dockerignore" value={DOCKERIGNORE} filename=".dockerignore" minRows={6} />
          <p className="note">Dependencies are installed before the source is copied, so code changes don’t re-download packages. Cache mounts need BuildKit (the default in current Docker). Pin base images to a digest in production and rebuild regularly for security fixes. Last checked {LAST_CHECKED}.<SourceLinks sources={SOURCES} /></p>
        </>
      ) : (
        <>
          <Field label="Your Dockerfile" hint="Checked in your browser, never uploaded">{(id) => <textarea id={id} className="mono" rows={14} value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} />}</Field>
          <ul className="findings" aria-live="polite">
            {t.trim() && findings.length === 0 && <li className="ok">No issues found.</li>}
            {findings.map((f, k) => <li key={k} className={f.level === 'error' ? 'bad' : f.level === 'warn' ? 'warn' : ''}><span className="mono">Line {f.line} · {f.rule}</span>: {f.msg}</li>)}
          </ul>
          <p className="note">Rules follow hadolint and Docker’s best-practice guide. For a full check in CI, run <span className="mono">docker run --rm -i hadolint/hadolint &lt; Dockerfile</span>.</p>
        </>
      )}
    </div>
  )
}
