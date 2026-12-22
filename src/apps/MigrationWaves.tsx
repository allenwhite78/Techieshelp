'use client'
import { Fragment, useState } from 'react'
import { Check, Field, OutputBox, Segmented, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { SAMPLE, STRATEGIES, blank, checks, suggest, summary, toCsv, toMarkdown, waves, type Answers, type App, type Level, type Plan, type Strategy } from './MigrationWaves.logic'

const TOOL = 'migration-wave-planner'
const LEVELS: [Level, string][] = [[1, 'Low'], [2, 'Medium'], [3, 'High']]
const NO: Answers = { unused: false, saas: false, constraint: false, vmware: false, needsChange: false, managedFit: false }
const QUESTIONS: [keyof Answers, string][] = [
  ['unused', 'Hardly used, or another system already does the job'],
  ['constraint', 'Must stay put for now (hardware, licensing, latency or compliance)'],
  ['saas', 'A SaaS product could replace it'],
  ['needsChange', 'Needs major change anyway (scale, features, end-of-life code)'],
  ['managedFit', 'Database or web tier would suit a managed service'],
  ['vmware', 'Runs on VMware'],
]

export default function MigrationWaves(_: ToolProps) {
  // Application inventories are internal, so the plan stays in this browser.
  const [plan, setPlan, clear] = useLocalDraft<Plan>('migration-waves', SAMPLE)
  const [helpFor, setHelpFor] = useState<number | null>(null)
  const [answers, setAnswers] = useState<Answers>(NO)
  const [format, setFormat] = useState<'md' | 'csv'>('md')
  const setApp = (i: number, p: Partial<App>) => setPlan((x) => ({ ...x, apps: x.apps.map((a, j) => (j === i ? { ...a, ...p } : a)) }))
  const ws = waves(plan)
  const s = summary(plan.apps)
  const issues = checks(plan.apps)
  const s2 = suggest(answers)

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setPlan(SAMPLE)} onClear={() => { clear(); setPlan({ ...SAMPLE, title: '', apps: [blank()] }) }} />
      <div className="tool-grid">
        <Field label="Plan name">{(id) => <input id={id} value={plan.title} onChange={(e) => setPlan((x) => ({ ...x, title: e.target.value }))} />}</Field>
        <Field label="Applications per wave" hint="Dependent apps always move together">{(id) => <input id={id} type="number" min={1} max={50} value={plan.perWave} onChange={(e) => setPlan((x) => ({ ...x, perWave: Number(e.target.value) || 1 }))} />}</Field>
      </div>
      <Check label="Start with a pilot wave" hint="The simplest low-criticality group goes first, to prove the process" checked={plan.pilot} onChange={(v) => setPlan((x) => ({ ...x, pilot: v }))} />

      <div className="table-wrap">
        <table className="result compact mw-table">
          <thead><tr><th>Application</th><th>Strategy</th><th>Criticality</th><th>Complexity</th><th>Depends on</th><th>Notes</th><th><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>
            {plan.apps.map((a, i) => (
              <Fragment key={i}>
                <tr>
                  <td><input aria-label={`Application ${i + 1} name`} value={a.name} onChange={(e) => setApp(i, { name: e.target.value })} style={{ minWidth: 140 }} /></td>
                  <td>
                    <select aria-label={`${a.name} strategy`} value={a.strategy} onChange={(e) => setApp(i, { strategy: e.target.value as Strategy })}>{(Object.keys(STRATEGIES) as Strategy[]).map((k) => <option key={k} value={k}>{STRATEGIES[k].label}</option>)}</select>
                    <button type="button" className="btn ghost sm" style={{ display: 'block', marginTop: 4 }} aria-expanded={helpFor === i} onClick={() => { setHelpFor(helpFor === i ? null : i); setAnswers(NO) }}>Help me choose</button>
                  </td>
                  <td><select aria-label={`${a.name} criticality`} value={a.criticality} onChange={(e) => setApp(i, { criticality: Number(e.target.value) as Level })}>{LEVELS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></td>
                  <td><select aria-label={`${a.name} complexity`} value={a.complexity} onChange={(e) => setApp(i, { complexity: Number(e.target.value) as Level })}>{LEVELS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></td>
                  <td><input aria-label={`${a.name} depends on`} placeholder="Other apps, comma-separated" value={a.dependsOn} onChange={(e) => setApp(i, { dependsOn: e.target.value })} style={{ minWidth: 180 }} /></td>
                  <td><input aria-label={`${a.name} notes`} value={a.notes} onChange={(e) => setApp(i, { notes: e.target.value })} style={{ minWidth: 160 }} /></td>
                  <td><button type="button" className="btn ghost sm" aria-label={`Remove ${a.name}`} onClick={() => setPlan((x) => ({ ...x, apps: x.apps.filter((_, j) => j !== i) }))}>✕</button></td>
                </tr>
                {helpFor === i && (
                  <tr><td colSpan={7} style={{ whiteSpace: 'normal' }}>
                    <div style={{ maxWidth: 640 }}>
                      {QUESTIONS.map(([k, l]) => <Check key={k} label={l} checked={answers[k]} onChange={(v) => setAnswers({ ...answers, [k]: v })} />)}
                      <p style={{ margin: '8px 0' }}><strong>{STRATEGIES[s2.strategy].label}:</strong> {s2.why}</p>
                      <button type="button" className="btn sm" onClick={() => { setApp(i, { strategy: s2.strategy }); setHelpFor(null) }}>Use {STRATEGIES[s2.strategy].label}</button>
                    </div>
                  </td></tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
      <div className="pill-row"><button type="button" className="btn ghost sm" onClick={() => setPlan((x) => ({ ...x, apps: [...x.apps, blank()] }))}>+ Application</button></div>

      <div className="stat-row">
        {(Object.keys(STRATEGIES) as Strategy[]).filter((k) => s[k]).map((k) => <div key={k} className="stat" title={STRATEGIES[k].help}><span className="stat-label">{STRATEGIES[k].label}</span><span className="stat-value mono">{s[k]}</span></div>)}
      </div>
      {issues.length > 0 && <div className="callout warning"><strong>Check these</strong><ul style={{ margin: '6px 0 0', paddingLeft: 20 }}>{issues.map((m) => <li key={m}>{m}</li>)}</ul></div>}

      <h3>Waves</h3>
      <div className="ref-list">
        {ws.map((w) => (
          <div key={w.n} className="ca-card">
            <strong>{w.label}</strong> <span className="muted">{w.groups.reduce((n, g) => n + g.apps.length, 0)} app{w.groups.reduce((n, g) => n + g.apps.length, 0) === 1 ? '' : 's'} · relative effort {Math.round(w.effort * 10) / 10}</span>
            <ul style={{ margin: '6px 0 0', paddingLeft: 20 }}>
              {w.groups.map((g, gi) => (
                <li key={gi}>
                  {g.apps.map((i) => `${plan.apps[i].name} (${STRATEGIES[plan.apps[i].strategy].label.toLowerCase()})`).join(' + ')}
                  {g.apps.length > 1 && <span className="muted"> · move together</span>}
                  {g.apps.length > plan.perWave && <span className="muted"> · bigger than a wave: plan a longer window</span>}
                </li>
              ))}
            </ul>
          </div>
        ))}
        {ws.length === 0 && <p className="muted">Nothing is moving yet.</p>}
      </div>

      <details className="ca-section">
        <summary><span>The 7 Rs</span></summary>
        <div className="ca-section-body"><ul style={{ margin: 0, paddingLeft: 20 }}>{(Object.keys(STRATEGIES) as Strategy[]).map((k) => <li key={k}><strong>{STRATEGIES[k].label}:</strong> {STRATEGIES[k].help}</li>)}</ul></div>
      </details>

      <Segmented label="Export" value={format} onChange={setFormat} options={[{ value: 'md', label: 'Wave plan (Markdown)' }, { value: 'csv', label: 'Inventory (CSV)' }]} />
      <OutputBox tool={TOOL} label={format === 'md' ? 'Markdown' : 'CSV'} value={format === 'md' ? toMarkdown(plan) : toCsv(plan)} filename={format === 'md' ? 'migration-waves.md' : 'migration-inventory.csv'} mime={format === 'csv' ? 'text/csv' : 'text/markdown'} minRows={10} exports={{ image: { markdown: toMarkdown(plan) } }} />
      <p className="note">Apps that depend on each other move in the same wave so nothing is split across the network mid-migration. Waves go from least to most critical. Effort is relative (strategy × complexity), for comparing waves rather than estimating days. Your plan is saved in this browser only.</p>
    </div>
  )
}
