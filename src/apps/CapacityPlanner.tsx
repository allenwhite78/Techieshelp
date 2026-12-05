'use client'
import { Field, OutputBox, ToolBar, useUrlState, type ToolProps } from './kit'
import { DEFAULTS, calculate, scaling, type Inputs } from './CapacityPlanner.logic'

const TOOL = 'capacity-planner'
const f = (n: number, d = 0) => (Number.isFinite(n) ? n.toLocaleString('en-GB', { maximumFractionDigits: d }) : '—')

export default function CapacityPlanner({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(DEFAULTS, query)
  const r = calculate(s)
  const num = (k: keyof Inputs, label: string, hint?: string) => (
    <Field label={label} hint={hint}>{(id) => <input id={id} className="mono" inputMode="decimal" value={String(s[k])} onChange={(e) => set({ [k]: Number(e.target.value.replace(',', '.')) || 0 } as never)} />}</Field>
  )

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset(DEFAULTS)} share />
      <h3 style={{ marginTop: 0 }}>Demand</h3>
      <div className="tool-grid">
        {num('users', 'Total users')}
        {num('activePct', 'Active in the busiest hour (%)', 'Internal apps 20–40%; consumer apps far lower')}
        {num('actionsPerHour', 'Actions per active user per hour', 'Page views, searches, saves…')}
        {num('requestsPerAction', 'Back-end requests per action', 'API calls each action triggers')}
        {num('peakFactor', 'Peak factor', 'Busiest minute vs the busiest-hour average: 1.5–3 is typical')}
        {num('kbPerResponse', 'Average response size (KB)')}
      </div>
      <h3>Each instance</h3>
      <div className="tool-grid">
        {num('cpuMsPerRequest', 'CPU time per request (ms)', 'From profiling or a load test: requests/s at a known CPU %')}
        {num('latencyMs', 'Average response time (ms)')}
        {num('vcpuPerInstance', 'vCPUs per instance (or pod)')}
        {num('targetCpu', 'Target CPU at peak (%)', '50–70% leaves room for spikes')}
        {num('azs', 'Availability zones / sites')}
        {num('nPlus', 'Spare instances (N+)')}
      </div>

      <div className="stat-row">
        <div className="stat"><span className="stat-label">Peak requests/s</span><span className="stat-value mono">{f(r.peakRps)}</span></div>
        <div className="stat"><span className="stat-label">Average requests/s</span><span className="stat-value mono">{f(r.avgRps)}</span></div>
        <div className="stat"><span className="stat-label">In flight at peak</span><span className="stat-value mono">{f(r.concurrency)}</span></div>
        <div className="stat"><span className="stat-label">Per instance</span><span className="stat-value mono">{f(r.rpsPerInstance)} req/s</span></div>
        <div className="stat"><span className="stat-label">Instances</span><span className="stat-value mono">{r.instances} <small style={{ fontSize: 14 }}>({r.perAz} per zone)</small></span></div>
        <div className="stat"><span className="stat-label">Peak bandwidth</span><span className="stat-value mono">{f(r.bandwidthMbps, 1)} Mbit/s</span></div>
      </div>
      <p className="muted">{f(r.activeUsers)} active users × {s.actionsPerHour} actions × {s.requestsPerAction} requests ÷ 3,600 = {f(r.avgRps)} req/s, × {s.peakFactor} at peak. {r.instancesForLoad} instances carry the peak at {s.targetCpu}% CPU; with {s.nPlus} spare{s.nPlus === 1 ? '' : 's'} spread over {s.azs} zone{s.azs === 1 ? '' : 's'} that’s {r.instances}.{Number.isFinite(r.afterLoss) ? ` If a zone fails, the rest run at about ${f(r.afterLoss)}% CPU.` : ''}</p>
      {r.warnings.map((w) => <p key={w} className="err">{w}</p>)}

      <OutputBox tool={TOOL} label="Autoscaling settings" value={scaling(s, r)} filename="autoscaling.txt" minRows={10} />
      <p className="note">An estimate to start a conversation, not a replacement for load testing. Measure CPU per request with a test tool such as k6, JMeter or Azure Load Testing, then come back and refine. Databases, caches and downstream APIs often limit you before the web tier does.</p>
    </div>
  )
}
