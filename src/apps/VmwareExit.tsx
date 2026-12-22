'use client'
import { useEffect } from 'react'
import { Check, Field, OutputBox, Segmented, ToolBar, urlHas, useUrlState, type ToolProps } from './kit'
import { CURRENCIES, guessCurrency, useFxRates } from './kit/fx'
import { formatMoney, fromUsd, isCurrency } from '@/lib/currency'
import { DEFAULTS, LAST_CHECKED, PROXMOX_EUR, SOURCES, VMWARE_LIST, calculate, cheapest, vmwareCores, type Inputs } from './VmwareExit.logic'

const TOOL = 'vmware-exit-calculator'
const STATE = { ...DEFAULTS, cur: 'USD' }

function Num({ label, hint, value, onChange, step = 1, min = 0, max }: { label: string; hint?: string; value: number; onChange: (n: number) => void; step?: number; min?: number; max?: number }) {
  return <Field label={label} hint={hint}>{(id) => <input id={id} className="mono" type="number" step={step} min={min} max={max} value={value} onChange={(e) => onChange(Math.max(min, Math.min(max ?? 1e9, Number(e.target.value) || 0)))} />}</Field>
}

export default function VmwareExit({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(STATE, query)
  const rates = useFxRates()
  const cur = isCurrency(s.cur) ? s.cur : 'USD'
  const money = (usd: number) => formatMoney(fromUsd(usd, cur, rates), cur, 0)
  useEffect(() => {
    if (!urlHas(query, 'cur')) { const g = guessCurrency(); if (g !== 'USD') set({ cur: g }) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const inputs: Inputs = { ...s, eurToUsd: rates.perEur.USD || DEFAULTS.eurToUsd, bundle: s.bundle === 'vcf' ? 'vcf' : 'vvf', proxmoxTier: (s.proxmoxTier in PROXMOX_EUR ? s.proxmoxTier : 'standard') as Inputs['proxmoxTier'] }
  const options = calculate(inputs)
  const best = cheapest(options)
  const vm = options[0]
  const max = Math.max(...options.map((o) => o.total), 1)
  const cores = vmwareCores(inputs)
  const u = (k: keyof Inputs) => (v: number) => set({ [k]: v } as Partial<typeof STATE>)

  const summary = [
    `VMware exit comparison over ${s.years} years (${s.hosts} hosts, ${s.vms} VMs), in ${cur}`,
    '',
    ...[...options].sort((a, b) => a.total - b.total).map((o) => `${o.name}: ${money(o.total)} total (${money(o.oneOff)} one-off, ${money(o.perYear)} a year)${o.key !== 'vmware' ? `, ${o.total < vm.total ? 'saves' : 'costs'} ${money(Math.abs(vm.total - o.total))} vs staying` : ''}`),
    '',
    `Assumptions: ${s.bundle.toUpperCase()} at ${money(s.vmwarePrice || VMWARE_LIST[inputs.bundle])}/core/yr less ${s.vmwareDiscount}%; migration ${s.migrateHoursPerVm} h/VM at ${money(s.hourlyRate)}/h; cloud ${money(s.cloudVcpuMonth)}/vCPU/month.`,
    `Prices checked ${LAST_CHECKED}. Generated with techieshelp.com.`,
  ].join('\n')

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset({ ...STATE, cur })} share />

      <h3 style={{ marginTop: 0 }}>Your estate</h3>
      <div className="tool-grid">
        <Num label="Hosts" value={s.hosts} onChange={u('hosts')} max={10000} />
        <Num label="CPUs per host" value={s.cpusPerHost} onChange={u('cpusPerHost')} min={1} max={8} />
        <Num label="Cores per CPU" value={s.coresPerCpu} onChange={u('coresPerCpu')} min={1} max={256} />
        <Num label="Years to compare" value={s.years} onChange={u('years')} min={1} max={10} />
        <Num label="VMs" value={s.vms} onChange={u('vms')} />
        <Num label="Total vCPUs allocated" value={s.vcpus} onChange={u('vcpus')} />
        <Num label="Storage used (TB)" value={s.storageTb} onChange={u('storageTb')} />
        <Field label="Currency">{(id) => <select id={id} value={cur} onChange={(e) => set({ cur: e.target.value })}>{CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.code} · {c.name}</option>)}</select>}</Field>
      </div>

      <details className="matrix" open>
        <summary>Assumptions (all editable)</summary>
        <div className="tool-grid">
          <div className="field">
            <span className="field-label">VMware bundle</span>
            <Segmented label="Bundle" value={inputs.bundle} onChange={(bundle) => set({ bundle })} options={[{ value: 'vvf', label: 'vSphere Foundation' }, { value: 'vcf', label: 'Cloud Foundation' }]} />
            <Check label="Apply the 72-core minimum order" checked={s.min72} onChange={(min72) => set({ min72 })} hint="Announced for April 2025 and reported withdrawn within days. Broadcom’s own documents give only 16 cores per CPU, so tick this only if your quote includes it" />
          </div>
          <Num label={`VMware price per core per year (USD, 0 = list ${VMWARE_LIST[inputs.bundle]})`} value={s.vmwarePrice} onChange={u('vmwarePrice')} hint="Use your renewal quote if you have one" />
          <Num label="VMware discount %" value={s.vmwareDiscount} onChange={u('vmwareDiscount')} max={95} />
          <div className="field">
            <Check label="Windows Server Datacenter already licensed on every host" checked={s.windowsOwned} onChange={(windowsOwned) => set({ windowsOwned })} hint="True if you run Windows VMs today: you need it on VMware too, and it covers Hyper-V" />
          </div>
          {!s.windowsOwned && <Num label="Software Assurance % a year" value={s.saPct} onChange={u('saPct')} max={100} />}
          <Field label="Proxmox support tier">{(id) => <select id={id} value={inputs.proxmoxTier} onChange={(e) => set({ proxmoxTier: e.target.value as Inputs['proxmoxTier'] })}>{Object.entries(PROXMOX_EUR).map(([k, v]) => <option key={k} value={k}>{k[0].toUpperCase() + k.slice(1)} (€{v}/socket/yr)</option>)}</select>}</Field>
          <Num label="Cloud cost per vCPU per month (USD)" value={s.cloudVcpuMonth} onChange={u('cloudVcpuMonth')} step={0.5} hint="Including memory, after reservations. ~$14–35 for general-purpose VMs" />
          <Num label="Cloud storage per TB per month (USD)" value={s.cloudStorageTbMonth} onChange={u('cloudStorageTbMonth')} />
          <Num label="vCPUs you’ll cut by right-sizing %" value={s.rightsizePct} onChange={u('rightsizePct')} max={90} />
          <Num label="Migration hours per VM" value={s.migrateHoursPerVm} onChange={u('migrateHoursPerVm')} step={0.5} hint="Including testing; 2–4 h is typical with tooling" />
          <Num label="Engineer cost per hour (USD)" value={s.hourlyRate} onChange={u('hourlyRate')} />
          <Num label="Training and tooling per new platform (USD)" value={s.trainingPerOption} onChange={u('trainingPerOption')} />
          <Num label="Hardware cost per host (USD)" value={s.hostRefresh} onChange={u('hostRefresh')} />
          <Num label="Replace hosts every (years)" value={s.refreshYears} onChange={u('refreshYears')} min={1} max={20} />
          <Num label="Datacentre cost per host per year (USD)" value={s.dcPerHostYear} onChange={u('dcPerHostYear')} hint="Power, cooling, rack space, hardware support" />
        </div>
      </details>

      <div className="callout tip" aria-live="polite">
        <strong>Cheapest over {s.years} years: {best.name}</strong>
        {best.key === 'vmware' ? 'Staying put is cheapest with these assumptions.' : `${money(vm.total - best.total)} less than staying on VMware (${Math.round(((vm.total - best.total) / vm.total) * 100)}%), including ${money(best.oneOff)} of one-off migration and training.`}
        {cores.reason && <div className="muted" style={{ fontSize: 14 }}>VMware bills {cores.billable} cores for your {cores.physical} because of the {cores.reason}.</div>}
      </div>

      <div className="table-wrap">
        <table className="result">
          <thead><tr><th>Option</th><th>One-off</th><th>Per year</th><th>{s.years}-year total</th><th style={{ width: '22%' }} aria-hidden="true"></th></tr></thead>
          <tbody>{options.map((o) => (
            <tr key={o.key} className={o === best ? 'good' : ''}>
              <td><strong>{o.name}</strong>
                <details><summary className="muted" style={{ fontSize: 13, cursor: 'pointer' }}>Breakdown</summary>
                  <ul style={{ margin: '6px 0 0', paddingLeft: 18, fontSize: 13 }}>{o.lines.filter((l) => l.amount > 0 || l.label.includes('already')).map((l) => <li key={l.label}>{l.label}: <span className="mono">{money(l.amount)}</span></li>)}</ul>
                  <ul style={{ margin: '6px 0 0', paddingLeft: 18, fontSize: 13 }} className="muted">{o.notes.map((n) => <li key={n}>{n}</li>)}</ul>
                </details>
              </td>
              <td className="mono">{money(o.oneOff)}</td>
              <td className="mono">{money(o.perYear)}</td>
              <td className="mono accent">{money(o.total)}</td>
              <td aria-hidden="true"><div className="bar" style={{ width: `${(o.total / max) * 100}%` }} /></td>
            </tr>
          ))}</tbody>
        </table>
      </div>

      <OutputBox tool={TOOL} label="Summary" value={summary} filename="vmware-exit-comparison.txt" minRows={7} />
      <p className="note">
        A first-pass estimate, not a quote. VMware list prices are 2026 market benchmarks (Broadcom doesn’t publish a price list); Windows Server and Proxmox are the vendors’ list prices; cloud rates are an editable assumption. Proxmox is converted from euros at today’s ECB rate. Checked {LAST_CHECKED}. Sources:{' '}
        {SOURCES.map((src, i) => <span key={src.url}>{i ? ', ' : ''}<a href={src.url} target="_blank" rel="noopener noreferrer">{src.label}</a></span>)}.
      </p>
    </div>
  )
}
