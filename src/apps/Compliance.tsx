'use client'
import { Field, OutputBox, Segmented, SourceLinks, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { CONTROLS, FRAMEWORKS, LAST_CHECKED, SOURCES, readiness, toCsv, toMarkdown, type FrameworkKey, type Status } from './Compliance.logic'

const TOOL = 'compliance-readiness-mapper'
type Draft = { org: string; frameworks: FrameworkKey[]; answers: Record<string, Status>; format: 'md' | 'csv' }
const EMPTY: Draft = { org: '', frameworks: ['ce', 'iso', 'nis2'], answers: {}, format: 'md' }
const SAMPLE: Draft = { ...EMPTY, org: 'Example Ltd', answers: Object.fromEntries(CONTROLS.map((c, i) => [c.id, (['yes', 'partial', 'yes', 'no', 'yes'] as Status[])[i % 5]])) }
const AREAS = [...new Set(CONTROLS.map((c) => c.area))]
const CHOICES: { value: Status; label: string }[] = [{ value: 'yes', label: 'In place' }, { value: 'partial', label: 'Partly' }, { value: 'no', label: 'Missing' }]

export default function Compliance(_: ToolProps) {
  // Security posture is sensitive: answers stay in this browser only.
  const [d, setD, clear] = useLocalDraft<Draft>('compliance', EMPTY)
  const toggleFw = (k: FrameworkKey) => setD((x) => ({ ...x, frameworks: x.frameworks.includes(k) ? x.frameworks.filter((f) => f !== k) : [...x.frameworks, k] }))
  const answer = (id: string, a: Status) => setD((x) => ({ ...x, answers: { ...x.answers, [id]: x.answers[id] === a ? '' : a } }))
  const shown = FRAMEWORKS.filter((f) => d.frameworks.includes(f.key))
  const answered = CONTROLS.filter((c) => d.answers[c.id]).length
  const out = d.format === 'csv' ? toCsv(d.frameworks, d.answers) : toMarkdown(d.frameworks, d.answers, d.org)

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setD({ ...SAMPLE, frameworks: d.frameworks })} onClear={clear} />
      <div className="field">
        <span className="field-label">Frameworks to check against</span>
        <div className="pill-row">{FRAMEWORKS.map((f) => <button key={f.key} type="button" title={f.note} className={`pill ${d.frameworks.includes(f.key) ? 'on' : ''}`} aria-pressed={d.frameworks.includes(f.key)} onClick={() => toggleFw(f.key)}>{f.short}</button>)}</div>
      </div>
      <Field label="Organisation (optional, for the report)">{(id) => <input id={id} value={d.org} onChange={(e) => setD((x) => ({ ...x, org: e.target.value }))} />}</Field>

      {shown.length > 0 && (
        <div className="wa-scores" aria-live="polite" style={{ gridTemplateColumns: '1fr' }}>
          {shown.map((f) => {
            const r = readiness(f.key, d.answers)
            return (
              <div key={f.key} className="wa-pillar" style={{ gridTemplateColumns: '170px 1fr 120px' }}>
                <span title={f.note}>{f.short}</span>
                <div className="wa-bar"><div style={{ width: `${r.pct ?? 0}%`, background: r.pct == null ? 'transparent' : r.pct >= 80 ? 'var(--lime)' : r.pct >= 50 ? 'var(--amber)' : 'var(--rose)' }} /></div>
                <span className="mono" style={{ fontSize: 13 }}>{r.pct ?? '—'}{r.pct != null && '%'} · {r.gaps.length} gaps</span>
              </div>
            )
          })}
          <small className="muted">{answered}/{CONTROLS.length} controls answered</small>
        </div>
      )}

      {AREAS.map((area) => (
        <section key={area} style={{ marginTop: 18 }}>
          <h3 style={{ marginBottom: 8 }}>{area}</h3>
          <div style={{ display: 'grid', gap: 10 }}>
            {CONTROLS.filter((c) => c.area === area).map((c) => {
              const refs = shown.filter((f) => c.refs[f.key])
              return (
                <div key={c.id} className="err-card" style={{ gap: 6, opacity: refs.length || !shown.length ? 1 : 0.55 }}>
                  <div style={{ display: 'flex', gap: 12, justifyContent: 'space-between', flexWrap: 'wrap', alignItems: 'center' }}>
                    <span style={{ flex: '1 1 320px' }}>{c.text}</span>
                    <div className="seg" role="radiogroup" aria-label={c.text}>
                      {CHOICES.map((ch) => <button key={ch.value} type="button" role="radio" aria-checked={d.answers[c.id] === ch.value} className={d.answers[c.id] === ch.value ? 'on' : ''} onClick={() => answer(c.id, ch.value)}>{ch.label}</button>)}
                    </div>
                  </div>
                  <small className="muted mono" style={{ fontSize: 12 }}>{refs.length ? refs.map((f) => `${f.short}: ${c.refs[f.key]}`).join(' · ') : 'Not mapped to the frameworks you picked'}</small>
                </div>
              )
            })}
          </div>
        </section>
      ))}

      <div className="field" style={{ marginTop: 18 }}>
        <span className="field-label">Export</span>
        <Segmented label="Export format" value={d.format} onChange={(format) => setD((x) => ({ ...x, format }))} options={[{ value: 'md', label: 'Gap report (Markdown)' }, { value: 'csv', label: 'Control matrix (CSV)' }]} />
      </div>
      <OutputBox tool={TOOL} label={d.format === 'csv' ? 'CSV' : 'Report'} value={answered ? out : ''} filename={d.format === 'csv' ? 'compliance-control-matrix.csv' : 'compliance-gaps.md'} mime={d.format === 'csv' ? 'text/csv' : 'text/markdown'} minRows={8} />
      <p className="note">
        A readiness check, not an audit. Clause references are indicative and at category level. Each framework also has its own documentation, scoping and evidence requirements (and NIS2 depends on your country’s implementing law), so confirm with the standard or an auditor. Reviewed {LAST_CHECKED}. Your answers are saved in this browser only.<SourceLinks sources={SOURCES} />
      </p>
    </div>
  )
}
