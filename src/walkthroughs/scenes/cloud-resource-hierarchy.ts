import { comparisonScene, type PaneDef } from '../comparison'

/**
 * X1 (handoff part 2 §3.1): resource hierarchy in four clouds, in ArchiMate notation with real product names.
 * Administrative boundaries are Groupings, attached policies are Constraints, a workload is a Node. Facts checked
 * against each vendor's documentation (see the transcript). Names are fictional.
 */
const B = { w: 170, h: 56 }
const pane = (o: {
  root: string
  mid: [string, string]
  leaf: [string, string]
  policy: string
  extra?: { id: string; label: string; kind: 'archimate:grouping' | 'archimate:node'; diff?: boolean }
  vm: string
  vmUnder: 'extra' | 'leaf'
}): PaneDef => ({
  nodes: [
    { id: 'root', kind: 'archimate:grouping', label: o.root, x: 215, y: 6, ...B },
    { id: 'm1', kind: 'archimate:grouping', label: o.mid[0], x: 20, y: 100, ...B, hidden: true },
    { id: 'm2', kind: 'archimate:grouping', label: o.mid[1], x: 410, y: 100, ...B, hidden: true },
    { id: 'policy', kind: 'archimate:constraint', label: o.policy, x: 215, y: 100, ...B, hidden: true },
    { id: 'l1', kind: 'archimate:grouping', label: o.leaf[0], x: 20, y: 190, ...B, hidden: true },
    { id: 'l2', kind: 'archimate:grouping', label: o.leaf[1], x: 410, y: 190, ...B, hidden: true },
    ...(o.extra ? [{ id: o.extra.id, kind: o.extra.kind, label: o.extra.label, x: 20, y: 280, ...B, hidden: true, diff: o.extra.diff }] : []),
    { id: 'vm', kind: 'archimate:node', label: o.vm, x: o.vmUnder === 'extra' ? 215 : 20, y: 280, ...B, hidden: true },
  ],
  edges: [
    { id: 'e-m1', from: 'root', to: 'm1', kind: 'archimate:composition', fromSide: 'left', toSide: 'top', hidden: true },
    { id: 'e-m2', from: 'root', to: 'm2', kind: 'archimate:composition', fromSide: 'right', toSide: 'top', hidden: true },
    { id: 'e-l1', from: 'm1', to: 'l1', kind: 'archimate:composition', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'e-l2', from: 'm2', to: 'l2', kind: 'archimate:composition', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'e-pol', from: 'policy', to: 'm1', kind: 'archimate:association', fromSide: 'left', toSide: 'right', route: 'straight', hidden: true },
    ...(o.extra
      ? [
          { id: 'e-x', from: 'l1', to: o.extra.id, kind: 'archimate:composition' as const, fromSide: 'bottom' as const, toSide: 'top' as const, route: 'straight' as const, hidden: true },
          { id: 'e-vm', from: o.extra.id, to: 'vm', kind: 'archimate:composition' as const, fromSide: 'right' as const, toSide: 'left' as const, route: 'straight' as const, hidden: true },
        ]
      : [{ id: 'e-vm', from: 'l1', to: 'vm', kind: 'archimate:composition' as const, fromSide: 'bottom' as const, toSide: 'top' as const, route: 'straight' as const, hidden: true }]),
  ],
})

const showMid = [{ do: 'show' as const, target: ['m1', 'm2'] }, { do: 'draw' as const, edge: 'e-m1', at: 400 }, { do: 'draw' as const, edge: 'e-m2', at: 400 }]
const showLeaf = [{ do: 'show' as const, target: ['l1', 'l2'] }, { do: 'draw' as const, edge: 'e-l1', at: 400 }, { do: 'draw' as const, edge: 'e-l2', at: 400 }]
const showVm = [{ do: 'show' as const, target: 'vm' }, { do: 'draw' as const, edge: 'e-vm', at: 400 }]
const showExtraVm = [{ do: 'show' as const, target: 'x' }, { do: 'draw' as const, edge: 'e-x', at: 300 }, { do: 'show' as const, target: 'vm', at: 700 }, { do: 'draw' as const, edge: 'e-vm', at: 1000 }]
const policy = [{ do: 'show' as const, target: 'policy' }, { do: 'draw' as const, edge: 'e-pol', at: 400 }, { do: 'highlight' as const, target: ['m1', 'l1', 'vm'], colour: 'amber' as const, at: 900 }]
const policyExtra = [{ do: 'show' as const, target: 'policy' }, { do: 'draw' as const, edge: 'e-pol', at: 400 }, { do: 'highlight' as const, target: ['m1', 'l1', 'x', 'vm'], colour: 'amber' as const, at: 900 }]

export const cloudResourceHierarchy = comparisonScene({
  slug: 'cloud-resource-hierarchy',
  title: 'Resource hierarchy: AWS, Azure, Google Cloud and OCI compared',
  summary: 'How the four big clouds organise accounts, subscriptions, projects and compartments, where policies attach and how they flow down, side by side.',
  category: 'cloud-infrastructure',
  panes: {
    aws: pane({ root: 'Organization (root)', mid: ['OU: Production', 'OU: Development'], leaf: ['Account: shop-prod', 'Account: shop-dev'], policy: 'Service control policy', vm: 'EC2 instance', vmUnder: 'leaf' }),
    azure: pane({ root: 'Root management group', mid: ['MG: Production', 'MG: Development'], leaf: ['Subscription: shop-prod', 'Subscription: shop-dev'], policy: 'Azure Policy assignment', extra: { id: 'x', label: 'Resource group: rg-shop', kind: 'archimate:grouping', diff: true }, vm: 'Virtual machine', vmUnder: 'extra' }),
    gcp: pane({ root: 'Organization', mid: ['Folder: Production', 'Folder: Development'], leaf: ['Project: shop-prod', 'Project: shop-dev'], policy: 'Organization policy', vm: 'Compute Engine VM', vmUnder: 'leaf' }),
    oci: pane({ root: 'Tenancy (root compartment)', mid: ['Compartment: Prod', 'Compartment: Dev'], leaf: ['Compartment: shop-prod', 'Compartment: shop-dev'], policy: 'IAM policy', extra: { id: 'x', label: 'Compartment: web tier', kind: 'archimate:grouping', diff: true }, vm: 'Compute instance', vmUnder: 'extra' }),
  },
  steps: [
    {
      id: 'idea', title: 'Same idea, four names',
      caption: 'Every cloud groups resources into a hierarchy, so you can separate environments and teams and apply rules once at the top. The shape is similar everywhere; the names and the details differ.',
      lines: { aws: 'AWS Organizations', azure: 'Management groups and subscriptions', gcp: 'Resource hierarchy', oci: 'Tenancy and compartments' },
      actions: { aws: [{ do: 'highlight', target: 'root' }], azure: [{ do: 'highlight', target: 'root' }], gcp: [{ do: 'highlight', target: 'root' }], oci: [{ do: 'highlight', target: 'root' }] },
    },
    {
      id: 'top', title: 'The top of the tree',
      caption: 'At the top sits one root for the whole organisation. It is where organisation-wide rules and administrators live, so access to it should be tightly limited.',
      lines: { aws: 'An organization, run from its management account, with a root.', azure: 'The tenant root management group, one per Microsoft Entra tenant.', gcp: 'The Organization resource, tied to a Google Workspace or Cloud Identity domain.', oci: 'The tenancy, which is also the root compartment.' },
      actions: { aws: [{ do: 'highlight', target: 'root', pulse: true }], azure: [{ do: 'highlight', target: 'root', pulse: true }], gcp: [{ do: 'highlight', target: 'root', pulse: true }], oci: [{ do: 'highlight', target: 'root', pulse: true }] },
    },
    {
      id: 'middle', title: 'Grouping layers',
      caption: 'Below the root you add grouping layers, typically by environment or business unit. They hold no workloads themselves; they exist so rules can be applied to everything beneath them.',
      lines: { aws: 'Organizational units (OUs), which can be nested.', azure: 'Management groups, up to six levels below the root.', gcp: 'Folders, which can be nested up to ten levels.', oci: 'Compartments, which can nest up to six levels deep.' },
      actions: { aws: showMid, azure: showMid, gcp: showMid, oci: showMid },
    },
    {
      id: 'unit', title: 'The unit you deploy into',
      caption: 'Then comes the unit that actually holds resources and acts as a security and billing boundary. Most organisations create one per workload and environment.',
      lines: { aws: 'Accounts: the main isolation and billing boundary.', azure: 'Subscriptions: a billing and access boundary.', gcp: 'Projects: every resource belongs to exactly one.', oci: 'Compartments again: there is no separate account level.' },
      actions: { aws: showLeaf, azure: showLeaf, gcp: showLeaf, oci: showLeaf },
    },
    {
      id: 'resources', title: 'Where resources live',
      caption: 'Finally, the resources. Two clouds add one more layer here: Azure puts every resource in a resource group, and OCI lets you keep nesting compartments. Turn on Differences to see them.',
      lines: { aws: 'Resources live directly in the account; tags group them.', azure: 'Every resource sits in exactly one resource group.', gcp: 'Resources live directly in the project; labels group them.', oci: 'Child compartments can split a workload further.' },
      actions: { aws: showVm, azure: showExtraVm, gcp: showVm, oci: showExtraVm },
    },
    {
      id: 'policy', title: 'Rules flow down',
      caption: 'Attach a rule high up and it applies to everything below. That is the point of the hierarchy: one guardrail on Production covers every workload in it, including ones created later.',
      lines: { aws: 'SCPs on an OU limit what accounts below can do.', azure: 'Policy and RBAC assignments on a management group inherit down.', gcp: 'Organization policies and IAM policies inherit down.', oci: 'A policy in a compartment applies to it and its children.' },
      actions: { aws: policy, azure: policyExtra, gcp: policy, oci: policyExtra },
    },
    {
      id: 'billing', title: 'Where the bill lands',
      caption: 'Billing follows the hierarchy too, but not in the same place everywhere. Decide early which level your cost reports and budgets will use, because moving resources later is work.',
      lines: { aws: 'Consolidated billing in the management account.', azure: 'Costs roll up by subscription and resource group.', gcp: 'Each project links to a Cloud Billing account.', oci: 'Billed per tenancy; budgets can target compartments.' },
      actions: { aws: [{ do: 'highlight', target: ['root', 'l1', 'l2'], colour: 'lime' }], azure: [{ do: 'highlight', target: ['l1', 'l2'], colour: 'lime' }], gcp: [{ do: 'highlight', target: ['l1', 'l2'], colour: 'lime' }], oci: [{ do: 'highlight', target: ['root', 'm1', 'm2'], colour: 'lime' }] },
    },
  ],
  transcript: 'Checked against AWS Organizations, Azure management groups, Google Cloud resource hierarchy and OCI compartments documentation, December 2026.',
  related: { tools: [], walkthroughs: ['azure-hub-spoke-packet-path', 'archimate-in-5-minutes'] },
})
