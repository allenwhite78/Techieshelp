/**
 * IOPS, throughput and block size; RAID write penalty and disk counts; cloud disk options.
 * Throughput (MB/s) = IOPS × block size. Back-end IOPS = reads + writes × RAID write penalty.
 */

export const RAID: Record<string, { label: string; penalty: number; minDisks: number; usable: (n: number) => number }> = {
  raid0: { label: 'RAID 0', penalty: 1, minDisks: 1, usable: (n) => n },
  raid1: { label: 'RAID 1 / 10', penalty: 2, minDisks: 2, usable: (n) => n / 2 },
  raid5: { label: 'RAID 5', penalty: 4, minDisks: 3, usable: (n) => n - 1 },
  raid6: { label: 'RAID 6', penalty: 6, minDisks: 4, usable: (n) => n - 2 },
}

/** Typical random IOPS per drive. Real figures vary by model, queue depth and block size. */
export const DISKS: Record<string, { label: string; iops: number; mbps: number }> = {
  hdd72: { label: '7,200 rpm HDD', iops: 80, mbps: 200 },
  hdd10: { label: '10,000 rpm HDD', iops: 140, mbps: 220 },
  hdd15: { label: '15,000 rpm HDD', iops: 180, mbps: 250 },
  sata: { label: 'SATA SSD', iops: 50000, mbps: 530 },
  nvme: { label: 'NVMe SSD (data-centre)', iops: 200000, mbps: 3000 },
}

export type Inputs = { iops: number; blockKb: number; readPct: number; raid: string; disk: string; capacityTb: number; diskTb: number }

export type Result = {
  mbps: number
  frontRead: number; frontWrite: number; backend: number
  disksForIops: number; disksForCapacity: number; disks: number
  usableTb: number; arrayIops: number; arrayMbps: number
  bottleneck: 'iops' | 'capacity'
}

export function calculate(i: Inputs): Result {
  const r = RAID[i.raid] ?? RAID.raid5
  const d = DISKS[i.disk] ?? DISKS.sata
  const mbps = (i.iops * i.blockKb) / 1024
  const frontRead = i.iops * (i.readPct / 100)
  const frontWrite = i.iops - frontRead
  const backend = frontRead + frontWrite * r.penalty
  const disksForIops = Math.max(r.minDisks, Math.ceil(backend / d.iops))
  let disksForCapacity = r.minDisks
  if (i.diskTb > 0) while (r.usable(disksForCapacity) * i.diskTb < i.capacityTb && disksForCapacity < 1000) disksForCapacity++
  let disks = Math.max(disksForIops, disksForCapacity)
  if (i.raid === 'raid1' && disks % 2) disks++
  // What the array can deliver at this read/write mix
  const arrayIops = (disks * d.iops) / (i.readPct / 100 + (1 - i.readPct / 100) * r.penalty)
  return {
    mbps, frontRead, frontWrite, backend, disksForIops, disksForCapacity, disks, usableTb: r.usable(disks) * i.diskTb,
    arrayIops, arrayMbps: Math.min((arrayIops * i.blockKb) / 1024, disks * d.mbps), bottleneck: disksForIops >= disksForCapacity ? 'iops' : 'capacity',
  }
}

/** Cloud disks that meet the IOPS and throughput (MB/s). Figures from vendor documentation; check current limits and regional pricing. */
export type CloudDisk = { cloud: 'Azure' | 'AWS' | 'GCP'; name: string; iops: string; mbps: string; fits: boolean; note: string }

const AZURE_PREMIUM: [string, number, number, number][] = [ // name, size GiB, IOPS, MB/s
  ['P10', 128, 500, 100], ['P15', 256, 1100, 125], ['P20', 512, 2300, 150], ['P30', 1024, 5000, 200], ['P40', 2048, 7500, 250], ['P50', 4096, 7500, 250],
  ['P60', 8192, 16000, 500], ['P70', 16384, 18000, 750], ['P80', 32767, 20000, 900],
]

export function cloudOptions(iops: number, mbps: number): CloudDisk[] {
  const out: CloudDisk[] = []
  const p = AZURE_PREMIUM.find(([, , io, mb]) => io >= iops && mb >= mbps)
  out.push(p
    ? { cloud: 'Azure', name: `Premium SSD ${p[0]} (${p[1]} GiB)`, iops: p[2].toLocaleString(), mbps: String(p[3]), fits: true, note: 'Performance is tied to disk size. Bursting can add short-term IOPS on P20 and smaller.' }
    : { cloud: 'Azure', name: 'Premium SSD', iops: 'up to 20,000', mbps: 'up to 900', fits: false, note: 'Too much for one Premium SSD: stripe several disks, or use Premium SSD v2 or Ultra Disk.' })
  const v2 = iops <= 80000 && mbps <= 1200
  out.push({ cloud: 'Azure', name: 'Premium SSD v2', iops: `${Math.max(3000, Math.ceil(iops)).toLocaleString()} (3,000 free)`, mbps: `${Math.max(125, Math.ceil(mbps))} (125 free)`, fits: v2, note: v2 ? 'IOPS and throughput set independently of size. Not supported as an OS disk.' : 'Above v2 limits: use Ultra Disk.' })
  const gp3 = iops <= 80000 && mbps <= 2000
  out.push({ cloud: 'AWS', name: 'EBS gp3', iops: `${Math.max(3000, Math.ceil(iops)).toLocaleString()} (3,000 included)`, mbps: `${Math.max(125, Math.ceil(mbps))} (125 included)`, fits: gp3, note: gp3 ? 'Up to 500 IOPS per GiB and 80,000 IOPS / 2,000 MiB/s per volume. The instance’s EBS bandwidth must keep up too.' : 'Above gp3 limits: use io2 Block Express or stripe volumes.' })
  out.push({ cloud: 'GCP', name: 'Hyperdisk Balanced', iops: Math.max(3000, Math.ceil(iops)).toLocaleString(), mbps: String(Math.max(140, Math.ceil(mbps))), fits: true, note: 'IOPS and throughput provisioned separately; limits depend on the machine type. Check current maximums.' })
  return out
}

export const fmt = (n: number, d = 0) => (Number.isFinite(n) ? n.toLocaleString('en-GB', { maximumFractionDigits: d }) : '—')
