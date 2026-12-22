'use client'
import { useEffect, useState } from 'react'
import { Field, ToolBar, useUrlState, type ToolProps } from './kit'
import { SourceLinks } from './kit/sources'
import { DEFAULT_ZONES, LAST_CHECKED, SOURCES, formats, inZone, parseTimestamp, relative } from './Timestamp.logic'

const TOOL = 'timestamp-converter'
const EXAMPLES = ['1796381769', '2026-12-04T10:53:01Z', '133778880000000000', '04/Dec/2026:10:53:01 +0000', 'Dec  4 10:53:01', '46360.5']

export default function Timestamp({ query }: ToolProps) {
  const [s, set, reset] = useUrlState({ t: '', zones: DEFAULT_ZONES.join(',') }, query)
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => { setNow(Date.now()); const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id) }, [])
  const readings = s.t.trim() ? parseTimestamp(s.t) : []
  const [pick, setPick] = useState(0)
  const r = readings[Math.min(pick, readings.length - 1)]
  const zones = s.zones.split(',').map((z) => z.trim()).filter(Boolean)
  const [newZone, setNewZone] = useState('')
  const allZones = typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : DEFAULT_ZONES

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset({ t: '1796381769', zones: s.zones })} onClear={() => set({ t: '' })} share>
        <button type="button" className="btn ghost sm" onClick={() => now && set({ t: String(Math.floor(now / 1000)) })}>Now</button>
      </ToolBar>
      <Field label="Timestamp" hint="Unix (s/ms/µs/ns), ISO 8601, Windows FILETIME or AD lastLogon, .NET ticks, Excel, Apache, syslog or M/D/YYYY" error={s.t.trim() && !readings.length ? 'Not a timestamp format this tool knows' : null}>
        {(id) => <input id={id} className="mono" value={s.t} onChange={(e) => { set({ t: e.target.value }); setPick(0) }} placeholder="1796381769" spellCheck={false} autoFocus />}
      </Field>
      <div className="pill-row" style={{ marginTop: -8 }}>{EXAMPLES.map((e) => <button key={e} type="button" className="pill" onClick={() => { set({ t: e }); setPick(0) }}>{e}</button>)}</div>

      {readings.length > 1 && (
        <div className="field" style={{ marginTop: 12 }}>
          <span className="field-label">It could be…</span>
          <div className="pill-row">{readings.map((x, i) => <button key={x.as} type="button" className={`pill ${i === pick ? 'on' : ''}`} onClick={() => setPick(i)}>{x.as}: {new Date(x.ms).toISOString().slice(0, 19).replace('T', ' ')}</button>)}</div>
        </div>
      )}

      {r && (
        <>
          <div className="callout tip" aria-live="polite">
            <strong>{r.as}</strong>
            <span className="mono">{new Date(r.ms).toISOString()}</span>{now != null && ` · ${relative(r.ms, now)}`}
            {r.assumedUtc && <div className="muted" style={{ fontSize: 14 }}>The input has no time zone, so it’s read as UTC. Pick the zone it was logged in below to see it correctly.</div>}
          </div>
          <div className="tool-cols">
            <div>
              <h3 style={{ marginTop: 8 }}>Formats</h3>
              <dl className="decode">{formats(r.ms).map((f) => <FragmentRow key={f.label} label={f.label} value={f.value} />)}</dl>
            </div>
            <div>
              <h3 style={{ marginTop: 8 }}>Time zones</h3>
              <dl className="decode">
                {zones.map((z) => (
                  <FragmentRow key={z} label={z} value={inZone(r.ms, z) ?? 'Unknown zone'} onRemove={() => set({ zones: zones.filter((x) => x !== z).join(',') })} />
                ))}
              </dl>
              <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                <input list="tz-list" aria-label="Add a time zone" className="mono" value={newZone} onChange={(e) => setNewZone(e.target.value)} placeholder="Add zone, e.g. Asia/Tokyo" style={{ flex: 1 }} />
                <datalist id="tz-list">{allZones.map((z) => <option key={z} value={z} />)}</datalist>
                <button type="button" className="btn ghost sm" disabled={!inZone(0, newZone) || zones.includes(newZone)} onClick={() => { set({ zones: [...zones, newZone].join(',') }); setNewZone('') }}>Add</button>
              </div>
            </div>
          </div>
        </>
      )}
      <p className="note">AD attributes like lastLogonTimestamp and pwdLastSet are Windows FILETIME values. Conversion happens in your browser. Last checked {LAST_CHECKED}.<SourceLinks sources={SOURCES} /></p>
    </div>
  )
}

function FragmentRow({ label, value, onRemove }: { label: string; value: string; onRemove?: () => void }) {
  return (
    <>
      <dt>{label}</dt>
      <dd style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <span style={{ wordBreak: 'break-all' }}>{value}</span>
        <button type="button" className="btn ghost sm" style={{ padding: '0 6px', minHeight: 0 }} aria-label={`Copy ${label}`} onClick={() => navigator.clipboard?.writeText(value)}>⧉</button>
        {onRemove && <button type="button" className="btn ghost sm" style={{ padding: '0 6px', minHeight: 0 }} aria-label={`Remove ${label}`} onClick={onRemove}>×</button>}
      </dd>
    </>
  )
}
