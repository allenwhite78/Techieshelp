/**
 * VMware exit calculator: multi-year cost of staying on VMware (VCF/VVF subscription) versus
 * Hyper-V, Proxmox VE or public cloud. All money is USD internally; the UI converts.
 */

export const LAST_CHECKED = 'December 2026'

export const SOURCES = [
  { label: 'Counting cores for VCF and vSphere Foundation: the 16-core minimum per CPU (Broadcom)', url: 'https://knowledge.broadcom.com/external/article?articleNumber=313548' },
  { label: 'vSphere Foundation product document, June 2026: 16 cores per processor (Broadcom)', url: 'https://ftpdocs.broadcom.com/cadocs/0/VVF_SPD_June2026.pdf' },
  { label: 'Windows Server 2025 pricing (Microsoft)', url: 'https://www.microsoft.com/en-us/windows-server/pricing' },
  { label: 'Proxmox VE subscription pricing (Proxmox)', url: 'https://www.proxmox.com/en/products/proxmox-virtual-environment/pricing' },
]

/** List prices, USD per core per year (Broadcom doesn't publish a public price list; these are 2026 benchmarks). */
export const VMWARE_LIST = { vcf: 350, vvf: 135 } as const
/** Windows Server 2025 Datacenter, suggested MSRP per 16 cores (perpetual). */
export const WS_DATACENTER_16 = 6771
/** Proxmox VE subscriptions, EUR per CPU socket per year. */
export const PROXMOX_EUR = { community: 120, basic: 370, standard: 550, premium: 1100 } as const

export type Inputs = {
  years: number
  hosts: number
  cpusPerHost: number
  coresPerCpu: number
  vms: number
  vcpus: number
  storageTb: number
  // VMware
  bundle: 'vcf' | 'vvf'
  vmwarePrice: number // USD per core per year (0 = list price for the bundle)
  vmwareDiscount: number // %
  /** The 72-core minimum order a distributor announced for April 2025; reported withdrawn within days, so off by default. */
  min72: boolean
  // Hyper-V
  windowsOwned: boolean // Windows Server Datacenter already licensed on every host (for Windows guests)
  saPct: number // Software Assurance, % of licence per year
  // Proxmox
  proxmoxTier: keyof typeof PROXMOX_EUR
  eurToUsd: number
  // Cloud
  cloudVcpuMonth: number // USD per vCPU per month (incl. memory), after any reservations
  cloudStorageTbMonth: number
  rightsizePct: number // % of vCPUs you expect to cut when moving
  // Shared
  migrateHoursPerVm: number
  hourlyRate: number
  trainingPerOption: number // one-off, USD, for a new platform
  hostRefresh: number // USD per host
  refreshYears: number
  dcPerHostYear: number // power, cooling, space, support, USD per host per year
}

export const DEFAULTS: Inputs = {
  years: 3, hosts: 6, cpusPerHost: 2, coresPerCpu: 16, vms: 250, vcpus: 700, storageTb: 60,
  bundle: 'vvf', vmwarePrice: 0, vmwareDiscount: 0, min72: false,
  windowsOwned: true, saPct: 25,
  proxmoxTier: 'standard', eurToUsd: 1.0856,
  cloudVcpuMonth: 20, cloudStorageTbMonth: 90, rightsizePct: 25,
  migrateHoursPerVm: 3, hourlyRate: 90, trainingPerOption: 15000,
  hostRefresh: 18000, refreshYears: 5, dcPerHostYear: 2500,
}

export type Line = { label: string; amount: number }
export type Option = { key: 'vmware' | 'hyperv' | 'proxmox' | 'cloud'; name: string; lines: Line[]; total: number; perYear: number; oneOff: number; notes: string[] }

const n = (v: number, lo = 0, hi = 1e9) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : lo))

export function vmwareCores(i: Inputs): { physical: number; billable: number; reason: string } {
  const hosts = n(i.hosts, 0, 10000), cpus = n(i.cpusPerHost, 1, 8), cores = n(i.coresPerCpu, 1, 256)
  const physical = hosts * cpus * cores
  const perCpu = hosts * cpus * Math.max(16, cores)
  const billable = i.min72 && perCpu > 0 ? Math.max(72, perCpu) : perCpu
  const reason = billable > perCpu ? '72-core minimum order' : perCpu > physical ? '16-core minimum per CPU' : ''
  return { physical, billable, reason }
}

export function windowsCoresPerHost(i: Inputs): number {
  // Windows Server: every physical core, at least 8 per CPU and 16 per server
  return Math.max(16, n(i.cpusPerHost, 1, 8) * Math.max(8, n(i.coresPerCpu, 1, 256)))
}

export function calculate(i: Inputs): Option[] {
  const years = n(i.years, 1, 10)
  const hosts = n(i.hosts, 0, 10000)
  const migration = n(i.vms, 0, 1e6) * n(i.migrateHoursPerVm, 0, 100) * n(i.hourlyRate, 0, 5000)
  const training = n(i.trainingPerOption, 0, 1e7)
  const hardware = hosts * (n(i.hostRefresh, 0, 1e7) / Math.max(1, n(i.refreshYears, 1, 20))) * years
  const dc = hosts * n(i.dcPerHostYear, 0, 1e6) * years
  const onPremShared: Line[] = [
    { label: `Hardware refresh (${hosts} hosts, every ${i.refreshYears} years)`, amount: hardware },
    { label: 'Datacentre: power, cooling, space, hardware support', amount: dc },
  ]

  // Stay on VMware
  const cores = vmwareCores(i)
  const list = VMWARE_LIST[i.bundle]
  const perCore = (i.vmwarePrice > 0 ? i.vmwarePrice : list) * (1 - n(i.vmwareDiscount, 0, 95) / 100)
  const vmware: Line[] = [{ label: `${i.bundle.toUpperCase()} subscription: ${cores.billable} cores × ${perCore.toFixed(0)}/core × ${years} yr`, amount: cores.billable * perCore * years }, ...onPremShared]

  // Hyper-V (Windows Server Datacenter)
  const wsCores = windowsCoresPerHost(i) * hosts
  const wsLicence = (wsCores / 16) * WS_DATACENTER_16
  const hyperv: Line[] = [
    { label: i.windowsOwned ? 'Windows Server Datacenter: already licensed for your Windows VMs' : `Windows Server Datacenter: ${wsCores} cores`, amount: i.windowsOwned ? 0 : wsLicence },
    { label: `Software Assurance (${i.saPct}% a year)`, amount: i.windowsOwned ? 0 : wsLicence * (n(i.saPct, 0, 100) / 100) * years },
    { label: `Migration: ${i.vms} VMs × ${i.migrateHoursPerVm} h`, amount: migration },
    { label: 'Training and new tooling', amount: training },
    ...onPremShared,
  ]

  // Proxmox VE
  const sockets = hosts * n(i.cpusPerHost, 1, 8)
  const pxPerSocketUsd = PROXMOX_EUR[i.proxmoxTier] * n(i.eurToUsd, 0.1, 10)
  const proxmox: Line[] = [
    { label: `Proxmox VE ${i.proxmoxTier} subscription: ${sockets} sockets × ${years} yr`, amount: sockets * pxPerSocketUsd * years },
    { label: `Migration: ${i.vms} VMs × ${i.migrateHoursPerVm} h`, amount: migration },
    { label: 'Training and new tooling', amount: training },
    ...onPremShared,
  ]

  // Public cloud
  const cloudVcpus = n(i.vcpus, 0, 1e6) * (1 - n(i.rightsizePct, 0, 90) / 100)
  const cloud: Line[] = [
    { label: `Compute: ${Math.round(cloudVcpus)} vCPUs after right-sizing × ${years * 12} months`, amount: cloudVcpus * n(i.cloudVcpuMonth, 0, 1000) * 12 * years },
    { label: `Storage: ${i.storageTb} TB`, amount: n(i.storageTb, 0, 1e6) * n(i.cloudStorageTbMonth, 0, 10000) * 12 * years },
    { label: `Migration: ${i.vms} VMs × ${i.migrateHoursPerVm} h`, amount: migration },
    { label: 'Training and new tooling', amount: training },
  ]

  const build = (key: Option['key'], name: string, lines: Line[], notes: string[]): Option => {
    const total = lines.reduce((s, l) => s + l.amount, 0)
    const oneOff = lines.filter((l) => /^Migration|^Training|Windows Server Datacenter: \d/.test(l.label)).reduce((s, l) => s + l.amount, 0)
    return { key, name, lines, total, perYear: (total - oneOff) / years, oneOff, notes }
  }
  return [
    build('vmware', `Stay on VMware (${i.bundle.toUpperCase()})`, vmware, [
      'No migration effort or retraining',
      cores.reason ? `Billed for ${cores.billable} cores, though you have ${cores.physical} (${cores.reason})` : 'Billed on every physical core',
      'Price set by Broadcom at each renewal',
    ]),
    build('hyperv', 'Hyper-V (Windows Server)', hyperv, [
      'Unlimited Windows VMs per Datacenter-licensed host',
      'Management: Windows Admin Center (free) or System Center (extra cost)',
      'Most backup vendors support it',
    ]),
    build('proxmox', 'Proxmox VE', proxmox, [
      'Open source; subscription buys support and the enterprise repository',
      'Priced per CPU socket, not per core',
      'Windows VMs still need Windows Server licences',
    ]),
    build('cloud', 'Public cloud (IaaS)', cloud, [
      'No hardware refresh or datacentre costs',
      'Rate assumes reservations or savings plans for steady VMs',
      'Excludes egress, backup and networking; Azure Hybrid Benefit can cut Windows costs',
    ]),
  ]
}

export function cheapest(options: Option[]): Option {
  return options.reduce((a, b) => (b.total < a.total ? b : a))
}
