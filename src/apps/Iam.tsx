'use client'
import { OutputBox, Segmented, ToolBar, useUrlState, type ToolProps } from './kit'
import { DEFAULTS, blueprint, toMarkdown, type Inputs } from './Iam.logic'

const TOOL = 'iam-blueprint-generator'
const USERS = [{ v: 'employees', l: 'Employees' }, { v: 'partners', l: 'Partners / suppliers' }, { v: 'customers', l: 'Customers' }, { v: 'workloads', l: 'Services and automation' }]
const APPS = [{ v: 'saas', l: 'SaaS apps' }, { v: 'web', l: 'Our web apps' }, { v: 'spa', l: 'Single-page apps' }, { v: 'mobile', l: 'Mobile apps' }, { v: 'api', l: 'APIs' }, { v: 'servers', l: 'Servers and pipelines' }, { v: 'legacy', l: 'Legacy (Kerberos, LDAP)' }]

export default function Iam({ query }: ToolProps) {
  const [s, set, reset] = useUrlState({ users: DEFAULTS.users.join(','), apps: DEFAULTS.apps.join(','), idp: DEFAULTS.idp, assurance: DEFAULTS.assurance, devices: DEFAULTS.devices, size: DEFAULTS.size }, query, '1', 'hash')
  const i: Inputs = { users: s.users.split(',').filter(Boolean), apps: s.apps.split(',').filter(Boolean), idp: s.idp as Inputs['idp'], assurance: s.assurance as Inputs['assurance'], devices: s.devices as Inputs['devices'], size: s.size as Inputs['size'] }
  const toggle = (key: 'users' | 'apps', v: string) => { const cur = i[key]; set({ [key]: (cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]).join(',') }) }
  const sections = blueprint(i)
  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset()} share />
      <div className="field"><span className="field-label">Who signs in?</span><div className="pill-row">{USERS.map((u) => <button key={u.v} type="button" className={`pill ${i.users.includes(u.v) ? 'on' : ''}`} aria-pressed={i.users.includes(u.v)} onClick={() => toggle('users', u.v)}>{u.l}</button>)}</div></div>
      <div className="field"><span className="field-label">What do they sign in to?</span><div className="pill-row">{APPS.map((a) => <button key={a.v} type="button" className={`pill ${i.apps.includes(a.v) ? 'on' : ''}`} aria-pressed={i.apps.includes(a.v)} onClick={() => toggle('apps', a.v)}>{a.l}</button>)}</div></div>
      <div className="tool-grid">
        <div className="field"><span className="field-label">Identity provider today</span>
          <Segmented label="Identity provider" value={i.idp} onChange={(idp) => set({ idp })} options={[{ value: 'entra', label: 'Entra ID' }, { value: 'okta', label: 'Okta' }, { value: 'google', label: 'Google' }, { value: 'ad', label: 'AD only' }, { value: 'none', label: 'None' }]} /></div>
        <div className="field"><span className="field-label">Assurance needed</span>
          <Segmented label="Assurance" value={i.assurance} onChange={(assurance) => set({ assurance })} options={[{ value: 'standard', label: 'Standard' }, { value: 'high', label: 'High (regulated, high-value)' }]} /></div>
        <div className="field"><span className="field-label">Devices</span>
          <Segmented label="Devices" value={i.devices} onChange={(devices) => set({ devices })} options={[{ value: 'managed', label: 'All managed' }, { value: 'mixed', label: 'Mixed' }, { value: 'byod', label: 'Mostly BYOD' }]} /></div>
        <div className="field"><span className="field-label">Organisation size</span>
          <Segmented label="Size" value={i.size} onChange={(size) => set({ size })} options={[{ value: 'small', label: '< 250' }, { value: 'medium', label: '250–5,000' }, { value: 'large', label: '5,000+' }]} /></div>
      </div>
      <h3 style={{ marginTop: 20 }}>Your blueprint</h3>
      <div style={{ display: 'grid', gap: 12 }}>
        {sections.map((sec) => (
          <article key={sec.title} className="err-card">
            <h3 style={{ margin: 0 }}>{sec.title}</h3>
            <ul>{sec.items.map((it) => <li key={it.text}><strong style={{ fontWeight: 600 }}>{it.text}</strong>{it.detail && <div className="muted" style={{ fontSize: 14 }}>{it.detail}</div>}</li>)}</ul>
          </article>
        ))}
      </div>
      <OutputBox tool={TOOL} label="Blueprint (Markdown)" value={toMarkdown(i, sections)} filename="identity-blueprint.md" mime="text/markdown" minRows={6} />
      <p className="note">A reference architecture to adapt, based on common Zero Trust practice. Licensing (e.g. Entra ID P1/P2) determines which features you can use. Runs in your browser.</p>
    </div>
  )
}
