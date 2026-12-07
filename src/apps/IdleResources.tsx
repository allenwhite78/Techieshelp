'use client'
import { Check, Field, OutputBox, Segmented, ToolBar, useUrlState, type ToolProps } from './kit'
import { CHECKS, filename, script, type CheckId, type Cloud, type Shell } from './IdleResources.logic'

const TOOL = 'idle-resource-finder'
const ALL = 'disks,ips,stopped,snapshots,images,nics,groups,plans'
const DEFAULTS = { cloud: 'azure', shell: 'bash', days: 90, allRegions: true, checks: ALL }

export default function IdleResources({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(DEFAULTS, query)
  const cloud = (['azure', 'aws', 'gcp'].includes(s.cloud) ? s.cloud : 'azure') as Cloud
  const shell = (s.shell === 'powershell' ? 'powershell' : 'bash') as Shell
  const on = s.checks.split(',').filter(Boolean) as CheckId[]
  const toggle = (id: CheckId, v: boolean) => set({ checks: (v ? [...on, id] : on.filter((x) => x !== id)).join(',') })
  const spec = { cloud, shell, days: s.days, allRegions: s.allRegions, checks: on }
  const chosen = CHECKS[cloud].filter((c) => on.includes(c.id))

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset()} share />
      <Segmented label="Cloud" value={cloud} onChange={(v) => set({ cloud: v })} options={[{ value: 'azure', label: 'Azure' }, { value: 'aws', label: 'AWS' }, { value: 'gcp', label: 'Google Cloud' }]} />
      <Segmented label="Shell" value={shell} onChange={(v) => set({ shell: v })} options={[{ value: 'bash', label: cloud === 'azure' ? 'Azure CLI (Bash / Cloud Shell)' : cloud === 'aws' ? 'AWS CLI (Bash)' : 'gcloud (Bash)' }, { value: 'powershell', label: cloud === 'azure' ? 'Az PowerShell' : cloud === 'aws' ? 'AWS Tools for PowerShell' : 'gcloud (PowerShell)' }]} />

      <div className="field" role="group" aria-label="What to look for">
        <span className="field-label">What to look for</span>
        {CHECKS[cloud].map((c) => <Check key={c.id} label={c.label} hint={c.why} checked={on.includes(c.id)} onChange={(v) => toggle(c.id, v)} />)}
      </div>
      <div className="tool-grid">
        {chosen.some((c) => c.id === 'snapshots' || c.id === 'images') && <Field label="Older than (days)">{(id) => <input id={id} type="number" min={1} value={s.days} onChange={(e) => set({ days: Number(e.target.value) || 90 })} />}</Field>}
      </div>
      {cloud === 'aws' && <Check label="Check every region" hint="Otherwise only your default region" checked={s.allRegions} onChange={(v) => set({ allRegions: v })} />}

      {chosen.length === 0
        ? <div className="err-card" role="alert">Choose at least one thing to look for.</div>
        : <OutputBox tool={TOOL} label="Script" value={script(spec)} filename={filename(spec)} minRows={14} />}

      <p className="note">
        The scripts only read: they list resources and change nothing, so they’re safe to run with Reader or ReadOnlyAccess permissions. Check each result with its owner before deleting anything: a stopped VM may be a cold standby, and an old snapshot may be the only backup.
        Run them in Azure Cloud Shell, AWS CloudShell or Google Cloud Shell to skip installing anything.
      </p>
    </div>
  )
}
