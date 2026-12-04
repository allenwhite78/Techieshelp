'use client'
import { Check, Field, Segmented, ToolBar, useUrlState, type ToolProps } from './kit'
import { DEFAULTS, estimate, fmtHours, type Inputs } from './Backup.logic'

const TOOL = 'backup-retention-calculator'
const tb = (v: number) => (v >= 100 ? `${v.toFixed(0)} TB` : `${v.toFixed(1)} TB`)

export default function Backup({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(DEFAULTS, query)
  const r = estimate(s)
  const num = (k: keyof Inputs, label: string, hint?: string, step = 1, max?: number) => (
    <Field label={label} hint={hint}>{(id) => <input id={id} className="mono" type="number" min={0} max={max} step={step} value={s[k] as number} onChange={(e) => set({ [k]: Math.max(0, Number(e.target.value) || 0) } as Partial<Inputs>)} />}</Field>
  )
  const window8 = r.incHours <= 8
  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset(DEFAULTS)} share />
      <div className="tool-grid">
        {num('dataTB', 'Data to protect (TB)', undefined, 0.1)}
        {num('changePct', 'Daily change %', '1–5% is typical for file servers and VMs; databases more', 0.1, 100)}
        {num('reduction', 'Compression and dedupe ratio', '2 = halves the size. 1.5–3 for mixed data; ~1 for media and encrypted files', 0.1)}
        {num('growthPct', 'Data growth % a year')}
      </div>
      <div className="field"><span className="field-label">Retention</span>
        <Segmented label="Retention scheme" value={s.scheme} onChange={(scheme) => set({ scheme })} options={[{ value: 'gfs', label: 'GFS (daily, weekly, monthly, yearly)' }, { value: 'simple', label: 'Keep N days' }]} />
      </div>
      {s.scheme === 'simple' ? <div className="tool-grid">{num('days', 'Restore points (days)')}</div> : (
        <>
          <div className="tool-grid">{num('daily', 'Daily')}{num('weekly', 'Weekly')}{num('monthly', 'Monthly')}{num('yearly', 'Yearly')}</div>
          <Segmented label="How fulls are stored" value={s.storage} onChange={(storage) => set({ storage })} options={[{ value: 'block-clone', label: 'Block cloning / dedupe' }, { value: 'full-copies', label: 'Separate full copies' }]} />
          <small className="muted" style={{ display: 'block', margin: '6px 0 12px' }}>{s.storage === 'block-clone' ? 'ReFS / XFS block cloning, dedupe appliances and most cloud backup only store the changed blocks for each weekly, monthly and yearly point.' : 'Every weekly, monthly and yearly point is a complete copy (e.g. tape, or plain disk without block cloning).'}</small>
        </>
      )}
      <div className="tool-grid">
        {num('mbps', 'Link speed (Mbit/s)', 'To the backup target or off-site copy')}
        {num('linkEfficiency', 'Usable % of the link', 'Protocol overhead and other traffic; 60–80% is realistic', 1, 100)}
        <div className="field"><Check label="Keep an off-site copy" checked={s.offsite} onChange={(offsite) => set({ offsite })} hint="3-2-1: three copies, two media, one off-site (ideally immutable)" /></div>
      </div>

      <div className="callout tip" aria-live="polite">
        <strong>About {tb(r.totalTB)} of backup storage</strong>
        {r.points} restore points. Allow another {tb(r.growthTB)} for a year’s growth.
      </div>
      <div className="table-wrap"><table className="result">
        <thead><tr><th>Component</th><th>Storage</th></tr></thead>
        <tbody>{r.breakdown.map((b) => <tr key={b.label}><td>{b.label}</td><td className="mono">{tb(b.tb)}</td></tr>)}</tbody>
      </table></div>
      <dl className="decode" style={{ marginTop: 14 }}>
        <dt>First full backup</dt><dd>{tb(r.fullTB)} · {fmtHours(r.fullHours)} at {s.mbps} Mbit/s</dd>
        <dt>Daily incremental</dt><dd>{tb(r.incTB)} · {fmtHours(r.incHours)}{window8 ? '' : ' (longer than an 8-hour overnight window)'}</dd>
      </dl>
      {r.fullHours > 72 && <p className="callout warning"><strong>Seeding over the network will take {fmtHours(r.fullHours)}</strong>Consider seeding the first full on a disk or a cloud data box, then sending only incrementals.</p>}
      <p className="note">Weekly, monthly and yearly points store the unique data changed since the previous point, assuming changes are spread across the data (repeat changes to the same blocks aren’t counted twice). Real change varies by workload, so add a 20–30% safety margin. Calculated in your browser.</p>
    </div>
  )
}
