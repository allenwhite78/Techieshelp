import type { Scene } from '../types'

/**
 * No. 179 (handoff part 2 §3.11, no. 170): FinOps cost allocation from resource tags to showback: a tag policy,
 * the billing export, untagged spend, splitting shared costs and team reports. Teams and amounts are fictional.
 */
const B = { w: 180, h: 80 }
export const finopsCostAllocation: Scene = {
  slug: 'finops-cost-allocation',
  title: 'FinOps: cost allocation and showback',
  summary: 'How a cloud bill becomes a cost per team: a tagging policy, tagged resources, the daily billing export, finding untagged spend, splitting shared costs fairly, and showback reports that teams can act on.',
  category: 'cloud-infrastructure',
  notation: 'archimate',
  canvas: { w: 1200, h: 620 },
  nodes: [
    { id: 'pol', kind: 'archimate:principle', label: 'Tag policy', sublabel: 'cost-centre · app · env', x: 20, y: 40, ...B },
    { id: 'res', kind: 'archimate:node', label: 'Cloud resources', sublabel: 'VMs, databases, storage', x: 20, y: 250, ...B },
    { id: 'exp', kind: 'archimate:data-object', label: 'Billing export', sublabel: 'daily, line by line', x: 270, y: 250, ...B, hidden: true },
    { id: 'alloc', kind: 'archimate:application-process', label: 'Allocate', sublabel: 'by tag, then rules', x: 520, y: 250, ...B, hidden: true },
    { id: 'untag', kind: 'archimate:data-object', label: 'Untagged', sublabel: '£14,000 a month', x: 520, y: 450, ...B, hidden: true },
    { id: 'shared', kind: 'archimate:data-object', label: 'Shared costs', sublabel: 'network, support, security', x: 520, y: 40, ...B, hidden: true },
    { id: 'tA', kind: 'archimate:business-object', label: 'Payments team', sublabel: '£41,000', x: 790, y: 120, ...B, hidden: true },
    { id: 'tB', kind: 'archimate:business-object', label: 'Data platform', sublabel: '£63,000', x: 790, y: 250, ...B, hidden: true },
    { id: 'tC', kind: 'archimate:business-object', label: 'Web team', sublabel: '£22,000', x: 790, y: 380, ...B, hidden: true },
    { id: 'rep', kind: 'archimate:application-service', label: 'Showback reports', sublabel: 'per team, monthly', x: 1010, y: 250, w: 170, h: 80, hidden: true },
  ],
  edges: [
    { id: 'p-r', from: 'pol', to: 'res', kind: 'archimate:influence', fromSide: 'bottom', toSide: 'top', route: 'straight', text: 'enforced' },
    { id: 'r-e', from: 'res', to: 'exp', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'e-a', from: 'exp', to: 'alloc', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'a-u', from: 'alloc', to: 'untag', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 's-a', from: 'shared', to: 'alloc', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'a-A', from: 'alloc', to: 'tA', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: [[730, 290], [730, 160]], hidden: true },
    { id: 'a-B', from: 'alloc', to: 'tB', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'a-C', from: 'alloc', to: 'tC', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: [[730, 290], [730, 420]], hidden: true },
    { id: 'B-r', from: 'tB', to: 'rep', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'policy', title: 'Agree the tags',
      caption: 'Finance and engineering agree a small set of required tags: cost-centre, app and env. A cloud policy denies, or flags, any new resource created without them.',
      actions: [{ do: 'packet', edge: 'p-r', label: 'required tags' }, { do: 'badge', target: 'res', text: 'cost-centre=CC4102', tone: 'ok', at: 800 }],
    },
    {
      id: 'export', title: 'The billing export',
      caption: 'The provider writes a daily export with one line per resource, meter and day, including each resource’s tags. That file, not the portal’s charts, is the raw material for allocation.',
      actions: [{ do: 'show', target: ['exp', 'r-e'] }, { do: 'packet', edge: 'r-e', label: 'cost lines' }],
    },
    {
      id: 'bytag', title: 'Allocate by tag',
      caption: 'Each cost line goes to the team named in its cost-centre tag. Most of the bill lands cleanly this way.',
      actions: [{ do: 'show', target: ['alloc', 'e-a', 'tA', 'tB', 'tC', 'a-A', 'a-B', 'a-C'] }, { do: 'packet', edge: 'e-a' }, { do: 'packet', edge: 'a-A', at: 600 }, { do: 'packet', edge: 'a-B', at: 600 }, { do: 'packet', edge: 'a-C', at: 600 }],
    },
    {
      id: 'untagged', title: 'Untagged spend',
      caption: 'Some lines have no usable tag: older resources, marketplace items, a misspelt CostCenter. Report it as its own bucket with a named owner and drive it down, rather than hiding it inside a team.',
      actions: [{ do: 'show', target: ['untag', 'a-u'] }, { do: 'packet', edge: 'a-u' }, { do: 'badge', target: 'untag', text: '11% of the bill', tone: 'warn', at: 700 }],
    },
    {
      id: 'shared', title: 'Split shared costs',
      caption: 'Some costs serve everyone: the hub network, support plans, security tooling. Split them by a rule everyone accepts, such as each team’s share of direct spend, and publish the rule.',
      actions: [{ do: 'show', target: ['shared', 's-a'] }, { do: 'packet', edge: 's-a', label: 'by share of spend' }, { do: 'morph', target: 'tB', to: { sublabel: '£63,000 + £6,800 shared' }, at: 900 }],
    },
    {
      id: 'showback', title: 'Showback',
      caption: 'Each team gets a monthly report of its own costs, trend and top services. Showback informs without moving money; chargeback goes further and bills the cost to the team’s budget.',
      actions: [{ do: 'show', target: ['rep', 'B-r'] }, { do: 'packet', edge: 'B-r' }, { do: 'badge', target: 'rep', text: 'Up 18% on last month', tone: 'warn', at: 800 }],
    },
    {
      id: 'act', title: 'Teams act on it',
      caption: 'The data platform team sees the jump, finds idle clusters from a finished project and shuts them down. Allocation matters because people optimise what they can see is theirs.',
      actions: [{ do: 'highlight', target: ['tB', 'rep'], colour: 'lime' }, { do: 'badge', target: 'tB', text: '−£9,000 a month', tone: 'ok' }],
    },
  ],
  transcript: 'Cost allocation, tagging, shared-cost splitting, showback and chargeback as described in the FinOps Foundation’s FinOps Framework capabilities, explained in our own words. Team names and amounts are fictional.',
  related: { tools: ['tag-strategy-builder', 'idle-resource-finder', 'budget-alert-generator', 'unit-economics-calculator'], articles: ['cloud-tagging-strategy', 'cloud-budgets-and-alerts', 'cloud-unit-economics'], walkthroughs: ['azure-management-hierarchy', 'vms-containers-serverless'] },
}
