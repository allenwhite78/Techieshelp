'use client'
import { Field, ToolBar, useUrlState, type ToolProps } from './kit'
import { LEVELS, calc, parityLeftAfterOneFailure, rebuildReadTB, ureRisk, type Level } from './Raid.logic'

const TOOL = 'raid-calculator'
const SAMPLE = { drives: 6, size: 12, groups: 2, ure: '15', ssd: false }

export default function Raid({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(SAMPLE, query)
  const ure = s.ure === '14' ? 1e14 : s.ure === '16' ? 1e16 : 1e15
  const rows = LEVELS.map((l) => ({ l, r: calc(l.key as Level, s.drives, s.size, s.groups) }))
  const maxUsable = Math.max(...rows.map((x) => x.r.usableTB), 1)
  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset(SAMPLE)} share />
      <div className="tool-grid">
        <Field label="Number of drives">{(id) => <input id={id} className="mono" type="number" min={1} max={256} value={s.drives} onChange={(e) => set({ drives: Math.max(1, Math.min(256, Number(e.target.value) || 1)) })} />}</Field>
        <Field label="Drive size (TB, as sold)">{(id) => <input id={id} className="mono" type="number" min={0.1} step={0.1} value={s.size} onChange={(e) => set({ size: Math.max(0.1, Number(e.target.value) || 1) })} />}</Field>
        <Field label="Groups (RAID 50/60)">{(id) => <input id={id} className="mono" type="number" min={2} max={32} value={s.groups} onChange={(e) => set({ groups: Math.max(2, Number(e.target.value) || 2) })} />}</Field>
        <Field label="Drive error rate (URE)" hint="From the spec sheet: 1 in 10^14 consumer HDD, 10^15 enterprise, 10^16+ most SSDs">{(id) => <select id={id} value={s.ure} onChange={(e) => set({ ure: e.target.value })}><option value="14">1 in 10^14 bits</option><option value="15">1 in 10^15 bits</option><option value="16">1 in 10^16 bits</option></select>}</Field>
      </div>
      <p className="muted">Raw: {(s.drives * s.size).toFixed(1)} TB ({((s.drives * s.size * 1e12) / 2 ** 40).toFixed(1)} TiB, which is what most operating systems show).</p>
      <div className="table-wrap">
        <table className="result">
          <thead><tr><th>Layout</th><th>Usable</th><th>Survives</th><th>Large reads / small writes*</th><th>Rebuild risk</th><th style={{ width: '14%' }} aria-hidden="true"></th></tr></thead>
          <tbody>{rows.map(({ l, r }) => {
            // A layout the drive count can't make: same row shape as the others (name, note, then the reason).
            if (r.error) return <tr key={l.key} className="dim"><td><strong>{l.name}</strong><div className="muted" style={{ fontSize: 12.5, whiteSpace: 'normal' }}>{l.note}</div></td><td colSpan={4} className="muted" style={{ whiteSpace: 'normal' }}>{r.error}.</td><td aria-hidden="true" /></tr>
            const risk = ureRisk(rebuildReadTB(l.key as Level, s.drives, s.size, s.groups), ure)
            const left = parityLeftAfterOneFailure(l.key as Level, s.drives)
            return (
              <tr key={l.key}>
                <td><strong>{l.name}</strong><div className="muted" style={{ fontSize: 12.5, whiteSpace: 'normal' }}>{l.note}</div></td>
                <td className="mono">{r.usableTB.toFixed(1)} TB<div className="muted">{r.usableTiB.toFixed(1)} TiB · {Math.round(r.efficiency * 100)}%</div></td>
                <td style={{ whiteSpace: 'normal', fontSize: 13.5 }}>{r.tolerance}</td>
                <td className="mono">{r.read.toFixed(1)}× / {r.write.toFixed(1)}×</td>
                <td className="mono" style={{ fontSize: 13, whiteSpace: 'normal', color: left === 0 && risk > 0.2 ? 'var(--rose)' : undefined }}>{l.key === 'raid0' ? '—' : left === 0 ? `${Math.round(risk * 100)}% chance of a read error during rebuild${l.key.startsWith('raidz') ? ' (ZFS names the damaged files)' : ''}` : 'Still protected during rebuild'}</td>
                <td aria-hidden="true"><div className="bar" style={{ width: `${(r.usableTB / maxUsable) * 100}%` }} /></td>
              </tr>
            )
          })}</tbody>
        </table>
      </div>
      <p className="note">*Rough multiples of one drive: throughput for large reads, and IOPS for small random writes, where parity costs the most. Controllers, caches and large sequential writes change the picture. Rebuild risk is the chance of an unrecoverable read error while reading the surviving data, based on the drive’s rated error rate. RAID is not a backup. Calculated in your browser.</p>
    </div>
  )
}
