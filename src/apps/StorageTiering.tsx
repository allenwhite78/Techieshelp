'use client'
import { Field, OutputBox, Segmented, ToolBar, useUrlState, type ToolProps } from './kit'
import { DEFAULTS, applyCommand, calc, check, policy, type Cloud, type Inputs, type TierKey } from './StorageTiering.logic'

const TOOL = 'storage-lifecycle-savings'
const usd = (n: number) => `$${n.toLocaleString('en-GB', { maximumFractionDigits: 0 })}`

export default function StorageTiering({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(DEFAULTS as Inputs, query)
  const cloud = (s.cloud === 'aws' ? 'aws' : 'azure') as Cloud
  const i: Inputs = { ...s, cloud }
  const issues = check(i)
  const err = (f: keyof Inputs) => issues.filter((x) => x.field === f).map((x) => x.msg).join(' ') || null
  const r = calc(i)
  const num = (k: keyof Inputs, label: string, hint?: string) => (
    <Field label={label} hint={hint} error={err(k)}>{(id) => <input id={id} className="mono" inputMode="decimal" value={String(s[k])} aria-invalid={!!err(k)} onChange={(e) => set({ [k]: Math.max(0, Number(e.target.value) || 0) } as Partial<Inputs>)} />}</Field>
  )
  const name = (k: TierKey) => r.tiers.find((t) => t.key === k)!.name

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset()} share />
      <Segmented label="Cloud" value={cloud} onChange={(v) => set({ cloud: v })} options={[{ value: 'azure', label: 'Azure Blob Storage' }, { value: 'aws', label: 'Amazon S3' }]} />
      <div className="tool-grid" style={{ marginTop: 10 }}>
        {num('totalTB', 'Data stored (TB)')}
        <Field label="Prefix or folder (optional)" hint="Limit the policy to e.g. logs/ or backups/">{(id) => <input id={id} className="mono" value={s.prefix} onChange={(e) => set({ prefix: e.target.value.replace(/[^\w./-]/g, '') })} />}</Field>
      </div>
      <h3 className="tool-section-title">How old is the data? (% of total)</h3>
      <div className="tool-grid">
        {num('pct0_30', 'Under 30 days')}
        {num('pct30_90', '30–90 days')}
        {num('pct90_180', '90–180 days')}
        {num('pct180', 'Over 180 days')}
        {num('readPctCold', 'Older data read back each month (%)', 'Retrieval is charged per GB from cooler tiers')}
      </div>
      <h3 className="tool-section-title">Lifecycle policy (days since last modified; 0 = off)</h3>
      <div className="tool-grid">
        {num('coolAfter', `Move to ${name('cool')} after`)}
        {num('coldAfter', `Move to ${name('cold')} after`)}
        {num('archiveAfter', `Move to ${name('archive')} after`, cloud === 'azure' ? 'Archive is offline: reading needs a rehydrate that takes hours' : 'Deep Archive restores take up to 12 hours')}
        {num('deleteAfter', 'Delete after', 'Match your retention policy')}
      </div>
      {issues.length === 0 && (
        <>
          <div className="stat-row" aria-live="polite">
            <div className="stat"><span className="stat-label">All in {name('hot')}</span><span className="stat-value mono">{usd(r.before)}/mo</span></div>
            <div className="stat"><span className="stat-label">With the policy</span><span className="stat-value mono">{usd(r.after)}/mo</span></div>
            <div className="stat"><span className="stat-label">Saving</span><span className="stat-value mono">{usd(r.monthlySaving)}/mo ({r.pct.toFixed(0)}%)</span></div>
            <div className="stat"><span className="stat-label">Per year</span><span className="stat-value mono">{usd(r.annualSaving)}</span></div>
          </div>
          <div className="table-wrap">
            <table className="result compact">
              <thead><tr><th>Tier</th><th>Data</th><th>Storage $/GB-month</th><th>Retrieval $/GB</th><th>Minimum days</th></tr></thead>
              <tbody>{r.tiers.map((t) => <tr key={t.key}><td>{t.name}</td><td className="mono">{(r.byTier[t.key] / 1024).toFixed(1)} TB</td><td className="mono">{t.store}</td><td className="mono">{t.retrieve || '—'}</td><td className="mono">{t.minDays || '—'}</td></tr>)}</tbody>
            </table>
          </div>
          <OutputBox tool={TOOL} label="policy.json" value={policy(i)} filename="policy.json" mime="application/json" minRows={10} />
          <OutputBox tool={TOOL} label="Apply it" value={applyCommand(i)} minRows={1} wrap />
        </>
      )}
      <p className="note">Example list prices (USD, last checked Dec 2026) for one region with locally redundant storage; check your region’s pricing. Transaction charges, per-object overheads (small objects cost more in cooler tiers) and transition requests aren’t included. Moving data out of a tier before its minimum period costs the remaining days.</p>
    </div>
  )
}
