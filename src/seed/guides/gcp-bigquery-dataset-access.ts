/**
 * G3 (Google Cloud), guide 5: a BigQuery dataset in the right location, with table expiry and access granted to groups
 * at dataset level (Data Viewer) plus Job User on the project. Written under the label-to-source check.
 * Sources checked 14 Dec 2026:
 * - Create datasets: needs bigquery.datasets.create (Data Editor, Data Owner, User or Admin); the creator gets Data Owner;
 *   bq --location=LOCATION mk -d --default_table_expiration SECONDS --description "…" DATASET; expiration in seconds,
 *   minimum 3600; "After a dataset is created, its location cannot be changed"; names: letters, numbers and underscores,
 *   up to 1,024 characters, unique per project, case-sensitive; console Explorer > project > Datasets > Create dataset >
 *   Dataset ID, Location type.
 * - Control access to resources with IAM: dataset Sharing > Permissions > add principal and role; SQL
 *   GRANT `roles/bigquery.dataViewer` ON SCHEMA `project`.dataset TO "user:…"; dataset roles are inherited by its tables
 *   and views; bq update --source overwrites existing access.
 * - BigQuery IAM roles and permissions: Job User "Provides permissions to run jobs, including queries, within the
 *   project" (grantable on projects, folders, organisations); Data Viewer includes bigquery.tables.getData.
 * - bq CLI help: mk (-d, --location, --default_table_expiration, --description, --label), query --use_legacy_sql,
 *   show, rm -r -d. gcloud CLI 570.0.0 help: projects add-iam-policy-binding.
 * Not run here (no Google Cloud project); syntax checked with bq and gcloud help.
 */
import type { GuideSeed } from '.'

const D = 'https://docs.cloud.google.com'
const S = {
  datasets: { title: 'Create datasets (BigQuery)', url: `${D}/bigquery/docs/datasets` },
  iam: { title: 'Control access to resources with IAM (BigQuery)', url: `${D}/bigquery/docs/control-access-to-resources-iam` },
  roles: { title: 'BigQuery IAM roles and permissions', url: `${D}/bigquery/docs/access-control` },
  dcl: { title: 'Data control language statements in GoogleSQL (GRANT and REVOKE)', url: `${D}/bigquery/docs/reference/standard-sql/data-control-language` },
  bq: { title: 'bq command-line tool reference', url: `${D}/bigquery/docs/reference/bq-cli-reference` },
}

export const gcpBigqueryDatasetAccess: GuideSeed = {
  slug: 'gcp-bigquery-dataset-access',
  title: 'BigQuery dataset set-up: location, table expiry and group access',
  summary: 'Create a BigQuery dataset you won’t have to rebuild: in the right location from the start (it can’t be moved), with a default table expiry for scratch data, and access given to groups on the dataset rather than the whole project.',
  outcome: 'By the end you have a dataset in the location you chose, with a default table expiry if you want one, an analyst group that can query it (Data Viewer on the dataset, Job User on the project) and nothing broader.',
  inShort: 'Choose the location first: it can’t be changed later. Create the dataset with bq --location=… mk -d, adding --default_table_expiration in seconds for scratch data. Grant the analyst group BigQuery Data Viewer on the dataset with a SQL GRANT statement, and BigQuery Job User on the project so they can run queries. Test with a query as a group member.',
  keyPoints: [
    { point: 'A dataset’s location can’t be changed after it’s created, so match it to your data-residency needs first.' },
    { point: 'Dataset names use letters, numbers and underscores only; no hyphens.' },
    { point: 'Default table expiry is set in seconds, with a minimum of 3600 (one hour).' },
    { point: 'Grant Data Viewer on the dataset, not the project: dataset roles flow down to its tables and views.' },
    { point: 'Running queries needs BigQuery Job User on the project, which can’t be granted on a dataset.' },
  ],
  guideType: 'deploy',
  category: 'google-cloud',
  vendors: ['google'],
  product: 'BigQuery',
  difficulty: 'beginner',
  timeMinutes: 25,
  costNote: 'BigQuery charges for storage and for the data queries scan, above its free tier',
  freeToTry: true,
  worksWith: 'BigQuery, bq and gcloud CLIs (December 2026)',
  licences: 'A Google Cloud project with billing enabled, or the BigQuery sandbox.',
  roles: [{ role: 'BigQuery Data Editor or Admin on the project (to create datasets), Project IAM Admin (to grant Job User)' }],
  prerequisites: [
    { item: 'A project ({{project}}) with the BigQuery API enabled.' },
    { item: 'A group for the people who’ll query the data ({{analysts}}).' },
    { item: 'A decision on location ({{location}}), based on where the data must live.' },
  ],
  blastRadius: 'Creates one dataset and adds two role grants; nothing existing changes.',
  productionWarning: 'Default table expiry deletes tables when they reach it. Don’t set it on a dataset that will hold permanent tables.',
  sceneSlug: 'guide-gcp-bigquery',
  variables: [
    { key: 'project', label: 'Project ID', default: 'contoso-prod-app', pattern: '^[a-z][a-z0-9-]{4,28}[a-z0-9]$' },
    { key: 'dataset', label: 'Dataset ID', default: 'sales_reporting', pattern: '^[A-Za-z0-9_]{1,1024}$' },
    { key: 'location', label: 'Location', default: 'europe-west2', pattern: '^[A-Za-z0-9-]+$' },
    { key: 'analysts', label: 'Analyst group', default: 'gcp-analysts@contoso.example', pattern: '^[^\\s@]+@[^\\s@]+$' },
  ],
  steps: [
    {
      key: 'create',
      title: 'Create the dataset in the right location',
      diagramFocus: ['dataset'],
      why: 'The location decides where the data is stored and can’t be changed after the dataset is created. Picking it on purpose avoids copying everything to a new dataset later.',
      portal: {
        breadcrumb: [{ item: 'BigQuery' }, { item: 'Explorer' }, { item: '{{project}}' }, { item: 'Datasets' }, { item: 'Create dataset' }],
        settings: [
          { setting: 'Dataset ID', value: '{{dataset}}' },
          { setting: 'Location type', value: '{{location}}' },
        ],
      },
      cli: { tool: 'other', code: 'bq --location={{location}} mk -d \\\n  --description "Sales reporting" \\\n  {{project}}:{{dataset}}' },
      watchOut: 'Dataset names can’t contain hyphens; use underscores.',
      verify: { shell: 'bash', code: 'bq show --format=prettyjson {{project}}:{{dataset}} | grep \'"location"\'', expected: '"location": "{{location}}"' },
      rollback: 'bq rm -r -d {{project}}:{{dataset}} (deletes the dataset and every table in it).',
      sources: [S.datasets, S.bq],
    },
    {
      key: 'expiry',
      title: 'Set a default table expiry for scratch data (optional)',
      diagramFocus: ['dataset'],
      why: 'Staging and scratch tables pile up and cost storage. A default expiry, in seconds, makes new tables in the dataset delete themselves after that time.',
      cli: { tool: 'other', code: '# 30 days = 2592000 seconds (minimum 3600)\nbq update --default_table_expiration 2592000 {{project}}:{{dataset}}' },
      watchOut: 'Only use this on datasets that hold temporary tables; it applies to every new table.',
      verify: { shell: 'bash', code: 'bq show {{project}}:{{dataset}}', expected: 'The dataset’s details show a default table expiration of 30 days.' },
      rollback: 'bq update --default_table_expiration 0 {{project}}:{{dataset}} removes the default for new tables.',
      sources: [S.datasets, S.bq],
    },
    {
      key: 'access',
      title: 'Give the analyst group read access to the dataset',
      diagramFocus: ['analysts', 'dataset'],
      why: 'Data Viewer on the dataset lets the group read its tables and views, and nothing in other datasets. Granting it with SQL keeps any access already on the dataset; bq update --source would overwrite it.',
      portal: {
        breadcrumb: [{ item: 'Explorer' }, { item: '{{dataset}}' }, { item: 'Sharing' }, { item: 'Permissions' }],
        settings: [
          { setting: 'Principal', value: '{{analysts}}' },
          { setting: 'Role', value: 'BigQuery Data Viewer' },
        ],
      },
      cli: { tool: 'other', code: "bq query --use_legacy_sql=false \\\n  'GRANT `roles/bigquery.dataViewer` ON SCHEMA `{{project}}`.{{dataset}} TO \"group:{{analysts}}\"'" },
      verify: { shell: 'bash', code: 'bq show --format=prettyjson {{project}}:{{dataset}} | grep -A2 \'"groupByEmail"\'', expected: 'The access list includes {{analysts}}.' },
      rollback: "bq query --use_legacy_sql=false 'REVOKE `roles/bigquery.dataViewer` ON SCHEMA `{{project}}`.{{dataset}} FROM \"group:{{analysts}}\"'",
      sources: [S.iam, S.roles, S.dcl],
    },
    {
      key: 'jobs',
      title: 'Let the group run queries',
      diagramFocus: ['analysts', 'project'],
      why: 'Reading table data isn’t enough to query it: a query is a job, and BigQuery Job User provides permission to run jobs in the project. It can only be granted on projects, folders or organisations.',
      cli: { tool: 'gcloud', code: 'gcloud projects add-iam-policy-binding {{project}} \\\n  --member=group:{{analysts}} --role=roles/bigquery.jobUser' },
      verify: { shell: 'bash', code: "bq query --use_legacy_sql=false 'SELECT COUNT(*) FROM `{{project}}`.{{dataset}}.INFORMATION_SCHEMA.TABLES'", expected: 'A count, when run as a member of {{analysts}}.' },
      rollback: 'gcloud projects remove-iam-policy-binding {{project}} --member=group:{{analysts}} --role=roles/bigquery.jobUser',
      sources: [S.roles],
    },
  ],
  finalChecks: 'The dataset is in {{location}}, the analyst group can query it and nothing else, and any table expiry is on purpose.',
  teardown: 'bq rm -r -d {{project}}:{{dataset}}, then remove the group’s Job User grant if nothing else needs it.',
  related: {
    tools: ['query-cost-estimator', 'iam-blueprint-generator'],
    walkthroughs: ['cloud-resource-hierarchy', 'cloud-policy-evaluation-overview'],
    articles: ['cloud-tagging-strategy', 'cloud-budgets-and-alerts'],
    cheatSheets: [],
    guides: ['gcp-iam-least-privilege', 'gcp-organization-folders-projects', 'gcp-cloud-run-deploy'],
  },
  nextSteps: [
    { label: 'Query cost estimator', href: '/apps/query-cost-estimator' },
    { label: 'Google Cloud IAM least privilege', href: '/guides/gcp-iam-least-privilege' },
  ],
  faqs: [
    { question: 'Can I move a BigQuery dataset to another location?', answer: 'No. A dataset’s location can’t be changed after it’s created; choose it before creating the dataset.' },
    { question: 'Why can’t analysts query the data with Data Viewer alone?', answer: 'A query is a job. BigQuery Job User on the project provides permission to run jobs, including queries; Data Viewer only lets them read the data.' },
    { question: 'Can dataset names contain hyphens?', answer: 'No: letters, numbers and underscores only.' },
    { question: 'What’s the shortest default table expiry?', answer: '3600 seconds (one hour).' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 14 Dec 2026 by build chat 2 (G3, Google Cloud) under the label-to-source check. Commands checked against bq and gcloud CLI help, not run (no project here). GRANT and REVOKE follow Google’s DCL reference. The INFORMATION_SCHEMA test query is ours.',
}
