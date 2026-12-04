/** Host sizing for a VM estate: CPU and RAM bound, headroom, N+x, licensing cores. */

export type Inputs = {
  vms: number; vcpus: number; ramGB: number; storageTB: number
  cpuUtil: number // average peak CPU % across VMs (right-sizing)
  ramUtil: number // % of allocated RAM actually used
  rightsize: boolean
  sockets: number; coresPerSocket: number; hostRamGB: number
  ratio: number // vCPU : physical core
  ramOvercommit: number // 1 = none
  headroom: number // % kept free
  spares: number // N+x
  hostStorageTB: number // usable per host for HCI (0 = external storage)
}

export const DEFAULTS: Inputs = { vms: 180, vcpus: 640, ramGB: 2400, storageTB: 60, cpuUtil: 35, ramUtil: 70, rightsize: true, sockets: 2, coresPerSocket: 32, hostRamGB: 1024, ratio: 4, ramOvercommit: 1, headroom: 20, spares: 1, hostStorageTB: 0 }

export type Result = { vcpus: number; ramGB: number; byCpu: number; byRam: number; byStorage: number; hosts: number; total: number; bound: 'CPU' | 'RAM' | 'storage'; physCores: number; windowsCores: number; vmwareCores: number; cpuUsePct: number; ramUsePct: number; vmsPerHost: number }

const n = (v: number, lo = 0, hi = 1e9) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : lo))

export function size(i: Inputs): Result {
  // Right-sizing: target 70% peak CPU and 85% RAM use per VM, never cutting below a quarter
  const cpuFactor = i.rightsize ? Math.min(1, Math.max(0.25, n(i.cpuUtil, 1, 100) / 70)) : 1
  const ramFactor = i.rightsize ? Math.min(1, Math.max(0.25, n(i.ramUtil, 1, 100) / 85)) : 1
  const vcpus = Math.ceil(n(i.vcpus) * cpuFactor)
  const ramGB = Math.ceil(n(i.ramGB) * ramFactor)
  const usable = 1 - n(i.headroom, 0, 90) / 100
  const coresPerHost = n(i.sockets, 1, 8) * n(i.coresPerSocket, 1, 256)
  const vcpuPerHost = coresPerHost * n(i.ratio, 0.5, 20) * usable
  const ramPerHost = n(i.hostRamGB, 1, 1e6) * n(i.ramOvercommit, 1, 3) * usable * 0.95 // ~5% for the hypervisor
  const byCpu = Math.ceil(vcpus / vcpuPerHost)
  const byRam = Math.ceil(ramGB / ramPerHost)
  const byStorage = i.hostStorageTB > 0 ? Math.ceil(n(i.storageTB) / (i.hostStorageTB * usable)) : 0
  const hosts = Math.max(1, byCpu, byRam, byStorage)
  const total = hosts + Math.floor(n(i.spares, 0, 10))
  const bound = hosts === byStorage && byStorage > Math.max(byCpu, byRam) ? 'storage' : byRam > byCpu ? 'RAM' : 'CPU'
  const sockets = n(i.sockets, 1, 8), cps = n(i.coresPerSocket, 1, 256)
  return {
    vcpus, ramGB, byCpu, byRam, byStorage, hosts, total, bound,
    physCores: total * coresPerHost,
    windowsCores: total * Math.max(16, sockets * Math.max(8, cps)),
    vmwareCores: total * sockets * Math.max(16, cps),
    cpuUsePct: (vcpus / (total * coresPerHost * n(i.ratio, 0.5, 20))) * 100,
    ramUsePct: (ramGB / (total * n(i.hostRamGB, 1, 1e6) * n(i.ramOvercommit, 1, 3))) * 100,
    vmsPerHost: n(i.vms) / hosts,
  }
}
