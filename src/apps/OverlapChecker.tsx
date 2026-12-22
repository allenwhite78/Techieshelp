'use client'
import { useMemo } from 'react'
import { Check, Field, OutputBox, ToolBar, useDebounced, useUrlState, type ToolProps } from './kit'
import { intToIp } from './CidrPlanner.logic'
import { DEFAULTS, SAMPLE, findConflicts, parseRanges, suggestFree, type Range } from './OverlapChecker.logic'

const TOOL = 'overlap-checker'
const START = { ranges: SAMPLE, defaults: true, want: 16 }

const KIND = { identical: 'is identical to', contains: 'contains', inside: 'overlaps' } as const

export default function OverlapChecker({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(START, query, '1', 'hash')
  const text = useDebounced(s.ranges, 120)
  const { ranges, errors } = useMemo(() => parseRanges(text), [text])
  const defaults: Range[] = useMemo(
    () => (s.defaults ? parseRanges(DEFAULTS.map((d) => `${d.name} ${d.cidr}`).join('\n')).ranges.map((r) => ({ ...r, isDefault: true, line: 0 })) : []),
    [s.defaults],
  )
  const conflicts = useMemo(() => findConflicts([...ranges, ...defaults]), [ranges, defaults])
  const yours = conflicts.filter((c) => !c.a.isDefault && !c.b.isDefault)
  const withDefaults = conflicts.filter((c) => c.a.isDefault || c.b.isDefault)
  const clash = new Set(conflicts.flatMap((c) => [c.a.line, c.b.line]).filter(Boolean))
  const free = ranges.length ? suggestFree([...ranges, ...defaults], Math.min(30, Math.max(8, s.want))) : null
  const sorted = [...ranges].sort((a, b) => a.start - b.start)
  const report = [
    `${ranges.length} ranges checked · ${yours.length} overlap${yours.length === 1 ? '' : 's'}${s.defaults ? ` · ${withDefaults.length} clash${withDefaults.length === 1 ? '' : 'es'} with common defaults` : ''}`,
    ...conflicts.map((c) => `${c.a.name} (${c.a.cidr}) ${KIND[c.kind]} ${c.b.name} (${c.b.cidr})`),
    free ? `Next free /${s.want}: ${free}` : '',
  ].filter(Boolean).join('\n')

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset(START)} onClear={() => reset({ ...START, ranges: '' })} share />
      <div className="tool-cols">
        <div style={{ display: 'grid', gap: 12 }}>
          <Field label="Address spaces: one per line" hint="VNets, VPCs, on-prem sites, VPN peers. Names are optional; # starts a comment.">
            {(id) => <textarea id={id} value={s.ranges} onChange={(e) => set({ ranges: e.target.value })} spellCheck={false} style={{ minHeight: 260 }} placeholder={'hub-vnet 10.0.0.0/16\non-prem 10.20.0.0/14'} />}
          </Field>
          <Check label="Also check against common defaults" hint="Docker, AWS default VPC, Kubernetes/AKS service ranges, CGNAT, link-local" checked={s.defaults} onChange={(defaults) => set({ defaults })} />
          {errors.map((e) => <div key={e.line} className="alert">Line {e.line}: {e.error} <span className="mono muted">“{e.text.slice(0, 40)}”</span></div>)}
        </div>
        <div style={{ display: 'grid', gap: 12, alignContent: 'start' }}>
          <div className={`status ${conflicts.length ? 'bad' : 'good'}`} aria-live="polite">
            {!ranges.length ? 'Add some address ranges' : conflicts.length ? `✕ ${yours.length} overlap${yours.length === 1 ? '' : 's'} between your ranges${s.defaults && withDefaults.length ? `, ${withDefaults.length} with common defaults` : ''}` : `✓ No overlaps across ${ranges.length} ranges`}
          </div>
          {conflicts.length > 0 && (
            <div className="table-wrap">
              <table className="result">
                <thead><tr><th>Range</th><th><span className="sr-only">How they clash</span></th><th>Clashes with</th></tr></thead>
                <tbody>
                  {conflicts.map((c, i) => (
                    <tr key={i} className={c.a.isDefault || c.b.isDefault ? '' : 'bad'}>
                      <td><b>{c.a.name}</b><div className="mono muted">{c.a.cidr}</div></td>
                      <td className="muted">{KIND[c.kind]}</td>
                      <td><b>{c.b.name}</b><div className="mono muted">{c.b.cidr}</div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="tool-grid" style={{ alignItems: 'end' }}>
            <Field label="Find a free block of size" hint="Searches 10/8, then 172.16/12, then 192.168/16">
              {(id) => (
                <select id={id} value={s.want} onChange={(e) => set({ want: Number(e.target.value) })}>
                  {[12, 14, 16, 18, 20, 21, 22, 23, 24, 26, 28].map((p) => <option key={p} value={p}>/{p} ({(2 ** (32 - p)).toLocaleString()} addresses)</option>)}
                </select>
              )}
            </Field>
            <div><div className="field-label">Suggestion</div><div className="big-result">{free ?? '—'}</div></div>
          </div>
        </div>
      </div>

      {sorted.length > 0 && (
        <div className="table-wrap">
          <table className="result">
            <thead><tr><th>Name</th><th>CIDR</th><th>First – last address</th><th>Size</th><th>Status</th></tr></thead>
            <tbody>
              {sorted.map((r) => (
                <tr key={r.line} className={clash.has(r.line) ? 'bad' : ''}>
                  <td>{r.name}</td>
                  <td className="mono accent">{r.cidr}</td>
                  <td className="mono">{intToIp(r.start)} – {intToIp(r.end)}</td>
                  <td>{(r.end - r.start + 1).toLocaleString()}</td>
                  <td>{clash.has(r.line) ? 'Overlaps' : 'OK'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <OutputBox tool={TOOL} label="Report" value={ranges.length ? report : ''} filename="overlap-report.txt" minRows={3} />
    </div>
  )
}
