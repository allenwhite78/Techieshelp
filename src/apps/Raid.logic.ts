/** RAID / ZFS capacity, fault tolerance, relative performance and rebuild risk. */

export type Level = 'raid0' | 'raid1' | 'raid5' | 'raid6' | 'raid10' | 'raid50' | 'raid60' | 'raidz1' | 'raidz2' | 'raidz3' | 'mirror3'
export type LevelInfo = { key: Level; name: string; min: number; parity: (n: number, groups: number) => number; tolerance: (n: number, groups: number) => string; read: (n: number, groups: number) => number; write: (n: number) => number; note: string; needsGroups?: boolean; even?: boolean }

export const LEVELS: LevelInfo[] = [
  { key: 'raid0', name: 'RAID 0 (stripe)', min: 2, parity: () => 0, tolerance: () => '0 drives: any failure loses everything', read: (n) => n, write: (n) => n, note: 'Speed only. Never for data you care about.' },
  { key: 'raid1', name: 'RAID 1 (mirror)', min: 2, parity: (n) => n - 1, tolerance: (n) => `${n - 1} drive${n - 1 === 1 ? '' : 's'}`, read: (n) => n, write: () => 1, note: 'Simple and safe; half the space (or less).' },
  { key: 'raid5', name: 'RAID 5 (single parity)', min: 3, parity: () => 1, tolerance: () => '1 drive', read: (n) => n - 1, write: (n) => n / 4, note: 'Risky with large drives: a second error during rebuild loses the array.' },
  { key: 'raid6', name: 'RAID 6 (double parity)', min: 4, parity: () => 2, tolerance: () => 'Any 2 drives', read: (n) => n - 2, write: (n) => n / 6, note: 'The safe parity choice for large HDDs.' },
  { key: 'raid10', name: 'RAID 10 (striped mirrors)', min: 4, even: true, parity: (n) => n / 2, tolerance: () => '1 drive guaranteed; up to 1 per mirror pair', read: (n) => n, write: (n) => n / 2, note: 'Best for databases and VMs: fast writes, quick rebuilds.' },
  { key: 'raid50', name: 'RAID 50', min: 6, needsGroups: true, parity: (_n, g) => g, tolerance: (_n, g) => `1 guaranteed; up to ${g} (one per group)`, read: (n, g) => n - g, write: (n) => n / 4, note: 'Several RAID 5 groups striped together.' },
  { key: 'raid60', name: 'RAID 60', min: 8, needsGroups: true, parity: (_n, g) => 2 * g, tolerance: (_n, g) => `2 guaranteed; up to ${2 * g} (two per group)`, read: (n, g) => n - 2 * g, write: (n) => n / 6, note: 'Several RAID 6 groups striped together.' },
  { key: 'raidz1', name: 'ZFS RAID-Z1', min: 2, parity: () => 1, tolerance: () => '1 drive', read: (n) => n - 1, write: () => 1, note: 'Like RAID 5 but with checksums and no write hole. Random IOPS ≈ one drive per vdev.' },
  { key: 'raidz2', name: 'ZFS RAID-Z2', min: 3, parity: () => 2, tolerance: () => 'Any 2 drives', read: (n) => n - 2, write: () => 1, note: 'The common ZFS choice for bulk storage.' },
  { key: 'raidz3', name: 'ZFS RAID-Z3', min: 4, parity: () => 3, tolerance: () => 'Any 3 drives', read: (n) => n - 3, write: () => 1, note: 'For very wide vdevs or very large drives.' },
  { key: 'mirror3', name: 'ZFS 3-way mirrors', min: 3, parity: (n) => (n * 2) / 3, tolerance: () => '2 guaranteed; up to 2 per mirror', read: (n) => n, write: (n) => n / 3, note: 'Maximum safety and IOPS; a third of the space.' },
]

export type Result = { usableTB: number; usableTiB: number; efficiency: number; tolerance: string; read: number; write: number; error?: string }

export function calc(levelKey: Level, drives: number, sizeTB: number, groups = 2): Result {
  const L = LEVELS.find((l) => l.key === levelKey)!
  const n = Math.floor(drives), g = Math.max(2, Math.floor(groups))
  const blank = { usableTB: 0, usableTiB: 0, efficiency: 0, tolerance: '', read: 0, write: 0 }
  if (n < L.min) return { ...blank, error: `${L.name} needs at least ${L.min} drives` }
  if (L.even && n % 2) return { ...blank, error: `${L.name} needs an even number of drives` }
  if (L.key === 'mirror3' && n % 3) return { ...blank, error: '3-way mirrors need a multiple of 3 drives' }
  if (L.needsGroups && (n % g || n / g < (L.key === 'raid50' ? 3 : 4))) return { ...blank, error: `${n} drives don’t split into ${g} equal groups of ${L.key === 'raid50' ? 3 : 4}+` }
  const dataDrives = n - L.parity(n, g)
  const usableTB = dataDrives * sizeTB
  return { usableTB, usableTiB: (usableTB * 1e12) / 2 ** 40, efficiency: dataDrives / n, tolerance: L.tolerance(n, g), read: L.read(n, g), write: L.write(n) }
}

/** Probability of hitting at least one unrecoverable read error while reading `tb` terabytes. */
export function ureRisk(readTB: number, urePerBits: number): number {
  const bits = readTB * 1e12 * 8
  return 1 - Math.exp(-bits / urePerBits)
}

/** Data that has to be read to rebuild one failed drive. */
export function rebuildReadTB(levelKey: Level, drives: number, sizeTB: number, groups = 2): number {
  if (levelKey === 'raid1' || levelKey === 'raid10' || levelKey === 'mirror3') return sizeTB
  if (levelKey === 'raid50' || levelKey === 'raid60') return (drives / Math.max(2, groups) - 1) * sizeTB
  if (levelKey === 'raid0') return 0
  return (drives - 1) * sizeTB
}

/** Survives a single URE during rebuild? (single-parity arrays can't, unless using ZFS which reports the bad file). */
export const parityLeftAfterOneFailure = (k: Level, drives = 2) => ({ raid0: -1, raid1: Math.max(0, drives - 2), raid5: 0, raid6: 1, raid10: 0, raid50: 0, raid60: 1, raidz1: 0, raidz2: 1, raidz3: 2, mirror3: 1 }[k])
