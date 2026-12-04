'use client'
import type { ReactNode } from 'react'
import { Check, Field, Segmented } from './kit'
import { APPS, CLIENT_APPS, GRANTS, GUEST_TYPES, INSIDER_RISK, PLATFORMS, RISK, ROLES, STRENGTHS, USER_ACTIONS, ADMIN_ROLE_IDS } from './CaPlanner.data'
import { explain, lint, type Settings, type Spec } from './CaPlanner.logic'

type Up = (fn: (s: Spec) => Spec) => void

/** A list of checkboxes bound to a string array. */
function Checks({ options, value, onChange, columns = 1 }: { options: Record<string, string>; value: string[]; onChange: (v: string[]) => void; columns?: number }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, gap: '0 16px' }} className="ca-checks">
      {Object.entries(options).map(([k, label]) => (
        <Check key={k} label={label} checked={value.includes(k)} onChange={(on) => onChange(on ? [...value, k] : value.filter((x) => x !== k))} />
      ))}
    </div>
  )
}

function Section({ title, summary, children, open }: { title: string; summary?: string; children: ReactNode; open?: boolean }) {
  return (
    <details className="ca-section" open={open}>
      <summary><span>{title}</span>{summary && <small className="muted">{summary}</small>}</summary>
      <div className="ca-section-body">{children}</div>
    </details>
  )
}

const Area = ({ label, value, onChange, placeholder, hint }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; hint?: ReactNode }) => (
  <Field label={label} hint={hint}>{(id) => <textarea id={id} className="mono" rows={2} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} spellCheck={false} />}</Field>
)

const roleOptions = Object.fromEntries(ROLES.map((r) => [r.id, r.name]))
const appOptions = Object.fromEntries(APPS.map((a) => [a.id, a.name]))
const n = (xs: unknown[]) => (xs.length ? `${xs.length} selected` : 'none')

export function PolicyEditor({ spec: s, set, locationNames, onChange, onSave, onCancel, isNew }: {
  spec: Spec; set: Settings; locationNames: string[]; onChange: (s: Spec) => void; onSave: () => void; onCancel: () => void; isNew: boolean
}) {
  const up: Up = (fn) => onChange(fn(s))
  const issues = lint(s, set, locationNames)
  const errors = issues.filter((i) => i.level === 'error')
  const u = s.users, t = s.target, g = s.grant, ss = s.session

  return (
    <div className="ca-editor">
      <div className="tool-grid">
        <Field label="Policy name" hint="The set’s prefix and number are added in front">
          {(id) => <input id={id} className="mono" value={s.name} onChange={(e) => up((x) => ({ ...x, name: e.target.value }))} />}
        </Field>
        <Field label="State">
          {(id) => (
            <select id={id} value={s.state} onChange={(e) => up((x) => ({ ...x, state: e.target.value as Spec['state'] }))}>
              <option value="">Same as the rest of the set</option>
              <option value="enabledForReportingButNotEnforced">Report-only</option>
              <option value="enabled">On</option>
              <option value="disabled">Off</option>
            </select>
          )}
        </Field>
      </div>

      <Section title="1. Who" summary={s.workload.on ? 'Service principals' : u.include === 'all' ? 'All users' : u.include === 'none' ? 'None' : 'Selected'} open>
        <Check label="Target workload identities (service principals) instead of users" checked={s.workload.on} onChange={(v) => up((x) => ({ ...x, workload: { ...x.workload, on: v } }))} hint="Needs Workload Identities Premium. These policies can only block" />
        {s.workload.on ? (
          <>
            <Segmented label="Service principals" value={s.workload.include} onChange={(v) => up((x) => ({ ...x, workload: { ...x.workload, include: v } }))} options={[{ value: 'all', label: 'All owned by my tenant' }, { value: 'select', label: 'Selected' }]} />
            {s.workload.include === 'select' && <Area label="Include (app IDs or names)" value={s.workload.includeSps} onChange={(v) => up((x) => ({ ...x, workload: { ...x.workload, includeSps: v } }))} placeholder="Payroll sync app" />}
            <Area label="Exclude (app IDs or names)" value={s.workload.excludeSps} onChange={(v) => up((x) => ({ ...x, workload: { ...x.workload, excludeSps: v } }))} />
          </>
        ) : (
          <>
            <Segmented label="Include" value={u.include} onChange={(v) => up((x) => ({ ...x, users: { ...x.users, include: v } }))} options={[{ value: 'all', label: 'All users' }, { value: 'select', label: 'Select users, groups, roles or guests' }, { value: 'none', label: 'None' }]} />
            {u.include === 'select' && (
              <div className="tool-grid">
                <Area label="Users" value={u.includeUsers} onChange={(v) => up((x) => ({ ...x, users: { ...x.users, includeUsers: v } }))} placeholder="jane@contoso.com" hint="UPNs or object IDs, one per line" />
                <Area label="Groups" value={u.includeGroups} onChange={(v) => up((x) => ({ ...x, users: { ...x.users, includeGroups: v } }))} placeholder="SG-Finance" hint="Display names or object IDs" />
                <div className="field span-2">
                  <span className="field-label">Directory roles <small className="muted">({n(u.includeRoles)})</small></span>
                  <button type="button" className="btn ghost sm" style={{ marginBottom: 8 }} onClick={() => up((x) => ({ ...x, users: { ...x.users, includeRoles: ADMIN_ROLE_IDS } }))}>Use Microsoft’s 14 admin roles</button>
                  <Checks options={roleOptions} value={u.includeRoles} onChange={(v) => up((x) => ({ ...x, users: { ...x.users, includeRoles: v } }))} columns={2} />
                </div>
                <div className="field span-2">
                  <span className="field-label">Guests and external users</span>
                  <Checks options={GUEST_TYPES} value={u.includeGuests} onChange={(v) => up((x) => ({ ...x, users: { ...x.users, includeGuests: v } }))} columns={2} />
                  {u.includeGuests.length > 0 && <Area label="Only from these tenants" value={u.includeGuestTenants} onChange={(v) => up((x) => ({ ...x, users: { ...x.users, includeGuestTenants: v } }))} hint="Tenant IDs. Leave empty for all external organisations" />}
                </div>
              </div>
            )}
            <span className="field-label" style={{ marginTop: 12, display: 'block' }}>Exclude</span>
            <Check label={`Break-glass group “${set.breakGlass || '(set one below)'}”`} checked={u.excludeBreakGlass} onChange={(v) => up((x) => ({ ...x, users: { ...x.users, excludeBreakGlass: v } }))} />
            <div className="tool-grid">
              <Area label="Users" value={u.excludeUsers} onChange={(v) => up((x) => ({ ...x, users: { ...x.users, excludeUsers: v } }))} placeholder="sync-account@contoso.com" />
              <Area label="Groups" value={u.excludeGroups} onChange={(v) => up((x) => ({ ...x, users: { ...x.users, excludeGroups: v } }))} placeholder="CA-Exclude-Pilot" />
            </div>
            <details className="ca-mini"><summary>Exclude roles ({n(u.excludeRoles)}) or guests ({n(u.excludeGuests)})</summary>
              <Checks options={roleOptions} value={u.excludeRoles} onChange={(v) => up((x) => ({ ...x, users: { ...x.users, excludeRoles: v } }))} columns={2} />
              <Checks options={GUEST_TYPES} value={u.excludeGuests} onChange={(v) => up((x) => ({ ...x, users: { ...x.users, excludeGuests: v } }))} columns={2} />
            </details>
          </>
        )}
      </Section>

      <Section title="2. What" summary={t.kind === 'actions' ? 'User action' : t.kind === 'context' ? `Auth context ${t.contexts}` : t.apps === 'select' ? `${t.includeApps.length + (t.otherApps ? 1 : 0)} apps` : t.apps}>
        <Segmented label="Target" value={t.kind} onChange={(v) => up((x) => ({ ...x, target: { ...x.target, kind: v } }))} options={[{ value: 'apps', label: 'Cloud apps' }, { value: 'actions', label: 'User action' }, { value: 'context', label: 'Authentication context' }]} />
        {t.kind === 'apps' && (
          <>
            <Field label="Include">
              {(id) => (
                <select id={id} value={t.apps} onChange={(e) => up((x) => ({ ...x, target: { ...x.target, apps: e.target.value as Spec['target']['apps'] } }))}>
                  <option value="all">All resources</option><option value="Office365">Office 365</option><option value="MicrosoftAdminPortals">Microsoft admin portals</option>
                  <option value="select">Select apps</option><option value="none">None</option>
                </select>
              )}
            </Field>
            {t.apps === 'select' && (
              <>
                <Checks options={appOptions} value={t.includeApps} onChange={(v) => up((x) => ({ ...x, target: { ...x.target, includeApps: v } }))} />
                <Area label="Other app IDs" value={t.otherApps} onChange={(v) => up((x) => ({ ...x, target: { ...x.target, otherApps: v } }))} hint="Application (client) IDs from Enterprise applications" />
              </>
            )}
            <details className="ca-mini"><summary>Exclude apps ({t.excludeApps.length + (t.otherExcludeApps ? 1 : 0)})</summary>
              <Checks options={{ Office365: 'Office 365', MicrosoftAdminPortals: 'Microsoft admin portals', ...appOptions }} value={t.excludeApps} onChange={(v) => up((x) => ({ ...x, target: { ...x.target, excludeApps: v } }))} />
              <Area label="Other app IDs" value={t.otherExcludeApps} onChange={(v) => up((x) => ({ ...x, target: { ...x.target, otherExcludeApps: v } }))} />
            </details>
          </>
        )}
        {t.kind === 'actions' && (
          <Field label="User action">{(id) => <select id={id} value={t.action} onChange={(e) => up((x) => ({ ...x, target: { ...x.target, action: e.target.value } }))}>{Object.entries(USER_ACTIONS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>}</Field>
        )}
        {t.kind === 'context' && (
          <Field label="Authentication contexts" hint="c1 to c99. Create and name them in Entra → Conditional Access → Authentication contexts, then tag SharePoint sites, sensitivity labels or PIM roles with them">
            {(id) => <input id={id} className="mono" value={t.contexts} onChange={(e) => up((x) => ({ ...x, target: { ...x.target, contexts: e.target.value } }))} placeholder="c1" />}
          </Field>
        )}
      </Section>

      <Section title="3. Conditions" summary={[s.userRisk.length && 'user risk', s.signInRisk.length && 'sign-in risk', s.platforms.include.length && 'platforms', s.locations.include !== 'any' && 'locations', s.clientApps.length && 'client apps', s.deviceFilter.mode && 'device filter', s.authFlows.length && 'auth flows'].filter(Boolean).join(', ') || 'none'}>
        <div className="tool-grid">
          <div className="field"><span className="field-label">User risk (P2)</span><Checks options={Object.fromEntries(RISK.map((r) => [r, r]))} value={s.userRisk} onChange={(v) => up((x) => ({ ...x, userRisk: v }))} columns={2} /></div>
          <div className="field"><span className="field-label">Sign-in risk (P2)</span><Checks options={Object.fromEntries(RISK.map((r) => [r, r]))} value={s.signInRisk} onChange={(v) => up((x) => ({ ...x, signInRisk: v }))} columns={2} /></div>
          {s.workload.on && <div className="field"><span className="field-label">Service principal risk</span><Checks options={Object.fromEntries(RISK.filter((r) => r !== 'none').map((r) => [r, r]))} value={s.spRisk} onChange={(v) => up((x) => ({ ...x, spRisk: v }))} columns={3} /></div>}
          <div className="field"><span className="field-label">Insider risk (Purview)</span><Checks options={Object.fromEntries(INSIDER_RISK.map((r) => [r, r]))} value={s.insiderRisk} onChange={(v) => up((x) => ({ ...x, insiderRisk: v }))} columns={3} /></div>
        </div>
        <div className="tool-grid">
          <div className="field"><span className="field-label">Device platforms: include</span><Checks options={PLATFORMS} value={s.platforms.include} onChange={(v) => up((x) => ({ ...x, platforms: { ...x.platforms, include: v } }))} columns={2} /></div>
          {s.platforms.include.includes('all') && <div className="field"><span className="field-label">…exclude</span><Checks options={Object.fromEntries(Object.entries(PLATFORMS).filter(([k]) => k !== 'all'))} value={s.platforms.exclude} onChange={(v) => up((x) => ({ ...x, platforms: { ...x.platforms, exclude: v } }))} columns={2} /></div>}
        </div>
        <div className="tool-grid">
          <Field label="Locations: include">
            {(id) => (
              <select id={id} value={s.locations.include} onChange={(e) => up((x) => ({ ...x, locations: { ...x.locations, include: e.target.value as Spec['locations']['include'] } }))}>
                <option value="any">Not configured (any location)</option><option value="All">Any location (use with exclusions)</option>
                <option value="AllTrusted">All trusted locations</option><option value="select">Selected named locations</option>
              </select>
            )}
          </Field>
          {s.locations.include === 'select' && <Area label="Named locations" value={s.locations.includeNames} onChange={(v) => up((x) => ({ ...x, locations: { ...x.locations, includeNames: v } }))} hint={locationNames.length ? `Defined here: ${locationNames.join(', ')}` : 'Names of locations in your tenant'} />}
        </div>
        <Check label="Exclude all trusted locations" checked={s.locations.excludeTrusted} onChange={(v) => up((x) => ({ ...x, locations: { ...x.locations, excludeTrusted: v } }))} />
        <Area label="Exclude named locations" value={s.locations.excludeNames} onChange={(v) => up((x) => ({ ...x, locations: { ...x.locations, excludeNames: v } }))} />
        <div className="tool-grid">
          <div className="field"><span className="field-label">Client apps <small className="muted">(none ticked = all)</small></span><Checks options={CLIENT_APPS} value={s.clientApps} onChange={(v) => up((x) => ({ ...x, clientApps: v }))} /></div>
          <div className="field"><span className="field-label">Authentication flows</span><Checks options={{ deviceCodeFlow: 'Device code flow', authenticationTransfer: 'Authentication transfer' }} value={s.authFlows} onChange={(v) => up((x) => ({ ...x, authFlows: v }))} /></div>
        </div>
        <div className="tool-grid">
          <Field label="Filter for devices">
            {(id) => (
              <select id={id} value={s.deviceFilter.mode} onChange={(e) => up((x) => ({ ...x, deviceFilter: { ...x.deviceFilter, mode: e.target.value as Spec['deviceFilter']['mode'] } }))}>
                <option value="">Off</option><option value="include">Include matching devices</option><option value="exclude">Exclude matching devices</option>
              </select>
            )}
          </Field>
          {s.deviceFilter.mode && <Area label="Rule" value={s.deviceFilter.rule} onChange={(v) => up((x) => ({ ...x, deviceFilter: { ...x.deviceFilter, rule: v } }))} placeholder={'device.isCompliant -ne True -and device.trustType -ne "ServerAD"'} hint="Properties: deviceId, displayName, manufacturer, model, operatingSystem, trustType, isCompliant, extensionAttribute1–15, physicalIds" />}
        </div>
      </Section>

      <Section title="4. Grant" summary={g.mode === 'block' ? 'Block' : g.mode === 'none' ? 'Not configured' : `${g.controls.length + (g.strength ? 1 : 0) + (g.terms ? 1 : 0)} requirement(s), ${g.operator === 'AND' ? 'all' : 'one'}`} open>
        <Segmented label="Grant" value={g.mode} onChange={(v) => up((x) => ({ ...x, grant: { ...x.grant, mode: v } }))} options={[{ value: 'grant', label: 'Grant access, requiring…' }, { value: 'block', label: 'Block access' }, { value: 'none', label: 'Not configured (session only)' }]} />
        {g.mode === 'grant' && (
          <>
            <Checks options={GRANTS} value={g.controls} onChange={(v) => up((x) => ({ ...x, grant: { ...x.grant, controls: v } }))} />
            <div className="tool-grid">
              <Field label="Authentication strength">
                {(id) => (
                  <select id={id} value={g.strength} onChange={(e) => up((x) => ({ ...x, grant: { ...x.grant, strength: e.target.value } }))}>
                    <option value="">None</option>
                    {Object.entries(STRENGTHS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    {g.strength && !(g.strength in STRENGTHS) && <option value={g.strength}>Custom ({g.strength.slice(0, 8)}…)</option>}
                  </select>
                )}
              </Field>
              <Area label="Terms of use" value={g.terms} onChange={(v) => up((x) => ({ ...x, grant: { ...x.grant, terms: v } }))} hint="Display names of terms you’ve created in Entra" />
            </div>
            <Segmented label="For multiple controls" value={g.operator} onChange={(v) => up((x) => ({ ...x, grant: { ...x.grant, operator: v } }))} options={[{ value: 'OR', label: 'Require one of them' }, { value: 'AND', label: 'Require all of them' }]} />
          </>
        )}
      </Section>

      <Section title="5. Session" summary={[ss.sif && 'sign-in frequency', ss.persistent && 'persistent browser', ss.appRestrictions && 'app restrictions', ss.mdca && 'Defender for Cloud Apps', ss.cae && 'CAE', ss.tokenProtection && 'token protection', ss.disableResilience && 'resilience off'].filter(Boolean).join(', ') || 'none'}>
        <div className="tool-grid">
          <Field label="Sign-in frequency">
            {(id) => (
              <select id={id} value={ss.sif} onChange={(e) => up((x) => ({ ...x, session: { ...x.session, sif: e.target.value as Spec['session']['sif'] } }))}>
                <option value="">Default (rolling 90 days)</option><option value="hours">Every N hours</option><option value="days">Every N days</option><option value="everyTime">Every time</option>
              </select>
            )}
          </Field>
          {(ss.sif === 'hours' || ss.sif === 'days') && <Field label={ss.sif === 'hours' ? 'Hours (1–23)' : 'Days (1–365)'}>{(id) => <input id={id} className="mono" inputMode="numeric" value={ss.sifValue} onChange={(e) => up((x) => ({ ...x, session: { ...x.session, sifValue: e.target.value } }))} />}</Field>}
          {ss.sif && <Field label="Re-authenticate">{(id) => <select id={id} value={ss.sifAuth} onChange={(e) => up((x) => ({ ...x, session: { ...x.session, sifAuth: e.target.value as Spec['session']['sifAuth'] } }))}><option value="primaryAndSecondaryAuthentication">Password and MFA</option><option value="secondaryAuthentication">MFA only</option></select>}</Field>}
          <Field label="Persistent browser session">{(id) => <select id={id} value={ss.persistent} onChange={(e) => up((x) => ({ ...x, session: { ...x.session, persistent: e.target.value as Spec['session']['persistent'] } }))}><option value="">Not configured</option><option value="never">Never persistent</option><option value="always">Always persistent</option></select>}</Field>
          <Field label="Defender for Cloud Apps">{(id) => <select id={id} value={ss.mdca} onChange={(e) => up((x) => ({ ...x, session: { ...x.session, mdca: e.target.value as Spec['session']['mdca'] } }))}><option value="">Off</option><option value="monitorOnly">Monitor only</option><option value="blockDownloads">Block downloads</option><option value="mcasConfigured">Use a custom policy</option></select>}</Field>
          <Field label="Continuous access evaluation" hint="Beta API">{(id) => <select id={id} value={ss.cae} onChange={(e) => up((x) => ({ ...x, session: { ...x.session, cae: e.target.value as Spec['session']['cae'] } }))}><option value="">Default</option><option value="strictLocation">Strictly enforce location policies</option><option value="disabled">Disable</option></select>}</Field>
        </div>
        <Check label="App-enforced restrictions (Exchange and SharePoint)" checked={ss.appRestrictions} onChange={(v) => up((x) => ({ ...x, session: { ...x.session, appRestrictions: v } }))} />
        <Check label="Require token protection for sign-in sessions" checked={ss.tokenProtection} onChange={(v) => up((x) => ({ ...x, session: { ...x.session, tokenProtection: v } }))} hint="Windows desktop apps; beta API" />
        <Check label="Disable resilience defaults" checked={ss.disableResilience} onChange={(v) => up((x) => ({ ...x, session: { ...x.session, disableResilience: v } }))} hint="Block rather than extend sessions during an Entra outage" />
      </Section>

      <div className="callout info">
        <strong>What this policy does</strong>
        <ul style={{ margin: '6px 0 0', paddingLeft: 20 }}>{explain(s, set.breakGlass).map((l) => <li key={l}>{l}</li>)}</ul>
      </div>
      {issues.length > 0 && (
        <div className={`callout ${errors.length ? 'warning' : 'tip'}`}>
          <strong>{errors.length ? `${errors.length} problem${errors.length > 1 ? 's' : ''} to fix` : 'Checks'}</strong>
          <ul style={{ margin: '6px 0 0', paddingLeft: 20 }}>{issues.map((i) => <li key={i.msg}><b>{i.level === 'error' ? 'Fix: ' : i.level === 'warn' ? 'Warning: ' : 'Note: '}</b>{i.msg}</li>)}</ul>
        </div>
      )}
      <div className="pill-row">
        <button type="button" className="btn primary sm" onClick={onSave}>{isNew ? 'Add to the set' : 'Save changes'}</button>
        <button type="button" className="btn ghost sm" onClick={onCancel}>Cancel</button>
      </div>
    </div>
  )
}
