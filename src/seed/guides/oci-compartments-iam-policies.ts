/**
 * G3 (OCI), guide 1: a compartment structure for a workload under the root compartment, least-privilege IAM policies
 * for network admins, an app team and auditors, and checking changes in the Audit service.
 * Written under the label-to-source check (npm run guides:labels).
 * Sources checked 14 Dec 2026:
 * - Creating a Compartment: Identity & Security > Identity > Compartments > Create compartment; Name (unique within the
 *   parent, up to 100 characters), Description, Parent compartment; hierarchies up to six levels deep; CLI
 *   oci iam compartment create.
 * - Deleting a Compartment: must be empty of all resources, including policies attached to it; Actions > Delete;
 *   Deleting then Deleted; a random string is appended to the name; shown for 90 days.
 * - IAM Policies Overview: Allow <subject> to <verb> <resource> in <location>; policies only allow; the group is
 *   prefixed by the identity domain name unless the default identity domain is used.
 * - Location: compartment path with a colon (Project-A:Project-A2) for a compartment that isn't a direct child.
 * - Policy Inheritance: compartments inherit policies from their parent; built-in Administrators policy.
 * - Policy Attachment: a policy in the root compartment applies to the whole tenancy; users with access only to a
 *   child compartment can't change it.
 * - Common Policies: compartment admin, network admins (manage virtual-network-family), instance launchers
 *   (manage instance-family, read app-catalog-listing in tenancy, use volume-family, use virtual-network-family),
 *   auditors (inspect all-resources, read instances, read audit-events in tenancy).
 * - Verbs: inspect, read, use (no create or delete), manage.
 * - Creating a Policy: Policies list page > Create Policy; Policy Builder; Show manual editor.
 * - OCI CLI reference: iam compartment create (--compartment-id, --name, --description, --wait-for-state), iam compartment
 *   list (--compartment-id-in-subtree, --all), iam policy create (--name unique across the tenancy and can't be
 *   changed; --statements file://), audit event list (--compartment-id, --start-time, --end-time).
 * - Listing Audit Log Events: Observability & Management > Logging > Audit; retention 365 days.
 * Not run here (no OCI tenancy, and the OCI CLI can't be installed in this workspace); the freshness job checks every
 * oci command and flag against the CLI's own help.
 */
import type { GuideSeed } from '.'

const D = 'https://docs.oracle.com/en-us/iaas/Content'
const CLI = 'https://docs.oracle.com/en-us/iaas/tools/oci-cli/latest/oci_cli_docs/cmdref'
const S = {
  create: { title: 'Creating a Compartment', url: `${D}/Identity/compartments/To_create_a_compartment.htm` },
  del: { title: 'Deleting a Compartment', url: `${D}/Identity/compartments/To_delete_a_compartment.htm` },
  basics: { title: 'IAM Policies Overview', url: `${D}/Identity/policieshow/Policy_Basics.htm` },
  location: { title: 'Policy syntax: location', url: `${D}/Identity/policysyntax/location.htm` },
  inherit: { title: 'Policy Inheritance', url: `${D}/Identity/policieshow/Policy_Inheritance.htm` },
  attach: { title: 'Policy Attachment', url: `${D}/Identity/policieshow/Policy_Attachment.htm` },
  common: { title: 'Common Policies', url: `${D}/Identity/Concepts/commonpolicies.htm` },
  verbs: { title: 'Verbs', url: `${D}/Identity/policyreference/policyreference_topic-Verbs.htm` },
  createPolicy: { title: 'Creating a Policy', url: `${D}/Identity/policymgmt/managingpolicies_topic-To_create_a_policy.htm` },
  audit: { title: 'Listing Audit Log Events', url: `${D}/Audit/Tasks/listing-log-events.htm` },
  cCreate: { title: 'oci iam compartment create (reference)', url: `${CLI}/iam/compartment/create.html` },
  cList: { title: 'oci iam compartment list (reference)', url: `${CLI}/iam/compartment/list.html` },
  pCreate: { title: 'oci iam policy create (reference)', url: `${CLI}/iam/policy/create.html` },
  aList: { title: 'oci audit event list (reference)', url: `${CLI}/audit/event/list.html` },
}

export const ociCompartmentsIamPolicies: GuideSeed = {
  slug: 'oci-compartments-iam-policies',
  title: 'OCI compartments and IAM policies: a tenancy structure with least privilege',
  summary: 'Give an Oracle Cloud Infrastructure tenancy a compartment structure for a workload, with separate network, production and development compartments, then write IAM policies so network admins, an app team and auditors get only the access they need. Finish by checking the changes in the Audit service.',
  outcome: 'By the end the workload’s resources live in their own compartments rather than the root, network admins manage only the network compartment, the app team works only in development, auditors can look but not change, and every change shows in the audit log.',
  inShort: 'Create a top-level compartment under the root with network, production and development compartments inside it. Write one tenancy-level policy that lets the network group manage virtual-network-family in the network compartment and the app team manage instances in development, and another that lets auditors inspect everything. Check the policies as a member of each group, then find the changes under Audit.',
  keyPoints: [
    { point: 'Policies only allow access; they can’t deny it. Anything you don’t grant, a group can’t do.' },
    { point: 'Compartments inherit policies from their parent, so a grant on a compartment also covers everything below it.' },
    { point: 'Compartments can be nested up to six levels deep, and a name must be unique within its parent.' },
    { point: 'A compartment can only be deleted once it’s empty, including the policies attached to it.' },
    { point: 'A policy name must be unique across the tenancy and can’t be changed later.' },
  ],
  guideType: 'baseline',
  category: 'oci',
  vendors: ['oracle'],
  product: 'OCI Identity and Access Management',
  difficulty: 'intermediate',
  timeMinutes: 45,
  costNote: 'No cost: compartments, IAM policies and the Audit service are free',
  freeToTry: true,
  worksWith: 'OCI tenancies with identity domains, OCI CLI 3 (December 2026)',
  licences: 'None beyond an OCI account (Free Tier is enough).',
  roles: [{ role: 'Member of the Administrators group (or a group allowed to manage compartments and policies in the tenancy)' }],
  prerequisites: [
    { item: 'An OCI tenancy and its OCID ({{tenancyOcid}}), from the Profile menu > Tenancy.' },
    { item: 'Three groups in the Default identity domain: {{networkGroup}}, {{appGroup}} and {{auditGroup}}, each with at least one test user.' },
    { item: 'The OCI CLI installed and configured for your user, if you want to use the commands.' },
  ],
  blastRadius: 'Adds compartments and allow-only policies. Nothing existing loses access: OCI policies can’t deny, and the built-in Administrators policy is left alone.',
  productionWarning: 'Don’t edit or delete the built-in Administrators policy. If groups live in an identity domain other than Default, prefix them with the domain name or the policy won’t match them.',
  sceneSlug: 'guide-oci-compartments',
  variables: [
    { key: 'tenancyOcid', label: 'Tenancy OCID', default: 'ocid1.tenancy.oc1..exampleuniqueid', pattern: '^ocid1\\.tenancy\\.' },
    { key: 'top', label: 'Top-level compartment name', default: 'contoso', pattern: '^[A-Za-z0-9._-]{1,80}$' },
    { key: 'networkGroup', label: 'Network admin group', default: 'contoso-network-admins', pattern: '^[A-Za-z0-9._/-]+$' },
    { key: 'appGroup', label: 'App team group', default: 'contoso-app-team', pattern: '^[A-Za-z0-9._/-]+$' },
    { key: 'auditGroup', label: 'Auditor group', default: 'contoso-auditors', pattern: '^[A-Za-z0-9._/-]+$' },
  ],
  steps: [
    {
      key: 'plan',
      title: 'Plan the compartments',
      diagramFocus: ['root', 'top'],
      why: 'Compartments are where access is granted and where costs are tracked. Keeping a workload in its own compartment, with network, production and development inside it, means each group’s access can stop at a clear line. Compartments inherit policies from their parent, so think about who needs what at each level.',
      portal: {
        settings: [
          { setting: 'Root compartment (tenancy)', value: 'Leave empty of workload resources' },
          { setting: '{{top}}', value: 'One compartment for the workload' },
          { setting: 'Inside {{top}}', value: '{{top}}-network, {{top}}-prod, {{top}}-dev' },
        ],
      },
      watchOut: 'Hierarchies can be up to six levels deep, but every extra level is another place to look when access doesn’t work. Two levels is plenty for most workloads.',
      verify: { expected: 'A short list of compartments and which group works in each.' },
      rollback: 'Nothing to undo.',
      sources: [S.create, S.inherit],
    },
    {
      key: 'create',
      title: 'Create the compartments',
      diagramFocus: ['top', 'network', 'prod', 'dev'],
      why: 'Create the top-level compartment in the root, then the three inside it. Names must be unique within their parent compartment.',
      portal: {
        breadcrumb: [{ item: 'Identity & Security' }, { item: 'Identity' }, { item: 'Compartments' }],
        settings: [
          { setting: 'Create compartment (in the root)', value: 'Name {{top}}, a Description' },
          { setting: 'Open {{top}}, then Create compartment', value: '{{top}}-network, {{top}}-prod, {{top}}-dev' },
          { setting: 'Parent compartment', value: '{{top}} for the three inner ones' },
        ],
      },
      cli: { tool: 'oci', code: 'oci iam compartment create --compartment-id {{tenancyOcid}} \\\n  --name {{top}} --description "Contoso workload" \\\n  --wait-for-state ACTIVE --query \'data.id\' --raw-output\n# paste the OCID it prints:\nTOP=ocid1.compartment.oc1..PASTE_HERE\nfor c in network prod dev; do\n  oci iam compartment create --compartment-id "$TOP" \\\n    --name "{{top}}-$c" --description "Contoso $c" --wait-for-state ACTIVE\ndone' },
      verify: { shell: 'bash', code: 'oci iam compartment list --compartment-id {{tenancyOcid}} \\\n  --compartment-id-in-subtree true --all --query \'data[].name\'', expected: '{{top}}, {{top}}-network, {{top}}-prod and {{top}}-dev appear in the list.' },
      rollback: 'Delete an empty compartment from its Actions menu (three dots) > Delete. It must be empty of all resources, including policies. It shows as Deleted for 90 days with a random string added to its name.',
      sources: [S.create, S.del, S.cCreate, S.cList],
    },
    {
      key: 'workload',
      title: 'Write the workload policy in the tenancy',
      diagramFocus: ['network', 'dev'],
      why: 'A policy attached to the root compartment applies across the tenancy and can’t be changed by people who only have access to a child compartment. The compartment path ({{top}}:{{top}}-network) points each statement at a compartment that isn’t a direct child of the root. The statements follow Oracle’s common policies for network admins and for users who launch instances.',
      portal: {
        breadcrumb: [{ item: 'Identity & Security' }, { item: 'Identity' }, { item: 'Policies' }],
        settings: [
          { setting: 'Compartment', value: 'The root compartment (your tenancy)' },
          { setting: 'Create Policy', value: 'Name {{top}}-workload-access, a description' },
          { setting: 'Policy Builder', value: 'Show manual editor, then paste the statements below' },
        ],
      },
      cli: { tool: 'oci', code: 'cat > workload-statements.json <<\'EOF\'\n[\n  "Allow group {{networkGroup}} to manage virtual-network-family in compartment {{top}}:{{top}}-network",\n  "Allow group {{appGroup}} to manage instance-family in compartment {{top}}:{{top}}-dev",\n  "Allow group {{appGroup}} to use volume-family in compartment {{top}}:{{top}}-dev",\n  "Allow group {{appGroup}} to use virtual-network-family in compartment {{top}}:{{top}}-network",\n  "Allow group {{appGroup}} to read app-catalog-listing in tenancy"\n]\nEOF\noci iam policy create --compartment-id {{tenancyOcid}} \\\n  --name {{top}}-workload-access \\\n  --description "Network admins and app team in the Contoso compartments" \\\n  --statements file://workload-statements.json' },
      watchOut: 'If a group is in an identity domain other than Default, write it as DomainName/GroupName. Use (not manage) on the network lets the app team attach instances to subnets without being able to create or delete network resources.',
      verify: { shell: 'bash', code: 'oci iam policy list --compartment-id {{tenancyOcid}} --all \\\n  --query "data[?name==\'{{top}}-workload-access\'].statements"', expected: 'The five statements, exactly as written.' },
      rollback: 'Delete the {{top}}-workload-access policy from the Policies list page, or edit its statements. Nobody loses access they had before it existed.',
      sources: [S.common, S.location, S.attach, S.verbs, S.basics, S.createPolicy, S.pCreate],
    },
    {
      key: 'auditors',
      title: 'Give auditors read-only access',
      diagramFocus: ['auditors', 'root'],
      why: 'Auditors need to see resources without changing them. Oracle’s auditor policy uses inspect on everything, plus read for instances and audit events, which inspect doesn’t cover. Bear in mind that inspect on policies shows their contents, and on networking resources shows security list and route table rules.',
      portal: {
        breadcrumb: [{ item: 'Identity & Security' }, { item: 'Identity' }, { item: 'Policies' }],
        settings: [
          { setting: 'Compartment', value: 'The root compartment (your tenancy)' },
          { setting: 'Create Policy', value: 'Name {{top}}-auditors, Show manual editor' },
        ],
      },
      cli: { tool: 'oci', code: 'cat > auditor-statements.json <<\'EOF\'\n[\n  "Allow group {{auditGroup}} to inspect all-resources in tenancy",\n  "Allow group {{auditGroup}} to read instances in tenancy",\n  "Allow group {{auditGroup}} to read audit-events in tenancy"\n]\nEOF\noci iam policy create --compartment-id {{tenancyOcid}} \\\n  --name {{top}}-auditors --description "Read-only access for auditors" \\\n  --statements file://auditor-statements.json' },
      watchOut: 'Read on instances includes the metadata people supply at launch. Don’t put secrets in instance metadata.',
      verify: { expected: 'Signed in as a test auditor, the Compartments page and the compute instances list load, but creating or changing anything fails.' },
      rollback: 'Delete the {{top}}-auditors policy.',
      sources: [S.common, S.verbs],
    },
    {
      key: 'test',
      title: 'Test as each group',
      diagramFocus: ['network', 'prod', 'dev'],
      why: 'Policies are easy to get slightly wrong. Signing in as a test user from each group shows what they can and can’t do before real people rely on it.',
      portal: {
        settings: [
          { setting: 'As {{appGroup}}', value: 'Can create an instance in {{top}}-dev; can’t create one in {{top}}-prod' },
          { setting: 'As {{networkGroup}}', value: 'Can create a VCN in {{top}}-network; can’t create instances' },
        ],
      },
      verify: { expected: 'Each test user can do exactly the work above and gets an authorisation error for the rest.' },
      rollback: 'Terminate any test resources you created.',
      sources: [S.common, S.basics],
    },
    {
      key: 'audit',
      title: 'Find the changes in the Audit service',
      diagramFocus: ['audit'],
      why: 'The Audit service records API calls from the Console and the CLI, organised by compartment, and keeps them for 365 days. Policies attached to the tenancy show up in the root compartment’s events.',
      portal: {
        breadcrumb: [{ item: 'Observability & Management' }, { item: 'Logging' }, { item: 'Audit' }],
        settings: [{ setting: 'Compartment', value: 'The root compartment, then {{top}}' }],
      },
      cli: { tool: 'oci', code: 'oci audit event list --compartment-id {{tenancyOcid}} \\\n  --start-time "$(date -u -d \'-1 day\' +%Y-%m-%dT%H:%MZ)" \\\n  --end-time "$(date -u +%Y-%m-%dT%H:%MZ)" --all' },
      verify: { expected: 'Events for the compartment and policy creations, with the user who made them.' },
      rollback: 'Nothing to undo.',
      sources: [S.audit, S.aList],
    },
  ],
  goodLooksLike: [
    { item: 'No workload resources in the root compartment.' },
    { item: 'Each group’s policy names the smallest compartment that does the job.' },
    { item: 'The app team uses, but doesn’t manage, the network.' },
    { item: 'Auditors can inspect and read but not change anything.' },
    { item: 'The built-in Administrators policy is unchanged and kept to a small group.' },
  ],
  finalChecks: 'The four compartments exist, the two policies show the statements above, each test user can do only their own work, and the Audit service shows the changes.',
  teardown: 'Delete the two policies, terminate anything created in the compartments, then delete {{top}}-network, {{top}}-prod and {{top}}-dev, then {{top}}. Deleted compartments stay visible for 90 days.',
  related: {
    tools: ['iam-blueprint-generator', 'cloud-naming-generator'],
    walkthroughs: ['oci-tenancy-compartments', 'oci-iam-policy-evaluation', 'oci-landing-zone'],
    articles: ['cloud-tagging-strategy', 'cloud-naming-convention-azure-aws-gcp'],
    cheatSheets: [],
    guides: ['oci-always-free-vm', 'gcp-organization-folders-projects', 'aws-new-account-lockdown'],
  },
  nextSteps: [
    { label: 'How OCI evaluates IAM policies', href: '/walkthroughs/oci-iam-policy-evaluation' },
    { label: 'IAM blueprint generator', href: '/apps/iam-blueprint-generator' },
  ],
  faqs: [
    { question: 'Can an OCI policy deny access?', answer: 'No. OCI policies only allow access. If no policy grants something, the group can’t do it.' },
    { question: 'Where should I attach the policies?', answer: 'Oracle’s common policies put most of them in the tenancy (the root compartment). A policy there applies across the tenancy, and people with access only to a child compartment can’t change it.' },
    { question: 'How deep can compartments go?', answer: 'Oracle allows hierarchies up to six levels deep. Each name must be unique within its parent compartment.' },
    { question: 'Why can’t I delete a compartment?', answer: 'It must be empty of all resources first, including any policies attached to it. Deletion runs as a work request and usually takes several minutes.' },
    { question: 'What’s the difference between use and manage?', answer: 'Use lets a group work with and update existing resources but not create or delete them. Manage includes everything.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 14 Dec 2026 by build chat 2 (G3, OCI) under the label-to-source check. Not run (no OCI tenancy; the OCI CLI can’t be installed in C2’s workspace); commands follow Oracle’s CLI reference pages and are checked against oci --help by the freshness job. The test step’s expectations come from what the statements grant, not from a run. The JMESPath filter in step 3 is ours.',
}
