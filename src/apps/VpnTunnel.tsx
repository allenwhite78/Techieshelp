'use client'
import { useState } from 'react'
import { Field, OutputBox, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { CAPS, DEFAULTS, PLATFORMS, check, config, psk, summary, type Dh, type Enc, type Inputs, type Integ, type Platform, type Side } from './VpnTunnel.logic'

const TOOL = 'vpn-tunnel-builder'
const ENC: { value: Enc; label: string }[] = [{ value: 'aes256gcm', label: 'AES-256-GCM' }, { value: 'aes128gcm', label: 'AES-128-GCM' }, { value: 'aes256', label: 'AES-256-CBC' }, { value: 'aes128', label: 'AES-128-CBC' }]
const INT: { value: Integ; label: string }[] = [{ value: 'sha512', label: 'SHA-512' }, { value: 'sha384', label: 'SHA-384' }, { value: 'sha256', label: 'SHA-256' }, { value: 'sha1', label: 'SHA-1 (legacy)' }]
const DH: { value: Dh; label: string }[] = [{ value: 20, label: '20 (ECP-384)' }, { value: 19, label: '19 (ECP-256)' }, { value: 21, label: '21 (ECP-521)' }, { value: 24, label: '24 (MODP-2048/256)' }, { value: 14, label: '14 (MODP-2048)' }]

export default function VpnTunnel(_: ToolProps) {
  // Public IPs and internal networks stay in this browser; they never go into a link.
  const [i, setI, clear] = useLocalDraft<Inputs>('vpn-tunnel', DEFAULTS)
  const [key, setKey] = useState('')
  const set = (p: Partial<Inputs>) => setI((x) => ({ ...x, ...p }))
  const setSide = (w: 'a' | 'b', p: Partial<Side>) => setI((x) => ({ ...x, [w]: { ...x[w], ...p } }))
  const issues = check(i)
  const errors = issues.filter((x) => x.level === 'error')
  const withKey = (s: string) => (key ? s.replaceAll('<pre-shared key>', key) : s)

  const sel = <T extends string | number>(label: string, value: T, opts: { value: T; label: string }[], on: (v: T) => void) => (
    <Field label={label}>{(id) => (
      <select id={id} value={String(value)} onChange={(e) => on((typeof value === 'number' ? Number(e.target.value) : e.target.value) as T)}>
        {opts.map((o) => <option key={String(o.value)} value={String(o.value)}>{o.label}</option>)}
      </select>
    )}</Field>
  )
  const side = (w: 'a' | 'b', title: string) => (
    <fieldset className="field">
      <legend className="field-label">{title}</legend>
      {sel('Platform', i[w].platform, (Object.keys(PLATFORMS) as Platform[]).map((p) => ({ value: p, label: PLATFORMS[p] })), (v) => setSide(w, { platform: v }))}
      <Field label="Name">{(id) => <input id={id} className="mono" value={i[w].name} onChange={(e) => setSide(w, { name: e.target.value.replace(/[^\w-]/g, '') })} />}</Field>
      <Field label="Public IP">{(id) => <input id={id} className="mono" value={i[w].publicIp} onChange={(e) => setSide(w, { publicIp: e.target.value.trim() })} />}</Field>
      <Field label="Networks behind it" hint="CIDR, comma separated">{(id) => <input id={id} className="mono" value={i[w].subnets} onChange={(e) => setSide(w, { subnets: e.target.value })} />}</Field>
    </fieldset>
  )

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setI(DEFAULTS)} onClear={() => { clear(); setKey('') }} />
      <div className="tool-grid">
        {side('a', 'End A')}
        {side('b', 'End B')}
      </div>
      <h3 className="tool-section-title">Phase 1 (IKE)</h3>
      <div className="tool-grid">
        {sel('IKE version', i.ike, [{ value: 2, label: 'IKEv2 (recommended)' }, { value: 1, label: 'IKEv1 (legacy)' }], (v) => set({ ike: v as 1 | 2 }))}
        {sel('Encryption', i.p1Enc, ENC, (v) => set({ p1Enc: v }))}
        {sel(i.p1Enc.endsWith('gcm') ? 'PRF (pseudo-random function)' : 'Integrity', i.p1Integ, INT, (v) => set({ p1Integ: v }))}
        {sel('DH group', i.dh, DH, (v) => set({ dh: v }))}
        <Field label="Lifetime (seconds)">{(id) => <input id={id} className="mono" inputMode="numeric" value={i.p1Life} onChange={(e) => set({ p1Life: Number(e.target.value) || 0 })} />}</Field>
      </div>
      <h3 className="tool-section-title">Phase 2 (IPsec / ESP)</h3>
      <div className="tool-grid">
        {sel('Encryption', i.p2Enc, ENC, (v) => set({ p2Enc: v }))}
        {!i.p2Enc.endsWith('gcm') && sel('Integrity', i.p2Integ, INT, (v) => set({ p2Integ: v }))}
        {sel('PFS group', i.pfs, [...DH, { value: 0 as Dh, label: 'Off (no PFS)' }], (v) => set({ pfs: v as Dh | 0 }))}
        <Field label="Lifetime (seconds)">{(id) => <input id={id} className="mono" inputMode="numeric" value={i.p2Life} onChange={(e) => set({ p2Life: Number(e.target.value) || 0 })} />}</Field>
      </div>
      <div className="tool-actions">
        <button type="button" className="btn ghost sm" onClick={() => setKey(psk())}>Generate a pre-shared key</button>
        {key && <span className="mono">{key}</span>}
      </div>

      <ul className="findings" aria-live="polite">
        {issues.length === 0 && <li className="ok">Both ends support these settings.</li>}
        {issues.map((x) => <li key={x.msg} className={x.level === 'error' ? 'bad' : 'warn'}>{x.msg}</li>)}
      </ul>
      {errors.length === 0 && (
        <>
          <OutputBox tool={TOOL} label="Agreed settings (share with the other team)" value={summary(i)} filename="vpn-settings.txt" minRows={4} />
          <OutputBox tool={TOOL} label={`End A: ${PLATFORMS[i.a.platform]}`} value={withKey(config(i, 'a'))} filename={`${i.a.name || 'end-a'}.txt`} minRows={10} />
          <OutputBox tool={TOOL} label={`End B: ${PLATFORMS[i.b.platform]}`} value={withKey(config(i, 'b'))} filename={`${i.b.name || 'end-b'}.txt`} minRows={10} />
        </>
      )}
      <p className="note">Settings must match exactly on both ends or phase 1 or phase 2 won’t come up. Platform limits were last checked in Dec 2026; check the vendor’s documentation for your firmware. Send the pre-shared key through a separate secure channel, never in the same email as the config. {CAPS.azure.fixedP1 ? 'Azure’s IKE SA lifetime is fixed at 28,800 seconds.' : ''}</p>
    </div>
  )
}
