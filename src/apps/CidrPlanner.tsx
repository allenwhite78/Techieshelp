'use client'
import { Fragment, useMemo } from 'react'
import { track } from '@/lib/track'
import { Field, OutputBox, Segmented, ToolBar, useUrlState, type ToolProps } from './kit'
import { SourceLinks } from './kit/sources'
import {
  LAST_CHECKED, PLATFORM, SOURCES, decodeReqs, encodeReqs, firstUsable, intToIp, lastUsable, parseCidr, plan, size, subnetInfo, toCsv, toTerraform, usable,
  type Platform, type Req,
} from './CidrPlanner.logic'

const TOOL = 'cidr-planner'
const SAMPLE = { mode: 'plan', cidr: '10.20.0.0/16', platform: 'azure', subnets: 'snet-app:200;snet-data:60;AzureBastionSubnet:50;GatewaySubnet:20', single: '192.168.10.77/26' }
const EMPTY = { mode: 'plan', cidr: '', platform: 'azure', subnets: 'snet-1:16', single: '' }

export default function CidrPlanner({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(SAMPLE, query, '1', 'hash')
  const reqs = useMemo(() => decodeReqs(s.subnets), [s.subnets])
  const platform = (s.platform in PLATFORM ? s.platform : 'azure') as Platform
  const setReqs = (next: Req[]) => set({ subnets: encodeReqs(next) })

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset(SAMPLE)} onClear={() => reset({ ...EMPTY, mode: s.mode })} share>
        <Segmented
          label="Mode"
          value={s.mode as 'plan' | 'single'}
          options={[{ value: 'plan', label: 'Plan subnets' }, { value: 'single', label: 'Subnet calculator' }]}
          onChange={(mode) => { set({ mode }); track('app_use', { app: TOOL, action: `mode_${mode}` }) }}
        />
      </ToolBar>
      {s.mode === 'single' ? <Single value={s.single} onChange={(single) => set({ single })} /> : <Planner cidr={s.cidr} platform={platform} reqs={reqs} setCidr={(cidr) => set({ cidr })} setPlatform={(p) => set({ platform: p })} setReqs={setReqs} />}
    </div>
  )
}

function Planner(p: { cidr: string; platform: Platform; reqs: Req[]; setCidr: (v: string) => void; setPlatform: (v: Platform) => void; setReqs: (r: Req[]) => void }) {
  const parsed = parseCidr(p.cidr, 8, 30)
  const result = useMemo(() => (typeof parsed === 'string' ? null : plan(parsed.base, parsed.prefix, p.reqs, p.platform)), [parsed, p.reqs, p.platform])
  const total = typeof parsed === 'string' ? 0 : size(parsed.prefix)
  const pct = result && total ? Math.min(100, (result.used / total) * 100) : 0
  const update = (id: number, patch: Partial<Req>) => p.setReqs(p.reqs.map((r) => (r.id === id ? { ...r, ...patch } : r)))
  const nextId = Math.max(0, ...p.reqs.map((r) => r.id)) + 1

  return (
    <>
      <div className="tool-grid">
        <Field
          label="Address space"
          error={p.cidr && typeof parsed === 'string' ? parsed : null}
          hint={typeof parsed === 'string' ? 'Your VNet or VPC range, e.g. 10.20.0.0/16' : `${total.toLocaleString()} addresses · ${intToIp(parsed.base)} – ${intToIp(parsed.base + total - 1)}`}
        >
          {(id) => <input id={id} value={p.cidr} onChange={(e) => p.setCidr(e.target.value)} spellCheck={false} className="mono" placeholder="10.0.0.0/16" aria-invalid={Boolean(p.cidr) && typeof parsed === 'string'} />}
        </Field>
        <div className="field">
          <span className="field-label">Platform</span>
          <Segmented label="Platform" value={p.platform} options={(Object.keys(PLATFORM) as Platform[]).map((k) => ({ value: k, label: PLATFORM[k].label }))} onChange={p.setPlatform} />
          <small>{PLATFORM[p.platform].note}</small>
        </div>
      </div>

      <div className="tool-section-title">Subnets you need</div>
      <div className="req-list">
        {p.reqs.map((r) => (
          <div className="req" key={r.id}>
            <input aria-label="Subnet name" value={r.name} onChange={(e) => update(r.id, { name: e.target.value })} className="mono" />
            <input aria-label={`Hosts needed in ${r.name}`} type="number" min={1} value={r.hosts} onChange={(e) => update(r.id, { hosts: Math.max(0, Number(e.target.value)) })} />
            <span className="muted">hosts</span>
            <button type="button" className="icon-btn" onClick={() => p.setReqs(p.reqs.filter((x) => x.id !== r.id))} aria-label={`Remove ${r.name}`}>×</button>
          </div>
        ))}
        <button type="button" className="btn ghost sm" onClick={() => p.setReqs([...p.reqs, { id: nextId, name: `snet-${nextId}`, hosts: 16 }])}>+ Add subnet</button>
      </div>

      {result && result.allocs.length > 0 && (
        <>
          <div className="usage">
            <div className="usage-bar"><span style={{ width: `${pct}%` }} /></div>
            <small>{pct.toFixed(1)}% of the address space allocated · {(total - result.used).toLocaleString()} addresses free for growth</small>
          </div>
          <div className="table-wrap">
            <table className="result" aria-live="polite">
              <thead><tr><th>Subnet</th><th>CIDR</th><th>Usable range</th><th>Usable</th><th>Need</th></tr></thead>
              <tbody>
                {result.allocs.map((a) =>
                  a.start < 0 ? (
                    <tr key={a.id} className="bad"><td>{a.name}</td><td colSpan={4}>{a.error} (needs /{a.prefix})</td></tr>
                  ) : (
                    <tr key={a.id}>
                      <td>{a.name}</td>
                      <td className="mono accent">{intToIp(a.start)}/{a.prefix}</td>
                      <td className="mono">{intToIp(firstUsable(a, p.platform))} – {intToIp(lastUsable(a))}</td>
                      <td>{usable(a, p.platform).toLocaleString()}</td>
                      <td className="muted">{a.hosts}</td>
                    </tr>
                  ),
                )}
              </tbody>
            </table>
          </div>
          <div className="tool-cols">
            <OutputBox tool={TOOL} label="CSV" value={toCsv(result.allocs, p.platform)} filename="subnet-plan.csv" mime="text/csv" minRows={3} />
            {p.platform !== 'generic' && (
              <OutputBox tool={TOOL} label={`Terraform (${p.platform === 'aws' ? 'aws' : 'azurerm'})`} value={toTerraform(result.allocs, p.platform)} filename="subnets.tf" minRows={3} />
            )}
          </div>
        </>
      )}
    </>
  )
}

function Single({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const parsed = parseCidr(value, 0, 32)
  const info = typeof parsed === 'string' ? null : subnetInfo(parsed)
  const rows: [string, string][] = info
    ? [
        ['Network address', `${info.network}/${typeof parsed === 'object' ? parsed.prefix : ''}`],
        ['Broadcast address', info.broadcast],
        ['Usable host range', `${info.first} – ${info.last}`],
        ['Usable hosts', info.usableHosts.toLocaleString()],
        ['Total addresses', info.total.toLocaleString()],
        ['Subnet mask', info.mask],
        ['Wildcard mask (ACLs)', info.wildcard],
        ['Mask in binary', info.maskBinary],
        ['Usable in Azure', info.azureUsable == null ? 'n/a (Azure subnets are /29 or larger)' : info.azureUsable.toLocaleString()],
        ['Usable in AWS', info.awsUsable == null ? 'n/a (AWS subnets are /16 to /28)' : info.awsUsable.toLocaleString()],
        ['Address type', info.kind],
      ]
    : []
  return (
    <>
      <Field label="IP address with prefix" error={value && typeof parsed === 'string' ? parsed : null} hint="Any address in the network works, e.g. 192.168.10.77/26">
        {(id) => <input id={id} value={value} onChange={(e) => onChange(e.target.value)} spellCheck={false} className="mono" placeholder="192.168.1.0/24" aria-invalid={Boolean(value) && typeof parsed === 'string'} />}
      </Field>
      {info && (
        <>
          {info.hostBitsSet && <div className="alert">That’s a host address inside the network. The network itself is <b className="mono">{info.network}/{typeof parsed === 'object' && parsed.prefix}</b>.</div>}
          <div className="tool-cols">
            <dl className="kv" aria-live="polite">
              {rows.map(([k, v]) => <Fragment key={k}><dt>{k}</dt><dd>{v}</dd></Fragment>)}
            </dl>
            <OutputBox tool={TOOL} label="Summary" value={rows.map(([k, v]) => `${k.padEnd(22)} ${v}`).join('\n')} filename="subnet.txt" minRows={11} />
          </div>
        </>
      )}
      <p className="note">Address types and cloud limits last checked {LAST_CHECKED}.<SourceLinks sources={SOURCES} /></p>
    </>
  )
}
