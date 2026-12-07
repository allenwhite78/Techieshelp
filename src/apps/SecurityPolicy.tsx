'use client'
import { useState, type ReactNode } from 'react'
import { Check, Field, OutputBox, Segmented, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { BYOD_LABEL, CE, DEFAULT_INCLUDED, PLATFORM_LABEL, POLICIES, SAMPLE, SECTOR_LABEL, type Byod, type MfaMethod, type Media, type Platform, type Profile, type Remote, type RemoteAccess, type Scheme, type Sector } from './SecurityPolicy.data'
import { active, ceCoverage, checks, clauseRef, isoCoverage, mappingCsv, renderPack, renderPolicy, soaMarkdown, type Pack } from './SecurityPolicy.logic'

const TOOL = 'security-policy-generator'
const START: Pack = { profile: SAMPLE, included: DEFAULT_INCLUDED, excluded: [], extra: {} }
type Out = 'policy' | 'pack' | 'csv' | 'soa'

export default function SecurityPolicy(_: ToolProps) {
  // Your organisation's security set-up stays in this browser only.
  const [pack, setPack, clear] = useLocalDraft<Pack>('security-policy', START)
  const [selected, setSelected] = useState('auth')
  const [out, setOut] = useState<Out>('policy')
  const [refs, setRefs] = useState(true)
  const p = pack.profile
  const set = (x: Partial<Profile>) => setPack((s) => ({ ...s, profile: { ...s.profile, ...x } }))
  const findings = checks(pack)
  const ce = ceCoverage(pack)
  const iso = isoCoverage(pack)
  const policy = POLICIES.find((x) => x.id === selected) ?? POLICIES[0]
  const fails = findings.filter((f) => f.level === 'fail')

  const text = (k: keyof Profile, label: string, hint?: string) => <Field label={label} hint={hint}>{(id) => <input id={id} value={String(p[k])} onChange={(e) => set({ [k]: e.target.value } as Partial<Profile>)} />}</Field>
  const num = (k: keyof Profile, label: string, hint?: string, min = 0) => <Field label={label} hint={hint}>{(id) => <input id={id} type="number" min={min} value={Number(p[k])} onChange={(e) => set({ [k]: Number(e.target.value) || 0 } as Partial<Profile>)} />}</Field>
  const sel = <T extends string>(k: keyof Profile, label: string, opts: Record<T, string>, hint?: string) => <Field label={label} hint={hint}>{(id) => <select id={id} value={String(p[k])} onChange={(e) => set({ [k]: e.target.value } as Partial<Profile>)}>{(Object.keys(opts) as T[]).map((o) => <option key={o} value={o}>{opts[o]}</option>)}</select>}</Field>
  const chk = (k: keyof Profile, label: string, hint?: string) => <Check label={label} hint={hint} checked={Boolean(p[k])} onChange={(v) => set({ [k]: v } as Partial<Profile>)} />
  const section = (title: string, summary: string, children: ReactNode, open = false) => (
    <details className="ca-section" open={open}>
      <summary><span>{title}</span><small className="muted">{summary}</small></summary>
      <div className="ca-section-body">{children}</div>
    </details>
  )

  const toggleClause = (id: string, on: boolean) => setPack((s) => ({ ...s, excluded: on ? s.excluded.filter((x) => x !== id) : [...s.excluded, id] }))
  const togglePolicy = (id: string, on: boolean) => setPack((s) => ({ ...s, included: on ? POLICIES.map((x) => x.id).filter((x) => x === id || s.included.includes(x)) : s.included.filter((x) => x !== id) }))

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setPack(START)} onClear={() => { clear(); setPack({ ...START, profile: { ...SAMPLE, org: '', contact: '' } }) }} />

      {section('Organisation', `${p.org || 'Not set'} · ${SECTOR_LABEL[p.sector]}`, <>
        <div className="tool-grid">
          {text('org', 'Organisation name')}
          {sel<Sector>('sector', 'Sector', SECTOR_LABEL)}
          {sel<Platform>('platform', 'Main platform', PLATFORM_LABEL)}
          {text('owner', 'Policy owner (role)')}
          {text('approver', 'Approved by')}
          {text('contact', 'Security contact email')}
          {text('serviceDesk', 'How to contact IT', 'e.g. the IT service desk on 0123 456 789')}
          <Field label="Effective from">{(id) => <input id={id} type="date" value={p.effective} onChange={(e) => set({ effective: e.target.value })} />}</Field>
          {text('version', 'Version')}
          {num('reviewMonths', 'Review every (months)', undefined, 1)}
        </div>
        {chk('ukGdpr', 'We process personal data under UK GDPR', 'Adds ICO breach reporting and data protection clauses')}
      </>, true)}

      {section('Sign-in and accounts', `MFA ${p.mfa === 'all' ? 'for everyone' : p.mfa === 'none' ? 'off' : 'partial'} · ${p.pwMin}+ characters`, <>
        <Segmented label="Multi-factor authentication" value={p.mfa} onChange={(v) => set({ mfa: v })} options={[{ value: 'all', label: 'Everyone, everywhere' }, { value: 'remote-admin', label: 'Admins and remote only' }, { value: 'none', label: 'Not enforced' }]} />
        <div className="tool-grid">
          {sel<MfaMethod>('mfaMethod', 'MFA method', { 'phishing-resistant': 'Passkeys / FIDO2 / Windows Hello', app: 'Authenticator app (number matching)', sms: 'Text message codes' })}
          {num('pwMin', 'Minimum password length', 'Cyber Essentials: 8 with MFA, 12 without', 1)}
          {num('lockout', 'Lock or throttle after (failed attempts)', 'Cyber Essentials: no more than 10; 0 = none')}
          {num('expiryDays', 'Force password change every (days)', '0 = only when compromised (recommended)')}
          {num('pinMin', 'Minimum device PIN length', 'Cyber Essentials: at least 6', 1)}
        </div>
        {chk('blocklist', 'Block common and breached passwords')}
        {chk('passwordManager', 'Provide an approved password manager')}
        {chk('adminSeparate', 'Separate administrator accounts', 'Not used for email or browsing; a Cyber Essentials requirement')}
        <div className="tool-grid">
          {num('leaverHours', 'Disable leavers within (hours)')}
          {num('reviewAccessMonths', 'Review access every (months)', undefined, 1)}
        </div>
      </>)}

      {section('Devices and remote working', `${BYOD_LABEL[p.byod].split(':')[0]} · ${p.remote}`, <>
        <Field label="Personal devices (BYOD)">{(id) => <select id={id} value={p.byod} onChange={(e) => set({ byod: e.target.value as Byod })}>{(Object.keys(BYOD_LABEL) as Byod[]).map((b) => <option key={b} value={b}>{BYOD_LABEL[b]}</option>)}</select>}</Field>
        <div className="tool-grid">
          {num('screenLockMins', 'Screen lock after (minutes)', undefined, 1)}
          {sel<Media>('media', 'USB and removable media', { blocked: 'Blocked', encrypted: 'Encrypted company devices only', allowed: 'Allowed' })}
          {sel<Remote>('remote', 'Working pattern', { office: 'Mostly office-based', hybrid: 'Hybrid', remote: 'Fully remote' })}
          {sel<RemoteAccess>('remoteAccess', 'Remote access', { cloud: 'Cloud services directly (no VPN)', vpn: 'VPN', ztna: 'Zero-trust access service' })}
        </div>
        {chk('encryption', 'Encrypt device storage')}
        {chk('travelApproval', 'Working abroad needs approval')}
      </>)}

      {section('Operations', `Patches in ${p.patchDays} days · ${p.backupFreq} backups`, <>
        <div className="tool-grid">
          {num('patchDays', 'Critical and high updates within (days)', 'Cyber Essentials: 14 days', 1)}
          {num('otherPatchDays', 'Other updates within (days)', undefined, 1)}
          {sel<Profile['backupFreq']>('backupFreq', 'Back up', { hourly: 'Hourly', daily: 'Daily', weekly: 'Weekly' })}
          {num('backupRetentionDays', 'Keep backups for (days)', undefined, 1)}
          {num('restoreTestMonths', 'Test restores every (months)', undefined, 1)}
          {num('logDays', 'Keep security logs for (days)', undefined, 1)}
        </div>
        {chk('immutable', 'Keep an offline or immutable backup copy')}
        {chk('edr', 'Endpoint detection and response (EDR) on every device')}
        {chk('allowList', 'Application allow-listing')}
      </>)}

      {section('People and data', `${p.scheme === 'gov' ? 'Government classifications' : `${p.scheme === 'four' ? 4 : 3} classification levels`} · training every ${p.trainingMonths} months`, <>
        <div className="tool-grid">
          {sel<Scheme>('scheme', 'Classification scheme', { four: 'Public / Internal / Confidential / Strictly Confidential', three: 'Public / Internal / Confidential', gov: 'OFFICIAL / OFFICIAL-SENSITIVE' })}
          {num('trainingMonths', 'Refresher training every (months)', undefined, 1)}
        </div>
        {chk('phishingSims', 'Run phishing simulations')}
        {chk('aiApprovedOnly', 'Only approved AI tools may be used for work')}
        <Check label="Block automatic forwarding of email to external addresses" checked={!p.externalForwarding} onChange={(v) => set({ externalForwarding: !v })} />
        {chk('supplierReview', 'Security-assess suppliers before contract')}
      </>)}

      <div className="stat-row">
        {ce.map((c) => (
          <div key={c.control} className="stat" title={c.clauses.join('\n')}>
            <span className="stat-label">CE: {c.name}</span>
            <span className="stat-value" style={{ fontSize: 16, color: c.status === 'met' ? 'var(--lime)' : c.status === 'at-risk' ? 'var(--rose)' : 'var(--amber)' }}>{c.status === 'met' ? '✓ Covered' : c.status === 'at-risk' ? '✕ Fails' : '– Not covered'}</span>
          </div>
        ))}
        <div className="stat"><span className="stat-label">ISO 27001 Annex A</span><span className="stat-value mono">{iso.covered.length} controls</span></div>
      </div>

      {findings.length > 0 && (
        <div className={`callout ${fails.length ? 'warning' : 'tip'}`}>
          <strong>{fails.length ? `${fails.length} Cyber Essentials problem${fails.length > 1 ? 's' : ''}` : 'No Cyber Essentials problems'}{findings.length - fails.length ? ` · ${findings.length - fails.length} suggestion${findings.length - fails.length > 1 ? 's' : ''}` : ''}</strong>
          <ul style={{ margin: '6px 0 0', paddingLeft: 20 }}>
            {findings.map((f) => <li key={f.msg}><span className="kind" style={{ color: f.level === 'fail' ? 'var(--rose)' : f.level === 'warn' ? 'var(--amber)' : 'var(--muted)' }}>{f.level === 'fail' ? 'Fix' : f.level === 'warn' ? 'Check' : 'Note'}</span> <strong>{f.area}:</strong> {f.msg}</li>)}
          </ul>
        </div>
      )}

      <h3>Policies</h3>
      <div className="sp-layout">
        <ul className="sp-list" aria-label="Policies in the pack">
          {POLICIES.map((pol, i) => {
            const n = pol.sections.reduce((t, s) => t + s.clauses.filter((cl) => active(cl, pack)).length, 0)
            return (
              <li key={pol.id} className={pol.id === selected ? 'on' : undefined}>
                <input type="checkbox" aria-label={`Include ${pol.title}`} checked={pack.included.includes(pol.id)} onChange={(e) => togglePolicy(pol.id, e.target.checked)} />
                <button type="button" onClick={() => setSelected(pol.id)} aria-current={pol.id === selected}>{i + 1}. {pol.title} <small className="muted">{n}</small></button>
              </li>
            )
          })}
        </ul>
        <div className="sp-clauses">
          <p className="muted" style={{ marginTop: 0 }}>{policy.purpose(p)}</p>
          {policy.sections.map((sec) => (
            <div key={sec.title}>
              <h4 style={{ margin: '12px 0 4px' }}>{sec.title}</h4>
              {sec.clauses.map((cl) => {
                const condOff = cl.when && !cl.when(p)
                return (
                  <label key={cl.id} className={`sp-clause${condOff ? ' dim' : ''}`}>
                    <input type="checkbox" checked={!pack.excluded.includes(cl.id) && !condOff} disabled={condOff} onChange={(e) => toggleClause(cl.id, e.target.checked)} />
                    <span>
                      {active(cl, pack) && <span className="mono muted">{clauseRef(policy, cl, pack)} </span>}
                      {cl.text(p)}
                      <small className="muted"> {cl.iso.map((x) => `A.${x}`).join(' · ')}{cl.ce?.length ? ` · CE: ${cl.ce.map((k) => CE[k]).join(', ')}` : ''}{condOff ? ' · off because of your settings' : ''}</small>
                    </span>
                  </label>
                )
              })}
            </div>
          ))}
          <Field label="Additional requirements for this policy" hint="Markdown; added as a final section">{(id) => <textarea id={id} rows={3} style={{ minHeight: 0 }} value={pack.extra[policy.id] ?? ''} onChange={(e) => setPack((s) => ({ ...s, extra: { ...s.extra, [policy.id]: e.target.value } }))} />}</Field>
        </div>
      </div>

      <Segmented label="Output" value={out} onChange={setOut} options={[{ value: 'policy', label: 'This policy' }, { value: 'pack', label: 'Whole pack' }, { value: 'soa', label: 'Annex A coverage' }, { value: 'csv', label: 'Control mapping (CSV)' }]} />
      {(out === 'policy' || out === 'pack') && <Check label="Show ISO 27001 and Cyber Essentials references after each clause" checked={refs} onChange={setRefs} />}
      <OutputBox
        tool={TOOL}
        label={out === 'csv' ? 'CSV' : 'Markdown'}
        value={out === 'policy' ? renderPolicy(policy, pack, { refs }) : out === 'pack' ? renderPack(pack, { refs }) : out === 'soa' ? soaMarkdown(pack) : mappingCsv(pack)}
        filename={out === 'policy' ? `${policy.id}-policy.md` : out === 'pack' ? 'security-policy-pack.md' : out === 'soa' ? 'annex-a-coverage.md' : 'policy-control-mapping.csv'}
        mime={out === 'csv' ? 'text/csv' : 'text/markdown'}
        minRows={16}
      />
      <p className="note">
        A starting point written in plain English, not legal advice: adapt it to how you actually work, and make sure the technical controls match what the policies say. Cyber Essentials checks follow the NCSC requirements for IT infrastructure v3.2 (2025); ISO references are to ISO/IEC 27001:2022 Annex A. Last checked December 2026.
        Your settings are saved in this browser only.
      </p>
    </div>
  )
}
