'use client'
import { useEffect, useMemo, useState } from 'react'
import { Field, OutputBox, Segmented, ToolBar, useDebounced, useUrlState, type ToolProps } from './kit'
import { certreqInf, csrWarnings, decodeAll, fingerprint, opensslCommand, opensslConfig, sanList, type CsrInput, type Decoded } from './CertToolkit.logic'
import { SAMPLE_CERT } from './CertToolkit.samples'

const TOOL = 'cert-toolkit'
const BUILD = { tab: 'decode', cn: 'mail.contoso.com', sans: 'autodiscover.contoso.com owa.contoso.com', o: 'Contoso Ltd', l: 'London', st: '', c: 'GB', key: 'rsa2048', file: '' }
const fmt = (d?: Date) => (d && !Number.isNaN(d.getTime()) ? d.toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'UTC', timeZoneName: 'short' }) : '—')

function Card({ d }: { d: Decoded }) {
  const [fp, setFp] = useState('')
  useEffect(() => { fingerprint(d.der).then(setFp).catch(() => setFp('')) }, [d.der])
  const rows: [string, string][] = [
    ['Subject', d.subject],
    ...(d.issuer ? [['Issuer', d.issuer] as [string, string]] : []),
    ...(d.notBefore ? [['Valid from', fmt(d.notBefore)] as [string, string], ['Valid until', fmt(d.notAfter)] as [string, string]] : []),
    ['Public key', d.key.detail],
    ['Signature', d.signature],
    ...(d.serial ? [['Serial', d.serial] as [string, string]] : []),
    ...(d.ext.keyUsage.length ? [['Key usage', d.ext.keyUsage.join(', ')] as [string, string]] : []),
    ...(d.ext.eku.length ? [['Extended key usage', d.ext.eku.join(', ')] as [string, string]] : []),
    ...(d.ext.isCA !== undefined ? [['Basic constraints', d.ext.isCA ? `CA${d.ext.pathLen !== undefined ? `, path length ${d.ext.pathLen}` : ''}` : 'Not a CA (end-entity)'] as [string, string]] : []),
    ...(d.ext.other.length ? [['Other extensions', d.ext.other.join(', ')] as [string, string]] : []),
    ['SHA-256 fingerprint', fp || '…'],
  ]
  const summary = [`${d.kind === 'csr' ? 'Certificate request' : 'Certificate'}`, ...rows.map(([k, v]) => `${k}: ${v}`), `SANs: ${d.ext.san.join(', ') || 'none'}`].join('\n')
  return (
    <section className="cert-card" aria-label={d.kind}>
      <div className="cert-head">
        <span className="chip">{d.kind === 'csr' ? 'CSR' : d.ext.isCA ? 'CA certificate' : 'Certificate'}</span>
        <b>{d.subjectParts.find(([k]) => k === 'CN')?.[1] ?? d.subject}</b>
      </div>
      <ul className="findings">{d.findings.map((f) => <li key={f.text} className={f.level}>{f.level === 'ok' ? '✓' : f.level === 'warn' ? '!' : '✕'} {f.text}</li>)}</ul>
      {d.ext.san.length > 0 && <div className="pill-row" aria-label="Subject Alternative Names">{d.ext.san.map((s) => <span key={s} className="chip mono">{s}</span>)}</div>}
      <dl className="kv">{rows.map(([k, v]) => <div key={k} style={{ display: 'contents' }}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      <OutputBox tool={TOOL} label="Summary" value={summary} filename={`${d.kind}-summary.txt`} minRows={3} wrap />
    </section>
  )
}

export default function CertToolkit({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(BUILD, query, '1', 'hash')
  const [pem, setPem] = useState(SAMPLE_CERT) // never in the URL
  const [now, setNow] = useState<Date | null>(null)
  useEffect(() => setNow(new Date()), [])
  const text = useDebounced(pem, 150)
  const result = useMemo(() => (now ? decodeAll(text, now) : null), [text, now])

  const input: CsrInput = { cn: s.cn, sans: s.sans, o: s.o, l: s.l, st: s.st, c: s.c.toUpperCase(), key: s.key as CsrInput['key'], file: s.file }
  const base = (s.file.trim() || (s.cn.trim() || 'server').replace(/^\*\./, 'wildcard.').replace(/[^a-z0-9.-]/gi, '_'))
  const add = (prefix: string) => {
    const root = s.cn.replace(/^(\*|www|mail|autodiscover)\./, '')
    if (!root.includes('.')) return
    const name = `${prefix}.${root}`
    if (!sanList(input).includes(name)) set({ sans: `${s.sans} ${name}`.trim() })
  }

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => { if (s.tab === 'decode') setPem(SAMPLE_CERT); else reset({ ...BUILD, tab: 'build' }) }} onClear={() => { if (s.tab === 'decode') setPem(''); else reset({ ...BUILD, tab: 'build', cn: '', sans: '', o: '', l: '', c: '' }) }} share={s.tab === 'build'}>
        <Segmented label="Mode" value={s.tab as 'decode' | 'build'} onChange={(tab) => set({ tab })} options={[{ value: 'decode', label: 'Decode certificate / CSR' }, { value: 'build', label: 'Build a CSR' }]} />
      </ToolBar>

      {s.tab === 'decode' ? (
        <>
          <Field label="PEM certificate, chain or CSR" hint="Paste one or more -----BEGIN CERTIFICATE----- or CERTIFICATE REQUEST blocks. Decoded locally.">
            {(id) => <textarea id={id} value={pem} onChange={(e) => setPem(e.target.value)} spellCheck={false} style={{ minHeight: 200 }} placeholder="-----BEGIN CERTIFICATE-----" />}
          </Field>
          {result?.privateKey && <div className="alert danger">You pasted a PRIVATE KEY. It wasn’t processed, but treat it as exposed if you’ve shared it anywhere else, and never paste private keys into websites.</div>}
          {result?.errors.map((e) => <div key={e} className="alert">{e}</div>)}
          {result && result.items.length > 1 && <p className="note">{result.items.length} items found. A chain should go from your certificate up to (but usually not including) the root.</p>}
          <div style={{ display: 'grid', gap: 16 }}>{result?.items.map((d, i) => <Card key={i} d={d} />)}</div>
        </>
      ) : (
        <>
          <div className="tool-grid">
            <Field label="Main hostname (CN)" hint="Also added as the first SAN">{(id) => <input id={id} className="mono" value={s.cn} onChange={(e) => set({ cn: e.target.value })} placeholder="mail.contoso.com" />}</Field>
            <Field label="Other names (SANs)" hint={<>Space or comma-separated. Quick add: <button type="button" className="copy-btn" onClick={() => add('www')}>+ www</button> <button type="button" className="copy-btn" onClick={() => add('autodiscover')}>+ autodiscover</button></>}>
              {(id) => <input id={id} className="mono" value={s.sans} onChange={(e) => set({ sans: e.target.value })} placeholder="autodiscover.contoso.com" />}
            </Field>
            <Field label="Organisation (O)">{(id) => <input id={id} value={s.o} onChange={(e) => set({ o: e.target.value })} />}</Field>
            <div className="tool-grid" style={{ gap: 12 }}>
              <Field label="City (L)">{(id) => <input id={id} value={s.l} onChange={(e) => set({ l: e.target.value })} />}</Field>
              <Field label="Country (C)">{(id) => <input id={id} value={s.c} maxLength={2} onChange={(e) => set({ c: e.target.value.toUpperCase() })} className="mono" />}</Field>
            </div>
            <div className="field">
              <span className="field-label">Key</span>
              <Segmented label="Key type" value={s.key as CsrInput['key']} onChange={(key) => set({ key })} options={[{ value: 'rsa2048', label: 'RSA 2048' }, { value: 'rsa3072', label: 'RSA 3072' }, { value: 'rsa4096', label: 'RSA 4096' }, { value: 'p256', label: 'ECDSA P-256' }, { value: 'p384', label: 'P-384' }]} />
              <small>RSA 2048 works everywhere; ECDSA P-256 is faster and smaller</small>
            </div>
            <Field label="File name (optional)">{(id) => <input id={id} className="mono" value={s.file} onChange={(e) => set({ file: e.target.value })} placeholder={base} />}</Field>
          </div>
          <div className="pill-row">{sanList(input).map((n) => <span key={n} className="chip mono">{n}</span>)}</div>
          {csrWarnings(input).map((w) => <div key={w} className="alert">{w}</div>)}
          <div className="tool-cols">
            <OutputBox tool={TOOL} label={`${base}.cnf (OpenSSL config)`} value={opensslConfig(input)} filename={`${base}.cnf`} minRows={10} />
            <div style={{ display: 'grid', gap: 12, alignContent: 'start' }}>
              <OutputBox tool={TOOL} label="OpenSSL command (Linux / macOS / WSL)" value={opensslCommand(input)} filename="make-csr.sh" minRows={4} wrap />
              <OutputBox tool={TOOL} label="Windows certreq (request.inf)" value={certreqInf(input)} filename="request.inf" minRows={6} />
            </div>
          </div>
          <p className="note">The private key is created on your machine by OpenSSL or certreq. Keep it there; your CA only needs the .csr file.</p>
        </>
      )}
    </div>
  )
}
