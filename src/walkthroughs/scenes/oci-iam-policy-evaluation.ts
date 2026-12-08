import { decisionScene } from '../decision'
import type { Edge, Node } from '../types'

/**
 * No. 102 (handoff part 2 §3.6, decision mode): how OCI IAM decides a request. Deny statements (opt-in) take
 * precedence over Allow; otherwise an Allow statement must match the caller's group, the compartment (or a parent it
 * inherits from), a verb that includes the API permission, and any where clause. Checks 2–5 are the parts of one
 * statement matching. Policies and names are fictional.
 * Sources: https://docs.oracle.com/iaas/Content/Identity/policieshow/Policy_Basics.htm and
 * https://docs.oracle.com/iaas/Content/Identity/policysyntax/denypolicies.htm
 */
const C = { x: 250, w: 280, h: 54 }
const D = { x: 600, w: 120, h: 40 }
const Y = [92, 172, 252, 332, 412]
const CHECKS: [string, string][] = [
  ['deny', 'A Deny statement matches?'],
  ['subject', 'An Allow statement names the caller?'],
  ['location', 'For this compartment or a parent?'],
  ['verb', 'Its verb includes the permission?'],
  ['cond', 'Its where clause is true?'],
]
/** Which answer stops at Deny for each check (the other continues). */
const DENY_ON: Record<string, 'Yes' | 'No'> = { deny: 'Yes', subject: 'No', location: 'No', verb: 'No', cond: 'No' }

const nodes: Node[] = [
  { id: 'req', kind: 'flow:start', label: 'Request: a user in group ShopDevs calls OCI', x: 230, y: 8, w: 320, h: 54 },
  ...CHECKS.map(([id, label], i): Node => ({ id, kind: 'flow:check', label, x: C.x, y: Y[i]!, w: C.w, h: C.h })),
  ...CHECKS.map(([id], i): Node => ({ id: `${id}-d`, kind: 'flow:deny', label: 'Deny', x: D.x, y: Y[i]! + 7, w: D.w, h: D.h })),
  { id: 'allow', kind: 'flow:allow', label: 'Allow', x: 330, y: 500, w: 120, h: 44 },
]

const down = (from: string, to: string, text?: string): Edge => ({ id: `${from}-${to}`, from, to, kind: 'net:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', text })
const edges: Edge[] = [
  down('req', 'deny'),
  down('deny', 'subject', 'No'),
  down('subject', 'location', 'Yes'),
  down('location', 'verb', 'Yes'),
  down('verb', 'cond', 'Yes'),
  down('cond', 'allow', 'Yes or none'),
  ...CHECKS.map(([id]): Edge => ({ id: `${id}-to-d`, from: id, to: `${id}-d`, kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: DENY_ON[id]! })),
]

const ALLOW = `Policy: shop-devs (attached to the tenancy)

Allow group ShopDevs to manage instance-family in compartment Shop:Prod
Allow group ShopDevs to manage buckets in compartment Shop
Allow group ShopDevs to manage objects in compartment Shop where target.bucket.name = 'shop-uploads'`
const DENY = `Policy: guardrails (attached to the tenancy)

deny group ShopDevs to manage buckets in tenancy`

const P = (...ids: string[]) => ids
const start = (what: string) => ({ id: 'request', title: 'The request', caption: what, path: P('req') })
const toVerb = P('req', 'req-deny', 'deny', 'deny-subject', 'subject', 'subject-location', 'location', 'location-verb', 'verb')

export const ociIamPolicyEvaluation = decisionScene({
  slug: 'oci-iam-policy-evaluation',
  title: 'OCI IAM policy evaluation',
  summary: 'Follow how Oracle Cloud Infrastructure decides a request: Deny statements first, then an Allow statement that must match the caller’s group, the compartment or a parent, a verb that includes the permission, and any where clause, with four preset scenarios.',
  category: 'cloud-infrastructure',
  canvas: { w: 760, h: 560 },
  nodes,
  edges,
  documents: [
    { id: 'allow', title: 'Allow policy: shop-devs', lang: 'text', code: ALLOW },
    { id: 'deny', title: 'Deny policy: guardrails', lang: 'text', code: DENY },
  ],
  scenarios: [
    {
      id: 'allowed', title: 'Allowed by a compartment policy', outcome: 'allow',
      steps: [
        start('A member of the group ShopDevs launches a compute instance in compartment Prod, a child of compartment Shop. OCI checks the policies that apply to that compartment.'),
        { id: 'deny', title: 'Any Deny statement?', caption: 'Deny statements come first, because they take precedence over Allow. Deny policies are off until an administrator enables them. Here the only one is about buckets, so it doesn’t match.', path: P('req', 'req-deny', 'deny'), code: { doc: 'deny', find: 'deny group' } },
        { id: 'subject', title: 'A statement names the group', caption: 'An Allow statement must name the caller: a group they belong to, a dynamic group for resources, or any-user. The first statement names ShopDevs.', path: P('req', 'req-deny', 'deny', 'deny-subject', 'subject'), code: { doc: 'allow', find: 'instance-family' } },
        { id: 'location', title: 'For this compartment', caption: 'The statement applies in compartment Shop:Prod, which is where the instance is going. A statement also covers every compartment below the one it names.', path: P('req', 'req-deny', 'deny', 'deny-subject', 'subject', 'subject-location', 'location'), code: { doc: 'allow', find: 'Shop:Prod' } },
        { id: 'verb', title: 'The verb covers it', caption: 'Verbs build up: inspect, read, use, manage. Manage on instance-family includes the permission to launch instances.', path: toVerb, code: { doc: 'allow', find: 'manage instance-family' } },
        { id: 'allow', title: 'No where clause: allowed', caption: 'The statement has no where clause, so nothing narrows it. One matching Allow statement is enough: the request is allowed.', path: [...toVerb, 'verb-cond', 'cond', 'cond-allow'], outcome: 'allow' },
      ],
    },
    {
      id: 'sideways', title: 'Wrong compartment', outcome: 'deny',
      steps: [
        start('The same user launches an instance in compartment Dev, which is also a child of Shop, next to Prod.'),
        { id: 'early', title: 'No deny, and the group is named', caption: 'No Deny statement matches, and the instance-family statement names ShopDevs.', path: P('req', 'req-deny', 'deny', 'deny-subject', 'subject'), code: { doc: 'allow', find: 'instance-family' } },
        { id: 'location', title: 'Not this compartment', caption: 'That statement is for Shop:Prod. Policies flow down to child compartments, not sideways or up, so it says nothing about Shop:Dev. No other statement grants instances there.', path: P('req', 'req-deny', 'deny', 'deny-subject', 'subject', 'subject-location', 'location', 'location-to-d'), code: { doc: 'allow', find: 'Shop:Prod' } },
        { id: 'result', title: 'Denied by default', caption: 'Denied. OCI denies anything no Allow statement grants, so a missing statement is the usual cause of “not authorized” errors.', path: P('req', 'req-deny', 'deny', 'deny-subject', 'subject', 'subject-location', 'location', 'location-to-d'), outcome: 'location-d' },
      ],
    },
    {
      id: 'deny-statement', title: 'Blocked by a Deny statement', outcome: 'deny',
      steps: [
        start('A ShopDevs member tries to delete the bucket shop-archive in compartment Shop. The shop-devs policy allows them to manage buckets there.'),
        { id: 'deny', title: 'A Deny statement matches', caption: 'The guardrails policy denies ShopDevs the manage verb on buckets. A Deny on a verb blocks only what that verb adds over the ones below it, here deleting buckets. Reading and listing still work.', path: P('req', 'req-deny', 'deny', 'deny-to-d'), code: { doc: 'deny', find: 'deny group' } },
        { id: 'result', title: 'Denied, despite the Allow', caption: 'Denied: Deny takes precedence over Allow. The default administrators group is always exempt from Deny statements, so they can still fix a policy that locks people out.', path: P('req', 'req-deny', 'deny', 'deny-to-d'), outcome: 'deny-d' },
      ],
    },
    {
      id: 'condition', title: 'Blocked by a where clause', outcome: 'deny',
      steps: [
        start('A ShopDevs member uploads a file to the bucket shop-reports in compartment Shop.'),
        { id: 'early', title: 'The objects statement matches so far', caption: 'No Deny statement covers objects. The third statement names ShopDevs, is for compartment Shop, and manage on objects includes uploading.', path: toVerb, code: { doc: 'allow', find: 'manage objects' } },
        { id: 'cond', title: 'The where clause is false', caption: 'But the statement only applies where the target bucket is named shop-uploads. This bucket is shop-reports, so the statement doesn’t apply.', path: [...toVerb, 'verb-cond', 'cond', 'cond-to-d'], code: { doc: 'allow', find: 'target.bucket.name' } },
        { id: 'result', title: 'Denied', caption: 'Denied. Where clauses narrow a statement by request or target details, such as a bucket name, a tag or the region.', path: [...toVerb, 'verb-cond', 'cond', 'cond-to-d'], outcome: 'cond-d' },
      ],
    },
  ],
  source: { title: 'Oracle: Deny Policies (OCI IAM)', url: 'https://docs.oracle.com/iaas/Content/Identity/policysyntax/denypolicies.htm' },
  transcript: 'This follows Oracle’s documentation for OCI IAM policies: access is denied by default; Deny statements, once enabled, take precedence over Allow; and an Allow statement grants access when its subject, location, verb and resource type, and any where clause all match the request. A Deny on a verb blocks that verb and the ones above it; an Allow grants a verb and the ones below it. See also Oracle “IAM Policies Overview” and “Policy Syntax”.',
  related: { tools: [], walkthroughs: ['cloud-policy-evaluation-overview', 'cloud-resource-hierarchy', 'aws-iam-policy-evaluation', 'azure-rbac-evaluation'] },
})
