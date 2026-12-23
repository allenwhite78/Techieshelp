/**
 * Upgrade guide (C2 proposal round 4, batch J): Azure Database for PostgreSQL flexible server, major version, in place.
 * Brings the /end-of-support/azure-database-for-postgresql page. Label-to-source checked (npm run guides:labels).
 * Sources checked 23 Dec 2026 (Microsoft Learn):
 * - Version policy and Extended Support: 14 standard support ends 31 Jan 2027, Extended Support 1 Feb 2027 to 11 Nov 2029,
 *   enrolment automatic; 17 to 8 Nov 2029; 18 to 14 Nov 2030. No billing start is given for 14.
 * - Major version upgrades: validation, 10-20% free storage, HA, replicas, extensions, event triggers, logs, no revert, PITR.
 * - How to upgrade: PITR copy first; portal labels. Backup and restore: what a restored server does not carry over.
 * - Azure CLI 2.94.1 help, run here: upgrade --version --validate-only, restore, backup create, replica list, show, delete.
 * SQL run on PostgreSQL 16. Nothing run on Azure.
 */
import type { GuideSeed } from '.'

const P = 'https://learn.microsoft.com/en-us/azure/postgresql'
const S = {
  policy: { title: 'Azure Database for PostgreSQL version policy (Microsoft Learn)', url: `${P}/configure-maintain/concepts-version-policy` },
  extended: { title: 'Extended Support for Azure Database for PostgreSQL (Microsoft Learn)', url: `${P}/configure-maintain/extended-support` },
  concepts: { title: 'Major version upgrades in Azure Database for PostgreSQL (Microsoft Learn)', url: `${P}/configure-maintain/concepts-major-version-upgrade` },
  how: { title: 'How to perform a major version upgrade (Microsoft Learn)', url: `${P}/configure-maintain/how-to-perform-major-version-upgrade` },
  backup: { title: 'Backup and restore in Azure Database for PostgreSQL (Microsoft Learn)', url: `${P}/backup-restore/concepts-backup-restore` },
  cli: { title: 'az postgres flexible-server (Azure CLI)', url: 'https://learn.microsoft.com/en-us/cli/azure/postgres/flexible-server' },
}

export const azurePostgresqlMajorUpgrade: GuideSeed = {
  slug: 'azure-postgresql-major-upgrade',
  title: 'Upgrade Azure Database for PostgreSQL from version 14',
  summary: 'Move an Azure Database for PostgreSQL flexible server off version 14 before paid Extended Support begins: find your servers, run Azure’s validation, clear extensions and event triggers, rehearse on a restored copy, upgrade in place, then rebuild statistics.',
  outcome: 'By the end your server runs a supported PostgreSQL version under the same name, its statistics are fresh, and you know the exact time to restore to if you need the old version back.',
  inShort: 'Standard support for PostgreSQL 14 on Azure ends on 31 January 2027. The next day Azure puts servers still on it into Extended Support, which costs extra. Run az postgres flexible-server upgrade with --validate-only to see what would block you, then fix extensions, event triggers and read replicas. Rehearse on a point-in-time restore. Then run the upgrade on production and ANALYZE every database. You can’t undo it in place: the way back is a restore, as a new server, to a time before the upgrade.',
  keyPoints: [
    { point: 'Extended Support is automatic from 1 February 2027. You can’t decline it, only upgrade.' },
    { point: 'You can skip versions: 14 can go straight to 17 or 18.' },
    { point: '--validate-only checks the server without downtime and without changing it.' },
    { point: 'Read replicas must be deleted first and created again afterwards.' },
    { point: 'There’s no undo. A restore gives you the old version on a new server, without anything written since.' },
  ],
  guideType: 'migrate',
  category: 'azure',
  vendors: ['azure'],
  product: 'Azure Database for PostgreSQL',
  difficulty: 'intermediate',
  timeMinutes: 120,
  costNote: 'The upgrade is free. You pay for the test copy while it exists',
  freeToTry: false,
  worksWith: 'Azure Database for PostgreSQL flexible server, version 14 to 17 or 18, Azure CLI 2.94 (December 2026)',
  roles: [
    { role: 'Contributor on the server’s resource group, or a custom role that can read, restore, update and delete flexible servers' },
    { role: 'The server’s PostgreSQL admin user' },
  ],
  prerequisites: [
    { item: 'The Azure CLI, signed in to the right subscription.' },
    { item: 'psql on a machine that can reach the server.' },
    { item: '10 to 20% of the server’s storage free.' },
    { item: 'A maintenance window. The rehearsal tells you how long it needs to be.' },
  ],
  blastRadius: 'One database server and every application that uses it. It’s offline during the upgrade.',
  productionWarning: 'Don’t do production first. Microsoft says to test the upgrade on a restored copy, and that’s also how you learn how long yours takes.',
  sceneSlug: 'guide-azure-postgresql-upgrade',
  variables: [
    { key: 'resourceGroup', label: 'Resource group', default: 'rg-data', pattern: '^[A-Za-z0-9._()-]+$' },
    { key: 'server', label: 'Server name', default: 'contoso-pg', pattern: '^[a-z0-9-]{3,58}$' },
    { key: 'target', label: 'Target version', default: '17', pattern: '^1[5-9]$', help: '17 is supported until November 2029, 18 until November 2030' },
    { key: 'admin', label: 'PostgreSQL admin user', default: 'pgadmin', pattern: '^[A-Za-z_][A-Za-z0-9_]*$' },
    { key: 'database', label: 'Database name', default: 'orders', pattern: '^[A-Za-z_][A-Za-z0-9_]*$' },
  ],
  steps: [
    {
      key: 'inventory',
      title: 'Find your servers and their replicas',
      diagramFocus: ['prod', 'replica'],
      why: 'The version, compute tier, high availability and replicas all change what you do next.',
      cli: { tool: 'az', code: 'az postgres flexible-server list --query "[].{name:name, group:resourceGroup, version:version, tier:sku.tier, ha:highAvailability.mode, state:state}" --output table\n\naz postgres flexible-server replica list --resource-group {{resourceGroup}} --name {{server}} --query "[].name" --output tsv' },
      watchOut: 'Small Burstable servers may need a larger size for the upgrade, because it uses the server’s own processor and memory.',
      verify: { expected: 'A list of servers with their versions, and the names of any read replicas. The server you’re upgrading shows Ready.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.policy, S.concepts, S.cli],
    },
    {
      key: 'validate',
      title: 'Run Azure’s validation, then look for yourself',
      diagramFocus: ['prod'],
      why: 'Validation runs the same checks as the upgrade, against your chosen version. The queries show you the objects behind the usual problems.',
      cli: { tool: 'az', code: 'az postgres flexible-server upgrade --resource-group {{resourceGroup}} --name {{server}} --version {{target}} --validate-only' },
      verify: { shell: 'bash', code: "# repeat for every database\npsql \"host={{server}}.postgres.database.azure.com user={{admin}} dbname={{database}} sslmode=require\" <<'SQL'\nSELECT extname, extversion FROM pg_extension ORDER BY 1;\nSELECT evtname, evtevent FROM pg_event_trigger;\nSELECT slot_name, plugin, active FROM pg_replication_slots WHERE slot_type = 'logical';\nSELECT gid, prepared, database FROM pg_prepared_xacts;\nSELECT schemaname, viewname FROM pg_views\n  WHERE definition ILIKE '%pg_stat_activity%'\n    AND schemaname NOT IN ('pg_catalog', 'information_schema');\nSQL", expected: 'No blocking issues from Azure. From the queries, a list of extensions to compare with step 3, and nothing unexpected from the others.' },
      watchOut: 'Validation needs the server to be Ready, and doesn’t work on a read replica. Run it at a quiet time. If an extension uses a shared library, you may have a restart waiting: do that first.',
      rollback: 'Validation and the queries only read.',
      sources: [S.concepts, S.cli],
    },
    {
      key: 'clear',
      title: 'Clear what blocks the upgrade',
      diagramFocus: ['prod', 'replica'],
      why: 'Azure stops the upgrade if it finds any of these. Practise each fix on the copy in step 4 before you make it in production.',
      portal: {
        settings: [
          { setting: 'Drop, then create again afterwards', value: 'pg_repack, hypopg, pg_partman, and every event trigger' },
          { setting: 'Blocked on every route', value: 'age, anon, session_variable' },
          { setting: 'Blocked if you go to 17', value: 'semver, pg_failover_slots, azure_local_ai, pgrouting' },
          { setting: 'Blocked if you go to 18', value: 'azure_ai, azure_storage, azure_local_ai, pg_diskann, pg_failover_slots, pgrouting' },
          { setting: 'TimescaleDB', value: 'From 14, only 15 and 16 are supported' },
          { setting: 'PostGIS', value: 'Add its schemas to search_path before you upgrade' },
          { setting: 'Views that use pg_stat_activity', value: 'Save their definitions and drop them' },
          { setting: 'Read replicas', value: 'Delete them just before the production upgrade' },
        ],
      },
      watchOut: 'Dropping an extension can delete data. pg_partman keeps its settings in its own tables, for example, so save those first. Find out what uses a logical replication slot before you drop it. This list changes, so trust the validation result over it.',
      verify: { shell: 'bash', code: 'az postgres flexible-server upgrade --resource-group {{resourceGroup}} --name {{server}} --version {{target}} --validate-only', expected: 'No blocking issues.' },
      rollback: 'Create the extensions, event triggers and views again from the definitions you saved.',
      sources: [S.concepts],
    },
    {
      key: 'rehearse',
      title: 'Rehearse on a restored copy',
      diagramFocus: ['copy'],
      why: 'It shows whether the upgrade works with your data, how long it takes and whether the application runs on the new version.',
      cli: { tool: 'az', code: 'az postgres flexible-server restore --resource-group {{resourceGroup}} --name {{server}}-test --source-server {{server}}\n\n# after making the fixes from step 3 on the copy\naz postgres flexible-server upgrade --resource-group {{resourceGroup}} --name {{server}}-test --version {{target}}' },
      watchOut: 'The copy holds real data, so keep it as private as production, and make sure nothing using it can email customers. A restored server doesn’t get your server parameters, and it has no high availability or replicas. Check its firewall rules and private endpoints too. For a server with private access, add the --vnet, --subnet and --private-dns-zone options.',
      verify: { shell: 'bash', code: 'az postgres flexible-server show --resource-group {{resourceGroup}} --name {{server}}-test --query "{version:version, state:state}" --output table', expected: 'Version {{target}} and Ready. Run step 6 on the copy, then test your application against it.' },
      rollback: 'az postgres flexible-server delete --resource-group {{resourceGroup}} --name {{server}}-test. Check that the name ends in -test before you confirm.',
      sources: [S.how, S.backup, S.cli],
    },
    {
      key: 'upgrade',
      title: 'Upgrade production',
      diagramFocus: ['prod', 'upgraded'],
      why: 'It’s the command you rehearsed. Write down the time first, because that’s what a restore would need.',
      portal: {
        breadcrumb: [{ item: 'Azure portal' }, { item: '{{server}}' }, { item: 'Overview' }, { item: 'Upgrade' }],
        settings: [
          { setting: 'PostgreSQL version to upgrade', value: '{{target}}' },
          { setting: 'Action', value: 'Validate and upgrade' },
        ],
      },
      cli: { tool: 'az', code: '# stop the applications, make the fixes from step 3, delete read replicas, then:\ndate -u +%Y-%m-%dT%H:%M:%SZ\n\naz postgres flexible-server upgrade --resource-group {{resourceGroup}} --name {{server}} --version {{target}}' },
      watchOut: 'If the server uses high availability, Azure turns it off, upgrades, then turns it back on. That can fail if network rules block ports 5432 and 6432 inside the virtual network, or if they block Azure Storage. Long-running transactions make the outage longer, so end them first.',
      verify: { shell: 'bash', code: 'az postgres flexible-server show --resource-group {{resourceGroup}} --name {{server}} --query "{version:version, state:state, ha:highAvailability.mode}" --output table', expected: 'Version {{target}}, Ready, and the same high availability setting as in step 1.' },
      rollback: 'az postgres flexible-server restore --resource-group {{resourceGroup}} --name {{server}}-old --source-server {{server}} --restore-time with the time you wrote down. That’s a new server on version 14, so set its parameters and network rules, then point the applications at it. Anything written since is lost.',
      sources: [S.how, S.concepts, S.backup],
    },
    {
      key: 'after',
      title: 'Rebuild statistics and put things back',
      diagramFocus: ['upgraded', 'replica'],
      why: 'Old statistics after an upgrade lead to slow queries and high memory use. Microsoft recommends ANALYZE in every database.',
      cli: { tool: 'other', code: "# repeat for every database\npsql \"host={{server}}.postgres.database.azure.com user={{admin}} dbname={{database}} sslmode=require\" <<'SQL'\nANALYZE VERBOSE;\n\nSELECT name, installed_version, default_version\n  FROM pg_available_extensions\n  WHERE installed_version IS NOT NULL AND installed_version <> default_version;\nSQL" },
      watchOut: 'Run ANALYZE before you let the applications back in. Then create the extensions, event triggers, views and read replicas again. If the server was moved automatically from the old Single Server service, sign-in names in the form user@server stop working: use the plain user name.',
      verify: { expected: 'ANALYZE finishes in every database, the second query lists nothing you didn’t choose to leave, and the applications work at their normal speed.' },
      rollback: 'ANALYZE needs no undo. If the applications don’t work on the new version, use the rollback in step 5.',
      sources: [S.concepts],
    },
  ],
  finalChecks: '{{server}} is Ready on version {{target}} under its old name, ANALYZE has run in every database, extensions and replicas are back, high availability is on if you use it, and the applications work.',
  teardown: 'Delete {{server}}-test as soon as you’ve finished with it: it costs money and holds real data. Restores to a time before the upgrade work only within your backup retention period, 7 days unless you’ve changed it.',
  related: {
    tools: ['database-storage-selector', 'sql-formatter', 'backup-retention-calculator'],
    walkthroughs: ['change-advisory-board'],
    articles: ['it-end-of-support-dates'],
    cheatSheets: [],
    guides: ['azure-mysql-80-to-84-upgrade', 'postgresql-major-upgrade-ubuntu', 'rds-postgresql-major-upgrade'],
  },
  nextSteps: [
    { label: 'Azure Database for MySQL 8.0 to 8.4', href: '/guides/azure-mysql-80-to-84-upgrade' },
    { label: 'IT end-of-support dates 2027', href: '/articles/it-end-of-support-dates' },
  ],
  faqs: [
    { question: 'When does Azure stop supporting PostgreSQL 14?', answer: 'Standard support ends on 31 January 2027. Extended Support, which costs extra, runs from 1 February 2027 to 11 November 2029.' },
    { question: 'Can I opt out of Extended Support?', answer: 'Only by upgrading. Azure enrols servers on old versions automatically. A stopped server isn’t charged for it while it’s stopped.' },
    { question: 'Should I go to 17 or 18?', answer: 'Version 18 is supported for a year longer, until 14 November 2030. Choose 17 if you use azure_ai, azure_storage or pg_diskann, because those block an upgrade to 18.' },
    { question: 'Will the connection string change?', answer: 'No. An in-place upgrade keeps the server’s name. It only changes if you go back by restoring, because that creates a new server.' },
  ],
  status: 'published',
  reviewIntervalDays: 60,
  reviewNotes: 'Written 23 Dec 2026 by build chat 2 (C2 proposal round 4, batch J) under the label-to-source check. Not run on Azure (no subscription here). Every az command was checked against the help of Azure CLI 2.94.1, and the SQL was run on PostgreSQL 16. The Extended Support page gives no billing start for version 14, so the guide only says it costs extra. Microsoft’s pages disagree on whether a restore copies firewall rules; the newer one says it doesn’t, so the guide says to check. The blocked extension list was read from a copy dated 2 Nov 2026: recheck it at each review. Ours, not Microsoft’s: the order of steps, the SQL queries, saving pg_partman’s settings, stopping the applications, noting the time, the test copy’s name and data warnings, and choosing between 17 and 18.',
}
