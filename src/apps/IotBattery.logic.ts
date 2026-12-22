/**
 * Battery life for duty-cycled devices: average current from sleep, active and transmit phases,
 * then usable capacity after derating and self-discharge.
 */
import type { Source } from './kit/sources'

export const LAST_CHECKED = 'December 2026'

/** Where the cell and radio figures come from (checked December 2026). */
export const SOURCES: Source[] = [
  { label: 'CR2032: 225 mAh (Panasonic)', url: 'https://energy.panasonic.com/dam/master/pdf/en/datasheet/lithium/CR2032_Datasheet_EN.pdf' },
  { label: 'CR2032: 3 mA continuous, 10 mA pulses (Duracell datasheet, June 2020, distributor’s copy)', url: 'https://www.novacell.com.tw/images/duracell-battery/DURACELL_DL2032.pdf' },
  { label: 'CR2477: 1,000 mAh (Panasonic)', url: 'https://energy.panasonic.com/na/business/products/lithium/models/CR2477' },
  { label: 'CR2477: 15 mA pulses (Jauch)', url: 'https://www.jauch.com/downloadfile/5ef1edcfd2fc98d1f612123219b6f3308/cr2477_jauch.pdf' },
  { label: 'AA alkaline: about 2,900 mAh at 25 mA (Energizer)', url: 'https://assets.rs-online.com/v1698850132/Datasheets/e0e1ff2c2f142732124e4f596b28b11a.pdf' },
  { label: 'AA lithium L91: 2.5 A continuous, 4 A pulses, 20-year shelf life (Energizer datasheet, distributor’s copy)', url: 'https://static.thesafetysupplycompany.co.uk/L91.pdf' },
  { label: 'ER14505 (Saft LS 14500): 2.6 Ah, pulses up to 250 mA, under 1% a year self-discharge (Saft)', url: 'https://saft4u.saft.com/en/download_file/738dfd7b-3131-4e31-8924-401cd9a36bbc/English' },
  { label: 'ER26500 (Tadiran TL-5920): 8.5 Ah, 400 mA pulses (Tadiran)', url: 'https://www.farnell.com/datasheets/2364640.pdf' },
  { label: 'ER34615 (Tadiran TL-5930): 19 Ah, 500 mA pulses (Tadiran)', url: 'https://onlinecomponents.com/upload/globalresourcefiles/tadiran%20-%20tl-5930.pdf' },
  { label: '18650 (Panasonic NCR18650B): 3,200 mAh rated', url: 'https://e2e.ti.com/cfs-file/__key/communityserver-discussions-components-files/196/Panasonic-NCR18650B-datasheet.pdf' },
  { label: 'Self-discharge by chemistry: alkaline 2–3% a year, Li-ion 1–2% a month plus about 3% for a protection circuit (Battery University BU-802b)', url: 'https://www.batteryuniversity.com/article/bu-802b-what-does-elevated-self-discharge-do' },
  { label: 'SX1276 LoRa radio: 120 mA transmitting at +20 dBm, about 11 mA receiving (Semtech)', url: 'https://cdn.sparkfun.com/assets/7/7/3/2/2/SX1276_Datasheet.pdf' },
  { label: 'nRF52832 BLE radio: 7.1 mA transmitting at 0 dBm (Nordic)', url: 'https://docs.nordicsemi.com/bundle/ps_nrf52832/page/pmu.html' },
  { label: 'EFR32MG21 Zigbee radio: 33.8 mA at +10 dBm, 9.4 mA receiving, 5 µA deep sleep (Silicon Labs)', url: 'https://www.silabs.com/documents/public/data-sheets/efr32mg21-datasheet.pdf' },
  { label: 'ESP32: 10 µA deep sleep, 240 mA Wi-Fi transmit, 95–100 mA receive (Espressif)', url: 'https://www.espressif.com/sites/default/files/documentation/esp32_datasheet_en.pdf' },
]

export type Cell = { key: string; name: string; mAh: number; volts: number; selfPctYear: number; maxPulseMa: number; note: string }
/** Typical datasheet figures at room temperature; real capacity depends on load and temperature. */
export const CELLS: Cell[] = [
  { key: 'cr2032', name: 'CR2032 coin cell', mAh: 225, volts: 3, selfPctYear: 1, maxPulseMa: 10, note: 'High internal resistance: Duracell rates it for 10 mA pulses (1 s) and 3 mA continuous, so radio bursts sag the voltage. Add a capacitor or choose a bigger cell.' },
  { key: 'cr2477', name: 'CR2477 coin cell', mAh: 1000, volts: 3, selfPctYear: 1, maxPulseMa: 15, note: 'Bigger coin cell (Jauch rates it for 15 mA pulses), still limited for radio bursts.' },
  { key: '2aa-alk', name: '2 × AA alkaline', mAh: 2500, volts: 3, selfPctYear: 3, maxPulseMa: 500, note: 'Cheap and easy to replace. About 2,900 mAh at light loads (Energizer); we use 2,500 to allow for pulses. Capacity falls sharply below 0 °C.' },
  { key: '2aa-li', name: '2 × AA lithium (Li-FeS2)', mAh: 3000, volts: 3, selfPctYear: 1, maxPulseMa: 2500, note: 'Good in the cold and for pulses (Energizer L91: 2.5 A continuous); more expensive than alkaline.' },
  { key: 'er14505', name: 'ER14505 AA Li-SOCl2', mAh: 2600, volts: 3.6, selfPctYear: 1, maxPulseMa: 250, note: 'Very low self-discharge for 10-year designs (Saft LS 14500: pulses up to 250 mA, 50 mA continuous). Passivation causes a voltage delay on the first pulse after storage; pair with a hybrid capacitor for radio peaks.' },
  { key: 'er26500', name: 'ER26500 C Li-SOCl2', mAh: 8500, volts: 3.6, selfPctYear: 1, maxPulseMa: 400, note: 'Same chemistry as ER14505, more capacity (Tadiran TL-5920: 400 mA pulses, 230 mA continuous).' },
  { key: 'er34615', name: 'ER34615 D Li-SOCl2', mAh: 19000, volts: 3.6, selfPctYear: 1, maxPulseMa: 500, note: 'Used for meters and long-life outdoor sensors (Tadiran TL-5930: 500 mA pulses, 230 mA continuous).' },
  { key: '18650', name: '18650 Li-ion (rechargeable)', mAh: 3200, volts: 3.6, selfPctYear: 24, maxPulseMa: 3250, note: 'Rechargeable (Panasonic NCR18650B: 3,200 mAh rated). Self-discharge of 1–2% a month, plus about 3% a month for a protection circuit, dominates at very low loads.' },
  { key: 'lipo1000', name: '1000 mAh LiPo (rechargeable)', mAh: 1000, volts: 3.7, selfPctYear: 24, maxPulseMa: 1000, note: 'Rechargeable; best paired with solar or USB top-ups. Check your pack\'s discharge rating: we assume 1C (1,000 mA).' },
]

export type Inputs = {
  cell: string; mAh: number; selfPctYear: number; derate: number; count: number
  sleepUa: number
  activeMa: number; activeMs: number // waking, reading the sensor, processing
  txMa: number; txMs: number // radio transmit (per message)
  rxMa: number; rxMs: number // receive windows (e.g. LoRaWAN RX1/RX2)
  intervalMin: number
}
export const DEFAULTS: Inputs = { cell: 'er14505', mAh: 2600, selfPctYear: 1, derate: 20, count: 1, sleepUa: 2.5, activeMa: 5, activeMs: 300, txMa: 120, txMs: 62, rxMa: 11, rxMs: 200, intervalMin: 15 }

export const PROFILES: { key: string; label: string; patch: Partial<Inputs> }[] = [
  { key: 'lorawan', label: 'LoRaWAN sensor (SX1276 at +20 dBm, SF7)', patch: { sleepUa: 2.5, activeMa: 5, activeMs: 300, txMa: 120, txMs: 62, rxMa: 11, rxMs: 200 } },
  { key: 'lorawan-sf12', label: 'LoRaWAN sensor (SX1276 at +20 dBm, SF12)', patch: { sleepUa: 2.5, activeMa: 5, activeMs: 300, txMa: 120, txMs: 1483, rxMa: 11, rxMs: 1000 } },
  { key: 'ble', label: 'BLE beacon / advertiser (nRF52832 at 0 dBm)', patch: { sleepUa: 1.5, activeMa: 3, activeMs: 2, txMa: 7.1, txMs: 3, rxMa: 0, rxMs: 0, intervalMin: 1 / 60 } },
  { key: 'zigbee', label: 'Zigbee end device (EFR32MG21 at +10 dBm)', patch: { sleepUa: 5, activeMa: 4, activeMs: 50, txMa: 33.8, txMs: 10, rxMa: 9.4, rxMs: 20, intervalMin: 5 } },
  { key: 'nbiot', label: 'NB-IoT / LTE-M (PSM; peaks vary by module)', patch: { sleepUa: 5, activeMa: 10, activeMs: 500, txMa: 220, txMs: 2000, rxMa: 60, rxMs: 6000, intervalMin: 60 } },
  { key: 'wifi', label: 'ESP32 Wi-Fi (deep sleep)', patch: { sleepUa: 10, activeMa: 60, activeMs: 1500, txMa: 240, txMs: 300, rxMa: 100, rxMs: 500, intervalMin: 15 } },
]

export type Result = {
  periodS: number; avgUa: number
  share: { sleep: number; active: number; tx: number; rx: number } // fraction of charge
  usableMah: number; lifeYears: number; lifeYearsNoSelf: number; selfShare: number
  messagesTotal: number; pulseWarn: boolean
}

/** Charge per cycle in µA·s for each phase, then the average current over one interval. */
export function calculate(i: Inputs): Result {
  const periodS = Math.max(0.001, i.intervalMin * 60)
  const awakeS = (i.activeMs + i.txMs + i.rxMs) / 1000
  const sleepS = Math.max(0, periodS - awakeS)
  const q = { sleep: i.sleepUa * sleepS, active: i.activeMa * 1000 * (i.activeMs / 1000), tx: i.txMa * 1000 * (i.txMs / 1000), rx: i.rxMa * 1000 * (i.rxMs / 1000) }
  const total = q.sleep + q.active + q.tx + q.rx
  const avgUa = total / periodS
  const usableMah = i.mAh * Math.max(1, i.count) * (1 - i.derate / 100)
  // Self-discharge takes a share of the nominal capacity each year on top of the load.
  const loadMahYear = (avgUa / 1000) * 24 * 365
  const selfMahYear = i.mAh * Math.max(1, i.count) * (i.selfPctYear / 100)
  const lifeYears = usableMah / (loadMahYear + selfMahYear || 1e-9)
  const lifeYearsNoSelf = usableMah / (loadMahYear || 1e-9)
  const cell = CELLS.find((c) => c.key === i.cell)
  return {
    periodS, avgUa,
    share: { sleep: q.sleep / total, active: q.active / total, tx: q.tx / total, rx: q.rx / total },
    usableMah, lifeYears, lifeYearsNoSelf, selfShare: selfMahYear / (loadMahYear + selfMahYear),
    messagesTotal: Math.floor((lifeYears * 365 * 24 * 3600) / periodS),
    pulseWarn: Boolean(cell && Math.max(i.txMa, i.activeMa, i.rxMa) > cell.maxPulseMa * Math.max(1, i.count)),
  }
}

export const INTERVALS = [1, 5, 15, 30, 60, 240, 1440]
export function byInterval(i: Inputs) { return INTERVALS.map((m) => ({ m, r: calculate({ ...i, intervalMin: m }) })) }
export function byCell(i: Inputs) { return CELLS.map((c) => ({ c, r: calculate({ ...i, cell: c.key, mAh: c.mAh, selfPctYear: c.selfPctYear }) })) }

/** Interval needed to reach a target life, or null if sleep and self-discharge alone rule it out. */
export function intervalFor(i: Inputs, years: number): number | null {
  if (calculate({ ...i, intervalMin: 1e7 }).lifeYears < years) return null
  let lo = 0.01, hi = 1e7
  for (let k = 0; k < 80; k++) { const mid = Math.sqrt(lo * hi); if (calculate({ ...i, intervalMin: mid }).lifeYears >= years) hi = mid; else lo = mid }
  return hi
}

export function advice(i: Inputs, r: Result): string[] {
  const out: string[] = []
  const cell = CELLS.find((c) => c.key === i.cell)
  if (r.pulseWarn && cell) out.push(`Peak current of ${Math.max(i.txMa, i.activeMa)} mA is more than a ${cell.name} handles comfortably (about ${cell.maxPulseMa} mA). ${cell.note}`)
  if (r.share.sleep > 0.5) out.push(`Sleep current uses ${Math.round(r.share.sleep * 100)}% of the charge. Check every part in sleep: regulators, sensors, pull-ups and LEDs often draw more than the microcontroller.`)
  if (r.share.tx + r.share.rx > 0.5) out.push(`The radio uses ${Math.round((r.share.tx + r.share.rx) * 100)}% of the charge. Send less often, send only on change, or use a faster data rate.`)
  if (r.selfShare > 0.3) out.push(`Self-discharge uses ${Math.round(r.selfShare * 100)}% of the battery. Over many years, a low self-discharge chemistry such as Li-SOCl2 lasts longer.`)
  if (r.lifeYears > 10) out.push('Beyond about 10 years, shelf life, seal ageing and passivation start to matter more than the maths. Plan for 10 years at most.')
  if (i.derate < 10) out.push('Allow at least 10–20% derating for temperature, ageing and the cut-off voltage, more below 0 °C.')
  return out
}

export function fmtLife(years: number): string {
  if (!Number.isFinite(years) || years > 100) return '100+ years'
  if (years >= 2) return `${years.toFixed(1)} years`
  const months = years * 12
  if (months >= 2) return `${months.toFixed(1)} months`
  return `${(years * 365).toFixed(1)} days`
}
export const fmtCurrent = (ua: number) => (ua >= 1000 ? `${(ua / 1000).toFixed(2)} mA` : `${ua.toFixed(ua < 10 ? 2 : 1)} µA`)
export const fmtInterval = (m: number) => (m < 1 ? `${+(m * 60).toFixed(1)} s` : m >= 1440 ? `${+(m / 1440).toFixed(1)} day${m === 1440 ? '' : 's'}` : m >= 60 ? `${+(m / 60).toFixed(1)} h` : `${+m.toFixed(1)} min`)
