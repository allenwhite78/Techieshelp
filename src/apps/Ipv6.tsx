'use client'
import { Field, OutputBox, ToolBar, useUrlState, type ToolProps } from './kit'
import { SourceLinks } from './kit/sources'
import { LAST_CHECKED, SOURCES, addressType, expandIpv6, fmtPrefix, formatIpv6, parseIpv6, parsePrefix, plan, subnet, type Prefix } from './Ipv6.logic'

const TOOL = 'ipv6-planner'
const SAMPLE = { prefix: '2001:db8:abcd::/48', sites: 12, vlans: 20, addr: '2001:0db8:0000:0000:0000:ff00:0042:8329' }

export default function Ipv6({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(SAMPLE, query, '1', 'hash')
  const p = parsePrefix(s.prefix)
  const ok = !('error' in p)
  const pl = ok ? plan(p as Prefix, Math.max(1, s.sites), Math.max(1, s.vlans)) : null
  const showSites = Math.min(Math.max(1, s.sites), 64)
  const showVlans = Math.min(Math.max(1, s.vlans), 16)
  const rows = ok && pl && !pl.error ? Array.from({ length: showSites }, (_, i) => {
    const site = subnet(p as Prefix, pl.siteLen, i)
    return { site, vlans: Array.from({ length: showVlans }, (_, j) => subnet(site, 64, j)) }
  }) : []
  const csv = ['site,site_prefix,vlan,vlan_prefix', ...rows.flatMap((r, i) => r.vlans.map((v, j) => `${i + 1},${fmtPrefix(r.site)},${j + 1},${fmtPrefix(v)}`))].join('\n')
  const a = parseIpv6(s.addr)

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset(SAMPLE)} share />
      <div className="tool-grid">
        <Field label="Your allocation" hint="Usually a /48 per organisation or a /56 per site from your ISP" error={!ok ? (p as { error: string }).error : null}>
          {(id) => <input id={id} className="mono" value={s.prefix} onChange={(e) => set({ prefix: e.target.value })} spellCheck={false} />}
        </Field>
        <div className="tool-grid" style={{ gap: 12 }}>
          <Field label="Sites">{(id) => <input id={id} className="mono" type="number" min={1} max={65536} value={s.sites} onChange={(e) => set({ sites: Math.max(1, Number(e.target.value) || 1) })} />}</Field>
          <Field label="VLANs per site">{(id) => <input id={id} className="mono" type="number" min={1} max={65536} value={s.vlans} onChange={(e) => set({ vlans: Math.max(1, Number(e.target.value) || 1) })} />}</Field>
        </div>
      </div>
      {pl && (pl.error
        ? <p className="callout warning">{pl.error}</p>
        : <div className="callout tip" aria-live="polite"><strong>Each site gets a /{pl.siteLen}, each VLAN a /64</strong>
            {pl.siteBits} bits for sites (room for {pl.maxSites.toLocaleString()} sites) and {pl.vlanBits} bits for VLANs ({pl.maxVlans.toLocaleString()} /64s per site). Boundaries fall on whole hex digits, so a site’s number is visible in every address.</div>)}
      {rows.length > 0 && (
        <div className="table-wrap">
          <table className="result">
            <thead><tr><th>Site</th><th>Site prefix</th><th>First VLANs (/64)</th></tr></thead>
            <tbody>{rows.map((r, i) => (
              <tr key={i}><td className="mono">{i + 1}</td><td className="mono accent">{fmtPrefix(r.site)}</td>
                <td className="mono" style={{ whiteSpace: 'normal', fontSize: 13 }}>{r.vlans.slice(0, 4).map(fmtPrefix).join(' · ')}{r.vlans.length > 4 ? ` · … (${s.vlans} total)` : ''}</td></tr>
            ))}</tbody>
          </table>
        </div>
      )}
      {s.sites > showSites && <p className="muted">Showing the first {showSites} sites; the CSV has the same range.</p>}
      <OutputBox tool={TOOL} label="Plan (CSV)" value={rows.length ? csv : ''} filename="ipv6-plan.csv" mime="text/csv" minRows={4} />

      <h3>Address check</h3>
      <Field label="Any IPv6 address" error={s.addr && a == null ? 'Not a valid IPv6 address' : null}>{(id) => <input id={id} className="mono" value={s.addr} onChange={(e) => set({ addr: e.target.value })} spellCheck={false} />}</Field>
      {a != null && <dl className="decode"><dt>Compressed</dt><dd>{formatIpv6(a)}</dd><dt>Full</dt><dd>{expandIpv6(a)}</dd><dt>Type</dt><dd>{addressType(a)}</dd><dt>Its /64</dt><dd>{fmtPrefix(parsePrefix(`${formatIpv6(a)}/64`) as Prefix)}</dd></dl>}
      <p className="note">Every LAN should be a /64: SLAAC and many features assume it. Use 2001:db8::/32 and 3fff::/20 only for documentation. Calculated in your browser. Last checked {LAST_CHECKED}.<SourceLinks sources={SOURCES} /></p>
    </div>
  )
}
