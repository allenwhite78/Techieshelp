'use client'
import { useEffect, useState } from 'react'
import { Field, OutputBox, Segmented, ToolBar, useDebounced, useUrlState, type ToolProps } from './kit'
import { SourceLinks } from './kit/sources'
import { ALGOS, LAST_CHECKED, SOURCES, decode, digest, encode, extractHash, guessAlgo, type Algo, type Codec } from './Hash.logic'

const TOOL = 'hash-encoding-suite'
const MAX_FILE = 1024 ** 3 // 1 GB: Web Crypto needs the whole file in memory
type Tab = 'file' | 'text' | 'codec'

export default function Hash({ query }: ToolProps) {
  const [s, set] = useUrlState({ tab: 'file', codec: 'base64', dir: 'encode' }, query)
  const tab = (['file', 'text', 'codec'].includes(s.tab) ? s.tab : 'file') as Tab
  return (
    <div className="tool">
      <ToolBar tool={TOOL} share />
      <Segmented label="Mode" value={tab} onChange={(t) => set({ tab: t })} options={[{ value: 'file', label: 'Check a file' }, { value: 'text', label: 'Hash text' }, { value: 'codec', label: 'Encode / decode' }]} />
      <div style={{ marginTop: 16 }}>
        {tab === 'file' && <FileHash />}
        {tab === 'text' && <TextHash />}
        {tab === 'codec' && <Codecs codec={s.codec as Codec} dir={s.dir as 'encode' | 'decode'} set={set} />}
      </div>
      <p className="note">Everything runs in your browser: files are read locally and never uploaded. MD5 and SHA-1 are fine for spotting corrupted downloads but broken for security; use SHA-256 or better. Last checked {LAST_CHECKED}.<SourceLinks sources={SOURCES} /></p>
    </div>
  )
}

function FileHash() {
  const [file, setFile] = useState<File | null>(null)
  const [expected, setExpected] = useState('')
  const [hashes, setHashes] = useState<Partial<Record<Algo, string>>>({})
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const want = extractHash(expected)
  const wantAlgo = guessAlgo(want)

  async function run(f: File) {
    setFile(f); setHashes({}); setErr(null)
    if (f.size > MAX_FILE) { setErr('Files over 1 GB are too big to hash in a browser tab. Use: certutil -hashfile <file> SHA256 (Windows) or sha256sum <file> (Linux/macOS).'); return }
    setBusy(true)
    try {
      const data = new Uint8Array(await f.arrayBuffer())
      const out: Partial<Record<Algo, string>> = {}
      for (const a of ALGOS) { out[a] = await digest(a, data); setHashes({ ...out }) }
    } catch { setErr('Couldn’t read that file.') } finally { setBusy(false) }
  }

  const match = wantAlgo && hashes[wantAlgo] ? hashes[wantAlgo] === want : null
  return (
    <>
      <label className="dropzone" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) run(f) }}>
        <input type="file" onChange={(e) => { const f = e.target.files?.[0]; if (f) run(f) }} style={{ display: 'none' }} />
        <strong>{file ? file.name : 'Drop a file here, or click to choose'}</strong>
        <span className="muted">{file ? `${(file.size / 1024 / 1024).toFixed(1)} MB${busy ? ' · hashing…' : ''}` : 'An ISO, installer or download you want to verify'}</span>
      </label>
      <Field label="Expected checksum (optional)" hint="Paste it from the download page; the type is detected from its length">
        {(id) => <input id={id} className="mono" value={expected} onChange={(e) => setExpected(e.target.value)} placeholder="e.g. 3f5b…c9a1" spellCheck={false} />}
      </Field>
      {err && <p className="callout warning">{err}</p>}
      {match != null && (
        <div className={`callout ${match ? 'tip' : 'warning'}`} aria-live="polite">
          <strong>{match ? `${wantAlgo} matches` : `${wantAlgo} does NOT match`}</strong>
          {match ? 'The file is identical to the one the publisher checksummed.' : 'The file is corrupted, incomplete or not the one the publisher meant. Download it again from the official source.'}
        </div>
      )}
      {expected.trim() && !wantAlgo && <p className="muted">That doesn’t look like an MD5, SHA-1 or SHA-2 checksum.</p>}
      {Object.keys(hashes).length > 0 && (
        <dl className="decode" style={{ marginTop: 12 }}>
          {ALGOS.filter((a) => hashes[a]).map((a) => <HashRow key={a} algo={a} value={hashes[a]!} hit={a === wantAlgo ? match : null} />)}
        </dl>
      )}
    </>
  )
}

function TextHash() {
  const [text, setText] = useState('')
  const q = useDebounced(text, 150)
  const [hashes, setHashes] = useState<Partial<Record<Algo, string>>>({})
  useEffect(() => {
    let live = true
    const data = new TextEncoder().encode(q)
    Promise.all(ALGOS.map(async (a) => [a, await digest(a, data)] as const)).then((r) => { if (live) setHashes(Object.fromEntries(r)) })
    return () => { live = false }
  }, [q])
  return (
    <>
      <Field label="Text" hint="Hashed as UTF-8, exactly as typed (including any trailing newline)">{(id) => <textarea id={id} className="mono" rows={4} value={text} onChange={(e) => setText(e.target.value)} />}</Field>
      <dl className="decode">{ALGOS.map((a) => hashes[a] && <HashRow key={a} algo={a} value={hashes[a]!} hit={null} />)}</dl>
    </>
  )
}

function Codecs({ codec, dir, set }: { codec: Codec; dir: 'encode' | 'decode'; set: (p: { codec?: string; dir?: string }) => void }) {
  const [text, setText] = useState('')
  const c = (['base64', 'base64url', 'url', 'hex', 'html'] as Codec[]).includes(codec) ? codec : 'base64'
  const r = dir === 'decode' ? decode(c, text) : { ok: true as const, value: encode(c, text) }
  return (
    <>
      <div className="pill-row">
        <Segmented label="Encoding" value={c} onChange={(v) => set({ codec: v })} options={[{ value: 'base64', label: 'Base64' }, { value: 'base64url', label: 'Base64url' }, { value: 'url', label: 'URL' }, { value: 'hex', label: 'Hex' }, { value: 'html', label: 'HTML entities' }]} />
        <Segmented label="Direction" value={dir} onChange={(v) => set({ dir: v })} options={[{ value: 'encode', label: 'Encode' }, { value: 'decode', label: 'Decode' }]} />
      </div>
      <Field label="Input" error={text && !r.ok ? r.error : null}>{(id) => <textarea id={id} className="mono" rows={5} value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} />}</Field>
      <OutputBox tool={TOOL} label="Output" value={text && r.ok ? r.value : ''} filename={`${dir}d.txt`} minRows={4} />
      {r.ok && text && <button type="button" className="btn ghost sm" onClick={() => { setText(r.value); set({ dir: dir === 'encode' ? 'decode' : 'encode' }) }}>⇅ Swap input and output</button>}
    </>
  )
}

function HashRow({ algo, value, hit }: { algo: Algo; value: string; hit: boolean | null }) {
  return (
    <>
      <dt>{algo}{hit === true ? ' ✓' : hit === false ? ' ✗' : ''}</dt>
      <dd style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <span style={{ wordBreak: 'break-all', color: hit === false ? 'var(--rose)' : hit ? 'var(--lime)' : undefined }}>{value}</span>
        <button type="button" className="btn ghost sm" style={{ padding: '0 6px', minHeight: 0 }} aria-label={`Copy ${algo}`} onClick={() => navigator.clipboard?.writeText(value)}>⧉</button>
      </dd>
    </>
  )
}
