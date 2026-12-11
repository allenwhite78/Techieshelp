'use client'
import { useState } from 'react'
import Link from '../components/Link'
import { Field, OutputBox, Segmented, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { EMPTY, LEVELS, PROTOCOLS, SAMPLE, analyse, document, firewall, flowStatus, matrix, type Plan, type Proto, type Zone } from './OtSeg.logic'

const TOOL = 'ot-segmentation-planner'
const COL = { bad: 'var(--rose)', warn: 'var(--amber)', ok: 'var(--lime)' }

function Diagram({ p }: { p: Plan }) {
  const W = 680, band = 58, top = 6
  const levels = LEVELS.filter((l) => p.zones.some((z) => z.level === l.level))
  const pos = new Map<string, { x: number; y: number; w: number }>()
  levels.forEach((l, row) => {
    const zs = p.zones.filter((z) => z.level === l.level)
    const w = Math.min(200, (W - 180) / zs.length - 12)
    zs.forEach((z, i) => pos.set(z.id, { x: 170 + i * (w + 12), y: top + row * band + 10, w }))
  })
  const H = top + levels.length * band + 6
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="bc-chart" role="img" aria-label="Zones by Purdue level with conduits">
      <defs>{(['bad', 'warn', 'ok'] as const).map((k) => <marker key={k} id={`ot-arrow-${k}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill={COL[k]} /></marker>)}</defs>
      {levels.map((l, row) => <g key={l.level}><rect x={0} y={top + row * band} width={W} height={band - 4} fill="currentColor" opacity={row % 2 ? 0.03 : 0.06} rx={6} /><text x={10} y={top + row * band + band / 2} fontSize="12" fill="currentColor" opacity={0.75}>{l.label}</text></g>)}
      {p.flows.map((f, i) => {
        const a = pos.get(f.from), b = pos.get(f.to)
        if (!a || !b) return null
        const st = flowStatus(p, i)
        const ax = a.x + a.w / 2 + (i % 3 - 1) * 14, bx = b.x + b.w / 2 + (i % 3 - 1) * 14
        const ay = a.y + (b.y > a.y ? 34 : 0), by = b.y + (b.y > a.y ? 0 : 34)
        const same = a.y === b.y
        const d = same ? `M${ax},${a.y + 34} C${ax},${a.y + 52} ${bx},${b.y + 52} ${bx},${b.y + 34}` : `M${ax},${ay} C${ax},${(ay + by) / 2} ${bx},${(ay + by) / 2} ${bx},${by}`
        return <path key={i} d={d} fill="none" stroke={COL[st]} strokeWidth={st === 'ok' ? 1.6 : 2.4} strokeDasharray={st === 'bad' ? '5 4' : undefined} markerEnd={`url(#ot-arrow-${st})`}><title>{`${i + 1}. ${f.purpose}`}</title></path>
      })}
      {p.zones.map((z) => { const q = pos.get(z.id); return q ? <g key={z.id}><rect x={q.x} y={q.y} width={q.w} height={34} rx={6} fill="var(--bg, #0b0f14)" stroke={z.safety ? 'var(--rose)' : 'currentColor'} strokeOpacity={z.safety ? 1 : 0.4} /><text x={q.x + q.w / 2} y={q.y + 15} textAnchor="middle" fontSize="12" fill="currentColor">{z.name.length > 28 ? z.name.slice(0, 27) + '…' : z.name}</text><text x={q.x + q.w / 2} y={q.y + 28} textAnchor="middle" fontSize="10" fill="currentColor" opacity={0.6}>SL {z.sl}{z.safety ? ' · safety' : ''}</text></g> : null })}
    </svg>
  )
}

export default function OtSeg(_: ToolProps) {
  // Network designs are sensitive, so they're kept in this browser only.
  const [p, setP, clear] = useLocalDraft<Plan>(TOOL, EMPTY)
  const [out, setOut] = useState<'doc' | 'fw'>('doc')
  const set = (q: Partial<Plan>) => setP({ ...p, ...q })
  const upZ = (i: number, q: Partial<Zone>) => set({ zones: p.zones.map((z, k) => (k === i ? { ...z, ...q } : z)) })
  const fs = analyse(p)
  const m = matrix(p)
  const zoneSel = (v: string, on: (v: string) => void, label: string) => <select aria-label={label} value={v} onChange={(e) => on(e.target.value)}><option value="">Zone…</option>{m.zones.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}</select>
  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setP(SAMPLE)} onClear={clear} />
      <Field label="Site">{(id) => <input id={id} value={p.site} onChange={(e) => set({ site: e.target.value })} />}</Field>

      <h3>Zones</h3>
      <div className="ha-list">
        {p.zones.map((z, i) => (
          <div key={i} className="ha-row">
            <input aria-label="Zone name" value={z.name} onChange={(e) => upZ(i, { name: e.target.value })} />
            <select aria-label="Purdue level" value={z.level} onChange={(e) => upZ(i, { level: Number(e.target.value) })}>{LEVELS.map((l) => <option key={l.level} value={l.level}>{l.label}</option>)}</select>
            <select aria-label="Target security level" value={z.sl} onChange={(e) => upZ(i, { sl: Number(e.target.value) as Zone['sl'] })}>{[1, 2, 3, 4].map((n) => <option key={n} value={n}>SL-T {n}</option>)}</select>
            <label className="ha-for"><input type="checkbox" checked={z.safety} onChange={(e) => upZ(i, { safety: e.target.checked })} /> safety system</label>
            <button type="button" className="btn ghost sm" aria-label={`Remove ${z.name}`} onClick={() => set({ zones: p.zones.filter((_, k) => k !== i), assets: p.assets.filter((a) => a.zone !== z.id), flows: p.flows.filter((f) => f.from !== z.id && f.to !== z.id) })}>✕</button>
          </div>
        ))}
        <button type="button" className="btn ghost sm" onClick={() => set({ zones: [...p.zones, { id: `z${Date.now().toString(36)}`, name: `Zone ${p.zones.length + 1}`, level: 2, sl: 2, safety: false }] })}>+ Zone</button>
      </div>

      <h3>Assets</h3>
      <div className="ha-list">
        {p.assets.map((a, i) => (
          <div key={i} className="ha-row">
            <input aria-label="Asset name" value={a.name} onChange={(e) => set({ assets: p.assets.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)) })} />
            <input aria-label="Asset type" value={a.kind} placeholder="PLC, HMI, historian…" onChange={(e) => set({ assets: p.assets.map((x, k) => (k === i ? { ...x, kind: e.target.value } : x)) })} />
            {zoneSel(a.zone, (v) => set({ assets: p.assets.map((x, k) => (k === i ? { ...x, zone: v } : x)) }), 'Zone')}
            <button type="button" className="btn ghost sm" aria-label={`Remove ${a.name}`} onClick={() => set({ assets: p.assets.filter((_, k) => k !== i) })}>✕</button>
          </div>
        ))}
        <button type="button" className="btn ghost sm" onClick={() => set({ assets: [...p.assets, { name: '', zone: p.zones[0]?.id ?? '', kind: '' }] })}>+ Asset</button>
      </div>

      <h3>Flows (conduits)</h3>
      <div className="ha-list">
        {p.flows.map((f, i) => {
          const st = flowStatus(p, i)
          return (
            <div key={i} className="ha-row" style={{ borderLeft: `3px solid ${COL[st]}`, paddingLeft: 8 }}>
              <span className="mono muted">{i + 1}</span>
              {zoneSel(f.from, (v) => set({ flows: p.flows.map((x, k) => (k === i ? { ...x, from: v } : x)) }), 'From zone')}
              <span>→</span>
              {zoneSel(f.to, (v) => set({ flows: p.flows.map((x, k) => (k === i ? { ...x, to: v } : x)) }), 'To zone')}
              <select aria-label="Protocol" value={f.proto} onChange={(e) => set({ flows: p.flows.map((x, k) => (k === i ? { ...x, proto: e.target.value as Proto } : x)) })}>{PROTOCOLS.map((x) => <option key={x.key} value={x.key}>{x.label} ({x.port})</option>)}</select>
              <input aria-label="Purpose" value={f.purpose} placeholder="Purpose" onChange={(e) => set({ flows: p.flows.map((x, k) => (k === i ? { ...x, purpose: e.target.value } : x)) })} />
              <button type="button" className="btn ghost sm" aria-label="Remove flow" onClick={() => set({ flows: p.flows.filter((_, k) => k !== i) })}>✕</button>
            </div>
          )
        })}
        <button type="button" className="btn ghost sm" disabled={p.zones.length < 2} onClick={() => set({ flows: [...p.flows, { from: p.zones[0]?.id ?? '', to: p.zones[1]?.id ?? '', proto: 'opcua', purpose: '' }] })}>+ Flow</button>
      </div>

      {p.zones.length > 0 && <><h3>Diagram</h3><Diagram p={p} /><p className="vram-legend"><span style={{ background: COL.ok }} />Allowed <span style={{ background: COL.warn }} />Review <span style={{ background: COL.bad }} />Not allowed</p></>}

      <h3>Findings</h3>
      <ul className="itb-checks">{fs.length ? fs.map((f, i) => <li key={i} className={f.level === 'bad' ? 'warn' : f.level === 'warn' ? 'warn' : 'info'}>{f.flow !== undefined ? <b className="mono">{f.flow + 1}. </b> : null}{f.text}</li>) : <li className="ok">Every flow connects adjacent levels with suitable protocols.</li>}</ul>

      {m.zones.length > 1 && (
        <>
          <h3>Allowed-flow matrix</h3>
          <div className="table-wrap"><table className="result compact ot-matrix">
            <thead><tr><th>From \ To</th>{m.zones.map((z) => <th key={z.id}>{z.name}</th>)}</tr></thead>
            <tbody>{m.zones.map((a) => <tr key={a.id}><th>{a.name}</th>{m.zones.map((b) => { const c = m.cell(a.id, b.id); return <td key={b.id} className="mono">{a.id === b.id ? '·' : c.map(({ f, i }) => <span key={i} style={{ color: COL[flowStatus(p, i)] }}>{PROTOCOLS.find((x) => x.key === f.proto)!.label.split(' ')[0]} </span>)}</td> })}</tr>)}</tbody>
          </table></div>
        </>
      )}
      <Segmented label="Output" value={out} onChange={setOut} options={[{ value: 'doc', label: 'Zones and conduits document' }, { value: 'fw', label: 'Firewall rule outline' }]} />
      {out === 'doc' ? <OutputBox tool={TOOL} label="Markdown" value={document(p)} filename="ot-zones-conduits.md" mime="text/markdown" minRows={14} wrap /> : <OutputBox tool={TOOL} label="Rules" value={firewall(p)} filename="ot-firewall-outline.txt" minRows={12} />}
      <p className="note">Based on the Purdue reference model and the zones and conduits approach of IEC 62443-3-2, with security level targets (SL 1–4) from IEC 62443-3-3. Every conduit should be explicitly allowed, logged, and pass through the industrial DMZ when it connects IT and OT; everything else is denied. Saved in this browser only. For Modbus troubleshooting, see the <Link href="/apps/modbus-decoder">Modbus register decoder</Link>.</p>
    </div>
  )
}
