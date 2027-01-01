/** Wi-Fi AP sizing and channel planning for 2.4, 5 and 6 GHz. Pure functions. Last checked December 2026. */

export type Region = 'uk' | 'eu' | 'us'
export type Band = '2.4' | '5' | '6'
export type Env = 'open' | 'office' | 'classroom' | 'warehouse' | 'hospitality' | 'healthcare'
export type Gen = 'wifi6' | 'wifi6e' | 'wifi7'

export const REGION_LABEL: Record<Region, string> = { uk: 'United Kingdom (Ofcom)', eu: 'European Union (ETSI)', us: 'United States (FCC)' }
export const GEN_LABEL: Record<Gen, string> = { wifi6: 'Wi-Fi 6 (802.11ax, 2.4 + 5 GHz)', wifi6e: 'Wi-Fi 6E (adds 6 GHz)', wifi7: 'Wi-Fi 7 (802.11be, 320 MHz and MLO)' }
export const ENV: Record<Env, { label: string; m2: number; note: string }> = {
  open: { label: 'Open-plan office', m2: 250, note: 'Few walls; design for 5 GHz at -67 dBm.' },
  office: { label: 'Cellular offices (plasterboard walls)', m2: 150, note: 'Walls cut range; expect an AP per few rooms.' },
  classroom: { label: 'Classrooms (block walls)', m2: 100, note: 'Usually one AP per classroom.' },
  warehouse: { label: 'Warehouse / high ceilings', m2: 600, note: 'Racking absorbs signal; mount APs low or use directional antennas along aisles.' },
  hospitality: { label: 'Hotel / residential', m2: 120, note: 'Heavy walls and bathrooms; in-room APs often beat corridor APs.' },
  healthcare: { label: 'Hospital / clinic', m2: 100, note: 'Dense walls, lead lining and roaming medical devices.' },
}

/** Realistic usable throughput per radio (Mbps), well below the PHY rate: shared airtime, 2×2 clients, retries. */
export const USABLE: Record<Band, Record<number, number>> = {
  '2.4': { 20: 70, 40: 120 },
  '5': { 20: 150, 40: 280, 80: 500, 160: 850 },
  '6': { 20: 160, 40: 300, 80: 550, 160: 1000, 320: 1800 },
}

export type Spec = {
  region: Region
  gen: Gen
  env: Env
  floors: number
  areaPerFloor: number
  coverageM2: number // 0 = use environment default
  users: number
  devicesPerUser: number
  concurrency: number // % of devices active at once
  mbpsPerDevice: number
  clientsPerRadio: number
  band24: boolean
  band5: boolean
  band6: boolean
  width5: number
  width6: number
  dfs: boolean
  share6: number // % of clients that support 6 GHz
}
export const DEFAULTS: Spec = { region: 'uk', gen: 'wifi6e', env: 'open', floors: 2, areaPerFloor: 1200, coverageM2: 0, users: 220, devicesPerUser: 2, concurrency: 60, mbpsPerDevice: 4, clientsPerRadio: 40, band24: true, band5: true, band6: true, width5: 40, width6: 80, dfs: true, share6: 40 }

// ── Channels ────────────────────────────────────────────────────────────────

export type Channel = { label: string; primary: number; channels: number[]; dfs: boolean; note?: string }

const range = (a: number, b: number, step: number) => { const r: number[] = []; for (let x = a; x <= b; x += step) r.push(x); return r }
const DFS5 = (c: number) => c >= 52 && c <= 144

/** 20 MHz channels allowed per region and band. */
export function channels20(region: Region, band: Band): number[] {
  if (band === '2.4') return region === 'us' ? range(1, 11, 1) : range(1, 13, 1)
  if (band === '5') {
    const base = [...range(36, 64, 4), ...range(100, region === 'us' ? 144 : 140, 4)]
    // UK: 5725–5850 MHz (149–165) is licence-exempt for indoor use at low power since 2017; most of the EU doesn’t allow it.
    return region === 'eu' ? base : [...base, ...range(149, 165, 4)]
  }
  // 6 GHz: UK and EU have the lower 500 MHz (5925–6425 MHz, channels 1–93); the US has 1–233.
  return range(1, region === 'us' ? 233 : 93, 4)
}

const BLOCKS5: Record<number, number[][]> = {
  40: [[36, 40], [44, 48], [52, 56], [60, 64], [100, 104], [108, 112], [116, 120], [124, 128], [132, 136], [140, 144], [149, 153], [157, 161]],
  80: [[36, 40, 44, 48], [52, 56, 60, 64], [100, 104, 108, 112], [116, 120, 124, 128], [132, 136, 140, 144], [149, 153, 157, 161]],
  160: [[36, 40, 44, 48, 52, 56, 60, 64], [100, 104, 108, 112, 116, 120, 124, 128]],
}

/** Non-overlapping channels at a width, as blocks of 20 MHz channels. */
export function plan(region: Region, band: Band, width: number, dfs: boolean): Channel[] {
  const allowed = new Set(channels20(region, band))
  // 2.4 GHz: only 1, 6 and 11 don’t overlap at 20 MHz, in every region. 40 MHz isn’t worth using.
  if (band === '2.4') return [1, 6, 11].map((c) => ({ label: String(c), primary: c, channels: [c], dfs: false }))
  if (band === '5') {
    const blocks = width === 20 ? [...allowed].map((c) => [c]) : BLOCKS5[width] ?? []
    return blocks
      .filter((b) => b.every((c) => allowed.has(c)))
      .map((b) => ({ label: width === 20 ? String(b[0]) : `${b[0]} (${b[0]}–${b[b.length - 1]}, ${width} MHz)`, primary: b[0], channels: b, dfs: b.some(DFS5), note: b.some((c) => c >= 120 && c <= 128) && region !== 'us' ? 'weather radar band: 10-minute channel check before use' : undefined }))
      .filter((c) => dfs || !c.dfs)
  }
  // 6 GHz: blocks aligned to 1 + n × (width/5); primary on a preferred scanning channel (PSC) where one falls in the block.
  const all = [...allowed]
  const per = width / 20
  const out: Channel[] = []
  for (let i = 0; i + per <= all.length; i += per) {
    const b = all.slice(i, i + per)
    const psc = b.find((c) => (c - 5) % 16 === 0) ?? b[0]
    out.push({ label: `${psc}${width > 20 ? ` (${b[0]}–${b[b.length - 1]}, ${width} MHz)` : ''}`, primary: psc, channels: b, dfs: false, note: width === 20 && (psc - 5) % 16 !== 0 ? 'not a preferred scanning channel' : undefined })
  }
  return width === 20 ? out.filter((c) => !c.note).concat(out.filter((c) => c.note)) : out
}

// ── Sizing ──────────────────────────────────────────────────────────────────

export function radios(s: Spec): { band: Band; width: number; usable: number }[] {
  const r: { band: Band; width: number; usable: number }[] = []
  const boost = s.gen === 'wifi7' ? 1.15 : 1
  if (s.band24) r.push({ band: '2.4', width: 20, usable: USABLE['2.4'][20] })
  if (s.band5) r.push({ band: '5', width: s.width5, usable: Math.round((USABLE['5'][s.width5] ?? 0) * boost) })
  if (s.band6 && s.gen !== 'wifi6') r.push({ band: '6', width: s.width6, usable: Math.round((USABLE['6'][s.width6] ?? 0) * boost) })
  return r
}

export function sizing(s: Spec) {
  const area = s.floors * s.areaPerFloor
  const per = s.coverageM2 > 0 ? s.coverageM2 : ENV[s.env].m2
  const coverage = s.floors * Math.max(1, Math.ceil(s.areaPerFloor / per))
  const devices = s.users * s.devicesPerUser
  const active = Math.ceil((devices * s.concurrency) / 100)
  const demand = active * s.mbpsPerDevice
  const rs = radios(s)
  // 2.4 GHz is mostly left to older and IoT devices, so it counts for capacity at a third.
  const perAp = rs.reduce((t, r) => t + (r.band === '2.4' ? r.usable / 3 : r.band === '6' ? r.usable * Math.min(1, s.share6 / 100 + 0.25) : r.usable), 0)
  const capacity = perAp > 0 ? Math.ceil(demand / perAp) : 0
  const servingRadios = rs.filter((r) => r.band !== '2.4').length || 1
  const clients = Math.ceil(active / (s.clientsPerRadio * servingRadios))
  const total = Math.max(coverage, capacity, clients, 1)
  const perFloor = Math.ceil(total / Math.max(1, s.floors))
  const driver = total === capacity && capacity > coverage ? 'capacity' : total === clients && clients > coverage ? 'clients' : 'coverage'
  return { area, per, coverage, devices, active, demand, perAp: Math.round(perAp), capacity, clients, total: perFloor * s.floors, perFloor, driver }
}

// ── Channel assignment ──────────────────────────────────────────────────────

export type Ap = { name: string; floor: number; row: number; col: number; ch: Partial<Record<Band, Channel | null>> }

export function layout(perFloor: number, floors: number) {
  const cols = Math.ceil(Math.sqrt(perFloor))
  const rows = Math.ceil(perFloor / cols)
  const aps: { name: string; floor: number; row: number; col: number }[] = []
  for (let f = 0; f < floors; f++) for (let i = 0; i < perFloor; i++) aps.push({ name: `AP-${f + 1}-${String(i + 1).padStart(2, '0')}`, floor: f, row: Math.floor(i / cols), col: (Math.floor(i / cols) % 2 ? cols - 1 - (i % cols) : i % cols) })
  return { rows, cols, aps }
}

/** Neighbours that hear each other: adjacent in the grid on the same floor, or directly above or below. */
export function neighbours(aps: { floor: number; row: number; col: number }[]): number[][] {
  return aps.map((a, i) => aps.map((b, j) => ({ b, j })).filter(({ b, j }) => j !== i && ((a.floor === b.floor && Math.abs(a.row - b.row) <= 1 && Math.abs(a.col - b.col) <= 1) || (Math.abs(a.floor - b.floor) === 1 && a.row === b.row && a.col === b.col))).map(({ j }) => j))
}

/** Greedy colouring (most constrained first). Returns the channel index per AP and the number of neighbouring pairs on the same channel. */
export function assign(nb: number[][], n: number, enabled?: boolean[]): { idx: number[]; conflicts: number } {
  const idx = nb.map(() => -1)
  if (!n) return { idx, conflicts: 0 }
  const on = (i: number) => !enabled || enabled[i]
  const order = nb.map((_, i) => i).filter(on)
  while (order.length) {
    // Pick the AP whose neighbours already use the most distinct channels (DSATUR).
    order.sort((a, b) => new Set(nb[b].map((j) => idx[j]).filter((x) => x >= 0)).size - new Set(nb[a].map((j) => idx[j]).filter((x) => x >= 0)).size || nb[b].length - nb[a].length || a - b)
    const i = order.shift()!
    let best = 0
    let bestCost = Infinity
    for (let c = 0; c < n; c++) {
      const cost = nb[i].filter((j) => idx[j] === c).length
      if (cost < bestCost) { bestCost = cost; best = c }
    }
    idx[i] = best
  }
  let conflicts = 0
  nb.forEach((ns, i) => ns.forEach((j) => { if (j > i && idx[i] >= 0 && idx[i] === idx[j]) conflicts++ }))
  return { idx, conflicts }
}

export type Plan = { aps: Ap[]; rows: number; cols: number; channels: Record<Band, Channel[]>; conflicts: Record<Band, number>; off24: number }

export function channelPlan(s: Spec, perFloor: number): Plan {
  const { rows, cols, aps } = layout(perFloor, s.floors)
  const nb = neighbours(aps)
  const chans: Record<Band, Channel[]> = {
    '2.4': s.band24 ? plan(s.region, '2.4', 20, false) : [],
    '5': s.band5 ? plan(s.region, '5', s.width5, s.dfs) : [],
    '6': s.band6 && s.gen !== 'wifi6' ? plan(s.region, '6', s.width6, false) : [],
  }
  // With dense APs, switching some 2.4 GHz radios off reduces co-channel interference: keep about one in two.
  const dense = perFloor > 3
  const enabled24 = aps.map((a) => !dense || (a.row + a.col + a.floor) % 2 === 0)
  const results = {
    '2.4': assign(nb, chans['2.4'].length, enabled24),
    '5': assign(nb, chans['5'].length),
    '6': assign(nb, chans['6'].length),
  }
  const out: Ap[] = aps.map((a, i) => ({
    ...a,
    ch: {
      ...(s.band24 ? { '2.4': enabled24[i] ? chans['2.4'][results['2.4'].idx[i]] ?? null : null } : {}),
      ...(s.band5 ? { '5': chans['5'][results['5'].idx[i]] ?? null } : {}),
      ...(chans['6'].length ? { '6': chans['6'][results['6'].idx[i]] ?? null } : {}),
    },
  }))
  return { aps: out, rows, cols, channels: chans, conflicts: { '2.4': results['2.4'].conflicts, '5': results['5'].conflicts, '6': results['6'].conflicts }, off24: s.band24 ? enabled24.filter((x) => !x).length : 0 }
}

// ── Checks ──────────────────────────────────────────────────────────────────

export type Finding = { level: 'error' | 'warn' | 'info'; msg: string }
export function checks(s: Spec, p: Plan, z: ReturnType<typeof sizing>): Finding[] {
  const f: Finding[] = []
  if (!s.band24 && !s.band5 && !s.band6) f.push({ level: 'error', msg: 'Turn on at least one band.' })
  if (s.band6 && s.gen === 'wifi6') f.push({ level: 'error', msg: 'Wi-Fi 6 access points don’t have a 6 GHz radio: choose Wi-Fi 6E or Wi-Fi 7.' })
  if (s.width6 === 320 && s.gen !== 'wifi7') f.push({ level: 'error', msg: '320 MHz channels need Wi-Fi 7.' })
  if (s.band6 && s.width6 === 320 && s.region !== 'us') f.push({ level: 'warn', msg: 'The UK and EU have only 500 MHz at 6 GHz: a single 320 MHz channel, so every AP shares it.' })
  if (s.band5 && s.width5 >= 80 && p.channels['5'].length < 4 && z.perFloor > 1) f.push({ level: 'warn', msg: `Only ${p.channels['5'].length} non-overlapping ${s.width5} MHz channels${s.dfs ? '' : ' without DFS'}: neighbouring APs will share channels. Use 40 MHz (or 20 MHz in dense spaces), or allow DFS.` })
  if (s.band5 && !s.dfs) f.push({ level: 'info', msg: `Without DFS channels you have ${p.channels['5'].length} channel${p.channels['5'].length === 1 ? '' : 's'} at ${s.width5} MHz. DFS adds many more, but radar detection can force an AP to change channel (and wait up to 10 minutes on weather radar channels in the UK and EU).` })
  if (s.band5 && s.width5 === 160) f.push({ level: 'warn', msg: '160 MHz at 5 GHz is only practical for a handful of APs; it uses most of the band.' })
  for (const b of ['5', '6'] as Band[]) if (p.conflicts[b] > 0) f.push({ level: 'warn', msg: `${b} GHz: ${p.conflicts[b]} pair${p.conflicts[b] > 1 ? 's' : ''} of neighbouring APs share a channel. Narrow the channel width or reduce transmit power so cells overlap less.` })
  if (p.conflicts['2.4'] > 0) f.push({ level: 'info', msg: `2.4 GHz: ${p.conflicts['2.4']} neighbouring pair${p.conflicts['2.4'] > 1 ? 's' : ''} share a channel even with some radios off. That’s normal with three channels; keep 2.4 GHz power low.` })
  if (p.off24 > 0) f.push({ level: 'info', msg: `${p.off24} of ${p.aps.length} 2.4 GHz radios are off (or set as monitors): APs are closer together than 2.4 GHz needs, and fewer radios on 3 channels means less interference.` })
  if (s.band6) f.push({ level: 'info', msg: '6 GHz requires WPA3 (or OWE for open networks). Use the same SSID across bands with WPA3/WPA2 transition on 2.4 and 5 GHz, or a separate WPA3-only SSID.' })
  if (s.band6 && s.share6 < 30) f.push({ level: 'info', msg: `Only ${s.share6}% of clients support 6 GHz, so 5 GHz still carries most traffic.` })
  if (!s.band24) f.push({ level: 'info', msg: 'No 2.4 GHz: many IoT devices, printers and older scanners only support 2.4 GHz.' })
  if (z.active / Math.max(1, z.total) > s.clientsPerRadio * 2) f.push({ level: 'warn', msg: 'More than your client limit per AP: add APs or radios.' })
  if (s.concurrency > 100 || s.concurrency < 1) f.push({ level: 'error', msg: 'Concurrency must be between 1% and 100%.' })
  if (z.driver === 'capacity') f.push({ level: 'info', msg: `Capacity drives the AP count: ${z.demand.toLocaleString('en-GB')} Mbps of peak demand needs ${z.capacity} APs, more than the ${z.coverage} needed for coverage.` })
  if (z.driver === 'clients') f.push({ level: 'info', msg: `Client numbers drive the AP count: ${z.active} active devices at ${s.clientsPerRadio} per radio.` })
  return f
}

const csvCell = (v: string) => (/[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)
export function toCsv(p: Plan): string {
  const rows = [['AP', 'Floor', 'Grid row', 'Grid column', '2.4 GHz channel', '5 GHz channel', '5 GHz DFS', '6 GHz channel']]
  for (const a of p.aps) rows.push([a.name, String(a.floor + 1), String(a.row + 1), String(a.col + 1), a.ch['2.4'] === undefined ? '' : a.ch['2.4']?.label ?? 'off', a.ch['5']?.label ?? '', a.ch['5']?.dfs ? 'Yes' : '', a.ch['6']?.label ?? ''])
  return rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n'
}

export function toMarkdown(s: Spec, z: ReturnType<typeof sizing>, p: Plan): string {
  const out = ['# Wi-Fi plan', '', `- ${REGION_LABEL[s.region]}, ${GEN_LABEL[s.gen]}`, `- ${s.floors} floor${s.floors > 1 ? 's' : ''} × ${s.areaPerFloor.toLocaleString('en-GB')} m² (${ENV[s.env].label.toLowerCase()})`, `- ${z.devices.toLocaleString('en-GB')} devices, ${z.active.toLocaleString('en-GB')} active at peak, ${z.demand.toLocaleString('en-GB')} Mbps peak demand`, `- **${z.total} access points** (${z.perFloor} per floor), driven by ${z.driver}: coverage ${z.coverage}, capacity ${z.capacity}, client count ${z.clients}`, '']
  for (const b of ['2.4', '5', '6'] as Band[]) if (p.channels[b].length) out.push(`**${b} GHz channels:** ${p.channels[b].map((c) => c.label + (c.dfs ? ' (DFS)' : '')).join(', ')}`, '')
  out.push('| AP | Floor | 2.4 GHz | 5 GHz | 6 GHz |', '| --- | --- | --- | --- | --- |')
  for (const a of p.aps) out.push(`| ${a.name} | ${a.floor + 1} | ${a.ch['2.4'] === undefined ? '–' : a.ch['2.4']?.label ?? 'off'} | ${a.ch['5']?.label ?? '–'} | ${a.ch['6']?.label ?? '–'} |`)
  out.push('', 'Estimates only: confirm with a predictive design and an on-site survey. Channel positions assume a regular grid of APs.')
  return out.join('\n') + '\n'
}
