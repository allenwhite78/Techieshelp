'use client'
import { useEffect, useState } from 'react'
import Link from '../components/Link'
import { Field, OutputBox, Segmented, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { EMPTY, SAMPLE, awsCli, awsMqtt, awsPolicy, azureCli, azureConnection, checks, derivedKey, deviceList, isBase64Key, opensslCommands, sasToken, type Spec } from './IotProvision.logic'

const TOOL = 'iot-provisioning-helper'
type Out = 'openssl' | 'cli' | 'connect' | 'policy'

export default function IotProvision(_: ToolProps) {
  const [s, setS, clear] = useLocalDraft<Spec>(TOOL, EMPTY)
  const [out, setOut] = useState<Out>('openssl')
  // Keys are typed into page memory only: never stored, never sent anywhere.
  const [key, setKey] = useState('')
  const [hours, setHours] = useState(24)
  const [token, setToken] = useState('')
  const [groupKey, setGroupKey] = useState('')
  const [derived, setDerived] = useState<{ id: string; key: string }[]>([])
  const set = (p: Partial<Spec>) => setS({ ...s, ...p })
  const ids = deviceList(s)
  const first = ids[0] ?? 'device'
  const c = checks(s)

  useEffect(() => {
    let live = true
    if (!isBase64Key(key)) { setToken(''); return }
    const se = Math.floor(Date.now() / 1000) + hours * 3600
    sasToken(`${s.hub}.azure-devices.net/devices/${first}`, key, se).then((t) => { if (live) setToken(t) }).catch(() => setToken(''))
    return () => { live = false }
  }, [key, hours, s.hub, first])
  useEffect(() => {
    let live = true
    if (!isBase64Key(groupKey)) { setDerived([]); return }
    Promise.all(ids.map(async (id) => ({ id, key: await derivedKey(groupKey, id) }))).then((d) => { if (live) setDerived(d) })
    return () => { live = false }
  }, [groupKey, s.devices]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setS(SAMPLE)} onClear={() => { clear(); setKey(''); setGroupKey('') }} />
      <div className="field"><span className="field-label">Platform</span><Segmented label="Platform" value={s.platform} onChange={(v) => set({ platform: v, ...(v === 'aws' && s.auth === 'sas' ? { auth: 'x509ca' } : {}) })} options={[{ value: 'azure', label: 'Azure IoT Hub' }, { value: 'aws', label: 'AWS IoT Core' }]} /></div>
      <div className="tool-grid">
        <Field label="Device IDs" hint="One per line or comma-separated">{(id) => <textarea id={id} rows={3} className="mono" value={s.devices} onChange={(e) => set({ devices: e.target.value })} />}</Field>
        {s.platform === 'azure' ? <Field label="IoT hub name">{(id) => <input id={id} className="mono" value={s.hub} onChange={(e) => set({ hub: e.target.value })} />}</Field>
          : <><Field label="AWS region">{(id) => <input id={id} className="mono" value={s.region} onChange={(e) => set({ region: e.target.value })} />}</Field><Field label="AWS account ID">{(id) => <input id={id} className="mono" value={s.account} onChange={(e) => set({ account: e.target.value })} />}</Field><Field label="Topic prefix">{(id) => <input id={id} className="mono" value={s.topicPrefix} onChange={(e) => set({ topicPrefix: e.target.value })} />}</Field></>}
        <Field label="Authentication">{(id) => <select id={id} value={s.auth} onChange={(e) => set({ auth: e.target.value as Spec['auth'] })}><option value="x509ca">X.509 signed by our CA</option><option value="selfsigned">{s.platform === 'aws' ? 'Certificates created by AWS IoT' : 'Self-signed X.509 (thumbprint)'}</option>{s.platform === 'azure' && <option value="sas">Symmetric key (SAS)</option>}</select>}</Field>
        {s.auth !== 'sas' && <Field label="Key type">{(id) => <select id={id} value={s.keyType} onChange={(e) => set({ keyType: e.target.value as Spec['keyType'] })}><option value="ec">EC P-256</option><option value="rsa">RSA 2048</option></select>}</Field>}
        {s.auth !== 'sas' && <Field label="Device certificate validity (days)">{(id) => <input id={id} className="mono" type="number" min={1} value={s.days} onChange={(e) => set({ days: Math.max(1, Number(e.target.value) || 365) })} />}</Field>}
        {s.auth === 'x509ca' && <Field label="Organisation (certificate O=)">{(id) => <input id={id} value={s.org} onChange={(e) => set({ org: e.target.value })} />}</Field>}
      </div>
      {c.length > 0 && <ul className="itb-checks">{c.map((x, i) => <li key={i} className={x.level}>{x.text}</li>)}</ul>}

      <Segmented label="Output" value={out} onChange={setOut} options={[{ value: 'openssl', label: 'Certificates (OpenSSL)' }, { value: 'cli', label: s.platform === 'azure' ? 'Azure CLI' : 'AWS CLI' }, { value: 'connect', label: 'Connection settings' }, ...(s.platform === 'aws' ? [{ value: 'policy' as Out, label: 'IoT policy' }] : [])]} />
      {out === 'openssl' && <OutputBox tool={TOOL} label="Bash" value={s.platform === 'aws' && s.auth === 'selfsigned' ? '# AWS IoT creates the key pair and certificate for you: see the AWS CLI tab.' : opensslCommands(s)} filename="make-certs.sh" minRows={14} />}
      {out === 'cli' && <OutputBox tool={TOOL} label="Bash" value={s.platform === 'azure' ? azureCli(s) : awsCli(s)} filename={`${s.platform}-provision.sh`} minRows={14} />}
      {out === 'connect' && <OutputBox tool={TOOL} label={`${first}: connection`} value={s.platform === 'azure' ? `Connection string:\n${azureConnection(s, first).connectionString}\n\n${azureConnection(s, first).mqtt}` : awsMqtt(s, first)} minRows={10} />}
      {out === 'policy' && <OutputBox tool={TOOL} label="IoT policy (JSON)" value={awsPolicy(s)} filename="iot-policy.json" mime="application/json" minRows={14} />}

      {s.platform === 'azure' && (
        <>
          <h3>SAS token</h3>
          <p className="muted" style={{ fontSize: 14 }}>Paste a device’s primary key to make a token for {first}. It’s computed in your browser and the key isn’t stored.</p>
          <div className="tool-grid">
            <Field label="Device key (base64)">{(id) => <input id={id} className="mono" type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} />}</Field>
            <Field label="Valid for (hours)">{(id) => <input id={id} className="mono" type="number" min={1} value={hours} onChange={(e) => setHours(Math.max(1, Number(e.target.value) || 1))} />}</Field>
          </div>
          {key && !isBase64Key(key) && <p className="bad">That doesn’t look like a base64 key.</p>}
          {token && <OutputBox tool={TOOL} label="SAS token (MQTT password)" value={token} minRows={3} wrap />}
          <h3>DPS group enrollment keys</h3>
          <p className="muted" style={{ fontSize: 14 }}>With a symmetric-key group enrollment in the Device Provisioning Service, each device’s key is HMAC-SHA256 of its registration ID with the group key. Derive them here, in your browser, for factory programming.</p>
          <Field label="Enrollment group key (base64)">{(id) => <input id={id} className="mono" type="password" autoComplete="off" value={groupKey} onChange={(e) => setGroupKey(e.target.value)} />}</Field>
          {derived.length > 0 && <OutputBox tool={TOOL} label="Derived device keys" value={derived.map((d) => `${d.id},${d.key}`).join('\n')} filename="dps-device-keys.csv" mime="text/csv" minRows={Math.min(8, derived.length + 1)} />}
        </>
      )}
      <p className="note">Certificate commands use OpenSSL 1.1.1 or 3.x in bash. Keep CA private keys offline, generate device keys on the device or in a secure element where you can, and never commit keys to source control. Device settings are saved in this browser; keys and tokens are not. To lock down topics, see the <Link href="/apps/mqtt-topic-designer">MQTT topic and ACL designer</Link>.</p>
    </div>
  )
}
