/**
 * From users to requests per second to instances. Concurrency uses Little's law (in flight = arrival rate × time in system).
 */

export type Inputs = {
  users: number // total users
  activePct: number // share active in the busiest hour
  actionsPerHour: number // page views or API calls per active user per hour
  requestsPerAction: number // back-end requests per action (API calls, assets you serve)
  peakFactor: number // busiest minute vs busiest-hour average
  latencyMs: number // average time to serve a request
  cpuMsPerRequest: number // CPU time per request (from profiling or load tests)
  vcpuPerInstance: number
  targetCpu: number // % CPU to run at
  azs: number // spread across availability zones
  nPlus: number // spare instances to survive failures
  kbPerResponse: number
}

export const DEFAULTS: Inputs = {
  users: 20000, activePct: 25, actionsPerHour: 60, requestsPerAction: 3, peakFactor: 2, latencyMs: 120,
  cpuMsPerRequest: 25, vcpuPerInstance: 2, targetCpu: 60, azs: 2, nPlus: 1, kbPerResponse: 40,
}

export type Result = {
  activeUsers: number; avgRps: number; peakRps: number; concurrency: number
  rpsPerInstance: number; instancesForLoad: number; instances: number; perAz: number
  utilisationAtPeak: number; afterLoss: number; bandwidthMbps: number; warnings: string[]
}

export function calculate(i: Inputs): Result {
  const activeUsers = i.users * (i.activePct / 100)
  const avgRps = (activeUsers * i.actionsPerHour * i.requestsPerAction) / 3600
  const peakRps = avgRps * Math.max(1, i.peakFactor)
  const concurrency = peakRps * (i.latencyMs / 1000)
  // Each vCPU gives 1000 ms of CPU per second; run it at the target utilisation.
  const rpsPerInstance = i.cpuMsPerRequest > 0 ? (i.vcpuPerInstance * 1000 * (i.targetCpu / 100)) / i.cpuMsPerRequest : 0
  const instancesForLoad = rpsPerInstance > 0 ? Math.max(1, Math.ceil(peakRps / rpsPerInstance)) : 0
  const azs = Math.max(1, Math.round(i.azs))
  // Add spares, then round up so every zone has the same number.
  let instances = instancesForLoad + Math.max(0, i.nPlus)
  instances = Math.ceil(instances / azs) * azs
  const perAz = instances / azs
  const capacity = instances * rpsPerInstance
  const utilisationAtPeak = capacity ? (peakRps / capacity) * (i.targetCpu) : 0
  // If a whole zone fails, the rest carry the peak.
  const afterLoss = azs > 1 && rpsPerInstance ? (peakRps / ((instances - perAz) * rpsPerInstance)) * i.targetCpu : NaN
  const warnings: string[] = []
  if (azs > 1 && afterLoss > 90) warnings.push(`If a zone fails, the remaining instances run at ${Math.round(afterLoss)}% CPU at peak. Add instances or zones.`)
  if (azs === 1) warnings.push('A single zone or data centre is a single point of failure.')
  if (i.targetCpu > 80) warnings.push('Running above 80% CPU leaves little room for spikes and slows responses.')
  if (concurrency > instances * i.vcpuPerInstance * 50) warnings.push('Very high concurrency per instance: check connection and thread pool limits as well as CPU.')
  return {
    activeUsers, avgRps, peakRps, concurrency, rpsPerInstance, instancesForLoad, instances, perAz, utilisationAtPeak, afterLoss,
    bandwidthMbps: (peakRps * i.kbPerResponse * 8) / 1000, warnings,
  }
}

/** Autoscaling settings that match the plan. */
export function scaling(i: Inputs, r: Result): string {
  const min = Math.max(i.azs, Math.ceil((r.instancesForLoad / i.peakFactor + i.nPlus) / i.azs) * i.azs)
  return [
    `# Minimum covers normal load plus spares; maximum covers the peak with headroom.`,
    `min instances: ${min}`,
    `max instances: ${Math.ceil(r.instances * 1.5 / i.azs) * i.azs}`,
    `scale-out target: average CPU ${i.targetCpu}%`,
    '',
    '# Kubernetes HorizontalPodAutoscaler',
    `minReplicas: ${min}`,
    `maxReplicas: ${Math.ceil(r.instances * 1.5)}`,
    `averageUtilization: ${i.targetCpu}`,
    '',
    '# Azure: az vmss update / az monitor autoscale create --min-count ' + min + ' --max-count ' + Math.ceil(r.instances * 1.5) + ' --count ' + min,
    '# AWS: aws autoscaling update-auto-scaling-group --min-size ' + min + ' --max-size ' + Math.ceil(r.instances * 1.5) + ' (target tracking on ASGAverageCPUUtilization ' + i.targetCpu + ')',
  ].join('\n')
}
