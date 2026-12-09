import type { Edge, Scene } from '../types'

/**
 * No. 106 (handoff part 2 §3.6): an OCI landing zone, following Oracle's OCI Core Landing Zone (which evolved from
 * the CIS Landing Zone). An enclosing compartment with Network, Security, App and Database compartments, admin groups
 * and policies per job function, a three-tier VCN, Cloud Guard, security zones, vulnerability scanning, logging,
 * notifications and budgets, deployed with Terraform and aligned to the CIS OCI Foundations Benchmark. ArchiMate (no
 * vendor icons); names are fictional.
 */
const N = { w: 190, h: 80 }
const link = (from: string, to: string): Edge => ({ id: `${from}-${to}`, from, to, kind: 'archimate:composition', fromSide: 'bottom', toSide: 'top', hidden: true })
export const ociLandingZone: Scene = {
  slug: 'oci-landing-zone',
  title: 'OCI landing zone',
  summary: 'How Oracle’s OCI Core Landing Zone sets up a tenancy: compartments for network, security, apps and databases, admin groups per job, a three-tier network, and security services aligned to the CIS benchmark, all from Terraform.',
  category: 'cloud-infrastructure',
  notation: 'archimate',
  canvas: { w: 1200, h: 700 },
  nodes: [
    { id: 'tf', kind: 'archimate:artifact', label: 'Core Landing Zone (Terraform)', x: 20, y: 20, w: 220, h: 80 },
    { id: 'ten', kind: 'archimate:grouping', label: 'Tenancy', x: 500, y: 20, ...N },
    { id: 'enc', kind: 'archimate:grouping', label: 'Enclosing compartment: contoso-lz', x: 480, y: 150, w: 230, h: 80, hidden: true },
    { id: 'net', kind: 'archimate:grouping', label: 'Network', x: 60, y: 300, ...N, hidden: true },
    { id: 'sec', kind: 'archimate:grouping', label: 'Security', x: 360, y: 300, ...N, hidden: true },
    { id: 'app', kind: 'archimate:grouping', label: 'App', x: 660, y: 300, ...N, hidden: true },
    { id: 'db', kind: 'archimate:grouping', label: 'Database', x: 960, y: 300, ...N, hidden: true },
    { id: 'vcn', kind: 'archimate:communication-network', label: 'Three-tier VCN', sublabel: 'web, app, database subnets', x: 60, y: 450, ...N, hidden: true },
    { id: 'cg', kind: 'archimate:application-component', label: 'Cloud Guard, security zones, scanning', x: 360, y: 450, w: 190, h: 90, hidden: true },
    { id: 'logs', kind: 'archimate:application-component', label: 'Logging, events and notifications', x: 360, y: 580, w: 190, h: 90, hidden: true },
    { id: 'appadm', kind: 'archimate:business-role', label: 'App Admins group', x: 660, y: 450, ...N, hidden: true },
    { id: 'dbadm', kind: 'archimate:business-role', label: 'Database Admins group', x: 960, y: 450, ...N, hidden: true },
    { id: 'budget', kind: 'archimate:constraint', label: 'Budget and cost alerts', x: 960, y: 580, ...N, hidden: true },
  ],
  edges: [
    link('ten', 'enc'), link('enc', 'net'), link('enc', 'sec'), link('enc', 'app'), link('enc', 'db'), link('net', 'vcn'), link('sec', 'cg'),
    { id: 'cg-logs', from: 'cg', to: 'logs', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'aa-app', from: 'appadm', to: 'app', kind: 'archimate:assignment', fromSide: 'top', toSide: 'bottom', route: 'straight', text: 'manage', hidden: true },
    { id: 'da-db', from: 'dbadm', to: 'db', kind: 'archimate:assignment', fromSide: 'top', toSide: 'bottom', route: 'straight', text: 'manage', hidden: true },
    { id: 'tf-ten', from: 'tf', to: 'ten', kind: 'archimate:realization', fromSide: 'right', toSide: 'left', route: 'straight', text: 'deploys', hidden: true },
  ],
  steps: [
    {
      id: 'why', title: 'A secure starting point',
      caption: 'A landing zone sets up identity, network, security and monitoring before workloads arrive. Oracle’s OCI Core Landing Zone, which evolved from its CIS Landing Zone, does this from Terraform.',
      actions: [{ do: 'draw', edge: 'tf-ten' }, { do: 'packet', edge: 'tf-ten', label: 'apply', colour: 'violet', at: 300 }],
    },
    {
      id: 'enclosing', title: 'An enclosing compartment',
      caption: 'Everything goes into an enclosing compartment under the tenancy, rather than the root. That keeps the root clean and lets more than one landing zone share a tenancy.',
      actions: [{ do: 'show', target: ['enc', 'ten-enc'] }],
    },
    {
      id: 'compartments', title: 'Compartments by job',
      caption: 'Inside are Network, Security, App and Database compartments, matching who manages what. Network admins own the VCN; app teams own instances; database admins own databases.',
      actions: [{ do: 'show', target: ['net', 'sec', 'app', 'db', 'enc-net', 'enc-sec', 'enc-app', 'enc-db'] }],
    },
    {
      id: 'groups', title: 'Groups and policies per role',
      caption: 'It creates admin groups, such as Network, Security, App, Database, IAM, Cost and Auditors, with policies that let each manage its own compartment and only read or use what it needs from others.',
      actions: [{ do: 'show', target: ['appadm', 'dbadm', 'aa-app', 'da-db'] }, { do: 'packet', edge: 'aa-app', label: 'manage', at: 400 }, { do: 'packet', edge: 'da-db', label: 'manage', at: 400 }],
    },
    {
      id: 'network', title: 'A three-tier network',
      caption: 'The Network compartment gets a VCN with web, app and database subnets, and optionally a hub with a firewall. Instances in the App compartment use these subnets.',
      actions: [{ do: 'show', target: ['vcn', 'net-vcn'] }],
    },
    {
      id: 'security', title: 'Security services switched on',
      caption: 'Cloud Guard finds risky configuration and activity, security zones block unsafe resources such as public buckets, and vulnerability scanning checks hosts. These map to the CIS OCI Foundations Benchmark.',
      actions: [{ do: 'show', target: ['cg', 'sec-cg'] }, { do: 'badge', target: 'cg', text: 'CIS-aligned', tone: 'ok', at: 500 }],
    },
    {
      id: 'observe', title: 'Logs, alerts and budgets',
      caption: 'Audit and network flow logs are collected, events trigger notifications to the right teams, and a budget warns before spending runs over.',
      actions: [{ do: 'show', target: ['logs', 'cg-logs', 'budget'] }, { do: 'packet', edge: 'cg-logs', label: 'problem found', colour: 'amber', at: 400 }],
    },
    {
      id: 'extend', title: 'Extend it as you grow',
      caption: 'New workloads add compartments, groups and network pieces through the same Terraform, so the tenancy stays consistent and can be checked against the benchmark again.',
      actions: [{ do: 'highlight', target: ['tf', 'enc'], colour: 'cyan' }],
    },
  ],
  transcript: 'The OCI Core Landing Zone as documented by Oracle: deployed with Terraform, evolved from the CIS Landing Zone, aligned to the CIS OCI Foundations Benchmark, with an enclosing compartment containing Network, Security, App and Database compartments, admin groups and policies by job function, a three-tier VCN, Cloud Guard, security zones, vulnerability scanning, logging, events, notifications and budgets. Drawn in ArchiMate rather than vendor icons; Contoso is fictional.',
  related: { tools: ['iam-blueprint-generator', 'compliance-readiness-mapper', 'budget-alert-generator'], articles: ['cyber-essentials-iso-27001-soc2-gap-analysis', 'cloud-budgets-and-alerts'], walkthroughs: ['oci-tenancy-compartments', 'cloud-landing-zones-compared', 'azure-landing-zone'] },
}
