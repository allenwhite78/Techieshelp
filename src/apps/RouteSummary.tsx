'use client'
import { Field, OutputBox, Segmented, ToolBar, useDebounced, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { SourceLinks } from './kit/sources'
import { LAST_CHECKED, SAMPLE, SOURCES, cidr, n2ip, parse, redundant, summarise, supernet } from './RouteSummary.logic'

const TOOL = 'route-summarisation-calculator'
type Draft = { text: string; fmt: string }

const FORMATS: Record<string, (c: { start: number; prefix: number }) => string> = {
  cidr: (c) => cidr(c.start, c.prefix),
  cisco: (c) => `ip route ${n2ip(c.start)} ${mask(c.prefix)} 192.0.2.1`,
  prefix: (c) => `ip prefix-list SUMMARY permit ${cidr(c.start, c.prefix)}`,
  linux: (c) => `ip route add ${cidr(c.start, c.prefix)} via 192.0.2.1`,
}
function mask(prefix: number) {
  const m = prefix === 0 ? 0 : (2 ** 32 - 2 ** (32 - prefix))
  return n2ip(m)
}

export default function RouteSummary(_: ToolProps) {
  // Network ranges describe someone's environment, so they stay in this browser (no share link).
  const [d, setD, clear] = useLocalDraft<Draft>('route-summary', { text: SAMPLE, fmt: 'cidr' })
  const text = useDebounced(d.text)
  const p = parse(text)
  const out = summarise(p.nets)
  const sup = supernet(p.nets)
  const red = redundant(p.nets)
  const before = p.nets.length

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setD({ ...d, text: SAMPLE })} onClear={() => { clear(); setD({ text: '', fmt: 'cidr' }) }} />
      <div className="tool-cols">
        <Field label="Networks to summarise" hint="One IPv4 network per line (or comma-separated). Kept in this browser only." error={p.errors.length ? `Line ${p.errors[0].line}: ${p.errors[0].msg} (“${p.errors[0].text}”)${p.errors.length > 1 ? ` and ${p.errors.length - 1} more` : ''}` : null}>
          {(id) => <textarea id={id} className="mono" rows={12} value={d.text} aria-invalid={p.errors.length > 0} onChange={(e) => setD({ ...d, text: e.target.value })} spellCheck={false} />}
        </Field>
        <div>
          <div className="stat-row" aria-live="polite">
            <div className="stat"><span className="stat-label">Routes in</span><span className="stat-value mono">{before}</span></div>
            <div className="stat"><span className="stat-label">Routes out</span><span className="stat-value mono">{out.length}</span></div>
          </div>
          <Segmented label="Output format" value={d.fmt} onChange={(v) => setD({ ...d, fmt: v })} options={[{ value: 'cidr', label: 'CIDR' }, { value: 'cisco', label: 'Cisco route' }, { value: 'prefix', label: 'Prefix list' }, { value: 'linux', label: 'Linux' }]} />
          <OutputBox tool={TOOL} label="Exact summary (covers only your networks)" value={out.map(FORMATS[d.fmt] ?? FORMATS.cidr).join('\n')} filename="summary-routes.txt" minRows={6} />
        </div>
      </div>
      {sup && (
        <dl className="kv" aria-live="polite">
          <dt>Single supernet</dt><dd className="mono">{cidr(sup.start, sup.prefix)}</dd>
          <dt>Addresses it covers</dt><dd className="mono">{sup.total.toLocaleString('en-GB')} ({sup.extra ? `${sup.extra.toLocaleString('en-GB')} not in your list, ${((sup.extra / sup.total) * 100).toFixed(1)}%` : 'exactly your networks'})</dd>
        </dl>
      )}
      {sup && sup.extra > 0 && <p className="note">Advertising the single supernet would also attract traffic for the {sup.extra.toLocaleString('en-GB')} addresses that aren’t in your list. That’s fine if they’re unused and you own them; otherwise use the exact summary.</p>}
      {p.fixed.length > 0 && <p className="note">Host bits corrected: {p.fixed.map((f) => `${f.from} → ${f.to}`).join(', ')}.</p>}
      {red.length > 0 && <p className="note">Already covered by a larger network in your list: <span className="mono">{red.join(', ')}</span>.</p>}
      <p className="note">Last checked {LAST_CHECKED}.<SourceLinks sources={SOURCES} /></p>
    </div>
  )
}
