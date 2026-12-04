'use client'
import { Field, ToolBar, useUrlState, type ToolProps } from './kit'
import { category, portLabel, search } from './Ports.logic'
import { PORTS } from './Ports.data'

const TOOL = 'port-lookup'
const ENC = { yes: ['Encrypted', 'var(--lime)'], no: ['Cleartext', 'var(--rose)'], opt: ['Optional TLS', 'var(--amber)'], 'n/a': ['Depends', 'var(--muted)'] } as const

export default function Ports({ query }: ToolProps) {
  const [s, set] = useUrlState({ q: '' }, query)
  const rows = search(s.q)
  const n = /^\d+$/.test(s.q.trim()) ? Number(s.q.trim()) : null
  return (
    <div className="tool">
      <ToolBar tool={TOOL} onClear={() => set({ q: '' })} share />
      <Field label="Port number, range or service" hint="e.g. 3389, 1-1024, ldap, database, vpn">
        {(id) => <input id={id} className="mono" value={s.q} onChange={(e) => set({ q: e.target.value })} placeholder="443" autoFocus autoComplete="off" />}
      </Field>
      {n != null && <p className="muted" style={{ marginTop: -6 }}>{category(n)}</p>}
      <div className="table-wrap">
        <table className="result">
          <thead><tr><th>Port</th><th>Protocol</th><th>Service</th><th>Security</th><th>Notes</th></tr></thead>
          <tbody>{rows.map((p) => (
            <tr key={`${p.port}-${p.proto}-${p.service}`}>
              <td className="mono accent">{portLabel(p)}</td>
              <td className="mono">{p.proto === 'both' ? 'TCP+UDP' : p.proto.toUpperCase()}</td>
              <td><strong>{p.service}</strong><div className="muted" style={{ fontSize: 13 }}>{p.desc}</div></td>
              <td><span className="mono" style={{ color: ENC[p.enc][1], fontSize: 13 }}>● {ENC[p.enc][0]}</span></td>
              <td style={{ whiteSpace: 'normal', fontSize: 13.5 }}>{p.note ?? ''}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      {!rows.length && <p className="callout info"><strong>Not in our list</strong>On a server, see what is listening with <span className="mono">ss -tulpn</span> (Linux) or <span className="mono">Get-NetTCPConnection -LocalPort {s.q.trim() || 'N'} | Select OwningProcess</span> (Windows).</p>}
      <p className="note">{PORTS.length} common ports used in enterprise IT. Test whether one is reachable with <span className="mono">Test-NetConnection host -Port N</span> or <span className="mono">nc -vz host N</span>. The full official list is kept by IANA.</p>
    </div>
  )
}
