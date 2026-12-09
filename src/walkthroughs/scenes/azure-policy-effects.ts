import { decisionScene } from '../decision'
import type { Edge, Node } from '../types'

/**
 * No. 86 (handoff part 2 §3.4, decision mode): Azure Policy effects on a create or update request, in the order
 * Microsoft documents: disabled first, then append and modify, deny, audit, and, after the resource provider
 * succeeds, auditIfNotExists and deployIfNotExists. Simplified to one policy at a time; names are fictional.
 * Source: https://learn.microsoft.com/azure/governance/policy/concepts/effect-basics
 */
const C = { x: 240, w: 300, h: 54 }
const Y = [90, 170, 250, 330, 410, 490]
const CHECKS: [string, string][] = [
  ['disabled', 'Is the assignment’s effect Disabled?'],
  ['modify', 'Append or Modify: does it match?'],
  ['deny', 'Deny: does the resource match?'],
  ['audit', 'Audit: does the resource match?'],
  ['create', 'Resource provider creates the resource'],
  ['dine', 'DeployIfNotExists: related resource missing?'],
]
const nodes: Node[] = [
  { id: 'req', kind: 'flow:start', label: 'Request: create or update a resource', x: 230, y: 8, w: 320, h: 54 },
  ...CHECKS.map(([id, label], i): Node => ({ id, kind: 'flow:check', label, x: C.x, y: Y[i]!, w: C.w, h: C.h })),
  { id: 'skip', kind: 'flow:allow', label: 'Policy not evaluated', x: 20, y: Y[0]! + 7, w: 170, h: 40 },
  { id: 'changed', kind: 'flow:check', label: 'Request changed, e.g. tag added', x: 20, y: Y[1]! + 2, w: 180, h: 50 },
  { id: 'deny-d', kind: 'flow:deny', label: 'Request rejected', x: 590, y: Y[2]! + 7, w: 150, h: 40 },
  { id: 'audit-n', kind: 'flow:check', label: 'Logged as non-compliant', x: 590, y: Y[3]! + 2, w: 150, h: 50 },
  { id: 'fix', kind: 'flow:allow', label: 'Deploy the missing resource', x: 590, y: Y[5]! + 2, w: 150, h: 50 },
  { id: 'ok', kind: 'flow:allow', label: 'Compliant', x: 330, y: 570, w: 120, h: 44 },
]
const down = (from: string, to: string, text?: string): Edge => ({ id: `${from}-${to}`, from, to, kind: 'net:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', text })
const side = (from: string, to: string, dir: 'left' | 'right', text = 'Yes'): Edge => ({ id: `${from}-to-${to}`, from, to, kind: 'net:flow', fromSide: dir, toSide: dir === 'left' ? 'right' : 'left', route: 'straight', text })
const edges: Edge[] = [
  down('req', 'disabled'), down('disabled', 'modify', 'No'), down('modify', 'deny'), down('deny', 'audit', 'No'), down('audit', 'create'), down('create', 'dine'), down('dine', 'ok', 'No'),
  side('disabled', 'skip', 'left'), side('modify', 'changed', 'left'), side('deny', 'deny-d', 'right'), side('audit', 'audit-n', 'right'), side('dine', 'fix', 'right'),
]

const LOCATIONS = `{
  "displayName": "Allowed locations",
  "policyRule": {
    "if": {
      "not": {
        "field": "location",
        "in": "[parameters('listOfAllowedLocations')]"
      }
    },
    "then": { "effect": "deny" }
  },
  "parameters": { "listOfAllowedLocations": ["uksouth", "ukwest"] }
}`
const TAG = `{
  "displayName": "Inherit the CostCentre tag from the resource group",
  "policyRule": {
    "if": {
      "field": "tags['CostCentre']",
      "exists": "false"
    },
    "then": {
      "effect": "modify",
      "details": {
        "roleDefinitionIds": ["…/b24988ac-6180-42a0-ab88-20f7382dd24c"],
        "operations": [{
          "operation": "add",
          "field": "tags['CostCentre']",
          "value": "[resourceGroup().tags['CostCentre']]"
        }]
      }
    }
  }
}`
const PUBLIC = `{
  "displayName": "Storage accounts should disable public network access",
  "policyRule": {
    "if": {
      "allOf": [
        { "field": "type", "equals": "Microsoft.Storage/storageAccounts" },
        { "field": "Microsoft.Storage/storageAccounts/publicNetworkAccess", "notEquals": "Disabled" }
      ]
    },
    "then": { "effect": "audit" }
  }
}`
const DIAG = `{
  "displayName": "Send key vault logs to the central workspace",
  "policyRule": {
    "if": { "field": "type", "equals": "Microsoft.KeyVault/vaults" },
    "then": {
      "effect": "deployIfNotExists",
      "details": {
        "type": "Microsoft.Insights/diagnosticSettings",
        "existenceCondition": { "field": "…/workspaceId", "equals": "[parameters('workspaceId')]" },
        "roleDefinitionIds": ["…/Monitoring Contributor", "…/Log Analytics Contributor"],
        "deployment": { "properties": { "mode": "incremental", "template": "…" } }
      }
    }
  }
}`

const P = (...ids: string[]) => ids
const start = (what: string) => ({ id: 'request', title: 'The request', caption: what, path: P('req') })
const toDeny = P('req', 'req-disabled', 'disabled', 'disabled-modify', 'modify', 'modify-deny', 'deny')
const toCreate = [...toDeny, 'deny-audit', 'audit', 'audit-create', 'create']

export const azurePolicyEffects = decisionScene({
  slug: 'azure-policy-effects',
  title: 'Azure Policy effects',
  summary: 'Follow a create request through Azure Policy in Microsoft’s documented order: Disabled, Append and Modify, Deny, Audit, then DeployIfNotExists after the resource is created, with four preset scenarios.',
  category: 'cloud-infrastructure',
  canvas: { w: 760, h: 630 },
  nodes,
  edges,
  documents: [
    { id: 'locations', title: 'Allowed locations (deny)', lang: 'json', code: LOCATIONS },
    { id: 'tag', title: 'Inherit a tag (modify)', lang: 'json', code: TAG },
    { id: 'public', title: 'Public network access (audit)', lang: 'json', code: PUBLIC },
    { id: 'diag', title: 'Diagnostic settings (deployIfNotExists, shortened)', lang: 'json', code: DIAG },
  ],
  scenarios: [
    {
      id: 'deny', title: 'Denied: wrong region', outcome: 'deny',
      steps: [
        start('A developer deploys a storage account to East US. The Allowed locations policy, with effect Deny, is assigned on the Landing zones management group above the subscription.'),
        { id: 'enabled', title: 'The assignment is enabled', caption: 'Disabled is checked first: if an assignment’s effect is Disabled, its rule isn’t evaluated at all. This one is enabled.', path: P('req', 'req-disabled', 'disabled') },
        { id: 'modify', title: 'Nothing to change', caption: 'Append and Modify run next, so they can fix a request before anything is denied. No such policy applies here.', path: P('req', 'req-disabled', 'disabled', 'disabled-modify', 'modify') },
        { id: 'deny', title: 'The deny rule matches', caption: 'The location eastus isn’t in the allowed list, so the if condition is true and the effect is Deny.', path: toDeny, code: { doc: 'locations', find: ['"not"', '"effect"'] } },
        { id: 'result', title: 'Rejected before anything is built', caption: 'Azure Resource Manager rejects the request with a RequestDisallowedByPolicy error naming the assignment. Nothing is created, so there is nothing to clean up.', path: [...toDeny, 'deny-to-deny-d'], outcome: 'deny-d' },
      ],
    },
    {
      id: 'modify', title: 'Modified: tag added', outcome: 'allow', result: 'Created, tag added',
      steps: [
        start('A developer creates a VM without a CostCentre tag, in a resource group tagged CostCentre=4410.'),
        { id: 'modify', title: 'Modify adds the tag', caption: 'The Modify policy matches because the tag is missing, and adds CostCentre=4410 from the resource group to the request. The resource is created with the tag already on it.', path: P('req', 'req-disabled', 'disabled', 'disabled-modify', 'modify', 'modify-to-changed'), code: { doc: 'tag', find: ['"operations"', '"value"'] } },
        { id: 'rest', title: 'The changed request continues', caption: 'Deny and Audit then see the corrected request, so nothing else objects. Modify’s roleDefinitionIds give its managed identity the rights to fix existing resources later, through a remediation task.', path: [...toCreate, 'modify-to-changed'], code: { doc: 'tag', find: '"roleDefinitionIds"' } },
        { id: 'result', title: 'Created and compliant', caption: 'The VM is created with the tag and is compliant from the start.', path: [...toCreate, 'modify-to-changed', 'create-dine', 'dine', 'dine-ok'], outcome: 'ok' },
      ],
    },
    {
      id: 'audit', title: 'Allowed but flagged', outcome: 'allow', result: 'Allowed, non-compliant',
      steps: [
        start('A developer creates a storage account with public network access enabled. The policy for it uses the Audit effect, not Deny.'),
        { id: 'audit', title: 'Audit matches', caption: 'Audit doesn’t block anything. It records a warning in the activity log and marks the resource non-compliant in the compliance dashboard.', path: [...toDeny, 'deny-audit', 'audit', 'audit-to-audit-n'], code: { doc: 'public', find: ['"allOf"', '"effect"'] } },
        { id: 'result', title: 'Created, but non-compliant', caption: 'The storage account is created. Teams often start a new policy as Audit to see what would break, then switch it to Deny.', path: [...toCreate, 'audit-to-audit-n'], outcome: 'audit-n' },
      ],
    },
    {
      id: 'dine', title: 'Fixed after creation', outcome: 'allow', result: 'Settings deployed',
      steps: [
        start('A team creates a key vault but forgets to send its logs to the central Log Analytics workspace.'),
        { id: 'created', title: 'Created first', caption: 'Nothing earlier stops the vault, and the resource provider creates it. DeployIfNotExists and AuditIfNotExists are only evaluated after the resource provider returns success.', path: toCreate },
        { id: 'check', title: 'The related resource is missing', caption: 'The policy looks for diagnostic settings on the vault that send logs to the central workspace. The existence condition isn’t met, so it is missing.', path: [...toCreate, 'create-dine', 'dine'], code: { doc: 'diag', find: ['"type": "Microsoft.Insights', '"existenceCondition"'] } },
        { id: 'deploy', title: 'Deployed by the assignment’s identity', caption: 'The assignment’s managed identity, with the roles in roleDefinitionIds, deploys the diagnostic settings template. For vaults that already existed, a remediation task does the same.', path: [...toCreate, 'create-dine', 'dine', 'dine-to-fix'], outcome: 'fix', code: { doc: 'diag', find: ['"roleDefinitionIds"', '"deployment"'] } },
      ],
    },
  ],
  source: { title: 'Microsoft: Azure Policy definitions effect basics', url: 'https://learn.microsoft.com/azure/governance/policy/concepts/effect-basics' },
  transcript: 'This follows Microsoft’s documented order of evaluation for Azure Policy effects on a create or update request: disabled first, then append and modify, deny, audit, manual and auditIfNotExists, with deployIfNotExists and auditIfNotExists evaluated after the resource provider returns success, and denyAction last. Each assignment is evaluated separately and the most restrictive result applies. Shown one policy at a time; definitions are shortened.',
  related: { tools: ['tag-strategy-builder', 'compliance-readiness-mapper'], walkthroughs: ['azure-management-hierarchy', 'azure-rbac-evaluation', 'cloud-policy-evaluation-overview'] },
})
