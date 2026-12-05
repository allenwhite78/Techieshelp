'use client'
import { Field, ToolBar, useUrlState, type ToolProps } from './kit'
import { DISKS, RAID, calculate, cloudOptions, fmt } from './StorageIops.logic'

const TOOL = 'storage-iops-calculator'
const DEFAULTS = { iops: 5000, blockKb: 8, readPct: 70, raid: 'raid5', disk: 'hdd10', capacityTb: 10, diskTb: 2.4 }
const PROFILES: [string, number, number][] = [['SQL Server OLTP', 8, 70], ['File server', 64, 80], ['VDI (steady state)', 4, 20], ['Backup target', 256, 10], ['Exchange / mail', 32, 60], ['Logs / streaming', 128, 5]]

export default function StorageIops({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(DEFAULTS, query)
  const r = calculate(s)
  const cloud = cloudOptions(s.iops, r.mbps)
  const num = (k: keyof typeof DEFAULTS, label: string, hint?: string) => (
    <Field label={label} hint={hint}>{(id) => <input id={id} className="mono" inputMode="decimal" value={String(s[k])} onChange={(e) => set({ [k]: Number(e.target.value.replace(',', '.')) || 0 } as never)} />}</Field>
  )

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset(DEFAULTS)} share />
      <div className="field">
        <span className="field-label">Workload profile</span>
        <div className="pill-row">{PROFILES.map(([l, b, rd]) => <button key={l} type="button" className={`pill ${s.blockKb === b && s.readPct === rd ? 'on' : ''}`} onClick={() => set({ blockKb: b, readPct: rd })}>{l}</button>)}</div>
      </div>
      <div className="tool-grid">
        {num('iops', 'Required IOPS', 'Peak front-end IOPS the application needs')}
        {num('blockKb', 'Block size (KB)', '4–8 KB databases, 64 KB+ sequential')}
        {num('readPct', 'Reads (%)', 'The rest are writes')}
      </div>

      <div className="stat-row">
        <div className="stat"><span className="stat-label">Throughput</span><span className="stat-value mono">{fmt(r.mbps, 1)} MB/s</span></div>
        <div className="stat"><span className="stat-label">Read / write IOPS</span><span className="stat-value mono">{fmt(r.frontRead)} / {fmt(r.frontWrite)}</span></div>
        <div className="stat"><span className="stat-label">Back-end IOPS ({RAID[s.raid]?.label})</span><span className="stat-value mono">{fmt(r.backend)}</span></div>
      </div>

      <h3>On-premises array</h3>
      <div className="tool-grid">
        <Field label="RAID level">{(id) => <select id={id} value={s.raid} onChange={(e) => set({ raid: e.target.value })}>{Object.entries(RAID).map(([k, v]) => <option key={k} value={k}>{v.label} (write penalty {v.penalty})</option>)}</select>}</Field>
        <Field label="Disk type">{(id) => <select id={id} value={s.disk} onChange={(e) => set({ disk: e.target.value })}>{Object.entries(DISKS).map(([k, v]) => <option key={k} value={k}>{v.label} (~{v.iops.toLocaleString()} IOPS)</option>)}</select>}</Field>
        {num('capacityTb', 'Usable capacity needed (TB)')}
        {num('diskTb', 'Disk size (TB)')}
      </div>
      <div className="stat-row">
        <div className="stat"><span className="stat-label">Disks needed</span><span className="stat-value mono">{r.disks}</span></div>
        <div className="stat"><span className="stat-label">Sized by</span><span className="stat-value">{r.bottleneck === 'iops' ? 'Performance' : 'Capacity'}</span></div>
        <div className="stat"><span className="stat-label">Usable capacity</span><span className="stat-value mono">{fmt(r.usableTb, 1)} TB</span></div>
        <div className="stat"><span className="stat-label">Array can deliver</span><span className="stat-value mono">{fmt(r.arrayIops)} IOPS</span></div>
      </div>
      <p className="muted">{r.disksForIops} disks for performance, {r.disksForCapacity} for capacity. {s.raid === 'raid5' && s.disk.startsWith('hdd') && s.diskTb >= 2 ? 'RAID 5 with large spinning disks risks a second failure during a long rebuild: consider RAID 6 or RAID 10 (see the RAID calculator).' : ''}</p>

      <h3>Cloud disks for {fmt(s.iops)} IOPS and {fmt(r.mbps, 0)} MB/s</h3>
      <div className="table-wrap">
        <table className="result compact">
          <thead><tr><th>Cloud</th><th>Disk</th><th>IOPS</th><th>MB/s</th><th>Notes</th></tr></thead>
          <tbody>{cloud.map((c) => <tr key={c.name} className={c.fits ? '' : 'dim'}><td>{c.cloud}</td><td>{c.name}</td><td className="mono">{c.iops}</td><td className="mono">{c.mbps}</td><td style={{ whiteSpace: 'normal', minWidth: 220 }}>{c.note}</td></tr>)}</tbody>
        </table>
      </div>
      <p className="note">Rules of thumb: real drive IOPS depend on model, queue depth and block size, and controller caches and SSD tiers change the picture. Measure with diskspd (Windows) or fio (Linux) before buying. Cloud limits from Microsoft, AWS and Google documentation, December 2026; the VM or instance also has its own disk IOPS and throughput cap.</p>
    </div>
  )
}
