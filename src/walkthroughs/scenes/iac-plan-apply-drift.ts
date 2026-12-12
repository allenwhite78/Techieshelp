import type { Scene } from '../types'

/**
 * No. 176 (handoff part 2 §3.11, no. 167): infrastructure as code with Terraform-style plan, apply and state,
 * then drift from a manual change and how the next plan finds it. Resource names are fictional.
 */
const B = { w: 180, h: 80 }
export const iacPlanApplyDrift: Scene = {
  slug: 'iac-plan-apply-drift',
  title: 'Infrastructure as code: plan, apply, drift',
  summary: 'Follow a change through infrastructure as code: code in Git, a plan that compares code, state and the real cloud, a reviewed apply with a state lock, then a manual portal change that the next plan catches as drift.',
  category: 'cloud-infrastructure',
  notation: 'archimate',
  canvas: { w: 1200, h: 620 },
  groups: [{ id: 'cloud', kind: 'archimate:grouping', label: 'Cloud subscription', x: 830, y: 200, w: 350, h: 390 }],
  nodes: [
    { id: 'eng', kind: 'archimate:business-actor', label: 'Engineer', x: 20, y: 40, ...B },
    { id: 'repo', kind: 'archimate:artifact', label: 'Code in Git', sublabel: 'main.tf · pull request', x: 260, y: 40, ...B },
    { id: 'plan', kind: 'archimate:application-process', label: 'Plan', sublabel: 'in the pipeline', x: 260, y: 250, ...B, hidden: true },
    { id: 'apply', kind: 'archimate:application-process', label: 'Apply', sublabel: 'after approval', x: 260, y: 470, ...B, hidden: true },
    { id: 'state', kind: 'archimate:data-object', label: 'State file', sublabel: 'remote backend, locked', x: 540, y: 360, ...B, hidden: true },
    { id: 'api', kind: 'archimate:technology-service', label: 'Cloud provider API', x: 540, y: 140, ...B, hidden: true },
    { id: 'vnet', kind: 'archimate:communication-network', label: 'Virtual network', sublabel: 'vnet-app-prod', x: 880, y: 240, ...B },
    { id: 'nsg', kind: 'archimate:system-software', label: 'Firewall rules', sublabel: 'nsg-app-prod', x: 880, y: 370, ...B },
    { id: 'st', kind: 'archimate:node', label: 'Storage account', sublabel: 'new', x: 880, y: 490, ...B, hidden: true },
    { id: 'ops', kind: 'archimate:business-actor', label: 'Someone in the portal', x: 1020, y: 40, w: 160, h: 80, hidden: true },
  ],
  edges: [
    { id: 'e-r', from: 'eng', to: 'repo', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'commit' },
    { id: 'r-p', from: 'repo', to: 'plan', kind: 'archimate:triggering', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'p-api', from: 'plan', to: 'api', kind: 'archimate:access', fromSide: 'right', toSide: 'left', route: [[440, 180]], hidden: true },
    { id: 'p-st', from: 'plan', to: 'state', kind: 'archimate:access', fromSide: 'right', toSide: 'left', route: [[480, 290], [480, 400]], hidden: true },
    { id: 'p-a', from: 'plan', to: 'apply', kind: 'archimate:triggering', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'a-api', from: 'apply', to: 'api', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'right', route: [[350, 585], [780, 585], [780, 180]], hidden: true },
    { id: 'a-st', from: 'apply', to: 'state', kind: 'archimate:access', fromSide: 'right', toSide: 'bottom', route: [[630, 510]], hidden: true },
    { id: 'api-c', from: 'api', to: 'vnet', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: [[820, 180], [820, 280]], hidden: true },
    { id: 'o-n', from: 'ops', to: 'nsg', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'right', route: [[1100, 410]], text: 'manual change', hidden: true },
  ],
  steps: [
    {
      id: 'code', title: 'The infrastructure is code',
      caption: 'The network, firewall rules and storage are described in Terraform files kept in Git. The engineer adds a storage account and opens a pull request instead of clicking in the portal.',
      actions: [{ do: 'packet', edge: 'e-r', label: '+ storage' }],
    },
    {
      id: 'plan', title: 'Plan: what would change',
      caption: 'The pipeline runs a plan. It reads the state file, asks the cloud API what really exists, and compares both with the code. The result is a readable diff: 1 to add, 0 to change, 0 to destroy.',
      actions: [{ do: 'show', target: ['plan', 'api', 'state', 'r-p', 'p-api', 'p-st'] }, { do: 'packet', edge: 'r-p', at: 300 }, { do: 'packet', edge: 'p-st', label: 'read', at: 800 }, { do: 'packet', edge: 'p-api', label: 'refresh', at: 800 }, { do: 'badge', target: 'plan', text: '+1 ~0 -0', tone: 'ok', at: 1500 }],
    },
    {
      id: 'review', title: 'Review before anything happens',
      caption: 'A colleague reviews the code and the plan output in the pull request. Nothing has touched the cloud yet, so a mistake here costs a comment, not an outage.',
      actions: [{ do: 'highlight', target: ['repo', 'plan'], colour: 'amber' }, { do: 'badge', target: 'repo', text: 'Approved', tone: 'ok', at: 600 }],
    },
    {
      id: 'apply', title: 'Apply, with the state locked',
      caption: 'On merge, apply runs the saved plan. It locks the state so no other run can change it at the same time, makes the API calls, then records the new storage account in state and releases the lock.',
      actions: [{ do: 'show', target: ['apply', 'p-a', 'a-api', 'a-st', 'api-c'] }, { do: 'packet', edge: 'p-a', at: 200 }, { do: 'badge', target: 'state', text: 'Locked', tone: 'warn', at: 500 }, { do: 'packet', edge: 'a-api', label: 'create', at: 900 }, { do: 'show', target: 'st', at: 1300 }, { do: 'packet', edge: 'a-st', label: 'update', at: 1500 }],
    },
    {
      id: 'drift', title: 'Drift: a change outside the code',
      caption: 'During an incident someone opens port 3389 on the firewall rules in the portal. The cloud now differs from both the code and the state. Nobody has to tell Terraform; it simply does not know yet.',
      actions: [{ do: 'show', target: ['ops', 'o-n'] }, { do: 'packet', edge: 'o-n', label: 'open 3389' }, { do: 'badge', target: 'nsg', text: 'Drifted', tone: 'fail', at: 900 }],
    },
    {
      id: 'detect', title: 'The next plan finds it',
      caption: 'The next plan, or a scheduled drift check, refreshes from the API and sees the extra rule. It proposes to remove it, because the code is the source of truth: 0 to add, 1 to change.',
      actions: [{ do: 'packet', edge: 'p-api', label: 'refresh' }, { do: 'badge', target: 'plan', text: '+0 ~1 -0', tone: 'warn', at: 700 }, { do: 'highlight', target: ['nsg', 'plan'], colour: 'rose' }],
    },
    {
      id: 'resolve', title: 'Put it back, or put it in code',
      caption: 'If the change was wrong, apply reverts it. If it was needed, add it to the code so the next plan agrees. Either way the code and the cloud match again, and Git shows who changed what and why.',
      actions: [{ do: 'packet', edge: 'a-api', label: 'revert' }, { do: 'badge', target: 'nsg', text: 'Matches code', tone: 'ok', at: 800 }],
    },
  ],
  transcript: 'The Terraform core workflow (write, plan, apply), state, remote backends and state locking, and drift detection through refresh, as described in HashiCorp’s Terraform documentation, explained in our own words. Bicep and OpenTofu follow similar ideas; Bicep uses what-if instead of a state file. Resource names are fictional.',
  related: { tools: ['iac-snippet-generator', 'cicd-pipeline-generator', 'cloud-naming-generator', 'ansible-snippet-generator', 'config-diff'], articles: ['terraform-vs-bicep-secure-defaults', 'secure-cicd-pipelines-github-actions-azure-devops'], walkthroughs: ['gitops-reconcile-loop', 'cicd-pipeline-stages', 'azure-policy-effects'] },
}
