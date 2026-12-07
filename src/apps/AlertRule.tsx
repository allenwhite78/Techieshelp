'use client'
import { useState } from 'react'
import { Field, OutputBox, Segmented, ToolBar, useUrlState, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { DEFAULT_RULE, PRESETS, azure, checks, cloudwatch, prometheus, type Platform, type Rule } from './AlertRule.logic'

const TOOL = 'alert-rule-builder'
const PLAT: Record<Platform, string> = { prometheus: 'Prometheus', cloudwatch: 'CloudWatch', azure: 'Azure Monitor' }

export default function AlertRule({ query }: ToolProps) {
  // Generic alert settings go in the share link; resource IDs, ARNs and action groups stay in this browser.
  const { resource, actionGroup, snsTopic, ...generic } = DEFAULT_RULE
  const [g, setG, resetG] = useUrlState(generic, query)
  const [env, setEnv] = useLocalDraft(TOOL, { resource, actionGroup, snsTopic })
  const r: Rule = { ...g, ...env }
  const set = (p: Partial<Rule>) => { const { resource: a, actionGroup: b, snsTopic: c, ...rest } = p; if (a !== undefined || b !== undefined || c !== undefined) setEnv({ ...env, ...(a !== undefined ? { resource: a } : {}), ...(b !== undefined ? { actionGroup: b } : {}), ...(c !== undefined ? { snsTopic: c } : {}) }); if (Object.keys(rest).length) setG(rest) }
  const reset = () => resetG(generic)
  const [plat, setPlat] = useState<Platform>('prometheus')
  const pr = PRESETS.find((p) => p.key === r.preset) ?? PRESETS[0]
  const warn = checks(r)
  const pick = (key: string) => { const p = PRESETS.find((x) => x.key === key)!; set({ preset: key, op: p.op, threshold: p.threshold, forMin: p.forMin, severity: p.severity, summary: p.summary, name: `${(r.job || 'service').replace(/(^|[-_ ])(\w)/g, (_, __, c: string) => c.toUpperCase())}${p.label.replace(/[^A-Za-z0-9]/g, '')}` }) }
  const out = plat === 'prometheus' ? prometheus(r) : plat === 'cloudwatch' ? cloudwatch(r) : azure(r)
  const num = (k: keyof Rule, label: string, hint?: string) => <Field label={label} hint={hint}>{(id) => <input id={id} className="mono" type="number" min={0} step="any" value={r[k] as number} onChange={(e) => set({ [k]: Math.max(0, Number(e.target.value) || 0) } as Partial<Rule>)} />}</Field>
  const txt = (k: keyof Rule, label: string, hint?: string, mono = false) => <Field label={label} hint={hint}>{(id) => <input id={id} className={mono ? 'mono' : undefined} value={r[k] as string} onChange={(e) => set({ [k]: e.target.value } as Partial<Rule>)} spellCheck={false} />}</Field>
  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={reset} share />
      <div className="tool-grid">
        <Field label="What to alert on">{(id) => <select id={id} value={r.preset} onChange={(e) => pick(e.target.value)}>{PRESETS.map((p) => <option key={p.key} value={p.key}>{p.label}{p.symptom ? ' (symptom)' : ' (cause)'}</option>)}</select>}</Field>
        {txt('job', 'Service or job', 'Used in label selectors and names', true)}
        {txt('name', 'Alert name', undefined, true)}
      </div>
      <div className="tool-grid">
        <Field label="Condition">{(id) => <select id={id} value={r.op} onChange={(e) => set({ op: e.target.value as Rule['op'] })}>{['>', '>=', '<', '<=', '=='].map((o) => <option key={o}>{o}</option>)}</select>}</Field>
        {num('threshold', `Threshold${pr.p.prometheus.unit ? ` (${pr.p.prometheus.unit})` : ''}`)}
        {num('forMin', 'For (minutes)', 'How long the condition must hold before firing')}
        {num('evalMin', 'Evaluate every (minutes)')}
      </div>
      <div className="tool-grid">
        <Field label="Severity">{(id) => <select id={id} value={r.severity} onChange={(e) => set({ severity: e.target.value as Rule['severity'] })}><option value="critical">critical (page)</option><option value="warning">warning (ticket)</option><option value="info">info</option></select>}</Field>
        {txt('team', 'Team (routing label)')}
        {txt('runbook', 'Runbook URL', undefined, true)}
        {txt('summary', 'Summary', '{t} = threshold, {for} = minutes, {job} = service')}
      </div>

      {warn.length > 0 && <ul className="itb-checks">{warn.map((w, i) => <li key={i} className={w.level}>{w.msg}</li>)}</ul>}

      <Segmented label="Platform" value={plat} onChange={setPlat} options={(Object.keys(PLAT) as Platform[]).map((p) => ({ value: p, label: PLAT[p] }))} />
      {plat === 'cloudwatch' && <div className="tool-grid">{txt('snsTopic', 'SNS topic ARN for notifications', undefined, true)}<Field label="Missing data">{(id) => <select id={id} value={r.missing} onChange={(e) => set({ missing: e.target.value as Rule['missing'] })}><option value="notBreaching">Treat as OK</option><option value="breaching">Treat as breaching (good for “down” alarms)</option><option value="missing">Keep current state</option><option value="ignore">Ignore</option></select>}</Field></div>}
      {plat === 'azure' && <div className="tool-grid">{txt('resource', 'Resource ID to watch', undefined, true)}{txt('actionGroup', 'Action group', undefined, true)}</div>}
      <OutputBox tool={TOOL} label={plat === 'prometheus' ? 'Prometheus rule (YAML)' : plat === 'cloudwatch' ? 'AWS CLI' : 'Azure CLI'} value={out} filename={plat === 'prometheus' ? `${r.name || 'alert'}.rules.yaml` : `${r.name || 'alert'}.sh`} minRows={12} />
      <p className="note">Alert on symptoms users feel (errors, latency, availability) and send resource alerts as tickets. Check Prometheus rules with promtool check rules; replace example ARNs, resource IDs and selectors with yours. For SLO-based alerts, use the SLO & Error Budget Calculator’s burn-rate rules.</p>
    </div>
  )
}
