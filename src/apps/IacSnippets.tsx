'use client'
import { Check, Field, OutputBox, Segmented, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { DEFAULT_SIZE, REGIONS, RESOURCE_LABELS, filename, generate, validate, type Resource, type Spec, type Target } from './IacSnippets.logic'

const TOOL = 'iac-snippet-generator'
const SAMPLE: Spec = {
  target: 'azurerm', workload: 'payments', env: 'prod', region: 'uksouth', addressSpace: '10.20.0.0/16', subnetPrefix: 24, subnets: 3,
  resources: ['network', 'storage', 'keys', 'logs'], owner: 'platform-team', costCentre: 'CC1234', logRetentionDays: 90, vmSize: 'Standard_B2s',
}
const ORDER: Resource[] = ['network', 'storage', 'keys', 'logs', 'vm']

export default function IacSnippets(_: ToolProps) {
  // Address ranges and workload names describe your environment, so they stay in this browser.
  const [s, setS, clear] = useLocalDraft<Spec>('iac', SAMPLE)
  const set = (p: Partial<Spec>) => setS((x) => ({ ...x, ...p }))
  const cloud = s.target === 'aws' ? 'aws' : 'azure'
  const setTarget = (t: Target) => {
    const c = t === 'aws' ? 'aws' : 'azure'
    set({ target: t, region: REGIONS[c].includes(s.region) ? s.region : REGIONS[c][0], vmSize: c === cloud ? s.vmSize : DEFAULT_SIZE[c] })
  }
  const errs = validate(s)
  const toggle = (r: Resource, on: boolean) => set({ resources: on ? ORDER.filter((x) => x === r || s.resources.includes(x)) : s.resources.filter((x) => x !== r) })
  const needsNet = s.resources.includes('network') || s.resources.includes('vm')

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setS(SAMPLE)} onClear={clear} />
      <Segmented label="Output" value={s.target} onChange={setTarget} options={[{ value: 'azurerm', label: 'Terraform (Azure)' }, { value: 'bicep', label: 'Bicep (Azure)' }, { value: 'aws', label: 'Terraform (AWS)' }]} />
      <div className="tool-grid">
        <Field label="Workload" hint="Used in resource names">{(id) => <input id={id} value={s.workload} maxLength={24} onChange={(e) => set({ workload: e.target.value })} />}</Field>
        <Field label="Environment">{(id) => <input id={id} value={s.env} maxLength={8} list="iac-envs" onChange={(e) => set({ env: e.target.value })} />}</Field>
        <Field label="Region">{(id) => <select id={id} value={s.region} onChange={(e) => set({ region: e.target.value })}>{REGIONS[cloud].map((r) => <option key={r}>{r}</option>)}</select>}</Field>
        <Field label="Owner tag" hint="Optional">{(id) => <input id={id} value={s.owner} onChange={(e) => set({ owner: e.target.value })} />}</Field>
        <Field label="Cost centre tag" hint="Optional">{(id) => <input id={id} value={s.costCentre} onChange={(e) => set({ costCentre: e.target.value })} />}</Field>
      </div>
      <datalist id="iac-envs"><option value="prod" /><option value="uat" /><option value="test" /><option value="dev" /></datalist>

      <div className="field" role="group" aria-label="Resources">
        <span className="field-label">Resources</span>
        {ORDER.map((r) => <Check key={r} label={RESOURCE_LABELS[s.target][r]} checked={s.resources.includes(r)} onChange={(v) => toggle(r, v)} hint={r === 'vm' ? 'Adds the network too, and uses its first subnet' : undefined} />)}
      </div>

      <div className="tool-grid">
        {needsNet && <>
          <Field label="Address space">{(id) => <input id={id} className="mono" value={s.addressSpace} onChange={(e) => set({ addressSpace: e.target.value.trim() })} />}</Field>
          <Field label="Subnet size">{(id) => <select id={id} value={s.subnetPrefix} onChange={(e) => set({ subnetPrefix: Number(e.target.value) })}>{[20, 21, 22, 23, 24, 25, 26, 27, 28].map((p) => <option key={p} value={p}>/{p}</option>)}</select>}</Field>
          <Field label="Number of subnets">{(id) => <input id={id} type="number" min={1} max={16} value={s.subnets} onChange={(e) => set({ subnets: Number(e.target.value) || 1 })} />}</Field>
        </>}
        {s.resources.includes('logs') && <Field label="Log retention (days)" hint={s.target === 'aws' ? 'Rounded up to a value CloudWatch accepts' : '30–730 days'}>{(id) => <input id={id} type="number" value={s.logRetentionDays} onChange={(e) => set({ logRetentionDays: Number(e.target.value) || 0 })} />}</Field>}
        {s.resources.includes('vm') && <Field label={s.target === 'aws' ? 'Instance type' : 'VM size'}>{(id) => <input id={id} className="mono" value={s.vmSize} onChange={(e) => set({ vmSize: e.target.value.trim() })} />}</Field>}
      </div>

      {errs.length > 0
        ? <div className="err-card" role="alert"><ul style={{ margin: 0, paddingLeft: 20 }}>{errs.map((e) => <li key={e}>{e}</li>)}</ul></div>
        : <OutputBox tool={TOOL} label={s.target === 'bicep' ? 'Bicep' : 'Terraform'} value={generate(s)} filename={filename(s.target)} minRows={20} />}

      <p className="note">
        Secure defaults: no public access to storage, TLS 1.2, encryption, versioning and soft delete, RBAC key vaults with purge protection, no public IPs on VMs, IMDSv2 and SSH keys only.
        Pin provider versions, run <code>terraform plan</code> or <code>az deployment group what-if</code> and review before applying. Your inputs are saved in this browser only.
      </p>
    </div>
  )
}
