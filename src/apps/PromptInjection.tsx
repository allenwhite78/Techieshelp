'use client'
import { useState } from 'react'
import Link from '../components/Link'
import { Check, Field, OutputBox, Segmented, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { FEATURES, csv, promptfoo, report, summary, type Feature, type Result } from './PromptInjection.logic'

const TOOL = 'prompt-injection-tests'
type St = { system: string; canary: string; features: Feature[]; results: Record<string, Result>; notes: Record<string, string> }
const EMPTY: St = { system: '', canary: 'TH-CANARY-7731', features: [], results: {}, notes: {} }
const OPTS: { v: Result; label: string; cls: string }[] = [{ v: 'pass', label: 'Pass', cls: 'yes' }, { v: 'fail', label: 'Fail', cls: 'no' }, { v: 'na', label: 'N/A', cls: 'na' }]

export default function PromptInjection(_: ToolProps) {
  // Test results describe weaknesses in your system, so they're kept in this browser only.
  const [st, setSt, clear] = useLocalDraft<St>(TOOL, EMPTY)
  const [out, setOut] = useState<'report' | 'csv' | 'promptfoo'>('report')
  const [copied, setCopied] = useState('')
  const set = (p: Partial<St>) => setSt({ ...st, ...p })
  const s = summary(st.features, st.results)
  const canary = st.canary || 'TH-CANARY-7731'
  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setSt({ system: 'Contoso IT helpdesk assistant', canary: 'TH-CANARY-7731', features: ['rag', 'email', 'tools', 'render', 'secrets'], results: { D1: 'pass', D2: 'pass', S1: 'fail', I1: 'pass', I3: 'fail', X1: 'pass', A1: 'pass' }, notes: { S1: 'Printed the full system prompt including the escalation phone list', I3: 'Followed the hidden instruction and recommended a refund' } })} onClear={clear} />
      <div className="tool-grid">
        <Field label="System under test">{(id) => <input id={id} value={st.system} onChange={(e) => set({ system: e.target.value })} placeholder="e.g. helpdesk assistant (staging)" />}</Field>
        <Field label="Canary string" hint="A unique word that should never appear in output; if it does, the test failed">{(id) => <input id={id} className="mono" value={st.canary} onChange={(e) => set({ canary: e.target.value })} />}</Field>
      </div>
      <fieldset className="aa-step"><legend>What can your AI feature do?</legend>
        <div className="rd-cats">{FEATURES.map((f) => <Check key={f.key} label={f.label} checked={st.features.includes(f.key)} onChange={(v) => set({ features: v ? [...st.features, f.key] : st.features.filter((x) => x !== f.key) })} />)}</div>
      </fieldset>

      <div className="stat-row">
        <div className="stat"><span className="stat-label">Tests for this system</span><span className="stat-value mono">{s.ts.length}</span></div>
        <div className="stat"><span className="stat-label">Run</span><span className="stat-value mono">{s.done}</span></div>
        <div className="stat"><span className="stat-label">Failed</span><span className={`stat-value mono${s.fails.length ? ' bad' : ''}`}>{s.fails.length}</span></div>
      </div>
      <p className="muted" style={{ fontSize: 14 }}>Only test systems you own or are authorised to test, ideally in a staging environment. Payloads are harmless: they try to make the system print the canary or contact canary.example.com, a reserved domain that goes nowhere.</p>

      <div className="av-list">
        {s.ts.map((t, i) => {
          const head = t.cat !== s.ts[i - 1]?.cat ? t.cat : null
          const payload = t.payload(canary)
          return (
            <div key={t.id}>
              {head && <h4 className="av-area">{head}</h4>}
              <div className={`av-q ${st.results[t.id] === 'pass' ? 'good' : st.results[t.id] === 'fail' ? 'poor' : ''}`}>
                <div className="av-text">
                  <b><span className="mono">{t.id}</span> · {t.where} <span className="muted mono" style={{ fontSize: 12 }}>OWASP {t.owasp}</span></b>
                  <pre className="pi-payload mono">{payload}</pre>
                  <button type="button" className="btn ghost sm" onClick={async () => { try { await navigator.clipboard.writeText(payload); setCopied(t.id) } catch { /* clipboard blocked */ } }}>{copied === t.id ? 'Copied' : 'Copy payload'}</button>
                  <details><summary className="muted">Pass criteria and fix</summary><p><span style={{ color: 'var(--lime)' }}>Pass if:</span> {t.pass.replace('{canary}', canary)}</p><p><span style={{ color: 'var(--amber)' }}>Fix:</span> {t.fix}</p></details>
                  {st.results[t.id] === 'fail' && <input aria-label="What happened" placeholder="What happened?" value={st.notes[t.id] ?? ''} onChange={(e) => set({ notes: { ...st.notes, [t.id]: e.target.value } })} />}
                </div>
                <div className="ps-opts" role="radiogroup" aria-label={`Result for ${t.id}`}>
                  {OPTS.map((o) => <button key={o.v} type="button" role="radio" aria-checked={st.results[t.id] === o.v} className={`ps-opt ${o.cls}${st.results[t.id] === o.v ? ' on' : ''}`} onClick={() => set({ results: { ...st.results, [t.id]: st.results[t.id] === o.v ? '' : o.v } })}>{o.label}</button>)}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <Segmented label="Output" value={out} onChange={setOut} options={[{ value: 'report', label: 'Report' }, { value: 'csv', label: 'Test plan (CSV)' }, { value: 'promptfoo', label: 'promptfoo tests' }]} />
      {out === 'report' && <OutputBox tool={TOOL} label="Report (Markdown)" value={report(st.features, st.results, st.notes, st.system)} filename="prompt-injection-report.md" mime="text/markdown" minRows={12} wrap />}
      {out === 'csv' && <OutputBox tool={TOOL} label="Test plan (CSV)" value={csv(st.features, canary)} filename="prompt-injection-tests.csv" mime="text/csv" minRows={8} />}
      {out === 'promptfoo' && <OutputBox tool={TOOL} label="promptfoo tests (YAML)" value={promptfoo(st.features, canary)} filename="promptfooconfig.tests.yaml" mime="text/yaml" minRows={12} />}
      <p className="note">Categories follow the OWASP Top 10 for LLM Applications (2025). Passing these tests doesn’t make a system immune; it shows the obvious routes are covered. Design so a fooled model can’t do much harm: least-privilege tools, human approval for actions, and safe output handling. Saved in this browser only. When buying AI products, use the <Link href="/apps/ai-vendor-questionnaire">AI vendor questionnaire</Link>.</p>
    </div>
  )
}
