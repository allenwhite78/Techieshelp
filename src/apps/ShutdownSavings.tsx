'use client'
import { Field, OutputBox, Segmented, ToolBar, useUrlState, type ToolProps } from './kit'
import { DEFAULTS, calc, check, setup, type Inputs } from './ShutdownSavings.logic'

const TOOL = 'dev-test-shutdown-savings'
const money = (c: string, n: number) => `${c}${n.toLocaleString('en-GB', { maximumFractionDigits: 0 })}`

export default function ShutdownSavings({ query }: ToolProps) {
  const [s, set, reset] = useUrlState({ ...DEFAULTS, cloud: 'azure' }, query)
  const i: Inputs = s
  const issues = check(i)
  const err = (f: keyof Inputs) => issues.find((x) => x.field === f)?.msg ?? null
  const r = calc(i)
  const cmds = setup(i)
  const num = (k: 'vms' | 'hourly' | 'storageMonthly', label: string, hint?: string) => (
    <Field label={label} hint={hint} error={err(k)}>
      {(id) => <input id={id} className="mono" inputMode="decimal" value={String(s[k])} aria-invalid={!!err(k)} onChange={(e) => set({ [k]: Number(e.target.value) || 0 } as never)} />}
    </Field>
  )

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset()} share />
      <div className="tool-grid">
        {num('vms', 'Non-production VMs')}
        {num('hourly', `Compute price per VM per hour (${s.currency})`, 'Pay-as-you-go price for the VM size, without disks')}
        {num('storageMonthly', `Disk cost per VM per month (${s.currency})`, 'Still charged while the VM is stopped')}
        <Field label="Currency symbol">{(id) => <input id={id} className="mono" maxLength={3} value={s.currency} onChange={(e) => set({ currency: e.target.value })} />}</Field>
        <Field label="Start of day" error={err('start')}>{(id) => <input id={id} className="mono" value={s.start} aria-invalid={!!err('start')} onChange={(e) => set({ start: e.target.value })} placeholder="07:00" />}</Field>
        <Field label="End of day" error={err('end')}>{(id) => <input id={id} className="mono" value={s.end} aria-invalid={!!err('end')} onChange={(e) => set({ end: e.target.value })} placeholder="19:00" />}</Field>
        <div className="field">
          <span className="field-label">Days running</span>
          <Segmented label="Days running" value={s.days} onChange={(v) => set({ days: v })} options={[{ value: '1-5', label: 'Mon–Fri' }, { value: '1-6', label: 'Mon–Sat' }, { value: '0-6', label: 'Every day' }]} />
        </div>
        <Field label="Time zone" hint="IANA name, e.g. Europe/London or America/New_York">{(id) => <input id={id} className="mono" value={s.tz} onChange={(e) => set({ tz: e.target.value })} spellCheck={false} />}</Field>
      </div>

      {issues.length === 0 && (
        <>
          <div className="stat-row" aria-live="polite">
            <div className="stat"><span className="stat-label">Monthly saving</span><span className="stat-value mono">{money(s.currency, r.monthlySaving)}</span></div>
            <div className="stat"><span className="stat-label">Annual saving</span><span className="stat-value mono">{money(s.currency, r.annualSaving)}</span></div>
            <div className="stat"><span className="stat-label">Saving on the total</span><span className="stat-value mono">{r.savingPct.toFixed(0)}%</span></div>
            <div className="stat"><span className="stat-label">Hours off per week</span><span className="stat-value mono">{r.offHoursWeek.toFixed(0)} / 168</span></div>
          </div>
          <div className="table-wrap">
            <table className="result">
              <thead><tr><th><span className="sr-only">Cost</span></th><th>Always on</th><th>Scheduled</th></tr></thead>
              <tbody>
                <tr><td>Compute</td><td className="mono">{money(s.currency, r.before - s.vms * s.storageMonthly)}</td><td className="mono">{money(s.currency, r.after - s.vms * s.storageMonthly)}</td></tr>
                <tr><td>Disks</td><td className="mono">{money(s.currency, s.vms * s.storageMonthly)}</td><td className="mono">{money(s.currency, s.vms * s.storageMonthly)}</td></tr>
                <tr><td><b>Per month</b></td><td className="mono"><b>{money(s.currency, r.before)}</b></td><td className="mono"><b>{money(s.currency, r.after)}</b></td></tr>
              </tbody>
            </table>
          </div>
          <Segmented label="Cloud" value={s.cloud} onChange={(v) => set({ cloud: v })} options={[{ value: 'azure', label: 'Azure' }, { value: 'aws', label: 'AWS' }, { value: 'gcp', label: 'Google Cloud' }]} />
          <OutputBox tool={TOOL} label="Set up the schedule" value={s.cloud === 'aws' ? cmds.aws : s.cloud === 'gcp' ? cmds.gcp : cmds.azure} filename={`schedule-${s.cloud}.sh`} minRows={8} />
        </>
      )}
      <p className="note">Assumes {730} hours in a month and that stopped VMs are fully deallocated (in Azure, “Stopped” from inside the OS still bills; “Stopped (deallocated)” doesn’t). Reserved instances and savings plans don’t benefit from shutdowns, so schedule pay-as-you-go VMs. Public IPs, licences billed per month and some managed services keep charging. A starting point, not a quote.</p>
    </div>
  )
}
