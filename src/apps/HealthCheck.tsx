'use client'
import { Field, OutputBox, Segmented, ToolBar, useUrlState, type ToolProps } from './kit'
import { DEFAULTS, PLATFORMS, check, config, timings, type Inputs, type Platform } from './HealthCheck.logic'

const TOOL = 'load-balancer-health-check-planner'

export default function HealthCheck({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(DEFAULTS as Inputs, query)
  const platform = (s.platform in PLATFORMS ? s.platform : 'aws-alb') as Platform
  const protocol = (['http', 'https', 'tcp'].includes(s.protocol) ? s.protocol : 'http') as Inputs['protocol']
  const i: Inputs = { ...s, platform, protocol }
  const P = PLATFORMS[platform]
  const issues = check(i)
  const errors = issues.filter((x) => x.level === 'error')
  const t = timings(i)
  const num = (k: 'port' | 'interval' | 'timeout' | 'unhealthy' | 'healthy' | 'drain', label: string, hint?: string) => (
    <Field label={label} hint={hint}>{(id) => <input id={id} className="mono" inputMode="numeric" value={s[k]} onChange={(e) => set({ [k]: Math.max(0, Number(e.target.value) || 0) } as Partial<Inputs>)} />}</Field>
  )

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset()} share />
      <Field label="Load balancer">{(id) => (
        <select id={id} value={platform} onChange={(e) => set({ platform: e.target.value as Platform })}>
          {(Object.keys(PLATFORMS) as Platform[]).map((p) => <option key={p} value={p}>{PLATFORMS[p].name}</option>)}
        </select>
      )}</Field>
      <div className="tool-grid">
        <div className="field"><span className="field-label">Probe</span><Segmented label="Protocol" value={protocol} onChange={(v) => set({ protocol: v })} options={[{ value: 'http', label: 'HTTP' }, { value: 'https', label: 'HTTPS' }, { value: 'tcp', label: 'TCP' }]} /></div>
        {num('port', 'Port')}
        {protocol !== 'tcp' && <Field label="Path">{(id) => <input id={id} className="mono" value={s.path} onChange={(e) => set({ path: e.target.value })} />}</Field>}
        {num('interval', 'Interval (seconds)', `${P.interval[0]}–${P.interval[1] > 100000 ? 'any' : P.interval[1]} on this platform`)}
        {P.timeout && num('timeout', 'Timeout (seconds)')}
        {num('unhealthy', platform === 'nginx' ? 'Failures before removal (max_fails)' : 'Unhealthy threshold')}
        {P.healthy && num('healthy', 'Healthy threshold')}
        {(platform.startsWith('aws') || platform === 'app-gateway') && num('drain', 'Connection draining (seconds)', 'Time in-flight requests get to finish')}
      </div>
      <p className="note">{P.note}</p>
      <div className="stat-row" aria-live="polite">
        <div className="stat"><span className="stat-label">Failed backend removed after</span><span className="stat-value mono">{t.detectBest}–{t.detectWorst} s</span></div>
        <div className="stat"><span className="stat-label">Recovered backend back after</span><span className="stat-value mono">{t.recover} s</span></div>
        <div className="stat"><span className="stat-label">Probes per backend</span><span className="stat-value mono">{t.probesPerMin.toFixed(t.probesPerMin < 10 ? 1 : 0)}/min</span></div>
      </div>
      <p className="note">Until a failed backend is removed, its share of requests fails: with 4 backends, about 25% of traffic can error for up to {t.detectWorst} seconds. Shorter intervals detect faster but add load on every backend from every load balancer node.</p>
      <ul className="findings">
        {issues.length === 0 && <li className="ok">Valid settings for {P.name}.</li>}
        {issues.map((x) => <li key={x.msg} className={x.level === 'error' ? 'bad' : 'warn'}>{x.msg}</li>)}
      </ul>
      <OutputBox tool={TOOL} label={`${P.name} configuration`} value={errors.length ? '' : config(i)} placeholder="Fix the errors to generate the settings" minRows={8} />
      <p className="note">A good health endpoint is fast, needs no authentication, returns 200 only when the instance can serve traffic, and doesn’t fail just because a shared dependency is down (or every backend fails at once). Platform limits last checked Dec 2026.</p>
    </div>
  )
}
