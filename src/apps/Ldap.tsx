'use client'
import { useState } from 'react'
import { Field, OutputBox, Segmented, ToolBar, useUrlState, type ToolProps } from './kit'
import { SourceLinks } from './kit/sources'
import { CONDITIONS, LAST_CHECKED, SOURCES, buildFilter, ldapsearch, powershell, type CondKey, type ObjectType, type Selected } from './Ldap.logic'

const TOOL = 'ldap-filter-builder'
const PRESETS: { label: string; type: ObjectType; conds: Selected[] }[] = [
  { label: 'Stale enabled users (90 days)', type: 'user', conds: [{ key: 'enabled' }, { key: 'inactive', value: '90' }] },
  { label: 'Disabled users', type: 'user', conds: [{ key: 'disabled' }] },
  { label: 'Passwords that never expire', type: 'user', conds: [{ key: 'enabled' }, { key: 'pwdNeverExpires' }] },
  { label: 'Kerberoastable accounts', type: 'user', conds: [{ key: 'enabled' }, { key: 'hasSpn' }] },
  { label: 'Stale computers (60 days)', type: 'computer', conds: [{ key: 'enabled' }, { key: 'inactive', value: '60' }] },
  { label: 'Old Windows Server', type: 'computer', conds: [{ key: 'os', value: '*Server 2012*' }] },
  { label: 'Empty groups', type: 'group', conds: [{ key: 'emptyGroup' }] },
  { label: 'Nested Domain Admins', type: 'user', conds: [{ key: 'memberOfNested', value: 'CN=Domain Admins,CN=Users,DC=corp,DC=example,DC=com' }] },
]

export default function Ldap({ query }: ToolProps) {
  const [s, set] = useUrlState({ type: 'user', mode: 'and', base: '' }, query, '1', 'hash')
  const type = (['user', 'computer', 'group', 'contact', 'any'].includes(s.type) ? s.type : 'user') as ObjectType
  // Conditions may include internal DNs, so they stay out of the URL.
  const [conds, setConds] = useState<Selected[]>(PRESETS[0].conds)
  const available = CONDITIONS.filter((c) => c.for.includes(type))
  const toggle = (k: CondKey) => setConds((cs) => {
    if (cs.some((c) => c.key === k)) return cs.filter((c) => c.key !== k)
    const def = CONDITIONS.find((c) => c.key === k)
    return [...cs, { key: k, value: def?.needs === 'days' ? def.placeholder : '' }]
  })
  const active = conds.filter((c) => available.some((a) => a.key === c.key))
  // Dates are taken from midnight UTC today so the server and browser render the same filter.
  const [today] = useState(() => Math.floor(Date.now() / 86400000) * 86400000)
  const filter = buildFilter(type, active, s.mode === 'or' ? 'or' : 'and', today)

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onClear={() => setConds([])} share />
      <div className="field"><span className="field-label">Common queries</span>
        <div className="pill-row">{PRESETS.map((p) => <button key={p.label} type="button" className="pill" onClick={() => { set({ type: p.type, mode: 'and' }); setConds(p.conds) }}>{p.label}</button>)}</div>
      </div>
      <div className="field"><span className="field-label">Find</span>
        <Segmented label="Object type" value={type} onChange={(v) => set({ type: v })} options={[{ value: 'user', label: 'Users' }, { value: 'computer', label: 'Computers' }, { value: 'group', label: 'Groups' }, { value: 'contact', label: 'Contacts' }, { value: 'any', label: 'Any object' }]} />
      </div>
      <div className="field"><span className="field-label">Where</span>
        <div style={{ display: 'grid', gap: 6 }}>
          {available.map((c) => {
            const sel = conds.find((x) => x.key === c.key)
            return (
              <div key={c.key} style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                <label style={{ display: 'flex', gap: 8, alignItems: 'center', flex: '1 1 260px' }}><input type="checkbox" checked={!!sel} onChange={() => toggle(c.key)} /> {c.label}</label>
                {sel && c.needs && <input aria-label={c.label} className="mono" style={{ flex: '1 1 200px', minWidth: 0 }} type={c.needs === 'days' ? 'number' : 'text'} value={sel.value ?? ''} placeholder={c.placeholder} onChange={(e) => setConds((cs) => cs.map((x) => (x.key === c.key ? { ...x, value: e.target.value } : x)))} />}
              </div>
            )
          })}
        </div>
      </div>
      {active.length > 1 && <Segmented label="Combine" value={s.mode as 'and' | 'or'} onChange={(v) => set({ mode: v })} options={[{ value: 'and', label: 'Match all (AND)' }, { value: 'or', label: 'Match any (OR)' }]} />}
      <Field label="Search base (optional)" hint="Limit to an OU, e.g. OU=Staff,DC=corp,DC=example,DC=com">{(id) => <input id={id} className="mono" value={s.base} onChange={(e) => set({ base: e.target.value })} />}</Field>

      <OutputBox tool={TOOL} label="LDAP filter" value={filter} filename="ldap-filter.txt" minRows={2} />
      <OutputBox tool={TOOL} label="PowerShell (ActiveDirectory module)" value={powershell(type, filter, s.base, active)} filename="ad-query.ps1" minRows={3} />
      <OutputBox tool={TOOL} label="ldapsearch (Linux)" value={ldapsearch(filter, s.base)} filename="ldapsearch.sh" minRows={2} />
      <p className="note">Date conditions are calculated from today. lastLogonTimestamp can be 9–14 days behind, and accounts that have never signed in don’t have it, so check “Never logged on” as well as “No logon”. lockoutTime clears only at the next successful sign-in, so it also finds accounts whose lockout has ended: Search-ADAccount -LockedOut lists the ones locked now. Values are escaped per RFC 4515. Built in your browser. Last checked {LAST_CHECKED}.<SourceLinks sources={SOURCES} /></p>
    </div>
  )
}
