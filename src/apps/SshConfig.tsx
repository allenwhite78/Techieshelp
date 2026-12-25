'use client'
import { Check, Field, OutputBox, Segmented, ToolBar, type ToolProps } from './kit'
import { SourceLinks } from './kit/sources'
import { useLocalDraft } from './kit/local'
import { LAST_CHECKED, SOURCES, DEFAULTS, authorizedKey, check, config, explainAk, keygen, type Host, type Inputs } from './SshConfig.logic'

const TOOL = 'ssh-config-builder'
const NEW: Host = { alias: '', hostname: '', user: '', port: 22, identity: '~/.ssh/id_ed25519', jump: '', forwardAgent: false, localForward: '' }

export default function SshConfig(_: ToolProps) {
  // Host names, users and addresses stay in this browser.
  const [i, setI, clear] = useLocalDraft<Inputs>('ssh-config', DEFAULTS)
  const set = (p: Partial<Inputs>) => setI((x) => ({ ...x, ...p }))
  const setHost = (k: number, p: Partial<Host>) => setI((x) => ({ ...x, hosts: x.hosts.map((h, j) => (j === k ? { ...h, ...p } : h)) }))
  const issues = check(i)
  const err = (f: string) => issues.filter((x) => x.field === f).map((x) => x.msg).join(' ') || null
  const hostErr = issues.filter((x) => /\d$/.test(x.field))

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setI(DEFAULTS)} onClear={() => { clear(); setI({ ...DEFAULTS, hosts: [{ ...NEW, alias: 'server1' }], akFrom: '' }) }} />
      <h3 className="tool-section-title">Hosts</h3>
      <div className="table-wrap">
        <table className="result compact">
          <thead><tr><th>Alias</th><th>Host name / IP</th><th>User</th><th>Port</th><th>Key</th><th>Jump via</th><th>Local forward</th><th>Agent</th><th><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>
            {i.hosts.map((h, k) => (
              <tr key={k}>
                <td><input aria-label={`Host ${k + 1} alias`} className="mono" value={h.alias} onChange={(e) => setHost(k, { alias: e.target.value })} /></td>
                <td><input aria-label={`Host ${k + 1} host name`} className="mono" value={h.hostname} onChange={(e) => setHost(k, { hostname: e.target.value })} /></td>
                <td><input aria-label={`Host ${k + 1} user`} className="mono" value={h.user} onChange={(e) => setHost(k, { user: e.target.value })} /></td>
                <td><input aria-label={`Host ${k + 1} port`} className="mono" inputMode="numeric" value={h.port} onChange={(e) => setHost(k, { port: Number(e.target.value) || 0 })} style={{ width: 70 }} /></td>
                <td><input aria-label={`Host ${k + 1} identity file`} className="mono" value={h.identity} onChange={(e) => setHost(k, { identity: e.target.value })} /></td>
                <td><input aria-label={`Host ${k + 1} jump host`} className="mono" value={h.jump} placeholder="bastion" onChange={(e) => setHost(k, { jump: e.target.value })} /></td>
                <td><input aria-label={`Host ${k + 1} local forward`} className="mono" value={h.localForward} placeholder="8080:localhost:80" onChange={(e) => setHost(k, { localForward: e.target.value })} /></td>
                <td><input type="checkbox" aria-label={`Host ${k + 1} forward agent`} checked={h.forwardAgent} onChange={(e) => setHost(k, { forwardAgent: e.target.checked })} /></td>
                <td>{i.hosts.length > 1 && <button type="button" className="icon-btn" aria-label={`Remove ${h.alias || `host ${k + 1}`}`} onClick={() => set({ hosts: i.hosts.filter((_, j) => j !== k) })}>×</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="tool-actions"><button type="button" className="btn ghost sm" onClick={() => set({ hosts: [...i.hosts, { ...NEW }] })} disabled={i.hosts.length >= 30}>+ Host</button></div>
      {hostErr.length > 0 && <ul className="findings" aria-live="polite">{hostErr.map((x) => <li key={x.msg} className="bad">{x.msg}</li>)}</ul>}
      {i.hosts.some((h) => h.forwardAgent) && <p className="alert">Agent forwarding lets anyone with root on that server use your keys while you’re connected. ProxyJump is safer for reaching hosts behind a bastion.</p>}
      <div className="field">
        <Check label="Keep idle connections alive" checked={i.keepAlive} onChange={(v) => set({ keepAlive: v })} />
        <Check label="Only offer the key named for each host (IdentitiesOnly)" checked={i.identitiesOnly} onChange={(v) => set({ identitiesOnly: v })} hint="Avoids “Too many authentication failures” when you have several keys" />
        <Check label="Add keys to the agent on first use" checked={i.addKeysToAgent} onChange={(v) => set({ addKeysToAgent: v })} />
      </div>
      <OutputBox tool={TOOL} label="~/.ssh/config" value={hostErr.length ? '' : config(i)} placeholder="Fix the host errors to generate the file" filename="config" minRows={10} />

      <h3 className="tool-section-title">New key</h3>
      <Segmented label="Key type" value={i.keyType} onChange={(v) => set({ keyType: v })} options={[{ value: 'ed25519', label: 'Ed25519 (recommended)' }, { value: 'ed25519-sk', label: 'Ed25519 on a security key' }, { value: 'ecdsa', label: 'ECDSA' }, { value: 'rsa', label: 'RSA 4096' }]} />
      <div className="tool-grid" style={{ marginTop: 10 }}>
        <Field label="Comment">{(id) => <input id={id} className="mono" value={i.keyComment} onChange={(e) => set({ keyComment: e.target.value })} />}</Field>
        <Field label="Key file">{(id) => <input id={id} className="mono" value={i.keyFile} onChange={(e) => set({ keyFile: e.target.value })} />}</Field>
      </div>
      <OutputBox tool={TOOL} label="Create and install the key" value={keygen(i)} minRows={3} />

      <h3 className="tool-section-title">Restrict the key on the server (authorized_keys)</h3>
      <div className="tool-grid">
        <Field label="Only from" hint="IPs, CIDRs or host patterns, comma separated" error={err('akFrom')}>{(id) => <input id={id} className="mono" value={i.akFrom} onChange={(e) => set({ akFrom: e.target.value })} />}</Field>
        <Field label="Forced command (optional)" hint="Runs instead of a shell, e.g. a backup script" error={err('akCommand')}>{(id) => <input id={id} className="mono" value={i.akCommand} onChange={(e) => set({ akCommand: e.target.value })} />}</Field>
        <Field label="Allow port forwarding to (optional)" hint="host:port" error={err('akPortForward')}>{(id) => <input id={id} className="mono" value={i.akPortForward} onChange={(e) => set({ akPortForward: e.target.value })} />}</Field>
        <Field label="Expires (optional)" hint="YYYYMMDD: stops working as that day starts. Needs OpenSSH 7.7+" error={err('akExpiry')}>{(id) => <input id={id} className="mono" value={i.akExpiry} onChange={(e) => set({ akExpiry: e.target.value })} />}</Field>
      </div>
      <div className="field">
        <Check label="restrict (turn off everything not explicitly allowed)" checked={i.akRestrict} onChange={(v) => set({ akRestrict: v })} />
        <Check label="Allow an interactive terminal (pty)" checked={i.akPty} onChange={(v) => set({ akPty: v })} />
      </div>
      <ul className="findings">{explainAk(i).map((x) => <li key={x}>{x}</li>)}</ul>
      <OutputBox tool={TOOL} label="Line for ~/.ssh/authorized_keys" value={issues.some((x) => x.field.startsWith('ak')) ? '' : authorizedKey(i)} minRows={2} wrap />
      <p className="note">Replace “AAAA…your-public-key…” with the contents of the .pub file. Everything here stays in this browser; never paste a private key into any website. Last checked {LAST_CHECKED}.<SourceLinks sources={SOURCES} /></p>
    </div>
  )
}
