import type { Edge, Scene } from '../types'

/**
 * No. 84 (handoff part 2 §3.4): Azure management groups → subscriptions → resource groups → resources, with Azure
 * Policy and Azure RBAC assignments inherited down the hierarchy. Official Azure icons; Contoso and its names are
 * fictional.
 */
const N = { w: 160, h: 104 }
const link = (from: string, to: string, hidden = false): Edge => ({ id: `${from}-${to}`, from, to, kind: 'net:link', fromSide: 'bottom', toSide: 'top', hidden })
export const azureManagementHierarchy: Scene = {
  slug: 'azure-management-hierarchy',
  title: 'Azure management groups, subscriptions and resource groups',
  summary: 'How Azure organises everything you run: management groups, subscriptions, resource groups and resources, and how Azure Policy and role assignments set high up are inherited by everything below.',
  category: 'cloud-infrastructure',
  notation: 'azure',
  canvas: { w: 1200, h: 740 },
  nodes: [
    { id: 'root', kind: 'azure:management-group', label: 'Tenant root group', x: 520, y: 20, ...N },
    { id: 'plat', kind: 'azure:management-group', label: 'Platform', x: 200, y: 170, ...N, hidden: true },
    { id: 'lz', kind: 'azure:management-group', label: 'Landing zones', x: 700, y: 170, ...N, hidden: true },
    { id: 'conn', kind: 'azure:subscription', label: 'sub-connectivity', x: 200, y: 320, ...N, hidden: true },
    { id: 'corp', kind: 'azure:subscription', label: 'sub-shop-prod', x: 560, y: 320, ...N, hidden: true },
    { id: 'online', kind: 'azure:subscription', label: 'sub-web-prod', x: 860, y: 320, ...N, hidden: true },
    { id: 'rg', kind: 'azure:resource-group', label: 'rg-shop', x: 560, y: 470, ...N, hidden: true },
    { id: 'vm', kind: 'azure:virtual-machine', label: 'vm-shop-01', x: 460, y: 620, w: 150, h: 104, hidden: true },
    { id: 'sql', kind: 'azure:sql-database', label: 'sqldb-shop', x: 660, y: 620, w: 150, h: 104, hidden: true },
    { id: 'pol', kind: 'azure:policy', label: 'Allowed locations: UK South, UK West', x: 990, y: 20, w: 190, h: 120, hidden: true },
    { id: 'team', kind: 'azure:groups', label: 'Shop team', sublabel: 'Contributor on rg-shop', x: 990, y: 470, w: 190, h: 120, hidden: true },
  ],
  edges: [
    link('root', 'plat', true), link('root', 'lz', true),
    link('plat', 'conn', true), link('lz', 'corp', true), link('lz', 'online', true),
    link('corp', 'rg', true), link('rg', 'vm', true), link('rg', 'sql', true),
    { id: 'pol-lz', from: 'pol', to: 'lz', kind: 'net:flow', fromSide: 'bottom', toSide: 'right', text: 'assigned', hidden: true },
    { id: 'team-rg', from: 'team', to: 'rg', kind: 'net:flow', fromSide: 'left', toSide: 'right', route: 'straight', text: 'role assignment', hidden: true },
  ],
  steps: [
    {
      id: 'root', title: 'One root per tenant',
      caption: 'Every Microsoft Entra tenant has one tenant root management group. Everything in Azure sits somewhere beneath it, so anything assigned here applies to the whole organisation.',
      actions: [{ do: 'highlight', target: 'root', colour: 'violet' }],
    },
    {
      id: 'mgs', title: 'Management groups',
      caption: 'Management groups organise subscriptions for governance. They nest up to six levels below the root. Contoso keeps it simple: one for shared platform services and one for application landing zones.',
      actions: [{ do: 'show', target: ['plat', 'lz'] }, { do: 'show', target: ['root-plat', 'root-lz'], at: 300 }],
    },
    {
      id: 'subs', title: 'Subscriptions',
      caption: 'A subscription is a billing and scale boundary, with its own quotas. Each belongs to exactly one management group. Workloads usually get their own subscriptions, separate from the shared platform.',
      actions: [{ do: 'show', target: ['conn', 'corp', 'online'] }, { do: 'show', target: ['plat-conn', 'lz-corp', 'lz-online'], at: 300 }],
    },
    {
      id: 'rgs', title: 'Resource groups and resources',
      caption: 'Resources live in resource groups, which hold things that share a lifecycle: deploy, manage and delete them together. Every resource is in exactly one resource group.',
      actions: [{ do: 'show', target: ['rg', 'vm', 'sql'] }, { do: 'show', target: ['corp-rg', 'rg-vm', 'rg-sql'], at: 300 }],
    },
    {
      id: 'policy', title: 'Policy flows down',
      caption: 'An Azure Policy assignment on the Landing zones group allows only UK regions. It applies to both subscriptions, their resource groups and every resource in them, including ones created later.',
      actions: [{ do: 'show', target: 'pol' }, { do: 'draw', edge: 'pol-lz', at: 300 }, { do: 'packet', edge: 'pol-lz', label: 'policy', colour: 'violet', at: 600 }, { do: 'packet', edge: 'lz-corp', at: 1300 }, { do: 'packet', edge: 'lz-online', at: 1300 }, { do: 'packet', edge: 'corp-rg', at: 1900 }],
    },
    {
      id: 'rbac', title: 'Access flows down too',
      caption: 'The shop team has the Contributor role on rg-shop, so they can manage the VM and the database in it, but nothing elsewhere. Role assignments add up: access from several assignments is combined.',
      actions: [{ do: 'show', target: 'team' }, { do: 'draw', edge: 'team-rg', at: 300 }, { do: 'packet', edge: 'team-rg', label: 'Contributor', at: 600 }, { do: 'packet', edge: 'rg-vm', at: 1300 }, { do: 'packet', edge: 'rg-sql', at: 1300 }],
    },
    {
      id: 'both', title: 'Both have to say yes',
      caption: 'The team tries to create a VM in East US. RBAC allows it, because they are Contributors, but the inherited policy denies it, because the region isn’t allowed. Access controls who; policy controls what.',
      actions: [{ do: 'badge', target: 'team', text: 'RBAC: allowed', tone: 'ok' }, { do: 'badge', target: 'rg', text: 'Policy: East US denied', tone: 'fail', at: 900 }],
    },
    {
      id: 'design', title: 'Assign high, keep it shallow',
      caption: 'Assign policy and access as high as makes sense, and use exemptions for genuine exceptions rather than many one-off assignments. Microsoft recommends a fairly flat hierarchy of three or four levels.',
      actions: [{ do: 'highlight', target: ['root', 'plat', 'lz'], colour: 'cyan' }],
    },
  ],
  transcript: 'The Azure resource hierarchy as documented by Microsoft: the tenant root management group, management groups nested up to six levels deep, subscriptions in one management group each, resource groups and resources, and inheritance of Azure Policy and Azure role assignments. Explained in our own words with official Azure icons; Contoso’s names are fictional.',
  related: { tools: ['cloud-naming-generator', 'tag-strategy-builder', 'entra-role-finder'], articles: ['cloud-naming-convention-azure-aws-gcp', 'cloud-tagging-strategy'], walkthroughs: ['azure-rbac-evaluation', 'azure-policy-effects', 'cloud-resource-hierarchy'] },
}
