'use client'
import { useState } from 'react'
import Link from '../components/Link'
import { Check, Field, OutputBox, Segmented, ToolBar, useUrlState, type ToolProps, SourceLinks } from './kit'
import { DEFAULTS, JITTERS, LAST_CHECKED, SOURCES, SAMPLE, advice, azureFunctions, fmtS, logicApps, polly, python, queues, stepFunctions, summary, timeline, typescript, type Jitter, type Policy } from './Retry.logic'

const TOOL = 'integration-retry-builder'
type Q = Omit<Policy, 'codes'> & { codes: string }
const CODE_KEYS = ['timeout', 'network', 's408', 's429', 's500', 's502', 's503', 's504'] as const
const CODE_LABELS: Record<(typeof CODE_KEYS)[number], string> = { timeout: 'Timeouts', network: 'Connection errors', s408: '408', s429: '429', s500: '500', s502: '502', s503: '503', s504: '504' }
const enc = (c: Policy['codes']) => CODE_KEYS.filter((k) => c[k]).join('.')
const dec = (s: string): Policy['codes'] => Object.fromEntries(CODE_KEYS.map((k) => [k, s.split('.').includes(k)])) as Policy['codes']
const Q_DEFAULTS: Q = { ...DEFAULTS, codes: enc(DEFAULTS.codes) }

type Out = 'sfn' | 'azfn' | 'logic' | 'py' | 'cs' | 'ts' | 'queue'
const OUTS: { value: Out; label: string; file: string; mime: string }[] = [
  { value: 'sfn', label: 'Step Functions', file: 'state-machine.asl.json', mime: 'application/json' },
  { value: 'azfn', label: 'Azure Functions', file: 'retry.txt', mime: 'text/plain' },
  { value: 'logic', label: 'Logic Apps', file: 'action.json', mime: 'application/json' },
  { value: 'py', label: 'Python', file: 'retry.py', mime: 'text/x-python' },
  { value: 'cs', label: '.NET Polly', file: 'Retry.cs', mime: 'text/plain' },
  { value: 'ts', label: 'TypeScript', file: 'retry.ts', mime: 'text/plain' },
  { value: 'queue', label: 'SQS, Service Bus, SnapLogic', file: 'queues.md', mime: 'text/markdown' },
]

function Chart({ p }: { p: Policy }) {
  const t = timeline(p)
  const end = Math.max(1, t[t.length - 1].endMax, p.budget)
  const W = 680, H = 40 + t.length * 26, L = 70, R = 16
  const x = (s: number) => L + ((W - L - R) * s) / end
  const ticks = 5
  return (
    <svg className="bc-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Retry timeline: when each attempt can start, from earliest to latest">
      {Array.from({ length: ticks + 1 }, (_, i) => (end * i) / ticks).map((s, i) => (
        <g key={i}><line x1={x(s)} x2={x(s)} y1={10} y2={H - 20} stroke="currentColor" opacity={0.12} /><text x={x(s)} y={H - 6} fontSize="11" textAnchor="middle" fill="currentColor" opacity={0.7}>{fmtS(s)}</text></g>
      ))}
      {p.budget > 0 && <g><line x1={x(p.budget)} x2={x(p.budget)} y1={6} y2={H - 20} stroke="var(--bad, #d14)" strokeDasharray="4 3" /><text x={x(p.budget) - 4} y={14} fontSize="11" textAnchor="end" fill="var(--bad, #d14)">caller gives up</text></g>}
      {t.map((s, i) => {
        const y = 22 + i * 26
        return (
          <g key={i}>
            <text x={L - 8} y={y + 12} fontSize="12" textAnchor="end" fill="currentColor">Attempt {s.attempt}</text>
            {s.startMax > s.startMin && <rect x={x(s.startMin)} y={y + 2} width={Math.max(1, x(s.startMax) - x(s.startMin))} height={14} rx={3} fill="var(--accent, #2b7)" opacity={0.25}><title>{`Can start between ${fmtS(s.startMin)} and ${fmtS(s.startMax)}`}</title></rect>}
            <rect x={x(s.startMax)} y={y + 2} width={Math.max(2, x(s.endMax) - x(s.startMax))} height={14} rx={3} fill="var(--accent, #2b7)" opacity={0.85}><title>{`Latest start ${fmtS(s.startMax)}, times out by ${fmtS(s.endMax)}`}</title></rect>
          </g>
        )
      })}
    </svg>
  )
}

export default function Retry({ query }: ToolProps) {
  // Settings only, no endpoints or data: safe to keep in the link.
  const [q, set, reset] = useUrlState<Q>(Q_DEFAULTS, query)
  const [out, setOut] = useState<Out>('sfn')
  const p: Policy = { ...q, codes: dec(q.codes) }
  const s = summary(p)
  const tips = advice(p)
  const t = timeline(p)
  const num = (k: keyof Q, label: string, hint?: string, min = 0, step: number | string = 'any') => (
    <Field label={label} hint={hint}>{(id) => <input id={id} className="mono" type="number" min={min} step={step} value={q[k] as number} onChange={(e) => set({ [k]: Math.max(min, Number(e.target.value) || 0) } as Partial<Q>)} />}</Field>
  )
  const o = OUTS.find((x) => x.value === out)!
  const value = out === 'sfn' ? stepFunctions(p) : out === 'azfn' ? azureFunctions(p) : out === 'logic' ? logicApps(p) : out === 'py' ? python(p) : out === 'cs' ? polly(p) : out === 'ts' ? typescript(p) : queues(p)

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => set({ ...SAMPLE, codes: enc(SAMPLE.codes) })} onClear={() => reset()} share />
      <div className="tool-grid">
        <div>
          <Field label="Name">{(id) => <input id={id} className="mono" value={q.name} onChange={(e) => set({ name: e.target.value.slice(0, 60) })} />}</Field>
          {num('attempts', 'Attempts in total', 'Including the first call.', 1, 1)}
          {num('initial', 'First wait (seconds)')}
          {num('multiplier', 'Multiplier', '2 doubles each wait; 1 is a fixed interval.', 1)}
          {num('maxDelay', 'Longest single wait (seconds)')}
          <div className="field"><span className="field-label">Jitter</span>
            <Segmented label="Jitter" value={q.jitter} onChange={(v) => set({ jitter: v as Jitter })} options={(Object.keys(JITTERS) as Jitter[]).map((k) => ({ value: k, label: JITTERS[k] }))} />
          </div>
          {num('timeout', 'Timeout per attempt (seconds)', '0 for none.')}
          {num('budget', 'Caller waits at most (seconds)', '0 if nobody is waiting (queue or batch work). API Gateway REST APIs stop at 29 s by default.')}
        </div>
        <div>
          <div className="field"><span className="field-label">Retry on</span>
            <div className="rty-codes">{CODE_KEYS.map((k) => (
              <label key={k}><input type="checkbox" checked={p.codes[k]} onChange={(e) => set({ codes: enc({ ...p.codes, [k]: e.target.checked }) })} /> {CODE_LABELS[k]}</label>
            ))}</div>
          </div>
          <Check label="Honour Retry-After" hint="Wait as long as the server asks on 429 and 503." checked={q.retryAfter} onChange={(v) => set({ retryAfter: v })} />
          <Check label="Operation is idempotent" hint="Running it twice has the same effect as once (GET, PUT, DELETE, upserts)." checked={q.idempotent} onChange={(v) => set({ idempotent: v })} />
          <Check label="Send an idempotency key" checked={q.idemKey} onChange={(v) => set({ idemKey: v })} />
          <Check label="Dead-letter after the last attempt" checked={q.dlq} onChange={(v) => set({ dlq: v })} />
          <Check label="Circuit breaker" checked={q.breaker} onChange={(v) => set({ breaker: v })} />
          {num('layers', 'Layers that retry this call', 'Client, gateway, SDK, platform: each multiplies.', 1, 1)}
          {num('clients', 'Callers failing at once', 'For the retry-storm estimate.', 1, 1)}
        </div>
      </div>

      <div className="stat-row">
        <div className="stat"><span>Worst case</span><strong className={p.budget > 0 && s.worst > p.budget ? 'bad' : ''}>{fmtS(s.worst)}</strong></div>
        <div className="stat"><span>Waiting between tries</span><strong>{fmtS(s.waits)}</strong></div>
        <div className="stat"><span>Calls per request (max)</span><strong className={s.callsPerRequest > 10 ? 'bad' : ''}>{s.callsPerRequest}</strong></div>
        <div className="stat"><span>First retry wave</span><strong className={s.peakIsBurst && p.clients > 10 ? 'bad' : ''}>{s.retries ? (s.peakIsBurst ? `${s.peak} at once` : `~${s.peak}/s`) : 'none'}</strong></div>
      </div>

      <h3>Timeline</h3>
      <Chart p={p} />
      <div className="table-wrap"><table className="result compact">
        <thead><tr><th>Attempt</th><th>Wait before</th><th>Starts (fast failures to timeouts)</th><th>Gives up by</th></tr></thead>
        <tbody>{t.map((x) => (
          <tr key={x.attempt} className={p.budget > 0 && x.endMax > p.budget ? 'on' : ''}>
            <td>{x.attempt}</td>
            <td>{x.attempt === 1 ? '' : x.waitMin === x.waitMax ? fmtS(x.waitMax) : `${fmtS(x.waitMin)} to ${fmtS(x.waitMax)}`}</td>
            <td>{x.startMin === x.startMax ? fmtS(x.startMax) : `${fmtS(x.startMin)} to ${fmtS(x.startMax)}`}</td>
            <td>{p.timeout ? fmtS(x.endMax) : 'no timeout'}</td>
          </tr>
        ))}</tbody>
      </table></div>

      <h3>Checks</h3>
      <ul className="itb-checks">{tips.map((a, i) => <li key={i} className={a.level}>{a.text}</li>)}</ul>

      <div className="field"><span className="field-label">Output</span>
        <Segmented label="Output" value={out} onChange={(v) => setOut(v as Out)} options={OUTS.map(({ value: v, label }) => ({ value: v, label }))} />
      </div>
      <OutputBox tool={TOOL} label={o.label} value={value} filename={o.file} mime={o.mime} minRows={14} />
      <p className="note">Account IDs, ARNs and URLs are placeholders. Syntax checked against Step Functions, Azure Functions, Logic Apps, tenacity, Polly v8 and the SQS and Service Bus docs in {LAST_CHECKED}.<SourceLinks sources={SOURCES} /> Runs in your browser.</p>
      <p className="note">Related: pick the integration pattern with the <Link href="/apps/data-pattern-advisor">data integration pattern advisor</Link>, or write the incident update for when retries run out with the <Link href="/apps/incident-comms-builder">incident comms builder</Link>.</p>
    </div>
  )
}
