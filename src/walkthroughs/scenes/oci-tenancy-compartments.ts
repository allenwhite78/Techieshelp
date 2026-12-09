import type { Edge, Scene } from '../types'

/**
 * No. 101 (handoff part 2 §3.6): OCI tenancy and compartments. The tenancy as the root compartment, nested
 * compartments, every resource in one compartment, groups, readable IAM policy statements with verbs and resource
 * families, inheritance to child compartments, deny-by-default, and compartment quotas and budgets. ArchiMate (no
 * vendor icons); names are fictional.
 */
const N = { w: 190, h: 80 }
const link = (from: string, to: string, hidden = true): Edge => ({ id: `${from}-${to}`, from, to, kind: 'archimate:composition', fromSide: 'bottom', toSide: 'top', hidden })
export const ociTenancyCompartments: Scene = {
  slug: 'oci-tenancy-compartments',
  title: 'OCI tenancy and compartments',
  summary: 'How Oracle Cloud Infrastructure organises and secures resources: the tenancy as the root compartment, nested compartments, groups and plain-English IAM policies that flow down, and quotas and budgets per compartment.',
  category: 'cloud-infrastructure',
  notation: 'archimate',
  canvas: { w: 1200, h: 660 },
  nodes: [
    { id: 'ten', kind: 'archimate:grouping', label: 'Tenancy (root compartment)', x: 500, y: 20, ...N },
    { id: 'net', kind: 'archimate:grouping', label: 'Compartment: Network', x: 160, y: 180, ...N, hidden: true },
    { id: 'apps', kind: 'archimate:grouping', label: 'Compartment: Apps', x: 500, y: 180, ...N, hidden: true },
    { id: 'sec', kind: 'archimate:grouping', label: 'Compartment: Security', x: 840, y: 180, ...N, hidden: true },
    { id: 'pay', kind: 'archimate:grouping', label: 'Compartment: Payroll', x: 380, y: 340, ...N, hidden: true },
    { id: 'hr', kind: 'archimate:grouping', label: 'Compartment: HR portal', x: 620, y: 340, ...N, hidden: true },
    { id: 'vcn', kind: 'archimate:communication-network', label: 'VCN: prod-vcn', x: 160, y: 340, ...N, hidden: true },
    { id: 'vm', kind: 'archimate:device', label: 'Instance: payroll-app', x: 290, y: 500, w: 180, h: 80, hidden: true },
    { id: 'db', kind: 'archimate:system-software', label: 'Autonomous DB: payroll', x: 490, y: 500, w: 190, h: 80, hidden: true },
    { id: 'grp', kind: 'archimate:business-role', label: 'Group: PayrollAdmins', x: 960, y: 360, w: 210, h: 80, hidden: true },
    { id: 'pol', kind: 'archimate:constraint', label: 'Allow group PayrollAdmins to manage all-resources in compartment Apps:Payroll', x: 900, y: 500, w: 280, h: 110, hidden: true },
  ],
  edges: [
    link('ten', 'net'), link('ten', 'apps'), link('ten', 'sec'), link('apps', 'pay'), link('apps', 'hr'), link('net', 'vcn'), link('pay', 'vm'), link('pay', 'db'),
    { id: 'grp-pay', from: 'grp', to: 'pay', kind: 'archimate:assignment', fromSide: 'left', toSide: 'right', hidden: true },
    { id: 'pol-grp', from: 'pol', to: 'grp', kind: 'archimate:association', fromSide: 'top', toSide: 'bottom', route: [[1040, 470], [1065, 470]], hidden: true },
  ],
  steps: [
    {
      id: 'tenancy', title: 'The tenancy is the root',
      caption: 'Your OCI account is a tenancy, and the tenancy is also the root compartment. Everything you create sits in it or in a compartment beneath it.',
      actions: [{ do: 'highlight', target: 'ten', colour: 'violet' }],
    },
    {
      id: 'compartments', title: 'Compartments organise and isolate',
      caption: 'Compartments are logical containers for resources, used to control access and track cost. They can nest up to six levels. Contoso separates network, applications and security.',
      actions: [{ do: 'show', target: ['net', 'apps', 'sec', 'ten-net', 'ten-apps', 'ten-sec'] }, { do: 'show', target: ['pay', 'hr', 'apps-pay', 'apps-hr'], at: 700 }],
    },
    {
      id: 'resources', title: 'Every resource in one compartment',
      caption: 'Each resource belongs to exactly one compartment, and resources in different compartments can still work together: the payroll instance uses a subnet in the Network compartment’s VCN.',
      actions: [{ do: 'show', target: ['vcn', 'vm', 'db', 'net-vcn', 'pay-vm', 'pay-db'] }],
    },
    {
      id: 'deny', title: 'No access by default',
      caption: 'Apart from tenancy administrators, nobody can do anything until a policy allows it. Access is granted to groups (and dynamic groups of resources), not to individual users.',
      actions: [{ do: 'show', target: 'grp' }, { do: 'badge', target: 'grp', text: 'No access yet', tone: 'warn', at: 400 }],
    },
    {
      id: 'policy', title: 'Policies read like sentences',
      caption: 'OCI policies are written in plain statements: a group, a verb (inspect, read, use or manage), a resource type or family, and where. This one lets PayrollAdmins manage everything in the Payroll compartment.',
      actions: [{ do: 'show', target: ['pol', 'pol-grp'] }, { do: 'draw', edge: 'grp-pay', at: 500 }, { do: 'packet', edge: 'grp-pay', label: 'manage', colour: 'lime', at: 800 }],
    },
    {
      id: 'inherit', title: 'Policies flow down',
      caption: 'A policy on a compartment also applies to every compartment inside it. A grant on Apps would cover both Payroll and the HR portal; this one on Apps:Payroll doesn’t reach HR.',
      actions: [{ do: 'badge', target: 'hr', text: 'Not covered', tone: 'ok' }, { do: 'badge', target: 'pay', text: 'Covered', tone: 'ok', at: 400 }],
    },
    {
      id: 'verbs', title: 'Verbs build up',
      caption: 'Each verb includes the ones below it: inspect lists resources, read also shows their details, use lets you work with existing resources, and manage adds creating and deleting.',
      actions: [{ do: 'highlight', target: 'pol', colour: 'cyan', pulse: true }],
    },
    {
      id: 'quota', title: 'Quotas and budgets by compartment',
      caption: 'Compartment quotas cap what can be created, such as no more than 20 OCPUs in Payroll, and budgets alert on spend per compartment. Moving a resource moves its cost and access with it.',
      actions: [{ do: 'badge', target: 'pay', text: 'Quota: 20 OCPUs', tone: 'warn' }],
    },
  ],
  transcript: 'Oracle Cloud Infrastructure tenancies and compartments as documented by Oracle: the tenancy as the root compartment, compartments nested up to six levels, resources in one compartment each, access denied unless a policy allows it, IAM policy statements with the verbs inspect, read, use and manage, inheritance to child compartments, groups and dynamic groups, and compartment quotas and budgets. Drawn in ArchiMate rather than vendor icons; Contoso is fictional.',
  related: { tools: ['iam-blueprint-generator', 'cloud-naming-generator', 'budget-alert-generator'], articles: ['cloud-naming-convention-azure-aws-gcp', 'cloud-budgets-and-alerts'], walkthroughs: ['cloud-resource-hierarchy', 'oci-iam-policy-evaluation', 'oci-landing-zone'] },
}
