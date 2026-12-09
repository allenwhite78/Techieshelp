import type { Scene } from '../types'

/**
 * No. 75 (handoff part 2 §3.3): an AWS Control Tower landing zone build-out. The management account, the Security
 * OU with the Log Archive and Audit accounts, IAM Identity Center, preventive, detective and proactive controls,
 * Account Factory vending a new account with CloudTrail and Config, a detective control finding, and drift. Official
 * AWS Architecture Icons; account names are fictional (Contoso).
 */
const N = { w: 140, h: 104 }
export const awsControlTowerLandingZone: Scene = {
  slug: 'aws-control-tower-landing-zone',
  title: 'AWS Control Tower landing zone',
  summary: 'How AWS Control Tower sets up a multi-account landing zone: shared log archive and audit accounts, single sign-on, preventive, detective and proactive controls, and Account Factory creating new accounts with logging already on.',
  category: 'cloud-infrastructure',
  notation: 'aws',
  canvas: { w: 1200, h: 700 },
  groups: [
    { id: 'mgmt', kind: 'aws:grp-account', label: 'Management account', x: 20, y: 30, w: 340, h: 640 },
    { id: 'sec', kind: 'zone', label: 'Security OU', x: 400, y: 30, w: 780, h: 290, hidden: true },
    { id: 'log', kind: 'aws:grp-account', label: 'Log Archive', x: 430, y: 80, w: 340, h: 210, hidden: true },
    { id: 'audit', kind: 'aws:grp-account', label: 'Audit', x: 810, y: 80, w: 340, h: 210, hidden: true },
    { id: 'wl', kind: 'zone', label: 'Workloads OU', x: 400, y: 370, w: 780, h: 300, hidden: true },
    { id: 'new', kind: 'aws:grp-account', label: 'Payments dev (new)', x: 430, y: 420, w: 400, h: 220, hidden: true },
  ],
  nodes: [
    { id: 'ct', kind: 'aws:control-tower', label: 'Landing zone', x: 60, y: 90, ...N },
    { id: 'idc', kind: 'aws:identity-center', label: 'Single sign-on', x: 200, y: 90, ...N, hidden: true },
    { id: 'af', kind: 'aws:control-tower', label: 'Account Factory', x: 60, y: 480, ...N, hidden: true },
    { id: 'logs', kind: 'aws:s3', label: 'Central logs', x: 530, y: 140, ...N, hidden: true },
    { id: 'sns', kind: 'aws:sns', label: 'Security notifications', x: 910, y: 140, ...N, hidden: true },
    { id: 'trail', kind: 'aws:cloudtrail', label: 'Org trail', x: 470, y: 480, ...N, hidden: true },
    { id: 'cfg', kind: 'aws:config', label: 'Config rules', x: 650, y: 480, ...N, hidden: true },
  ],
  edges: [
    { id: 'af-new', from: 'af', to: 'trail', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'vend account', hidden: true },
    { id: 't-l', from: 'trail', to: 'logs', kind: 'net:flow', fromSide: 'top', toSide: 'bottom', hidden: true },
    { id: 'c-l', from: 'cfg', to: 'logs', kind: 'net:flow', fromSide: 'top', toSide: 'bottom', offset: [0, 30], hidden: true },
    { id: 'c-s', from: 'cfg', to: 'sns', kind: 'net:flow', fromSide: 'right', toSide: 'bottom', hidden: true },
  ],
  steps: [
    {
      id: 'start', title: 'A landing zone from one place',
      caption: 'A landing zone is a ready-made, well-governed multi-account setup. AWS Control Tower builds and runs one from the organisation’s management account, using AWS Organizations, IAM Identity Center, CloudTrail and Config.',
      actions: [{ do: 'highlight', target: 'ct', colour: 'violet' }],
    },
    {
      id: 'shared', title: 'Shared accounts for security',
      caption: 'It creates a Security OU with two shared accounts. Log Archive holds the logs from every account in one place. Audit gives the security team read and write access across accounts and gathers notifications.',
      actions: [{ do: 'show', target: ['sec', 'log', 'audit'] }, { do: 'show', target: ['logs', 'sns'], at: 500 }],
    },
    {
      id: 'sso', title: 'One sign-in for every account',
      caption: 'People sign in once through IAM Identity Center, connected to your identity provider, and choose an account and permission set. Nobody needs IAM users with long-lived passwords in each account.',
      actions: [{ do: 'show', target: 'idc' }, { do: 'highlight', target: 'idc', colour: 'cyan', at: 400 }],
    },
    {
      id: 'controls', title: 'Controls in three styles',
      caption: 'Controls (once called guardrails) are rules for OUs. Preventive ones block actions with SCPs or RCPs, detective ones find problems with Config rules, and proactive ones check resources before CloudFormation creates them.',
      actions: [{ do: 'show', target: 'wl' }, { do: 'badge', target: 'ct', text: 'Preventive · detective · proactive' }],
    },
    {
      id: 'vend', title: 'Account Factory makes an account',
      caption: 'A team needs a new account. Account Factory creates it in the chosen OU with the baseline applied: SSO access, the OU’s controls, and CloudTrail and Config switched on and pointed at the central log bucket.',
      actions: [{ do: 'show', target: ['af', 'new'] }, { do: 'show', target: ['trail', 'cfg'], at: 500 }, { do: 'draw', edge: 'af-new', at: 700 }, { do: 'packet', edge: 'af-new', label: 'baseline', colour: 'violet', at: 1000 }],
    },
    {
      id: 'logging', title: 'Logs land centrally',
      caption: 'From its first minute, the new account’s API activity (CloudTrail) and resource configuration (Config) flow to the Log Archive account, where the account’s own admins can’t delete them.',
      actions: [{ do: 'draw', edge: 't-l' }, { do: 'draw', edge: 'c-l' }, { do: 'packet', edge: 't-l', label: 'API events', at: 300 }, { do: 'packet', edge: 'c-l', label: 'config', at: 300 }],
    },
    {
      id: 'detect', title: 'A detective control fires',
      caption: 'A developer allows public read access on an S3 bucket. A detective control, an AWS Config rule, flags it as non-compliant; it shows on the Control Tower dashboard and in the Audit account’s notifications.',
      actions: [{ do: 'draw', edge: 'c-s' }, { do: 'packet', edge: 'c-s', label: 'non-compliant', colour: 'amber', at: 300 }, { do: 'badge', target: 'sns', text: 'Finding raised', tone: 'warn', at: 1300 }],
    },
    {
      id: 'drift', title: 'Change it through Control Tower',
      caption: 'Changing the landing zone’s resources by hand, such as moving an account between OUs outside Control Tower, causes drift that must be repaired. Customise through Control Tower’s own options, such as Account Factory for Terraform.',
      actions: [{ do: 'highlight', target: ['ct', 'af'], colour: 'amber' }],
    },
  ],
  transcript: 'AWS Control Tower as documented by AWS: a landing zone with a Security OU containing the Log Archive and Audit accounts, IAM Identity Center, preventive (SCP and RCP), detective (AWS Config) and proactive (CloudFormation hook) controls, Account Factory, centralised CloudTrail and Config logging, aggregated notifications in the Audit account, and drift. Explained in our own words with official AWS Architecture Icons; Contoso’s accounts are fictional.',
  related: { tools: ['cloud-naming-generator', 'tag-strategy-builder'], articles: ['cloud-tagging-strategy', 'cloud-naming-convention-azure-aws-gcp'], walkthroughs: ['aws-organizations-scp-inheritance', 'cloud-landing-zones-compared', 'azure-landing-zone'] },
}
