'use client'
/** Workflows on the studio home (handoff §1), and the step bar shown above a module while one runs. */
import { useState } from 'react'
import type { TrayFile } from '../types'
import { BUILT_IN_WORKFLOWS, blockedStep, COMING_WORKFLOWS, describeSteps, STEP_IDS, STEPS, type StepId, type Workflow } from '../workflows'

export type WorkflowRun = { wf: Workflow; step: number; /** Files this run made, in order. */ made: string[]; /** The file the current step opened. */ file: string; /** How many of `made` came before this step. */ from: number }

type PanelProps = {
  current: TrayFile | null
  saved: Workflow[]
  onStart: (w: Workflow) => void
  onSave: (w: Workflow) => void
  onDelete: (id: string) => void
}

export function WorkflowsPanel({ current, saved, onStart, onSave, onDelete }: PanelProps) {
  const [building, setBuilding] = useState(false)
  const [name, setName] = useState('')
  const [steps, setSteps] = useState<StepId[]>(['redact', 'clean'])
  const [pick, setPick] = useState<StepId>('pdf:numbers')
  const all = [...BUILT_IN_WORKFLOWS, ...saved]
  const save = () => {
    const n = name.trim()
    if (!n || !steps.length) return
    onSave({ id: `own-${Date.now().toString(36)}`, name: n.slice(0, 80), summary: steps.map((s) => STEPS[s].name).join(' → '), steps: steps.map((step) => ({ step })) })
    setBuilding(false); setName('')
  }
  return (
    <section className="ds-card ds-workflows" aria-labelledby="ds-wf-h">
      <h2 id="ds-wf-h">Workflows</h2>
      <p className="muted small">A workflow takes the file you’ve selected through several modules in turn: the file each step makes is the one the next step opens.</p>
      <ul className="ds-wf-list">
        {all.map((w) => {
          const blocked = current ? blockedStep(w, current.type) : null
          return (
            <li key={w.id}>
              <div>
                <b>{w.name}</b>{!w.builtIn && <span className="muted small"> (yours)</span>}
                <p className="small">{w.builtIn ? w.summary : ''} <span className="muted">{describeSteps(w)}</span></p>
              </div>
              <span className="dw-page-acts">
                {current && !blocked && <button type="button" className="btn primary sm" onClick={() => onStart(w)}>Start with {current.name.length > 24 ? 'this file' : current.name}</button>}
                {current && blocked && <span className="muted small">{blocked.name} doesn’t open this kind of file.</span>}
                {!current && <span className="muted small">Select a file to start.</span>}
                {!w.builtIn && <button type="button" className="linkish small" onClick={() => onDelete(w.id)} aria-label={`Delete the workflow ${w.name}`}>Delete</button>}
              </span>
            </li>
          )
        })}
        {COMING_WORKFLOWS.map((w) => <li key={w.name} className="ds-wf-coming"><div><b>{w.name}</b><p className="small muted">{w.summary} Coming with release {w.release}.</p></div></li>)}
      </ul>
      {!building ? <button type="button" className="btn ghost sm" onClick={() => setBuilding(true)}>Make your own workflow</button> : (
        <fieldset className="dw-fields ds-wf-build">
          <legend>Your own workflow</legend>
          <label className="ds-field">Name<input value={name} onChange={(e) => setName(e.target.value)} placeholder="Monthly report for the board" /></label>
          <ol className="dw-files">{steps.map((s, i) => (
            <li key={i}><span>{STEPS[s].name}</span>
              <span className="dw-page-acts">
                <button type="button" className="linkish small" aria-label={`Move ${STEPS[s].name} earlier`} disabled={i === 0} onClick={() => setSteps((a) => { const b = [...a]; [b[i - 1], b[i]] = [b[i], b[i - 1]]; return b })}>↑</button>
                <button type="button" className="linkish small" aria-label={`Move ${STEPS[s].name} later`} disabled={i === steps.length - 1} onClick={() => setSteps((a) => { const b = [...a]; [b[i + 1], b[i]] = [b[i], b[i + 1]]; return b })}>↓</button>
                <button type="button" className="linkish small" aria-label={`Remove step ${i + 1}, ${STEPS[s].name}`} onClick={() => setSteps((a) => a.filter((_, j) => j !== i))}>Remove</button>
              </span></li>
          ))}</ol>
          <div className="dw-row">
            <label className="ds-field">Add a step<select value={pick} onChange={(e) => setPick(e.target.value as StepId)}>{STEP_IDS.map((s) => <option key={s} value={s}>{STEPS[s].name}</option>)}</select></label>
            <button type="button" className="btn ghost sm" disabled={steps.length >= 12} onClick={() => setSteps((a) => [...a, pick])}>Add</button>
          </div>
          <p className="muted small">Saved in this project: just the steps, no files or content.</p>
          <div className="dr-done-actions">
            <button type="button" className="btn primary sm" disabled={!name.trim() || !steps.length} onClick={save}>Save workflow</button>
            <button type="button" className="btn ghost sm" onClick={() => setBuilding(false)}>Cancel</button>
          </div>
        </fieldset>
      )}
    </section>
  )
}

/** Shown above the module while a workflow runs. */
export function StepBar({ run, made, onNext, onStop }: { run: WorkflowRun; made: TrayFile | null; onNext: () => void; onStop: () => void }) {
  const s = run.wf.steps[run.step]
  const last = run.step === run.wf.steps.length - 1
  const next = last ? null : STEPS[run.wf.steps[run.step + 1].step]
  /** Redact must make a file before moving on, so an unredacted original never reaches the next step. */
  const mustMake = STEPS[s.step].module === 'redact'
  return (
    <div className="ds-stepbar" role="region" aria-label={`Workflow: ${run.wf.name}`}>
      <ol className="ds-steps">
        {run.wf.steps.map((x, i) => <li key={i} className={i === run.step ? 'on' : i < run.step ? 'done' : undefined} aria-current={i === run.step ? 'step' : undefined}>{STEPS[x.step].name}</li>)}
      </ol>
      <p className="small"><b>{run.wf.name}: step {run.step + 1} of {run.wf.steps.length}, {STEPS[s.step].name}.</b> {STEPS[s.step].hint}{s.policy ? ` The “${s.policy}” policy is selected.` : ''}</p>
      <div className="dw-bar">
        {next && <button type="button" className="btn primary sm" onClick={onNext} disabled={!made && mustMake}>Next: {next.name}{made ? ` with ${made.name.length > 30 ? 'the new file' : made.name}` : ''}</button>}
        {next && !made && mustMake && <span className="muted small">Apply and check, then add the redacted file to your files first: the next step mustn’t get the original.</span>}
        {next && !made && !mustMake && <span className="muted small">No new file yet: if this step has nothing to change, the next step uses the same file.</span>}
        <button type="button" className="btn ghost sm" onClick={onStop}>{last ? 'Finish the workflow' : 'Stop the workflow'}</button>
      </div>
    </div>
  )
}
