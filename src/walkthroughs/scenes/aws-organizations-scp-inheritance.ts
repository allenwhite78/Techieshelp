import type { Scene } from '../types'

/**
 * No. 74 (handoff part 2 §3.3): AWS Organizations, OUs and SCP inheritance. SCPs set the maximum permissions and
 * never grant; an explicit deny at any level in the path wins; allow-list SCPs need an Allow at every level; the
 * management account and service-linked roles are not affected; RCPs do the same for resources. Official AWS
 * Architecture Icons; the organisation is fictional (Contoso).
 */
const R = { w: 150, h: 104 }
export const awsOrganizationsScpInheritance: Scene = {
  slug: 'aws-organizations-scp-inheritance',
  title: 'AWS Organizations, OUs and SCP inheritance',
  summary: 'How service control policies flow down an AWS organisation: the root, OUs and accounts, why an SCP never grants anything, how a deny on an OU blocks even an administrator, and the accounts and roles SCPs don’t touch.',
  category: 'cloud-infrastructure',
  notation: 'aws',
  canvas: { w: 1200, h: 720 },
  groups: [
    { id: 'ou-w', kind: 'zone', label: 'Workloads OU', x: 30, y: 170, w: 720, h: 530 },
    { id: 'acc-p', kind: 'aws:grp-account', label: 'Payments prod', x: 60, y: 350, w: 320, h: 320 },
    { id: 'acc-d', kind: 'aws:grp-account', label: 'Payments dev', x: 400, y: 350, w: 320, h: 320 },
    { id: 'ou-s', kind: 'zone', label: 'Sandbox OU', x: 790, y: 170, w: 380, h: 530 },
    { id: 'acc-s', kind: 'aws:grp-account', label: 'Sandbox', x: 820, y: 350, w: 320, h: 320 },
  ],
  nodes: [
    { id: 'root', kind: 'aws:organizations', label: 'Root', sublabel: 'SCP: FullAWSAccess', x: 525, y: 20, w: 170, h: 120 },
    { id: 'scp-w', kind: 'aws:permissions', label: 'SCP: deny outside eu-west-2', x: 300, y: 205, w: 190, h: 120, hidden: true },
    { id: 'role-p', kind: 'aws:role', label: 'Admin role', sublabel: 'AdministratorAccess', x: 145, y: 410, ...R },
    { id: 'scp-p', kind: 'aws:permissions', label: 'SCP: deny stopping CloudTrail', x: 135, y: 545, w: 170, h: 110, hidden: true },
    { id: 'role-d', kind: 'aws:role', label: 'Developer role', x: 485, y: 410, ...R },
    { id: 'role-s', kind: 'aws:role', label: 'Admin role', x: 905, y: 410, ...R },
  ],
  edges: [
    { id: 'r-w', from: 'root', to: 'scp-w', kind: 'net:flow', fromSide: 'left', toSide: 'top', hidden: true, text: 'inherits' },
    { id: 'r-s', from: 'root', to: 'role-s', kind: 'net:flow', fromSide: 'right', toSide: 'top', text: 'inherits' },
    { id: 'w-p', from: 'scp-w', to: 'role-p', kind: 'net:flow', fromSide: 'left', toSide: 'top', hidden: true },
    { id: 'w-d', from: 'scp-w', to: 'role-d', kind: 'net:flow', fromSide: 'right', toSide: 'top', hidden: true },
  ],
  steps: [
    {
      id: 'org', title: 'One organisation, many accounts',
      caption: 'AWS Organizations groups accounts under a root, in organisational units (OUs) that can nest. Accounts are the hard boundary between workloads; OUs let you manage similar accounts together.',
      actions: [{ do: 'highlight', target: 'root', colour: 'violet' }],
    },
    {
      id: 'ceiling', title: 'SCPs set a ceiling',
      caption: 'A service control policy (SCP) limits the most that users and roles in an account can ever do. It grants nothing: IAM policies still have to allow each action. By default the root has FullAWSAccess, which limits nothing.',
      actions: [{ do: 'badge', target: 'root', text: 'Limits, never grants', at: 300 }, { do: 'packet', edge: 'r-s', label: 'inherits', at: 800 }],
    },
    {
      id: 'ou-scp', title: 'Attach a deny to an OU',
      caption: 'Contoso attaches an SCP to the Workloads OU that denies actions outside the eu-west-2 Region (with exceptions for global services). It applies to every account in the OU, including accounts added later.',
      actions: [{ do: 'show', target: 'scp-w' }, { do: 'draw', edge: 'r-w', at: 300 }, { do: 'draw', edge: 'w-p', at: 600 }, { do: 'draw', edge: 'w-d', at: 600 }, { do: 'packet', edge: 'w-p', label: 'applies', at: 900 }, { do: 'packet', edge: 'w-d', label: 'applies', at: 900 }],
    },
    {
      id: 'denied', title: 'An administrator is still denied',
      caption: 'The prod admin tries to launch an instance in us-east-1. IAM allows it (AdministratorAccess), but the OU’s SCP denies it, and an explicit deny anywhere on the path from root to account wins.',
      actions: [{ do: 'badge', target: 'role-p', text: 'RunInstances us-east-1', place: 'top-left' }, { do: 'highlight', target: 'scp-w', colour: 'rose', pulse: true, at: 900 }, { do: 'badge', target: 'scp-w', text: 'Denied', tone: 'fail', at: 1500 }],
    },
    {
      id: 'allowed', title: 'Allowed in the approved Region',
      caption: 'The same action in eu-west-2 passes: nothing on the path denies it, and the IAM policy allows it. The effective permission is what both the SCPs and IAM allow.',
      actions: [{ do: 'badge', target: 'role-p', text: 'RunInstances eu-west-2', place: 'top-left' }, { do: 'badge', target: 'scp-w', text: 'No deny', tone: 'ok', at: 900 }],
    },
    {
      id: 'account', title: 'Account-level SCPs add to it',
      caption: 'SCPs can also attach to one account. Prod gets one that stops anyone turning off CloudTrail. Prod’s limits are now the root’s, the OU’s and its own, combined; dev is unaffected.',
      actions: [{ do: 'show', target: 'scp-p' }, { do: 'highlight', target: ['root', 'scp-w', 'scp-p'], colour: 'amber', at: 400 }],
    },
    {
      id: 'branch', title: 'Other branches are untouched',
      caption: 'The Sandbox OU isn’t under Workloads, so the Region deny doesn’t apply there. If you use allow-list SCPs instead of FullAWSAccess, each action needs an Allow at every level: root, each OU and the account.',
      actions: [{ do: 'highlight', target: 'role-s', colour: 'lime' }, { do: 'badge', target: 'role-s', text: 'Any Region', tone: 'ok', at: 600 }],
    },
    {
      id: 'exceptions', title: 'What SCPs don’t cover',
      caption: 'SCPs don’t affect the management account or service-linked roles, so keep workloads out of the management account. Resource control policies (RCPs) set a similar ceiling on what can be done to resources, such as S3 buckets.',
      actions: [{ do: 'badge', target: 'root', text: 'Management account exempt', tone: 'warn' }],
    },
  ],
  transcript: 'AWS Organizations service control policies as documented by AWS: SCPs restrict but don’t grant permissions; FullAWSAccess is attached by default; an explicit deny at any level applies to all accounts below it; allow-list strategies need an Allow at every level; the management account and service-linked roles aren’t affected; resource control policies restrict resources. Explained in our own words with official AWS Architecture Icons; Contoso is fictional.',
  related: { tools: ['iam-blueprint-generator', 'cloud-naming-generator'], articles: ['cloud-tagging-strategy', 'cloud-naming-convention-azure-aws-gcp'], walkthroughs: ['aws-iam-policy-evaluation', 'aws-control-tower-landing-zone', 'cloud-policy-evaluation-overview'] },
}
