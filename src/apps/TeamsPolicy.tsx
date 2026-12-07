'use client'
import { useMemo, useState } from 'react'
import { Check, Field, OutputBox, Segmented, ToolBar, useDebounced, type ToolProps } from './kit'
import { CMDLET, SAMPLE, SETTINGS, TYPE_LABEL, type PolicyType } from './TeamsPolicy.data'
import { alignScript, cloneScript, compare, describe, detectType, findings, parse, shortName, toCsv, toMarkdown } from './TeamsPolicy.logic'

const TOOL = 'teams-policy-comparer'
const LEVEL = { risk: { label: 'Risk', color: 'var(--rose)' }, review: { label: 'Review', color: 'var(--amber)' }, info: { label: 'Note', color: 'var(--muted)' } }

export default function TeamsPolicy(_: ToolProps) {
  // Pasted tenant configuration stays in this page only.
  const [text, setText] = useState('')
  const [typeSel, setTypeSel] = useState<'auto' | PolicyType>('auto')
  const [diffOnly, setDiffOnly] = useState(true)
  const [q, setQ] = useState('')
  const [ref, setRef] = useState(0)
  const [target, setTarget] = useState(1)
  const [scriptMode, setScriptMode] = useState<'align' | 'clone'>('align')
  const [cloneName, setCloneName] = useState('')
  const [out, setOut] = useState<'md' | 'csv'>('md')
  const dtext = useDebounced(text, 200)
  const policies = useMemo(() => parse(dtext), [dtext])
  const type = typeSel === 'auto' ? detectType(policies) : typeSel
  const rows = compare(policies, type)
  const shown = rows.filter((r) => (!diffOnly || r.differs || policies.length === 1) && (!q || `${r.name} ${r.def?.label ?? ''}`.toLowerCase().includes(q.toLowerCase())))
  const fs = findings(policies, type)
  const r0 = Math.min(ref, Math.max(0, policies.length - 1))
  const t0 = Math.min(target, Math.max(0, policies.length - 1))
  const known = new Set(SETTINGS[type].map((s) => s.name))
  const unknown = rows.filter((r) => !known.has(r.name)).length
  const cmd = `Get-${CMDLET[type]}`

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => { setText(SAMPLE); setRef(0); setTarget(1) }} onClear={() => setText('')} />
      <details className="ca-section">
        <summary><span>How to get your policies</span></summary>
        <div className="ca-section-body">
          <p style={{ marginTop: 0 }}>Connect with the MicrosoftTeams PowerShell module and list the policies, then paste the output below. Format-List and JSON both work.</p>
          <OutputBox tool={TOOL} label="PowerShell" value={'Connect-MicrosoftTeams\n\n# All meeting policies (or CsTeamsMessagingPolicy / CsTeamsCallingPolicy)\nGet-CsTeamsMeetingPolicy | Format-List\n\n# Or as JSON, copied to the clipboard\nGet-CsTeamsMeetingPolicy | ConvertTo-Json | Set-Clipboard\n'} filename="get-teams-policies.ps1" minRows={6} />
        </div>
      </details>
      <Field label="Policies" hint={`Paste the output of ${cmd} | Format-List, or JSON. Stays in this page.`}>
        {(id) => <textarea id={id} className="mono" rows={8} value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} placeholder={'Identity : Global\nAllowCloudRecording : True\n…'} />}
      </Field>

      {policies.length > 0 && <>
        <div className="tool-grid">
          <Field label="Policy type" hint={typeSel === 'auto' ? `Detected: ${TYPE_LABEL[type]}` : undefined}>{(id) => <select id={id} value={typeSel} onChange={(e) => setTypeSel(e.target.value as 'auto' | PolicyType)}><option value="auto">Detect automatically</option>{(Object.keys(TYPE_LABEL) as PolicyType[]).map((k) => <option key={k} value={k}>{TYPE_LABEL[k]}</option>)}</select>}</Field>
          {policies.length > 1 && <Field label="Compare against">{(id) => <select id={id} value={r0} onChange={(e) => setRef(Number(e.target.value))}>{policies.map((p, i) => <option key={i} value={i}>{p.identity}</option>)}</select>}</Field>}
          <Field label="Find a setting">{(id) => <input id={id} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="lobby, recording, Giphy…" />}</Field>
        </div>
        {policies.length > 1 && <Check label="Show only settings that differ" checked={diffOnly} onChange={setDiffOnly} />}

        <div className="stat-row">
          <div className="stat"><span className="stat-label">Policies</span><span className="stat-value mono">{policies.length}</span></div>
          <div className="stat"><span className="stat-label">Settings</span><span className="stat-value mono">{rows.length}</span></div>
          {policies.length > 1 && <div className="stat"><span className="stat-label">Differ</span><span className="stat-value mono">{rows.filter((r) => r.differs).length}</span></div>}
          <div className="stat"><span className="stat-label">Findings</span><span className="stat-value mono">{fs.length}</span></div>
        </div>

        <div className="table-wrap">
          <table className="result compact tp-table">
            <thead><tr><th>Setting</th>{policies.map((p, i) => <th key={i}>{shortName(p.identity)}{i === r0 && policies.length > 1 ? ' (reference)' : ''}</th>)}</tr></thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.name}>
                  <td>
                    <strong>{r.def?.label ?? r.name}</strong><br /><code style={{ fontSize: 12 }}>{r.name}</code>
                    {r.def && <><br /><small className="muted">{r.def.help}</small></>}
                  </td>
                  {r.values.map((v, i) => {
                    const diff = policies.length > 1 && i !== r0 && v !== r.values[r0]
                    const flag = fs.find((f) => f.policy === policies[i].identity && f.setting === r.name)
                    return (
                      <td key={i} className={diff ? 'tp-diff' : undefined}>
                        <span className="mono">{v || '–'}</span>
                        {describe(r.def, v) && <><br /><small className="muted">{describe(r.def, v)}</small></>}
                        {flag && <><br /><small style={{ color: LEVEL[flag.level].color }}>● {LEVEL[flag.level].label}</small></>}
                      </td>
                    )
                  })}
                </tr>
              ))}
              {shown.length === 0 && <tr><td colSpan={policies.length + 1} className="muted">{diffOnly ? 'No differences.' : 'No settings match.'}</td></tr>}
            </tbody>
          </table>
        </div>
        {unknown > 0 && <p className="muted">{unknown} setting{unknown > 1 ? 's' : ''} without an explanation yet (newer or rarely used); they’re still compared.</p>}

        {fs.length > 0 && (
          <div className={`callout ${fs.some((f) => f.level === 'risk') ? 'warning' : 'tip'}`}>
            <strong>Findings</strong>
            <ul style={{ margin: '6px 0 0', paddingLeft: 20 }}>{fs.map((f, i) => <li key={i}><span className="kind" style={{ color: LEVEL[f.level].color }}>{LEVEL[f.level].label}</span> <strong>{shortName(f.policy)}</strong> · {f.label} = <code>{f.value}</code>: {f.msg}{f.better && <> Suggested: <code>{f.better}</code>.</>}</li>)}</ul>
          </div>
        )}

        <h3>PowerShell</h3>
        <Segmented label="Script" value={scriptMode} onChange={setScriptMode} options={[...(policies.length > 1 ? [{ value: 'align' as const, label: 'Make one policy match another' }] : []), { value: 'clone', label: 'Copy a policy to a new one' }]} />
        {scriptMode === 'align' && policies.length > 1 ? <>
          <div className="tool-grid">
            <Field label="Change this policy">{(id) => <select id={id} value={t0} onChange={(e) => setTarget(Number(e.target.value))}>{policies.map((p, i) => <option key={i} value={i}>{p.identity}</option>)}</select>}</Field>
            <Field label="To match">{(id) => <select id={id} value={r0} onChange={(e) => setRef(Number(e.target.value))}>{policies.map((p, i) => <option key={i} value={i}>{p.identity}</option>)}</select>}</Field>
          </div>
          {t0 === r0 ? <p className="muted">Pick two different policies.</p> : <OutputBox tool={TOOL} label="PowerShell" value={alignScript(policies, type, r0, t0)} filename={`align-${shortName(policies[t0].identity)}.ps1`} minRows={8} />}
        </> : <>
          <div className="tool-grid">
            <Field label="Copy">{(id) => <select id={id} value={r0} onChange={(e) => setRef(Number(e.target.value))}>{policies.map((p, i) => <option key={i} value={i}>{p.identity}</option>)}</select>}</Field>
            <Field label="New policy name">{(id) => <input id={id} value={cloneName} onChange={(e) => setCloneName(e.target.value)} placeholder={`${shortName(policies[r0].identity)}-copy`} />}</Field>
          </div>
          <OutputBox tool={TOOL} label="PowerShell" value={cloneScript(policies[r0], type, cloneName)} filename="new-teams-policy.ps1" minRows={8} />
        </>}

        <Segmented label="Export" value={out} onChange={setOut} options={[{ value: 'md', label: 'Comparison (Markdown)' }, { value: 'csv', label: 'All settings (CSV)' }]} />
        <OutputBox tool={TOOL} label={out === 'md' ? 'Markdown' : 'CSV'} value={out === 'md' ? toMarkdown(policies, type, diffOnly && policies.length > 1) : toCsv(policies, type)} filename={out === 'md' ? 'teams-policy-comparison.md' : 'teams-policy-comparison.csv'} mime={out === 'csv' ? 'text/csv' : 'text/markdown'} minRows={8} />
      </>}
      {dtext.trim() && policies.length === 0 && <div className="err-card" role="alert">No policies found. Paste the output of <code>{cmd} | Format-List</code>, starting with an <code>Identity :</code> line.</div>}

      <p className="note">
        Compares meeting, messaging and calling policies, explains {SETTINGS.meeting.length + SETTINGS.messaging.length + SETTINGS.calling.length} settings, and flags common security and privacy issues. Settings Microsoft adds later are still compared, just without an explanation.
        Review scripts before running them; changes can take a few hours to reach users. Explanations last checked December 2026.
      </p>
    </div>
  )
}
