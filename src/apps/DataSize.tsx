'use client'
import { Field, Segmented, ToolBar, useUrlState, type ToolProps } from './kit'
import { SourceLinks } from './kit/sources'
import { LAST_CHECKED, SOURCES, UNITS, convert, fmt, parseNumber, parseSize, type Base } from './DataSize.logic'

const TOOL = 'data-size-converter'
const SAMPLE = { size: '1 TB', num: '192.168.1.10', base: 'auto' }

export default function DataSize({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(SAMPLE, query)
  const size = parseSize(s.size)
  const num = parseNumber(s.num, s.base as Base | 'auto')
  const sizeErr = 'error' in size ? size.error : null
  const numErr = 'error' in num ? num.error : null

  const rows = (family: 'decimal' | 'binary') => UNITS.filter((u) => u.family === family && u.key !== 'bit' && u.key !== 'B')

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset()} onClear={() => set({ size: '', num: '' })} share />
      <h3 className="tool-section-title">Data size</h3>
      <Field label="Size" hint="e.g. 1 TB, 500 GiB, 100 Mbps or 4096 bytes. A lower-case b means bits (Mb = megabits)" error={sizeErr}>
        {(id) => <input id={id} className="mono" value={s.size} onChange={(e) => set({ size: e.target.value })} aria-invalid={!!sizeErr} spellCheck={false} />}
      </Field>
      {!sizeErr && 'bits' in size && (
        <>
          <div className="stat-row" aria-live="polite">
            <div className="stat"><span className="stat-label">Bytes</span><span className="stat-value mono">{fmt(size.bits / 8)}</span></div>
            <div className="stat"><span className="stat-label">Bits</span><span className="stat-value mono">{fmt(size.bits)}</span></div>
            <div className="stat"><span className="stat-label">Shown by Windows as</span><span className="stat-value mono">{windowsLabel(size.bits / 8)}</span></div>
          </div>
          <div className="tool-cols">
            {(['decimal', 'binary'] as const).map((f) => (
              <div key={f} className="table-wrap">
                <table className="result compact">
                  <thead><tr><th>{f === 'decimal' ? 'Decimal (SI, ×1000)' : 'Binary (IEC, ×1024)'}</th><th>Value</th></tr></thead>
                  <tbody>
                    {rows(f).map((u) => (
                      <tr key={u.key}><td className="mono">{u.label}</td><td className="mono">{fmt(convert(size.bits, u))}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
          <p className="note">Drive makers and network speeds use decimal units (1 TB = 10¹² bytes). Windows, and many tools, calculate in binary (1,024-based) but label the result “GB”, which is why a 1 TB drive shows as about 931 GB. Linux tools such as <span className="mono">df -h</span> also use binary units. Last checked {LAST_CHECKED}.<SourceLinks sources={SOURCES} /></p>
        </>
      )}

      <h3 className="tool-section-title">Number bases</h3>
      <div className="tool-grid">
        <Field label="Number" hint="Decimal, 0x hex, 0b binary, 0o octal or an IPv4 address" error={numErr}>
          {(id) => <input id={id} className="mono" value={s.num} onChange={(e) => set({ num: e.target.value })} aria-invalid={!!numErr} spellCheck={false} />}
        </Field>
        <div className="field">
          <span className="field-label">Read it as</span>
          <Segmented label="Input base" value={s.base} onChange={(v) => set({ base: v })} options={[{ value: 'auto', label: 'Auto' }, { value: 'dec', label: 'Dec' }, { value: 'hex', label: 'Hex' }, { value: 'bin', label: 'Bin' }, { value: 'oct', label: 'Oct' }, { value: 'ipv4', label: 'IPv4' }]} />
        </div>
      </div>
      {!numErr && 'value' in num && (
        <dl className="kv" aria-live="polite">
          <dt>Decimal</dt><dd className="mono">{num.dec}</dd>
          <dt>Hexadecimal</dt><dd className="mono">{num.hex}</dd>
          <dt>Binary</dt><dd className="mono">{num.bin}</dd>
          <dt>Octal</dt><dd className="mono">{num.oct}</dd>
          {num.ipv4 && <><dt>As IPv4</dt><dd className="mono">{num.ipv4}</dd></>}
          {num.signed32 && num.signed32 !== num.dec && <><dt>Signed 32-bit</dt><dd className="mono">{num.signed32}</dd></>}
          <dt>Bits needed</dt><dd className="mono">{num.bits}</dd>
        </dl>
      )}
    </div>
  )
}

/** What Windows Explorer shows: binary maths, decimal-style label. */
function windowsLabel(bytes: number) {
  const units = ['bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB']
  let v = bytes
  let i = 0
  while (v >= 1024 && i < units.length - 1) { v /= 1024; i++ }
  return `${v.toLocaleString('en-GB', { maximumFractionDigits: 2 })} ${units[i]}`
}
