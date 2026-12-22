'use client'
import { Field, OutputBox, ToolBar, type ToolProps, SourceLinks } from './kit'
import { useLocalDraft } from './kit/local'
import { DEFAULTS, calc, commands, type Inputs, type Vm, SOURCES, LAST_CHECKED } from './HybridBenefit.logic'

const TOOL = 'hybrid-benefit-calculator'
const NEW: Vm = { name: 'New VMs', vcpu: 4, count: 1, hours: 730, os: 'windows', sql: 'none' }

export default function HybridBenefit(_: ToolProps) {
  const [i, setI, clear] = useLocalDraft<Inputs>('hybrid-benefit', DEFAULTS)
  const set = (p: Partial<Inputs>) => setI((x) => ({ ...x, ...p }))
  const setVm = (k: number, p: Partial<Vm>) => setI((x) => ({ ...x, vms: x.vms.map((v, j) => (j === k ? { ...v, ...p } : v)) }))
  const r = calc(i)
  const money = (n: number) => `${i.currency}${n.toLocaleString('en-GB', { maximumFractionDigits: 0 })}`
  const num = (v: string) => Math.max(0, Number(v) || 0)
  const rate = (k: 'winRate' | 'sqlStdRate' | 'sqlEntRate' | 'ownedWin' | 'ownedSqlStd' | 'ownedSqlEnt', label: string, hint?: string) => (
    <Field label={label} hint={hint}>{(id) => <input id={id} className="mono" inputMode="decimal" value={i[k]} onChange={(e) => set({ [k]: num(e.target.value) } as Partial<Inputs>)} />}</Field>
  )

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setI(DEFAULTS)} onClear={() => { clear(); setI({ ...DEFAULTS, vms: [{ ...NEW }] }) }} />
      <div className="table-wrap">
        <table className="result compact">
          <thead><tr><th>VM group</th><th>vCPUs each</th><th>VMs</th><th>Hours / month</th><th>OS</th><th>SQL Server</th><th><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>
            {i.vms.map((v, k) => (
              <tr key={k}>
                <td><input aria-label={`Group ${k + 1} name`} value={v.name} onChange={(e) => setVm(k, { name: e.target.value })} /></td>
                <td><input aria-label={`${v.name} vCPUs`} className="mono" inputMode="numeric" value={v.vcpu} onChange={(e) => setVm(k, { vcpu: num(e.target.value) })} style={{ width: 64 }} /></td>
                <td><input aria-label={`${v.name} count`} className="mono" inputMode="numeric" value={v.count} onChange={(e) => setVm(k, { count: num(e.target.value) })} style={{ width: 64 }} /></td>
                <td><input aria-label={`${v.name} hours`} className="mono" inputMode="numeric" value={v.hours} onChange={(e) => setVm(k, { hours: num(e.target.value) })} style={{ width: 72 }} /></td>
                <td><select aria-label={`${v.name} OS`} value={v.os} onChange={(e) => setVm(k, { os: e.target.value as Vm['os'] })}><option value="windows">Windows Server</option><option value="linux">Linux</option></select></td>
                <td><select aria-label={`${v.name} SQL`} value={v.sql} onChange={(e) => setVm(k, { sql: e.target.value as Vm['sql'] })}><option value="none">None</option><option value="standard">Standard</option><option value="enterprise">Enterprise</option></select></td>
                <td><button type="button" className="icon-btn" aria-label={`Remove ${v.name}`} onClick={() => set({ vms: i.vms.filter((_, j) => j !== k) })}>×</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="tool-actions"><button type="button" className="btn ghost sm" onClick={() => set({ vms: [...i.vms, { ...NEW }] })}>+ VM group</button></div>
      <h3 className="tool-section-title">Licences you own with Software Assurance (or subscriptions)</h3>
      <div className="tool-grid">
        {rate('ownedWin', 'Windows Server core licences')}
        {rate('ownedSqlStd', 'SQL Server Standard core licences')}
        {rate('ownedSqlEnt', 'SQL Server Enterprise core licences')}
      </div>
      <h3 className="tool-section-title">Licence part of the pay-as-you-go price (per vCPU-hour)</h3>
      <div className="tool-grid">
        {rate('winRate', 'Windows Server', 'Windows VM price minus the same Linux VM, ÷ vCPUs')}
        {rate('sqlStdRate', 'SQL Server Standard')}
        {rate('sqlEntRate', 'SQL Server Enterprise')}
        <Field label="Currency symbol">{(id) => <input id={id} className="mono" maxLength={3} value={i.currency} onChange={(e) => set({ currency: e.target.value })} />}</Field>
      </div>

      <div className="stat-row" aria-live="polite">
        <div className="stat"><span className="stat-label">Saving with your licences</span><span className="stat-value mono">{money(r.achievableMonthly)}/mo</span></div>
        <div className="stat"><span className="stat-label">Per year</span><span className="stat-value mono">{money(r.achievableAnnual)}</span></div>
        <div className="stat"><span className="stat-label">If fully licensed</span><span className="stat-value mono">{money(r.maxMonthly)}/mo</span></div>
      </div>
      <div className="table-wrap">
        <table className="result compact">
          <thead><tr><th>Licence</th><th>Cores needed</th><th>You own</th><th>Shortfall</th></tr></thead>
          <tbody>
            <tr className={r.winShort ? 'bad' : 'good'}><td>Windows Server</td><td className="mono">{r.winNeeded}</td><td className="mono">{i.ownedWin}</td><td className="mono">{r.winShort || '—'}</td></tr>
            <tr className={r.stdShort ? 'bad' : 'good'}><td>SQL Server Standard</td><td className="mono">{r.stdNeeded}</td><td className="mono">{i.ownedSqlStd}{i.ownedSqlEnt > r.entNeeded ? ` (+ spare Enterprise × 4)` : ''}</td><td className="mono">{r.stdShort || '—'}</td></tr>
            <tr className={r.entShort ? 'bad' : 'good'}><td>SQL Server Enterprise</td><td className="mono">{r.entNeeded}</td><td className="mono">{i.ownedSqlEnt}</td><td className="mono">{r.entShort || '—'}</td></tr>
          </tbody>
        </table>
      </div>
      <OutputBox tool={TOOL} label="Turn it on" value={commands()} minRows={8} />
      <p className="note">Rules used: Windows Server needs at least 8 core licences per VM (2-core packs after that); SQL Server at least 4 cores per VM; one SQL Enterprise core with SA covers four vCPUs of SQL Standard. Windows Server Datacenter licences can be used on-premises and in Azure at the same time; Standard licences must move, apart from a 180-day migration period. Rates are examples: check the Azure pricing calculator and your agreement. Summarised from Microsoft’s Azure Hybrid Benefit guidance and Product Terms, last checked {LAST_CHECKED}.<SourceLinks sources={SOURCES} /> Not licensing advice; confirm with your licensing partner.</p>
    </div>
  )
}
