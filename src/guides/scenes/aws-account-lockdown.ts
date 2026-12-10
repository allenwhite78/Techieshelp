import type { Scene } from '../../walkthroughs/types'

/** G1 #5 AWS new-account lockdown: root locked away, admin through Identity Center, trail, GuardDuty, S3 BPA. AWS icons. */
export const awsAccountLockdownScene: Scene = {
  slug: 'guide-aws-account-lockdown',
  title: 'A locked-down AWS account',
  summary: 'The root user is locked away with MFA, daily admin goes through IAM Identity Center, and CloudTrail, GuardDuty, S3 Block Public Access and a budget watch the account.',
  category: 'cloud-infrastructure',
  notation: 'aws',
  canvas: { w: 1150, h: 620 },
  groups: [{ id: 'account', kind: 'aws:grp-account', label: 'AWS account', x: 300, y: 20, w: 830, h: 580 }],
  nodes: [
    { id: 'root', kind: 'aws:users', label: 'Root user', sublabel: 'MFA ×2, no keys', x: 40, y: 60, w: 180, h: 104 },
    { id: 'admin', kind: 'aws:users', label: 'You (admin)', sublabel: 'profile {{profile}}', x: 40, y: 300, w: 180, h: 104, hidden: true },
    { id: 'idc', kind: 'aws:identity-center', label: 'IAM Identity Center', sublabel: '{{region}}', x: 360, y: 300, w: 190, h: 104, hidden: true },
    { id: 'role', kind: 'aws:role', label: 'AdministratorAccess', sublabel: 'temporary credentials', x: 620, y: 300, w: 190, h: 104, hidden: true },
    { id: 'budget', kind: 'aws:cloudwatch', label: 'Budget alert', sublabel: '{{budgetAmount}} USD / month', x: 360, y: 60, w: 190, h: 104, hidden: true },
    { id: 'cloudtrail', kind: 'aws:cloudtrail', label: '{{trailName}}', sublabel: 'all Regions, validated', x: 880, y: 60, w: 200, h: 104, hidden: true },
    { id: 'guardduty', kind: 'aws:guardduty', label: 'GuardDuty', sublabel: 'every Region', x: 880, y: 300, w: 200, h: 104, hidden: true },
    { id: 's3', kind: 'aws:s3', label: 'S3', sublabel: 'Block Public Access: all on', x: 620, y: 480, w: 190, h: 104, hidden: true },
  ],
  edges: [
    { id: 'admin-idc', from: 'admin', to: 'idc', kind: 'net:flow', route: 'straight', text: 'sign in + MFA', hidden: true },
    { id: 'idc-role', from: 'idc', to: 'role', kind: 'net:flow', route: 'straight', hidden: true },
    { id: 'role-ct', from: 'role', to: 'cloudtrail', kind: 'net:flow', route: 'straight', text: 'every API call', hidden: true },
    { id: 'ct-gd', from: 'cloudtrail', to: 'guardduty', kind: 'net:flow', route: 'straight', hidden: true },
  ],
  steps: [
    { id: 'root', title: 'Root locked away', caption: 'The root user has a unique password, a group email, two MFA devices and no access keys, and isn’t used day to day.', actions: [{ do: 'badge', target: 'root', text: 'MFA ✓ keys 0', tone: 'ok', sticky: true }] },
    { id: 'idc', title: 'Admin through Identity Center', caption: 'You sign in through IAM Identity Center with MFA and receive temporary AdministratorAccess credentials, in the console and the CLI.', actions: [{ do: 'show', target: ['admin', 'idc', 'role', 'admin-idc', 'idc-role'] }, { do: 'packet', edge: 'admin-idc', label: 'SSO', at: 600 }, { do: 'packet', edge: 'idc-role', label: 'temp creds', colour: 'lime', at: 1800 }] },
    { id: 'budget', title: 'A budget that emails you', caption: 'A monthly cost budget alerts at 80% of the amount you set, long before the invoice arrives.', actions: [{ do: 'show', target: 'budget' }] },
    { id: 'trail', title: 'Every call recorded', caption: 'A multi-Region CloudTrail trail with log file validation records every API call to S3.', actions: [{ do: 'show', target: ['cloudtrail', 'role-ct'] }, { do: 'packet', edge: 'role-ct', label: 'API call', at: 600 }] },
    { id: 'guardduty', title: 'Threats watched everywhere', caption: 'GuardDuty runs in every Region, analysing CloudTrail, network and DNS activity, including any use of root.', actions: [{ do: 'show', target: ['guardduty', 'ct-gd'] }, { do: 'packet', edge: 'ct-gd', label: 'events', colour: 'amber', at: 600 }] },
    { id: 's3', title: 'No public buckets', caption: 'Account-level S3 Block Public Access overrides any bucket or object setting that would make data public.', actions: [{ do: 'show', target: 's3' }, { do: 'badge', target: 's3', text: 'Public: blocked', tone: 'ok', sticky: true, at: 500 }] },
  ],
  related: {},
}
