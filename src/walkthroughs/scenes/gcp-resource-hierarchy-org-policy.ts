import type { Edge, Scene } from '../types'

/**
 * No. 96 (handoff part 2 §3.5): the Google Cloud resource hierarchy (organisation, folders, projects, resources), IAM
 * allow policies inherited and combined, IAM deny policies, and Organization Policy Service constraints with
 * inheritance, merging and dry run. ArchiMate (no vendor icons); Contoso and its names are fictional.
 */
const N = { w: 190, h: 80 }
const link = (from: string, to: string, hidden = true): Edge => ({ id: `${from}-${to}`, from, to, kind: 'archimate:composition', fromSide: 'bottom', toSide: 'top', hidden })
export const gcpResourceHierarchyOrgPolicy: Scene = {
  slug: 'gcp-resource-hierarchy-org-policy',
  title: 'Google Cloud resource hierarchy and organisation policies',
  summary: 'How Google Cloud organises resources under an organisation, folders and projects, how IAM roles granted high up are inherited, and how organisation policy constraints such as allowed locations and no external IPs flow down.',
  category: 'cloud-infrastructure',
  notation: 'archimate',
  canvas: { w: 1200, h: 660 },
  nodes: [
    { id: 'org', kind: 'archimate:grouping', label: 'Organisation: contoso.com', x: 500, y: 20, ...N },
    { id: 'f-prod', kind: 'archimate:grouping', label: 'Folder: Production', x: 260, y: 170, ...N, hidden: true },
    { id: 'f-dev', kind: 'archimate:grouping', label: 'Folder: Development', x: 760, y: 170, ...N, hidden: true },
    { id: 'p-shop', kind: 'archimate:node', label: 'Project: shop-prod', sublabel: 'billing, APIs, quotas', x: 140, y: 330, ...N, hidden: true },
    { id: 'p-data', kind: 'archimate:node', label: 'Project: data-prod', x: 380, y: 330, ...N, hidden: true },
    { id: 'p-dev', kind: 'archimate:node', label: 'Project: shop-dev', x: 760, y: 330, ...N, hidden: true },
    { id: 'vm', kind: 'archimate:device', label: 'VM: web-1', x: 40, y: 500, w: 170, h: 80, hidden: true },
    { id: 'bkt', kind: 'archimate:artifact', label: 'Bucket: shop-assets', x: 240, y: 500, w: 170, h: 80, hidden: true },
    { id: 'iam', kind: 'archimate:business-role', label: 'Group sre@ : Compute Admin', x: 990, y: 20, w: 190, h: 80, hidden: true },
    { id: 'op', kind: 'archimate:constraint', label: 'Org policy: resource locations = europe-west2', x: 990, y: 330, w: 190, h: 90, hidden: true },
  ],
  edges: [
    link('org', 'f-prod'), link('org', 'f-dev'), link('f-prod', 'p-shop'), link('f-prod', 'p-data'), link('f-dev', 'p-dev'),
    link('p-shop', 'vm'), link('p-shop', 'bkt'),
    { id: 'iam-org', from: 'iam', to: 'org', kind: 'archimate:assignment', fromSide: 'left', toSide: 'right', route: 'straight', hidden: true },
    { id: 'op-f', from: 'op', to: 'f-prod', kind: 'archimate:influence', fromSide: 'top', toSide: 'right', route: [[1085, 290], [590, 290], [590, 210]], hidden: true },
  ],
  steps: [
    {
      id: 'org', title: 'The organisation at the top',
      caption: 'A Google Cloud organisation is tied to a Cloud Identity or Google Workspace domain, here contoso.com. Everything the company owns sits beneath it, so it is the place for company-wide rules.',
      actions: [{ do: 'highlight', target: 'org', colour: 'violet' }],
    },
    {
      id: 'folders', title: 'Folders group projects',
      caption: 'Folders group projects by environment, department or team, and can nest up to ten levels. Contoso uses one folder for production and one for development.',
      actions: [{ do: 'show', target: ['f-prod', 'f-dev', 'org-f-prod', 'org-f-dev'] }],
    },
    {
      id: 'projects', title: 'Projects hold the resources',
      caption: 'Every resource belongs to exactly one project. A project is where APIs are enabled, quotas apply and costs are billed, and it has a globally unique project ID that can’t be changed.',
      actions: [{ do: 'show', target: ['p-shop', 'p-data', 'p-dev', 'f-prod-p-shop', 'f-prod-p-data', 'f-dev-p-dev'] }, { do: 'show', target: ['vm', 'bkt', 'p-shop-vm', 'p-shop-bkt'], at: 600 }],
    },
    {
      id: 'iam', title: 'IAM roles are inherited',
      caption: 'Granting the SRE group Compute Admin on the organisation gives it that role on every folder, project and VM below. A resource’s effective allow policy is its own plus everything inherited, combined.',
      actions: [{ do: 'show', target: ['iam', 'iam-org'] }, { do: 'packet', edge: 'iam-org', label: 'role', at: 300 }, { do: 'packet', edge: 'org-f-prod', at: 900 }, { do: 'packet', edge: 'f-prod-p-shop', at: 1400 }, { do: 'packet', edge: 'p-shop-vm', at: 1900 }],
    },
    {
      id: 'deny', title: 'Removing access needs a deny',
      caption: 'Because allow policies only add up, a project can’t take away a role granted above it. IAM deny policies, attached at the organisation, a folder or a project, can block specific permissions regardless of roles.',
      actions: [{ do: 'badge', target: 'p-dev', text: 'Can’t remove inherited roles', tone: 'warn' }],
    },
    {
      id: 'orgpolicy', title: 'Organisation policies limit what can exist',
      caption: 'The Organization Policy Service controls what resources can be like, not who can act. A constraint on the Production folder restricts resource locations to europe-west2, for every project inside it.',
      actions: [{ do: 'show', target: 'op' }, { do: 'draw', edge: 'op-f', at: 300 }, { do: 'packet', edge: 'op-f', label: 'constraint', colour: 'violet', at: 600 }, { do: 'packet', edge: 'f-prod-p-shop', at: 1400 }, { do: 'packet', edge: 'f-prod-p-data', at: 1400 }],
    },
    {
      id: 'blocked', title: 'Blocked even for an admin',
      caption: 'An SRE tries to create a bucket in us-central1 in shop-prod. IAM allows it, but the location constraint denies it. Policies are checked when resources are created or changed.',
      actions: [{ do: 'badge', target: 'bkt', text: 'us-central1 denied', tone: 'fail' }],
    },
    {
      id: 'merge', title: 'Inherit, merge or override',
      caption: 'Lower levels can inherit a policy, merge their own values with it or replace it, where the constraint allows. New constraints can be tried in dry-run mode, which logs violations without blocking.',
      actions: [{ do: 'highlight', target: ['f-prod', 'f-dev'], colour: 'cyan' }],
    },
  ],
  transcript: 'The Google Cloud resource hierarchy (organisation, folders nested up to ten levels, projects, resources), IAM allow policy inheritance, IAM deny policies, and the Organization Policy Service with list and boolean constraints, inheritance, merging and dry run, as documented by Google Cloud. Drawn in ArchiMate rather than vendor icons; Contoso is fictional.',
  related: { tools: ['cloud-naming-generator', 'iam-blueprint-generator', 'tag-strategy-builder'], articles: ['cloud-naming-convention-azure-aws-gcp'], walkthroughs: ['cloud-resource-hierarchy', 'azure-management-hierarchy', 'aws-organizations-scp-inheritance'] },
}
