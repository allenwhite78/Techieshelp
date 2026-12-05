/** Cloud tagging standard, with Azure Policy and AWS tag policy / SCP to enforce it. Pure functions. */

export type Case = 'pascal' | 'lower' | 'kebab' | 'snake'
export type Tag = { name: string; required: boolean; values: string; example: string; purpose: string }
export type Spec = { org: string; convention: Case; enforce: 'audit' | 'deny'; azure: boolean; aws: boolean; gcp: boolean; tags: Tag[] }

export const CASE_LABELS: Record<Case, string> = { pascal: 'PascalCase (CostCentre)', lower: 'lowercase (costcentre)', kebab: 'kebab-case (cost-centre)', snake: 'snake_case (cost_centre)' }

const words = (s: string) => s.trim().split(/[^A-Za-z0-9]+|(?<=[a-z0-9])(?=[A-Z])/).filter(Boolean)
export function keyFor(name: string, c: Case): string {
  const w = words(name)
  if (c === 'pascal') return w.map((x) => x[0].toUpperCase() + x.slice(1).toLowerCase()).join('')
  if (c === 'lower') return w.join('').toLowerCase()
  if (c === 'kebab') return w.join('-').toLowerCase()
  return w.join('_').toLowerCase()
}
/** GCP labels: lower-case letters, digits, underscores and hyphens; keys start with a letter; max 63. */
export const gcpKey = (name: string) => keyFor(name, 'snake').slice(0, 63)
export const gcpValue = (v: string) => v.toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 63)
export const valuesOf = (t: Tag) => t.values.split(',').map((v) => v.trim()).filter(Boolean)

export const PRESETS: Record<string, { label: string; tags: Tag[] }> = {
  minimum: {
    label: 'Minimum (4)',
    tags: [
      { name: 'Cost Centre', required: true, values: '', example: 'CC1234', purpose: 'Who pays: matches the finance cost centre' },
      { name: 'Owner', required: true, values: '', example: 'platform-team@contoso.com', purpose: 'Who to contact; use a team mailbox, not a person' },
      { name: 'Environment', required: true, values: 'prod, uat, test, dev', example: 'prod', purpose: 'Lifecycle stage; drives policies and shutdown schedules' },
      { name: 'Application', required: true, values: '', example: 'payments-api', purpose: 'The workload or service the resource belongs to' },
    ],
  },
  standard: { label: 'Standard (7)', tags: [] },
  full: { label: 'Full (10)', tags: [] },
}
PRESETS.standard.tags = [
  ...PRESETS.minimum.tags,
  { name: 'Business Unit', required: false, values: '', example: 'retail', purpose: 'Groups costs for showback by department' },
  { name: 'Data Classification', required: true, values: 'public, internal, confidential, restricted', example: 'internal', purpose: 'Highest sensitivity of data held; drives security controls' },
  { name: 'Criticality', required: false, values: 'tier1, tier2, tier3', example: 'tier2', purpose: 'Business impact; sets backup and DR expectations' },
]
PRESETS.full.tags = [
  ...PRESETS.standard.tags,
  { name: 'Project', required: false, values: '', example: 'crm-migration', purpose: 'Time-boxed project spend' },
  { name: 'Expiry Date', required: false, values: '', example: '2027-03-31', purpose: 'When temporary resources can be deleted (YYYY-MM-DD)' },
  { name: 'Managed By', required: false, values: 'terraform, bicep, portal, pipeline', example: 'terraform', purpose: 'How it was deployed, so nobody edits IaC resources by hand' },
]

export function validate(s: Spec): { errors: string[]; warnings: string[] } {
  const errors: string[] = []
  const warnings: string[] = []
  if (!s.tags.length) errors.push('Add at least one tag.')
  if (!s.azure && !s.aws && !s.gcp) errors.push('Choose at least one cloud.')
  const seen = new Set<string>()
  for (const t of s.tags) {
    const k = keyFor(t.name, s.convention)
    if (!k) { errors.push('Every tag needs a name.'); continue }
    if (seen.has(k.toLowerCase())) errors.push(`${k} is listed twice (tag names aren’t case-sensitive in Azure).`)
    seen.add(k.toLowerCase())
    if (s.azure && /^(microsoft|azure|windows)/i.test(k)) errors.push(`${k}: Azure reserves names starting with microsoft, azure or windows.`)
    if (s.aws && /^aws/i.test(k)) errors.push(`${k}: AWS reserves the aws: prefix.`)
    if (s.aws && k.length > 128) errors.push(`${k}: AWS tag keys can be at most 128 characters.`)
    if (s.gcp && !/^[a-z]/.test(gcpKey(t.name))) errors.push(`${t.name}: GCP label keys must start with a letter.`)
    for (const v of valuesOf(t)) {
      if (v.length > 256) errors.push(`${k}: values can be at most 256 characters.`)
      if (/["'$`\\]/.test(v)) errors.push(`${k}: keep quotes, $ and backslashes out of allowed values.`)
      if (s.gcp && gcpValue(v) !== v) warnings.push(`${k}: GCP stores “${v}” as “${gcpValue(v)}” (lower-case only).`)
    }
  }
  if (s.gcp && s.convention === 'pascal') warnings.push('GCP labels are lower-case only, so they will use snake_case keys. Pick a lower-case convention to keep keys identical across clouds.')
  const required = s.tags.filter((t) => t.required).length
  if (required > 6) warnings.push(`${required} required tags is a lot; people start entering junk. Four to six is a common sweet spot.`)
  if (s.tags.length > 15) warnings.push('More than 15 tags is hard to keep accurate. Azure and AWS allow 50 per resource, GCP 64 labels.')
  if (!s.tags.some((t) => /cost|billing/i.test(t.name))) warnings.push('No cost centre or billing tag: you won’t be able to allocate spend.')
  if (!s.tags.some((t) => /owner|contact/i.test(t.name))) warnings.push('No owner tag: orphaned resources will be hard to clean up.')
  return { errors, warnings }
}

export function toMarkdown(s: Spec): string {
  const out = [`# ${s.org.trim() || 'Cloud'} tagging standard`, '', `Tag names use ${CASE_LABELS[s.convention].split(' ')[0]}. Required tags are enforced with policy (${s.enforce === 'deny' ? 'non-compliant deployments are blocked' : 'non-compliant resources are reported'}).`, '']
  out.push(`| Tag | Required | Allowed values | Example | Purpose${s.gcp ? ' | GCP label' : ''} |`, `| --- | --- | --- | --- | ---${s.gcp ? ' | ---' : ''} |`)
  for (const t of s.tags) out.push(`| \`${keyFor(t.name, s.convention)}\` | ${t.required ? 'Yes' : 'No'} | ${valuesOf(t).join(', ') || 'Any'} | ${t.example} | ${t.purpose}${s.gcp ? ` | \`${gcpKey(t.name)}\`` : ''} |`)
  out.push('', '## Rules', '', '- Tag at the resource group (Azure), account or stack level too, so costs roll up.', '- Use team mailboxes or distribution lists for owners, not individuals.', '- Values are lower-case unless the table says otherwise.', '- Turn on cost allocation: activate these tags in AWS Billing, and use them as dimensions in Azure Cost Management and GCP billing export.')
  return out.join('\n') + '\n'
}

const slugName = (k: string) => k.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const CONTRIBUTOR = '/providers/microsoft.authorization/roleDefinitions/b24988ac-6180-42a0-ab88-20f7382dd24c'

/** Custom Azure Policy definitions: require on resource groups, inherit from resource group, allowed values. */
export function azureDefinitions(s: Spec) {
  const effect = s.enforce === 'deny' ? 'deny' : 'audit'
  const defs: { name: string; displayName: string; mode: 'All' | 'Indexed'; policyRule: unknown }[] = []
  for (const t of s.tags) {
    const k = keyFor(t.name, s.convention)
    const f = `tags['${k}']`
    if (t.required) {
      defs.push({
        name: `require-rg-tag-${slugName(k)}`, displayName: `Require tag ${k} on resource groups`, mode: 'All',
        policyRule: { if: { allOf: [{ field: 'type', equals: 'Microsoft.Resources/subscriptions/resourceGroups' }, { field: f, exists: 'false' }] }, then: { effect } },
      })
      defs.push({
        name: `inherit-tag-${slugName(k)}`, displayName: `Inherit tag ${k} from the resource group if missing`, mode: 'Indexed',
        policyRule: {
          if: { allOf: [{ field: f, exists: 'false' }, { value: `[resourceGroup().tags['${k}']]`, notEquals: '' }] },
          then: { effect: 'modify', details: { roleDefinitionIds: [CONTRIBUTOR], operations: [{ operation: 'add', field: f, value: `[resourceGroup().tags['${k}']]` }] } },
        },
      })
    }
    const vals = valuesOf(t)
    if (vals.length) defs.push({
      name: `allowed-values-${slugName(k)}`, displayName: `Allowed values for tag ${k}`, mode: 'All',
      policyRule: { if: { allOf: [{ field: f, exists: 'true' }, { field: f, notIn: vals }] }, then: { effect } },
    })
  }
  return defs
}

export function toAzureCli(s: Spec): string {
  const defs = azureDefinitions(s)
  const lines = [
    '#!/usr/bin/env bash',
    '# Creates the tagging policies, groups them in an initiative and assigns it to the current subscription.',
    'set -euo pipefail',
    'SUB=$(az account show --query id -o tsv)',
    'LOCATION=uksouth   # where the policy assignment\'s managed identity lives',
    '',
  ]
  for (const d of defs) lines.push(`cat > ${d.name}.json <<'EOF'\n${JSON.stringify(d.policyRule, null, 2)}\nEOF\naz policy definition create --name '${d.name}' --display-name '${d.displayName}' --mode ${d.mode} --rules ${d.name}.json -o none\n`)
  lines.push(
    '',
    `DEFS='${JSON.stringify(defs.map((d) => ({ policyDefinitionId: `/subscriptions/SUB_ID/providers/Microsoft.Authorization/policyDefinitions/${d.name}` })))}'`,
    'DEFS=${DEFS//SUB_ID/$SUB}',
    "az policy set-definition create --name 'tagging-standard' --display-name 'Tagging standard' --definitions \"$DEFS\" -o none",
    '',
    '# The managed identity lets the inherit policies add missing tags.',
    "az policy assignment create --name 'tagging-standard' --display-name 'Tagging standard' \\",
    '  --policy-set-definition tagging-standard --scope "/subscriptions/$SUB" \\',
    '  --mi-system-assigned --location "$LOCATION" --identity-scope "/subscriptions/$SUB" --role Contributor -o none',
    '',
    '# Existing resources: run a remediation task for each inherit policy once the assignment has evaluated (up to 30 minutes).',
  )
  for (const d of defs.filter((x) => x.name.startsWith('inherit-'))) lines.push(`# az policy remediation create --name 'fix-${d.name}' --policy-assignment tagging-standard --definition-reference-id <reference id of ${d.name}>`)
  return lines.join('\n') + '\n'
}

const AWS_ENFORCED = ['ec2:instance', 'ec2:volume', 'rds:db', 's3:bucket']

/** AWS Organizations tag policy: standardises key case and allowed values. */
export function awsTagPolicy(s: Spec) {
  const tags: Record<string, unknown> = {}
  for (const t of s.tags) {
    const k = keyFor(t.name, s.convention)
    const entry: Record<string, unknown> = { tag_key: { '@@assign': k } }
    const vals = valuesOf(t)
    if (vals.length) entry.tag_value = { '@@assign': vals }
    if (vals.length && s.enforce === 'deny') entry.enforced_for = { '@@assign': AWS_ENFORCED }
    tags[k.toLowerCase()] = entry
  }
  return { tags }
}

/** Service control policy that blocks launching EC2 instances and volumes without the required tags. */
export function awsScp(s: Spec) {
  const req = s.tags.filter((t) => t.required).map((t) => keyFor(t.name, s.convention))
  return {
    Version: '2012-10-17',
    Statement: req.map((k) => ({
      Sid: `Require${k.replace(/[^A-Za-z0-9]/g, '')}`,
      Effect: 'Deny',
      Action: ['ec2:RunInstances', 'ec2:CreateVolume'],
      Resource: ['arn:aws:ec2:*:*:instance/*', 'arn:aws:ec2:*:*:volume/*'],
      Condition: { Null: { [`aws:RequestTag/${k}`]: 'true' } },
    })),
  }
}
