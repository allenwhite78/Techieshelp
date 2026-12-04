'use client'
import { Fragment } from 'react'
import { OutputBox } from '.'
import { answeredCount, rank, type Answers, type Candidate, type Question } from './advisor'

/** Shared UI for advisor tools: questions on the left, ranked answers below. */
export function AdvisorView({ tool, questions, candidates, answers, setAnswers, clouds, top = 3 }: { tool: string; questions: Question[]; candidates: Candidate[]; answers: Answers; setAnswers: (a: Answers) => void; clouds?: string[]; top?: number }) {
  const ranked = rank(candidates, questions, answers)
  const done = answeredCount(questions, answers)
  const pick = (q: Question, v: string) => {
    const cur = answers[q.id] ?? []
    const next = q.multi ? (cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]) : cur[0] === v ? [] : [v]
    setAnswers({ ...answers, [q.id]: next })
  }
  const shown = ranked.filter((r) => !r.excluded).slice(0, top)
  const summary = [
    'Recommendation',
    ...questions.filter((q) => (answers[q.id] ?? []).length).map((q) => `- ${q.text}${q.text.endsWith("?") ? "" : ":"} ${(answers[q.id] ?? []).map((v) => q.choices.find((c) => c.v === v)?.label).join(', ')}`),
    '',
    ...shown.map((r, i) => `${i + 1}. ${r.candidate.name}: ${r.candidate.summary}${r.reasons.length ? `\n   Why: ${r.reasons.join('; ')}` : ''}${r.against.length ? `\n   Watch: ${r.against.join('; ')}` : ''}${r.candidate.examples ? `\n   ${Object.entries(r.candidate.examples).map(([k, v]) => `${k}: ${v}`).join(' | ')}` : ''}`),
  ].join('\n')

  return (
    <>
      <div style={{ display: 'grid', gap: 12 }}>
        {questions.map((q, i) => (
          <fieldset key={q.id} className="err-card" style={{ margin: 0, gap: 8 }}>
            <legend className="sr-only">{q.text}</legend>
            <strong style={{ fontSize: 15 }}>{i + 1}. {q.text}{q.multi && <span className="muted" style={{ fontWeight: 400, fontSize: 13 }}> (pick any)</span>}</strong>
            {q.hint && <small className="muted">{q.hint}</small>}
            <div className="pill-row">
              {q.choices.map((c) => {
                const on = (answers[q.id] ?? []).includes(c.v)
                return <button key={c.v} type="button" className={`pill ${on ? 'on' : ''}`} aria-pressed={on} title={c.hint} onClick={() => pick(q, c.v)}>{c.label}</button>
              })}
            </div>
          </fieldset>
        ))}
      </div>

      <h3 style={{ marginTop: 24 }}>{done ? `Best fits (${done}/${questions.length} answered)` : 'Answer the questions to see recommendations'}</h3>
      {done > 0 && (
        <div style={{ display: 'grid', gap: 12 }} aria-live="polite">
          {shown.map((r, i) => (
            <article key={r.candidate.id} className="err-card" style={i === 0 ? { borderColor: 'var(--cyan)' } : undefined}>
              <h3 style={{ margin: 0 }}><span className="mono accent">{i + 1}</span> {r.candidate.name} {i === 0 && <span className="kind">best fit</span>}</h3>
              <p style={{ margin: 0 }}>{r.candidate.summary}</p>
              {r.reasons.length > 0 && <div><strong style={{ fontSize: 14 }}>Why</strong><ul>{r.reasons.map((x) => <li key={x}>{x}</li>)}</ul></div>}
              {(r.against.length > 0 || r.candidate.watch?.length) && <div><strong style={{ fontSize: 14 }}>Watch out for</strong><ul>{[...r.against, ...(r.candidate.watch ?? [])].map((x) => <li key={x}>{x}</li>)}</ul></div>}
              {r.candidate.examples && (
                <dl className="decode" style={{ fontSize: 13 }}>{Object.entries(r.candidate.examples).filter(([k]) => !clouds || clouds.includes(k)).map(([k, v]) => <Fragment key={k}><dt>{k}</dt><dd>{v}</dd></Fragment>)}</dl>
              )}
            </article>
          ))}
          {ranked.filter((r) => r.excluded).length > 0 && (
            <p className="muted" style={{ fontSize: 13.5 }}>Ruled out: {ranked.filter((r) => r.excluded).map((r) => `${r.candidate.name} (${r.against[0] ?? 'doesn’t fit'})`).join('; ')}.</p>
          )}
          <OutputBox tool={tool} label="Summary" value={summary} filename={`${tool}.txt`} minRows={6} />
        </div>
      )}
    </>
  )
}
