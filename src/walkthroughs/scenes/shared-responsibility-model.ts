import type { Node, Scene } from '../types'

/**
 * No. 174 (handoff part 2 §3.11, no. 165): the shared responsibility model across on-premises, IaaS, PaaS
 * and SaaS. Six layers per column; each box says who owns it. Three things are always the customer's.
 */
const ROWS: [string, string][] = [
  ['archimate:data-object', 'Data and content'],
  ['archimate:business-role', 'Accounts and identities'],
  ['archimate:application-component', 'Applications'],
  ['archimate:system-software', 'Operating system and runtime'],
  ['archimate:communication-network', 'Network controls'],
  ['archimate:facility', 'Hosts, network and datacentre'],
]
const OWNER: Record<string, string[]> = {
  op: ['You', 'You', 'You', 'You', 'You', 'You'],
  iaas: ['You', 'You', 'You', 'You', 'You', 'Provider'],
  paas: ['You', 'You', 'Shared', 'Provider', 'Shared', 'Provider'],
  saas: ['You', 'You', 'Provider', 'Provider', 'Provider', 'Provider'],
}
const COLS: [string, string][] = [['op', 'On-premises'], ['iaas', 'IaaS'], ['paas', 'PaaS'], ['saas', 'SaaS']]
const nodes: Node[] = COLS.flatMap(([c], ci) =>
  ROWS.map(([kind, label], ri) => ({ id: `${c}${ri}`, kind, label, sublabel: OWNER[c][ri], x: 30 + ci * 292, y: 70 + ri * 88, w: 256, h: 72, hidden: ci > 0 }) as Node),
)
const col = (c: string) => ROWS.map((_, r) => `${c}${r}`)
const who = (c: string, w: string) => ROWS.map((_, r) => `${c}${r}`).filter((_, r) => OWNER[c][r] === w)

export const sharedResponsibilityModel: Scene = {
  slug: 'shared-responsibility-model',
  title: 'The shared responsibility model',
  summary: 'Who secures what in the cloud: the same six layers on-premises, in IaaS, PaaS and SaaS, showing what moves to the provider at each step and the three things that always stay with you.',
  category: 'cloud-infrastructure',
  notation: 'archimate',
  canvas: { w: 1200, h: 620 },
  groups: COLS.map(([c, label], ci) => ({ id: `g-${c}`, kind: 'archimate:grouping' as const, label, x: 18 + ci * 292, y: 30, w: 280, h: 570, hidden: ci > 0 })),
  nodes,
  edges: [],
  steps: [
    {
      id: 'onprem', title: 'On-premises: all yours',
      caption: 'In your own datacentre you own every layer, from the building and hardware up to the data. Every patch, firewall rule and badge reader is your job.',
      actions: [{ do: 'highlight', target: col('op'), colour: 'violet' }],
    },
    {
      id: 'iaas', title: 'IaaS: the provider takes the physical layer',
      caption: 'With virtual machines the provider runs the datacentre, hosts and physical network. You still patch the operating system, configure network security groups and run the apps.',
      actions: [{ do: 'show', target: ['g-iaas', ...col('iaas')] }, { do: 'highlight', target: who('iaas', 'Provider'), colour: 'cyan' }, { do: 'highlight', target: who('iaas', 'You'), colour: 'violet' }],
    },
    {
      id: 'paas', title: 'PaaS: the OS goes too',
      caption: 'On a platform service the provider patches the operating system and runtime. Applications and network controls become shared: you configure them, the provider secures what sits underneath.',
      actions: [{ do: 'show', target: ['g-paas', ...col('paas')] }, { do: 'highlight', target: who('paas', 'Provider'), colour: 'cyan' }, { do: 'highlight', target: who('paas', 'Shared'), colour: 'amber' }, { do: 'highlight', target: who('paas', 'You'), colour: 'violet' }],
    },
    {
      id: 'saas', title: 'SaaS: you run almost nothing',
      caption: 'With software as a service, such as Microsoft 365 or Salesforce, the provider runs the application itself. What you configure is who can sign in, what they can share and how data is kept.',
      actions: [{ do: 'show', target: ['g-saas', ...col('saas')] }, { do: 'highlight', target: who('saas', 'Provider'), colour: 'cyan' }, { do: 'highlight', target: who('saas', 'You'), colour: 'violet' }],
    },
    {
      id: 'always', title: 'Always yours',
      caption: 'Whatever the model, your data, your accounts and identities, and the devices people use to reach them stay your responsibility. No provider decides who in your organisation should see a file.',
      actions: [{ do: 'dim', except: ['op0', 'op1', 'iaas0', 'iaas1', 'paas0', 'paas1', 'saas0', 'saas1'] }, { do: 'highlight', target: ['op0', 'op1', 'iaas0', 'iaas1', 'paas0', 'paas1', 'saas0', 'saas1'], colour: 'violet', pulse: true }],
    },
    {
      id: 'gaps', title: 'Where incidents happen',
      caption: 'Most cloud breaches come from the customer side of the line: a public storage bucket, an open management port, an account without MFA. Knowing which side you are on tells you what to check.',
      actions: [{ do: 'badge', target: 'iaas4', text: 'Open port', tone: 'fail' }, { do: 'badge', target: 'saas1', text: 'No MFA', tone: 'fail', at: 400 }, { do: 'badge', target: 'paas0', text: 'Public share', tone: 'fail', at: 800 }],
    },
  ],
  transcript: 'The shared responsibility model as described by Microsoft (“Shared responsibility in the cloud”) and AWS (“Shared Responsibility Model”), explained in our own words: the provider is always responsible for the physical datacentre, hosts and network; the customer always keeps data, accounts and identities, and devices; operating systems, applications and network controls move between them depending on IaaS, PaaS or SaaS. Exact splits vary by service.',
  related: { tools: ['cloud-service-selector', 'compliance-readiness-mapper', 'well-architected-checklist'], articles: ['choosing-cloud-compute-aws-azure-gcp', 'cloud-vs-on-premises-tco-comparison'], walkthroughs: ['vms-containers-serverless', 'zero-trust-request-path', 'azure-landing-zone'] },
}
