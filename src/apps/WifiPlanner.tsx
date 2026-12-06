'use client'
import { Check, Field, OutputBox, Segmented, ToolBar, useUrlState, type ToolProps } from './kit'
import { ENV, GEN_LABEL, REGION_LABEL, USABLE, channelPlan, checks, sizing, toCsv, toMarkdown, type Band, type Env, type Gen, type Region, type Spec } from './WifiPlanner.logic'
import { useState } from 'react'

const TOOL = 'wifi-planner'
const DEFAULTS = { region: 'uk', gen: 'wifi6e', env: 'open', floors: 2, areaPerFloor: 1200, coverageM2: 0, users: 220, devicesPerUser: 2, concurrency: 60, mbpsPerDevice: 4, clientsPerRadio: 40, band24: true, band5: true, band6: true, width5: 40, width6: 80, dfs: true, share6: 40 }
const HUE = [200, 140, 30, 280, 340, 90, 250, 0, 170, 60, 310, 110, 220, 20, 160, 260]

export default function WifiPlanner({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(DEFAULTS, query)
  const [view, setView] = useState<Band>('5')
  const [out, setOut] = useState<'md' | 'csv'>('md')
  const spec = s as unknown as Spec
  const z = sizing(spec)
  const capped = Math.min(z.perFloor, 80)
  const p = channelPlan(spec, capped)
  const fs = checks(spec, p, z)
  const errors = fs.filter((f) => f.level === 'error')
  const bands = (['2.4', '5', '6'] as Band[]).filter((b) => p.channels[b].length)
  const vb = bands.includes(view) ? view : bands[0]
  const num = (k: keyof typeof DEFAULTS, label: string, hint?: string, min = 0) => <Field label={label} hint={hint}>{(id) => <input id={id} className="mono" type="number" min={min} value={Number(s[k])} onChange={(e) => set({ [k]: Math.max(min, Number(e.target.value) || 0) } as never)} />}</Field>

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset()} share />
      <div className="tool-grid">
        <Field label="Region">{(id) => <select id={id} value={s.region} onChange={(e) => set({ region: e.target.value })}>{(Object.keys(REGION_LABEL) as Region[]).map((r) => <option key={r} value={r}>{REGION_LABEL[r]}</option>)}</select>}</Field>
        <Field label="Access points">{(id) => <select id={id} value={s.gen} onChange={(e) => set({ gen: e.target.value, band6: e.target.value === 'wifi6' ? false : s.band6, width6: e.target.value !== 'wifi7' && s.width6 === 320 ? 160 : s.width6 })}>{(Object.keys(GEN_LABEL) as Gen[]).map((g) => <option key={g} value={g}>{GEN_LABEL[g]}</option>)}</select>}</Field>
        <Field label="Environment" hint={ENV[s.env as Env]?.note}>{(id) => <select id={id} value={s.env} onChange={(e) => set({ env: e.target.value })}>{(Object.keys(ENV) as Env[]).map((k) => <option key={k} value={k}>{ENV[k].label}</option>)}</select>}</Field>
      </div>
      <h3>Building and users</h3>
      <div className="tool-grid">
        {num('floors', 'Floors', undefined, 1)}
        {num('areaPerFloor', 'Area per floor (m²)', undefined, 1)}
        {num('coverageM2', 'Coverage per AP (m²)', `0 = typical for the environment (${ENV[s.env as Env]?.m2} m²)`)}
        {num('users', 'People', undefined, 1)}
        {num('devicesPerUser', 'Wi-Fi devices per person', 'Laptop, phone, tablet…', 1)}
        {num('concurrency', 'Active at peak (%)', undefined, 1)}
        {num('mbpsPerDevice', 'Mbps per active device', 'Office work 1–4, video calls 2–4, 4K video 25')}
        {num('clientsPerRadio', 'Active clients per radio', '25–50 for good performance')}
      </div>
      <h3>Radios</h3>
      <div className="pill-row">
        <Check label="2.4 GHz" checked={s.band24} onChange={(v) => set({ band24: v })} />
        <Check label="5 GHz" checked={s.band5} onChange={(v) => set({ band5: v })} />
        <Check label="6 GHz" checked={s.band6} onChange={(v) => set({ band6: v })} />
        {s.band5 && <Check label="Use DFS channels (5 GHz)" checked={s.dfs} onChange={(v) => set({ dfs: v })} />}
      </div>
      <div className="tool-grid">
        {s.band5 && <Field label="5 GHz channel width">{(id) => <select id={id} value={s.width5} onChange={(e) => set({ width5: Number(e.target.value) })}>{[20, 40, 80, 160].map((w) => <option key={w} value={w}>{w} MHz</option>)}</select>}</Field>}
        {s.band6 && <Field label="6 GHz channel width">{(id) => <select id={id} value={s.width6} onChange={(e) => set({ width6: Number(e.target.value) })}>{[20, 40, 80, 160, ...(s.gen === 'wifi7' ? [320] : [])].map((w) => <option key={w} value={w}>{w} MHz</option>)}</select>}</Field>}
        {s.band6 && num('share6', 'Clients that support 6 GHz (%)')}
      </div>

      {errors.length > 0 ? <div className="err-card" role="alert"><ul style={{ margin: 0, paddingLeft: 20 }}>{errors.map((e) => <li key={e.msg}>{e.msg}</li>)}</ul></div> : <>
        <div className="stat-row">
          <div className="stat"><span className="stat-label">Access points</span><span className="stat-value mono">{z.total}</span></div>
          <div className="stat"><span className="stat-label">Per floor</span><span className="stat-value mono">{z.perFloor}</span></div>
          <div className="stat"><span className="stat-label">Active devices at peak</span><span className="stat-value mono">{z.active.toLocaleString('en-GB')}</span></div>
          <div className="stat"><span className="stat-label">Peak demand</span><span className="stat-value mono">{(z.demand / 1000).toFixed(z.demand >= 10000 ? 0 : 1)} Gbps</span></div>
        </div>
        <div className="table-wrap">
          <table className="result compact">
            <thead><tr><th>Driver</th><th>APs needed</th><th>How</th></tr></thead>
            <tbody>
              <tr className={z.driver === 'coverage' ? 'on' : undefined}><td>Coverage</td><td className="mono">{z.coverage}</td><td>{s.areaPerFloor.toLocaleString('en-GB')} m² per floor ÷ {z.per} m² per AP, × {s.floors} floors</td></tr>
              <tr className={z.driver === 'capacity' ? 'on' : undefined}><td>Capacity</td><td className="mono">{z.capacity}</td><td>{z.demand.toLocaleString('en-GB')} Mbps ÷ about {z.perAp} Mbps usable per AP</td></tr>
              <tr className={z.driver === 'clients' ? 'on' : undefined}><td>Client count</td><td className="mono">{z.clients}</td><td>{z.active} active devices ÷ {s.clientsPerRadio} per radio</td></tr>
            </tbody>
          </table>
        </div>

        <h3>Channel plan</h3>
        {bands.map((b) => <p key={b} style={{ margin: '4px 0' }}><strong>{b} GHz:</strong> {p.channels[b].length} non-overlapping channel{p.channels[b].length === 1 ? '' : 's'}: <span className="mono">{p.channels[b].map((c) => c.label.split(' ')[0] + (c.dfs ? '*' : '')).join(', ')}</span></p>)}
        {s.band5 && s.dfs && <p className="muted" style={{ fontSize: 13 }}>* DFS channel</p>}
        {bands.length > 0 && <Segmented label="Show" value={vb} onChange={setView} options={bands.map((b) => ({ value: b, label: `${b} GHz` }))} />}
        {z.perFloor > capped && <p className="muted">Showing the first {capped} APs per floor.</p>}
        <div className="wifi-floors">
          {Array.from({ length: s.floors }, (_, f) => (
            <div key={f}>
              <strong>Floor {f + 1}</strong>
              <div className="wifi-grid" style={{ gridTemplateColumns: `repeat(${p.cols}, minmax(54px, 1fr))` }}>
                {Array.from({ length: p.rows * p.cols }, (_, cell) => {
                  const a = p.aps.find((x) => x.floor === f && x.row === Math.floor(cell / p.cols) && x.col === cell % p.cols)
                  if (!a) return <span key={cell} />
                  const c = a.ch[vb]
                  const i = c ? p.channels[vb].indexOf(c) : -1
                  return <span key={cell} className="wifi-ap" title={`${a.name}: ${c ? c.label : 'radio off'}`} style={c ? { background: `hsl(${HUE[i % HUE.length]} 70% 45% / .35)`, borderColor: `hsl(${HUE[i % HUE.length]} 70% 55%)` } : { opacity: 0.5 }}><small>{a.name.slice(-2)}</small><b className="mono">{c ? c.primary : 'off'}</b></span>
                })}
              </div>
            </div>
          ))}
        </div>
        <p className="muted" style={{ fontSize: 13 }}>APs are laid out on an even grid; neighbours on the same floor and directly above or below are kept on different channels where possible.</p>

        {fs.length > 0 && <div className={`callout ${fs.some((f) => f.level === 'warn') ? 'warning' : 'tip'}`}><strong>Notes</strong><ul style={{ margin: '6px 0 0', paddingLeft: 20 }}>{fs.map((f) => <li key={f.msg}>{f.msg}</li>)}</ul></div>}

        <details className="ca-section">
          <summary><span>Usable throughput assumptions</span></summary>
          <div className="ca-section-body">
            <p style={{ marginTop: 0 }}>Real throughput per radio is far below the advertised rate: airtime is shared, most clients are 2×2, and retries and management traffic take a share. These estimates are for a busy cell:</p>
            <ul>{(Object.keys(USABLE) as Band[]).map((b) => <li key={b}><strong>{b} GHz:</strong> {Object.entries(USABLE[b]).map(([w, v]) => `${w} MHz ≈ ${v} Mbps`).join(', ')}</li>)}</ul>
            <p className="muted">Wi-Fi 7 adds about 15% (4096-QAM, multi-link operation). 2.4 GHz counts at a third, as it mostly serves older and IoT devices.</p>
          </div>
        </details>

        <Segmented label="Export" value={out} onChange={setOut} options={[{ value: 'md', label: 'Plan (Markdown)' }, { value: 'csv', label: 'AP list (CSV)' }]} />
        <OutputBox tool={TOOL} label={out === 'md' ? 'Markdown' : 'CSV'} value={out === 'md' ? toMarkdown(spec, z, p) : toCsv(p)} filename={out === 'md' ? 'wifi-plan.md' : 'wifi-ap-channels.csv'} mime={out === 'csv' ? 'text/csv' : 'text/markdown'} minRows={8} />
      </>}
      <p className="note">
        A planning estimate, not a survey: walls, ceilings, furniture and neighbouring networks change everything. Use it for budgets and early design, then confirm with predictive modelling and an on-site validation survey.
        Channel rules: Ofcom IR 2030, ETSI EN 301 893 and EN 303 687, FCC Part 15 (UK and EU have 5925–6425 MHz at 6 GHz; the US has 5925–7125 MHz). Last checked December 2026.
      </p>
    </div>
  )
}
