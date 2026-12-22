'use client'
import { useEffect, useState } from 'react'
import { Field, OutputBox, Segmented, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { IMPACT, KIND_HELP, KIND_LABEL, KIND_PLURAL, LIKELIHOOD, RATING_LABEL, RESPONSE_LABEL, SAMPLE, blank, checks, heatmap, ids, rating, score, sorted, toCsv, toMarkdown, type Item, type Kind, type Log, type Rating, type Response, type Status } from './RaidLog.logic'

const TOOL = 'raid-log-generator'
const TONE: Record<Rating, string> = { low: 'var(--lime)', medium: 'var(--amber)', high: 'color-mix(in oklab, var(--amber) 50%, var(--rose))', critical: 'var(--rose)' }
const cellTone = (l: number, i: number) => TONE[rating(l * i)]

export default function RaidLog(_: ToolProps) {
  // Project risks are internal, so the log stays in this browser.
  const [log, setLog, clear] = useLocalDraft<Log>('raid', SAMPLE)
  const [filter, setFilter] = useState<'all' | Kind>('all')
  const [format, setFormat] = useState<'md' | 'csv'>('md')
  const [today, setToday] = useState('')
  useEffect(() => setToday(new Date().toISOString().slice(0, 10)), [])
  const setItem = (i: number, p: Partial<Item>) => setLog((x) => ({ ...x, items: x.items.map((it, j) => (j === i ? { ...it, ...p } : it)) }))
  const id = ids(log.items)
  const issues = checks(log.items, today)
  const grid = heatmap(log.items)
  const rows = sorted(log.items).filter(({ item }) => filter === 'all' || item.kind === filter)

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setLog(SAMPLE)} onClear={() => { clear(); setLog({ project: '', items: [blank('R')] }) }} />
      <Field label="Project">{(fid) => <input id={fid} value={log.project} onChange={(e) => setLog((x) => ({ ...x, project: e.target.value }))} style={{ maxWidth: 520 }} />}</Field>

      <div className="stat-row">
        {(['R', 'A', 'I', 'D'] as Kind[]).map((k) => {
          const open = log.items.filter((i) => i.kind === k && i.status !== 'closed')
          return <div key={k} className="stat"><span className="stat-label">Open {KIND_PLURAL[k].toLowerCase()}</span><span className="stat-value mono">{open.length}</span></div>
        })}
        <div className="stat"><span className="stat-label">High or critical</span><span className="stat-value mono">{log.items.filter((i) => i.status !== 'closed' && ['high', 'critical'].includes(rating(score(i)))).length}</span></div>
      </div>

      <div className="raid-heat" role="table" aria-label="Open risks by likelihood and impact">
        <div className="raid-heat-y" aria-hidden>Impact →</div>
        <div className="raid-heat-grid">
          {[5, 4, 3, 2, 1].map((imp) => (
            <div key={imp} role="row" className="raid-heat-row">
              <span className="raid-heat-label" role="rowheader">{IMPACT[imp - 1]}</span>
              {[1, 2, 3, 4, 5].map((lik) => {
                const n = grid[imp - 1][lik - 1]
                return <span key={lik} role="cell" className="raid-heat-cell" style={{ background: `color-mix(in oklab, ${cellTone(lik, imp)} ${n ? 70 : 18}%, transparent)` }} aria-label={`${LIKELIHOOD[lik - 1]} likelihood, ${IMPACT[imp - 1]} impact: ${n} risk${n === 1 ? '' : 's'}`}>{n || ''}</span>
              })}
            </div>
          ))}
          <div className="raid-heat-row"><span className="raid-heat-label" />{LIKELIHOOD.map((l) => <span key={l} className="raid-heat-x">{l}</span>)}</div>
        </div>
      </div>

      <Segmented label="Show" value={filter} onChange={setFilter} options={[{ value: 'all', label: 'All' }, ...(['R', 'A', 'I', 'D'] as Kind[]).map((k) => ({ value: k, label: KIND_PLURAL[k] }))]} />
      {filter !== 'all' && <p className="muted" style={{ marginTop: -4 }}>{KIND_HELP[filter]}.</p>}

      <div className="table-wrap">
        <table className="result compact raid-table">
          <thead><tr><th>ID</th><th>Type</th><th>Title</th><th>Owner</th><th>Likelihood</th><th>Impact</th><th>Score</th><th>Response</th><th>Action</th><th>Due</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>
            {rows.map(({ item: it, index: i }) => {
              const s = score(it)
              const r = rating(s)
              const bad = issues.some((c) => c.index === i && c.level === 'error')
              return (
                <tr key={i} className={bad ? 'bad' : it.status === 'closed' ? 'dim' : ''}>
                  <td className="mono">{id[i]}</td>
                  <td><select aria-label={`${id[i]} type`} value={it.kind} onChange={(e) => setItem(i, { kind: e.target.value as Kind })}>{(['R', 'A', 'I', 'D'] as Kind[]).map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}</select></td>
                  <td><textarea aria-label={`${id[i]} title`} rows={2} value={it.title} onChange={(e) => setItem(i, { title: e.target.value })} style={{ minWidth: 220, minHeight: 0 }} /></td>
                  <td><input aria-label={`${id[i]} owner`} value={it.owner} onChange={(e) => setItem(i, { owner: e.target.value })} style={{ minWidth: 120 }} /></td>
                  <td>{it.kind === 'I' ? <span className="muted">Happened</span> : <select aria-label={`${id[i]} likelihood`} value={it.likelihood} onChange={(e) => setItem(i, { likelihood: Number(e.target.value) })}>{LIKELIHOOD.map((l, n) => <option key={l} value={n + 1}>{n + 1} {l}</option>)}</select>}</td>
                  <td><select aria-label={`${id[i]} impact`} value={it.impact} onChange={(e) => setItem(i, { impact: Number(e.target.value) })}>{IMPACT.map((l, n) => <option key={l} value={n + 1}>{n + 1} {l}</option>)}</select></td>
                  <td><span className="raid-score" style={{ background: `color-mix(in oklab, ${TONE[r]} 70%, transparent)` }}>{s} {RATING_LABEL[r]}</span></td>
                  <td>{it.kind === 'R' ? <select aria-label={`${id[i]} response`} value={it.response} onChange={(e) => setItem(i, { response: e.target.value as Response })}><option value="">–</option>{Object.entries(RESPONSE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select> : <span className="muted">–</span>}</td>
                  <td><textarea aria-label={`${id[i]} action`} rows={2} value={it.action} onChange={(e) => setItem(i, { action: e.target.value })} style={{ minWidth: 220, minHeight: 0 }} /></td>
                  <td><input aria-label={`${id[i]} due date`} type="date" value={it.due} onChange={(e) => setItem(i, { due: e.target.value })} /></td>
                  <td><select aria-label={`${id[i]} status`} value={it.status} onChange={(e) => setItem(i, { status: e.target.value as Status })}><option value="open">Open</option><option value="monitoring">Monitoring</option><option value="closed">Closed</option></select></td>
                  <td><button type="button" className="btn ghost sm" aria-label={`Remove ${id[i]}`} onClick={() => setLog((x) => ({ ...x, items: x.items.filter((_, j) => j !== i) }))}>✕</button></td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <div className="pill-row">{(['R', 'A', 'I', 'D'] as Kind[]).map((k) => <button key={k} type="button" className="btn ghost sm" onClick={() => setLog((x) => ({ ...x, items: [...x.items, blank(k)] }))}>+ {KIND_LABEL[k]}</button>)}</div>

      {issues.length > 0 ? (
        <div className={`callout ${issues.some((c) => c.level === 'error') ? 'warning' : 'tip'}`}>
          <strong>{issues.filter((c) => c.level === 'error').length} to fix, {issues.filter((c) => c.level === 'warn').length} to check</strong>
          <ul style={{ margin: '6px 0 0', paddingLeft: 20 }}>{issues.map((c) => <li key={c.msg}>{c.msg}</li>)}</ul>
        </div>
      ) : <div className="callout tip"><strong>Looks good</strong>Every open item has an owner, and every high risk has an action.</div>}

      <Segmented label="Export" value={format} onChange={setFormat} options={[{ value: 'md', label: 'Markdown (Confluence, Teams, wikis)' }, { value: 'csv', label: 'CSV (Excel)' }]} />
      <OutputBox tool={TOOL} label={format === 'md' ? 'Markdown' : 'CSV'} value={format === 'md' ? toMarkdown(log, today) : toCsv(log)} filename={format === 'md' ? 'raid-log.md' : 'raid-log.csv'} mime={format === 'csv' ? 'text/csv' : 'text/markdown'} minRows={10} exports={{ image: { markdown: toMarkdown(log, today) } }} />
      <p className="note">Score = likelihood × impact on a 5×5 scale: 1–3 low, 4–6 medium, 8–12 high, 15–25 critical. Issues have already happened, so they score on impact alone. Review the log at every project board and close items rather than deleting them. Your log is saved in this browser only.</p>
    </div>
  )
}
