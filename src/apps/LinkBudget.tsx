'use client'
import { Field, Segmented, ToolBar, useUrlState, type ToolProps } from './kit'
import { COPPER, DEFAULTS, OPTICS, calc, verdict, type Fibre, type Inputs } from './LinkBudget.logic'

const TOOL = 'link-budget-calculator'

export default function LinkBudget({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(DEFAULTS as Inputs, query)
  const fibre = (['OM3', 'OM4', 'OM5', 'OS2'].includes(s.fibre) ? s.fibre : 'OM4') as Fibre
  const i: Inputs = { ...s, fibre }
  const r = calc(i)
  const num = (k: 'metres' | 'connectors' | 'connLoss' | 'splices' | 'spliceLoss', label: string, hint?: string) => (
    <Field label={label} hint={hint}>{(id) => <input id={id} className="mono" inputMode="decimal" value={s[k]} onChange={(e) => set({ [k]: Math.max(0, Number(e.target.value) || 0) } as Partial<Inputs>)} />}</Field>
  )

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset()} share />
      <div className="tool-grid">
        <Field label="Optic (transceiver)">{(id) => (
          <select id={id} value={s.optic} onChange={(e) => { const o = OPTICS.find((x) => x.id === e.target.value)!; set({ optic: o.id, fibre: o.fibre === 'sm' ? 'OS2' : fibre === 'OS2' ? 'OM4' : fibre }) }}>
            {OPTICS.map((o) => <option key={o.id} value={o.id}>{o.name} ({o.fibre === 'sm' ? 'single-mode' : 'multimode'}, {o.wavelength} nm)</option>)}
          </select>
        )}</Field>
        <div className="field"><span className="field-label">Fibre</span><Segmented label="Fibre type" value={fibre} onChange={(v) => set({ fibre: v })} options={[{ value: 'OM3', label: 'OM3' }, { value: 'OM4', label: 'OM4' }, { value: 'OM5', label: 'OM5' }, { value: 'OS2', label: 'OS2 single-mode' }]} /></div>
        {num('metres', 'Cable length (m)')}
        {num('connectors', 'Mated connector pairs', 'Count each patch panel and patch cord join, including both ends')}
        {num('connLoss', 'Loss per connector pair (dB)', '0.75 is the standards maximum; 0.3–0.5 for good, clean connectors')}
        {num('splices', 'Fusion splices')}
        {num('spliceLoss', 'Loss per splice (dB)', '0.3 maximum; usually under 0.1')}
      </div>
      <div className="stat-row" aria-live="polite">
        <div className="stat"><span className="stat-label">Total loss</span><span className="stat-value mono">{r.total.toFixed(2)} dB</span></div>
        <div className="stat"><span className="stat-label">Allowed for {r.optic.name}</span><span className="stat-value mono">{r.budget ? `${r.budget.toFixed(1)} dB` : '—'}</span></div>
        <div className="stat"><span className="stat-label">Margin</span><span className="stat-value mono">{r.compatible ? `${r.margin.toFixed(2)} dB` : '—'}</span></div>
        <div className="stat"><span className="stat-label">Rated reach</span><span className="stat-value mono">{r.reach ? (r.reach >= 1000 ? `${r.reach / 1000} km` : `${r.reach} m`) : '—'}</span></div>
      </div>
      <p className={`status ${r.ok && r.margin >= 0.5 ? 'good' : 'bad'}`}>{verdict(r, i)}</p>
      {r.compatible && (
        <div className="table-wrap">
          <table className="result compact">
            <thead><tr><th>Loss from</th><th>dB</th></tr></thead>
            <tbody>
              <tr><td>Cable: {s.metres} m × {r.perKm} dB/km at {r.optic.wavelength} nm</td><td className="mono">{r.cable.toFixed(2)}</td></tr>
              <tr><td>Connectors: {s.connectors} × {s.connLoss} dB</td><td className="mono">{r.conn.toFixed(2)}</td></tr>
              <tr><td>Splices: {s.splices} × {s.spliceLoss} dB</td><td className="mono">{r.splice.toFixed(2)}</td></tr>
            </tbody>
          </table>
        </div>
      )}
      <h3 className="tool-section-title">Copper Ethernet limits</h3>
      <div className="table-wrap">
        <table className="result compact">
          <thead><tr><th>Cable</th><th>Bandwidth</th><th>Speeds and distances</th></tr></thead>
          <tbody>{COPPER.map((c) => <tr key={c.cat}><td className="mono">{c.cat}</td><td className="mono">{c.mhz} MHz</td><td>{c.speeds}</td></tr>)}</tbody>
        </table>
      </div>
      <p className="note">Loss limits and reaches are typical IEEE 802.3 values (last checked Dec 2026); transceiver datasheets can differ, and extended-reach optics go further. Multimode loss at 850 nm uses the 3.0 dB/km cabled maximum. Verify installed links with an OLTS or OTDR test.</p>
    </div>
  )
}
