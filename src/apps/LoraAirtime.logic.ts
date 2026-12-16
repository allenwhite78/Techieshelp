import type { Source } from './kit/sources'
/**
 * LoRa time on air (Semtech AN1200.13 formula) and the limits that follow from it:
 * regional duty cycles, US dwell time, maximum payloads and The Things Network fair use.
 */
export const LAST_CHECKED = 'December 2026'

/** Official sources for the dated facts (APP_PRINCIPLES 4.3), shown with the "last checked" note. */
export const SOURCES: Source[] = [
  { label: 'SX1276 datasheet and LoRa Calculator, time-on-air formula (Semtech)', url: 'https://www.semtech.com/products/wireless-rf/lora-connect/sx1276' },
  { label: 'RP002 LoRaWAN Regional Parameters (LoRa Alliance)', url: 'https://resources.lora-alliance.org/document/rp002-1-0-4-regional-parameters' },
  { label: 'ETSI EN 300 220-2 V3.3.1, short range devices 25–1,000 MHz (ETSI)', url: 'https://www.etsi.org/deliver/etsi_en/300200_300299/30022002/03.03.01_30/en_30022002v030301va.pdf' },
  { label: 'The Things Network Fair Use Policy', url: 'https://www.thethingsnetwork.org/forum/t/the-things-network-fair-use-policy/47689' },
  { label: 'Duty cycle (The Things Network docs)', url: 'https://www.thethingsnetwork.org/docs/lorawan/duty-cycle/' },
]

export const LORAWAN_OVERHEAD = 13 // MHDR 1 + DevAddr 4 + FCtrl 1 + FCnt 2 + FPort 1 + MIC 4

export type Region = { key: string; label: string; dutyCycle: number | null; dwellMs: number | null; rates: { dr: number; sf: number; bw: number; maxPayload: number }[]; note: string }
/** Data rates and maximum application payloads from the LoRaWAN Regional Parameters (RP002). */
export const REGIONS: Region[] = [
  {
    key: 'eu868', label: 'EU868 (Europe, UK)', dutyCycle: 0.01, dwellMs: null, note: '1% duty cycle on the main sub-bands (0.1% on 868.7–869.2 MHz, 10% on 869.4–869.65 MHz used for downlinks).',
    rates: [{ dr: 0, sf: 12, bw: 125, maxPayload: 51 }, { dr: 1, sf: 11, bw: 125, maxPayload: 51 }, { dr: 2, sf: 10, bw: 125, maxPayload: 51 }, { dr: 3, sf: 9, bw: 125, maxPayload: 115 }, { dr: 4, sf: 8, bw: 125, maxPayload: 222 }, { dr: 5, sf: 7, bw: 125, maxPayload: 222 }, { dr: 6, sf: 7, bw: 250, maxPayload: 222 }],
  },
  {
    key: 'us915', label: 'US915 (North America)', dutyCycle: null, dwellMs: 400, note: 'No duty cycle, but each uplink must be under 400 ms (dwell time), which rules out SF11 and SF12.',
    rates: [{ dr: 0, sf: 10, bw: 125, maxPayload: 11 }, { dr: 1, sf: 9, bw: 125, maxPayload: 53 }, { dr: 2, sf: 8, bw: 125, maxPayload: 125 }, { dr: 3, sf: 7, bw: 125, maxPayload: 242 }, { dr: 4, sf: 8, bw: 500, maxPayload: 242 }],
  },
  {
    key: 'au915', label: 'AU915 (Australia)', dutyCycle: null, dwellMs: null, note: 'No duty cycle; dwell time applies only if the network enables it.',
    rates: [{ dr: 0, sf: 12, bw: 125, maxPayload: 51 }, { dr: 1, sf: 11, bw: 125, maxPayload: 51 }, { dr: 2, sf: 10, bw: 125, maxPayload: 51 }, { dr: 3, sf: 9, bw: 125, maxPayload: 115 }, { dr: 4, sf: 8, bw: 125, maxPayload: 222 }, { dr: 5, sf: 7, bw: 125, maxPayload: 222 }, { dr: 6, sf: 8, bw: 500, maxPayload: 222 }],
  },
  {
    key: 'as923', label: 'AS923 (parts of Asia)', dutyCycle: 0.01, dwellMs: 400, note: 'Rules vary by country; Japan requires listen-before-talk and many countries a 400 ms dwell time.',
    rates: [{ dr: 0, sf: 12, bw: 125, maxPayload: 0 }, { dr: 1, sf: 11, bw: 125, maxPayload: 0 }, { dr: 2, sf: 10, bw: 125, maxPayload: 11 }, { dr: 3, sf: 9, bw: 125, maxPayload: 53 }, { dr: 4, sf: 8, bw: 125, maxPayload: 125 }, { dr: 5, sf: 7, bw: 125, maxPayload: 242 }],
  },
  {
    key: 'in865', label: 'IN865 (India)', dutyCycle: null, dwellMs: null, note: 'No duty cycle limit.',
    rates: [{ dr: 0, sf: 12, bw: 125, maxPayload: 51 }, { dr: 1, sf: 11, bw: 125, maxPayload: 51 }, { dr: 2, sf: 10, bw: 125, maxPayload: 51 }, { dr: 3, sf: 9, bw: 125, maxPayload: 115 }, { dr: 4, sf: 8, bw: 125, maxPayload: 222 }, { dr: 5, sf: 7, bw: 125, maxPayload: 222 }],
  },
]
/** The Things Network fair use: 30 seconds of uplink airtime and 10 downlinks per device per day. */
export const TTN = { uplinkSecondsPerDay: 30, downlinksPerDay: 10 }

export type Radio = { sf: number; bw: number; cr: number; preamble: number; explicitHeader: boolean; crc: boolean; ldro: 'auto' | 'on' | 'off' }
export const DEFAULT_RADIO: Radio = { sf: 7, bw: 125, cr: 1, preamble: 8, explicitHeader: true, crc: true, ldro: 'auto' }

/** Time on air in milliseconds for a PHY payload of `bytes` (Semtech formula). */
export function airtime(bytes: number, r: Radio): { ms: number; symbols: number; tsym: number; preambleMs: number; payloadMs: number; ldro: boolean } {
  const tsym = 2 ** r.sf / r.bw // ms when bw is in kHz
  // Low data rate optimisation is mandatory when a symbol lasts 16 ms or more (SF11/12 at 125 kHz).
  const ldro = r.ldro === 'on' || (r.ldro === 'auto' && tsym >= 16)
  const de = ldro ? 1 : 0
  const ih = r.explicitHeader ? 0 : 1
  const crc = r.crc ? 1 : 0
  const num = 8 * bytes - 4 * r.sf + 28 + 16 * crc - 20 * ih
  const symbols = 8 + Math.max(Math.ceil(num / (4 * (r.sf - 2 * de))) * (r.cr + 4), 0)
  const preambleMs = (r.preamble + 4.25) * tsym
  const payloadMs = symbols * tsym
  return { ms: preambleMs + payloadMs, symbols, tsym, preambleMs, payloadMs, ldro }
}

/** Raw LoRa bit rate in bits per second. */
export const bitRate = (sf: number, bw: number, cr: number) => (sf * (bw * 1000)) / 2 ** sf * (4 / (4 + cr))

export type Plan = { payload: number; fopts: number; intervalMin: number; confirmed: boolean; ttn: boolean }
export type Row = {
  dr: number; sf: number; bw: number; maxPayload: number; ms: number; bps: number
  tooBig: boolean; dwellOk: boolean
  /** Messages per hour allowed by the duty cycle (null = no duty cycle). */
  perHourDuty: number | null
  /** Minimum gap between messages for the duty cycle, in seconds. */
  minGapS: number | null
  /** Messages per day allowed by TTN fair use. */
  perDayTtn: number
  plannedPerDay: number
  dutyOk: boolean; ttnOk: boolean; ok: boolean
  airPerDayS: number
}

export function table(region: Region, plan: Plan, radio: Omit<Radio, 'sf' | 'bw'>): Row[] {
  const phy = plan.payload + LORAWAN_OVERHEAD + plan.fopts
  const plannedPerDay = plan.intervalMin > 0 ? (24 * 60) / plan.intervalMin : 0
  return region.rates.map((d) => {
    const t = airtime(phy, { ...radio, sf: d.sf, bw: d.bw })
    const perHourDuty = region.dutyCycle ? Math.floor((3600 * 1000 * region.dutyCycle) / t.ms) : null
    const minGapS = region.dutyCycle ? t.ms / 1000 / region.dutyCycle : null
    const perDayTtn = Math.floor((TTN.uplinkSecondsPerDay * 1000) / t.ms)
    const tooBig = plan.payload + plan.fopts > d.maxPayload
    const dwellOk = region.dwellMs === null || t.ms <= region.dwellMs
    const dutyOk = !minGapS || plan.intervalMin * 60 >= minGapS
    const ttnOk = !plan.ttn || plannedPerDay <= perDayTtn
    return {
      dr: d.dr, sf: d.sf, bw: d.bw, maxPayload: d.maxPayload, ms: t.ms, bps: bitRate(d.sf, d.bw, radio.cr),
      tooBig, dwellOk, perHourDuty, minGapS, perDayTtn, plannedPerDay, dutyOk, ttnOk,
      ok: !tooBig && dwellOk && dutyOk && ttnOk && d.maxPayload > 0,
      airPerDayS: (plannedPerDay * t.ms) / 1000,
    }
  })
}

/** The slowest (longest-range) data rate that still meets every limit. */
export function bestRate(rows: Row[]): Row | undefined {
  // Longer symbols mean better receiver sensitivity, so more range.
  return rows.filter((r) => r.ok).sort((a, b) => 2 ** b.sf / b.bw - 2 ** a.sf / a.bw)[0]
}

export function advice(rows: Row[], plan: Plan, region: Region): string[] {
  const out: string[] = []
  const best = bestRate(rows)
  if (!best) out.push('No data rate meets every limit. Send less often, shrink the payload, or split it across messages.')
  else if (best.sf < 12 && rows.some((r) => r.sf > best.sf && !r.ttnOk && r.dutyOk && !r.tooBig)) out.push(`Fair use, not the law, is what stops you using SF${best.sf + 1} or slower. Private networks (ChirpStack, your own gateways) aren’t bound by the TTN limit.`)
  if (rows.some((r) => r.tooBig && r.maxPayload > 0)) out.push(`At the slowest data rates the payload can be at most ${Math.min(...rows.filter((r) => r.maxPayload > 0).map((r) => r.maxPayload))} bytes. Keep payloads small (pack values as integers, not JSON) so devices far from a gateway can still send.`)
  if (plan.confirmed) out.push(`Confirmed uplinks need a downlink acknowledgement for each one${plan.ttn ? `, and TTN allows only ${TTN.downlinksPerDay} downlinks a day` : ''}. Use unconfirmed uplinks for regular readings.`)
  if (region.dwellMs) out.push(region.note)
  if (plan.payload > 51) out.push('Large payloads work only near a gateway. Adaptive data rate (ADR) will pick SF7 or SF8 for good links; distant devices on SF10–SF12 can’t send this much.')
  return out
}
