/** Rack elevation: placement checks and power, weight and heat totals. Pure functions. */

export type Feed = 'A' | 'B' | 'AB'
export type Device = { name: string; u: number; start: number; watts: number; kg: number; feed: Feed }
export type Rack = { units: number; maxKg: number; feedAmps: number; volts: number; derate: number; devices: Device[] }

export const SAMPLE: Rack = {
  units: 42, maxKg: 1000, feedAmps: 32, volts: 230, derate: 80,
  devices: [
    { name: 'Patch panel 1', u: 1, start: 42, watts: 0, kg: 1, feed: 'A' },
    { name: 'Core switch 1', u: 1, start: 41, watts: 250, kg: 8, feed: 'AB' },
    { name: 'Core switch 2', u: 1, start: 40, watts: 250, kg: 8, feed: 'AB' },
    { name: 'Firewall', u: 1, start: 38, watts: 150, kg: 6, feed: 'AB' },
    { name: 'Hyper-V host 1', u: 2, start: 30, watts: 750, kg: 28, feed: 'AB' },
    { name: 'Hyper-V host 2', u: 2, start: 28, watts: 750, kg: 28, feed: 'AB' },
    { name: 'Hyper-V host 3', u: 2, start: 26, watts: 750, kg: 28, feed: 'AB' },
    { name: 'SAN controller', u: 2, start: 20, watts: 600, kg: 30, feed: 'AB' },
    { name: 'SAN shelf', u: 2, start: 18, watts: 450, kg: 35, feed: 'AB' },
    { name: 'Backup appliance', u: 2, start: 14, watts: 400, kg: 25, feed: 'AB' },
    { name: 'UPS', u: 3, start: 3, watts: 0, kg: 60, feed: 'A' },
  ],
}

export type Issue = { level: 'error' | 'warn'; msg: string }

/** Units a device occupies, top-down numbering from 1 at the bottom: start is its lowest U. */
const occupies = (d: Device) => Array.from({ length: Math.max(1, d.u) }, (_, k) => d.start + k)

export function analyse(r: Rack) {
  const issues: Issue[] = []
  const map = new Map<number, number[]>()
  r.devices.forEach((d, i) => {
    if (!(d.u >= 1 && d.u <= 10)) issues.push({ level: 'error', msg: `${d.name || `Device ${i + 1}`}: height must be 1–10U.` })
    const top = d.start + d.u - 1
    if (d.start < 1 || top > r.units) issues.push({ level: 'error', msg: `${d.name || `Device ${i + 1}`}: U${d.start}–U${top} is outside a ${r.units}U rack.` })
    for (const u of occupies(d)) map.set(u, [...(map.get(u) ?? []), i])
  })
  for (const [u, ids] of [...map.entries()].sort((a, b) => a[0] - b[0])) if (ids.length > 1) issues.push({ level: 'error', msg: `U${u} is used by ${ids.map((i) => r.devices[i].name || `device ${i + 1}`).join(' and ')}.` })

  const usedU = r.devices.reduce((a, d) => a + Math.max(0, d.u), 0)
  const watts = r.devices.reduce((a, d) => a + Math.max(0, d.watts), 0)
  const kg = r.devices.reduce((a, d) => a + Math.max(0, d.kg), 0)
  // dual-fed devices share load in normal running; on a feed failure the survivor carries everything on it
  const normalA = r.devices.reduce((a, d) => a + (d.feed === 'A' ? d.watts : d.feed === 'AB' ? d.watts / 2 : 0), 0)
  const normalB = r.devices.reduce((a, d) => a + (d.feed === 'B' ? d.watts : d.feed === 'AB' ? d.watts / 2 : 0), 0)
  const failoverA = r.devices.reduce((a, d) => a + (d.feed !== 'B' ? d.watts : 0), 0)
  const failoverB = r.devices.reduce((a, d) => a + (d.feed !== 'A' ? d.watts : 0), 0)
  const feedLimitW = r.feedAmps * r.volts * (r.derate / 100)
  const worst = Math.max(failoverA, failoverB)
  if (worst > feedLimitW) issues.push({ level: 'error', msg: `If one feed fails, the other must carry ${Math.round(worst)} W, above its ${Math.round(feedLimitW)} W limit (${r.feedAmps} A × ${r.volts} V at ${r.derate}%). Add circuits or spread the load.` })
  else if (worst > feedLimitW * 0.9) issues.push({ level: 'warn', msg: `Failover load is ${Math.round((worst / feedLimitW) * 100)}% of one feed’s limit: little headroom for growth.` })
  if (kg > r.maxKg) issues.push({ level: 'error', msg: `Total weight ${kg} kg exceeds the rack’s ${r.maxKg} kg static load rating.` })
  const single = r.devices.filter((d) => d.feed !== 'AB' && d.watts > 0)
  if (single.length) issues.push({ level: 'warn', msg: `Single-fed: ${single.map((d) => d.name).join(', ')}. These go down if that feed fails; consider a transfer switch.` })
  const heavyHigh = r.devices.filter((d) => d.kg >= 25 && d.start > r.units / 2)
  if (heavyHigh.length) issues.push({ level: 'warn', msg: `Heavy kit high in the rack (${heavyHigh.map((d) => d.name).join(', ')}) makes it top-heavy; put UPS, storage and big servers low down.` })

  return {
    issues, usedU, freeU: r.units - usedU, watts, kg, btu: watts * 3.412, kva: watts / 0.9 / 1000,
    normalA, normalB, failoverA, failoverB, feedLimitW,
  }
}

/** Lowest free run of `u` units, or null. */
export function nextFree(r: Rack, u: number): number | null {
  const used = new Set(r.devices.flatMap(occupies))
  for (let s = 1; s + u - 1 <= r.units; s++) if (Array.from({ length: u }, (_, k) => s + k).every((x) => !used.has(x))) return s
  return null
}

/** Elevation rows from top to bottom: each U is a device (first U only, with span), blank, or covered. */
export function elevation(r: Rack) {
  const rows: { u: number; device?: Device; span: number; covered: boolean }[] = []
  for (let u = r.units; u >= 1; u--) {
    const d = r.devices.find((x) => u >= x.start && u <= x.start + x.u - 1)
    if (d && u === d.start + d.u - 1) rows.push({ u, device: d, span: d.u, covered: false })
    else rows.push({ u, span: 1, covered: !!d })
  }
  return rows
}

export function toCsv(r: Rack) {
  const c = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s)
  return [['Device', 'Bottom U', 'Top U', 'Height U', 'Watts', 'Weight kg', 'Feed'], ...[...r.devices].sort((a, b) => b.start - a.start).map((d) => [d.name, String(d.start), String(d.start + d.u - 1), String(d.u), String(d.watts), String(d.kg), d.feed])].map((x) => x.map(c).join(',')).join('\n')
}
