'use client'
import { Check, Field, OutputBox, Segmented, ToolBar, useUrlState, type ToolProps } from './kit'
import { ADMIN_ROLES, DEFAULTS, LAST_CHECKED, buildPolicies, buildScript, parseCountries, rolloutPlan, type DeviceScope, type Licence } from './CaPlanner.logic'

const TOOL = 'conditional-access-planner'

export default function CaPlanner({ query }: ToolProps) {
  const [o, set, reset] = useUrlState(DEFAULTS, query)
  const licence = (['none', 'p1', 'p2'].includes(o.licence) ? o.licence : 'p1') as Licence
  const opts = { ...o, licence, device: (['off', 'admins', 'all'].includes(o.device) ? o.device : 'off') as DeviceScope }
  const policies = buildPolicies(opts)
  const countries = parseCountries(o.blockCountries)
  const json = JSON.stringify(policies.map((p) => p.body), null, 2)
  const script = policies.length ? buildScript(opts, policies) : ''

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset(DEFAULTS)} onClear={() => reset({ ...DEFAULTS, adminMfa: false, allUsersMfa: false, blockLegacy: false, guestsMfa: false, azureMgmtMfa: false, signInRisk: false, userRisk: false, adminSession: false })} share />

      <div className="field">
        <span className="field-label">Your Entra ID licence</span>
        <Segmented label="Licence" value={licence} onChange={(v) => set({ licence: v })} options={[
          { value: 'none', label: 'Free / none' },
          { value: 'p1', label: 'P1 (Business Premium, E3)' },
          { value: 'p2', label: 'P2 (E5)' },
        ]} />
      </div>

      {licence === 'none' ? (
        <div className="callout warning">
          <strong>Use Security defaults instead</strong>
          Conditional Access needs Entra ID P1 (included in Microsoft 365 Business Premium, E3 and E5). Without it, turn on <b>Security defaults</b> (Entra admin centre → Overview → Properties → Manage security defaults). It requires MFA for everyone and blocks legacy authentication, at no cost.
        </div>
      ) : (
        <>
          <div className="tool-grid">
            <div className="field">
              <span className="field-label">Identity</span>
              <Check label="Require MFA for admin roles" checked={o.adminMfa} onChange={(v) => set({ adminMfa: v })} hint={`${ADMIN_ROLES.length} built-in roles, from Global to Billing Administrator`} />
              {o.adminMfa && <Check label="…phishing-resistant MFA only" checked={o.adminPhishingResistant} onChange={(v) => set({ adminPhishingResistant: v })} hint="FIDO2 keys, passkeys or Windows Hello. Register them before enforcing" />}
              <Check label="Require MFA for all users" checked={o.allUsersMfa} onChange={(v) => set({ allUsersMfa: v })} />
              <Check label="Block legacy authentication" checked={o.blockLegacy} onChange={(v) => set({ blockLegacy: v })} />
              <Check label="Require MFA for guests" checked={o.guestsMfa} onChange={(v) => set({ guestsMfa: v })} />
              <Check label="Require MFA for Azure management" checked={o.azureMgmtMfa} onChange={(v) => set({ azureMgmtMfa: v })} hint="Azure portal, CLI and PowerShell" />
              <Check label="4-hour sessions for admins" checked={o.adminSession} onChange={(v) => set({ adminSession: v })} hint="No “stay signed in”" />
            </div>
            <div className="field">
              <span className="field-label">Devices and locations</span>
              <Segmented label="Require a managed device" value={opts.device} onChange={(v) => set({ device: v })} options={[
                { value: 'off', label: 'No device rule' }, { value: 'admins', label: 'Admins' }, { value: 'all', label: 'Everyone' },
              ]} />
              <small className="muted" style={{ display: 'block', margin: '4px 0 12px' }}>Compliant (Intune) or hybrid-joined Windows and Mac. Needs devices enrolled first.</small>
              <Field label="Block sign-ins from these countries" hint="Two-letter codes, e.g. RU, KP, IR. Leave empty to skip" error={countries.invalid.length ? `Not country codes: ${countries.invalid.join(', ')}` : null}>
                {(id) => <input id={id} className="mono" value={o.blockCountries} onChange={(e) => set({ blockCountries: e.target.value })} placeholder="RU, KP, IR" />}
              </Field>
              <span className="field-label" style={{ marginTop: 8 }}>Risk-based (P2)</span>
              <Check label="Sign-in risk → MFA" checked={licence === 'p2' && o.signInRisk} onChange={(v) => set({ signInRisk: v })} hint={licence === 'p2' ? 'Medium and high risk' : 'Needs Entra ID P2'} />
              <Check label="User risk → password change" checked={licence === 'p2' && o.userRisk} onChange={(v) => set({ userRisk: v })} hint={licence === 'p2' ? 'High risk' : 'Needs Entra ID P2'} />
            </div>
          </div>

          <div className="tool-grid">
            <Field label="Policy name prefix">{(id) => <input id={id} className="mono" value={o.prefix} maxLength={10} onChange={(e) => set({ prefix: e.target.value })} />}</Field>
            <Field label="Break-glass exclusion group" hint="Excluded from every policy so you can’t lock yourself out">{(id) => <input id={id} className="mono" value={o.breakGlassGroup} onChange={(e) => set({ breakGlassGroup: e.target.value })} />}</Field>
          </div>
          <Check label="Create policies switched on (not report-only)" checked={o.enable} onChange={(v) => set({ enable: v })} warn={o.enable} hint="Not recommended: report-only first shows who would be affected" />

          <h3 style={{ marginTop: 24 }}>{policies.length} {policies.length === 1 ? 'policy' : 'policies'}</h3>
          <div className="table-wrap">
            <table className="result">
              <thead><tr><th>Name</th><th>Why</th><th>Licence</th></tr></thead>
              <tbody>
                {policies.map((p) => (
                  <tr key={p.code}><td className="mono" style={{ fontSize: 13.5 }}>{String(p.body.displayName)}</td><td style={{ whiteSpace: 'normal', fontSize: 14 }}>{p.why}</td><td className="mono">{p.needs}</td></tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="callout tip">
            <strong>Roll-out plan</strong>
            <ol style={{ margin: '6px 0 0', paddingLeft: 20 }}>{rolloutPlan(opts).map((s) => <li key={s}>{s}</li>)}</ol>
          </div>

          <OutputBox tool={TOOL} label="PowerShell (Microsoft Graph)" value={script} filename="conditional-access-baseline.ps1" minRows={12} />
          <OutputBox tool={TOOL} label="Policy JSON (Graph API)" value={json} filename="conditional-access-policies.json" mime="application/json" minRows={8} />
        </>
      )}

      <p className="note">
        A starting baseline modelled on Microsoft’s recommended policies, not a complete design. Group IDs are filled in by the script; in the JSON they appear as {'{{placeholders}}'}. Role IDs and Graph schema checked against Microsoft Learn, {LAST_CHECKED}. Nothing you choose leaves your browser.
      </p>
    </div>
  )
}
