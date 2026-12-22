'use client'
import { useEffect, useState } from 'react'
import { Field, OutputBox, Segmented, ToolBar, useUrlState, type ToolProps } from './kit'
import { SourceLinks } from './kit/sources'
import { LAST_CHECKED, SOURCES, decode, formatUuid, ulid, uuidV4, uuidV7, type Format } from './UuidUlid.logic'

const TOOL = 'uuid-ulid-tool'
const DEFAULTS = { kind: 'v4', count: 5, format: 'standard' }
type Kind = 'v4' | 'v7' | 'ulid'

function generate(kind: Kind, count: number, format: Format): string {
  const n = Math.min(1000, Math.max(1, Math.floor(count) || 1))
  return Array.from({ length: n }, () => (kind === 'ulid' ? ulid() : formatUuid(kind === 'v7' ? uuidV7() : uuidV4(), format))).join('\n')
}

export default function UuidUlid({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(DEFAULTS, query)
  const kind = (['v4', 'v7', 'ulid'].includes(s.kind) ? s.kind : 'v4') as Kind
  const format = (['standard', 'upper', 'braces', 'nohyphens', 'urn'].includes(s.format) ? s.format : 'standard') as Format
  // Generated client-side only, after hydration, so the server never renders an ID.
  const [ids, setIds] = useState('')
  const [nonce, setNonce] = useState(0)
  useEffect(() => { setIds(generate(kind, s.count, format)) }, [kind, s.count, format, nonce])
  const [input, setInput] = useState('')
  const d = input.trim() ? decode(input) : null

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => { reset(DEFAULTS); setInput('{C232AB00-9414-11EC-B3C8-9F6BDECED846}') }} onClear={() => setInput('')} share />
      <div className="tool-grid">
        <div className="field">
          <span className="field-label">Generate</span>
          <Segmented label="Type" value={kind} onChange={(v) => set({ kind: v })} options={[{ value: 'v4', label: 'UUID v4 (random)' }, { value: 'v7', label: 'UUID v7 (time-ordered)' }, { value: 'ulid', label: 'ULID' }]} />
        </div>
        <Field label="How many (1–1000)">{(id) => <input id={id} className="mono" inputMode="numeric" value={s.count} onChange={(e) => set({ count: Number(e.target.value) || 1 })} />}</Field>
      </div>
      {kind !== 'ulid' && (
        <div className="pill-row">
          {([['standard', 'lowercase'], ['upper', 'UPPERCASE'], ['braces', '{braces}'], ['nohyphens', 'no hyphens'], ['urn', 'urn:uuid:']] as const).map(([v, l]) => (
            <button key={v} type="button" className={`pill ${format === v ? 'on' : ''}`} onClick={() => set({ format: v })}>{l}</button>
          ))}
        </div>
      )}
      <div className="pill-row" style={{ marginTop: 8 }}><button type="button" className="btn ghost sm" onClick={() => setNonce((n) => n + 1)}>↻ Generate new</button></div>
      <OutputBox tool={TOOL} label={kind === 'ulid' ? 'ULIDs' : `UUID ${kind}`} value={ids} filename={`${kind}.txt`} minRows={5} />

      <h3>Decode a UUID, GUID or ULID</h3>
      <Field label="Paste one" hint="Any format: braces, uppercase, no hyphens or urn:uuid:" error={d?.kind === 'error' ? d.message : null}>
        {(id) => <input id={id} className="mono" value={input} onChange={(e) => setInput(e.target.value)} placeholder="018f3c1e-7b2a-7c4d-9e1f-2a3b4c5d6e7f" spellCheck={false} />}
      </Field>
      {d && d.kind !== 'error' && (
        <div className="table-wrap">
          <table className="result compact">
            <tbody>
              <tr><td>Type</td><td>{d.kind === 'ulid' ? 'ULID' : `UUID version ${d.version}: ${d.versionName}`}</td></tr>
              <tr><td>Canonical</td><td className="mono" style={{ overflowWrap: 'anywhere' }}>{d.canonical}</td></tr>
              {d.kind === 'uuid' && <tr><td>Variant</td><td>{d.variant}</td></tr>}
              {d.time && <tr><td>Created</td><td className="mono">{d.time.toISOString()} (UTC)</td></tr>}
              {d.kind === 'uuid' && d.note && <tr><td>Note</td><td style={{ whiteSpace: 'normal' }}>{d.note}</td></tr>}
              {d.kind === 'uuid' && (d.version === 4 || d.version === 3 || d.version === 5) && <tr><td>Time</td><td>None: this version has no timestamp.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
      <p className="note">UUID v7 and ULIDs start with the creation time, so they sort in order and make better database keys than v4; they also reveal when they were made. Generated with your browser’s secure random number generator. Nothing is sent anywhere. Last checked {LAST_CHECKED}.<SourceLinks sources={SOURCES} /></p>
    </div>
  )
}
