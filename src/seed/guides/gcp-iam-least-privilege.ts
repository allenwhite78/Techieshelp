/**
 * G3 (Google Cloud), guide 2: IAM basics done safely: find basic roles, replace them with predefined roles on groups at
 * the smallest scope, use role recommendations, keep service account keys off, and audit IAM changes.
 * Written under the label-to-source check (npm run guides:labels).
 * Sources checked 14 Dec 2026:
 * - Use IAM securely: don't grant basic roles in production unless there's no alternative; grant roles to groups; grant
 *   at the smallest scope; separate service accounts per component; avoid service account keys; use role
 *   recommendations and Policy Simulator; allow policies inherit down the hierarchy; audit with Cloud Audit Logs.
 * - Review and apply role recommendations: recommender google.iam.policy.Recommender; gcloud recommender recommendations
 *   list --location=global --recommender=... --project; IAM page Security insights column, "Recommendation available".
 * - Best practices for managing service account keys: avoid user-managed keys; attached service accounts or Workload
 *   Identity Federation; the key creation and upload constraints are enforced by default for organisations created on or
 *   after 3 May 2024 (the legacy constraints).
 * - Restricting service account usage (moved to /organization-policy/restrict-service-accounts on 14 Dec): iam.managed.disableServiceAccountKeyCreation (managed, recommended) and
 *   iam.disableServiceAccountKeyCreation (legacy); Organization policies page > constraint > Manage policy.
 * - Cloud Audit Logs: Admin Activity audit logs are always written and can't be disabled; they record changes to IAM
 *   permissions; filters on logName:"cloudaudit.googleapis.com".
 * - gcloud CLI 570.0.0 help: projects get-iam-policy (--flatten, --filter, --format), projects add/remove-iam-policy-binding,
 *   recommender recommendations list, org-policies describe --effective, iam service-accounts keys list --managed-by,
 *   logging read --project --freshness.
 * Not run here (no Google Cloud project); syntax checked with gcloud's own help.
 */
import type { GuideSeed } from '.'

const D = 'https://docs.cloud.google.com'
const S = {
  secure: { title: 'Use IAM securely', url: `${D}/iam/docs/using-iam-securely` },
  recs: { title: 'Review and apply role recommendations', url: `${D}/policy-intelligence/docs/review-apply-role-recommendations` },
  keys: { title: 'Best practices for managing service account keys', url: `${D}/iam/docs/best-practices-for-managing-service-account-keys` },
  restrict: { title: 'Restricting service account usage', url: `${D}/organization-policy/restrict-service-accounts` },
  audit: { title: 'Cloud Audit Logs overview', url: `${D}/logging/docs/audit` },
  gProjects: { title: 'gcloud projects get-iam-policy (reference)', url: `${D}/sdk/gcloud/reference/projects/get-iam-policy` },
  gRecs: { title: 'gcloud recommender recommendations list (reference)', url: `${D}/sdk/gcloud/reference/recommender/recommendations/list` },
}

export const gcpIamLeastPrivilege: GuideSeed = {
  slug: 'gcp-iam-least-privilege',
  title: 'Google Cloud IAM least privilege: from Owner and Editor to the roles people need',
  summary: 'Tidy up Google Cloud IAM in a project. Find every Owner, Editor and Viewer grant, replace them with predefined roles granted to groups at the smallest scope, let role recommendations show what’s unused, keep service account keys switched off, and watch IAM changes in the audit logs.',
  outcome: 'By the end the project has no basic roles outside break-glass, people get access through groups with predefined roles, unused permissions are flagged by recommendations, and service account key creation is blocked.',
  inShort: 'List the project’s basic-role grants with gcloud projects get-iam-policy. For each, grant a predefined role to a group instead, then remove the basic role. Check the IAM page’s Security insights column or gcloud recommender recommendations list for excess permissions. Confirm the service account key creation constraint is enforced, and read IAM changes from the Admin Activity audit logs.',
  keyPoints: [
    { point: 'Google says not to grant basic roles (Owner, Editor, Viewer) in production unless there’s no alternative.' },
    { point: 'Grant roles to groups at the smallest scope that works: a grant on a project applies to everything in it.' },
    { point: 'Role recommendations show grants with permissions that haven’t been used; check them before tightening.' },
    { point: 'Avoid service account keys: the legacy key creation and upload constraints are enforced by default for organisations created on or after 3 May 2024, and Google recommends the managed versions.' },
    { point: 'Admin Activity audit logs always record IAM changes; they can’t be switched off.' },
  ],
  guideType: 'baseline',
  category: 'google-cloud',
  vendors: ['google'],
  product: 'Google Cloud IAM',
  difficulty: 'intermediate',
  timeMinutes: 45,
  costNote: 'No cost: IAM, role recommendations and Admin Activity audit logs are free',
  freeToTry: true,
  worksWith: 'Google Cloud projects in an organisation, gcloud CLI 570 (December 2026)',
  licences: 'None beyond Google Cloud.',
  roles: [{ role: 'Project IAM Admin (or Organization Administrator) on the project' }],
  prerequisites: [
    { item: 'A project ({{project}}) and groups for the people who work in it, for example {{devGroup}}.' },
    { item: 'The gcloud CLI signed in as someone who can change the project’s IAM policy.' },
    { item: 'Ideally the organisation structure from the Google Cloud organisation guide, with an admin group holding Organization Administrator.' },
  ],
  blastRadius: 'Changes who can do what in one project. People who relied on Owner or Editor lose anything their new role doesn’t cover.',
  productionWarning: 'Don’t remove your own Owner grant until the replacement roles are in place and tested; keep at least one admin group with full control.',
  sceneSlug: 'guide-gcp-iam',
  variables: [
    { key: 'project', label: 'Project ID', default: 'contoso-prod-app', pattern: '^[a-z][a-z0-9-]{4,28}[a-z0-9]$' },
    { key: 'devGroup', label: 'Developer group', default: 'gcp-app-devs@contoso.example', pattern: '^[^\\s@]+@[^\\s@]+$' },
    { key: 'orgId', label: 'Organisation ID', default: '000000000000', pattern: '^\\d{6,20}$' },
  ],
  steps: [
    {
      key: 'find',
      title: 'Find the basic-role grants',
      diagramFocus: ['project'],
      why: 'Owner, Editor and Viewer cover thousands of permissions across every service. Listing who holds them shows where access is far wider than the job needs.',
      portal: {
        breadcrumb: [{ item: 'Google Cloud console' }, { item: 'IAM' }, { item: '{{project}}' }],
        settings: [{ setting: 'Principals list', value: 'Note everyone with Owner, Editor or Viewer' }],
      },
      cli: { tool: 'gcloud', code: "gcloud projects get-iam-policy {{project}} \\\n  --flatten='bindings[].members' \\\n  --filter='bindings.role:(roles/owner roles/editor roles/viewer)' \\\n  --format='table(bindings.role,bindings.members)'" },
      verify: { expected: 'A table of every basic-role grant and who holds it.' },
      rollback: 'Nothing to undo.',
      sources: [S.secure, S.gProjects],
    },
    {
      key: 'recommendations',
      title: 'Check role recommendations',
      diagramFocus: ['project'],
      why: 'Google watches which permissions each grant actually uses. Its role recommendations suggest smaller roles, which is a good starting point for what to grant instead.',
      portal: {
        breadcrumb: [{ item: 'IAM' }, { item: '{{project}}' }],
        settings: [{ setting: 'Security insights column', value: 'Look for Recommendation available' }],
      },
      cli: { tool: 'gcloud', code: 'gcloud recommender recommendations list --project={{project}} \\\n  --location=global --recommender=google.iam.policy.Recommender' },
      watchOut: 'Recommendations are based on recent use; a task that runs rarely (year-end jobs, disaster recovery) may not show up.',
      verify: { expected: 'A list of recommendations, or none if every grant is already in use.' },
      rollback: 'Nothing to undo.',
      sources: [S.recs, S.gRecs],
    },
    {
      key: 'replace',
      title: 'Grant predefined roles to groups, then remove the basic roles',
      diagramFocus: ['groups', 'project'],
      why: 'Predefined roles cover one service or job, and groups mean joiners and leavers change membership rather than IAM. Add the new grant first, check it works, then remove the basic role.',
      portal: {
        breadcrumb: [{ item: 'IAM' }, { item: '{{project}}' }],
        settings: [
          { setting: 'Principal', value: '{{devGroup}}' },
          { setting: 'Role', value: 'The predefined roles the team needs (for example Cloud Run Developer, Logs Viewer)' },
          { setting: 'Then', value: 'Remove the old Owner or Editor grant' },
        ],
      },
      cli: { tool: 'gcloud', code: 'gcloud projects add-iam-policy-binding {{project}} \\\n  --member=group:{{devGroup}} --role=roles/run.developer\ngcloud projects add-iam-policy-binding {{project}} \\\n  --member=group:{{devGroup}} --role=roles/logging.viewer\n# after testing:\ngcloud projects remove-iam-policy-binding {{project}} \\\n  --member=user:PERSON@contoso.example --role=roles/editor' },
      watchOut: 'Grant at the smallest scope: a role on a single resource (a bucket, a service) beats one on the whole project when that’s all the team needs.',
      verify: { shell: 'bash', code: "gcloud projects get-iam-policy {{project}} --flatten='bindings[].members' \\\n  --filter='bindings.role:(roles/owner roles/editor)' --format='value(bindings.members)'", expected: 'Only your admin group (or nothing).' },
      rollback: 'gcloud projects add-iam-policy-binding {{project}} --member=user:PERSON@contoso.example --role=roles/editor puts a removed grant back.',
      sources: [S.secure, S.gProjects],
    },
    {
      key: 'keys',
      title: 'Keep service account keys switched off',
      diagramFocus: ['sa'],
      why: 'A service account key is a long-lived credential that’s easy to leak. Google recommends attached service accounts or Workload Identity Federation instead. The legacy key creation and upload constraints are enforced by default for organisations created on or after 3 May 2024; Google recommends enforcing the managed versions.',
      portal: {
        breadcrumb: [{ item: 'Google Cloud console' }, { item: 'Organization policies' }],
        settings: [
          { setting: 'iam.managed.disableServiceAccountKeyCreation', value: 'Enforced (Manage policy)' },
          { setting: 'iam.managed.disableServiceAccountKeyUpload', value: 'Enforced' },
        ],
      },
      cli: { tool: 'gcloud', code: 'gcloud org-policies describe iam.managed.disableServiceAccountKeyCreation \\\n  --organization={{orgId}} --effective\ngcloud iam service-accounts keys list --iam-account=SA@{{project}}.iam.gserviceaccount.com --managed-by=user' },
      watchOut: 'Organisations created on or after 3 May 2024 have the legacy iam.disableServiceAccountKeyCreation and iam.disableServiceAccountKeyUpload enforced by default; older ones may have neither. Enforce the managed versions either way.',
      verify: { expected: 'The constraint shows as enforced, and no service account in the project has user-managed keys.' },
      rollback: 'Set the constraint back with Manage policy if a workload genuinely can’t avoid a key (and record why).',
      sources: [S.keys, S.restrict],
    },
    {
      key: 'audit',
      title: 'Watch IAM changes in the audit logs',
      diagramFocus: ['logs'],
      why: 'Admin Activity audit logs record every change to IAM permissions and can’t be disabled, so you can always see who granted what.',
      portal: {
        settings: [{ setting: 'Query', value: 'logName:"cloudaudit.googleapis.com" with the method SetIamPolicy' }],
      },
      cli: { tool: 'gcloud', code: "gcloud logging read 'logName:\"cloudaudit.googleapis.com\" AND protoPayload.methodName=\"SetIamPolicy\"' \\\n  --project={{project}} --freshness=7d --limit=20" },
      verify: { expected: 'Entries for the grants and removals you made in step 3.' },
      rollback: 'Nothing to undo.',
      sources: [S.audit],
    },
  ],
  goodLooksLike: [
    { item: 'No Owner, Editor or Viewer grants in production apart from one admin group.' },
    { item: 'People get access through groups, with predefined roles at the smallest scope.' },
    { item: 'Role recommendations are reviewed regularly.' },
    { item: 'Service account key creation is blocked and no user-managed keys exist.' },
    { item: 'IAM changes are visible in the Admin Activity audit logs.' },
  ],
  finalChecks: 'Basic roles are gone except for the admin group, the replacement roles work for the team, recommendations have been reviewed, key creation is blocked and the audit log shows the changes.',
  teardown: 'Nothing to tear down; to revert, add the old basic-role grants back.',
  related: {
    tools: ['iam-blueprint-generator', 'cloud-naming-generator'],
    walkthroughs: ['cloud-policy-evaluation-overview', 'gcp-resource-hierarchy-org-policy'],
    articles: ['least-privilege-entra-admin-roles', 'identity-architecture-oidc-saml-zero-trust'],
    cheatSheets: [],
    guides: ['gcp-organization-folders-projects', 'gcp-cloud-run-deploy', 'aws-new-account-lockdown'],
  },
  nextSteps: [
    { label: 'How cloud policies are evaluated', href: '/walkthroughs/cloud-policy-evaluation-overview' },
    { label: 'IAM blueprint generator', href: '/apps/iam-blueprint-generator' },
  ],
  faqs: [
    { question: 'Should I ever use Owner or Editor?', answer: 'Google says not to grant basic roles in production unless there’s no alternative. Keep Owner to a small admin group and use predefined roles for everyone else.' },
    { question: 'How do I know which smaller role to use?', answer: 'Role recommendations on the IAM page (the Security insights column) and from gcloud recommender suggest roles based on the permissions actually used.' },
    { question: 'Are service account keys blocked by default?', answer: 'For organisations created on or after 3 May 2024, the legacy key creation and upload constraints are enforced by default. Google recommends also enforcing the managed versions, iam.managed.disableServiceAccountKeyCreation and iam.managed.disableServiceAccountKeyUpload.' },
    { question: 'Can I turn off the IAM audit logs?', answer: 'No. Admin Activity audit logs are always written and can’t be configured, excluded or disabled.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 14 Dec 2026 by build chat 2 (G3, Google Cloud) under the label-to-source check. Commands checked against gcloud CLI 570.0.0 help, not run (no project here). The SetIamPolicy method name in the audit query is our filter; Google’s audit page shows the logName filter and says IAM changes are recorded, without naming the method. The two example predefined roles are illustrations.',
}
