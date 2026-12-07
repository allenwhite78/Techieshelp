'use client'
import { useMemo, useState } from 'react'
import { Field, OutputBox, Segmented, ToolBar, useDebounced, type ToolProps } from './kit'
import { MAPPINGS, TARGET_HELP, TARGET_LABEL, type Area, type Target } from './GpoIntune.data'
import { SAMPLE_XML, analyse, conflicts, parseReport, search, summary, toCsv, toMarkdown } from './GpoIntune.logic'

const TOOL = 'gpo-intune-mapper'
const AREAS = [...new Set(MAPPINGS.map((m) => m.area))] as Area[]
const TONE: Record<Target, string> = { catalog: 'var(--lime)', endpoint: 'var(--lime)', profile: 'var(--cyan)', script: 'var(--amber)', replace: 'var(--violet)', none: 'var(--muted)' }

export default function GpoIntune(_: ToolProps) {
  const [mode, setMode] = useState<'report' | 'browse'>('report')
  // GPO reports name servers, shares and groups, so they stay in this page only.
  const [xml, setXml] = useState('')
  const [filter, setFilter] = useState<'' | Target>('')
  const [format, setFormat] = useState<'md' | 'csv'>('md')
  const [q, setQ] = useState('')
  const [area, setArea] = useState('')
  const [target, setTarget] = useState('')
  const dxml = useDebounced(xml, 250)
  const items = useMemo(() => (dxml.trim() ? parseReport(dxml) : []), [dxml])
  const rows = useMemo(() => analyse(items), [items])
  const s = summary(rows)
  const cs = conflicts(rows)
  const shown = rows.filter((r) => !filter || r.target === filter)
  const found = search(q, area, target)
  const looksXml = !dxml.trim() || /<\s*(\w+:)?(GPO|report|Extension)\b/.test(dxml)

  const onFile = async (f?: File) => {
    if (!f) return
    const buf = await f.arrayBuffer()
    const b = new Uint8Array(buf)
    // Get-GPOReport writes UTF-16 by default.
    const enc = b[0] === 0xff && b[1] === 0xfe ? 'utf-16le' : b[0] === 0xfe && b[1] === 0xff ? 'utf-16be' : 'utf-8'
    setXml(new TextDecoder(enc).decode(buf))
  }

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => { setMode('report'); setXml(SAMPLE_XML) }} onClear={() => { setXml(''); setQ('') }} />
      <Segmented label="Mode" value={mode} onChange={setMode} options={[{ value: 'report', label: 'Analyse a GPO report' }, { value: 'browse', label: `Browse ${MAPPINGS.length} mapped settings` }]} />

      {mode === 'report' ? <>
        <details className="ca-section">
          <summary><span>How to export your GPOs</span></summary>
          <div className="ca-section-body">
            <p style={{ marginTop: 0 }}>On a machine with the Group Policy management tools (RSAT), run one of these, then paste the file contents or drop the file below:</p>
            <OutputBox tool={TOOL} label="PowerShell" value={'# One GPO\nGet-GPOReport -Name "Workstation Baseline" -ReportType Xml -Path .\\gpo.xml\n\n# Every GPO in the domain\nGet-GPOReport -All -ReportType Xml -Path .\\all-gpos.xml\n'} filename="export-gpos.ps1" minRows={5} />
          </div>
        </details>
        <Field label="GPO report (XML)" hint="Stays in this page: nothing is uploaded" error={looksXml ? null : 'This doesn’t look like Get-GPOReport XML output.'}>
          {(id) => <textarea id={id} className="mono" rows={8} value={xml} spellCheck={false} onChange={(e) => setXml(e.target.value)} placeholder="<?xml version=&quot;1.0&quot;…><GPO>…</GPO>" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void onFile(e.dataTransfer.files[0]) }} />}
        </Field>
        <label className="btn ghost sm" style={{ display: 'inline-block', cursor: 'pointer' }}>Open an XML file<input type="file" accept=".xml,text/xml" hidden onChange={(e) => void onFile(e.target.files?.[0])} /></label>

        {rows.length > 0 && <>
          <div className="stat-row">
            <div className="stat"><span className="stat-label">Settings found</span><span className="stat-value mono">{s.total}</span></div>
            <div className="stat"><span className="stat-label">GPOs</span><span className="stat-value mono">{s.gpos.length}</span></div>
            <div className="stat"><span className="stat-label">Direct Intune policy</span><span className="stat-value mono">{Math.round((s.direct / s.total) * 100)}%</span></div>
            <div className="stat"><span className="stat-label">Need a script or cloud service</span><span className="stat-value mono">{s.by.script + s.by.replace}</span></div>
          </div>
          <div className="pill-row" role="group" aria-label="Filter by approach">
            <button type="button" className={`pill${filter === '' ? ' on' : ''}`} aria-pressed={filter === ''} onClick={() => setFilter('')}>All {s.total}</button>
            {(Object.keys(TARGET_LABEL) as Target[]).filter((t) => s.by[t]).map((t) => (
              <button key={t} type="button" className={`pill${filter === t ? ' on' : ''}`} aria-pressed={filter === t} title={TARGET_HELP[t]} onClick={() => setFilter(filter === t ? '' : t)}>
                <span style={{ color: TONE[t] }}>●</span> {TARGET_LABEL[t]} {s.by[t]}
              </button>
            ))}
          </div>
          {filter && <p className="muted">{TARGET_HELP[filter]}</p>}
          {cs.length > 0 && <div className="callout warning"><strong>{cs.length} setting{cs.length > 1 ? 's' : ''} set differently in different GPOs</strong>In Intune, two profiles setting different values cause a conflict and neither applies. Decide the value before you migrate:<ul style={{ margin: '6px 0 0', paddingLeft: 20 }}>{cs.map((g) => <li key={g[0].name}>{g[0].name}: {g.map((r) => `${r.gpo} = ${r.value}`).join('; ')}</li>)}</ul></div>}

          <div className="table-wrap">
            <table className="result compact gpo-table">
              <thead><tr><th>GPO and setting</th><th>Value</th><th>Intune</th><th>Notes</th></tr></thead>
              <tbody>
                {shown.map((r, i) => (
                  <tr key={i}>
                    <td><small className="muted">{r.gpo} · {r.scope}</small><br /><strong>{r.name}</strong>{r.category && <><br /><small className="muted">{r.category}</small></>}</td>
                    <td className="mono" style={{ maxWidth: 220 }}>{r.value}</td>
                    <td><span style={{ color: TONE[r.target] }}>●</span> {TARGET_LABEL[r.target]}{r.match !== 'exact' && <small className="muted"> (general guidance)</small>}<br />{r.intune}{r.csp && <><br /><code style={{ fontSize: 12, wordBreak: 'break-all' }}>{r.csp}</code></>}</td>
                    <td>{r.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Segmented label="Export" value={format} onChange={setFormat} options={[{ value: 'md', label: 'Migration report (Markdown)' }, { value: 'csv', label: 'All settings (CSV)' }]} />
          <OutputBox tool={TOOL} label={format === 'md' ? 'Markdown' : 'CSV'} value={format === 'md' ? toMarkdown(rows) : toCsv(rows)} filename={format === 'md' ? 'gpo-intune-migration.md' : 'gpo-intune-mapping.csv'} mime={format === 'csv' ? 'text/csv' : 'text/markdown'} minRows={10} />
        </>}
        {dxml.trim() && looksXml && rows.length === 0 && <div className="err-card" role="alert">No settings found. Make sure you exported with <code>-ReportType Xml</code>, not HTML.</div>}
      </> : <>
        <div className="tool-grid">
          <Field label="Search">{(id) => <input id={id} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. lockout, BitLocker, SeDebugPrivilege, Autoplay" />}</Field>
          <Field label="Area">{(id) => <select id={id} value={area} onChange={(e) => setArea(e.target.value)}><option value="">All areas</option>{AREAS.map((a) => <option key={a}>{a}</option>)}</select>}</Field>
          <Field label="Intune approach">{(id) => <select id={id} value={target} onChange={(e) => setTarget(e.target.value)}><option value="">Any</option>{(Object.keys(TARGET_LABEL) as Target[]).map((t) => <option key={t} value={t}>{TARGET_LABEL[t]}</option>)}</select>}</Field>
        </div>
        <p className="muted">{found.length} of {MAPPINGS.length} settings</p>
        <div className="ref-list">
          {found.map((m) => (
            <div key={m.id} className="ca-card">
              <strong>{m.gpo}</strong> <small className="muted">{m.area}{m.scope === 'user' ? ' · user' : ''}</small>
              <div><span style={{ color: TONE[m.target] }}>●</span> {TARGET_LABEL[m.target]}: {m.intune}</div>
              {m.csp && <code style={{ fontSize: 12, wordBreak: 'break-all' }}>{m.csp}</code>}
              {m.note && <p className="muted" style={{ margin: '4px 0 0' }}>{m.note}</p>}
            </div>
          ))}
        </div>
      </>}

      <p className="note">
        A planning aid alongside Intune’s own Group Policy analytics, which checks CSP support for your exact Windows build. Settings not in the list get general guidance by type: most Administrative Templates are in the Settings catalog under the same name.
        Don’t copy every GPO setting across: many exist for on-premises features, and Windows security defaults have improved. CSP paths from the Microsoft Policy CSP reference, last checked December 2026.
      </p>
    </div>
  )
}
