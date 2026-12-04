/** UPS sizing and runtime. */

export type Device = { name: string; watts: number; qty: number }
export const STANDARD_VA = [500, 750, 1000, 1500, 2200, 3000, 5000, 6000, 8000, 10000, 15000, 20000]

export const totalWatts = (d: Device[]) => d.reduce((s, x) => s + Math.max(0, x.watts) * Math.max(0, Math.floor(x.qty)), 0)

/** Suggest a UPS: watts rating with headroom, converted to VA at the UPS power factor. */
export function sizeUps(loadW: number, pf = 0.9, headroomPct = 25): { minW: number; minVA: number; suggestedVA: number | null } {
  const minW = loadW * (1 + headroomPct / 100)
  const minVA = minW / Math.max(0.5, Math.min(1, pf))
  return { minW, minVA, suggestedVA: STANDARD_VA.find((v) => v >= minVA) ?? null }
}

/**
 * Runtime estimate from battery energy. Batteries deliver less energy at high discharge rates;
 * a Peukert-style correction (k) against a 20-hour reference rate approximates that.
 */
export function runtimeMinutes(loadW: number, batteryWh: number, opts: { inverterEff?: number; usable?: number; ageFactor?: number; peukert?: number } = {}): number {
  if (loadW <= 0 || batteryWh <= 0) return 0
  const eff = opts.inverterEff ?? 0.9, usable = opts.usable ?? 0.8, age = opts.ageFactor ?? 1, k = opts.peukert ?? 1.15
  const energy = batteryWh * usable * age * eff
  const hoursIdeal = energy / loadW
  // Peukert: t = H * (C / (I * H))^k, expressed with energy instead of current at a fixed voltage
  const H = 20
  const hours = H * Math.pow(energy / (loadW * H), k)
  return Math.min(hoursIdeal, hours) * 60
}

export const batteryWh = (volts: number, ah: number, count: number) => Math.max(0, volts) * Math.max(0, ah) * Math.max(0, Math.floor(count))
