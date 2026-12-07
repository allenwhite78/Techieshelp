'use client'
import { useEffect } from 'react'
import { Check, Field, OutputBox, ToolBar, urlHas, useUrlState, type ToolProps } from './kit'
import { CURRENCIES, guessCurrency, useFxRates } from './kit/fx'
import { formatMoney, fromUsd, isCurrency, usdRate } from '@/lib/currency'
import { FEATURES, LAST_CHECKED, PLANS, SOURCES, compare, featureLabel, planPrice, type FeatureKey } from './M365Licences.logic'

const TOOL = 'm365-license-matrix'
const SAMPLE = { need: 'mailbox,desktopApps,intune,entraP1,endpoint', users: 50, teams: true, frontline: false, cur: 'USD', fx: 0, tax: 0 }
const GROUPS = [...new Set(FEATURES.map((f) => f.group))]

export default function M365Licences({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(SAMPLE, query)
  const rates = useFxRates()
  const cur = isCurrency(s.cur) ? s.cur : 'USD'
  const taxMult = 1 + Math.max(0, Math.min(50, s.tax)) / 100
  /** All prices are stored in USD; convert, add tax, format. */
  const local = (usd: number) => { const v = fromUsd(usd, cur, rates, s.fx) * taxMult; return cur === 'JPY' ? Math.round(v) : Math.round(v * 100) / 100 }
  const money = (usd: number) => formatMoney(local(usd), cur)
  /** Totals use the rounded per-user price, as an invoice would: per user × users × months. */
  const total = (perUserUsd: number, months: number) => formatMoney(local(perUserUsd) * s.users * months, cur)
  const autoRate = usdRate(cur, rates)
  // First visit with no currency in the link: pick one from the browser language.
  useEffect(() => {
    if (!urlHas(query, 'cur')) { const g = guessCurrency(); if (g !== 'USD') set({ cur: g }) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const need = s.need.split(',').filter(Boolean) as FeatureKey[]
  const options = compare({ required: need, users: s.users, teams: s.teams, frontline: s.frontline })
  const fits = options.filter((o) => !o.missing.length)
  const best = fits[0]
  const toggle = (k: string) => set({ need: (need.includes(k as FeatureKey) ? need.filter((x) => x !== k) : [...need, k]).join(',') })

  const summary = best
    ? [
        `Requirement: ${need.map(featureLabel).join(', ') || 'none'}`,
        `Currency: ${cur}${s.tax ? ` incl. ${s.tax}% tax` : ''}`,
        `Users: ${s.users} · ${s.teams ? 'with Teams' : 'without Teams'}`,
        '',
        ...fits.slice(0, 5).map((o, i) => `${i + 1}. ${o.plan.name}${o.addOns.length ? ' + ' + o.addOns.map((a) => a.name).join(' + ') : ''}: ${money(o.perUser)}/user/month, ${total(o.perUser, 12)}/year`),
        '',
        cur === 'USD'
          ? `USD list prices, annual commitment, effective 1 July 2026 (checked ${LAST_CHECKED})${s.tax ? `, plus ${s.tax}% tax` : ''}. Your price will vary by country and agreement.`
          : `Converted from Microsoft's USD list prices (1 July 2026, checked ${LAST_CHECKED}) at 1 USD = ${(s.fx > 0 ? s.fx : autoRate).toFixed(4)} ${cur}${s.fx > 0 ? ' (own rate)' : ` (ECB, ${rates.date})`}${s.tax ? `, plus ${s.tax}% tax` : ', excluding tax'}. Microsoft's ${cur} price list may differ slightly.`,
      ].join('\n')
    : ''

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset({ ...SAMPLE, cur, tax: s.tax })} onClear={() => reset({ ...SAMPLE, need: '', cur, tax: s.tax })} share />

      <div className="field">
        <span className="field-label">What do your users need? ({need.length})</span>
        {GROUPS.map((g) => (
          <div key={g} style={{ marginBottom: 8 }}>
            <span className="muted" style={{ fontSize: 13, display: 'block', marginBottom: 4 }}>{g}</span>
            <div className="pill-row">
              {FEATURES.filter((f) => f.group === g).map((f) => (
                <button key={f.key} type="button" title={f.hint} className={`pill ${need.includes(f.key) ? 'on' : ''}`} aria-pressed={need.includes(f.key)} onClick={() => toggle(f.key)}>{f.label}</button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="tool-grid">
        <Field label="Number of users" hint="Business plans stop at 300 seats">{(id) => <input id={id} type="number" min={1} max={500000} value={s.users} onChange={(e) => set({ users: Math.max(1, Math.min(500000, Number(e.target.value) || 1)) })} />}</Field>
        <div className="tool-grid" style={{ gap: 12 }}>
          <Field label="Currency" hint={cur === 'USD' ? 'Microsoft’s US list price' : `1 USD = ${(s.fx > 0 ? s.fx : autoRate).toFixed(4)} ${cur}${s.fx > 0 ? ' (your rate)' : ` · ECB ${rates.date}`}`}>
            {(id) => <select id={id} value={cur} onChange={(e) => set({ cur: e.target.value, fx: 0 })}>{CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.code} · {c.name}</option>)}</select>}
          </Field>
          <Field label="Add tax (VAT / GST) %" hint="List prices exclude tax. UK VAT is 20%">{(id) => <input id={id} type="number" min={0} max={50} step="0.5" value={s.tax} onChange={(e) => set({ tax: Math.max(0, Math.min(50, Number(e.target.value) || 0)) })} />}</Field>
        </div>
        {cur !== 'USD' && (
          <Field label={`Your exchange rate (optional): ${cur} per 1 USD`} hint="Use your Microsoft partner’s or bank’s rate. Leave at 0 to use today’s ECB rate">
            {(id) => <input id={id} type="number" min={0} step="0.0001" value={s.fx} onChange={(e) => set({ fx: Math.max(0, Number(e.target.value) || 0) })} />}
          </Field>
        )}
        <div className="field">
          <Check label="Include Microsoft Teams" checked={s.teams} onChange={(teams) => set({ teams })} hint="Suites are also sold without Teams, for customers who license Teams separately" />
          <Check label="These are frontline workers" checked={s.frontline} onChange={(frontline) => set({ frontline })} hint="F1/F3 are only for staff who don’t use a desk PC as their main device" />
        </div>
      </div>

      {best ? (
        <div className="callout tip" aria-live="polite">
          <strong>Cheapest fit: {best.plan.name}{best.addOns.length ? ` + ${best.addOns.map((a) => a.name).join(' + ')}` : ''}</strong>
          <div>{money(best.perUser)} per user per month · {total(best.perUser, 1)} a month · <b>{total(best.perUser, 12)} a year</b> for {s.users} users</div>
          {fits[1] && (() => {
            const gain = fits[1].extra.filter((f) => !best.plan.features.includes(f) && !best.addOns.some((a) => a.features.includes(f))).map(featureLabel)
            return <div className="muted" style={{ fontSize: 14 }}>Next best: {fits[1].plan.name}{fits[1].addOns.length ? ' + add-ons' : ''} at {money(fits[1].perUser)} per user ({money(fits[1].perUser - best.perUser)} more){gain.length ? `, which adds ${gain.join(', ')}` : ''}.</div>
          })()}
        </div>
      ) : (
        <p className="callout warning">No plan or add-on combination covers everything you picked{s.frontline ? '' : ' (try including frontline plans)'}.</p>
      )}

      <div className="table-wrap">
        <table className="result">
          <thead><tr><th>Option</th><th>Per user / month</th><th>Per year</th><th>Notes</th></tr></thead>
          <tbody>
            {options.map((o) => (
              <tr key={o.plan.key} className={o.missing.length ? 'dim' : o === best ? 'good' : ''}>
                <td>
                  <strong>{o.plan.name}</strong>
                  {o.addOns.map((a) => <div key={a.key} className="muted" style={{ fontSize: 13 }}>+ {a.name} ({money(a.price)})</div>)}
                </td>
                <td className="mono">{o.missing.length ? '—' : money(o.perUser)}</td>
                <td className="mono">{o.missing.length ? '—' : total(o.perUser, 12)}</td>
                <td style={{ whiteSpace: 'normal', fontSize: 14 }}>
                  {o.missing.length ? <span className="bad-text">Can’t provide: {o.missing.map(featureLabel).join(', ')}</span> : `Base ${money(planPrice(o.plan, s.teams))}`}
                  {o.plan.note ? ` · ${o.plan.note}` : ''}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <details className="matrix">
        <summary>Full feature matrix</summary>
        <div className="table-wrap">
          <table className="result compact">
            <thead><tr><th>Feature</th>{PLANS.map((p) => <th key={p.key} title={p.name}>{p.name.replace('Microsoft 365 ', 'M365 ').replace('Office 365 ', 'O365 ').replace('Business ', 'Bus. ')}</th>)}</tr></thead>
            <tbody>
              {FEATURES.map((f) => (
                <tr key={f.key} className={need.includes(f.key) ? 'good' : ''}>
                  <td>{f.label}</td>
                  {PLANS.map((p) => <td key={p.key} className="mono" aria-label={p.features.includes(f.key) ? 'Included' : 'Not included'}>{p.features.includes(f.key) ? '✓' : '·'}</td>)}
                </tr>
              ))}
              <tr><td>Price with Teams</td>{PLANS.map((p) => <td key={p.key} className="mono">{money(p.price)}</td>)}</tr>
            </tbody>
          </table>
        </div>
      </details>

      <OutputBox tool={TOOL} label="Summary to share" value={summary} filename="m365-licence-options.txt" minRows={5} />

      <p className="note">
        Microsoft’s USD list prices per user per month on an annual commitment, effective 1 July 2026, last checked {LAST_CHECKED}.
        {cur !== 'USD' && <> Other currencies are converted at European Central Bank reference rates ({rates.date}); Microsoft sets its own local price lists, which can differ by a few percent, so enter your own rate if you have it.</>}
        {' '}Monthly billing, CSP and EA pricing differ, and existing customers keep their price until renewal.
        Feature coverage is simplified: check the service description before you buy. Sources:{' '}
        {SOURCES.map((src, i) => <span key={src.url}>{i ? ', ' : ''}<a href={src.url} target="_blank" rel="noopener noreferrer">{src.label}</a></span>)}.
      </p>
    </div>
  )
}
