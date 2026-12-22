'use client'
import { useState } from 'react'
import { Field, OutputBox, Segmented, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { PRESETS, TYPES, TYPE_HELP, azureCli, check, lookupCommands, windowsDns, zoneFile, type Rec, type RecordType } from './DnsRecords.logic'

const TOOL = 'dns-record-generator'
type Draft = { domain: string; tenant: string; records: Rec[] }
const SAMPLE: Draft = { domain: 'contoso.com', tenant: 'contoso', records: [...PRESETS[7].build('contoso.com'), ...PRESETS[0].build('contoso.com'), ...PRESETS[4].build('contoso.com')] }
const blank = (type: RecordType = 'A'): Rec => ({ type, name: '', value: '', ttl: 3600, priority: 10, weight: 5, port: 443, caaFlag: 0, caaTag: 'issue' })

export default function DnsRecords(_: ToolProps) {
  const [d, setD, clear] = useLocalDraft<Draft>('dns-records', SAMPLE)
  const [format, setFormat] = useState<'zone' | 'azure' | 'windows' | 'check'>('zone')
  const issues = check(d.domain, d.records)
  const errors = issues.filter((i) => i.level === 'error')
  const up = (i: number, patch: Partial<Rec>) => setD((x) => ({ ...x, records: x.records.map((r, j) => (j === i ? { ...r, ...patch } : r)) }))
  const out = errors.length ? '' : format === 'zone' ? zoneFile(d.domain, d.records) : format === 'azure' ? azureCli(d.domain, d.records) : format === 'windows' ? windowsDns(d.domain, d.records) : lookupCommands(d.domain, d.records)

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setD(SAMPLE)} onClear={() => { clear(); setD({ domain: '', tenant: '', records: [] }) }} />
      <div className="tool-grid">
        <Field label="Zone (domain)" error={issues.find((i) => i.index === undefined && /zone name/.test(i.msg))?.msg ?? null}>
          {(id) => <input id={id} className="mono" value={d.domain} onChange={(e) => setD((x) => ({ ...x, domain: e.target.value.trim().toLowerCase().replace(/\.$/, '') }))} placeholder="contoso.com" />}
        </Field>
        <Field label="Microsoft 365 initial domain" hint="The part before .onmicrosoft.com, for the DKIM preset">
          {(id) => <input id={id} className="mono" value={d.tenant} onChange={(e) => setD((x) => ({ ...x, tenant: e.target.value.trim().toLowerCase() }))} placeholder="contoso" />}
        </Field>
      </div>
      <div className="field">
        <span className="field-label">Add a preset</span>
        <div className="pill-row">{PRESETS.map((p) => <button key={p.key} type="button" className="pill" onClick={() => setD((x) => ({ ...x, records: [...x.records, ...p.build(x.domain || 'contoso.com', x.tenant || 'contoso')] }))}>+ {p.label}</button>)}</div>
      </div>

      <div className="table-wrap">
        <table className="result compact dns-table">
          <thead><tr><th>Type</th><th>Name</th><th>Value</th><th>Extra</th><th>TTL</th><th><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>
            {d.records.map((r, i) => {
              const mine = issues.filter((x) => x.index === i)
              return (
                <tr key={i} className={mine.some((x) => x.level === 'error') ? 'bad' : ''}>
                  <td><select aria-label="Type" value={r.type} title={TYPE_HELP[r.type]} onChange={(e) => up(i, { type: e.target.value as RecordType })}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></td>
                  <td><input aria-label="Name" className="mono" value={r.name} placeholder="@" onChange={(e) => up(i, { name: e.target.value })} /></td>
                  <td>
                    <input aria-label="Value" className="mono" value={r.value} onChange={(e) => up(i, { value: e.target.value })} placeholder={r.type === 'A' ? '203.0.113.10' : r.type === 'TXT' ? 'v=spf1 …' : 'host.example.com'} />
                    {mine.map((x) => <small key={x.msg} className={x.level === 'error' ? 'err' : 'muted'} style={{ display: 'block' }}>{x.msg}</small>)}
                  </td>
                  <td className="dns-extra">
                    {(r.type === 'MX' || r.type === 'SRV') && <input aria-label="Priority" title="Priority" className="mono" inputMode="numeric" value={r.priority ?? 0} onChange={(e) => up(i, { priority: Number(e.target.value) || 0 })} />}
                    {r.type === 'SRV' && <><input aria-label="Weight" title="Weight" className="mono" inputMode="numeric" value={r.weight ?? 0} onChange={(e) => up(i, { weight: Number(e.target.value) || 0 })} /><input aria-label="Port" title="Port" className="mono" inputMode="numeric" value={r.port ?? 0} onChange={(e) => up(i, { port: Number(e.target.value) || 0 })} /></>}
                    {r.type === 'CAA' && <select aria-label="CAA tag" value={r.caaTag ?? 'issue'} onChange={(e) => up(i, { caaTag: e.target.value as Rec['caaTag'] })}><option>issue</option><option>issuewild</option><option>iodef</option></select>}
                  </td>
                  <td><input aria-label="TTL" className="mono" inputMode="numeric" value={r.ttl} onChange={(e) => up(i, { ttl: Number(e.target.value) || 0 })} style={{ width: 76 }} /></td>
                  <td><button type="button" className="btn ghost sm" aria-label="Remove record" onClick={() => setD((x) => ({ ...x, records: x.records.filter((_, j) => j !== i) }))}>✕</button></td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <div className="pill-row"><button type="button" className="btn ghost sm" onClick={() => setD((x) => ({ ...x, records: [...x.records, blank()] }))}>+ Add record</button></div>
      {issues.filter((i) => i.index === undefined && !/zone name/.test(i.msg)).map((i) => <p key={i.msg} className="err">{i.msg}</p>)}

      <Segmented label="Output" value={format} onChange={setFormat} options={[{ value: 'zone', label: 'BIND zone file' }, { value: 'azure', label: 'Azure CLI' }, { value: 'windows', label: 'Windows DNS PowerShell' }, { value: 'check', label: 'Check commands' }]} />
      <OutputBox tool={TOOL} label={format === 'zone' ? `${d.domain || 'zone'}.zone` : 'Commands'} value={out} placeholder={errors.length ? 'Fix the highlighted records to generate the output.' : undefined} filename={format === 'zone' ? `${d.domain || 'zone'}.zone` : format === 'windows' ? 'dns-records.ps1' : 'dns-records.sh'} minRows={10} />
      <p className="note">Names are relative to the zone: use @ for the domain itself and “www”, not “www.contoso.com”. Most DNS hosts (Cloudflare, Route 53, GoDaddy) can import a BIND zone file. Your records stay in this browser.</p>
    </div>
  )
}
