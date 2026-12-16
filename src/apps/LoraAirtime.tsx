'use client'
import { Check, Field, SourceLinks, ToolBar, useUrlState, type ToolProps } from './kit'
import { LAST_CHECKED, LORAWAN_OVERHEAD, REGIONS, SOURCES, TTN, advice, airtime, bestRate, table } from './LoraAirtime.logic'

const TOOL = 'lorawan-airtime'
const DEFAULTS = { region: 'eu868', payload: 12, fopts: 0, interval: 15, confirmed: false, ttn: true, cr: 1, preamble: 8, sf: 7, bw: 125 }
const ms = (v: number) => (v >= 1000 ? `${(v / 1000).toFixed(2)} s` : `${v.toFixed(1)} ms`)
const every = (min: number) => (min >= 60 ? `${+(min / 60).toFixed(1)} h` : `${+min.toFixed(1)} min`)

export default function LoraAirtime({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(DEFAULTS, query)
  const region = REGIONS.find((r) => r.key === s.region) ?? REGIONS[0]
  const plan = { payload: s.payload, fopts: s.fopts, intervalMin: s.interval, confirmed: s.confirmed, ttn: s.ttn }
  const radio = { cr: s.cr, preamble: s.preamble, explicitHeader: true, crc: true, ldro: 'auto' as const }
  const rows = table(region, plan, radio)
  const best = bestRate(rows)
  const tips = advice(rows, plan, region)
  const phy = s.payload + s.fopts + LORAWAN_OVERHEAD
  const one = airtime(phy, { ...radio, sf: s.sf, bw: s.bw })
  const num = (k: keyof typeof DEFAULTS, label: string, hint?: string, step = 1) => (
    <Field label={label} hint={hint}>{(id) => <input id={id} className="mono" type="number" min={0} step={step} value={s[k] as number} onChange={(e) => set({ [k]: Math.max(0, Number(e.target.value) || 0) })} />}</Field>
  )
  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset({ payload: 24, interval: 5, region: 'eu868' })} share />
      <div className="tool-grid">
        <Field label="Region" hint={region.note}>{(id) => <select id={id} value={s.region} onChange={(e) => set({ region: e.target.value })}>{REGIONS.map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}</select>}</Field>
        {num('payload', 'Application payload (bytes)', `Plus ${LORAWAN_OVERHEAD} bytes of LoRaWAN header and MIC = ${phy} bytes on air`)}
        {num('interval', 'Send every (minutes)', s.interval > 0 ? `${(24 * 60 / s.interval).toFixed(s.interval > 1440 ? 2 : 0)} messages a day` : undefined, 0.5)}
        {num('fopts', 'MAC commands (FOpts bytes)', '0–15; usually 0, sometimes a few for ADR replies')}
      </div>
      <div className="tool-grid">
        <div className="field"><Check label="The Things Network fair use" hint={`${TTN.uplinkSecondsPerDay} s uplink airtime and ${TTN.downlinksPerDay} downlinks per device per day`} checked={s.ttn} onChange={(ttn) => set({ ttn })} /></div>
        <div className="field"><Check label="Confirmed uplinks" hint="Each one needs a downlink ACK" checked={s.confirmed} onChange={(confirmed) => set({ confirmed })} /></div>
        <Field label="Coding rate">{(id) => <select id={id} value={s.cr} onChange={(e) => set({ cr: Number(e.target.value) })}>{[1, 2, 3, 4].map((c) => <option key={c} value={c}>4/{c + 4}{c === 1 ? ' (LoRaWAN)' : ''}</option>)}</select>}</Field>
        {num('preamble', 'Preamble symbols', 'LoRaWAN uses 8')}
      </div>

      <div className={`callout ${best ? 'tip' : 'warning'}`}>
        <strong>{best ? 'Recommendation' : 'Over the limits'}</strong>
        {best
          ? <>The slowest data rate that meets every limit is <b>DR{best.dr} (SF{best.sf}, {best.bw} kHz)</b>: {ms(best.ms)} on air, {best.airPerDayS.toFixed(1)} s a day{s.ttn ? ` of the ${TTN.uplinkSecondsPerDay} s fair-use allowance` : ''}. Slower spreading factors reach further, so devices near the edge of coverage will need this much headroom.</>
          : <>At one message every {every(s.interval)}, no data rate fits. Send less often or use a smaller payload.</>}
      </div>

      <div className="table-wrap"><table className="result lora-table">
        <thead><tr><th>Data rate</th><th>Time on air</th><th>Bit rate</th><th>Max payload</th>{region.dutyCycle && <th>Duty cycle: min gap</th>}{s.ttn && <th>TTN: per day</th>}<th>Your plan</th></tr></thead>
        <tbody>{rows.map((r) => (
          <tr key={r.dr} className={best?.dr === r.dr ? 'on' : undefined}>
            <td><button type="button" className="linkish" onClick={() => set({ sf: r.sf, bw: r.bw })}>DR{r.dr} · SF{r.sf}/{r.bw}</button></td>
            <td className="mono">{ms(r.ms)}{!r.dwellOk && <><br /><small className="bad">over {region.dwellMs} ms dwell</small></>}</td>
            <td className="mono">{r.bps >= 1000 ? `${(r.bps / 1000).toFixed(2)} kbit/s` : `${Math.round(r.bps)} bit/s`}</td>
            <td className="mono">{r.maxPayload ? `${r.maxPayload} B` : 'n/a'}{r.tooBig && r.maxPayload > 0 && <><br /><small className="bad">too big</small></>}</td>
            {region.dutyCycle && <td className="mono">{r.minGapS!.toFixed(r.minGapS! < 10 ? 1 : 0)} s<br /><small className="muted">{r.perHourDuty}/hour</small></td>}
            {s.ttn && <td className="mono">{r.perDayTtn}<br /><small className="muted">≥ every {every(1440 / Math.max(1, r.perDayTtn))}</small></td>}
            <td>{r.ok ? '✓' : <span className="bad">✗ {[r.tooBig && 'payload', !r.dwellOk && 'dwell', !r.dutyOk && 'duty cycle', !r.ttnOk && 'fair use', !r.maxPayload && 'not available'].filter(Boolean).join(', ')}</span>}</td>
          </tr>))}</tbody>
      </table></div>

      {tips.length > 0 && <ul className="vram-warn">{tips.map((t, i) => <li key={i}>{t}</li>)}</ul>}

      <h3>How SF{s.sf} at {s.bw} kHz adds up</h3>
      <div className="stat-row">
        <div className="stat"><span className="stat-label">Symbol time</span><span className="stat-value mono">{ms(one.tsym)}</span></div>
        <div className="stat"><span className="stat-label">Preamble</span><span className="stat-value mono">{ms(one.preambleMs)}</span></div>
        <div className="stat"><span className="stat-label">Payload ({one.symbols} symbols)</span><span className="stat-value mono">{ms(one.payloadMs)}</span></div>
        <div className="stat"><span className="stat-label">Total</span><span className="stat-value mono">{ms(one.ms)}</span></div>
      </div>
      <p className="muted" style={{ fontSize: 14 }}>
        T<sub>sym</sub> = 2<sup>SF</sup> ÷ BW. Preamble = (preamble + 4.25) × T<sub>sym</sub>. Payload symbols = 8 + max(⌈(8 × {phy} − 4 × SF + 28 + 16 − 20 × IH) ÷ (4 × (SF − 2 × DE))⌉ × (CR + 4), 0), with explicit header (IH = 0), CRC on{one.ldro ? ', and low data rate optimisation on (DE = 1, needed when a symbol lasts 16 ms or more)' : ''}.
      </p>
      <p className="note">Time on air from the Semtech LoRa modem formula (AN1200.13). Data rates and payload limits from the LoRaWAN Regional Parameters; duty cycles from ETSI EN 300 220 for EU868. Check your network’s own rules; last checked {LAST_CHECKED}.<SourceLinks sources={SOURCES} /></p>
    </div>
  )
}
