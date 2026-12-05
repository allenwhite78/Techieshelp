'use client'
import { Check, Field, OutputBox, Segmented, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { DEFAULTS, check, inventory, playbook, runCommands, type Inputs } from './Ansible.logic'

const TOOL = 'ansible-snippet-generator'
const BLANK: Inputs = { ...DEFAULTS, packages: '', users: '', services: '', ports: '', sysctl: '', cron: '', file: false, rebootIfNeeded: false, update: false }

export default function Ansible(_: ToolProps) {
  const [i, setI, clear] = useLocalDraft<Inputs>('ansible-generator', DEFAULTS)
  const set = (p: Partial<Inputs>) => setI((x) => ({ ...x, ...p }))
  const issues = check(i)
  const err = (f: keyof Inputs) => issues.filter((x) => x.field === f).map((x) => x.msg).join(' ') || null
  const txt = (k: 'name' | 'hosts' | 'packages' | 'services' | 'ports' | 'timezone', label: string, hint?: string) => (
    <Field label={label} hint={hint} error={err(k)}>{(id) => <input id={id} className="mono" value={i[k]} aria-invalid={!!err(k)} onChange={(e) => set({ [k]: e.target.value } as Partial<Inputs>)} spellCheck={false} />}</Field>
  )
  const area = (k: 'users' | 'sysctl' | 'cron', label: string, hint: string) => (
    <Field label={label} hint={hint} error={err(k)}>{(id) => <textarea id={id} className="mono" rows={2} value={i[k]} aria-invalid={!!err(k)} onChange={(e) => set({ [k]: e.target.value } as Partial<Inputs>)} spellCheck={false} />}</Field>
  )

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setI(DEFAULTS)} onClear={() => { clear(); setI(BLANK) }} />
      <div className="field"><span className="field-label">Target OS family</span><Segmented label="OS family" value={i.family} onChange={(v) => set({ family: v })} options={[{ value: 'debian', label: 'Debian / Ubuntu' }, { value: 'redhat', label: 'RHEL / Rocky / Alma' }]} /></div>
      <div className="tool-grid">
        {txt('name', 'Play name')}
        {txt('hosts', 'Hosts (inventory group)', 'e.g. webservers or all')}
        {txt('packages', 'Packages to install', 'Space separated')}
        {txt('services', 'Services to enable and start', 'Space separated')}
        {txt('ports', 'Firewall: allow ports', `${i.family === 'debian' ? 'ufw' : 'firewalld'}; include 22/tcp so Ansible can still connect`)}
        {txt('timezone', 'Time zone', 'Blank to leave unchanged')}
        {area('users', 'Users', 'One per line: name or name:group1,group2')}
        {area('sysctl', 'Kernel settings (sysctl)', 'One per line: key=value')}
        {area('cron', 'Cron jobs', 'One per line: m h dom mon dow command')}
      </div>
      <div className="field">
        <Check label="Run with sudo (become)" checked={i.become} onChange={(v) => set({ become: v })} />
        <Check label="Update package cache and apply updates" checked={i.update} onChange={(v) => set({ update: v })} />
        <Check label="Install users’ SSH keys from files/keys/<user>.pub" checked={i.sshKeys} onChange={(v) => set({ sshKeys: v })} />
        <Check label="Deploy a config file from a template, restarting services on change" checked={i.file} onChange={(v) => set({ file: v })} />
        <Check label="Reboot only if updates need it" checked={i.rebootIfNeeded} onChange={(v) => set({ rebootIfNeeded: v })} />
      </div>
      {issues.length > 0 && <ul className="findings" aria-live="polite">{issues.map((x) => <li key={x.msg} className="bad">{x.msg}</li>)}</ul>}
      <OutputBox tool={TOOL} label="site.yml" value={issues.length ? '' : playbook(i)} placeholder="Fix the highlighted fields to generate the playbook" filename="site.yml" mime="text/yaml" minRows={16} />
      <OutputBox tool={TOOL} label="inventory.ini (example)" value={inventory(i)} filename="inventory.ini" minRows={4} />
      <OutputBox tool={TOOL} label="Run it" value={runCommands(i)} minRows={3} />
      <p className="note">Every task uses a module rather than shell commands, so running the playbook twice changes nothing the second time. Always try --check --diff first on production. Saved in this browser only.</p>
    </div>
  )
}
