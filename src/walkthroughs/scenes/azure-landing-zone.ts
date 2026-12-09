import type { Edge, Scene } from '../types'

/**
 * No. 87 (handoff part 2 §3.4): an Azure landing zone build-out following the Cloud Adoption Framework: the
 * management group hierarchy (Platform with Identity, Management and Connectivity; Landing zones with Corp and
 * Online; Sandbox; Decommissioned), platform subscriptions, policy at management group scope, subscription vending
 * with a spoke peered to the hub, and central logging. Official Azure icons; Contoso is fictional.
 */
const N = { w: 150, h: 104 }
const link = (from: string, to: string, hidden = true): Edge => ({ id: `${from}-${to}`, from, to, kind: 'net:link', fromSide: 'bottom', toSide: 'top', hidden })
export const azureLandingZone: Scene = {
  slug: 'azure-landing-zone',
  title: 'Azure landing zone build-out',
  summary: 'How an Azure landing zone is laid out under the Cloud Adoption Framework: the management group hierarchy, platform subscriptions for identity, management and connectivity, policies, and vending a new application subscription.',
  category: 'cloud-infrastructure',
  notation: 'azure',
  canvas: { w: 1200, h: 760 },
  nodes: [
    { id: 'root', kind: 'azure:management-group', label: 'Contoso', x: 525, y: 20, ...N },
    { id: 'plat', kind: 'azure:management-group', label: 'Platform', x: 180, y: 170, ...N, hidden: true },
    { id: 'lz', kind: 'azure:management-group', label: 'Landing zones', x: 555, y: 170, ...N, hidden: true },
    { id: 'sbx', kind: 'azure:management-group', label: 'Sandbox', x: 840, y: 170, ...N, hidden: true },
    { id: 'dec', kind: 'azure:management-group', label: 'Decommissioned', x: 1030, y: 170, ...N, hidden: true },
    { id: 'idn', kind: 'azure:subscription', label: 'Identity', x: 20, y: 330, ...N, hidden: true },
    { id: 'mgmt', kind: 'azure:subscription', label: 'Management', x: 180, y: 330, ...N, hidden: true },
    { id: 'conn', kind: 'azure:subscription', label: 'Connectivity', x: 340, y: 330, ...N, hidden: true },
    { id: 'corp', kind: 'azure:management-group', label: 'Corp', x: 500, y: 330, ...N, hidden: true },
    { id: 'online', kind: 'azure:management-group', label: 'Online', x: 680, y: 330, ...N, hidden: true },
    { id: 'law', kind: 'azure:log-analytics', label: 'Central workspace', x: 180, y: 500, ...N, hidden: true },
    { id: 'hub', kind: 'azure:virtual-network', label: 'Hub network', sublabel: 'firewall, DNS, gateways', x: 340, y: 500, ...N, hidden: true },
    { id: 'app', kind: 'azure:subscription', label: 'sub-payroll-prod', sublabel: 'vended', x: 500, y: 500, ...N, hidden: true },
    { id: 'spoke', kind: 'azure:virtual-network', label: 'Spoke network', x: 500, y: 640, w: 150, h: 104, hidden: true },
    { id: 'pol', kind: 'azure:policy', label: 'Online’s policies', x: 680, y: 500, w: 150, h: 110, hidden: true },
  ],
  edges: [
    link('root', 'plat'), link('root', 'lz'), link('root', 'sbx'), link('root', 'dec'),
    link('plat', 'idn'), link('plat', 'mgmt'), link('plat', 'conn'), link('lz', 'corp'), link('lz', 'online'),
    link('mgmt', 'law'), link('conn', 'hub'), link('corp', 'app'), link('app', 'spoke'),
    { id: 'peer', from: 'spoke', to: 'hub', kind: 'net:flow', fromSide: 'left', toSide: 'bottom', text: 'peering', hidden: true },
    { id: 'logs', from: 'spoke', to: 'law', kind: 'net:flow', fromSide: 'bottom', toSide: 'bottom', route: [[575, 752], [255, 752]], text: 'logs', hidden: true },
    { id: 'pol-on', from: 'pol', to: 'online', kind: 'net:flow', fromSide: 'top', toSide: 'bottom', route: 'straight', text: 'assigned', hidden: true },
  ],
  steps: [
    {
      id: 'idea', title: 'Platform and application landing zones',
      caption: 'In Microsoft’s Cloud Adoption Framework, a landing zone is a prepared environment to deploy into. Platform landing zones hold shared services; application landing zones are where workloads run.',
      actions: [{ do: 'highlight', target: 'root', colour: 'violet' }],
    },
    {
      id: 'mgs', title: 'The management group hierarchy',
      caption: 'Under an organisation management group, Contoso adds Platform, Landing zones, Sandbox for experiments, and Decommissioned for subscriptions being retired. Groups follow purpose, not the org chart.',
      actions: [{ do: 'show', target: ['plat', 'lz', 'sbx', 'dec'] }, { do: 'show', target: ['root-plat', 'root-lz', 'root-sbx', 'root-dec'], at: 300 }],
    },
    {
      id: 'platform', title: 'Platform subscriptions',
      caption: 'Platform has separate subscriptions for identity (such as domain controllers), management (central logging and automation) and connectivity (the hub network with the firewall, DNS and gateways to on-premises).',
      actions: [{ do: 'show', target: ['idn', 'mgmt', 'conn', 'law', 'hub'] }, { do: 'show', target: ['plat-idn', 'plat-mgmt', 'plat-conn', 'mgmt-law', 'conn-hub'], at: 300 }],
    },
    {
      id: 'archetypes', title: 'Corp and Online',
      caption: 'Landing zones splits into Corp, for internal workloads connected to the hub and on-premises, and Online, for internet-facing workloads that may not need corporate connectivity.',
      actions: [{ do: 'show', target: ['corp', 'online'] }, { do: 'show', target: ['lz-corp', 'lz-online'], at: 300 }],
    },
    {
      id: 'policy', title: 'Policy set by group',
      caption: 'Policies are assigned to management groups, so every subscription inherits its group’s rules: Online gets rules for internet-facing apps, Corp denies public IP addresses, and every group sends diagnostic logs to the central workspace.',
      actions: [{ do: 'show', target: 'pol' }, { do: 'draw', edge: 'pol-on', at: 300 }, { do: 'packet', edge: 'pol-on', label: 'assign', colour: 'violet', at: 600 }, { do: 'badge', target: 'corp', text: 'Deny public IPs', tone: 'ok', at: 1200 }],
    },
    {
      id: 'vend', title: 'Subscription vending',
      caption: 'The payroll team needs somewhere to build. An automated vending process creates a subscription in Corp with a spoke network, a budget and role assignments, so the team gets a ready, governed space.',
      actions: [{ do: 'show', target: ['app', 'spoke'] }, { do: 'show', target: ['corp-app', 'app-spoke'], at: 300 }, { do: 'badge', target: 'app', text: 'Budget, RBAC, spoke', tone: 'ok', at: 900 }],
    },
    {
      id: 'connect', title: 'Connected and logged from day one',
      caption: 'The spoke is peered to the hub, so traffic to on-premises and the internet passes the central firewall. Inherited policies send the subscription’s logs to the central workspace.',
      actions: [{ do: 'draw', edge: 'peer' }, { do: 'draw', edge: 'logs' }, { do: 'packet', edge: 'peer', label: 'via hub', at: 400 }, { do: 'packet', edge: 'logs', label: 'logs', colour: 'violet', at: 400 }],
    },
    {
      id: 'deploy', title: 'Build it as code',
      caption: 'Microsoft publishes reference implementations of this design that can be deployed from the portal or with Bicep or Terraform, so the landing zone itself is versioned and repeatable.',
      actions: [{ do: 'highlight', target: ['plat', 'lz'], colour: 'cyan' }],
    },
  ],
  transcript: 'The Azure landing zone conceptual architecture from Microsoft’s Cloud Adoption Framework: platform and application landing zones; a management group hierarchy with Platform (Identity, Management, Connectivity), Landing zones (Corp, Online), Sandbox and Decommissioned; policy assigned at management group scope; subscription vending; and hub networking with central logging. Explained in our own words with official Azure icons; Contoso is fictional.',
  related: { tools: ['cloud-naming-generator', 'tag-strategy-builder', 'budget-alert-generator'], articles: ['cloud-naming-convention-azure-aws-gcp', 'cloud-budgets-and-alerts'], walkthroughs: ['azure-management-hierarchy', 'cloud-landing-zones-compared', 'aws-control-tower-landing-zone'] },
}
