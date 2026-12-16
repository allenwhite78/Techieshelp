'use client'
import { useId } from 'react'
import type { SchemaNode } from './Homebridge.plugins'

/**
 * A form drawn from a plugin's own config.schema.json (smart home handoff §2.2). It edits a plain settings object;
 * the block's JSON box shows the same object, so anything the form can't draw can still be typed there.
 * Objects nest two levels in the form; anything deeper is edited as JSON in place.
 */
type O = Record<string, unknown>
const isObj = (x: unknown): x is O => !!x && typeof x === 'object' && !Array.isArray(x)
const label = (k: string, s: SchemaNode) => s.title || k
const MAX_DEPTH = 3

function Hint({ s }: { s: SchemaNode }) {
  return s.description ? <span className="hbf-hint">{s.description.length > 220 ? `${s.description.slice(0, 217)}…` : s.description}</span> : null
}

function Scalar({ k, s, value, onChange, required }: { k: string; s: SchemaNode; value: unknown; onChange: (v: unknown) => void; required?: boolean }) {
  const id = useId()
  const t = s.type
  const text = `${label(k, s)}${required ? ' *' : ''}`
  if (t === 'boolean') {
    return (
      <div className="hbf-field hbf-bool">
        <label htmlFor={id}><input id={id} type="checkbox" checked={value === undefined ? s.default === true : value === true} onChange={(e) => onChange(e.target.checked)} /> {text}</label>
        <Hint s={s} />
      </div>
    )
  }
  if (s.enum) {
    const cur = value === undefined ? '' : JSON.stringify(value)
    return (
      <div className="hbf-field">
        <label htmlFor={id}>{text}</label>
        <select id={id} value={cur} onChange={(e) => onChange(e.target.value === '' ? undefined : JSON.parse(e.target.value))}>
          <option value="">{s.default !== undefined ? `Default (${String(s.default)})` : 'Not set'}</option>
          {s.enum.map((v, i) => <option key={JSON.stringify(v)} value={JSON.stringify(v)}>{s.enumNames?.[i] ?? String(v)}</option>)}
        </select>
        <Hint s={s} />
      </div>
    )
  }
  const num = t === 'integer' || t === 'number'
  return (
    <div className="hbf-field">
      <label htmlFor={id}>{text}</label>
      <input
        id={id}
        className={num || /path|url|host|address|ip|topic|source|mac|id$/i.test(k) ? 'mono' : undefined}
        type={s.format === 'password' ? 'password' : num ? 'number' : 'text'}
        autoComplete={s.format === 'password' ? 'off' : undefined}
        inputMode={num ? (t === 'integer' ? 'numeric' : 'decimal') : undefined}
        min={s.minimum}
        max={s.maximum}
        step={t === 'integer' ? 1 : s.multipleOf ?? 'any'}
        placeholder={s.placeholder !== undefined ? String(s.placeholder) : s.default !== undefined ? String(s.default) : undefined}
        value={value === undefined || value === null ? '' : String(value)}
        onChange={(e) => {
          const v = e.target.value
          if (v === '') return onChange(undefined)
          onChange(num ? (Number.isFinite(Number(v)) ? Number(v) : v) : v)
        }}
      />
      <Hint s={s} />
    </div>
  )
}

/** A list of plain values: one per line. */
function LineList({ k, s, value, onChange }: { k: string; s: SchemaNode; value: unknown; onChange: (v: unknown) => void }) {
  const id = useId()
  const items = Array.isArray(value) ? value : []
  const num = s.items?.type === 'integer' || s.items?.type === 'number'
  if (s.items?.enum) {
    return (
      <fieldset className="hbf-field hbf-multi">
        <legend>{label(k, s)}</legend>
        {s.items.enum.map((v, i) => (
          <label key={String(v)}><input type="checkbox" checked={items.some((x) => x === v)} onChange={(e) => onChange(e.target.checked ? [...items, v] : items.filter((x) => x !== v))} /> {s.items?.enumNames?.[i] ?? String(v)}</label>
        ))}
        <Hint s={s} />
      </fieldset>
    )
  }
  return (
    <div className="hbf-field">
      <label htmlFor={id}>{label(k, s)} <span className="muted">(one per line)</span></label>
      <textarea id={id} className="mono" rows={Math.min(6, Math.max(2, items.length + 1))} value={items.map(String).join('\n')}
        placeholder={s.items?.placeholder !== undefined ? String(s.items.placeholder) : undefined}
        onChange={(e) => { const xs = e.target.value.split('\n').map((x) => x.trim()).filter(Boolean); onChange(xs.length ? xs.map((x) => (num && Number.isFinite(Number(x)) ? Number(x) : x)) : undefined) }} />
      <Hint s={s} />
    </div>
  )
}

function RawJson({ k, s, value, onChange }: { k: string; s: SchemaNode; value: unknown; onChange: (v: unknown) => void }) {
  const id = useId()
  return (
    <div className="hbf-field">
      <label htmlFor={id}>{label(k, s)} <span className="muted">(JSON)</span></label>
      <textarea id={id} className="mono" rows={3} defaultValue={value === undefined ? '' : JSON.stringify(value, null, 2)}
        onBlur={(e) => { const t = e.target.value.trim(); if (!t) return onChange(undefined); try { onChange(JSON.parse(t)) } catch { /* keep typing; the block’s JSON box shows the saved value */ } }} />
      <Hint s={s} />
    </div>
  )
}

function Node({ k, s, value, onChange, depth, required }: { k: string; s: SchemaNode; value: unknown; onChange: (v: unknown) => void; depth: number; required?: boolean }) {
  const t = s.type ?? (s.properties ? 'object' : 'string')
  if (t === 'object') {
    if (!s.properties || depth >= MAX_DEPTH) return <RawJson k={k} s={s} value={value} onChange={onChange} />
    return (
      <fieldset className="hbf-group">
        <legend>{label(k, s)}</legend>
        <Hint s={s} />
        <Fields s={s} value={isObj(value) ? value : {}} onChange={(v) => onChange(Object.keys(v).length ? v : undefined)} depth={depth + 1} />
      </fieldset>
    )
  }
  if (t === 'array') {
    if (s.items?.type === 'object' || s.items?.properties) {
      if (depth >= MAX_DEPTH) return <RawJson k={k} s={s} value={value} onChange={onChange} />
      const items = Array.isArray(value) ? value : []
      const set = (i: number, v: unknown) => onChange(items.map((x, j) => (j === i ? v : x)))
      const one = s.items.title || label(k, s).replace(/s$/, '')
      return (
        <fieldset className="hbf-group">
          <legend>{label(k, s)}</legend>
          <Hint s={s} />
          {items.map((it, i) => (
            <div key={i} className="hbf-item">
              <p className="hbf-item-head"><strong>{one} {i + 1}{isObj(it) && typeof it.name === 'string' && it.name ? `: ${it.name}` : ''}</strong> <button type="button" className="btn ghost sm" onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label={`Remove ${one} ${i + 1}`}>Remove</button></p>
              <Fields s={s.items!} value={isObj(it) ? it : {}} onChange={(v) => set(i, v)} depth={depth + 1} />
            </div>
          ))}
          <button type="button" className="btn ghost sm" onClick={() => onChange([...items, {}])}>+ {one}</button>
        </fieldset>
      )
    }
    return <LineList k={k} s={s} value={value} onChange={onChange} />
  }
  return <Scalar k={k} s={s} value={value} onChange={onChange} required={required} />
}

/** Every property of an object schema, required ones first. Keys the form edits are written; others are kept. */
export function Fields({ s, value, onChange, depth = 0, skip = [] }: { s: SchemaNode; value: O; onChange: (v: O) => void; depth?: number; skip?: string[] }) {
  const req = new Set(s.required ?? [])
  const keys = Object.keys(s.properties ?? {}).filter((k) => !skip.includes(k)).sort((a, b) => Number(req.has(b)) - Number(req.has(a)))
  const set = (k: string, v: unknown) => {
    const next = { ...value }
    if (v === undefined) delete next[k]
    else next[k] = v
    onChange(next)
  }
  // Required settings and ones already set are shown; the rest wait under "More settings", so long schemas stay short.
  const shown = keys.filter((k) => req.has(k) || value[k] !== undefined)
  const more = keys.filter((k) => !shown.includes(k))
  const node = (k: string) => <Node key={k} k={k} s={s.properties![k]!} value={value[k]} onChange={(v) => set(k, v)} depth={depth} required={req.has(k)} />
  return (
    <>
      {shown.length > 0 && <div className="hbf-fields">{shown.map(node)}</div>}
      {more.length > 0 && (
        <details className="hbf-more">
          <summary>{shown.length ? 'More settings' : 'Settings'} ({more.length})</summary>
          <div className="hbf-fields">{more.map(node)}</div>
        </details>
      )}
    </>
  )
}
