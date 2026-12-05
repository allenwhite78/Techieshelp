'use client'
import { useState } from 'react'
import { Check, Field, OutputBox, Segmented, ToolBar, useDebounced, type ToolProps } from './kit'
import { AUTOPILOT, FLEET_SAMPLE, POWERSHELL, checkDevice, parseFleet, type Device } from './Win11.logic'

const TOOL = 'windows11-readiness'
const ONE: Device = { name: 'This PC', cpu: 'Intel Core i5-8350U', tpm: '2.0', secureBoot: 'Yes', ramGB: 8, diskGB: 256 }
const LABEL = { ready: '✓ Ready', 'not-ready': '✗ Not supported', check: '? Check' }

export default function Win11(_: ToolProps) {
  // Device names and inventories stay in component state only.
  const [mode, setMode] = useState<'one' | 'fleet' | 'autopilot'>('one')
  const [d, setD] = useState<Device>(ONE)
  const [csv, setCsv] = useState(FLEET_SAMPLE)
  const [done, setDone] = useState<Record<string, boolean>>({})
  const c = useDebounced(csv, 250)
  const one = checkDevice(d)
  const fleet = mode === 'fleet' ? parseFleet(c) : { devices: [] as Device[] }
  const results = fleet.devices.map(checkDevice)
  const count = (v: string) => results.filter((r) => r.verdict === v).length
  const csvOut = ['Name,Verdict,Reasons', ...results.map((r) => [r.device.name, r.verdict, r.reasons.join('; ')].map((x) => (/[",]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x)).join(','))].join('\n')
  const total = AUTOPILOT.reduce((a, g) => a + g.items.length, 0)
  const ticked = Object.values(done).filter(Boolean).length

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => { setD(ONE); setCsv(FLEET_SAMPLE) }} onClear={() => { setD({ name: '', cpu: '', tpm: '', secureBoot: '', ramGB: 0, diskGB: 0 }); setCsv(''); setDone({}) }} />
      <Segmented label="Check" value={mode} onChange={setMode} options={[{ value: 'one', label: 'One device' }, { value: 'fleet', label: 'A fleet (CSV)' }, { value: 'autopilot', label: 'Autopilot checklist' }]} />
      {mode === 'one' && (
        <>
          <div className="tool-grid" style={{ marginTop: 10 }}>
            <Field label="Processor" hint="As shown in System Information, e.g. Intel Core i5-8350U">{(id) => <input id={id} className="mono" value={d.cpu} onChange={(e) => setD({ ...d, cpu: e.target.value })} />}</Field>
            <Field label="TPM version" hint="From tpm.msc: 2.0, 1.2 or none">{(id) => <input id={id} className="mono" value={d.tpm} onChange={(e) => setD({ ...d, tpm: e.target.value })} />}</Field>
            <Field label="Secure Boot" hint="Yes, No or unknown (msinfo32 → Secure Boot State)">{(id) => <input id={id} className="mono" value={d.secureBoot} onChange={(e) => setD({ ...d, secureBoot: e.target.value })} />}</Field>
            <Field label="RAM (GB)">{(id) => <input id={id} className="mono" inputMode="numeric" value={d.ramGB || ''} onChange={(e) => setD({ ...d, ramGB: Number(e.target.value) || 0 })} />}</Field>
            <Field label="System disk (GB)">{(id) => <input id={id} className="mono" inputMode="numeric" value={d.diskGB || ''} onChange={(e) => setD({ ...d, diskGB: Number(e.target.value) || 0 })} />}</Field>
          </div>
          <p className={`status ${one.verdict === 'ready' ? 'good' : 'bad'}`} aria-live="polite">{LABEL[one.verdict]}{one.verdict === 'ready' ? ': meets the Windows 11 hardware requirements.' : ''}</p>
          {one.reasons.length > 0 && <ul className="findings">{one.reasons.map((r) => <li key={r} className={/recommended/.test(r) ? '' : 'warn'}>{r}</li>)}</ul>}
          <OutputBox tool={TOOL} label="Collect these details with PowerShell" value={POWERSHELL} filename="win11-inventory.ps1" minRows={6} />
        </>
      )}
      {mode === 'fleet' && (
        <>
          <Field label="Hardware inventory (CSV)" hint="Columns: Name, Processor, TPM, SecureBoot, RAMGB, DiskGB. Export from Intune, ConfigMgr, Lansweeper or the script below. Kept on this page only." error={fleet.error ?? null}>
            {(id) => <textarea id={id} className="mono" rows={8} value={csv} onChange={(e) => setCsv(e.target.value)} spellCheck={false} />}
          </Field>
          <div className="stat-row" aria-live="polite">
            <div className="stat"><span className="stat-label">Ready</span><span className="stat-value mono">{count('ready')}</span></div>
            <div className="stat"><span className="stat-label">Need a check</span><span className="stat-value mono">{count('check')}</span></div>
            <div className="stat"><span className="stat-label">Not supported</span><span className="stat-value mono">{count('not-ready')}</span></div>
          </div>
          {results.length > 0 && (
            <div className="table-wrap">
              <table className="result compact">
                <thead><tr><th>Device</th><th>Processor</th><th>Result</th><th>Why</th></tr></thead>
                <tbody>{results.slice(0, 500).map((r, k) => <tr key={k} className={r.verdict === 'ready' ? 'good' : r.verdict === 'not-ready' ? 'bad' : ''}><td className="mono">{r.device.name}</td><td>{r.device.cpu}</td><td>{LABEL[r.verdict]}</td><td>{r.reasons.join(' · ') || '—'}</td></tr>)}</tbody>
              </table>
            </div>
          )}
          <OutputBox tool={TOOL} label="Results (CSV)" value={results.length ? csvOut : ''} filename="win11-readiness.csv" mime="text/csv" minRows={4} />
        </>
      )}
      {mode === 'autopilot' && (
        <>
          <div className="usage" style={{ marginTop: 10 }}><div className="usage-bar"><span style={{ width: `${(ticked / total) * 100}%` }} /></div><small>{ticked} of {total} done</small></div>
          {AUTOPILOT.map((g) => (
            <fieldset key={g.group} className="field">
              <legend className="field-label">{g.group}</legend>
              {g.items.map((it) => <Check key={it} label={it} checked={!!done[it]} onChange={(v) => setDone({ ...done, [it]: v })} />)}
            </fieldset>
          ))}
        </>
      )}
      <p className="note">Windows 10 reached end of support on 14 October 2025; devices that can’t run Windows 11 need Extended Security Updates or replacing. Processor support is summarised from Microsoft’s published lists (last checked Dec 2026); “Check” means confirm the exact model. Microsoft’s PC Health Check app gives the definitive answer for a single PC.</p>
    </div>
  )
}
