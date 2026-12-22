'use client'
import { useState } from 'react'
import { OutputBox, Segmented, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { QUADRANTS, SAMPLE, counts, ranked, toCsv, toMarkdown, type Item, type Quadrant } from './TechDebt.logic'

const TOOL = 'tech-debt-register'
const NEW: Item = { title: '', area: '', impact: 3, risk: 3, effort: 3, owner: '', notes: '' }
const SCORE = [1, 2, 3, 4, 5]

export default function TechDebt(_: ToolProps) {
  // System names and notes stay in this browser.
  const [items, setItems, clear] = useLocalDraft<{ list: Item[] }>('tech-debt', { list: SAMPLE })
  const [fmt, setFmt] = useState<'md' | 'csv'>('md')
  const list = items.list
  const set = (k: number, p: Partial<Item>) => setItems({ list: list.map((x, j) => (j === k ? { ...x, ...p } : x)) })
  const r = ranked(list)
  const c = counts(list)
  const sel = (k: number, key: 'impact' | 'risk' | 'effort', label: string) => (
    <select aria-label={`${label} for item ${k + 1}`} value={list[k][key]} onChange={(e) => set(k, { [key]: Number(e.target.value) })}>{SCORE.map((n) => <option key={n} value={n}>{n}</option>)}</select>
  )

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setItems({ list: SAMPLE })} onClear={() => { clear(); setItems({ list: [{ ...NEW }] }) }} />
      <div className="table-wrap">
        <table className="result compact">
          <thead><tr><th>Debt item</th><th>Area</th><th title="Cost to the business or the team if left">Impact</th><th title="Chance and severity of an incident">Risk</th><th title="Size of the fix">Effort</th><th>Owner</th><th><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>
            {list.map((it, k) => (
              <tr key={k}>
                <td><input aria-label={`Item ${k + 1}`} value={it.title} onChange={(e) => set(k, { title: e.target.value })} placeholder="What’s wrong" /></td>
                <td><input aria-label={`Area for item ${k + 1}`} value={it.area} onChange={(e) => set(k, { area: e.target.value })} /></td>
                <td>{sel(k, 'impact', 'Impact')}</td><td>{sel(k, 'risk', 'Risk')}</td><td>{sel(k, 'effort', 'Effort')}</td>
                <td><input aria-label={`Owner for item ${k + 1}`} value={it.owner} onChange={(e) => set(k, { owner: e.target.value })} /></td>
                <td>{list.length > 1 && <button type="button" className="icon-btn" aria-label={`Remove item ${k + 1}`} onClick={() => setItems({ list: list.filter((_, j) => j !== k) })}>×</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="tool-actions"><button type="button" className="btn ghost sm" onClick={() => setItems({ list: [...list, { ...NEW }] })} disabled={list.length >= 200}>+ Item</button></div>
      <p className="note">Score 1 (low) to 5 (high). Impact: how much it slows delivery or costs the business. Risk: the chance and severity of an outage, breach or failed audit. Effort: the size of the fix. Saved in this browser only.</p>

      <div className="stat-row" aria-live="polite">
        {(Object.keys(QUADRANTS) as Quadrant[]).map((q) => <div key={q} className="stat"><span className="stat-label">{QUADRANTS[q].label}</span><span className="stat-value mono">{c[q]}</span></div>)}
      </div>
      {r.length > 0 && (
        <div className="table-wrap">
          <table className="result compact">
            <thead><tr><th>#</th><th>Item</th><th>Priority</th><th>Category</th><th>What to do</th></tr></thead>
            <tbody>
              {r.map((x, k) => (
                <tr key={x.index} className={x.quadrant === 'quick-win' ? 'good' : x.quadrant === 'reconsider' ? 'dim' : ''}>
                  <td className="mono">{k + 1}</td><td>{x.title}{x.area && <small className="muted"> · {x.area}</small>}</td>
                  <td className="mono">{x.priority.toFixed(2)}</td><td>{QUADRANTS[x.quadrant].label}</td><td>{QUADRANTS[x.quadrant].advice}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Segmented label="Export format" value={fmt} onChange={setFmt} options={[{ value: 'md', label: 'Markdown' }, { value: 'csv', label: 'CSV (Excel, Jira)' }]} />
      <OutputBox tool={TOOL} label={fmt === 'md' ? 'Markdown' : 'CSV'} value={r.length ? (fmt === 'md' ? toMarkdown(list) : toCsv(list)) : ''} filename={fmt === 'md' ? 'tech-debt.md' : 'tech-debt.csv'} mime={fmt === 'csv' ? 'text/csv' : 'text/markdown'} minRows={6} exports={{ image: { markdown: r.length ? toMarkdown(list) : '' } }} />
      <p className="note">Priority = (impact + risk) ÷ effort, a simple form of weighted shortest job first. Items scoring 6 or more for impact plus risk count as high value. Rebalance the scores with the people who own each system.</p>
    </div>
  )
}
