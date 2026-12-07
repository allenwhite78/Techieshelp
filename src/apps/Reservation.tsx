'use client'
import { useEffect } from 'react'
import { Field, ToolBar, urlHas, useUrlState, type ToolProps } from './kit'
import { CURRENCIES, guessCurrency } from './kit/fx'
import { formatMoney, isCurrency } from '@/lib/currency'
import { DEFAULTS, compare, monthsToBreakEven, type Inputs } from './Reservation.logic'

const TOOL = 'reservation-breakeven'
const STATE = { ...DEFAULTS, cur: 'USD' }

export default function Reservation({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(STATE, query)
  const cur = isCurrency(s.cur) ? s.cur : 'USD'
  const money = (v: number, d = 0) => formatMoney(v, cur, d)
  useEffect(() => { if (!urlHas(query, 'cur')) { const g = guessCurrency(); if (g !== 'USD') set({ cur: g }) } }, []) // eslint-disable-line react-hooks/exhaustive-deps -- once on mount
  const opts = compare(s)
  const best = [...opts].sort((a, b) => a.costOverTerm - b.costOverTerm)[0]
  const num = (k: keyof Inputs, label: string, hint?: string, step = 1, max?: number) => <Field label={label} hint={hint}>{(id) => <input id={id} className="mono" type="number" min={0} max={max} step={step} value={s[k]} onChange={(e) => set({ [k]: Math.max(0, Number(e.target.value) || 0) } as Partial<typeof STATE>)} />}</Field>
  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset({ ...STATE, cur })} share />
      <div className="tool-grid">
        {num('hourly', 'On-demand price per hour', 'From the pricing page or calculator, per instance', 0.001)}
        {num('instances', 'Instances')}
        {num('discount1', '1-year discount %', 'Typically 25–45% for reserved instances or savings plans', 1, 95)}
        {num('discount3', '3-year discount %', 'Typically 45–65%', 1, 95)}
        {num('upfrontPct', 'Paid up front %', '0 = no upfront, 100 = all upfront (bigger discount)', 1, 100)}
        {num('expectedUse', 'Hours you’ll actually run it %', '100 = always on; ~25 = office hours only', 1, 100)}
        <Field label="Currency">{(id) => <select id={id} value={cur} onChange={(e) => set({ cur: e.target.value })}>{CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.code} · {c.name}</option>)}</select>}</Field>
      </div>
      <div className="callout tip" aria-live="polite"><strong>Cheapest over 3 years: {best.name}</strong>
        {best.key === 'od' ? `At ${s.expectedUse}% use, committing costs more than paying as you go. Consider scheduling the instances off instead.` : `${money(opts[0].costOverTerm - best.costOverTerm)} less than on-demand over three years.`}
      </div>
      <div className="table-wrap"><table className="result">
        <thead><tr><th>Option</th><th>3-year cost</th><th>vs on-demand</th><th>Break-even usage</th><th>Pays back</th></tr></thead>
        <tbody>{opts.map((o) => {
          const m = o.key === 'od' ? null : monthsToBreakEven(s.hourly, o.key === '1y' ? s.discount1 : s.discount3, s.expectedUse, s.upfrontPct, o.years)
          return (
            <tr key={o.key} className={o === best ? 'good' : ''}>
              <td><strong>{o.name}</strong>{o.upfront > 0 && <div className="muted" style={{ fontSize: 12.5 }}>{money(o.upfront)} up front per term</div>}</td>
              <td className="mono">{money(o.costOverTerm)}</td>
              <td className={`mono ${o.savingVsOd < 0 ? 'bad-text' : ''}`}>{o.key === 'od' ? '—' : `${o.savingVsOd >= 0 ? '−' : '+'}${money(Math.abs(o.savingVsOd))}`}</td>
              <td className="mono">{o.key === 'od' ? '—' : `${Math.round(o.breakEvenUse)}% of hours`}</td>
              <td className="mono">{o.key === 'od' ? '—' : m == null ? 'Never at this usage' : m < 0.5 ? 'Immediately' : `${m.toFixed(1)} months`}</td>
            </tr>
          )
        })}</tbody>
      </table></div>
      <p className="muted" style={{ fontSize: 14 }}>A commitment pays off if you run the instances for more than the break-even share of hours. If usage might drop (a migration, a right-sizing project, a product ending), prefer 1-year terms, savings plans over instance-specific reservations, or covering only your steady baseline.</p>
      <p className="note">Enter your own on-demand price and discounts from AWS, Azure or Google Cloud; they vary by instance family, region, term and payment option. Calculated in your browser.</p>
    </div>
  )
}
