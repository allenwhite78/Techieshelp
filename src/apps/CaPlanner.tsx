'use client'
import { useMemo, useState } from 'react'
import { Check, Field, OutputBox, Segmented, ToolBar, useUrlState, type ToolProps, SourceLinks } from './kit'
import { SOURCES } from './CaPlanner.logic'
import { useLocalDraft } from './kit/local'
import { PolicyEditor } from './CaPlanner.editor'
import {
  DEFAULT_SETTINGS, DEFAULT_TEMPLATES, EXPORT_SCRIPT, LAST_CHECKED, NEED_LABEL, TEMPLATES, TEMPLATE_GROUPS, autoLocations, buildScript, buildSet, decompile,
  emptyLocation, emptySpec, licenceAllows, locationIssues, parseCountries, parseImport, rolloutPlan,
  type Licence, type NamedLocation, type PolicyState, type Settings, type Spec,
} from './CaPlanner.logic'

const TOOL = 'conditional-access-planner'
const URL_DEFAULTS = { ...DEFAULT_SETTINGS, t: DEFAULT_TEMPLATES.join(',') }
type Draft = { locations: NamedLocation[]; custom: Spec[] }

export default function CaPlanner({ query }: ToolProps) {
  // Settings and template choices go in the share link; custom policies and locations (names, IPs) stay in this browser.
  const [o, set, reset] = useUrlState(URL_DEFAULTS, query, '2')
  const [draft, setDraft, clearDraft] = useLocalDraft<Draft>('ca-planner', { locations: [], custom: [] })
  const [editing, setEditing] = useState<{ index: number; spec: Spec } | null>(null)
  const [importText, setImportText] = useState('')
  const [importMsg, setImportMsg] = useState<string | null>(null)

  const settings: Settings = useMemo(() => ({
    ...o,
    licence: (['none', 'p1', 'p2'].includes(o.licence) ? o.licence : 'p1') as Licence,
    state: (['enabled', 'disabled', 'enabledForReportingButNotEnforced'].includes(o.state) ? o.state : 'enabledForReportingButNotEnforced') as PolicyState,
  }), [o])
  const selected = useMemo(() => o.t.split(',').filter(Boolean), [o.t])
  const toggle = (k: string, on: boolean) => set({ t: (on ? [...selected, k] : selected.filter((x) => x !== k)).join(',') })
  const allLocations = useMemo(() => [...draft.locations, ...autoLocations(settings, selected)], [draft.locations, settings, selected])
  const built = useMemo(() => buildSet(settings, selected, draft.custom, allLocations), [settings, selected, draft.custom, allLocations])
  const script = built.length ? buildScript(settings, built, allLocations) : ''
  const json = JSON.stringify(built.map((b) => b.body), null, 2)
  const errorCount = built.reduce((n, b) => n + b.issues.filter((i) => i.level === 'error').length, 0)
  const block = parseCountries(o.blockCountries), allow = parseCountries(o.allowCountries)
  const locationNames = allLocations.map((l) => l.name)

  const setLoc = (i: number, patch: Partial<NamedLocation>) => setDraft((d) => ({ ...d, locations: d.locations.map((l, j) => (j === i ? { ...l, ...patch } : l)) }))
  const saveEdit = () => {
    if (!editing) return
    setDraft((d) => ({ ...d, custom: editing.index < 0 ? [...d.custom, editing.spec] : d.custom.map((s, j) => (j === editing.index ? editing.spec : s)) }))
    setEditing(null)
  }
  const customise = (key: string) => {
    const t = TEMPLATES.find((x) => x.key === key)!
    toggle(key, false)
    setEditing({ index: -1, spec: t.build(settings) })
  }
  const doImport = () => {
    try {
      const bodies = parseImport(importText)
      const results = bodies.map((b) => decompile(b, settings.breakGlass))
      setDraft((d) => ({ ...d, custom: [...d.custom, ...results.map((r) => r.spec)] }))
      const ignored = [...new Set(results.flatMap((r) => r.ignored))]
      setImportMsg(`Imported ${bodies.length} ${bodies.length === 1 ? 'policy' : 'policies'} as custom policies.${ignored.length ? ` Not carried over: ${ignored.join('; ')}.` : ''} IDs from your tenant are kept as they are.`)
      setImportText('')
    } catch (e) {
      setImportMsg(`Couldn’t import: ${e instanceof Error ? e.message : 'not valid JSON'}`)
    }
  }

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset(URL_DEFAULTS)} onClear={() => { reset({ ...URL_DEFAULTS, t: '' }); clearDraft(); setEditing(null) }} share />

      <div className="field">
        <span className="field-label">Your Entra ID licence</span>
        <Segmented label="Licence" value={settings.licence} onChange={(v) => set({ licence: v })} options={[
          { value: 'none', label: 'Free / none' }, { value: 'p1', label: 'P1 (Business Premium, E3)' }, { value: 'p2', label: 'P2 (E5)' },
        ]} />
      </div>

      {settings.licence === 'none' ? (
        <div className="callout warning">
          <strong>Use Security defaults instead</strong>
          Conditional Access needs Entra ID P1 (included in Microsoft 365 Business Premium, E3 and E5). Without it, turn on <b>Security defaults</b> (Entra admin centre → Overview → Properties → Manage security defaults). It requires MFA for everyone and blocks legacy authentication, at no cost.
        </div>
      ) : (
        <>
          <div className="pill-row">
            <Check label="Intune" checked={o.intune} onChange={(v) => set({ intune: v })} />
            <Check label="Workload Identities Premium" checked={o.wid} onChange={(v) => set({ wid: v })} />
            <Check label="Defender for Cloud Apps" checked={o.mdca} onChange={(v) => set({ mdca: v })} />
            <Check label="Purview Insider Risk" checked={o.irm} onChange={(v) => set({ irm: v })} />
          </div>

          <h3 style={{ marginTop: 20 }}>Templates <small className="muted">({TEMPLATES.length}, based on Microsoft’s recommended policies)</small></h3>
          {TEMPLATE_GROUPS.map((group) => (
            <details key={group} className="ca-section" open={group === 'Protect admins' || group === 'Secure foundation'}>
              <summary><span>{group}</span><small className="muted">{TEMPLATES.filter((t) => t.group === group && selected.includes(t.key) && licenceAllows(t.needs, settings)).length} of {TEMPLATES.filter((t) => t.group === group).length} chosen</small></summary>
              <div className="ca-section-body">
                {TEMPLATES.filter((t) => t.group === group).map((t) => {
                  const ok = licenceAllows(t.needs, settings)
                  const extra = t.needs.filter((n) => n !== 'P1')
                  return (
                    <div key={t.key} className="ca-template" style={{ opacity: ok ? 1 : 0.55 }}>
                      <Check label={<>{t.title}{extra.length > 0 && <span className="chip" style={{ marginLeft: 8, padding: '1px 8px' }}>{extra.map((n) => NEED_LABEL[n]).join(' + ')}</span>}</>}
                        checked={ok && selected.includes(t.key)} onChange={(v) => ok && toggle(t.key, v)} hint={ok ? t.why : `Needs ${t.needs.filter((n) => !licenceAllows([n], settings)).map((n) => NEED_LABEL[n]).join(' and ')}: tick it above to use this template.`} />
                      {ok && <button type="button" className="btn ghost sm ca-customise" onClick={() => customise(t.key)}>Customise</button>}
                      {t.key === 'block-countries' && ok && selected.includes(t.key) && (
                        <Field label="Countries to block" hint="Two-letter codes, e.g. RU, KP, IR" error={block.invalid.length ? `Not country codes: ${block.invalid.join(', ')}` : !block.codes.length ? 'Add at least one country' : null}>
                          {(id) => <input id={id} className="mono" value={o.blockCountries} onChange={(e) => set({ blockCountries: e.target.value })} placeholder="RU, KP, IR" />}
                        </Field>
                      )}
                      {t.key === 'allow-countries' && ok && selected.includes(t.key) && (
                        <Field label="Countries to allow" hint="Everywhere else is blocked, except trusted named locations" error={allow.invalid.length ? `Not country codes: ${allow.invalid.join(', ')}` : !allow.codes.length ? 'Add at least one country' : null}>
                          {(id) => <input id={id} className="mono" value={o.allowCountries} onChange={(e) => set({ allowCountries: e.target.value })} placeholder="GB, IE" />}
                        </Field>
                      )}
                    </div>
                  )
                })}
              </div>
            </details>
          ))}

          <h3 style={{ marginTop: 24 }}>Named locations</h3>
          <p className="muted" style={{ marginTop: -6 }}>Office and VPN IP ranges (mark them trusted) and country lists. Policies refer to them by name; the script creates any that don’t exist.</p>
          {draft.locations.map((l, i) => {
            const issues = locationIssues(l)
            return (
              <div key={i} className="ca-card">
                <div className="tool-grid">
                  <Field label="Name">{(id) => <input id={id} value={l.name} onChange={(e) => setLoc(i, { name: e.target.value })} />}</Field>
                  <Field label="Type">{(id) => <select id={id} value={l.kind} onChange={(e) => setLoc(i, { kind: e.target.value as NamedLocation['kind'] })}><option value="ip">IP ranges</option><option value="country">Countries</option></select>}</Field>
                </div>
                {l.kind === 'ip' ? (
                  <>
                    <Field label="IP ranges (CIDR)" hint="Public IPv4 or IPv6, one per line">{(id) => <textarea id={id} className="mono" rows={2} value={l.ranges} onChange={(e) => setLoc(i, { ranges: e.target.value })} placeholder="203.0.113.10/32" />}</Field>
                    <Check label="Mark as trusted location" checked={l.trusted} onChange={(v) => setLoc(i, { trusted: v })} hint="Trusted locations count for “All trusted locations” and lower sign-in risk" />
                  </>
                ) : (
                  <>
                    <Field label="Countries">{(id) => <input id={id} className="mono" value={l.countries} onChange={(e) => setLoc(i, { countries: e.target.value })} placeholder="GB, IE" />}</Field>
                    <Check label="Include unknown countries / regions" checked={l.unknown} onChange={(v) => setLoc(i, { unknown: v })} />
                    <Check label="Use GPS from Microsoft Authenticator instead of IP" checked={l.gps} onChange={(v) => setLoc(i, { gps: v })} />
                  </>
                )}
                {issues.length > 0 && <p className="err" style={{ margin: '4px 0' }}>{issues.join(' ')}</p>}
                <button type="button" className="btn ghost sm" onClick={() => setDraft((d) => ({ ...d, locations: d.locations.filter((_, j) => j !== i) }))}>Remove location</button>
              </div>
            )
          })}
          <button type="button" className="btn ghost sm" onClick={() => setDraft((d) => ({ ...d, locations: [...d.locations, emptyLocation()] }))}>+ Add named location</button>

          <h3 style={{ marginTop: 24 }}>Custom policies</h3>
          <p className="muted" style={{ marginTop: -6 }}>Build any policy, customise a template, or import existing ones. Kept in this browser only.</p>
          {draft.custom.map((s, i) => (
            <div key={i} className="ca-card ca-row">
              <div style={{ minWidth: 0 }}><b className="mono" style={{ fontSize: 14 }}>{s.name}</b></div>
              <div className="pill-row" style={{ margin: 0 }}>
                <button type="button" className="btn ghost sm" onClick={() => setEditing({ index: i, spec: structuredClone(s) })}>Edit</button>
                <button type="button" className="btn ghost sm" onClick={() => setDraft((d) => ({ ...d, custom: [...d.custom, { ...structuredClone(s), name: `${s.name}-Copy` }] }))}>Duplicate</button>
                <button type="button" className="btn ghost sm" onClick={() => setDraft((d) => ({ ...d, custom: d.custom.filter((_, j) => j !== i) }))}>Delete</button>
              </div>
            </div>
          ))}
          {!editing && (
            <div className="pill-row">
              <button type="button" className="btn primary sm" onClick={() => setEditing({ index: -1, spec: emptySpec() })}>+ New policy</button>
            </div>
          )}
          {editing && (
            <div className="ca-card">
              <h4 style={{ margin: '0 0 12px' }}>{editing.index < 0 ? 'New policy' : 'Edit policy'}</h4>
              <PolicyEditor spec={editing.spec} set={settings} locationNames={locationNames} isNew={editing.index < 0}
                onChange={(spec) => setEditing({ ...editing, spec })} onSave={saveEdit} onCancel={() => setEditing(null)} />
            </div>
          )}

          <details className="ca-section">
            <summary><span>Import existing policies (JSON)</span><small className="muted">Explain, fix or reuse what you already have</small></summary>
            <div className="ca-section-body">
              <p className="muted">Paste one policy, an array, or a Graph export. Every imported policy is explained and checked below. To export yours, run:</p>
              <OutputBox tool={TOOL} label="Export script" value={EXPORT_SCRIPT} filename="export-conditional-access.ps1" minRows={5} />
              <Field label="Policy JSON">{(id) => <textarea id={id} className="mono" rows={6} value={importText} onChange={(e) => setImportText(e.target.value)} placeholder='{ "displayName": "…", "conditions": { … }, "grantControls": { … } }' spellCheck={false} />}</Field>
              <button type="button" className="btn primary sm" disabled={!importText.trim()} onClick={doImport}>Import</button>
              {importMsg && <p className={importMsg.startsWith('Couldn') ? 'err' : 'muted'} style={{ marginTop: 8 }}>{importMsg}</p>}
            </div>
          </details>

          <h3 style={{ marginTop: 24 }}>Settings for the set</h3>
          <div className="tool-grid">
            <Field label="Policy name prefix" hint="Numbered in order: CA001, CA002…">{(id) => <input id={id} className="mono" value={o.prefix} maxLength={10} onChange={(e) => set({ prefix: e.target.value })} />}</Field>
            <Field label="Break-glass exclusion group" hint="Excluded from every policy so you can’t lock yourself out">{(id) => <input id={id} className="mono" value={o.breakGlass} onChange={(e) => set({ breakGlass: e.target.value })} />}</Field>
          </div>
          <Segmented label="Create policies as" value={settings.state} onChange={(v) => set({ state: v })} options={[
            { value: 'enabledForReportingButNotEnforced', label: 'Report-only (recommended)' }, { value: 'disabled', label: 'Off' }, { value: 'enabled', label: 'On' },
          ]} />
          {settings.state === 'enabled' && <p className="err">Switched on straight away. Make sure your break-glass group has members before running the script.</p>}

          <h3 style={{ marginTop: 24 }}>{built.length} {built.length === 1 ? 'policy' : 'policies'}{errorCount > 0 && <span className="err" style={{ fontSize: 15, marginLeft: 10 }}>{errorCount} problem{errorCount > 1 ? 's' : ''} to fix</span>}</h3>
          <div className="ca-results">
            {built.map((b) => {
              const errs = b.issues.filter((i) => i.level === 'error'), warns = b.issues.filter((i) => i.level === 'warn')
              return (
                <details key={b.code + b.spec.name} className="ca-section">
                  <summary>
                    <span className="mono" style={{ fontSize: 13.5, overflowWrap: 'anywhere' }}>{b.spec.name}</span>
                    <small className={errs.length ? 'err' : 'muted'}>{errs.length ? `${errs.length} to fix` : warns.length ? `${warns.length} warning${warns.length > 1 ? 's' : ''}` : b.needs.filter((n) => n !== 'P1').map((n) => NEED_LABEL[n]).join(', ') || 'P1'}</small>
                  </summary>
                  <div className="ca-section-body">
                    <ul style={{ margin: 0, paddingLeft: 20 }}>{b.explain.map((l) => <li key={l}>{l}</li>)}</ul>
                    {b.issues.length > 0 && <ul style={{ margin: '8px 0 0', paddingLeft: 20 }}>{b.issues.map((i) => <li key={i.msg} className={i.level === 'error' ? 'err' : 'muted'}>{i.msg}</li>)}</ul>}
                    <p className="muted" style={{ fontSize: 13, margin: '8px 0 0' }}>From: {b.source}{b.beta ? ' · created through the Graph beta API' : ''}</p>
                  </div>
                </details>
              )
            })}
          </div>

          <div className="callout tip">
            <strong>Roll-out plan</strong>
            <ol style={{ margin: '6px 0 0', paddingLeft: 20 }}>{rolloutPlan(settings).map((s) => <li key={s}>{s}</li>)}</ol>
          </div>

          <OutputBox tool={TOOL} label="PowerShell (Microsoft Graph)" value={errorCount ? '' : script} placeholder={errorCount ? 'Fix the problems above to generate the script.' : undefined} filename="conditional-access.ps1" minRows={12} />
          <OutputBox tool={TOOL} label="Policy JSON (Graph API, with {{placeholders}} for names)" value={json} filename="conditional-access-policies.json" mime="application/json" minRows={8} />
        </>
      )}

      <p className="note">
        Covers every Conditional Access setting in Microsoft Graph: users, guests, roles and workload identities; apps, user actions and authentication contexts; risk, platforms, locations, client apps, device filters and authentication flows; every grant and session control. Templates follow Microsoft’s recommended policies; always test in report-only mode. Names you type become {'{{placeholders}}'} that the script looks up in your tenant. Schema checked against Microsoft Learn, {LAST_CHECKED}.<SourceLinks sources={SOURCES} /> Custom policies and locations stay in this browser.
      </p>
    </div>
  )
}
