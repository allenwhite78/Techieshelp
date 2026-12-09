'use client'
import { Field, OutputBox, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { SAMPLE, blankOption, checks, evaluate, incremental, markdown, money, sensitivity, type Case, type Option } from './BusinessCase.logic'

const TOOL = 'business-case-builder'
const COLOURS = ['var(--muted)', 'var(--cyan)', 'var(--violet)', 'var(--amber)', 'var(--lime)']
const EMPTY: Case = { ...SAMPLE, title: '', sponsor: '', problem: '', objectives: '', constraints: '', procurement: '', milestones: '', risks: '', options: [blankOption('Do nothing'), blankOption('Do minimum'), blankOption('Preferred option')], preferred: 2 }

function Chart({ c }: { c: Case }) {
  const series = c.options.map((o) => evaluate(o, c).flows.map((f) => f.cumulative))
  const all = series.flat()
  const min = Math.min(0, ...all), max = Math.max(0, ...all)
  const W = 640, H = 220, L = 70, R = 12, T = 12, B = 28
  const x = (i: number) => L + (i * (W - L - R)) / Math.max(1, c.years - 1)
  const y = (v: number) => T + ((max - v) * (H - T - B)) / Math.max(1, max - min)
  const ticks = [min, (min + max) / 2, max]
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="bc-chart" role="img" aria-label="Cumulative net cash flow by option">
      {ticks.map((t, i) => <g key={i}><line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="currentColor" opacity={0.12} /><text x={L - 6} y={y(t) + 4} textAnchor="end" fontSize="11" fill="currentColor" opacity={0.7}>{money(t, c.currency)}</text></g>)}
      <line x1={L} x2={W - R} y1={y(0)} y2={y(0)} stroke="currentColor" opacity={0.5} />
      {Array.from({ length: c.years }, (_, i) => <text key={i} x={x(i)} y={H - 8} textAnchor="middle" fontSize="11" fill="currentColor" opacity={0.7}>Y{i}</text>)}
      {series.map((s, k) => <polyline key={k} fill="none" stroke={COLOURS[k % COLOURS.length]} strokeWidth={k === c.preferred ? 3 : 1.8} points={s.map((v, i) => `${x(i)},${y(v)}`).join(' ')} />)}
    </svg>
  )
}

export default function BusinessCase(_: ToolProps) {
  // Budgets and plans are confidential, so the case is kept in this browser only.
  const [c, setC, clear] = useLocalDraft<Case>(TOOL, EMPTY)
  const set = (patch: Partial<Case>) => setC({ ...c, ...patch })
  const setO = (i: number, patch: Partial<Option>) => set({ options: c.options.map((o, k) => (k === i ? { ...o, ...patch } : o)) })
  const res = c.options.map((o) => evaluate(o, c))
  const sens = c.options[c.preferred] ? sensitivity(c, c.preferred) : null
  const warn = checks(c)
  const n = (v: number) => (Number.isFinite(v) ? v : 0)
  const num = (i: number, k: keyof Option, label: string, hint?: string) => (
    <Field label={label} hint={hint}>{(id) => <input id={id} className="mono" type="number" min={0} value={c.options[i][k] as number} onChange={(e) => setO(i, { [k]: Math.max(0, n(Number(e.target.value))) } as Partial<Option>)} />}</Field>
  )
  const txt = (k: keyof Case, label: string, rows = 3, hint?: string) => (
    <Field label={label} hint={hint}>{(id) => <textarea id={id} rows={rows} value={c[k] as string} onChange={(e) => set({ [k]: e.target.value } as Partial<Case>)} />}</Field>
  )
  return (
    <div className="tool bc-tool">
      <ToolBar tool={TOOL} onSample={() => setC(SAMPLE)} onClear={clear} />
      <div className="tool-grid">
        <Field label="Title">{(id) => <input id={id} value={c.title} onChange={(e) => set({ title: e.target.value })} />}</Field>
        <Field label="Sponsor">{(id) => <input id={id} value={c.sponsor} onChange={(e) => set({ sponsor: e.target.value })} />}</Field>
        <Field label="Years to appraise">{(id) => <input id={id} className="mono" type="number" min={2} max={15} value={c.years} onChange={(e) => set({ years: Math.min(15, Math.max(2, n(Number(e.target.value)))) })} />}</Field>
        <Field label="Discount rate %" hint="3.5% (Green Book) for public sector; cost of capital for companies">{(id) => <input id={id} className="mono" type="number" min={0} step={0.5} value={c.rate} onChange={(e) => set({ rate: Math.max(0, n(Number(e.target.value))) })} />}</Field>
      </div>
      <details className="ca-section" open={!c.problem}>
        <summary><span>Strategic case: problem, objectives and constraints</span></summary>
        <div className="ca-section-body">{txt('problem', 'Why change? What is the problem or opportunity?', 3)}<div className="tool-grid">{txt('objectives', 'Objectives (one per line)', 4, 'Make them measurable')}{txt('constraints', 'Constraints (one per line)', 4)}</div></div>
      </details>

      <h3>Options</h3>
      <div className="bc-options">
        {c.options.map((o, i) => (
          <div key={i} className={`bc-option${i === c.preferred ? ' pref' : ''}`} style={{ '--oc': COLOURS[i % COLOURS.length] } as React.CSSProperties}>
            <div className="bc-head">
              <input aria-label={`Option ${i + 1} name`} value={o.name} onChange={(e) => setO(i, { name: e.target.value })} />
              <label className="bc-pref"><input type="radio" name="preferred" checked={i === c.preferred} onChange={() => set({ preferred: i })} /> Preferred</label>
              {i > 0 && c.options.length > 2 && <button type="button" className="btn ghost sm" onClick={() => set({ options: c.options.filter((_, k) => k !== i), preferred: c.preferred >= i ? Math.max(0, c.preferred - 1) : c.preferred })} aria-label={`Remove ${o.name}`}>✕</button>}
            </div>
            <Field label="What it is">{(id) => <textarea id={id} rows={2} value={o.summary} onChange={(e) => setO(i, { summary: e.target.value })} />}</Field>
            <div className="tool-grid">
              {num(i, 'upfront', `One-off cost now (${c.currency})`)}{num(i, 'upfrontY1', 'One-off cost in year 1')}
              {num(i, 'run', 'Running cost per year')}{num(i, 'benefit', 'Cash benefit per year', 'Savings or income at full run rate')}
              {num(i, 'ramp', 'Years to full benefit')}{num(i, 'optimism', 'Optimism bias % on costs', 'Allowance for overruns')}
            </div>
            <div className="tool-grid">
              <Field label="Delivery risk">{(id) => <select id={id} value={o.risk} onChange={(e) => setO(i, { risk: e.target.value as Option['risk'] })}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select>}</Field>
              <Field label="Non-cash benefits">{(id) => <input id={id} value={o.nonCash} onChange={(e) => setO(i, { nonCash: e.target.value })} />}</Field>
            </div>
            <div className="bc-res">
              <span>Cost <b className="mono">{money(res[i].cost, c.currency)}</b></span>
              <span>Benefit <b className="mono">{money(res[i].benefit, c.currency)}</b></span>
              {i === 0 ? <span>The baseline every other option is compared with</span> : (() => { const x = incremental(c, i); return <>
                <span>NPV vs {c.options[0].name.toLowerCase()} <b className="mono" style={{ color: x.npv >= 0 ? 'var(--lime)' : 'var(--rose)' }}>{money(x.npv, c.currency)}</b></span>
                <span>Payback <b className="mono">{x.payback === null ? 'never' : `${x.payback.toFixed(1)} yrs`}</b></span>
                <span>IRR <b className="mono">{x.irr === null ? '–' : `${x.irr.toFixed(0)}%`}</b></span>
              </> })()}
            </div>
          </div>
        ))}
      </div>
      {c.options.length < 5 && <button type="button" className="btn ghost sm" onClick={() => set({ options: [...c.options, blankOption(`Option ${c.options.length + 1}`)] })}>+ Add option</button>}

      <h3>Cumulative net cash flow</h3>
      <Chart c={c} />
      <p className="bc-key">{c.options.map((o, i) => <span key={i}><i style={{ background: COLOURS[i % COLOURS.length] }} />{o.name}</span>)}</p>

      {sens && <>
        <h3>Sensitivity: {c.options[c.preferred].name}{c.preferred > 0 ? ` vs ${c.options[0].name.toLowerCase()}` : ''}</h3>
        <div className="table-wrap"><table className="result">
          <thead><tr><th>Scenario</th><th>NPV</th><th>Payback</th><th>IRR</th></tr></thead>
          <tbody>{sens.rows.map((s) => <tr key={s.label}><td>{s.label}</td><td className="mono" style={{ color: s.r.npv >= 0 ? undefined : 'var(--rose)' }}>{money(s.r.npv, c.currency)}</td><td className="mono">{s.r.payback === null ? 'never' : `${s.r.payback.toFixed(1)} yrs`}</td><td className="mono">{s.r.irr === null ? '–' : `${s.r.irr.toFixed(1)}%`}</td></tr>)}</tbody>
        </table></div>
        {sens.switching !== null && <p className="muted" style={{ fontSize: 14 }}>Switching value: the case still breaks even if benefits come in at {(sens.switching * 100).toFixed(0)}% of the estimate.</p>}
      </>}

      {warn.length > 0 && <div className="callout warning"><strong>Before you submit</strong><ul>{warn.map((w, i) => <li key={i}>{w}</li>)}</ul></div>}

      <details className="ca-section">
        <summary><span>Commercial and management case</span></summary>
        <div className="ca-section-body">{txt('procurement', 'How will you buy it?', 2)}<div className="tool-grid">{txt('milestones', 'Milestones (one per line)', 4)}{txt('risks', 'Risks and mitigations (one per line)', 4)}</div></div>
      </details>
      <OutputBox tool={TOOL} label="Business case (Markdown)" value={markdown(c)} filename={`${(c.title || 'business-case').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.md`} mime="text/markdown" minRows={12} exports={{ slides: true, image: true }} />
      <p className="note">Uses the five-case model from HM Treasury’s Green Book: strategic, economic, commercial, financial and management. Each option is judged against the first (the do-nothing baseline), because the baseline has costs too. NPV discounts each year’s net cash flow; payback uses undiscounted totals. Saved in this browser only. Not financial advice.</p>
    </div>
  )
}
