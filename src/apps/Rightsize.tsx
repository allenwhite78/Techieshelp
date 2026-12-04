'use client'
import { Check, Field, ToolBar, useUrlState, type ToolProps } from './kit'
import { DEFAULTS, size, type Inputs } from './Rightsize.logic'

const TOOL = 'vm-rightsizing-calculator'

export default function Rightsize({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(DEFAULTS, query)
  const r = size(s)
  const num = (k: keyof Inputs, label: string, hint?: string, step = 1, max?: number) => <Field label={label} hint={hint}>{(id) => <input id={id} className="mono" type="number" min={0} max={max} step={step} value={s[k] as number} onChange={(e) => set({ [k]: Math.max(0, Number(e.target.value) || 0) } as Partial<Inputs>)} />}</Field>
  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset(DEFAULTS)} share />
      <h3 style={{ marginTop: 0 }}>Your VMs (totals)</h3>
      <div className="tool-grid">
        {num('vms', 'VMs')}{num('vcpus', 'vCPUs allocated')}{num('ramGB', 'RAM allocated (GB)')}{num('storageTB', 'Storage used (TB)', undefined, 0.1)}
      </div>
      <Check label="Right-size from real usage" checked={s.rightsize} onChange={(rightsize) => set({ rightsize })} hint="Shrinks allocations to fit measured use, targeting 70% CPU and 85% RAM at peak" />
      {s.rightsize && <div className="tool-grid">{num('cpuUtil', 'Peak CPU use %', 'From vROps, RVTools, Azure Migrate or monitoring', 1, 100)}{num('ramUtil', 'RAM actually used %', undefined, 1, 100)}</div>}
      <h3>New hosts</h3>
      <div className="tool-grid">
        {num('sockets', 'CPU sockets per host', undefined, 1, 8)}{num('coresPerSocket', 'Cores per socket')}{num('hostRamGB', 'RAM per host (GB)')}
        {num('ratio', 'vCPU : core ratio', '4:1 general, 2:1 for busy or latency-sensitive, 1:1 for critical databases', 0.5, 20)}
        {num('ramOvercommit', 'RAM overcommit', '1 = none (recommended for production)', 0.1, 3)}
        {num('headroom', 'Headroom %', 'Kept free for growth and peaks', 1, 90)}
        {num('spares', 'Spare hosts (N+x)', 'Capacity to survive host failures and maintenance', 1, 10)}
        {num('hostStorageTB', 'Usable storage per host (TB, HCI only)', '0 if you use a SAN or NAS', 0.1)}
      </div>
      <div className="callout tip" aria-live="polite">
        <strong>{r.total} hosts ({r.hosts} + {s.spares} spare) · {r.bound}-bound</strong>
        About {r.vmsPerHost.toFixed(0)} VMs per host. With every host running, CPU is {Math.round(r.cpuUsePct)}% committed and RAM {Math.round(r.ramUsePct)}%.
      </div>
      <dl className="decode">
        <dt>Sized for</dt><dd>{r.vcpus.toLocaleString()} vCPUs, {r.ramGB.toLocaleString()} GB RAM{s.rightsize ? ` (from ${s.vcpus.toLocaleString()} and ${s.ramGB.toLocaleString()})` : ''}</dd>
        <dt>Hosts for CPU / RAM{r.byStorage ? ' / storage' : ''}</dt><dd>{r.byCpu} / {r.byRam}{r.byStorage ? ` / ${r.byStorage}` : ''}</dd>
        <dt>Physical cores</dt><dd>{r.physCores.toLocaleString()}</dd>
        <dt>Windows Server cores</dt><dd>{r.windowsCores.toLocaleString()} (16 per host minimum)</dd>
        <dt>VMware cores</dt><dd>{r.vmwareCores.toLocaleString()} (16 per CPU minimum)</dd>
      </dl>
      <p className="note">Licence counts cover every host, spares included, because both Microsoft and Broadcom license all physical cores. Validate against peak workloads before ordering hardware. Calculated in your browser.</p>
    </div>
  )
}
