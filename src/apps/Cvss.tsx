'use client'
import { Field, OutputBox, Segmented, ToolBar, useUrlState, type ToolProps } from './kit'
import { SourceLinks } from './kit/sources'
import { LAST_CHECKED, METRICS_31, SOURCES, METRICS_40, TEMPORAL_31, V31_DEFAULT, V40_DEFAULT, firstCalculator40, parse31, score31, severity, vector31, vector40, type Metric, type V31, type V40 } from './Cvss.logic'

const TOOL = 'cvss-calculator'
const SEV_COLOUR = { None: 'var(--muted)', Low: 'var(--lime)', Medium: 'var(--amber)', High: 'var(--rose)', Critical: 'var(--rose)' }

function MetricRow({ m, value, onChange }: { m: Metric; value: string; onChange: (v: string) => void }) {
  return (
    <div className="err-card" style={{ gap: 6, padding: '10px 14px' }}>
      <div style={{ display: 'flex', gap: 12, justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
        <span><strong style={{ fontSize: 14.5 }}>{m.name}</strong> <span className="mono muted" style={{ fontSize: 12 }}>{m.key}</span></span>
        <div className="seg" role="radiogroup" aria-label={m.name}>{m.options.map((o) => <button key={o.v} type="button" role="radio" aria-checked={value === o.v} className={value === o.v ? 'on' : ''} title={o.help} onClick={() => onChange(o.v)}>{o.label}</button>)}</div>
      </div>
      <small className="muted">{m.options.find((o) => o.v === value)?.help || m.help}</small>
    </div>
  )
}

export default function Cvss({ query }: ToolProps) {
  const [s, set] = useUrlState({ ver: '3.1', v31: vector31(V31_DEFAULT), v40: vector40(V40_DEFAULT) }, query)
  const v31 = parse31(s.v31) ?? V31_DEFAULT
  const v40: V40 = { ...V40_DEFAULT, ...Object.fromEntries(s.v40.replace(/^CVSS:4\.0\//, '').split('/').map((p) => p.split(':')).filter(([k, v]) => k in V40_DEFAULT && v)) }
  const sc = score31(v31)
  const sev = severity(sc.base)
  const set31 = (k: keyof V31, v: string) => set({ v31: vector31({ ...v31, [k]: v } as V31) })
  const set40 = (k: keyof V40, v: string) => set({ v40: vector40({ ...v40, [k]: v }) })

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onClear={() => set({ v31: vector31(V31_DEFAULT), v40: vector40(V40_DEFAULT) })} share />
      <Segmented label="CVSS version" value={s.ver === '4.0' ? '4.0' : '3.1'} onChange={(ver) => set({ ver })} options={[{ value: '3.1', label: 'CVSS v3.1' }, { value: '4.0', label: 'CVSS v4.0' }]} />
      {s.ver !== '4.0' ? (
        <>
          <Field label="Paste a vector (optional)" error={s.v31 && !parse31(s.v31) ? 'Not a complete CVSS 3.x vector' : null}>{(id) => <input id={id} className="mono" value={s.v31} onChange={(e) => set({ v31: e.target.value })} spellCheck={false} />}</Field>
          <div className="callout tip" aria-live="polite" style={{ borderColor: SEV_COLOUR[sev] }}>
            <strong style={{ color: SEV_COLOUR[sev], fontSize: 22, textTransform: 'none', letterSpacing: 0 }}>{sc.base.toFixed(1)} {sev}</strong>
            Exploitability {sc.exploitability.toFixed(1)}, impact {sc.impact.toFixed(1)}{sc.temporal !== sc.base ? `. Temporal score ${sc.temporal.toFixed(1)} (${severity(sc.temporal)})` : ''}.
          </div>
          <div style={{ display: 'grid', gap: 8 }}>{METRICS_31.map((m) => <MetricRow key={m.key} m={m} value={v31[m.key as keyof V31]} onChange={(v) => set31(m.key as keyof V31, v)} />)}</div>
          <details className="matrix"><summary>Temporal metrics (optional)</summary>
            <div style={{ display: 'grid', gap: 8 }}>{TEMPORAL_31.map((m) => <MetricRow key={m.key} m={m} value={v31[m.key as keyof V31]} onChange={(v) => set31(m.key as keyof V31, v)} />)}</div>
          </details>
          <OutputBox tool={TOOL} label="Vector string" value={vector31(v31)} filename="cvss.txt" minRows={1} />
        </>
      ) : (
        <>
          <div className="callout info"><strong>CVSS v4.0 scores need FIRST’s lookup tables</strong>Build the vector here, then get the official score in one click from FIRST’s calculator. Scoring inside this tool is coming.</div>
          <div style={{ display: 'grid', gap: 8 }}>{METRICS_40.map((m) => <MetricRow key={m.key} m={m} value={v40[m.key as keyof V40]} onChange={(v) => set40(m.key as keyof V40, v)} />)}</div>
          <OutputBox tool={TOOL} label="Vector string" value={vector40(v40)} filename="cvss4.txt" minRows={1} />
          <a className="btn primary sm" href={firstCalculator40(v40)} target="_blank" rel="noopener noreferrer">Score this vector on first.org ↗</a>
        </>
      )}
      <p className="note">CVSS v3.1 scoring follows the FIRST specification exactly (including its rounding rule). A CVSS score measures severity, not risk: weigh exploitability in your environment and whether it’s being exploited (e.g. CISA KEV, EPSS). Last checked {LAST_CHECKED}.<SourceLinks sources={SOURCES} /></p>
    </div>
  )
}
