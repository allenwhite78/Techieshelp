import type { Scene } from '../types'

/**
 * No. 83 (handoff part 2 §3.3): cross-account access with AWS STS role assumption. A role in the target account
 * with a trust policy, the caller's own permission to call sts:AssumeRole, temporary credentials and session
 * duration, acting as the role, CloudTrail in both accounts, ExternalId for third parties, and role chaining's one-hour
 * limit. Official AWS Architecture Icons; account names are fictional.
 */
const N = { w: 160, h: 110 }
export const awsCrossAccountSts: Scene = {
  slug: 'aws-cross-account-sts',
  title: 'Cross-account access with STS role assumption',
  summary: 'How one AWS account safely acts in another: a role with a trust policy, permission to assume it, AWS STS issuing temporary credentials, what the session can do, how it’s logged, and ExternalId for third parties.',
  category: 'cloud-infrastructure',
  notation: 'aws',
  canvas: { w: 1200, h: 680 },
  groups: [
    { id: 'tools', kind: 'aws:grp-account', label: 'Tooling account 111111111111', x: 20, y: 30, w: 470, h: 620 },
    { id: 'prod', kind: 'aws:grp-account', label: 'Prod account 222222222222', x: 710, y: 30, w: 470, h: 620 },
  ],
  nodes: [
    { id: 'ci', kind: 'aws:role', label: 'CI pipeline role', sublabel: 'may assume DeployRole', x: 155, y: 110, ...N },
    { id: 'sts', kind: 'aws:sts', label: 'Security Token Service', x: 520, y: 290, w: 160, h: 120 },
    { id: 'deploy', kind: 'aws:role', label: 'DeployRole', sublabel: 'trusts the CI role', x: 865, y: 110, ...N },
    { id: 'bucket', kind: 'aws:s3', label: 'Release bucket', x: 865, y: 460, ...N },
    { id: 't1', kind: 'aws:cloudtrail', label: 'Trail', x: 300, y: 460, w: 140, h: 104, hidden: true },
    { id: 't2', kind: 'aws:cloudtrail', label: 'Trail', x: 1030, y: 460, w: 140, h: 104, hidden: true },
  ],
  edges: [
    { id: 'ci-sts', from: 'ci', to: 'sts', kind: 'net:flow', fromSide: 'right', toSide: 'top', offset: [0, -30] },
    { id: 'sts-d', from: 'sts', to: 'deploy', kind: 'net:flow', fromSide: 'top', toSide: 'left', offset: [30, 0] },
    { id: 'ci-b', from: 'ci', to: 'bucket', kind: 'net:flow', fromSide: 'bottom', toSide: 'bottom', route: [[235, 630], [945, 630]], text: 'acting as DeployRole', hidden: true },
  ],
  steps: [
    {
      id: 'why', title: 'No users in the other account',
      caption: 'The CI pipeline in the tooling account needs to deploy into prod. Rather than create IAM users and keys in prod, prod defines a role that the tooling account is allowed to take on for a while.',
      actions: [{ do: 'highlight', target: ['ci', 'deploy'], colour: 'violet' }],
    },
    {
      id: 'trust', title: 'The trust policy says who',
      caption: 'DeployRole’s trust policy names the CI role in account 111111111111 as a principal allowed to call sts:AssumeRole. Its permission policy says what the role can do in prod: upload to the release bucket.',
      actions: [{ do: 'badge', target: 'deploy', text: 'Trust: CI role only', tone: 'ok' }],
    },
    {
      id: 'both', title: 'Both sides must agree',
      caption: 'Trust alone isn’t enough. The CI role’s own policy in the tooling account must also allow sts:AssumeRole on DeployRole’s ARN. Either side can revoke access on its own.',
      actions: [{ do: 'badge', target: 'ci', text: 'Allow sts:AssumeRole', tone: 'ok' }],
    },
    {
      id: 'assume', title: 'Call AssumeRole',
      caption: 'The pipeline calls AWS STS AssumeRole with DeployRole’s ARN and a session name. STS checks both policies and returns temporary credentials: an access key, a secret key and a session token, with an expiry time.',
      actions: [{ do: 'packet', edge: 'ci-sts', label: 'AssumeRole' }, { do: 'packet', edge: 'sts-d', label: 'check trust', at: 900 }, { do: 'packet', edge: 'ci-sts', label: 'temporary credentials', reverse: true, colour: 'lime', at: 1800 }],
    },
    {
      id: 'act', title: 'Act as the role',
      caption: 'With those credentials the pipeline is DeployRole: it has exactly DeployRole’s permissions in prod, not its own. It uploads the release, and nothing else is possible.',
      actions: [{ do: 'draw', edge: 'ci-b' }, { do: 'packet', edge: 'ci-b', label: 'PutObject', colour: 'lime', at: 400 }, { do: 'badge', target: 'bucket', text: 'Allowed', tone: 'ok', at: 1600 }],
    },
    {
      id: 'expire', title: 'Credentials expire',
      caption: 'Sessions last one hour by default, up to the role’s maximum session duration of 1 to 12 hours. Nothing long-lived is stored. A role used to assume another role (role chaining) is limited to one hour.',
      actions: [{ do: 'badge', target: 'sts', text: 'Expires in 1 hour', tone: 'warn' }],
    },
    {
      id: 'audit', title: 'Logged in both accounts',
      caption: 'AWS CloudTrail records the AssumeRole call in both accounts, and prod’s trail records every action as the DeployRole session with its session name, so a change can be traced back to the pipeline run.',
      actions: [{ do: 'show', target: ['t1', 't2'] }, { do: 'highlight', target: ['t1', 't2'], colour: 'cyan', at: 400 }],
    },
    {
      id: 'external', title: 'Third parties: add an external ID',
      caption: 'When a supplier’s account assumes your role, require an external ID in the trust policy’s condition. It stops the supplier being tricked into using your role for another customer (the confused deputy problem).',
      actions: [{ do: 'badge', target: 'deploy', text: 'Condition: sts:ExternalId', tone: 'ok' }],
    },
  ],
  transcript: 'Cross-account IAM role assumption as documented by AWS: role trust policies, identity policies allowing sts:AssumeRole, AWS STS AssumeRole temporary credentials (access key, secret key, session token), default one-hour sessions up to a maximum session duration of 12 hours, the one-hour limit for role chaining, CloudTrail logging, and sts:ExternalId to prevent the confused deputy problem. Explained in our own words with official AWS Architecture Icons; account numbers are placeholders.',
  related: { tools: ['iam-blueprint-generator', 'secrets-scanner'], articles: ['finding-secrets-in-code-and-logs', 'identity-architecture-oidc-saml-zero-trust'], walkthroughs: ['aws-iam-policy-evaluation', 'aws-organizations-scp-inheritance', 'azure-managed-identity-key-vault'] },
}
