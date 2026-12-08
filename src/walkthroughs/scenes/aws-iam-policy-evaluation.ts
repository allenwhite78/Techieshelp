import { decisionScene } from '../decision'
import type { Edge, Node } from '../types'

/**
 * No. 73 (handoff part 2 §3.3, decision mode): AWS IAM policy evaluation for a request within one account, in the
 * order AWS documents its enforcement logic: explicit deny, RCPs, SCPs, resource-based policies, identity-based
 * policies, permissions boundaries, session policies. Policies and names are fictional.
 * Source: https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_evaluation-logic_policy-eval-denyallow.html
 */
const C = { x: 250, w: 280, h: 54 }
const D = { x: 600, w: 120, h: 40 }
const Y = [92, 172, 252, 332, 412, 492, 572]
const CHECKS: [string, string][] = [
  ['deny', 'Explicit Deny in any policy?'],
  ['rcp', 'Do RCPs allow it?'],
  ['scp', 'Do SCPs allow it?'],
  ['res', 'Resource-based policy allows?'],
  ['idp', 'Identity-based policy allows?'],
  ['pb', 'Permissions boundary allows?'],
  ['sess', 'Session policy allows?'],
]
/** Which answer stops at Deny for each check (the other continues). */
const DENY_ON: Record<string, 'Yes' | 'No'> = { deny: 'Yes', rcp: 'No', scp: 'No', idp: 'No', pb: 'No', sess: 'No' }

const nodes: Node[] = [
  { id: 'req', kind: 'flow:start', label: 'Request: role session calls an S3 action', x: 230, y: 8, w: 320, h: 54 },
  ...CHECKS.map(([id, label], i): Node => ({ id, kind: 'flow:check', label, x: C.x, y: Y[i]!, w: C.w, h: C.h })),
  ...CHECKS.filter(([id]) => DENY_ON[id]).map(([id]): Node => ({ id: `${id}-d`, kind: 'flow:deny', label: 'Deny', x: D.x, y: Y[CHECKS.findIndex(([c]) => c === id)]! + 7, w: D.w, h: D.h })),
  { id: 'res-a', kind: 'flow:allow', label: 'Allow', x: 40, y: Y[3]! + 7, w: 120, h: 40 },
  { id: 'allow', kind: 'flow:allow', label: 'Allow', x: 330, y: 660, w: 120, h: 44 },
]

const down = (from: string, to: string, text: string): Edge => ({ id: `${from}-${to}`, from, to, kind: 'net:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', text })
const edges: Edge[] = [
  down('req', 'deny', ''),
  ...CHECKS.slice(0, -1).map(([id], i) => down(id, CHECKS[i + 1]![0], id === 'res' ? 'No' : DENY_ON[id] === 'Yes' ? 'No' : 'Yes')),
  down('sess', 'allow', 'Yes or none'),
  ...CHECKS.filter(([id]) => DENY_ON[id]).map(([id]): Edge => ({ id: `${id}-to-d`, from: id, to: `${id}-d`, kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: DENY_ON[id]! })),
  { id: 'res-to-a', from: 'res', to: 'res-a', kind: 'net:flow', fromSide: 'left', toSide: 'right', route: 'straight', text: 'Yes' },
]
edges[0]!.text = undefined

const IDENTITY = `{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "ReportsBucket",
      "Effect": "Allow",
      "Action": [
        "s3:GetObject",
        "s3:PutObject",
        "s3:DeleteBucket"
      ],
      "Resource": [
        "arn:aws:s3:::example-reports",
        "arn:aws:s3:::example-reports/*"
      ]
    }
  ]
}`
const SCP_REGION = `{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "DenyOutsideEU",
      "Effect": "Deny",
      "NotAction": ["iam:*", "sts:*", "support:*"],
      "Resource": "*",
      "Condition": {
        "StringNotEquals": {
          "aws:RequestedRegion": ["eu-west-1", "eu-west-2"]
        }
      }
    }
  ]
}`
const SCP_ALLOW = `{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "ApprovedServices",
      "Effect": "Allow",
      "Action": ["s3:*", "ec2:*", "cloudwatch:*"],
      "Resource": "*"
    }
  ]
}`
const BOUNDARY = `{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "DeveloperBoundary",
      "Effect": "Allow",
      "Action": ["s3:Get*", "s3:Put*", "s3:List*"],
      "Resource": "*"
    }
  ]
}`

const P = (...ids: string[]) => ids
const start = (what: string) => ({ id: 'request', title: 'The request', caption: what, path: P('req') })

export const awsIamPolicyEvaluation = decisionScene({
  slug: 'aws-iam-policy-evaluation',
  title: 'AWS IAM policy evaluation logic',
  summary: 'Follow AWS’s documented order for deciding a request, from explicit denies through RCPs, SCPs, resource-based and identity-based policies to permissions boundaries and session policies, with four preset scenarios.',
  category: 'cloud-infrastructure',
  canvas: { w: 760, h: 720 },
  nodes,
  edges,
  documents: [
    { id: 'identity', title: 'Identity-based policy: ReportsBucket (on the role)', lang: 'json', code: IDENTITY },
    { id: 'scp-region', title: 'SCP: DenyOutsideEU (simplified)', lang: 'json', code: SCP_REGION },
    { id: 'scp-allow', title: 'SCP: ApprovedServices (allow list)', lang: 'json', code: SCP_ALLOW },
    { id: 'boundary', title: 'Permissions boundary: DeveloperBoundary', lang: 'json', code: BOUNDARY },
  ],
  scenarios: [
    {
      id: 'identity', title: 'Allowed by identity policy', outcome: 'allow',
      steps: [
        start('A developer’s role session asks to read example-reports/q3.pdf in eu-west-2 (s3:GetObject). AWS evaluates every policy that applies, in a fixed order.'),
        { id: 'deny', title: 'Any explicit Deny?', caption: 'First, AWS looks for a Deny that matches in any policy type. The region guardrail only denies requests outside eu-west-1 and eu-west-2, so it doesn’t match. Evaluation continues.', path: P('req', 'req-deny', 'deny'), code: { doc: 'scp-region', find: ['"Effect": "Deny"', 'aws:RequestedRegion'] } },
        { id: 'rcp', title: 'Resource control policies', caption: 'If RCPs are in use, one must allow the action. The AWS-managed RCPFullAWSAccess policy is always attached when RCPs are enabled, so this passes unless you have narrowed it.', path: P('req', 'req-deny', 'deny', 'deny-rcp', 'rcp') },
        { id: 'scp', title: 'Service control policies', caption: 'SCPs set the most an account can do. Every level from the root down must allow the action. The ApprovedServices SCP allows s3:*, so evaluation continues.', path: P('req', 'req-deny', 'deny', 'deny-rcp', 'rcp', 'rcp-scp', 'scp'), code: { doc: 'scp-allow', find: '"s3:*"' } },
        { id: 'res', title: 'Resource-based policy', caption: 'The bucket has no bucket policy granting this role access, so there’s no Allow here. That isn’t a denial: evaluation moves on to the identity-based policies.', path: P('req', 'req-deny', 'deny', 'deny-rcp', 'rcp', 'rcp-scp', 'scp', 'scp-res', 'res') },
        { id: 'idp', title: 'Identity-based policy', caption: 'The role’s ReportsBucket policy allows s3:GetObject on objects in example-reports. Without this Allow the request would stop here with an implicit deny.', path: P('req', 'req-deny', 'deny', 'deny-rcp', 'rcp', 'rcp-scp', 'scp', 'scp-res', 'res', 'res-idp', 'idp'), code: { doc: 'identity', find: '"s3:GetObject"' } },
        { id: 'pb', title: 'Permissions boundary', caption: 'The role has a permissions boundary, which caps what its policies can grant. DeveloperBoundary allows s3:Get*, so the boundary allows it too.', path: P('req', 'req-deny', 'deny', 'deny-rcp', 'rcp', 'rcp-scp', 'scp', 'scp-res', 'res', 'res-idp', 'idp', 'idp-pb', 'pb'), code: { doc: 'boundary', find: '"s3:Get*"' } },
        { id: 'allow', title: 'Session policy, then Allow', caption: 'No session policy was passed when the role was assumed, so nothing narrows it further. Every check passed: the request is allowed.', path: P('req', 'req-deny', 'deny', 'deny-rcp', 'rcp', 'rcp-scp', 'scp', 'scp-res', 'res', 'res-idp', 'idp', 'idp-pb', 'pb', 'pb-sess', 'sess', 'sess-allow'), outcome: 'allow' },
      ],
    },
    {
      id: 'deny', title: 'Blocked by an explicit deny', outcome: 'deny',
      steps: [
        start('The same developer tries to read an object in a bucket in us-east-1. Their identity policy would allow it, but there is a guardrail SCP.'),
        { id: 'deny', title: 'An explicit Deny matches', caption: 'The DenyOutsideEU SCP denies every action except IAM, STS and Support when the requested region isn’t eu-west-1 or eu-west-2. An explicit Deny ends evaluation at once: no Allow anywhere can override it.', path: P('req', 'req-deny', 'deny', 'deny-to-d'), code: { doc: 'scp-region', find: ['"Effect": "Deny"', '"eu-west-1", "eu-west-2"'] } },
        { id: 'result', title: 'Denied', caption: 'Denied, before any Allow statement is even considered. That is why guardrails such as region restrictions are written as Deny statements in SCPs.', path: P('req', 'req-deny', 'deny', 'deny-to-d'), outcome: 'deny-d' },
      ],
    },
    {
      id: 'scp', title: 'Blocked by an SCP allow list', outcome: 'deny',
      steps: [
        start('A developer’s role session tries to create a DynamoDB table in eu-west-2 (dynamodb:CreateTable). Their account sits in an OU that uses an SCP allow list.'),
        { id: 'deny', title: 'No explicit Deny', caption: 'The request is inside the EU, so the region guardrail doesn’t match. No other Deny applies. Evaluation continues.', path: P('req', 'req-deny', 'deny'), code: { doc: 'scp-region', find: '"Effect": "Deny"' } },
        { id: 'rcp', title: 'RCPs pass', caption: 'RCPFullAWSAccess is attached, so resource control policies allow the action.', path: P('req', 'req-deny', 'deny', 'deny-rcp', 'rcp') },
        { id: 'scp', title: 'The SCP doesn’t allow it', caption: 'This OU replaced FullAWSAccess with ApprovedServices, which allows only S3, EC2 and CloudWatch. With no SCP Allow for dynamodb:CreateTable, the result is an implicit deny, whatever the identity policies say.', path: P('req', 'req-deny', 'deny', 'deny-rcp', 'rcp', 'rcp-scp', 'scp', 'scp-to-d'), code: { doc: 'scp-allow', find: '"Action"' } },
        { id: 'result', title: 'Denied', caption: 'Denied. SCPs never grant permissions; they set the ceiling. An action outside the ceiling can’t be allowed by anything in the account.', path: P('req', 'req-deny', 'deny', 'deny-rcp', 'rcp', 'rcp-scp', 'scp', 'scp-to-d'), outcome: 'scp-d' },
      ],
    },
    {
      id: 'boundary', title: 'Blocked by a permissions boundary', outcome: 'deny',
      steps: [
        start('The developer’s role session tries to delete the example-reports bucket in eu-west-2 (s3:DeleteBucket).'),
        { id: 'early', title: 'Deny, RCPs and SCPs pass', caption: 'No explicit Deny matches, RCPFullAWSAccess allows it, and the ApprovedServices SCP allows s3:*. The bucket has no policy granting the role access. Evaluation reaches the identity-based policies.', path: P('req', 'req-deny', 'deny', 'deny-rcp', 'rcp', 'rcp-scp', 'scp', 'scp-res', 'res') },
        { id: 'idp', title: 'The identity policy allows it', caption: 'The role’s ReportsBucket policy does allow s3:DeleteBucket on example-reports. On its own, that would be enough.', path: P('req', 'req-deny', 'deny', 'deny-rcp', 'rcp', 'rcp-scp', 'scp', 'scp-res', 'res', 'res-idp', 'idp'), code: { doc: 'identity', find: '"s3:DeleteBucket"' } },
        { id: 'pb', title: 'The boundary doesn’t', caption: 'But the role has a permissions boundary. DeveloperBoundary allows only s3:Get*, s3:Put* and s3:List*. The effective permissions are the overlap of policy and boundary, and DeleteBucket isn’t in it.', path: P('req', 'req-deny', 'deny', 'deny-rcp', 'rcp', 'rcp-scp', 'scp', 'scp-res', 'res', 'res-idp', 'idp', 'idp-pb', 'pb', 'pb-to-d'), code: { doc: 'boundary', find: '"Action"' } },
        { id: 'result', title: 'Denied', caption: 'Denied. Boundaries let you delegate role creation safely: whatever policies a developer attaches, the role can never exceed its boundary.', path: P('req', 'req-deny', 'deny', 'deny-rcp', 'rcp', 'rcp-scp', 'scp', 'scp-res', 'res', 'res-idp', 'idp', 'idp-pb', 'pb', 'pb-to-d'), outcome: 'pb-d' },
      ],
    },
  ],
  source: { title: 'AWS: How AWS enforcement code logic evaluates requests to allow or deny access', url: 'https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_evaluation-logic_policy-eval-denyallow.html' },
  transcript: 'This follows AWS’s documented evaluation order for a request within one account. A resource-based Allow can end evaluation early, with exceptions that depend on the principal type; cross-account requests add further checks. See the AWS documentation for the full logic.',
  related: { tools: [], walkthroughs: ['cloud-resource-hierarchy'] },
})
