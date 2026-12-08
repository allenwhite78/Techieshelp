import { decisionScene } from '../decision'
import type { Edge, Node } from '../types'

/**
 * No. 85 (handoff part 2 §3.4, decision mode): how Azure RBAC decides a control-plane or data-plane request, in the
 * order Microsoft documents it: deny assignments first, then role assignments at the scope or inherited, then the
 * role's Actions minus NotActions (or DataActions minus NotDataActions), then any role assignment condition.
 * Roles, names and IDs are fictional; the deny assignment is simplified.
 * Source: https://learn.microsoft.com/azure/role-based-access-control/overview#how-azure-rbac-determines-if-a-user-has-access-to-a-resource
 */
const C = { x: 250, w: 280, h: 54 }
const D = { x: 600, w: 120, h: 40 }
const Y = [92, 172, 252, 332, 412]
const CHECKS: [string, string][] = [
  ['deny', 'A deny assignment applies?'],
  ['role', 'Role assignment at this scope or above?'],
  ['action', 'The role includes the action?'],
  ['cond', 'The assignment has a condition?'],
  ['condok', 'The condition is true?'],
]
/** Which answer stops at Deny for each check (the other continues). */
const DENY_ON: Record<string, 'Yes' | 'No'> = { deny: 'Yes', role: 'No', action: 'No', condok: 'No' }

const nodes: Node[] = [
  { id: 'req', kind: 'flow:start', label: 'Request: a signed-in user calls Azure', x: 230, y: 8, w: 320, h: 54 },
  ...CHECKS.map(([id, label], i): Node => ({ id, kind: 'flow:check', label, x: C.x, y: Y[i]!, w: C.w, h: C.h })),
  ...CHECKS.filter(([id]) => DENY_ON[id]).map(([id]): Node => ({ id: `${id}-d`, kind: 'flow:deny', label: 'Deny', x: D.x, y: Y[CHECKS.findIndex(([c]) => c === id)]! + 7, w: D.w, h: D.h })),
  { id: 'cond-a', kind: 'flow:allow', label: 'Allow', x: 40, y: Y[3]! + 7, w: 120, h: 40 },
  { id: 'allow', kind: 'flow:allow', label: 'Allow', x: 330, y: 500, w: 120, h: 44 },
]

const down = (from: string, to: string, text?: string): Edge => ({ id: `${from}-${to}`, from, to, kind: 'net:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', text })
const edges: Edge[] = [
  down('req', 'deny'),
  down('deny', 'role', 'No'),
  down('role', 'action', 'Yes'),
  down('action', 'cond', 'Yes'),
  down('cond', 'condok', 'Yes'),
  down('condok', 'allow', 'Yes'),
  ...CHECKS.filter(([id]) => DENY_ON[id]).map(([id]): Edge => ({ id: `${id}-to-d`, from: id, to: `${id}-d`, kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: DENY_ON[id]! })),
  { id: 'cond-to-a', from: 'cond', to: 'cond-a', kind: 'net:flow', fromSide: 'left', toSide: 'right', route: 'straight', text: 'No' },
]

const ROLE = `{
  "Name": "VM Operator",
  "IsCustom": true,
  "Description": "Run and manage VMs, but not delete them.",
  "Actions": [
    "Microsoft.Compute/virtualMachines/*",
    "Microsoft.Resources/subscriptions/resourceGroups/read"
  ],
  "NotActions": [
    "Microsoft.Compute/virtualMachines/delete"
  ],
  "DataActions": [],
  "NotDataActions": [],
  "AssignableScopes": [
    "/subscriptions/00000000-0000-0000-0000-000000000000"
  ]
}`
const ASSIGNMENT = `{
  "roleDefinitionName": "VM Operator",
  "principalType": "Group",
  "principalName": "vm-operators",
  "scope": "/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/rg-shop"
}`
const DENY = `{
  "denyAssignmentName": "Deny delete: stack shop-platform",
  "permissions": [
    {
      "actions": ["*/delete"],
      "notActions": []
    }
  ],
  "scope": "/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/rg-platform",
  "principals": [
    { "id": "00000000-0000-0000-0000-000000000000", "type": "SystemDefined" }
  ],
  "excludePrincipals": [],
  "isSystemProtected": true
}`
const CONDITION = `Role: Storage Blob Data Reader
Assigned to: group analysts
Scope: storage account stcontosoreports

Condition:
(
 (
  !(ActionMatches{'Microsoft.Storage/storageAccounts/blobServices/containers/blobs/read'})
 )
 OR
 (
  @Resource[Microsoft.Storage/storageAccounts/blobServices/containers/blobs/tags:Project<$key_case_sensitive$>]
   StringEquals 'Cascade'
 )
)`

const P = (...ids: string[]) => ids
const start = (what: string) => ({ id: 'request', title: 'The request', caption: what, path: P('req') })
const toAction = P('req', 'req-deny', 'deny', 'deny-role', 'role', 'role-action', 'action')

export const azureRbacEvaluation = decisionScene({
  slug: 'azure-rbac-evaluation',
  title: 'Azure RBAC evaluation, including deny assignments',
  summary: 'Follow how Azure decides whether a user may do something: deny assignments first, then role assignments at the scope or inherited, Actions minus NotActions, and role assignment conditions, with four preset scenarios.',
  category: 'cloud-infrastructure',
  canvas: { w: 760, h: 560 },
  nodes,
  edges,
  documents: [
    { id: 'role', title: 'Custom role definition: VM Operator', lang: 'json', code: ROLE },
    { id: 'assignment', title: 'Role assignment (summary)', lang: 'json', code: ASSIGNMENT },
    { id: 'deny', title: 'Deny assignment from a deployment stack (simplified)', lang: 'json', code: DENY },
    { id: 'condition', title: 'Role assignment with a condition (Azure ABAC)', lang: 'text', code: CONDITION },
  ],
  scenarios: [
    {
      id: 'allowed', title: 'Allowed by an inherited role', outcome: 'allow',
      steps: [
        start('A member of the vm-operators group restarts the VM vm-web-01 in resource group rg-shop. Azure Resource Manager collects every role assignment and deny assignment that applies to that VM.'),
        { id: 'deny', title: 'Any deny assignment?', caption: 'Deny assignments are checked first. None covers rg-shop, so evaluation continues.', path: P('req', 'req-deny', 'deny') },
        { id: 'role', title: 'A role assignment applies', caption: 'The group has VM Operator assigned on rg-shop. Assignments are inherited, so one on the resource group covers every VM in it, just as one on a subscription or management group would.', path: P('req', 'req-deny', 'deny', 'deny-role', 'role'), code: { doc: 'assignment', find: '"scope"' } },
        { id: 'action', title: 'The role includes the action', caption: 'The action is Microsoft.Compute/virtualMachines/restart/action. VM Operator allows Microsoft.Compute/virtualMachines/*, and restart isn’t in NotActions, so the role includes it.', path: toAction, code: { doc: 'role', find: ['"Actions"', '"NotActions"'] } },
        { id: 'allow', title: 'No condition: allowed', caption: 'The assignment has no condition, so the request is allowed.', path: [...toAction, 'action-cond', 'cond', 'cond-to-a'], outcome: 'cond-a' },
      ],
    },
    {
      id: 'deny-assignment', title: 'Blocked by a deny assignment', outcome: 'deny',
      steps: [
        start('A subscription Owner tries to delete a virtual network in rg-platform. That resource group is managed by a deployment stack with deny settings set to block deletes.'),
        { id: 'deny', title: 'A deny assignment matches', caption: 'The stack created a deny assignment on rg-platform that blocks delete actions for everyone it isn’t told to exclude. A deny assignment is checked before any role and blocks the action even for an Owner.', path: P('req', 'req-deny', 'deny', 'deny-to-d'), code: { doc: 'deny', find: ['"permissions"', '"actions"'] } },
        { id: 'result', title: 'Denied', caption: 'Denied. You can’t create deny assignments directly: Azure creates them, for example for deployment stacks and managed applications. To delete the network, change the stack, not the roles.', path: P('req', 'req-deny', 'deny', 'deny-to-d'), outcome: 'deny-d' },
      ],
    },
    {
      id: 'notactions', title: 'Not in the role (NotActions)', outcome: 'deny',
      steps: [
        start('The same vm-operators member tries to delete vm-web-01 (Microsoft.Compute/virtualMachines/delete).'),
        { id: 'early', title: 'No deny, and a role applies', caption: 'No deny assignment covers rg-shop, and the group has VM Operator there, so evaluation reaches the role’s permissions.', path: P('req', 'req-deny', 'deny', 'deny-role', 'role'), code: { doc: 'assignment', find: '"roleDefinitionName"' } },
        { id: 'action', title: 'NotActions removes it', caption: 'VM Operator allows Microsoft.Compute/virtualMachines/*, but NotActions takes out virtualMachines/delete. The role’s effective permissions are Actions minus NotActions, so delete isn’t included.', path: [...toAction, 'action-to-d'], code: { doc: 'role', find: ['"NotActions"', 'virtualMachines/delete'] } },
        { id: 'result', title: 'Denied, unless another role grants it', caption: 'Denied. NotActions isn’t a deny: it only narrows this role. If the user had another role assignment that includes delete, such as Contributor, the request would be allowed.', path: [...toAction, 'action-to-d'], outcome: 'action-d' },
      ],
    },
    {
      id: 'condition', title: 'Blocked by a role condition', outcome: 'deny',
      steps: [
        start('An analyst reads a blob in storage account stcontosoreports. The blob has the index tag Project=Fabrikam.'),
        { id: 'early', title: 'A data role applies', caption: 'No deny assignment applies. The analysts group has Storage Blob Data Reader on the storage account, which includes the blob read data action.', path: toAction, code: { doc: 'condition', find: 'Role:' } },
        { id: 'cond', title: 'The assignment has a condition', caption: 'This role assignment has a condition, written in Azure ABAC. Conditions are supported for some data actions, such as on blob storage.', path: [...toAction, 'action-cond', 'cond'], code: { doc: 'condition', find: ['Condition:', "'Cascade'"] } },
        { id: 'condok', title: 'The condition is false', caption: 'The condition allows blob reads only when the blob’s Project tag equals Cascade. This blob’s tag is Fabrikam, so the condition is false.', path: [...toAction, 'action-cond', 'cond', 'cond-condok', 'condok', 'condok-to-d'], code: { doc: 'condition', find: ['@Resource', 'StringEquals'] } },
        { id: 'result', title: 'Denied', caption: 'Denied. Conditions let one assignment cover a whole storage account while still limiting which blobs people can read.', path: [...toAction, 'action-cond', 'cond', 'cond-condok', 'condok', 'condok-to-d'], outcome: 'condok-d' },
      ],
    },
  ],
  source: { title: 'Microsoft: How Azure RBAC determines if a user has access to a resource', url: 'https://learn.microsoft.com/azure/role-based-access-control/overview#how-azure-rbac-determines-if-a-user-has-access-to-a-resource' },
  transcript: 'This follows Microsoft’s documented steps for Azure role-based access control: deny assignments first, then the role assignments for the user and their groups at the resource’s scope or inherited from above, then whether the roles include the action, then any role assignment condition. Azure Policy is separate: it checks what a resource looks like, not who is asking.',
  related: { tools: [], walkthroughs: ['cloud-policy-evaluation-overview', 'cloud-resource-hierarchy', 'aws-iam-policy-evaluation'] },
})
