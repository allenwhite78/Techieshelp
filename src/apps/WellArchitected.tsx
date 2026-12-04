'use client'
import { Field, OutputBox, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { ALL_ITEMS, PILLARS, overall, report, risks, scorePillar, type Answer } from './WellArchitected.logic'

const TOOL = 'well-architected-checklist'
type Draft = { workload: string; answers: Record<string, Answer>; notes: Record<string, string> }
const EMPTY: Draft = { workload: '', answers: {}, notes: {} }
const CHOICES: { value: Answer; label: string }[] = [{ value: 'yes', label: 'Yes' }, { value: 'partial', label: 'Partly' }, { value: 'no', label: 'No' }, { value: 'na', label: 'N/A' }]
const SAMPLE: Draft = {
  workload: 'Customer portal',
  answers: Object.fromEntries(ALL_ITEMS.map((i, n) => [i.id, (['yes', 'yes', 'partial', 'no', 'yes', 'partial', 'yes'] as Answer[])[n % 7]])),
  notes: { rel3: 'Backups run nightly; last restore test was 2024' },
}

export default function WellArchitected(_: ToolProps) {
  // Reviews are internal, so answers are kept in this browser only.
  const [d, setD, clear] = useLocalDraft<Draft>('well-architected', EMPTY)
  const answer = (id: string, a: Answer) => setD((x) => ({ ...x, answers: { ...x.answers, [id]: x.answers[id] === a ? '' : a } }))
  const note = (id: string, v: string) => setD((x) => ({ ...x, notes: { ...x.notes, [id]: v } }))
  const scores = PILLARS.map((p) => scorePillar(p, d.answers))
  const total = overall(d.answers)
  const r = risks(d.answers)
  const answered = scores.reduce((t, s) => t + s.answered, 0)
  const md = report(d.workload, d.answers, d.notes, new Date().toISOString().slice(0, 10))

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setD(SAMPLE)} onClear={clear} />
      <Field label="Workload being reviewed">{(id) => <input id={id} value={d.workload} onChange={(e) => setD((x) => ({ ...x, workload: e.target.value }))} placeholder="e.g. Customer portal" />}</Field>

      <div className="wa-scores" aria-live="polite">
        <div className="wa-total"><span className="mono">{total ?? '—'}{total != null && '%'}</span><small>{answered}/{ALL_ITEMS.length} answered</small></div>
        {scores.map((s) => (
          <a key={s.key} href={`#wa-${s.key}`} className="wa-pillar">
            <span>{s.name}</span>
            <div className="wa-bar"><div style={{ width: `${s.score ?? 0}%`, background: s.score == null ? 'transparent' : s.score >= 75 ? 'var(--lime)' : s.score >= 50 ? 'var(--amber)' : 'var(--rose)' }} /></div>
            <span className="mono">{s.score ?? '—'}{s.score != null && '%'}</span>
          </a>
        ))}
      </div>

      {PILLARS.map((p) => (
        <section key={p.key} id={`wa-${p.key}`} style={{ marginTop: 22 }}>
          <h3 style={{ marginBottom: 8 }}>{p.name}</h3>
          <div style={{ display: 'grid', gap: 10 }}>
            {p.items.map((i) => (
              <div key={i.id} className="err-card" style={{ gap: 6 }}>
                <div style={{ display: 'flex', gap: 12, justifyContent: 'space-between', flexWrap: 'wrap', alignItems: 'center' }}>
                  <span style={{ flex: '1 1 320px' }}>{i.text}{i.weight === 3 && <span className="kind" style={{ marginLeft: 8, fontFamily: 'var(--mono)', fontSize: 11 }}>key</span>}</span>
                  <div className="seg" role="radiogroup" aria-label={i.text}>
                    {CHOICES.map((c) => <button key={c.value} type="button" role="radio" aria-checked={d.answers[i.id] === c.value} className={d.answers[i.id] === c.value ? 'on' : ''} onClick={() => answer(i.id, c.value)}>{c.label}</button>)}
                  </div>
                </div>
                {i.hint && <small className="muted">{i.hint}</small>}
                {(d.answers[i.id] === 'no' || d.answers[i.id] === 'partial' || d.notes[i.id]) && (
                  <input aria-label={`Note for: ${i.text}`} value={d.notes[i.id] ?? ''} onChange={(e) => note(i.id, e.target.value)} placeholder="Note or action (optional)" style={{ fontSize: 14 }} />
                )}
              </div>
            ))}
          </div>
        </section>
      ))}

      <h3 style={{ marginTop: 26 }}>Risks to address ({r.length})</h3>
      {r.length ? (
        <div className="table-wrap">
          <table className="result">
            <thead><tr><th>Level</th><th>Pillar</th><th>Practice</th></tr></thead>
            <tbody>{r.map((x) => <tr key={x.text}><td className={`mono ${x.level === 'High' ? 'bad-text' : ''}`}>{x.level}</td><td>{x.pillar}</td><td style={{ whiteSpace: 'normal' }}>{x.text}</td></tr>)}</tbody>
          </table>
        </div>
      ) : <p className="muted">Answer “No” or “Partly” to any practice and it appears here, ranked by impact.</p>}

      <OutputBox tool={TOOL} label="Review report (Markdown)" value={answered ? md : ''} filename={`well-architected-${(d.workload || 'review').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`} mime="text/markdown" minRows={8} />
      <p className="note">Covers the pillars shared by the AWS and Azure Well-Architected Frameworks in a quick self-assessment. It’s a conversation starter, not a substitute for the full official reviews. Your answers are saved in this browser only and never uploaded.</p>
    </div>
  )
}
