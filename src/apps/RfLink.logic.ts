// RF link budget: EIRP, maximum allowable path loss, received power and margin, and estimated range
// using free-space or log-distance path loss with wall losses. Typical datasheet sensitivities.

export const PRESETS = [
  { key: 'lora7', group: 'LoRa EU868 (125 kHz)', label: 'LoRa SF7', freq: 868, tx: 14, sens: -123, limit: 16.15, note: 'About 5.5 kbps' },
  { key: 'lora9', group: 'LoRa EU868 (125 kHz)', label: 'LoRa SF9', freq: 868, tx: 14, sens: -129, limit: 16.15, note: 'About 1.8 kbps' },
  { key: 'lora10', group: 'LoRa EU868 (125 kHz)', label: 'LoRa SF10', freq: 868, tx: 14, sens: -132, limit: 16.15, note: 'About 1 kbps' },
  { key: 'lora12', group: 'LoRa EU868 (125 kHz)', label: 'LoRa SF12', freq: 868, tx: 14, sens: -137, limit: 16.15, note: 'About 250 bps, longest range' },
  { key: 'ble1m', group: 'Bluetooth LE', label: 'BLE 1M PHY', freq: 2440, tx: 0, sens: -95, limit: 20, note: '1 Mbps' },
  { key: 'ble2m', group: 'Bluetooth LE', label: 'BLE 2M PHY', freq: 2440, tx: 0, sens: -92, limit: 20, note: '2 Mbps, shorter range' },
  { key: 'blecoded', group: 'Bluetooth LE', label: 'BLE Coded PHY (S8)', freq: 2440, tx: 8, sens: -103, limit: 20, note: '125 kbps long range' },
  { key: '154', group: '802.15.4', label: 'Zigbee / Thread', freq: 2440, tx: 8, sens: -100, limit: 20, note: '250 kbps' },
  { key: 'wifi-low', group: 'Wi-Fi 2.4 GHz', label: 'Wi-Fi 2.4 GHz, lowest rate (MCS0)', freq: 2437, tx: 17, sens: -90, limit: 20, note: 'About 6.5 Mbps' },
  { key: 'wifi-high', group: 'Wi-Fi 2.4 GHz', label: 'Wi-Fi 2.4 GHz, high rate (MCS7)', freq: 2437, tx: 17, sens: -71, limit: 20, note: 'About 65 Mbps' },
  { key: 'wifi5', group: 'Wi-Fi 5 GHz', label: 'Wi-Fi 5 GHz, lowest rate (MCS0)', freq: 5500, tx: 17, sens: -88, limit: 23, note: 'UK/EU limit varies by sub-band (23–30 dBm)' },
  { key: 'custom', group: 'Other', label: 'Custom', freq: 915, tx: 14, sens: -110, limit: 0, note: '' },
] as const
export type PresetKey = (typeof PRESETS)[number]['key']

export const ENVIRONMENTS = [
  { key: 'free', label: 'Free space (line of sight, clear Fresnel zone)', n: 2 },
  { key: 'open', label: 'Open rural, some obstacles', n: 2.4 },
  { key: 'suburban', label: 'Suburban outdoors', n: 2.8 },
  { key: 'urban', label: 'Dense urban outdoors', n: 3.3 },
  { key: 'office', label: 'Indoors, open-plan office', n: 3.0 },
  { key: 'building', label: 'Indoors, many rooms', n: 3.5 },
  { key: 'factory', label: 'Factory or warehouse with metal', n: 3.8 },
] as const
export const WALLS = [
  { key: 'glass', label: 'Glass or window', db: 2 },
  { key: 'plaster', label: 'Plasterboard partition', db: 3 },
  { key: 'brick', label: 'Brick wall', db: 8 },
  { key: 'concrete', label: 'Concrete wall or floor', db: 13 },
  { key: 'lowe', label: 'Low-E or metal-coated glass', db: 25 },
] as const

export type Inputs = { preset: PresetKey; freq: number; tx: number; txGain: number; txLoss: number; rxGain: number; rxLoss: number; sens: number; margin: number; env: string; distance: number; glass: number; plaster: number; brick: number; concrete: number; lowe: number }
export const DEFAULTS: Inputs = { preset: 'lora10', freq: 868, tx: 14, txGain: 2, txLoss: 0.5, rxGain: 5, rxLoss: 1, sens: -132, margin: 10, env: 'suburban', distance: 1500, glass: 0, plaster: 0, brick: 1, concrete: 0, lowe: 0 }

export const fspl = (dM: number, fMHz: number) => 20 * Math.log10(Math.max(dM, 0.01) / 1000) + 20 * Math.log10(fMHz) + 32.44
const pl1m = (fMHz: number) => fspl(1, fMHz)
export const wallLoss = (s: Inputs) => WALLS.reduce((a, w) => a + (s[w.key as keyof Inputs] as number) * w.db, 0)
const nOf = (s: Inputs) => ENVIRONMENTS.find((e) => e.key === s.env)?.n ?? 2

export function pathLoss(s: Inputs, dM: number) {
  return pl1m(s.freq) + 10 * nOf(s) * Math.log10(Math.max(dM, 1)) + wallLoss(s)
}

export function budget(s: Inputs) {
  const eirp = s.tx + s.txGain - s.txLoss
  const mapl = eirp + s.rxGain - s.rxLoss - s.sens
  const pl = pathLoss(s, s.distance)
  const rx = eirp - pl + s.rxGain - s.rxLoss
  const linkMargin = rx - s.sens
  const usable = mapl - s.margin - wallLoss(s)
  const range = Math.pow(10, (usable - pl1m(s.freq)) / (10 * nOf(s)))
  const rangeNoMargin = Math.pow(10, (mapl - wallLoss(s) - pl1m(s.freq)) / (10 * nOf(s)))
  const fresnel = (d: number) => 17.32 * Math.sqrt(d / 1000 / (4 * s.freq / 1000)) // first zone radius at midpoint, metres
  const preset = PRESETS.find((p) => p.key === s.preset)
  return { eirp, mapl, pl, rx, linkMargin, range, rangeNoMargin, fresnelAtDistance: fresnel(s.distance), fresnelAtRange: fresnel(range), limit: preset?.limit ?? 0 }
}

export function byPreset(s: Inputs) {
  return PRESETS.filter((p) => p.key !== 'custom' && Math.abs(p.freq - s.freq) < 200).map((p) => ({ p, r: budget({ ...s, preset: p.key, sens: p.sens }) }))
}

export function byDistance(s: Inputs) {
  const r = budget(s).range
  const steps = [0.1, 0.25, 0.5, 0.75, 1, 1.5, 2].map((f) => Math.max(1, Math.round(r * f)))
  return [...new Set([...steps, s.distance])].sort((a, b) => a - b).map((d) => { const rx = budget({ ...s, distance: d }).rx; return { d, rx, margin: rx - s.sens } })
}

export function advice(s: Inputs): string[] {
  const b = budget(s)
  const out: string[] = []
  if (b.limit && b.eirp > b.limit + 0.01) out.push(`EIRP is ${b.eirp.toFixed(1)} dBm, over the ${b.limit} dBm UK/EU limit for this band${s.preset.startsWith('lora') ? ' (25 mW ERP in the main EU868 sub-band)' : ''}. Reduce transmit power or antenna gain.`)
  if (b.linkMargin < 0) out.push(`At ${fmtDist(s.distance)} the signal is ${(-b.linkMargin).toFixed(1)} dB below sensitivity: the link won’t work. Shorten the distance, raise antennas, use higher-gain antennas or a slower data rate.`)
  else if (b.linkMargin < s.margin) out.push(`Only ${b.linkMargin.toFixed(1)} dB of margin at ${fmtDist(s.distance)}; you asked for ${s.margin} dB. Expect drop-outs when people, vehicles or weather add loss.`)
  if (s.env === 'free' && s.distance > 500) out.push(`Free-space range assumes a clear first Fresnel zone: at ${fmtDist(s.distance)} that’s a ${b.fresnelAtDistance.toFixed(1)} m radius at the midpoint, and at least 60% of it should be clear. Mount antennas high.`)
  if (wallLoss(s) > 20) out.push(`Walls add ${wallLoss(s)} dB of loss. Move the gateway or access point, or add a repeater or mesh node, before raising power.`)
  if (s.freq > 2000 && s.distance > 300 && s.env !== 'free') out.push('2.4 and 5 GHz signals lose much more through walls and foliage than sub-GHz. For long range, consider LoRa, Wi-Fi HaLow or a mesh.')
  return out
}

export const fmtDist = (m: number) => (!Number.isFinite(m) ? '–' : m >= 1000 ? `${(m / 1000).toFixed(m >= 10000 ? 0 : 1)} km` : `${Math.round(m)} m`)
export const dbm = (v: number) => `${v >= 0 ? '' : '−'}${Math.abs(v).toFixed(1)} dBm`
