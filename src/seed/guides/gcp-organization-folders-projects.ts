/**
 * G3 (Google Cloud), guide 1: organisation, admin groups, folders and projects, with the domain-wide default roles
 * removed. Written under the label-to-source check (npm run guides:labels).
 * Sources checked 14 Dec 2026 (Google moved its docs to docs.cloud.google.com this month):
 * - Creating and managing organization resources (the old 'Set up an organization' page now redirects here): created automatically for a Google Workspace or Cloud Identity account
 *   with a verified domain (on first console sign-in or first project or billing account); one organisation per account.
 * - Creating and managing organization resources: at creation, everyone in the domain gets Project Creator
 *   (roles/resourcemanager.projectCreator) and Billing Account Creator (roles/billing.creator) on the organisation.
 * - Managing default organization roles: Manage resources page; grant Billing > Billing Account Creator and Resource
 *   Manager > Project Creator to specific principals, then remove the domain-wide defaults.
 * - Recommended user groups and IAM roles: grp-gcp-org-admin (Organization Administrator, assign carefully), billing
 *   admins (Billing Account Administrator, Billing Account Creator, Organization Viewer).
 * - Creating and managing folders: Folder Admin or Folder Creator at the parent; Manage resources > Create folder >
 *   Folder name > Parent resource > Create; up to 10 levels; 300 child folders; names 3–30 characters; must be empty
 *   to delete.
 * - gcloud CLI 570.0.0 help: organizations list / get-iam-policy / add-iam-policy-binding / remove-iam-policy-binding;
 *   resource-manager folders create --display-name --organization|--folder; projects create --folder --name;
 *   billing projects link --billing-account; projects delete.
 * Not run here (no Google Cloud organisation); each command's syntax checked with gcloud's own help.
 */
import type { GuideSeed } from '.'

const D = 'https://docs.cloud.google.com'
const S = {
  manageOrg: { title: 'Creating and managing organization resources', url: `${D}/resource-manager/docs/creating-managing-organization` },
  defaults: { title: 'Managing default organization roles', url: `${D}/resource-manager/docs/default-access-control` },
  groups: { title: 'Recommended user groups and IAM roles', url: `${D}/docs/security/security-best-practices-catalog/recommended-iam-groups` },
  folders: { title: 'Creating and managing folders', url: `${D}/resource-manager/docs/creating-managing-folders` },
  gOrgs: { title: 'gcloud organizations (reference)', url: `${D}/sdk/gcloud/reference/organizations` },
  gFolders: { title: 'gcloud resource-manager folders create (reference)', url: `${D}/sdk/gcloud/reference/resource-manager/folders/create` },
  gProjects: { title: 'gcloud projects create (reference)', url: `${D}/sdk/gcloud/reference/projects/create` },
  projects: { title: 'Creating and managing projects', url: `${D}/resource-manager/docs/creating-managing-projects` },
  gBilling: { title: 'gcloud billing projects link (reference)', url: `${D}/sdk/gcloud/reference/billing/projects/link` },
  gUndelete: { title: 'gcloud projects undelete (reference)', url: `${D}/sdk/gcloud/reference/projects/undelete` },
}

export const gcpOrganizationFoldersProjects: GuideSeed = {
  slug: 'gcp-organization-folders-projects',
  title: 'Google Cloud organisation, folders and projects: a clean starting structure',
  summary: 'Set up a Google Cloud organisation the way you’ll want it in a year: admin groups instead of named people, folders for production and non-production, projects created inside them, and the domain-wide Project Creator and Billing Account Creator roles taken back from everyone.',
  outcome: 'By the end your organisation has an admin group with Organization Administrator, a billing admin group, folders for each environment, a first project in each linked to billing, and only those groups able to create projects and billing accounts.',
  inShort: 'Sign in as the Google Workspace or Cloud Identity super admin so the organisation exists. Create admin groups and grant them Organization Administrator and the billing roles at the organisation. Create production and non-production folders with gcloud resource-manager folders create, create projects inside them with gcloud projects create --folder, and link billing. Then remove Project Creator and Billing Account Creator from the whole domain.',
  keyPoints: [
    { point: 'The organisation is created automatically for a Google Workspace or Cloud Identity account with a verified domain.' },
    { point: 'Every user in the domain gets Project Creator and Billing Account Creator on the organisation at first; Google says these defaults aren’t meant for regular operation.' },
    { point: 'Grant roles to groups, not people: membership changes then don’t need IAM edits.' },
    { point: 'Folders nest up to 10 levels deep; keep it shallow, with policies set where they apply.' },
    { point: 'Grant Project Creator to your admins before removing it from the domain, or nobody can create projects.' },
  ],
  guideType: 'baseline',
  category: 'google-cloud',
  vendors: ['google'],
  product: 'Google Cloud Resource Manager',
  difficulty: 'beginner',
  timeMinutes: 40,
  costNote: 'Organisations, folders and projects are free; you pay for what runs in the projects',
  freeToTry: true,
  worksWith: 'Google Cloud with Google Workspace or Cloud Identity, gcloud CLI 570 (December 2026)',
  licences: 'A Google Workspace or Cloud Identity account (Cloud Identity Free works).',
  roles: [{ role: 'Google Workspace or Cloud Identity super admin, then Organization Administrator' }],
  prerequisites: [
    { item: 'A Google Workspace or Cloud Identity account for {{domain}}, with the domain verified.' },
    { item: 'Groups in Google Workspace or Cloud Identity: {{orgAdmins}} and {{billingAdmins}}, each with at least two members.' },
    { item: 'The gcloud CLI, signed in as the super admin (gcloud auth login).' },
  ],
  blastRadius: 'Changes who can create projects and billing accounts across the whole organisation, and adds folders and projects. Existing projects keep running.',
  productionWarning: 'Removing the domain-wide defaults stops everyone else creating projects and billing accounts. Tell people first, and grant the roles to the right groups before you remove them.',
  sceneSlug: 'guide-gcp-org-structure',
  variables: [
    { key: 'domain', label: 'Organisation domain', default: 'contoso.example', pattern: '^([a-z0-9-]+\\.)+[a-z]{2,}$' },
    { key: 'orgId', label: 'Organisation ID', default: '000000000000', pattern: '^\\d{6,20}$', help: 'From gcloud organizations list.' },
    { key: 'orgAdmins', label: 'Organisation admin group', default: 'gcp-org-admins@contoso.example', pattern: '^[^\\s@]+@[^\\s@]+$' },
    { key: 'billingAdmins', label: 'Billing admin group', default: 'gcp-billing-admins@contoso.example', pattern: '^[^\\s@]+@[^\\s@]+$' },
    { key: 'billingAccount', label: 'Billing account ID', default: '000000-000000-000000', pattern: '^[0-9A-F]{6}-[0-9A-F]{6}-[0-9A-F]{6}$' },
    { key: 'prefix', label: 'Project ID prefix', default: 'contoso', pattern: '^[a-z][a-z0-9-]{2,15}$' },
  ],
  steps: [
    {
      key: 'org',
      title: 'Confirm the organisation exists',
      diagramFocus: ['org'],
      why: 'Google creates the organisation for a Workspace or Cloud Identity account with a verified domain when its super admin first signs in to the console or creates a project or billing account. Everything else hangs off its ID.',
      portal: {
        breadcrumb: [{ item: 'Google Cloud console' }, { item: 'Manage resources' }],
        settings: [{ setting: 'Organisation', value: '{{domain}} at the top of the list' }],
      },
      cli: { tool: 'gcloud', code: 'gcloud organizations list' },
      verify: { shell: 'bash', code: 'gcloud organizations list', expected: 'One row with DISPLAY_NAME {{domain}} and its ID; use that ID as {{orgId}}.' },
      rollback: 'Nothing to undo.',
      sources: [S.manageOrg, S.gOrgs],
    },
    {
      key: 'admin-groups',
      title: 'Give the admin groups their roles',
      diagramFocus: ['org', 'groups'],
      why: 'Google recommends granting roles to groups rather than individuals, and a small group for Organization Administrator, which can reach every resource. Billing admins get the billing roles separately.',
      portal: {
        breadcrumb: [{ item: 'Manage resources' }, { item: '{{domain}}' }, { item: 'Permissions (info panel)' }],
        settings: [
          { setting: '{{orgAdmins}}', value: 'Organization Administrator, Folder Admin, Project Creator' },
          { setting: '{{billingAdmins}}', value: 'Billing Account Administrator, Billing Account Creator, Organization Viewer' },
        ],
      },
      cli: { tool: 'gcloud', code: 'for r in roles/resourcemanager.organizationAdmin roles/resourcemanager.folderAdmin roles/resourcemanager.projectCreator; do\n  gcloud organizations add-iam-policy-binding {{orgId}} --member=group:{{orgAdmins}} --role=$r\ndone\nfor r in roles/billing.admin roles/billing.creator roles/resourcemanager.organizationViewer; do\n  gcloud organizations add-iam-policy-binding {{orgId}} --member=group:{{billingAdmins}} --role=$r\ndone' },
      watchOut: 'Keep Organization Administrator to a handful of people: it can grant itself anything.',
      verify: { shell: 'bash', code: "gcloud organizations get-iam-policy {{orgId}} \\\n  --flatten='bindings[].members' --filter='bindings.members:group:' \\\n  --format='table(bindings.role,bindings.members)'", expected: 'Rows for both groups with the six roles above.' },
      rollback: 'gcloud organizations remove-iam-policy-binding {{orgId}} --member=group:GROUP --role=ROLE for each grant.',
      sources: [S.groups, S.defaults, S.gOrgs],
    },
    {
      key: 'folders',
      title: 'Create folders for each environment',
      diagramFocus: ['folders'],
      why: 'Folders group projects so policies and access can be set once for everything inside. Separate production and non-production folders let you treat them differently from day one.',
      portal: {
        breadcrumb: [{ item: 'Manage resources' }, { item: 'Create folder' }, { item: 'Standard Google Cloud folder' }],
        settings: [
          { setting: 'Folder name', value: 'production, then non-production (3–30 characters)' },
          { setting: 'Parent resource', value: '{{domain}}' },
        ],
      },
      cli: { tool: 'gcloud', code: 'gcloud resource-manager folders create --display-name=production --organization={{orgId}}\ngcloud resource-manager folders create --display-name=non-production --organization={{orgId}}' },
      watchOut: 'Folders can nest 10 levels deep, but every level is something to explain; two levels is plenty to start.',
      verify: { shell: 'bash', code: 'gcloud resource-manager folders list --organization={{orgId}}', expected: 'production and non-production, each with a folder ID.' },
      rollback: 'Delete an empty folder from Manage resources (a folder must be empty before it can be deleted).',
      sources: [S.folders, S.gFolders],
    },
    {
      key: 'projects',
      title: 'Create a project in each folder and link billing',
      diagramFocus: ['folders', 'projects'],
      why: 'Creating projects straight into their folder means they inherit the right access from the start. Projects need a billing account linked before paid services work.',
      portal: {
        breadcrumb: [{ item: 'Manage resources' }, { item: 'Create project' }, { item: 'New project' }],
        settings: [
          { setting: 'Project name (edit the generated ID)', value: '{{prefix}}-prod-app, {{prefix}}-nonprod-app' },
          { setting: 'Parent resource', value: 'The matching folder' },
          { setting: 'Billing account', value: '{{billingAccount}}' },
        ],
      },
      cli: { tool: 'gcloud', code: 'gcloud projects create {{prefix}}-prod-app --folder=PROD_FOLDER_ID --name="Prod app"\ngcloud projects create {{prefix}}-nonprod-app --folder=NONPROD_FOLDER_ID --name="Non-prod app"\ngcloud billing projects link {{prefix}}-prod-app --billing-account={{billingAccount}}\ngcloud billing projects link {{prefix}}-nonprod-app --billing-account={{billingAccount}}' },
      watchOut: 'A project ID can’t be one that’s in use or was ever used, including by deleted projects, so pick a naming scheme first.',
      verify: { shell: 'bash', code: 'gcloud projects describe {{prefix}}-prod-app --format="value(parent.type,parent.id)"', expected: 'folder and the production folder ID.' },
      rollback: 'gcloud projects delete {{prefix}}-prod-app (soft-deleted; fully deleted after 30 days, and gcloud projects undelete brings it back before then).',
      sources: [S.gProjects, S.gBilling, S.folders, S.projects, S.gUndelete],
    },
    {
      key: 'defaults',
      title: 'Take the default creator roles back from the domain',
      diagramFocus: ['org'],
      why: 'Google gives everyone in the domain Project Creator and Billing Account Creator so they can start straight away, and says these defaults aren’t intended for regular operation. With the admin groups holding those roles, remove them from the domain.',
      portal: {
        breadcrumb: [{ item: 'Manage resources' }, { item: '{{domain}}' }, { item: 'Permissions (info panel)' }],
        settings: [
          { setting: 'domain:{{domain}}', value: 'Remove Project Creator and Billing Account Creator' },
        ],
      },
      cli: { tool: 'gcloud', code: 'gcloud organizations remove-iam-policy-binding {{orgId}} \\\n  --member=domain:{{domain}} --role=roles/resourcemanager.projectCreator\ngcloud organizations remove-iam-policy-binding {{orgId}} \\\n  --member=domain:{{domain}} --role=roles/billing.creator' },
      watchOut: 'Do this only after step 2: otherwise nobody can create projects or billing accounts.',
      verify: { shell: 'bash', code: "gcloud organizations get-iam-policy {{orgId}} \\\n  --flatten='bindings[].members' --filter='bindings.members:domain:' \\\n  --format='table(bindings.role,bindings.members)'", expected: 'No rows for domain:{{domain}}.' },
      rollback: 'Add the domain back with gcloud organizations add-iam-policy-binding {{orgId}} --member=domain:{{domain}} --role=ROLE.',
      sources: [S.defaults, S.manageOrg, S.gOrgs],
    },
  ],
  goodLooksLike: [
    { item: 'Organization Administrator is held by one small group, not by named individuals.' },
    { item: 'Billing roles sit with a separate billing admin group.' },
    { item: 'Projects live in production and non-production folders, not directly under the organisation.' },
    { item: 'The domain no longer holds Project Creator or Billing Account Creator.' },
  ],
  finalChecks: 'The admin groups hold their roles, both folders exist with a project each linked to billing, and the organisation policy has no domain-wide creator roles.',
  teardown: 'Delete the test projects, then the empty folders, and add the domain-wide roles back only if you want the default behaviour again.',
  related: {
    tools: ['iam-blueprint-generator', 'cloud-naming-generator', 'tag-strategy-builder'],
    walkthroughs: ['gcp-resource-hierarchy-org-policy', 'cloud-resource-hierarchy'],
    articles: ['cloud-naming-convention-azure-aws-gcp', 'cloud-tagging-strategy'],
    cheatSheets: [],
    guides: ['gcp-iam-least-privilege', 'gcp-cloud-run-deploy', 'google-workspace-sso-entra-id'],
  },
  nextSteps: [
    { label: 'How the resource hierarchy and org policies work', href: '/walkthroughs/gcp-resource-hierarchy-org-policy' },
    { label: 'Cloud naming generator', href: '/apps/cloud-naming-generator' },
  ],
  faqs: [
    { question: 'How do I get a Google Cloud organisation?', answer: 'It’s created automatically for a Google Workspace or Cloud Identity account with a verified domain, when the super admin first signs in to the console or creates a project or billing account.' },
    { question: 'Why remove Project Creator from the domain?', answer: 'Google grants it to everyone in the domain by default so they can start quickly, but says the defaults aren’t intended for regular operation. Grant it to an admin group instead.' },
    { question: 'How deep can folders go?', answer: 'Up to 10 levels, with no more than 300 child folders under one parent.' },
    { question: 'Can I reuse a deleted project’s ID?', answer: 'No. A project ID can’t be one that was used before, including by a deleted project, so choose a naming scheme first.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 14 Dec 2026 by build chat 2 (G3, Google Cloud) under the label-to-source check. Google moved its documentation to docs.cloud.google.com in December 2026; all links use the new host. The gcloud commands were checked against gcloud CLI 570.0.0 help, not run (no organisation here). The two admin groups’ role lists follow Google’s recommended IAM groups page, simplified to the organisation and billing admins.',
}
