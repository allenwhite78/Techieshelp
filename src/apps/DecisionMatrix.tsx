'use client'
import { useState } from 'react'
import { Field, OutputBox, Segmented, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { MAX_SCORE, SAMPLE, check, margin, score, sensitivity, toCsv, toMarkdown, winner, type Matrix } from './DecisionMatrix.logic'

const TOOL = 'decision-matrix'
const EMPTY: Matrix = { title: '', criteria: [{ name: '', weight: 5 }], options: ['', ''], scores: [[0], [0]] }
const LIMIT = 12
const ROW = { display: 'flex', gap: 6, alignItems: 'center', minWidth: 160 } as const

export default function DecisionMatrix(_: ToolProps) {
  // Option names can be commercially sensitive, so the matrix stays in this browser.
  const [m, setM, clear] = useLocalDraft<Matrix>('decision-matrix', SAMPLE)
  const [fmt, setFmt] = useState<'md' | 'csv'>('md')
  const issues = check(m)
  const results = score(m)
  const best = issues.length ? null : winner(m)
  const gap = issues.length ? 0 : margin(m)
  const sens = issues.length ? [] : sensitivity(m)

  const upd = (fn: (x: Matrix) => void) => setM((p) => { const c: Matrix = JSON.parse(JSON.stringify(p)); fn(c); return c })
  const addCriterion = () => upd((c) => { c.criteria.push({ name: '', weight: 5 }); c.scores.forEach((r) => r.push(0)) })
  const delCriterion = (j: number) => upd((c) => { c.criteria.splice(j, 1); c.scores.forEach((r) => r.splice(j, 1)) })
  const addOption = () => upd((c) => { c.options.push(''); c.scores.push(c.criteria.map(() => 0)) })
  const delOption = (i: number) => upd((c) => { c.options.splice(i, 1); c.scores.splice(i, 1) })
  const num = (v: string, max: number) => Math.min(max, Math.max(0, Number(v) || 0))

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setM(SAMPLE)} onClear={() => { clear(); setM(EMPTY) }} />
      <Field label="Decision">{(id) => <input id={id} value={m.title} placeholder="e.g. Choose a backup vendor" onChange={(e) => upd((c) => { c.title = e.target.value })} />}</Field>
      <div className="table-wrap">
        <table className="result compact">
          <thead>
            <tr>
              <th>Criterion</th>
              <th>Weight (0–10)</th>
              {m.options.map((o, i) => (
                <th key={i}>
                  <div style={ROW}>
                  <input aria-label={`Option ${i + 1} name`} value={o} placeholder={`Option ${i + 1}`} onChange={(e) => upd((c) => { c.options[i] = e.target.value })} />
                  {m.options.length > 2 && <button type="button" className="icon-btn" aria-label={`Remove option ${o || i + 1}`} onClick={() => delOption(i)}>×</button>}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {m.criteria.map((cr, j) => (
              <tr key={j}>
                <td>
                  <div style={ROW}>
                  <input aria-label={`Criterion ${j + 1}`} value={cr.name} placeholder="e.g. Cost" onChange={(e) => upd((c) => { c.criteria[j].name = e.target.value })} />
                  {m.criteria.length > 1 && <button type="button" className="icon-btn" aria-label={`Remove criterion ${cr.name || j + 1}`} onClick={() => delCriterion(j)}>×</button>}
                  </div>
                </td>
                <td><input className="mono" type="number" min={0} max={10} aria-label={`Weight for ${cr.name || `criterion ${j + 1}`}`} value={cr.weight} onChange={(e) => upd((c) => { c.criteria[j].weight = num(e.target.value, 10) })} /></td>
                {m.options.map((o, i) => (
                  <td key={i}><input className="mono" type="number" min={0} max={MAX_SCORE} aria-label={`${o || `Option ${i + 1}`} score for ${cr.name || `criterion ${j + 1}`}`} value={m.scores[i]?.[j] ?? 0} onChange={(e) => upd((c) => { c.scores[i][j] = num(e.target.value, MAX_SCORE) })} /></td>
                ))}
              </tr>
            ))}
            <tr>
              <td><b>Weighted score</b></td><td></td>
              {results.map((r) => <td key={r.index} className="mono"><b>{r.pct.toFixed(1)}%</b> <span className="muted">#{r.rank}</span><div className="usage-bar" aria-hidden><span style={{ width: `${r.pct}%` }} /></div></td>)}
            </tr>
          </tbody>
        </table>
      </div>
      <div className="tool-actions">
        <button type="button" className="btn ghost sm" onClick={addCriterion} disabled={m.criteria.length >= LIMIT * 2}>+ Criterion</button>
        <button type="button" className="btn ghost sm" onClick={addOption} disabled={m.options.length >= LIMIT}>+ Option</button>
      </div>
      <p className="note">Score each option 0 (doesn’t meet it) to {MAX_SCORE} (fully meets it). Set weights before scoring, so the weights reflect what matters rather than which option you prefer. Saved in this browser only.</p>

      {issues.length > 0 ? (
        <p className="status bad" aria-live="polite">{issues.join(' ')}</p>
      ) : best && (
        <>
          <p className={`status ${gap >= 5 ? 'good' : 'bad'}`} aria-live="polite">
            {gap >= 5
              ? `${best.option || 'The top option'} leads by ${gap.toFixed(1)} points, mostly on ${topReasons(m, best.index)}.`
              : `Near tie: ${best.option || 'the top option'} is only ${gap.toFixed(1)} points ahead. Treat the top options as equal and decide on the criteria that matter most.`}
          </p>
          {sens.some((x) => x.ifRemoved || x.ifDoubled) ? (
            <div className="table-wrap">
              <table className="result compact">
                <thead><tr><th>If this weight changes…</th><th>Removed (0)</th><th>Doubled</th></tr></thead>
                <tbody>{sens.filter((x) => x.ifRemoved || x.ifDoubled).map((x) => <tr key={x.criterion}><td>{x.criterion}</td><td>{x.ifRemoved ? `${x.ifRemoved} wins` : 'No change'}</td><td>{x.ifDoubled ? `${x.ifDoubled} wins` : 'No change'}</td></tr>)}</tbody>
              </table>
            </div>
          ) : <p className="note">The result is robust: removing or doubling any single weight doesn’t change the winner.</p>}
          <Segmented label="Export format" value={fmt} onChange={setFmt} options={[{ value: 'md', label: 'Markdown' }, { value: 'csv', label: 'CSV' }]} />
          <OutputBox tool={TOOL} label={fmt === 'md' ? 'Markdown (for a wiki, ADR or Confluence)' : 'CSV (for Excel)'} value={fmt === 'md' ? toMarkdown(m) : toCsv(m)} filename={fmt === 'md' ? 'decision-matrix.md' : 'decision-matrix.csv'} mime={fmt === 'csv' ? 'text/csv' : 'text/markdown'} minRows={8} exports={{ slides: true, image: { markdown: toMarkdown(m) } }} />
        </>
      )}
    </div>
  )
}

function topReasons(m: Matrix, i: number) {
  const r = score(m)[i]
  return r.contributions
    .map((v, j) => ({ v, name: m.criteria[j].name || `criterion ${j + 1}` }))
    .sort((a, b) => b.v - a.v)
    .slice(0, 2)
    .map((x) => x.name)
    .join(' and ')
}
