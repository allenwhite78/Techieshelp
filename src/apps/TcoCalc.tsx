'use client'
import { useEffect } from 'react'
import { Check, Field, OutputBox, ToolBar, urlHas, useUrlState, type ToolProps } from './kit'
import { CURRENCIES, guessCurrency } from './kit/fx'
import { formatMoney, isCurrency } from '@/lib/currency'
import { DEFAULTS, crossover, project, type Inputs } from './TcoCalc.logic'

const TOOL = 'cloud-vs-onprem-tco'
const STATE = { ...DEFAULTS, cur: 'GBP' }

function Num({ label, hint, value, onChange, step = 1, min = 0, max }: { label: string; hint?: string; value: number; onChange: (n: number) => void; step?: number; min?: number; max?: number }) {
  return <Field label={label} hint={hint}>{(id) => <input id={id} className="mono" type="number" step={step} min={min} max={max} value={value} onChange={(e) => onChange(Math.max(min, Math.min(max ?? 1e12, Number(e.target.value) || 0)))} />}</Field>
}

export default function TcoCalc({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(STATE, query)
  const cur = isCurrency(s.cur) ? s.cur : 'GBP'
  const money = (v: number) => formatMoney(v, cur, 0)
  useEffect(() => {
    if (!urlHas(query, 'cur')) { const g = guessCurrency(); if (g !== 'GBP') set({ cur: g }) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const u = (k: keyof Inputs) => (v: number) => set({ [k]: v } as Partial<typeof STATE>)
  const ys = project(s)
  const last = ys[ys.length - 1]
  const cross = crossover(ys)
  const max = Math.max(...ys.flatMap((y) => [y.onPremCum, y.cloudCum]), 1)
  const cheaper = last.cloudCum < last.onPremCum ? 'Cloud' : 'On-premises'
  const diff = Math.abs(last.cloudCum - last.onPremCum)

  const csv = ['year,on_prem,cloud,on_prem_cumulative,cloud_cumulative', ...ys.map((y) => [y.year, y.onPrem.toFixed(0), y.cloud.toFixed(0), y.onPremCum.toFixed(0), y.cloudCum.toFixed(0)].join(','))].join('\n')

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset({ ...STATE, cur })} share />
      <div className="tool-grid">
        <Num label="Years to compare" value={s.years} onChange={u('years')} min={1} max={15} />
        <Num label="Capacity growth % a year" value={s.growthPct} onChange={u('growthPct')} min={-50} max={200} />
        <Field label="Currency" hint="All amounts are entered and shown in this currency">{(id) => <select id={id} value={cur} onChange={(e) => set({ cur: e.target.value })}>{CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.code} · {c.name}</option>)}</select>}</Field>
        <Num label="Cost per engineer (FTE) per year" value={s.fteCost} onChange={u('fteCost')} hint="Salary plus on-costs" />
      </div>

      <div className="tool-cols">
        <fieldset className="err-card" style={{ margin: 0 }}>
          <legend className="field-label">On-premises</legend>
          <div className="tool-grid" style={{ gap: 10 }}>
            <Num label="Servers" value={s.servers} onChange={u('servers')} />
            <Num label="Price per server" value={s.serverCost} onChange={u('serverCost')} />
            <Num label="Replace every (years)" value={s.refreshYears} onChange={u('refreshYears')} min={1} max={15} />
            <div className="field"><Check label="Buy new hardware now" checked={s.buyNow} onChange={(buyNow) => set({ buyNow })} hint="Untick if you’ll keep existing kit until its refresh" /></div>
            {!s.buyNow && <Num label="First refresh in year" value={s.firstRefreshYear} onChange={u('firstRefreshYear')} min={1} max={15} />}
            <Num label="Average watts per server" value={s.watts} onChange={u('watts')} />
            <Num label="Electricity per kWh" value={s.kwhPrice} onChange={u('kwhPrice')} step={0.01} />
            <Num label="PUE (cooling overhead)" value={s.pue} onChange={u('pue')} step={0.1} min={1} max={3} hint="1.2 modern colo – 2.0 server room" />
            <Num label="Rack space per server per year" value={s.rackPerServerYear} onChange={u('rackPerServerYear')} />
            <Num label="Hardware support % of price a year" value={s.hwSupportPct} onChange={u('hwSupportPct')} max={100} />
            <Num label="Storage (TB)" value={s.storageTbOnPrem} onChange={u('storageTbOnPrem')} />
            <Num label="Storage price per TB" value={s.storageCostPerTbOnPrem} onChange={u('storageCostPerTbOnPrem')} />
            <Num label="Software licences per year" value={s.onPremLicencesYear} onChange={u('onPremLicencesYear')} hint="Hypervisor, OS, backup, monitoring" />
            <Num label="Network and connectivity per year" value={s.networkYear} onChange={u('networkYear')} />
            <Num label="Engineers (FTE)" value={s.onPremFte} onChange={u('onPremFte')} step={0.1} />
          </div>
        </fieldset>
        <fieldset className="err-card" style={{ margin: 0 }}>
          <legend className="field-label">Cloud</legend>
          <div className="tool-grid" style={{ gap: 10 }}>
            <Num label="Compute per month (pay-as-you-go)" value={s.computeMonth} onChange={u('computeMonth')} hint="From the AWS or Azure pricing calculator" />
            <Num label="Reservation / savings plan discount %" value={s.commitDiscountPct} onChange={u('commitDiscountPct')} max={90} hint="Typically 30–60% for 1–3 year terms" />
            <Num label="Storage (TB)" value={s.cloudStorageTb} onChange={u('cloudStorageTb')} />
            <Num label="Storage per TB per month" value={s.cloudStorageTbMonth} onChange={u('cloudStorageTbMonth')} />
            <Num label="Data out (egress) TB per month" value={s.egressTbMonth} onChange={u('egressTbMonth')} step={0.1} />
            <Num label="Egress price per GB" value={s.egressPerGb} onChange={u('egressPerGb')} step={0.01} />
            <Num label="Support plan % of bill" value={s.supportPct} onChange={u('supportPct')} max={100} />
            <Num label="Software licences per year" value={s.cloudLicencesYear} onChange={u('cloudLicencesYear')} />
            <Num label="Migration (one-off)" value={s.migrationOneOff} onChange={u('migrationOneOff')} />
            <Num label="Engineers (FTE)" value={s.cloudFte} onChange={u('cloudFte')} step={0.1} />
          </div>
        </fieldset>
      </div>

      <div className="callout tip" aria-live="polite">
        <strong>{cheaper} is cheaper over {s.years} years</strong>
        By {money(diff)} ({Math.round((diff / Math.max(last.cloudCum, last.onPremCum)) * 100)}%): on-premises {money(last.onPremCum)}, cloud {money(last.cloudCum)}.
        {cross && ` They cross in year ${cross.year}, after which ${cross.cheaper === 'cloud' ? 'cloud' : 'on-premises'} is ahead.`}
      </div>

      <div className="table-wrap">
        <table className="result">
          <thead><tr><th>Year</th><th>On-premises</th><th>Cloud</th><th>Running total</th><th style={{ width: '30%' }} aria-hidden="true"></th></tr></thead>
          <tbody>{ys.map((y) => (
            <tr key={y.year}>
              <td className="mono">{y.year}</td>
              <td className="mono">{money(y.onPrem)}{y.onPremCapex > 0 && <div className="muted" style={{ fontSize: 12 }}>incl. {money(y.onPremCapex)} hardware</div>}</td>
              <td className="mono">{money(y.cloud)}</td>
              <td className="mono" style={{ fontSize: 13 }}>On-prem {money(y.onPremCum)}<br />Cloud {money(y.cloudCum)}</td>
              <td aria-hidden="true">
                <div className="bar" style={{ width: `${(y.onPremCum / max) * 100}%`, background: 'var(--amber)', marginBottom: 4 }} />
                <div className="bar" style={{ width: `${(y.cloudCum / max) * 100}%`, background: 'var(--cyan)' }} />
              </td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      <p className="muted" style={{ fontSize: 13 }}><span style={{ color: 'var(--amber)' }}>■</span> On-premises <span style={{ color: 'var(--cyan)', marginLeft: 12 }}>■</span> Cloud (running totals)</p>

      <OutputBox tool={TOOL} label="CSV" value={csv} filename="cloud-vs-onprem-tco.csv" mime="text/csv" minRows={4} />
      <p className="note">Every rate is yours to change; the defaults are illustrative, not quotes. Not modelled: depreciation and tax treatment, the value of faster delivery or elasticity, exit costs, and resilience differences (compare like-for-like availability). Nothing you enter leaves your browser except in the share link.</p>
    </div>
  )
}
