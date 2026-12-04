'use client'
import { useCallback, useEffect, useState } from 'react'
import { Check, Field, Segmented, ToolBar, useUrlState, type ToolProps } from './kit'
import { apiKey, passphrase, password, passwordEntropy, phraseEntropy, strength, uuidV4, uuidV7, type KeyFormat } from './Password.logic'

const TOOL = 'password-key-generator'
type Mode = 'password' | 'phrase' | 'key' | 'uuid'
const DEFAULTS = { mode: 'password', length: 20, lower: true, upper: true, digits: true, symbols: true, noAmbiguous: true, words: 6, separator: '-', capitalise: true, addNumber: false, bytes: 32, format: 'base62', prefix: '', uuid: 'v4', count: 5 }

export default function Password({ query }: ToolProps) {
  // Only the options go in the URL. Generated values never leave this page.
  const [o, set, reset] = useUrlState(DEFAULTS, query)
  const mode = (['password', 'phrase', 'key', 'uuid'].includes(o.mode) ? o.mode : 'password') as Mode
  const [items, setItems] = useState<string[]>([])
  const [copied, setCopied] = useState<number | null>(null)
  const count = Math.max(1, Math.min(50, o.count))

  const generate = useCallback(() => {
    const one = () => {
      if (mode === 'phrase') return passphrase(o)
      if (mode === 'key') return apiKey(o.bytes, o.format as KeyFormat, o.prefix)
      if (mode === 'uuid') return o.uuid === 'v7' ? uuidV7() : uuidV4()
      return password(o)
    }
    setItems(Array.from({ length: count }, one))
  }, [mode, o, count])
  useEffect(() => { generate() }, [generate]) // generated in the browser only, never on the server

  const bits = mode === 'phrase' ? phraseEntropy(o) : mode === 'key' ? (o.format === 'base62' ? Math.floor(Math.ceil((o.bytes * 8) / Math.log2(62)) * Math.log2(62)) : o.bytes * 8) : mode === 'uuid' ? (o.uuid === 'v7' ? 74 : 122) : passwordEntropy(o)
  const st = strength(bits)

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset(DEFAULTS)} share>
        <button type="button" className="btn primary sm" onClick={generate}>Generate again</button>
      </ToolBar>
      <Segmented label="What to generate" value={mode} onChange={(m) => set({ mode: m })} options={[{ value: 'password', label: 'Password' }, { value: 'phrase', label: 'Passphrase' }, { value: 'key', label: 'API key / secret' }, { value: 'uuid', label: 'UUID' }]} />

      <div className="tool-grid" style={{ marginTop: 14 }}>
        {mode === 'password' && <>
          <Field label={`Length: ${o.length}`}>{(id) => <input id={id} type="range" min={8} max={64} value={o.length} onChange={(e) => set({ length: Number(e.target.value) })} />}</Field>
          <div className="field">
            <Check label="Lower case (a–z)" checked={o.lower} onChange={(v) => set({ lower: v })} />
            <Check label="Upper case (A–Z)" checked={o.upper} onChange={(v) => set({ upper: v })} />
            <Check label="Numbers (0–9)" checked={o.digits} onChange={(v) => set({ digits: v })} />
            <Check label="Symbols (!@#…)" checked={o.symbols} onChange={(v) => set({ symbols: v })} />
            <Check label="Avoid look-alikes (I l 1 O 0 o)" checked={o.noAmbiguous} onChange={(v) => set({ noAmbiguous: v })} />
          </div>
        </>}
        {mode === 'phrase' && <>
          <Field label={`Words: ${o.words}`}>{(id) => <input id={id} type="range" min={3} max={12} value={o.words} onChange={(e) => set({ words: Number(e.target.value) })} />}</Field>
          <div className="field">
            <Field label="Separator">{(id) => <input id={id} className="mono" maxLength={3} value={o.separator} onChange={(e) => set({ separator: e.target.value })} style={{ width: 80 }} />}</Field>
            <Check label="Capitalise words" checked={o.capitalise} onChange={(v) => set({ capitalise: v })} />
            <Check label="Add a number" checked={o.addNumber} onChange={(v) => set({ addNumber: v })} hint="For sites that insist on a digit" />
          </div>
        </>}
        {mode === 'key' && <>
          <Field label={`Random bytes: ${o.bytes} (${o.bytes * 8} bits)`}>{(id) => <input id={id} type="range" min={16} max={64} step={8} value={o.bytes} onChange={(e) => set({ bytes: Number(e.target.value) })} />}</Field>
          <div className="field">
            <span className="field-label">Encoding</span>
            <Segmented label="Encoding" value={o.format as KeyFormat} onChange={(format) => set({ format })} options={[{ value: 'base62', label: 'Base62' }, { value: 'hex', label: 'Hex' }, { value: 'base64url', label: 'Base64url' }]} />
            <Field label="Prefix (optional)" hint="e.g. sk_live, so leaked keys are easy to spot and scan for">{(id) => <input id={id} className="mono" value={o.prefix} maxLength={16} onChange={(e) => set({ prefix: e.target.value })} />}</Field>
          </div>
        </>}
        {mode === 'uuid' && (
          <div className="field">
            <Segmented label="UUID version" value={o.uuid as 'v4' | 'v7'} onChange={(uuid) => set({ uuid })} options={[{ value: 'v4', label: 'v4 (random)' }, { value: 'v7', label: 'v7 (time-ordered)' }]} />
            <small className="muted" style={{ display: 'block', marginTop: 6 }}>{o.uuid === 'v7' ? 'Starts with the creation time, so database indexes stay compact. Don’t use where the time must stay secret.' : '122 random bits. The usual choice for IDs.'}</small>
          </div>
        )}
        <Field label={`How many: ${count}`}>{(id) => <input id={id} type="range" min={1} max={20} value={count} onChange={(e) => set({ count: Number(e.target.value) })} />}</Field>
      </div>

      {mode !== 'uuid' && (
        <div className={`callout ${st.tone === 'ok' ? 'tip' : 'warning'}`} aria-live="polite">
          <strong>{bits} bits of entropy · {st.label}</strong>
          {bits >= 70 ? 'Far beyond what can be guessed online or cracked offline with today’s hardware.' : 'Make it longer, or add more character types, for anything important.'}
        </div>
      )}

      <ul className="gen-list" aria-live="polite">
        {items.map((v, i) => (
          <li key={i}>
            <code>{v}</code>
            <button type="button" className="btn ghost sm" onClick={() => { navigator.clipboard?.writeText(v); setCopied(i); setTimeout(() => setCopied(null), 1200) }}>{copied === i ? 'Copied' : 'Copy'}</button>
          </li>
        ))}
      </ul>
      <p className="note">Generated in your browser with the Web Crypto API (crypto.getRandomValues), using rejection sampling so every character is equally likely. Nothing is sent or stored. Use a password manager rather than reusing anything.</p>
    </div>
  )
}
