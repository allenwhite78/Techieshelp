/** Spot / preemptible VM savings against interruption risk, with a suitability rating per workload. Pure functions. */

export type Kind = 'batch' | 'ci' | 'stateless-web' | 'dev' | 'containers' | 'stateful' | 'database' | 'single-instance'
export type Workload = { name: string; kind: Kind; instances: number; hourly: number; hours: number; checkpoint: boolean }
export type Inputs = { workloads: Workload[]; discount: number; interruptionsPerMonth: number; reworkHours: number; currency: string }

export const KINDS: Record<Kind, { label: string; base: number; why: string }> = {
  batch: { label: 'Batch / data processing', base: 3, why: 'Jobs can be retried or resumed and deadlines are usually flexible.' },
  ci: { label: 'CI/CD build agents', base: 3, why: 'A lost build just reruns.' },
  'stateless-web': { label: 'Stateless web tier behind a load balancer', base: 2, why: 'Other instances take the traffic; mix spot with on-demand capacity.' },
  dev: { label: 'Dev and test', base: 3, why: 'Interruptions are an inconvenience, not an outage.' },
  containers: { label: 'Container / Kubernetes node pool', base: 2, why: 'The scheduler moves pods; keep system pods on on-demand nodes.' },
  stateful: { label: 'Stateful service', base: 1, why: 'Losing a node means losing in-memory state or a quorum member.' },
  database: { label: 'Database server', base: 0, why: 'An interruption is an outage and risks data consistency.' },
  'single-instance': { label: 'Single-instance production app', base: 0, why: 'There’s nothing to fail over to.' },
}

export const DEFAULTS: Inputs = {
  workloads: [
    { name: 'Nightly ETL', kind: 'batch', instances: 8, hourly: 0.384, hours: 200, checkpoint: true },
    { name: 'Build agents', kind: 'ci', instances: 6, hourly: 0.192, hours: 300, checkpoint: false },
    { name: 'Web tier (scale-out part)', kind: 'stateless-web', instances: 4, hourly: 0.192, hours: 730, checkpoint: false },
    { name: 'AKS user node pool', kind: 'containers', instances: 6, hourly: 0.384, hours: 730, checkpoint: false },
    { name: 'SQL Server', kind: 'database', instances: 2, hourly: 0.768, hours: 730, checkpoint: false },
  ],
  discount: 70, interruptionsPerMonth: 2, reworkHours: 1, currency: '$',
}

export type Rating = 'good' | 'possible' | 'avoid'

export function rate(w: Workload): { rating: Rating; why: string } {
  let s = KINDS[w.kind].base
  if (w.checkpoint) s += 1
  if (w.instances < 2 && w.kind !== 'batch' && w.kind !== 'dev' && w.kind !== 'ci') s -= 1
  const rating: Rating = s >= 3 ? 'good' : s >= 2 ? 'possible' : 'avoid'
  const extra = w.checkpoint ? ' Checkpointing limits lost work.' : w.instances < 2 && rating !== 'good' ? ' With one instance, an interruption takes it down.' : ''
  return { rating, why: KINDS[w.kind].why + extra }
}

export function calc(i: Inputs) {
  const d = Math.min(95, Math.max(0, i.discount)) / 100
  const rows = i.workloads.map((w) => {
    const onDemand = w.instances * w.hourly * w.hours
    const spot = onDemand * (1 - d)
    // lost work: each interruption wastes reworkHours per instance (less with checkpointing), paid at spot rates
    const rework = i.interruptionsPerMonth * w.instances * (w.checkpoint ? i.reworkHours * 0.25 : i.reworkHours) * w.hourly * (1 - d) * Math.min(1, w.hours / 730)
    const r = rate(w)
    return { ...w, onDemand, spot, rework, net: onDemand - spot - rework, ...r }
  })
  const suitable = rows.filter((r) => r.rating !== 'avoid')
  return {
    rows,
    onDemand: rows.reduce((a, r) => a + r.onDemand, 0),
    saving: suitable.reduce((a, r) => a + r.net, 0),
    savingIfAll: rows.reduce((a, r) => a + r.net, 0),
  }
}

export function setup(): string {
  return [
    '# Azure: Spot VM (deallocated, not deleted, on eviction; -1 = pay up to the on-demand price)',
    'az vm create --resource-group rg-batch --name vm-etl-01 --image Ubuntu2204 --size Standard_D4s_v5 \\',
    '  --priority Spot --eviction-policy Deallocate --max-price -1',
    '',
    '# Azure Kubernetes Service: add a spot node pool (taint keeps system pods off it)',
    'az aks nodepool add --resource-group rg-aks --cluster-name aks-prod --name spotpool --priority Spot \\',
    '  --eviction-policy Delete --spot-max-price -1 --enable-cluster-autoscaler --min-count 0 --max-count 10',
    '',
    '# AWS: mix on-demand and spot in an Auto Scaling group across several instance types',
    'aws autoscaling create-auto-scaling-group --auto-scaling-group-name web-asg --vpc-zone-identifier subnet-aaa,subnet-bbb \\',
    '  --min-size 2 --max-size 10 --mixed-instances-policy \'{"LaunchTemplate":{"LaunchTemplateSpecification":{"LaunchTemplateName":"web","Version":"$Latest"},"Overrides":[{"InstanceType":"m6i.large"},{"InstanceType":"m5.large"},{"InstanceType":"m7i.large"}]},"InstancesDistribution":{"OnDemandBaseCapacity":2,"OnDemandPercentageAboveBaseCapacity":0,"SpotAllocationStrategy":"price-capacity-optimized"}}\'',
    '',
    '# Google Cloud: Spot VM',
    'gcloud compute instances create etl-01 --zone=europe-west2-a --machine-type=n2-standard-4 \\',
    '  --provisioning-model=SPOT --instance-termination-action=STOP',
  ].join('\n')
}
