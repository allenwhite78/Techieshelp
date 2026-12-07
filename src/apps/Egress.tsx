'use client'
import { useEffect } from 'react'
import { Check, Field, ToolBar, urlHas, useUrlState, type ToolProps } from './kit'
import { CURRENCIES, guessCurrency, useFxRates } from './kit/fx'
import { formatMoney, fromUsd, isCurrency } from '@/lib/currency'
import { LAST_CHECKED, RATES, SOURCES, monthly, type Provider } from './Egress.logic'

const TOOL = 'egress-cost-estimator'
const STATE = { internetTB: 20, crossZoneTB: 30, interRegionTB: 5, otherContinent: false, natTB: 10, cur: 'USD' }

export default function Egress({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(STATE, query)
  const rates = useFxRates()
  const cur = isCurrency(s.cur) ? s.cur : 'USD'
  const money = (usd: number) => formatMoney(fromUsd(usd, cur, rates), cur, usd < 100 ? 2 : 0)
  useEffect(() => { if (!urlHas(query, 'cur')) { const g = guessCurrency(); if (g !== 'USD') set({ cur: g }) } }, []) // eslint-disable-line react-hooks/exhaustive-deps -- once on mount
  const res = (['aws', 'azure'] as Provider[]).map((p) => ({ p, r: monthly(p, s) }))
  const num = (k: keyof typeof STATE, label: string, hint?: string) => <Field label={label} hint={hint}>{(id) => <input id={id} className="mono" type="number" min={0} step={0.1} value={s[k] as number} onChange={(e) => set({ [k]: Math.max(0, Number(e.target.value) || 0) })} />}</Field>
  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset({ ...STATE, cur })} share />
      <p className="muted" style={{ marginTop: 0 }}>Monthly volumes in TB (1 TB = 1,000 GB). Data coming in is free on both clouds.</p>
      <div className="tool-grid">
        {num('internetTB', 'Out to the internet', 'Users downloading, APIs, on-premises over the internet or VPN')}
        {num('crossZoneTB', 'Between availability zones', 'App ↔ database across zones, replication')}
        {num('interRegionTB', 'Between regions', 'DR replication, multi-region apps')}
        {num('natTB', 'Through a NAT gateway', 'Private subnets reaching the internet or public endpoints')}
        <div className="field"><Check label="Regions on different continents" checked={s.otherContinent} onChange={(v) => set({ otherContinent: v })} /></div>
        <Field label="Currency">{(id) => <select id={id} value={cur} onChange={(e) => set({ cur: e.target.value })}>{CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.code} · {c.name}</option>)}</select>}</Field>
      </div>
      <div className="table-wrap"><table className="result">
        <thead><tr><th>Charge</th><th>AWS</th><th>Azure</th></tr></thead>
        <tbody>
          <tr><td>Internet egress (tiered, first 100 GB free)</td>{res.map(({ p, r }) => <td key={p} className="mono">{money(r.internet)}</td>)}</tr>
          <tr><td>Cross-zone</td>{res.map(({ p, r }) => <td key={p} className="mono">{money(r.crossZone)}<div className="muted" style={{ fontSize: 12 }}>{RATES[p].crossZone ? `${money(RATES[p].crossZone)}/GB each way` : 'Free'}</div></td>)}</tr>
          <tr><td>Inter-region</td>{res.map(({ p, r }) => <td key={p} className="mono">{money(r.interRegion)}</td>)}</tr>
          <tr><td>NAT gateway processing</td>{res.map(({ p, r }) => <td key={p} className="mono">{money(r.nat)}</td>)}</tr>
          <tr className="good"><td><strong>Per month</strong></td>{res.map(({ p, r }) => <td key={p} className="mono accent"><strong>{money(r.total)}</strong><div className="muted" style={{ fontSize: 12 }}>{money(r.total * 12)} a year</div></td>)}</tr>
        </tbody>
      </table></div>
      <div className="callout tip"><strong>Ways to cut it</strong>
        <ul style={{ margin: '4px 0 0', paddingLeft: 20 }}>
          <li>Put a CDN in front of downloads and static content.</li>
          <li>Keep chatty app and database traffic in the same zone, with failover to another.</li>
          <li>Use private endpoints / gateway endpoints for storage instead of routing through NAT.</li>
          <li>Compress, and replicate only changed data between regions.</li>
          <li>For heavy on-premises traffic, ExpressRoute or Direct Connect pricing is usually lower per GB.</li>
        </ul>
      </div>
      <p className="note">USD list prices from US and European regions, checked {LAST_CHECKED}; other regions cost more. Inter-region rates vary by region pair; AWS charges cross-AZ traffic in each direction. Excludes CDN, VPN/ExpressRoute/Direct Connect and per-service charges. Sources:{' '}
        {SOURCES.map((src, i) => <span key={src.url}>{i ? ', ' : ''}<a href={src.url} target="_blank" rel="noopener noreferrer">{src.label}</a></span>)}.</p>
    </div>
  )
}
