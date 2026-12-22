'use client'
import { Field, ToolBar, useUrlState, type ToolProps, SourceLinks } from './kit'
import { DEFAULTS, LAST_CHECKED, TAX_YEAR, byRate, compare, gbp, notes, perm, rateFor, type Inputs, SOURCES } from './DayRate.logic'

const TOOL = 'day-rate-salary-converter'
const COLOURS = ['var(--lime)', 'var(--amber)', 'var(--cyan)']

export default function DayRate({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(DEFAULTS, query)
  const rows = compare(s)
  const tips = notes(s)
  const target = perm(s.target, s)
  const need = { limited: rateFor(s.target, s, 'limited'), umbrella: rateFor(s.target, s, 'umbrella'), sole: rateFor(s.target, s, 'sole') }
  const num = (k: keyof Inputs, label: string, hint?: React.ReactNode, step: number | string = 'any', max?: number) => (
    <Field label={label} hint={hint}>{(id) => <input id={id} className="mono" type="number" min={0} max={max} step={step} value={s[k] as number} onChange={(e) => set({ [k]: Math.max(0, Math.min(max ?? Infinity, Number(e.target.value) || 0)) } as Partial<Inputs>)} />}</Field>
  )
  const maxTake = Math.max(...rows.map((x) => x.r.revenue), 1)
  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset(DEFAULTS)} share />
      <div className="tool-grid">
        {num('rate', 'Day rate (£)', 'Excluding VAT', 5)}
        {num('days', 'Days billed a year', 'After holidays, bank holidays, sickness and gaps; 200–220 is typical', 1, 260)}
      </div>
      <details className="mb-small" open>
        <summary>Limited company and umbrella settings</summary>
        <div className="tool-grid">
          {num('salary', 'Director’s salary (£ a year)', 'Often £12,570 or £5,000', 10)}
          {num('expenses', 'Business expenses (£ a year)', 'Accountant, insurance, equipment, travel where allowed', 100)}
          {num('erPension', 'Company pension contribution (£ a year)', 'Paid by the company before corporation tax', 100)}
          {num('draw', 'Profit taken as dividends (%)', 'Leave some in the company to smooth income', 5, 100)}
          {num('margin', 'Umbrella fee (£ a week)', undefined, 1)}
          {num('eePension', 'Umbrella pension, salary sacrifice (%)', undefined, 1, 50)}
        </div>
      </details>
      <details className="mb-small">
        <summary>Permanent job comparison</summary>
        <div className="tool-grid">
          {num('permPension', 'Employer pension in a permanent job (%)', 'Of salary; 3% is the auto-enrolment minimum, 5–10% is common', 0.5)}
          {num('benefits', 'Other benefits (£ a year)', 'Private medical, life cover, bonus, training budget', 100)}
        </div>
      </details>

      <div className="dr-cards">
        {rows.map(({ r, equiv, totalTax }, i) => (
          <div key={i} className="dr-card" style={{ '--dc': COLOURS[i] } as React.CSSProperties}>
            <h3>{r.label}</h3>
            <div className="dr-take"><span className="mono">{gbp(r.takeHome)}</span><small>take-home a year · {gbp(r.takeHome / 12)} a month</small></div>
            {r.pension > 0 && <p className="mono mb-small">+ {gbp(r.pension)} into your pension</p>}
            {r.retained > 1 && <p className="mono mb-small">+ {gbp(r.retained)} left in the company</p>}
            <div className="vram-bar" role="img" aria-label={`Where the ${gbp(r.revenue)} goes`}>
              <span style={{ width: `${(r.takeHome / maxTake) * 100}%`, background: COLOURS[i] }} title="Take-home" />
              <span style={{ width: `${(totalTax / maxTake) * 100}%`, background: 'var(--rose)' }} title="Tax and NI" />
              <span style={{ width: `${(Math.max(0, r.revenue - r.takeHome - totalTax) / maxTake) * 100}%`, background: 'var(--muted)' }} title="Fees, expenses, pension and retained profit" />
            </div>
            <table className="result compact dr-break"><tbody>
              <tr><td>Income ({s.days} days)</td><td className="mono">{gbp(r.revenue)}</td></tr>
              {r.lines.map((l) => <tr key={l.label}><td>{l.label}</td><td className="mono">{gbp(l.amount)}</td></tr>)}
              {r.taxes.filter((t) => t.amount > 0.5).map((t) => <tr key={t.label}><td>{t.label}</td><td className="mono" style={{ color: 'var(--rose)' }}>−{gbp(t.amount)}</td></tr>)}
            </tbody></table>
            <p className="dr-equiv">Like a permanent salary of <b className="mono">{gbp(equiv)}</b></p>
          </div>
        ))}
      </div>
      {tips.length > 0 && <ul className="vram-warn">{tips.map((t, i) => <li key={i}>{t}</li>)}</ul>}

      <h3>What day rate matches a salary?</h3>
      <div className="tool-grid">
        {num('target', 'Permanent salary (£)', `Take-home ${gbp(target.net)} plus ${gbp(target.pension)} pension and ${gbp(s.benefits)} benefits`, 1000)}
      </div>
      <div className="stat-row">
        <div className="stat"><span className="stat-label">Limited, outside IR35</span><span className="stat-value mono">{gbp(need.limited)}/day</span></div>
        <div className="stat"><span className="stat-label">Umbrella, inside IR35</span><span className="stat-value mono">{gbp(need.umbrella)}/day</span></div>
        <div className="stat"><span className="stat-label">Sole trader</span><span className="stat-value mono">{gbp(need.sole)}/day</span></div>
      </div>

      <h3>Take-home at nearby rates</h3>
      <div className="table-wrap"><table className="result compact">
        <thead><tr><th>Day rate</th><th>Limited, outside IR35</th><th>Umbrella, inside IR35</th><th>Difference</th></tr></thead>
        <tbody>{byRate(s).map((x) => <tr key={x.rate} className={x.rate === s.rate ? 'on' : undefined}><td><button type="button" className="linkish" onClick={() => set({ rate: x.rate })}>{gbp(x.rate)}</button></td><td className="mono">{gbp(x.ltd)}</td><td className="mono">{gbp(x.umb)}</td><td className="mono">{gbp(x.ltd - x.umb)}</td></tr>)}</tbody>
      </table></div>

      <p className="note">{TAX_YEAR} rates for England, Wales and Northern Ireland: personal allowance £12,570 (tapered over £100,000), 20/40/45% income tax, dividends 10.75/35.75/39.35% with a £500 allowance, employee NI 8% and 2%, employer NI 15% above £5,000, corporation tax 19–25% with marginal relief, Class 4 NI 6% and 2%. Scottish income tax bands differ and aren’t modelled; neither are student loans, VAT schemes, IR35 itself or associated companies. Whether a contract is inside IR35 is for the client to decide for medium and large clients. Last checked {LAST_CHECKED}; not tax advice, so check with an accountant.<SourceLinks sources={SOURCES} /></p>
    </div>
  )
}
