import { comparisonScene, type PaneDef } from '../comparison'
import type { Action } from '../types'

/**
 * X4 (handoff part 2 §3.1): landing zones in four clouds. ArchiMate with real names: administrative containers are
 * Groupings, platform services are Nodes, guardrails are a Constraint. Each pane follows the vendor's reference
 * design (AWS Control Tower, Azure landing zone from the Cloud Adoption Framework, Google Cloud Setup and the
 * enterprise foundations blueprint, OCI Core Landing Zone). Sources in the transcript; names are fictional.
 */
const B = { w: 170, h: 56 }
type P = { root: string; guard: string; plat: string; log: string; audit: string; net: string; netUnder: 'root' | 'plat'; wl: string; work: string; factory: string; diff?: ('audit' | 'net')[]; containers?: { log?: boolean; audit?: boolean; work?: boolean } }
const pane = (o: P): PaneDef => ({
  nodes: [
    { id: 'root', kind: 'archimate:grouping', label: o.root, x: 215, y: 6, ...B },
    { id: 'guard', kind: 'archimate:constraint', label: o.guard, x: 410, y: 6, ...B, hidden: true },
    { id: 'plat', kind: 'archimate:grouping', label: o.plat, x: 20, y: 100, ...B, hidden: true },
    { id: 'wl', kind: 'archimate:grouping', label: o.wl, x: 410, y: 100, ...B, hidden: true },
    { id: 'log', kind: o.containers?.log === false ? 'archimate:node' : 'archimate:grouping', label: o.log, x: 20, y: 190, ...B, hidden: true },
    { id: 'net', kind: 'archimate:grouping', label: o.net, x: 215, y: 190, ...B, hidden: true, diff: o.diff?.includes('net') },
    { id: 'work', kind: o.containers?.work === false ? 'archimate:node' : 'archimate:grouping', label: o.work, x: 410, y: 190, ...B, hidden: true },
    { id: 'audit', kind: o.containers?.audit === false ? 'archimate:node' : 'archimate:grouping', label: o.audit, x: 20, y: 280, ...B, hidden: true, diff: o.diff?.includes('audit') },
    { id: 'factory', kind: 'archimate:application-component', label: o.factory, x: 410, y: 280, ...B, hidden: true },
  ],
  edges: [
    { id: 'e-guard', from: 'guard', to: 'root', kind: 'archimate:association', fromSide: 'left', toSide: 'right', route: 'straight', hidden: true },
    { id: 'e-plat', from: 'root', to: 'plat', kind: 'archimate:composition', fromSide: 'left', toSide: 'top', hidden: true },
    { id: 'e-wl', from: 'root', to: 'wl', kind: 'archimate:composition', fromSide: 'bottom', toSide: 'top', offset: [60, 0], hidden: true },
    { id: 'e-log', from: 'plat', to: 'log', kind: 'archimate:composition', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'e-audit', from: 'plat', to: 'audit', kind: 'archimate:composition', fromSide: 'left', toSide: 'left', route: [[10, 128], [10, 308]], hidden: true },
    o.netUnder === 'root'
      ? { id: 'e-net', from: 'root', to: 'net', kind: 'archimate:composition', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true }
      : { id: 'e-net', from: 'plat', to: 'net', kind: 'archimate:composition', fromSide: 'right', toSide: 'top', hidden: true },
    { id: 'e-work', from: 'wl', to: 'work', kind: 'archimate:composition', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'e-factory', from: 'factory', to: 'work', kind: 'archimate:realization', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
  ],
})

const structure: Action[] = [{ do: 'show', target: ['plat', 'wl'] }, { do: 'draw', edge: 'e-plat', at: 300 }, { do: 'draw', edge: 'e-wl', at: 300 }]
const logging: Action[] = [{ do: 'show', target: ['log', 'audit'] }, { do: 'draw', edge: 'e-log', at: 300 }, { do: 'draw', edge: 'e-audit', at: 300 }, { do: 'highlight', target: ['log', 'audit'], colour: 'violet', at: 900 }]
const network: Action[] = [{ do: 'show', target: 'net' }, { do: 'draw', edge: 'e-net', at: 300 }, { do: 'highlight', target: 'net', colour: 'cyan', at: 900 }]
const guard = (below: string[]): Action[] => [{ do: 'show', target: 'guard' }, { do: 'draw', edge: 'e-guard', at: 300 }, { do: 'highlight', target: ['root', ...below], colour: 'amber', at: 900 }]
const vend: Action[] = [{ do: 'show', target: 'factory' }, { do: 'show', target: 'work', at: 700 }, { do: 'draw', edge: 'e-factory', at: 700 }, { do: 'draw', edge: 'e-work', at: 1000 }, { do: 'badge', target: 'work', text: 'New, already governed', tone: 'ok', at: 1600 }]
const operate: Action[] = [{ do: 'highlight', target: ['guard', 'audit'], colour: 'amber', pulse: true }]
const all = <T,>(a: T) => ({ aws: a, azure: a, gcp: a, oci: a })

export const cloudLandingZonesCompared = comparisonScene({
  slug: 'cloud-landing-zones-compared',
  title: 'Landing zones: AWS, Azure, Google Cloud and OCI compared',
  summary: 'What a cloud landing zone sets up before the first workload arrives, side by side: the account or subscription structure, central logging and security, shared networking, guardrails, and how new workloads are created already governed.',
  category: 'cloud-infrastructure',
  panes: {
    aws: pane({ root: 'Organization', guard: 'Controls: preventive, detective, proactive', plat: 'Security OU', log: 'Log Archive account', audit: 'Audit account', net: 'Network account', netUnder: 'root', wl: 'Workloads OU', work: 'Account: shop-prod', factory: 'Account Factory' }),
    azure: pane({ root: 'MG: Intermediate root', guard: 'Azure Policy assignments', plat: 'MG: Platform', log: 'Management subscription', audit: 'Identity subscription', net: 'Connectivity subscription', netUnder: 'plat', wl: 'MG: Landing zones', work: 'Subscription: shop-prod', factory: 'Subscription vending', diff: ['audit'] }),
    gcp: pane({ root: 'Organization', guard: 'Organization policies', plat: 'Common folder', log: 'Logging project', audit: 'Security project', net: 'Shared VPC host project', netUnder: 'root', wl: 'Production folder', work: 'Project: shop-prod', factory: 'Project factory (Terraform)' }),
    oci: pane({ root: 'Enclosing compartment', guard: 'IAM policies and Security Zones', plat: 'Security compartment', log: 'Logging', audit: 'Vault', net: 'Network compartment', netUnder: 'root', wl: 'App compartment', work: 'App resources', factory: 'Landing zone Terraform', containers: { log: false, audit: false, work: false } }),
  },
  steps: [
    {
      id: 'what', title: 'A foundation before the first workload',
      caption: 'A landing zone is a ready-made foundation: the account or subscription structure, identity, central logging, shared networking and guardrails, all in place before the first application arrives. Each cloud publishes its own reference design.',
      lines: { aws: 'AWS Control Tower sets one up from the management account and keeps it governed.', azure: 'Azure landing zone, from the Cloud Adoption Framework: management groups (MG) under an intermediate root.', gcp: 'Google Cloud Setup in the console, or the enterprise foundations blueprint in Terraform.', oci: 'OCI Core Landing Zone: Terraform aligned with the CIS OCI Foundations Benchmark.' },
      actions: all<Action[]>([{ do: 'highlight', target: 'root', pulse: true }]),
    },
    {
      id: 'structure', title: 'Platform and workloads kept apart',
      caption: 'Every design separates the shared platform, run by a central team, from the places application teams deploy into. That lets you give each side different people, permissions and rules.',
      lines: { aws: 'A Security OU for platform accounts; workload OUs, such as Sandbox, for the rest.', azure: 'A Platform management group, and a Landing zones group split into Corp and Online.', gcp: 'A common folder for shared projects, and a folder per environment.', oci: 'Compartments by function: Network, Security, App and Database.' },
      actions: all(structure),
    },
    {
      id: 'logging', title: 'Logs and security in one place',
      caption: 'Audit logs from everywhere flow to one central place that workload teams can’t change, and the security team gets read access across the estate. Azure also gives identity its own subscription: turn on Differences to see it.',
      lines: { aws: 'Log Archive collects CloudTrail and Config logs; Audit gives the security team cross-account access.', azure: 'The Management subscription holds the central Log Analytics workspace; Identity hosts domain controllers if needed.', gcp: 'An aggregated log sink sends audit logs to the logging project.', oci: 'The Security compartment holds Vault keys and logging; Cloud Guard runs from the root.' },
      actions: all(logging),
    },
    {
      id: 'network', title: 'Shared networking',
      caption: 'Connectivity to on-premises and between workloads is usually run centrally, in a hub that workloads attach to. Not every landing zone builds this for you.',
      lines: { aws: 'Control Tower doesn’t build it: add a network account with Transit Gateway yourself.', azure: 'A hub virtual network or Virtual WAN in the Connectivity subscription.', gcp: 'A Shared VPC host project that workload projects attach to.', oci: 'The Network compartment holds the VCNs, gateways and DRG hub.' },
      actions: all(network),
    },
    {
      id: 'guardrails', title: 'Guardrails at the top',
      caption: 'Rules attached near the top apply to everything below, including accounts and subscriptions created later. Typical guardrails block disabling audit logs, restrict regions and require encryption.',
      lines: { aws: 'Controls: preventive (SCPs, RCPs), detective (Config rules) and proactive (CloudFormation hooks).', azure: 'Azure Policy assignments on the management groups, inherited by every subscription.', gcp: 'Organization policy constraints, such as restricting resource locations.', oci: 'IAM policies per compartment, and Security Zones that block insecure resources.' },
      actions: { aws: guard(['plat', 'wl']), azure: guard(['plat', 'wl']), gcp: guard(['plat', 'wl']), oci: guard(['plat', 'wl']) },
    },
    {
      id: 'vend', title: 'New workloads arrive already governed',
      caption: 'Application teams ask for a new account, subscription or project through a standard process. It is created in the right place, so it inherits the guardrails, logging and network from day one.',
      lines: { aws: 'Account Factory creates accounts in a registered OU.', azure: 'Subscription vending creates subscriptions in the right management group.', gcp: 'A project factory, often the Terraform module, creates projects in the right folder.', oci: 'Extend the landing zone Terraform, or its Resource Manager stack, with new compartments.' },
      actions: all(vend),
    },
    {
      id: 'operate', title: 'Keep it that way',
      caption: 'A landing zone isn’t a one-off build. Each cloud has a way to spot drift and non-compliant resources, and the design should be updated as the vendor’s guidance changes.',
      lines: { aws: 'Control Tower reports drift and detective control results.', azure: 'Azure Policy compliance shows what doesn’t match the assignments.', gcp: 'Security Command Center reports misconfigurations across the organisation.', oci: 'Cloud Guard detects problems and can fix some automatically.' },
      actions: all(operate),
    },
  ],
  transcript: 'Checked against the AWS Control Tower User Guide, Microsoft Cloud Adoption Framework “Azure landing zone architecture”, Google Cloud “Enterprise foundations blueprint” and Google Cloud Setup documentation, and Oracle “OCI Core Landing Zone” documentation, December 2026.',
  related: { walkthroughs: ['cloud-resource-hierarchy', 'cloud-policy-evaluation-overview', 'azure-hub-spoke-packet-path'] },
})
