import { comparisonScene, type PaneDef } from '../comparison'
import type { Action, Edge } from '../types'

/**
 * X3 (handoff part 2 §3.1): how each cloud decides whether a principal may do something, at a glance. The detailed
 * versions are decision walkthroughs 73 (AWS), 85 (Azure) and 102 (OCI). Each pane is the vendor's documented order
 * as a short chain of checks; a failed check goes to Deny. Sources are listed in the transcript.
 */
type Check = { id: string; label: string; /** 'deny': passing means it didn't match. 'allow': passing means it granted. */ kind: 'deny' | 'allow'; diff?: boolean }
const Y = 130
const H = 60

function pane(checks: Check[]): PaneDef {
  const n = checks.length
  const w = n >= 4 ? 128 : n === 3 ? 170 : 220
  const step = (580 - w) / (n - 1)
  const xs = checks.map((_, i) => Math.round(10 + i * step))
  const last = xs[n - 1]
  const pass = (c: Check) => (c.kind === 'deny' ? 'no' : 'yes')
  const fail = (c: Check) => (c.kind === 'deny' ? 'yes' : 'no')
  const edges: Edge[] = [
    { id: 'e-req', from: 'req', to: checks[0].id, kind: 'net:flow', fromSide: 'bottom', toSide: 'top', route: 'straight' },
    ...checks.slice(1).map((c, i): Edge => ({ id: `e-${checks[i].id}`, from: checks[i].id, to: c.id, kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight' })),
    { id: 'e-allow', from: checks[n - 1].id, to: 'out-allow', kind: 'net:flow', fromSide: 'top', toSide: 'bottom', route: 'straight', text: pass(checks[n - 1]) },
    ...checks.map((c, i): Edge => ({ id: `d-${c.id}`, from: c.id, to: 'out-deny', kind: 'net:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', offset: [0, Math.round(xs[i] + w / 2 - 300)], text: fail(c) })),
  ]
  return {
    nodes: [
      { id: 'req', kind: 'flow:start', label: 'Request', x: 10, y: 20, w, h: 44 },
      ...checks.map((c, i) => ({ id: c.id, kind: 'flow:check' as const, label: c.label, x: xs[i], y: Y, w, h: H, diff: c.diff })),
      { id: 'out-allow', kind: 'flow:allow', label: 'Allow', x: last, y: 20, w, h: 44 },
      { id: 'out-deny', kind: 'flow:deny', label: 'Deny', x: 10, y: 282, w: 580, h: 44 },
    ],
    edges,
  }
}

const hl = (ids: string[], colour: 'amber' | 'cyan' | 'lime' | 'rose' = 'amber'): Action[] => (ids.length ? [{ do: 'highlight', target: ids, colour, pulse: true }] : [])
/** A request that passes every check: packets along the chain to Allow. A failed check drops to Deny (labelled yes/no). */
const run = (ids: string[]): Action[] => [
  { do: 'packet', edge: 'e-req', label: 'request' },
  ...ids.slice(0, -1).map((id, i): Action => ({ do: 'packet', edge: `e-${id}`, label: 'pass', at: 900 * (i + 1) })),
  { do: 'packet', edge: 'e-allow', label: 'allowed', colour: 'lime', at: 900 * ids.length },
  { do: 'highlight', target: 'out-allow', colour: 'lime', at: 900 * ids.length + 700 },
]

const AWS = ['deny', 'org', 'grant', 'narrow']
const AZ = ['deny', 'grant', 'cond']
const GCP = ['pab', 'deny', 'grant']
const OCI = ['deny', 'grant']

export const cloudPolicyEvaluationOverview = comparisonScene({
  slug: 'cloud-policy-evaluation-overview',
  title: 'Policy evaluation at a glance: AWS, Azure, Google Cloud and OCI compared',
  summary: 'How each of the four big clouds decides whether someone may do something: where an explicit deny is checked, which guardrails cap access without granting it, where the actual permission comes from, and why the default is always deny.',
  category: 'cloud-infrastructure',
  panes: {
    aws: pane([
      { id: 'deny', label: 'Explicit Deny anywhere?', kind: 'deny' },
      { id: 'org', label: 'RCPs and SCPs allow it?', kind: 'allow', diff: true },
      { id: 'grant', label: 'Identity or resource Allow?', kind: 'allow' },
      { id: 'narrow', label: 'Boundaries allow it?', kind: 'allow', diff: true },
    ]),
    azure: pane([
      { id: 'deny', label: 'A deny assignment applies?', kind: 'deny' },
      { id: 'grant', label: 'A role assignment grants the action?', kind: 'allow' },
      { id: 'cond', label: 'Its condition, if any, is true?', kind: 'allow' },
    ]),
    gcp: pane([
      { id: 'pab', label: 'Principal access boundary allows?', kind: 'allow', diff: true },
      { id: 'deny', label: 'A deny policy matches?', kind: 'deny' },
      { id: 'grant', label: 'An allow policy grants it?', kind: 'allow' },
    ]),
    oci: pane([
      { id: 'deny', label: 'A Deny statement matches?', kind: 'deny' },
      { id: 'grant', label: 'An Allow statement grants it?', kind: 'allow' },
    ]),
  },
  steps: [
    {
      id: 'request', title: 'Every request is checked',
      caption: 'Each time someone, or something, calls a cloud API, the cloud decides whether to allow it: who is asking, which action, on which resource, under what conditions. Each cloud checks its policies in a documented order.',
      lines: { aws: 'Principal, action, resource and context, checked against every policy type.', azure: 'Azure Resource Manager checks the caller’s role and deny assignments at the resource’s scope.', gcp: 'IAM checks the principal and permission against policies on the resource and its ancestors.', oci: 'IAM checks the group or dynamic group, verb and resource type in the compartment.' },
      actions: { aws: hl(['req'], 'cyan'), azure: hl(['req'], 'cyan'), gcp: hl(['req'], 'cyan'), oci: hl(['req'], 'cyan') },
    },
    {
      id: 'deny', title: 'An explicit deny wins',
      caption: 'All four clouds now support explicit denies, and in every one a matching deny beats any allow. Where they sit, and who can write them, differs.',
      lines: { aws: 'Checked first: a Deny in any policy type ends evaluation.', azure: 'Deny assignments are checked before role assignments; Azure creates them, for example from deployment stacks.', gcp: 'Deny policies are checked before allow policies, after principal access boundaries.', oci: 'Deny statements override Allow. They’re opt-in and must be enabled first.' },
      actions: { aws: hl(['deny']), azure: hl(['deny']), gcp: hl(['deny']), oci: hl(['deny']) },
    },
    {
      id: 'guardrails', title: 'Guardrails that never grant',
      caption: 'Some policies set the most a principal or resource may ever be allowed, without granting anything themselves. Only AWS and Google Cloud have this as a separate check in the evaluation; turn on Differences to see them.',
      lines: { aws: 'RCPs and SCPs from AWS Organizations cap what accounts and resources allow.', azure: 'No separate step: limit what roles can be assigned instead, and use Azure Policy for configuration.', gcp: 'Principal access boundary policies cap which resources a principal can use.', oci: 'No separate step: tenancy-wide Deny statements act as guardrails.' },
      actions: { aws: hl(['org']), azure: [], gcp: hl(['pab']), oci: [] },
    },
    {
      id: 'grant', title: 'Something must grant it',
      caption: 'Access needs a policy that actually grants the permission. In every cloud, a grant made higher up the hierarchy applies to everything below it.',
      lines: { aws: 'An Allow in an identity-based or resource-based policy.', azure: 'A role assignment at the resource, or inherited from its resource group, subscription or management group.', gcp: 'A role binding in the allow policy of the resource, project, folder or organisation.', oci: 'An Allow statement in the compartment or one of its parents.' },
      actions: { aws: hl(['grant'], 'lime'), azure: hl(['grant'], 'lime'), gcp: hl(['grant'], 'lime'), oci: hl(['grant'], 'lime') },
    },
    {
      id: 'narrow', title: 'Conditions and limits can narrow it',
      caption: 'Even a granted permission can be narrowed: by conditions on the grant, such as time, tags or network, or in AWS by limits set on the principal itself.',
      lines: { aws: 'Permissions boundaries and session policies can only narrow what was granted.', azure: 'Role assignment conditions (Azure ABAC) narrow some data actions, such as on storage.', gcp: 'IAM Conditions on a role binding narrow it, for example by time or resource name.', oci: 'A where clause on a statement narrows it, for example by tag or request type.' },
      actions: { aws: hl(['narrow']), azure: hl(['cond']), gcp: [], oci: [] },
    },
    {
      id: 'default', title: 'Silence means deny',
      caption: 'If nothing grants the permission, the answer is no. None of the four clouds allows anything by default, so missing access is usually a missing grant, not a deny.',
      lines: { aws: 'Implicit deny when no policy allows the action.', azure: 'No role assignment for the action means 403 AuthorizationFailed.', gcp: 'No binding with the permission means permission denied.', oci: 'Without an Allow statement, access is denied.' },
      actions: { aws: hl(['out-deny'], 'rose'), azure: hl(['out-deny'], 'rose'), gcp: hl(['out-deny'], 'rose'), oci: hl(['out-deny'], 'rose') },
    },
    {
      id: 'allowed', title: 'An allowed request',
      caption: 'Here is a request that gets through: no deny matches, guardrails permit it, a policy grants it and no condition narrows it away. For the full logic and worked scenarios, see the detailed decision walkthroughs.',
      lines: { aws: 'Detailed in “AWS IAM policy evaluation logic”.', azure: 'Detailed in “Azure RBAC evaluation, including deny assignments”.', gcp: 'Checks run in order: boundary, deny, then allow.', oci: 'Detailed in “OCI IAM policy evaluation”.' },
      actions: { aws: run(AWS), azure: run(AZ), gcp: run(GCP), oci: run(OCI) },
    },
  ],
  transcript: 'Checked against AWS “Policy evaluation logic” (IAM User Guide), Microsoft “How Azure RBAC determines if a user has access to a resource” and “Understand Azure deny assignments”, Google Cloud “IAM policy types” (policy evaluation), and Oracle “Deny Policies” and “How Policies Work” (OCI IAM) documentation, December 2026.',
  related: { walkthroughs: ['aws-iam-policy-evaluation', 'azure-rbac-evaluation', 'oci-iam-policy-evaluation', 'cloud-resource-hierarchy'] },
})
