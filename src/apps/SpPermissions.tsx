'use client'
import { useState } from 'react'
import { Check, Field, OutputBox, Segmented, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { CLASS_LABEL, EEEU, LEVELS, LEVEL_HELP, SAMPLE, SHARING_LABEL, TEMPLATES, TYPE_LABEL, blankSite, checks, kindOf, list, matrix, matrixCsv, planMarkdown, pnpScript, type Class, type Folder, type Grant, type Level, type Library, type Plan, type Sharing, type Site, type SiteType } from './SpPermissions.logic'

const TOOL = 'sharepoint-permission-planner'
const TONE = { risk: 'var(--rose)', warn: 'var(--amber)', info: 'var(--muted)' }
const KIND_LABEL: Record<string, string> = { owners: 'Site owners', members: 'Site members', visitors: 'Site visitors', eeeu: 'Everyone in the organisation', everyone: 'Everyone, including guests', user: 'Person', guest: 'Guest', group: 'Group' }

function Grants({ grants, onChange, idPrefix }: { grants: Grant[]; onChange: (g: Grant[]) => void; idPrefix: string }) {
  return (
    <div className="spp-grants">
      {grants.map((g, i) => (
        <div key={i} className="spp-grant">
          <input aria-label={`${idPrefix} grant ${i + 1} person or group`} list="spp-who" value={g.who} onChange={(e) => onChange(grants.map((x, j) => (j === i ? { ...x, who: e.target.value } : x)))} placeholder="Group, person or Owners / Members / Visitors" />
          <select aria-label={`${idPrefix} grant ${i + 1} permission`} value={g.level} title={LEVEL_HELP[g.level]} onChange={(e) => onChange(grants.map((x, j) => (j === i ? { ...x, level: e.target.value as Level } : x)))}>{LEVELS.map((l) => <option key={l}>{l}</option>)}</select>
          <button type="button" className="btn ghost sm" aria-label={`Remove ${idPrefix} grant ${i + 1}`} onClick={() => onChange(grants.filter((_, j) => j !== i))}>✕</button>
        </div>
      ))}
      <button type="button" className="btn ghost sm" onClick={() => onChange([...grants, { who: '', level: 'Read' }])}>+ Permission</button>
    </div>
  )
}

export default function SpPermissions(_: ToolProps) {
  // Site names, people and groups describe your organisation, so the plan stays in this browser.
  const [plan, setPlan, clear] = useLocalDraft<Plan>('sp-permissions', SAMPLE)
  const [sel, setSel] = useState(0)
  const [out, setOut] = useState<'pnp' | 'md' | 'csv'>('pnp')
  const [create, setCreate] = useState(true)
  const [onlySite, setOnlySite] = useState(true)
  const i = Math.min(sel, Math.max(0, plan.sites.length - 1))
  const site = plan.sites[i]
  const setSite = (p: Partial<Site>) => setPlan((x) => ({ ...x, sites: x.sites.map((s, j) => (j === i ? { ...s, ...p } : s)) }))
  const setLib = (li: number, p: Partial<Library>) => setSite({ libraries: site.libraries.map((l, j) => (j === li ? { ...l, ...p } : l)) })
  const setFolder = (li: number, fi: number, p: Partial<Folder>) => setLib(li, { folders: site.libraries[li].folders.map((f, j) => (j === fi ? { ...f, ...p } : f)) })
  const findings = checks(plan)
  const shown = onlySite && site ? findings.filter((f) => f.site === (site.title || site.url || 'Site')) : findings
  const m = site ? matrix(site, plan.domain) : null
  const suggestions = [...new Set(['Owners', 'Members', 'Visitors', EEEU, 'Everyone', ...plan.sites.flatMap((s) => [...list(s.owners), ...list(s.members), ...list(s.visitors), ...s.libraries.flatMap((l) => [...l.grants, ...l.folders.flatMap((f) => f.grants)].map((g) => g.who))])].filter(Boolean))]
  const addSite = (s: Site) => { setPlan((x) => ({ ...x, sites: [...x.sites, structuredClone(s)] })); setSel(plan.sites.length) }

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => { setPlan(SAMPLE); setSel(0) }} onClear={() => { clear(); setPlan({ tenant: plan.tenant, domain: plan.domain, sites: [blankSite(1)] }); setSel(0) }} />
      <datalist id="spp-who">{suggestions.map((s) => <option key={s} value={s} />)}</datalist>
      <div className="tool-grid">
        <Field label="Tenant name" hint="The part before .sharepoint.com">{(id) => <input id={id} className="mono" value={plan.tenant} onChange={(e) => setPlan((x) => ({ ...x, tenant: e.target.value.trim() }))} />}</Field>
        <Field label="Your email domain" hint="Addresses from other domains count as guests">{(id) => <input id={id} className="mono" value={plan.domain} onChange={(e) => setPlan((x) => ({ ...x, domain: e.target.value.trim() }))} />}</Field>
      </div>

      <div className="pill-row">
        <div className="pill-row" style={{ margin: 0 }} role="tablist" aria-label="Sites">
          {plan.sites.map((s, j) => <button key={j} type="button" role="tab" aria-selected={j === i} className={`pill${j === i ? ' on' : ''}`} onClick={() => setSel(j)}>{s.title || s.url || `Site ${j + 1}`}</button>)}
        </div>
        <select aria-label="Add a site" value="" onChange={(e) => { const v = e.target.value; if (v === 'blank') addSite(blankSite(plan.sites.length + 1)); else if (TEMPLATES[v]) addSite(TEMPLATES[v].site) }}>
          <option value="">+ Add a site…</option>
          <option value="blank">Blank site</option>
          {Object.entries(TEMPLATES).map(([k, t]) => <option key={k} value={k}>{t.label}</option>)}
        </select>
      </div>

      {site && <>
        <details className="ca-section" open>
          <summary><span>Site</span><small className="muted">{TYPE_LABEL[site.type]} · {CLASS_LABEL[site.cls]} · {SHARING_LABEL[site.sharing]}</small></summary>
          <div className="ca-section-body">
            <div className="tool-grid">
              <Field label="Title">{(id) => <input id={id} value={site.title} onChange={(e) => setSite({ title: e.target.value })} />}</Field>
              <Field label="URL name" hint={`https://${plan.tenant || 'contoso'}.sharepoint.com/sites/${site.url}`}>{(id) => <input id={id} className="mono" value={site.url} onChange={(e) => setSite({ url: e.target.value.trim() })} />}</Field>
              <Field label="Site type">{(id) => <select id={id} value={site.type} onChange={(e) => setSite({ type: e.target.value as SiteType })}>{Object.entries(TYPE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>}</Field>
              <Field label="Classification">{(id) => <select id={id} value={site.cls} onChange={(e) => setSite({ cls: e.target.value as Class })}>{Object.entries(CLASS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>}</Field>
              <Field label="External sharing">{(id) => <select id={id} value={site.sharing} onChange={(e) => setSite({ sharing: e.target.value as Sharing })}>{Object.entries(SHARING_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>}</Field>
            </div>
            <div className="tool-grid">
              <Field label="Owners (Full Control)" hint="People or groups, comma-separated">{(id) => <textarea id={id} rows={2} value={site.owners} onChange={(e) => setSite({ owners: e.target.value })} style={{ minHeight: 0 }} />}</Field>
              <Field label="Members (Edit)">{(id) => <textarea id={id} rows={2} value={site.members} onChange={(e) => setSite({ members: e.target.value })} style={{ minHeight: 0 }} />}</Field>
              <Field label="Visitors (Read)">{(id) => <textarea id={id} rows={2} value={site.visitors} onChange={(e) => setSite({ visitors: e.target.value })} style={{ minHeight: 0 }} />}</Field>
            </div>
            <button type="button" className="btn ghost sm" onClick={() => { setPlan((x) => ({ ...x, sites: x.sites.filter((_, j) => j !== i) })); setSel(Math.max(0, i - 1)) }}>Remove this site</button>
          </div>
        </details>

        <h3>Libraries and folders</h3>
        {site.libraries.map((lib, li) => (
          <div key={li} className="ca-card spp-lib">
            <div className="spp-row">
              <input aria-label={`Library ${li + 1} name`} value={lib.name} onChange={(e) => setLib(li, { name: e.target.value })} style={{ fontWeight: 600 }} />
              <Check label="Inherit permissions from the site" checked={lib.inherit} onChange={(v) => setLib(li, { inherit: v, grants: v ? lib.grants : lib.grants.length ? lib.grants : [{ who: 'Owners', level: 'Full Control' }, { who: 'Members', level: 'Edit' }] })} />
              <button type="button" className="btn ghost sm" aria-label={`Remove library ${lib.name}`} onClick={() => setSite({ libraries: site.libraries.filter((_, j) => j !== li) })}>✕</button>
            </div>
            {!lib.inherit && <Grants grants={lib.grants} onChange={(g) => setLib(li, { grants: g })} idPrefix={lib.name} />}
            {lib.folders.map((fo, fi) => (
              <div key={fi} className="spp-folder">
                <div className="spp-row">
                  <span className="muted mono">📁 {lib.name}/</span>
                  <input aria-label={`Folder path in ${lib.name}`} value={fo.path} onChange={(e) => setFolder(li, fi, { path: e.target.value.replace(/^\/+/, '') })} placeholder="Folder or Folder/Subfolder" />
                  <Check label="Inherit" checked={fo.inherit} onChange={(v) => setFolder(li, fi, { inherit: v, grants: v ? fo.grants : fo.grants.length ? fo.grants : [{ who: 'Owners', level: 'Full Control' }] })} />
                  <button type="button" className="btn ghost sm" aria-label={`Remove folder ${fo.path}`} onClick={() => setLib(li, { folders: lib.folders.filter((_, j) => j !== fi) })}>✕</button>
                </div>
                {!fo.inherit && <Grants grants={fo.grants} onChange={(g) => setFolder(li, fi, { grants: g })} idPrefix={fo.path} />}
              </div>
            ))}
            <button type="button" className="btn ghost sm" onClick={() => setLib(li, { folders: [...lib.folders, { path: 'New folder', inherit: true, grants: [] }] })}>+ Folder</button>
          </div>
        ))}
        <button type="button" className="btn ghost sm" onClick={() => setSite({ libraries: [...site.libraries, { name: `Library ${site.libraries.length + 1}`, inherit: true, grants: [], folders: [] }] })}>+ Library</button>

        {m && <>
          <h3>Who can reach what</h3>
          <div className="table-wrap">
            <table className="result compact spp-matrix">
              <thead><tr><th>Person or group</th>{m.scopes.map((s) => <th key={s.key} title={s.unique && s.depth > 0 ? 'Unique permissions' : s.depth > 0 ? 'Inherited' : 'Site'}>{s.label.split('/').pop()}{s.depth > 0 && (s.unique ? ' 🔒' : ' ↳')}</th>)}</tr></thead>
              <tbody>
                {m.people.map((p) => {
                  const k = kindOf(p, plan.domain)
                  return (
                    <tr key={p} className={k === 'eeeu' || k === 'everyone' || k === 'guest' ? 'spp-wide' : undefined}>
                      <td><strong>{p}</strong><br /><small className="muted">{KIND_LABEL[k]}</small></td>
                      {m.scopes.map((s) => <td key={s.key} className="mono">{m.cell(p, s) || <span className="muted">–</span>}</td>)}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <p className="muted" style={{ fontSize: 13 }}>🔒 unique permissions · ↳ inherited. Site owners, members and visitors are the site’s three default groups; their members are listed above.</p>
        </>}
      </>}

      {findings.length > 0 && (
        <div className={`callout ${findings.some((f) => f.level === 'risk') ? 'warning' : 'tip'}`}>
          <strong>{findings.filter((f) => f.level === 'risk').length} risks, {findings.filter((f) => f.level === 'warn').length} to check, {findings.filter((f) => f.level === 'info').length} notes{onlySite && plan.sites.length > 1 ? ` across ${plan.sites.length} sites` : ''}</strong>
          <Check label="Only this site" checked={onlySite} onChange={setOnlySite} />
          <ul style={{ margin: '6px 0 0', paddingLeft: 20 }}>{shown.map((f, j) => <li key={j}><span className="kind" style={{ color: TONE[f.level] }}>{f.level === 'risk' ? 'Risk' : f.level === 'warn' ? 'Check' : 'Note'}</span> {!onlySite && <strong>{f.site} · </strong>}<strong>{f.where}:</strong> {f.msg}</li>)}</ul>
        </div>
      )}

      <Segmented label="Output" value={out} onChange={setOut} options={[{ value: 'pnp', label: 'PnP PowerShell' }, { value: 'md', label: 'Plan (Markdown)' }, { value: 'csv', label: 'Permission matrix (CSV)' }]} />
      {out === 'pnp' && <Check label="Create the sites (untick if they already exist)" checked={create} onChange={setCreate} />}
      <OutputBox tool={TOOL} label={out === 'pnp' ? 'PowerShell' : out === 'md' ? 'Markdown' : 'CSV'} value={out === 'pnp' ? pnpScript(plan, create) : out === 'md' ? planMarkdown(plan) : matrixCsv(plan)} filename={out === 'pnp' ? 'apply-sharepoint-permissions.ps1' : out === 'md' ? 'sharepoint-permissions-plan.md' : 'sharepoint-permissions.csv'} mime={out === 'csv' ? 'text/csv' : out === 'md' ? 'text/markdown' : 'text/plain'} minRows={14} />
      <p className="note">
        Good practice: give access at site level through the three site groups, use groups rather than individuals, and create another site rather than breaking inheritance on folders. Check the script against a test site first: breaking inheritance replaces the existing permissions.
        PnP PowerShell is a community project; cmdlets from PnP.PowerShell 2.x, last checked December 2026. Your plan is saved in this browser only.
      </p>
    </div>
  )
}
