'use client'
import { Check, Field, OutputBox, Segmented, ToolBar, useUrlState, type ToolProps } from './kit'
import { SourceLinks } from './kit/sources'
import { DEFAULTS, LAST_CHECKED, SOURCES, assess, policyText, score, settings, type Policy } from './PasswordPolicy.logic'

const TOOL = 'password-policy-checker'
const ICON = { good: '✓', improve: '◐', conflict: '✕' }
const LABEL = { good: 'Aligned', improve: 'Could be better', conflict: 'Conflicts with guidance' }

export default function PasswordPolicy({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(DEFAULTS, query)
  const p: Policy = { ...s, mfa: (['all', 'some', 'none'].includes(s.mfa) ? s.mfa : 'some') as Policy['mfa'] }
  const findings = assess(p)
  const pct = score(findings)
  const n = (k: keyof Policy, label: string, hint?: string) => (
    <Field label={label} hint={hint}>{(id) => <input id={id} className="mono" inputMode="numeric" value={String(s[k])} onChange={(e) => set({ [k]: Number(e.target.value) || 0 } as never)} />}</Field>
  )

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset(DEFAULTS)} share />
      <p className="muted" style={{ marginTop: 0 }}>Enter your current rules. The sample is a typical older policy.</p>
      <div className="tool-grid">
        {n('minLength', 'Minimum length')}
        {n('maxLength', 'Maximum length', '0 if there’s no limit')}
        {n('expiryDays', 'Expires every (days)', '0 = never')}
        {n('history', 'Passwords remembered')}
        {n('lockoutThreshold', 'Lock out after (failures)', '0 = never locks')}
        {n('lockoutMinutes', 'Lockout lasts (minutes)', '0 = until an admin unlocks')}
      </div>
      <Segmented label="Multifactor authentication" value={p.mfa} onChange={(v) => set({ mfa: v })} options={[{ value: 'all', label: 'Required everywhere' }, { value: 'some', label: 'Some users or apps' }, { value: 'none', label: 'Not used' }]} />
      <div className="tool-grid" style={{ marginTop: 10 }}>
        <div className="field">
          <Check label="Complexity required (upper, lower, number, symbol)" checked={s.complexity} onChange={(v) => set({ complexity: v })} />
          <Check label="Checked against banned / breached passwords" checked={s.blocklist} onChange={(v) => set({ blocklist: v })} />
          <Check label="Spaces and all characters allowed" checked={s.spaces} onChange={(v) => set({ spaces: v })} />
          <Check label="Paste and password managers allowed" checked={s.allowPaste} onChange={(v) => set({ allowPaste: v })} />
        </div>
        <div className="field">
          <Check label="Security questions used" checked={s.securityQuestions} onChange={(v) => set({ securityQuestions: v })} />
          <Check label="Password hints shown" checked={s.hints} onChange={(v) => set({ hints: v })} />
          <Check label="Only the first characters are checked (truncated)" checked={s.truncates} onChange={(v) => set({ truncates: v })} />
        </div>
      </div>

      <div className="stat-row">
        <div className="stat"><span className="stat-label">Alignment</span><span className="stat-value mono">{pct}%</span></div>
        <div className="stat"><span className="stat-label">Conflicts</span><span className="stat-value mono">{findings.filter((f) => f.verdict === 'conflict').length}</span></div>
        <div className="stat"><span className="stat-label">To improve</span><span className="stat-value mono">{findings.filter((f) => f.verdict === 'improve').length}</span></div>
      </div>

      <div className="ref-list">
        {findings.map((f) => (
          <div key={f.area} className="err-card">
            <h3><span aria-hidden="true">{ICON[f.verdict]}</span> {f.area} <span className="kind" style={{ color: f.verdict === 'conflict' ? 'var(--rose)' : undefined }}>{LABEL[f.verdict]}</span></h3>
            <p style={{ margin: 0 }} className="mono">{f.yours}</p>
            <p style={{ margin: 0 }} className="muted">{f.guidance}</p>
            {f.fix && <p style={{ margin: 0 }}><b>Change:</b> {f.fix}</p>}
          </div>
        ))}
      </div>

      <OutputBox tool={TOOL} label="Settings to apply (AD and Entra ID)" value={settings(p)} filename="password-policy.ps1" minRows={10} />
      <OutputBox tool={TOOL} label="Policy wording for your handbook" value={policyText(p)} filename="password-standard.txt" minRows={9} wrap />
      <p className="note">Based on NIST SP 800-63B-4 (final, 2025), NCSC password guidance and Microsoft’s password policy recommendations. Guidance, not a compliance certificate: check the requirements of any framework you’re audited against (for example PCI DSS). Guidance last checked {LAST_CHECKED}.<SourceLinks sources={SOURCES} /></p>
    </div>
  )
}
