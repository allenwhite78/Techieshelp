'use client'
import { useState } from 'react'
import { Check, Field, OutputBox, Segmented, ToolBar, useUrlState, type ToolProps } from './kit'
import { LEVELS, PLATFORM_LABELS, platforms, policyName, settings, toJson, toMarkdown, toPowerShell, validate, type Level, type Platform } from './IntuneCompliance.logic'

const TOOL = 'intune-compliance-baseline'
const DEFAULTS = {
  level: 'standard' as Level, windows: true, macos: true, ios: true, android: true,
  winOs: '10.0.19045', macOs: '15.0', iosOs: '18.0', androidOs: '13.0', graceHours: 24, mde: false, prefix: 'CP',
}

export default function IntuneCompliance({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(DEFAULTS, query)
  const [format, setFormat] = useState<'ps' | 'json' | 'md'>('ps')
  const level = (Object.keys(LEVELS).includes(s.level) ? s.level : 'standard') as Level
  const spec = { ...s, level }
  const errs = validate(spec)
  const os = (k: 'winOs' | 'macOs' | 'iosOs' | 'androidOs', p: Platform, label: string) => s[p] && level !== 'basic' && (
    <Field label={label}>{(id) => <input id={id} className="mono" value={s[k]} onChange={(e) => set({ [k]: e.target.value.trim() } as never)} />}</Field>
  )

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset()} share />
      <Segmented label="Baseline" value={level} onChange={(v) => set({ level: v })} options={(Object.keys(LEVELS) as Level[]).map((k) => ({ value: k, label: LEVELS[k].label }))} />
      <p className="muted" style={{ marginTop: -4 }}>{LEVELS[level].help}</p>

      <div className="field" role="group" aria-label="Platforms">
        <span className="field-label">Platforms</span>
        {(Object.keys(PLATFORM_LABELS) as Platform[]).map((p) => <Check key={p} label={PLATFORM_LABELS[p]} checked={s[p]} onChange={(v) => set({ [p]: v } as never)} />)}
      </div>

      <div className="tool-grid">
        {os('winOs', 'windows', 'Windows minimum build')}
        {os('macOs', 'macos', 'macOS minimum')}
        {os('iosOs', 'ios', 'iOS minimum')}
        {os('androidOs', 'android', 'Android minimum')}
        <Field label="Grace period (hours)" hint="Time to fix before a device is marked non-compliant">{(id) => <input id={id} type="number" min={0} value={s.graceHours} onChange={(e) => set({ graceHours: Number(e.target.value) || 0 })} />}</Field>
        <Field label="Policy name prefix">{(id) => <input id={id} value={s.prefix} maxLength={20} onChange={(e) => set({ prefix: e.target.value })} />}</Field>
      </div>
      <Check label="Use Microsoft Defender for Endpoint risk (Standard and Strict)" checked={s.mde} onChange={(v) => set({ mde: v })} hint="Needs the Defender for Endpoint connector turned on in Intune" />

      {errs.length > 0 ? <div className="err-card" role="alert"><ul style={{ margin: 0, paddingLeft: 20 }}>{errs.map((e) => <li key={e}>{e}</li>)}</ul></div> : <>
        <div className="ref-list">
          {platforms(spec).map((p) => (
            <details key={p} className="ca-section" open={platforms(spec).length === 1}>
              <summary><strong>{policyName(p, spec)}</strong> <span className="muted">{settings(p, spec).length} settings</span></summary>
              <ul style={{ margin: '6px 0', paddingLeft: 20 }}>{settings(p, spec).map((r) => <li key={r.key}>{r.label} <code className="muted">{r.key}</code></li>)}</ul>
            </details>
          ))}
        </div>
        <Segmented label="Output" value={format} onChange={setFormat} options={[{ value: 'ps', label: 'Graph PowerShell' }, { value: 'json', label: 'JSON' }, { value: 'md', label: 'Summary (Markdown)' }]} />
        <OutputBox tool={TOOL} label={format === 'ps' ? 'PowerShell' : format === 'json' ? 'JSON' : 'Markdown'} value={format === 'ps' ? toPowerShell(spec) : format === 'json' ? toJson(spec) : toMarkdown(spec)} filename={format === 'ps' ? 'New-CompliancePolicies.ps1' : format === 'json' ? 'compliance-policies.json' : 'compliance-baseline.md'} minRows={16} />
      </>}

      <p className="note">
        Compliance policies only report; Conditional Access does the blocking. Roll out in report-only mode first, and set devices with no policy to Not compliant in the tenant settings.
        Windows passwords are better handled with Windows Hello for Business and a configuration profile than a compliance rule. Property names from the Microsoft Graph v1.0 reference, December 2026.
      </p>
    </div>
  )
}
