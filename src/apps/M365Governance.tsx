'use client'
import { useState } from 'react'
import { Check, Field, OutputBox, Segmented, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { ATTRIBUTES, SHARING_LABELS, example, fixedLength, namingRequirement, toMarkdown, toPowerShell, validate, type Sharing, type Spec } from './M365Governance.logic'

const TOOL = 'm365-governance-generator'
const SAMPLE: Spec = {
  org: 'Contoso', tenant: 'contoso', prefix: 'GRP-[Department]-', suffix: '', blockedWords: 'CEO, Payroll, HR, Legal', creation: 'group', creatorsGroup: 'Teams Creators',
  guests: 'allow', guestOwners: false, expiryDays: 365, expiryContact: 'it-team@contoso.com', minOwners: 2, labels: true, guidelinesUrl: '',
  sharing: 'ExternalUserSharingOnly', defaultLink: 'Direct', guestExpiryDays: 90,
}

export default function M365Governance(_: ToolProps) {
  // Tenant, group names and contact addresses stay in this browser only.
  const [s, setS, clear] = useLocalDraft<Spec>('m365-gov', SAMPLE)
  const [format, setFormat] = useState<'md' | 'ps'>('md')
  const set = (p: Partial<Spec>) => setS((x) => ({ ...x, ...p }))
  const errs = validate(s)
  const text = (k: keyof Spec, label: string, hint?: string, mono = false) => (
    <Field label={label} hint={hint}>{(id) => <input id={id} className={mono ? 'mono' : undefined} value={String(s[k])} onChange={(e) => set({ [k]: e.target.value } as Partial<Spec>)} />}</Field>
  )

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setS(SAMPLE)} onClear={clear} />
      <div className="tool-grid">
        {text('org', 'Organisation')}
        {text('tenant', 'Tenant name', 'The part before .onmicrosoft.com', true)}
      </div>

      <h3>Naming policy</h3>
      <div className="tool-grid">
        {text('prefix', 'Prefix', 'Text and attributes, e.g. GRP-[Department]-', true)}
        {text('suffix', 'Suffix', 'Optional, e.g. -[CountryOrRegion]', true)}
      </div>
      <div className="pill-row">{ATTRIBUTES.map((a) => <button key={a} type="button" className="pill" onClick={() => set({ prefix: `${s.prefix}[${a}]` })}>+ [{a}]</button>)}</div>
      {namingRequirement(s) && <p className="muted">Pattern <code>{namingRequirement(s)}</code> gives names like <strong>{example(s)}</strong>. Fixed text: {fixedLength(s)} of 53 characters.</p>}
      <Field label="Blocked words" hint="Comma-separated; checked as whole words, not case-sensitive">{(id) => <textarea id={id} rows={2} style={{ minHeight: 0 }} value={s.blockedWords} onChange={(e) => set({ blockedWords: e.target.value })} />}</Field>

      <h3>Creation, guests and lifecycle</h3>
      <Segmented label="Who can create Teams and groups" value={s.creation} onChange={(v) => set({ creation: v })} options={[{ value: 'everyone', label: 'Everyone' }, { value: 'group', label: 'Members of a security group' }]} />
      <div className="tool-grid">
        {s.creation === 'group' && text('creatorsGroup', 'Creators group', 'Display name of an existing security group')}
        <Field label="Minimum owners">{(id) => <input id={id} type="number" min={1} max={10} value={s.minOwners} onChange={(e) => set({ minOwners: Number(e.target.value) || 1 })} />}</Field>
        <Field label="Group expiry">{(id) => <select id={id} value={s.expiryDays} onChange={(e) => set({ expiryDays: Number(e.target.value) })}><option value={0}>Never</option><option value={180}>180 days</option><option value={365}>365 days</option><option value={730}>2 years</option></select>}</Field>
        {s.expiryDays > 0 && text('expiryContact', 'Contact for ownerless groups', 'Gets the renewal emails when a group has no owner')}
        {text('guidelinesUrl', 'Usage guidelines link', 'Optional, shown when people create a group')}
      </div>
      <Segmented label="Guests in Teams and groups" value={s.guests} onChange={(v) => set({ guests: v })} options={[{ value: 'allow', label: 'Owners can add guests' }, { value: 'existing', label: 'Keep existing, no new' }, { value: 'none', label: 'No guest access' }]} />
      <Check label="Guests can be group owners" checked={s.guestOwners} onChange={(v) => set({ guestOwners: v })} warn />
      <Check label="Use sensitivity labels for Teams, groups and sites" checked={s.labels} onChange={(v) => set({ labels: v })} hint="Labels must be published with group and site settings in Purview" />

      <h3>SharePoint and OneDrive sharing</h3>
      <div className="tool-grid">
        <Field label="External sharing">{(id) => <select id={id} value={s.sharing} onChange={(e) => set({ sharing: e.target.value as Sharing })}>{(Object.keys(SHARING_LABELS) as Sharing[]).map((k) => <option key={k} value={k}>{SHARING_LABELS[k]}</option>)}</select>}</Field>
        <Field label="Default link">{(id) => <select id={id} value={s.defaultLink} onChange={(e) => set({ defaultLink: e.target.value as Spec['defaultLink'] })}><option value="Direct">Specific people</option><option value="Internal">People in the organisation</option></select>}</Field>
        {s.sharing !== 'Disabled' && <Field label="Guest access expires after (days)" hint="0 for never">{(id) => <input id={id} type="number" min={0} value={s.guestExpiryDays} onChange={(e) => set({ guestExpiryDays: Number(e.target.value) || 0 })} />}</Field>}
      </div>
      {s.sharing === 'ExternalUserAndGuestSharing' && <div className="callout warning"><strong>Anyone links</strong>Links that need no sign-in can be forwarded to anyone. The script makes them view-only and expire after 30 days.</div>}

      {errs.length > 0 ? <div className="err-card" role="alert"><ul style={{ margin: 0, paddingLeft: 20 }}>{errs.map((e) => <li key={e}>{e}</li>)}</ul></div> : <>
        <Segmented label="Output" value={format} onChange={setFormat} options={[{ value: 'md', label: 'Policy document' }, { value: 'ps', label: 'PowerShell to apply it' }]} />
        <OutputBox tool={TOOL} label={format === 'md' ? 'Markdown' : 'PowerShell'} value={format === 'md' ? toMarkdown(s) : toPowerShell(s)} filename={format === 'md' ? 'm365-governance.md' : 'Set-M365Governance.ps1'} mime={format === 'md' ? 'text/markdown' : 'text/plain'} minRows={16} />
      </>}
      <p className="note">
        The naming policy, blocked words and expiry need Microsoft Entra ID P1 for the people who create or are members of groups, and admins are exempt from the naming policy.
        Changes can take a few hours to apply. Your inputs are saved in this browser only.
      </p>
    </div>
  )
}
