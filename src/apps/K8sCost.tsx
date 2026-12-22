'use client'
import { useState } from 'react'
import { Check, Field, OutputBox, Segmented, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { HOURS_PER_MONTH, KUBECTL, SAMPLE, allocate, isShared, parseNamespaces, toCsv, type Namespace, type Pool, type Spec } from './K8sCost.logic'

const TOOL = 'k8s-cost-estimator'

export default function K8sCost(_: ToolProps) {
  // Namespace names describe your platform, so they stay in this browser.
  const [s, setS, clear] = useLocalDraft<Spec>('k8s-cost', SAMPLE)
  const [paste, setPaste] = useState('')
  const set = (p: Partial<Spec>) => setS((x) => ({ ...x, ...p }))
  const setPool = (i: number, p: Partial<Pool>) => set({ pools: s.pools.map((x, j) => (j === i ? { ...x, ...p } : x)) })
  const setNs = (i: number, p: Partial<Namespace>) => set({ namespaces: s.namespaces.map((x, j) => (j === i ? { ...x, ...p } : x)) })
  const r = allocate(s)
  const cur = /^[A-Z]{3}$/.test(s.currency) ? s.currency : 'GBP'
  const money = (v: number) => v.toLocaleString('en-GB', { style: 'currency', currency: cur, maximumFractionDigits: 0 })
  const money2 = (v: number) => v.toLocaleString('en-GB', { style: 'currency', currency: cur, minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const num = (v: number, fn: (n: number) => void, label: string, step = 'any') => <input aria-label={label} className="mono" type="number" min={0} step={step} value={v} onChange={(e) => fn(Number(e.target.value) || 0)} style={{ width: 90 }} />
  const max = Math.max(1, ...r.rows.map((x) => x.total))

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setS(SAMPLE)} onClear={() => { clear(); setS({ ...SAMPLE, pools: [{ name: 'pool-1', nodes: 3, vcpu: 4, memGiB: 16, hourly: 0.2 }], namespaces: [] }) }} />

      <h3>Node pools</h3>
      <div className="table-wrap">
        <table className="result compact">
          <thead><tr><th>Pool</th><th>Nodes</th><th>vCPU per node</th><th>Memory per node (GiB)</th><th>Price per node per hour</th><th>Per month</th><th><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>
            {s.pools.map((p, i) => (
              <tr key={i}>
                <td><input aria-label={`Pool ${i + 1} name`} value={p.name} onChange={(e) => setPool(i, { name: e.target.value })} style={{ width: 120 }} /></td>
                <td>{num(p.nodes, (n) => setPool(i, { nodes: n }), `${p.name} nodes`, '1')}</td>
                <td>{num(p.vcpu, (n) => setPool(i, { vcpu: n }), `${p.name} vCPU`)}</td>
                <td>{num(p.memGiB, (n) => setPool(i, { memGiB: n }), `${p.name} memory`)}</td>
                <td>{num(p.hourly, (n) => setPool(i, { hourly: n }), `${p.name} hourly price`)}</td>
                <td className="mono">{money(p.nodes * p.hourly * HOURS_PER_MONTH)}</td>
                <td><button type="button" className="btn ghost sm" aria-label={`Remove ${p.name}`} onClick={() => set({ pools: s.pools.filter((_, j) => j !== i) })}>✕</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="pill-row"><button type="button" className="btn ghost sm" onClick={() => set({ pools: [...s.pools, { name: `pool-${s.pools.length + 1}`, nodes: 3, vcpu: 4, memGiB: 16, hourly: 0.2 }] })}>+ Pool</button></div>
      <div className="tool-grid">
        <Field label="Currency">{(id) => <input id={id} className="mono" maxLength={3} value={s.currency} onChange={(e) => set({ currency: e.target.value.toUpperCase() })} />}</Field>
        <Field label="Control plane per month" hint="AKS Standard, EKS and GKE Standard charge per cluster">{(id) => <input id={id} className="mono" type="number" min={0} value={s.controlPlane} onChange={(e) => set({ controlPlane: Number(e.target.value) || 0 })} />}</Field>
        <Field label="CPU share of node cost (%)" hint="Typically 60–70%; the rest is memory">{(id) => <input id={id} className="mono" type="number" min={0} max={100} value={s.cpuShare} onChange={(e) => set({ cpuShare: Number(e.target.value) || 0 })} />}</Field>
      </div>

      <h3>Namespaces</h3>
      <details className="ca-section">
        <summary><span>Paste requests from your cluster</span></summary>
        <div className="ca-section-body">
          <p className="muted" style={{ marginTop: 0 }}>Run this (needs kubectl and jq), then paste the output. It sums CPU and memory requests per namespace for running pods.</p>
          <OutputBox tool={TOOL} label="kubectl" value={KUBECTL} filename="namespace-requests.sh" minRows={6} />
          <Field label="Output (namespace, CPU, memory)">{(id) => <textarea id={id} rows={5} className="mono" value={paste} onChange={(e) => setPaste(e.target.value)} placeholder={'"shop-api",12,40\n"payments",4,12'} />}</Field>
          <button type="button" className="btn sm" disabled={!parseNamespaces(paste).length} onClick={() => { set({ namespaces: parseNamespaces(paste) }); setPaste('') }}>Use {parseNamespaces(paste).length} namespaces</button>
        </div>
      </details>
      <div className="table-wrap">
        <table className="result compact">
          <thead><tr><th>Namespace</th><th>CPU requested (cores)</th><th>Memory requested (GiB)</th><th>Shared service</th><th><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>
            {s.namespaces.map((n, i) => (
              <tr key={i}>
                <td><input aria-label={`Namespace ${i + 1}`} value={n.name} onChange={(e) => setNs(i, { name: e.target.value, shared: n.shared || isShared(e.target.value) })} style={{ width: 160 }} /></td>
                <td>{num(n.cpu, (v) => setNs(i, { cpu: v }), `${n.name} CPU`)}</td>
                <td>{num(n.memGiB, (v) => setNs(i, { memGiB: v }), `${n.name} memory`)}</td>
                <td><input type="checkbox" aria-label={`${n.name} is a shared service`} checked={n.shared} onChange={(e) => setNs(i, { shared: e.target.checked })} /></td>
                <td><button type="button" className="btn ghost sm" aria-label={`Remove ${n.name}`} onClick={() => set({ namespaces: s.namespaces.filter((_, j) => j !== i) })}>✕</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="pill-row"><button type="button" className="btn ghost sm" onClick={() => set({ namespaces: [...s.namespaces, { name: '', cpu: 1, memGiB: 2, shared: false }] })}>+ Namespace</button></div>
      <Check label="Charge shared services (system, monitoring, ingress) to the other namespaces" checked={s.spreadShared} onChange={(v) => set({ spreadShared: v })} />
      <Segmented label="Unrequested (idle) capacity" value={s.idle} onChange={(v) => set({ idle: v })} options={[{ value: 'separate', label: 'Show separately' }, { value: 'spread', label: 'Spread across namespaces' }]} />

      <div className="stat-row">
        <div className="stat"><span className="stat-label">Cluster per month</span><span className="stat-value mono">{money(r.monthly)}</span></div>
        <div className="stat"><span className="stat-label">CPU requested</span><span className="stat-value mono">{Math.round(r.requested.cpu * 10) / 10} / {r.capacity.cpu}</span></div>
        <div className="stat"><span className="stat-label">Memory requested (GiB)</span><span className="stat-value mono">{Math.round(r.requested.memGiB)} / {r.capacity.memGiB}</span></div>
        <div className="stat"><span className="stat-label">Idle capacity</span><span className="stat-value mono">{money(allocate({ ...s, idle: 'separate' }).idle)}</span></div>
      </div>
      {r.overcommitted && <div className="callout warning"><strong>Requests exceed capacity</strong>Namespaces request more than the nodes provide. Check the pool sizes, or some pods are pending.</div>}
      <p className="muted">{money2(r.perCore)} per core and {money2(r.perGiB)} per GiB per month, from node capacity.</p>

      <div className="table-wrap">
        <table className="result compact">
          <thead><tr><th>Namespace</th><th>Per month</th><th>Share</th><th style={{ minWidth: 160 }}><span className="sr-only">Share as a bar</span></th></tr></thead>
          <tbody>
            {r.rows.filter((x) => !(s.spreadShared && x.shared)).map((x) => (
              <tr key={x.name}>
                <td>{x.name}</td>
                <td className="mono">{money(x.total)}</td>
                <td className="mono">{x.pct.toFixed(1)}%</td>
                <td><span style={{ display: 'block', height: 10, borderRadius: 5, width: `${(x.total / max) * 100}%`, background: 'var(--cyan)' }} /></td>
              </tr>
            ))}
            {r.idle > 0 && <tr className="dim"><td>Idle capacity</td><td className="mono">{money(r.idle)}</td><td className="mono">{((r.idle / r.monthly) * 100).toFixed(1)}%</td><td /></tr>}
          </tbody>
        </table>
      </div>
      <OutputBox tool={TOOL} label="CSV" value={toCsv(s)} filename="k8s-namespace-costs.csv" mime="text/csv" minRows={6} />
      <p className="note">
        Costs follow requests, because requests are what the scheduler reserves on a node. A namespace that uses far more or less than it requests is a tuning job, not a billing one. For live data, look at OpenCost or Kubecost.
        Use your actual node prices, including any reservations or savings plans. Your figures are saved in this browser only.
      </p>
    </div>
  )
}
