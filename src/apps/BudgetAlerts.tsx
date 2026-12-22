'use client'
import { Field, OutputBox, Segmented, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { DEFAULT_THRESHOLDS, alertAmounts, filename, generate, validate, type Cloud, type Format, type Period, type Spec, type Threshold } from './BudgetAlerts.logic'

const TOOL = 'budget-alert-generator'
const nextMonth = () => {
  const d = new Date()
  d.setUTCDate(1)
  d.setUTCMonth(d.getUTCMonth() + 1)
  return d.toISOString().slice(0, 7)
}
const sample = (): Spec => ({
  cloud: 'azure', format: 'cli', name: 'prod-monthly', amount: 5000, currency: 'GBP', period: 'monthly', start: nextMonth(),
  thresholds: DEFAULT_THRESHOLDS, emails: 'finops@contoso.com, platform-team@contoso.com', resourceGroup: '', billingAccount: '', project: '',
})
const CURRENCY: Record<Cloud, string> = { azure: 'GBP', aws: 'USD', gcp: 'GBP' }

export default function BudgetAlerts(_: ToolProps) {
  // Email addresses and account IDs stay in this browser only.
  const [s, setS, clear] = useLocalDraft<Spec>('budget', sample())
  const set = (p: Partial<Spec>) => setS((x) => ({ ...x, ...p }))
  const setT = (i: number, p: Partial<Threshold>) => set({ thresholds: s.thresholds.map((t, j) => (j === i ? { ...t, ...p } : t)) })
  const setCloud = (c: Cloud) => set({ cloud: c, format: c !== 'azure' && s.format === 'bicep' ? 'terraform' : s.format, currency: s.currency === CURRENCY[s.cloud] ? CURRENCY[c] : s.currency })
  const errs = validate(s)
  const money = (v: number) => v.toLocaleString('en-GB', { style: 'currency', currency: /^[A-Z]{3}$/.test(s.currency) ? s.currency : 'GBP', maximumFractionDigits: 0 })

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setS(sample())} onClear={clear} />
      <Segmented label="Cloud" value={s.cloud} onChange={setCloud} options={[{ value: 'azure', label: 'Azure' }, { value: 'aws', label: 'AWS' }, { value: 'gcp', label: 'Google Cloud' }]} />
      <Segmented label="Output" value={s.format} onChange={(v: Format) => set({ format: v })} options={[{ value: 'cli', label: s.cloud === 'gcp' ? 'gcloud' : s.cloud === 'aws' ? 'AWS CLI' : 'Azure CLI' }, { value: 'terraform', label: 'Terraform' }, ...(s.cloud === 'azure' ? [{ value: 'bicep' as Format, label: 'Bicep' }] : [])]} />

      <div className="tool-grid">
        <Field label="Budget name">{(id) => <input id={id} value={s.name} onChange={(e) => set({ name: e.target.value })} />}</Field>
        <Field label="Amount">{(id) => <input id={id} className="mono" inputMode="decimal" value={String(s.amount)} onChange={(e) => set({ amount: Number(e.target.value.replace(/[,\s]/g, '')) || 0 })} />}</Field>
        <Field label="Currency" hint={s.cloud === 'aws' ? 'Must match your billing currency, usually USD' : 'Must match your billing currency'}>{(id) => <input id={id} className="mono" maxLength={3} value={s.currency} onChange={(e) => set({ currency: e.target.value.toUpperCase() })} />}</Field>
        <Field label="Period">{(id) => <select id={id} value={s.period} onChange={(e) => set({ period: e.target.value as Period })}><option value="monthly">Monthly</option><option value="quarterly">Quarterly</option><option value="annual">Annual</option></select>}</Field>
        <Field label="Start month">{(id) => <input id={id} type="month" value={s.start} onChange={(e) => set({ start: e.target.value })} />}</Field>
        {s.cloud === 'azure' && <Field label="Resource group" hint="Leave empty for the whole subscription">{(id) => <input id={id} value={s.resourceGroup} onChange={(e) => set({ resourceGroup: e.target.value.trim() })} />}</Field>}
        {s.cloud === 'gcp' && <>
          <Field label="Billing account ID">{(id) => <input id={id} className="mono" placeholder="012345-6789AB-CDEF01" value={s.billingAccount} onChange={(e) => set({ billingAccount: e.target.value.trim() })} />}</Field>
          <Field label="Project ID" hint="Leave empty for the whole billing account">{(id) => <input id={id} className="mono" value={s.project} onChange={(e) => set({ project: e.target.value.trim() })} />}</Field>
        </>}
      </div>
      <Field label="Alert emails" hint={s.cloud === 'gcp' ? 'Optional: billing admins are emailed anyway' : 'Comma-separated; use a team mailbox'}>{(id) => <input id={id} value={s.emails} onChange={(e) => set({ emails: e.target.value })} />}</Field>

      <div className="table-wrap">
        <table className="result compact">
          <thead><tr><th>Alert at</th><th>Based on</th><th>Fires at</th><th><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>
            {s.thresholds.map((t, i) => (
              <tr key={i}>
                <td><input aria-label={`Threshold ${i + 1} percent`} type="number" min={1} max={1000} value={t.pct} onChange={(e) => setT(i, { pct: Number(e.target.value) || 0 })} style={{ width: 90 }} /> %</td>
                <td><select aria-label={`Threshold ${i + 1} basis`} value={t.forecast ? 'f' : 'a'} onChange={(e) => setT(i, { forecast: e.target.value === 'f' })}><option value="a">Actual spend</option><option value="f">Forecast spend</option></select></td>
                <td className="mono">{money((s.amount * t.pct) / 100)}</td>
                <td><button type="button" className="btn ghost sm" aria-label={`Remove threshold ${i + 1}`} onClick={() => set({ thresholds: s.thresholds.filter((_, j) => j !== i) })}>✕</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="pill-row">
        <button type="button" className="btn ghost sm" onClick={() => set({ thresholds: [...s.thresholds, { pct: 90, forecast: false }] })}>+ Threshold</button>
        <button type="button" className="btn ghost sm" onClick={() => set({ thresholds: DEFAULT_THRESHOLDS })}>Reset to 50 / 80 / 100 + forecast</button>
      </div>

      {errs.length > 0 ? <div className="err-card" role="alert"><ul style={{ margin: 0, paddingLeft: 20 }}>{errs.map((e) => <li key={e}>{e}</li>)}</ul></div> : <>
        <p className="muted">Alerts: {alertAmounts(s).map((a) => `${money(a.value)} ${a.forecast ? 'forecast' : 'spent'}`).join(' · ')}</p>
        <OutputBox tool={TOOL} label={s.format === 'cli' ? 'Script' : s.format === 'bicep' ? 'Bicep' : 'Terraform'} value={generate(s)} filename={filename(s)} minRows={16} />
      </>}
      <p className="note">
        Budgets alert; they don’t stop spending. Cost data lags by up to a day, so a forecast alert at 100% gives the earliest warning. Pair budgets with anomaly detection (Azure cost anomaly alerts, AWS Cost Anomaly Detection) to catch sudden spikes.
        Your inputs are saved in this browser only.
      </p>
    </div>
  )
}
