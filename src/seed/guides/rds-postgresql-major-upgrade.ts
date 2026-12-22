/**
 * Upgrade guide (C2 proposal round 3, batch G): Amazon RDS for PostgreSQL major version upgrade, in place.
 * Brings the /end-of-support/amazon-rds-postgresql page. Written under the label-to-source check (npm run guides:labels).
 * Sources checked 22 Dec 2026 (Amazon RDS User Guide and RDS for PostgreSQL release notes):
 * - Release calendars: 14 standard support ends 28 Feb 2027, year 1 Extended Support pricing from 1 Mar 2027, year 3 from
 *   1 Mar 2029, Extended Support ends 28 Feb 2030; 15 ends 29 Feb 2028; 17 ends 28 Feb 2030; 18 ends 28 Feb 2031;
 *   minor versions 14.25, 17.12 and 18.7 released on RDS on 26 Nov 2026.
 * - Upgrades of the RDS for PostgreSQL DB engine: majors are manual; two snapshots if backup retention is above 0; Multi-AZ
 *   primary and standby upgraded together; in-Region read replicas upgraded too; no reverting; valid target query.
 * - How to perform a major version upgrade: parameter group, instance class, prepared transactions, reg* types, invalid
 *   databases, logical slots, replicas, large objects, extensions, dry run, pg_upgrade_precheck.log, ANALYZE.
 * - Upgrading a DB instance engine version: modify-db-instance --engine-version --allow-major-version-upgrade
 *   --no-apply-immediately / --apply-immediately; console Databases > Modify > DB engine version.
 * - Restoring to a DB instance: default parameter, subnet and security groups unless chosen; lazy loading.
 * - Blue/green: major upgrades use logical replication from 14.9 and later; its limits; switchover renames.
 * - Extended Support: EngineLifecycleSupport; on by default from the CLI and API, not selected by default in the console; opting out past the date starts an upgrade.
 * API member names checked in botocore's RDS model. AWS commands are checked by CI's help check. Not run on AWS.
 */
import type { GuideSeed } from '.'

const U = 'https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide'
const S = {
  calendar: { title: 'Release calendars for Amazon RDS for PostgreSQL (AWS)', url: 'https://docs.aws.amazon.com/AmazonRDS/latest/PostgreSQLReleaseNotes/postgresql-release-calendar.html' },
  overview: { title: 'Upgrades of the RDS for PostgreSQL DB engine (Amazon RDS User Guide)', url: `${U}/USER_UpgradeDBInstance.PostgreSQL.html` },
  process: { title: 'How to perform a major version upgrade for RDS for PostgreSQL (Amazon RDS User Guide)', url: `${U}/USER_UpgradeDBInstance.PostgreSQL.MajorVersion.Process.html` },
  modify: { title: 'Upgrading a DB instance engine version (Amazon RDS User Guide)', url: `${U}/USER_UpgradeDBInstance.Upgrading.html` },
  restore: { title: 'Restoring to a DB instance (Amazon RDS User Guide)', url: `${U}/USER_RestoreFromSnapshot.html` },
  blueGreen: { title: 'Limitations and considerations for Amazon RDS blue/green deployments (Amazon RDS User Guide)', url: `${U}/blue-green-deployments-considerations.html` },
  bgType: { title: 'PostgreSQL replication methods for blue/green deployments (Amazon RDS User Guide)', url: `${U}/blue-green-deployments-replication-type.html` },
  extended: { title: 'Amazon RDS Extended Support (Amazon RDS User Guide)', url: `${U}/extended-support.html` },
  enrol: { title: 'Creating a DB instance with Amazon RDS Extended Support (Amazon RDS User Guide)', url: `${U}/extended-support-creating-db-instance.html` },
  switching: { title: 'Switching a blue/green deployment in Amazon RDS (Amazon RDS User Guide)', url: `${U}/blue-green-deployments-switching.html` },
  api: { title: 'ModifyDBInstance (Amazon RDS API Reference)', url: 'https://docs.aws.amazon.com/AmazonRDS/latest/APIReference/API_ModifyDBInstance.html' },
}

export const rdsPostgresqlMajorUpgrade: GuideSeed = {
  slug: 'rds-postgresql-major-upgrade',
  title: 'Upgrade Amazon RDS for PostgreSQL to a new major version',
  summary: 'Move an RDS for PostgreSQL instance off version 14 before Extended Support charges start: find what you run, pick a valid target, run AWS’s pre-upgrade checks, rehearse on a copy restored from a snapshot, upgrade in place, then rebuild statistics and update extensions.',
  outcome: 'By the end the instance runs a supported PostgreSQL version with the same name and endpoint, its statistics are fresh and its extensions are up to date, and you still have a snapshot from before the upgrade.',
  inShort: 'Standard support for PostgreSQL 14 on RDS ends on 28 February 2027, and Extended Support charges start the next day. List your instances and ask RDS which versions each can move to. Clear prepared transactions, logical replication slots and unsupported extensions. Restore a snapshot as a test copy and upgrade that first. Then upgrade production with modify-db-instance and --allow-major-version-upgrade, and run ANALYZE in every database. There’s no going back in place: you restore the earlier snapshot as a new instance.',
  keyPoints: [
    { point: 'RDS never applies a major version upgrade for you while the version is in standard support; you start it.' },
    { point: 'You can skip versions: 14 can go straight to 17 or 18, if RDS lists it as a valid target.' },
    { point: 'The instance is unavailable during the upgrade, and Multi-AZ doesn’t avoid that: both copies upgrade together.' },
    { point: 'Going to 17 or lower, the planner’s statistics don’t carry over; going to 18, most do. Either way, run ANALYZE in every database.' },
    { point: 'The way back is a snapshot restored as a new instance, without anything written since.' },
  ],
  guideType: 'migrate',
  category: 'aws',
  vendors: ['aws'],
  product: 'Amazon RDS for PostgreSQL',
  difficulty: 'intermediate',
  timeMinutes: 120,
  costNote: 'The upgrade itself is free. You pay for the test copy while it runs, and for the extra snapshots',
  freeToTry: false,
  worksWith: 'Amazon RDS for PostgreSQL DB instances, Single-AZ or Multi-AZ (December 2026). Not Aurora or Multi-AZ DB clusters',
  roles: [
    { role: 'IAM permissions for the RDS actions used here: describing, snapshotting, restoring, modifying and deleting DB instances, and creating parameter groups' },
    { role: 'The database’s master user, or another user who can run the checks and ANALYZE' },
  ],
  prerequisites: [
    { item: 'The AWS CLI, signed in to the right account.' },
    { item: 'psql on a machine that can reach the database.' },
    { item: 'A way to test your application against a second database.' },
    { item: 'A maintenance window. Your rehearsal in step 4 tells you how long it needs to be.' },
  ],
  blastRadius: 'One database instance, its read replicas in the same Region, and every application that uses them. All are unavailable during the upgrade.',
  productionWarning: 'Never do production first. AWS strongly recommends a dry run on a copy, and it’s the only way to learn how long your upgrade takes.',
  sceneSlug: 'guide-rds-postgresql-upgrade',
  variables: [
    { key: 'instance', label: 'DB instance name', default: 'contoso-db', pattern: '^[a-z][a-z0-9-]*$' },
    { key: 'region', label: 'AWS Region', default: 'eu-west-2', pattern: '^[a-z]{2}-[a-z]+-[0-9]$' },
    { key: 'fromVersion', label: 'Version you run now', default: '14.25', pattern: '^[0-9]{2}\\.[0-9]+$', help: 'From step 1.' },
    { key: 'toVersion', label: 'Target version', default: '17.12', pattern: '^[0-9]{2}\\.[0-9]+$', help: 'Must be in the list from step 1.' },
    { key: 'family', label: 'Target parameter group family', default: 'postgres17', pattern: '^postgres[0-9]{2}$', help: 'postgres plus the target major version.' },
    { key: 'endpoint', label: 'Database endpoint', default: 'contoso-db.example.eu-west-2.rds.amazonaws.com', pattern: '^[A-Za-z0-9.-]+$' },
    { key: 'dbUser', label: 'Database user', default: 'dbadmin', pattern: '^[A-Za-z_][A-Za-z0-9_]*$' },
    { key: 'database', label: 'Database name', default: 'orders', pattern: '^[A-Za-z_][A-Za-z0-9_]*$' },
    { key: 'subnetGroup', label: 'DB subnet group', default: 'contoso-db-subnets', pattern: '^[A-Za-z0-9 ._-]+$' },
    { key: 'securityGroup', label: 'Test security group ID', default: 'sg-0123456789abcdef0', pattern: '^sg-[0-9a-f]+$' },
  ],
  steps: [
    {
      key: 'inventory',
      title: 'Find what you run and where it can go',
      diagramFocus: ['prod'],
      why: 'The valid targets depend on your exact minor version, so ask RDS rather than guess. The first command also shows whether each instance is set to go into paid Extended Support.',
      cli: { tool: 'aws', code: "aws rds describe-db-instances --region {{region}} \\\n  --query \"DBInstances[?Engine=='postgres'].[DBInstanceIdentifier,EngineVersion,EngineLifecycleSupport,MultiAZ,BackupRetentionPeriod]\" \\\n  --output table\n\naws rds describe-db-engine-versions --region {{region}} \\\n  --engine postgres --engine-version {{fromVersion}} \\\n  --query \"DBEngineVersions[*].ValidUpgradeTarget[*].{EngineVersion:EngineVersion}\" --output text" },
      watchOut: 'The setting open-source-rds-extended-support means RDS keeps the old version running after standard support ends, and charges for it. Changing it to open-source-rds-extended-support-disabled isn’t a way to stay put for free: past the end date, RDS then upgrades the instance itself, possibly straight away.',
      verify: { expected: 'You know each instance’s version, and {{toVersion}} is in the list of targets for {{instance}}. If it isn’t, choose one that is.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.calendar, S.overview, S.extended, S.enrol],
    },
    {
      key: 'checks',
      title: 'Clear what blocks the upgrade',
      diagramFocus: ['prod'],
      why: 'RDS checks every database before it upgrades, and stops if it finds a problem. Finding these yourself now saves a failed attempt in the maintenance window.',
      cli: { tool: 'other', code: "psql \"host={{endpoint}} user={{dbUser}} dbname={{database}} sslmode=require\" <<'SQL'\n-- 1. open prepared transactions (want 0)\nSELECT count(*) FROM pg_catalog.pg_prepared_xacts;\n\n-- 2. logical replication slots (want none)\nSELECT slot_name, plugin, active FROM pg_replication_slots WHERE slot_type NOT LIKE 'physical';\n\n-- 3. databases left invalid by an interrupted DROP DATABASE (want none)\nSELECT datname FROM pg_database WHERE datconnlimit = -2;\n\n-- 4. reg* columns pg_upgrade can't carry over (want 0; run in every database)\nSELECT count(*) FROM pg_catalog.pg_class c, pg_catalog.pg_namespace n, pg_catalog.pg_attribute a\n  WHERE c.oid = a.attrelid\n    AND NOT a.attisdropped\n    AND a.atttypid IN ('pg_catalog.regproc'::pg_catalog.regtype,\n                       'pg_catalog.regprocedure'::pg_catalog.regtype,\n                       'pg_catalog.regoper'::pg_catalog.regtype,\n                       'pg_catalog.regoperator'::pg_catalog.regtype,\n                       'pg_catalog.regconfig'::pg_catalog.regtype,\n                       'pg_catalog.regdictionary'::pg_catalog.regtype)\n    AND c.relnamespace = n.oid\n    AND n.nspname NOT IN ('pg_catalog', 'information_schema');\n\n-- 5. aclitem columns, if you are going to 16 or later (want none; run in every database)\nSELECT n.nspname, c.relname, a.attname\n  FROM pg_catalog.pg_class c, pg_catalog.pg_namespace n, pg_catalog.pg_attribute a\n  WHERE c.oid = a.attrelid\n    AND NOT a.attisdropped\n    AND a.atttypid IN ('pg_catalog.aclitem'::pg_catalog.regtype, 'pg_catalog.aclitem[]'::pg_catalog.regtype)\n    AND c.relkind IN ('r', 'm', 'i')\n    AND c.relnamespace = n.oid\n    AND n.nspname NOT IN ('pg_catalog', 'information_schema');\n\n-- 6. large objects (millions of them need a bigger instance)\nSELECT count(*) FROM pg_largeobject_metadata;\n\n-- 7. extensions in this database (run in every database)\nSELECT extname, extversion FROM pg_extension;\nSQL" },
      watchOut: 'Before you drop a logical replication slot, find out what uses it: AWS DMS and feeds to data lakes or reporting tools often do. If you skip a major version, update PostGIS and its related extensions before the upgrade. Drop any extension the target version doesn’t support. If you use rdkit, get the latest minor version of 14 first. Delete any zero-ETL integration, and create it again afterwards.',
      verify: { expected: 'Checks 1 and 4 return 0, checks 2, 3 and 5 return no rows, and every extension in the list is supported on your target version.' },
      rollback: 'The queries only read. If you dropped a slot, whatever used it has to be set up again.',
      sources: [S.process],
    },
    {
      key: 'params',
      title: 'Create a parameter group for the new version',
      diagramFocus: ['params'],
      why: 'Parameter groups belong to one major version. If you use your own group today, you have to name one for the new version when you upgrade. If you use the default group, skip this step.',
      cli: { tool: 'aws', code: 'aws rds create-db-parameter-group --region {{region}} \\\n  --db-parameter-group-name {{instance}}-{{family}} \\\n  --db-parameter-group-family {{family}} \\\n  --description "{{instance}} on {{family}}"\n\n# the settings you changed on the old group (put its name in)\naws rds describe-db-parameters --region {{region}} \\\n  --db-parameter-group-name YOUR-CURRENT-GROUP --source user \\\n  --query "Parameters[*].[ParameterName,ParameterValue,ApplyMethod]" --output table' },
      watchOut: 'Copy settings across one at a time and check each still makes sense on the new version. Don’t forget shared_preload_libraries if an extension relies on it.',
      verify: { shell: 'bash', code: 'aws rds describe-db-parameters --region {{region}} --db-parameter-group-name {{instance}}-{{family}} --source user --query "Parameters[*].[ParameterName,ParameterValue]" --output table', expected: 'The settings you chose to keep.' },
      rollback: 'aws rds delete-db-parameter-group --db-parameter-group-name {{instance}}-{{family}}, as long as no instance uses it.',
      sources: [S.process, S.api],
    },
    {
      key: 'rehearse',
      title: 'Rehearse on a copy',
      diagramFocus: ['snapshot', 'copy'],
      why: 'AWS highly recommends a dry run. It shows whether the upgrade works with your data, how long it takes, and whether your application is happy on the new version.',
      cli: { tool: 'aws', code: 'aws rds create-db-snapshot --region {{region}} \\\n  --db-instance-identifier {{instance}} --db-snapshot-identifier {{instance}}-rehearsal\naws rds wait db-snapshot-available --region {{region}} --db-snapshot-identifier {{instance}}-rehearsal\n\naws rds restore-db-instance-from-db-snapshot --region {{region}} \\\n  --db-instance-identifier {{instance}}-test --db-snapshot-identifier {{instance}}-rehearsal \\\n  --db-subnet-group-name "{{subnetGroup}}" --vpc-security-group-ids {{securityGroup}} --no-publicly-accessible\naws rds wait db-instance-available --region {{region}} --db-instance-identifier {{instance}}-test\n\n# leave out the parameter group line if you use the default group\naws rds modify-db-instance --region {{region}} \\\n  --db-instance-identifier {{instance}}-test \\\n  --engine-version {{toVersion}} --allow-major-version-upgrade \\\n  --db-parameter-group-name {{instance}}-{{family}} \\\n  --apply-immediately' },
      watchOut: 'The copy holds real data, so keep it as private as production, and make sure nothing on it can email customers or call live systems. A restored instance loads its data in the background, so its first queries can be slower than production.',
      verify: { shell: 'bash', code: 'aws rds describe-db-instances --region {{region}} --db-instance-identifier {{instance}}-test --query "DBInstances[0].[DBInstanceStatus,EngineVersion]" --output text\naws rds describe-events --region {{region}} --source-type db-instance --source-identifier {{instance}}-test --duration 180', expected: 'After a while, available and {{toVersion}}. If it’s still on {{fromVersion}}, open the log called pg_upgrade_precheck.log in the RDS console: it lists what to fix. Then run step 6 on the copy and test your application against it.' },
      rollback: 'aws rds delete-db-instance --db-instance-identifier {{instance}}-test --skip-final-snapshot. Check the name ends in -test before you press Enter.',
      sources: [S.process, S.restore, S.modify, S.api],
    },
    {
      key: 'upgrade',
      title: 'Upgrade production',
      diagramFocus: ['prod', 'upgraded'],
      why: 'It’s the same command you rehearsed. RDS also takes its own snapshots before and after if automated backups are on, but one with a name you chose is easier to find, and isn’t deleted when the backup retention period ends.',
      portal: {
        breadcrumb: [{ item: 'RDS console' }, { item: 'Databases' }, { item: '{{instance}}' }, { item: 'Modify' }],
        settings: [
          { setting: 'DB engine version', value: '{{toVersion}}' },
          { setting: 'When to apply', value: 'Apply immediately, at the start of your maintenance window' },
        ],
      },
      cli: { tool: 'aws', code: '# stop the applications first, then:\naws rds create-db-snapshot --region {{region}} \\\n  --db-instance-identifier {{instance}} --db-snapshot-identifier {{instance}}-before-{{family}}\naws rds wait db-snapshot-available --region {{region}} --db-snapshot-identifier {{instance}}-before-{{family}}\n\n# leave out the parameter group line if you use the default group\naws rds modify-db-instance --region {{region}} \\\n  --db-instance-identifier {{instance}} \\\n  --engine-version {{toVersion}} --allow-major-version-upgrade \\\n  --db-parameter-group-name {{instance}}-{{family}} \\\n  --apply-immediately' },
      watchOut: 'Read replicas in the same Region are upgraded too, and make the outage longer. You can’t change the instance while its status is upgrading. Use --no-apply-immediately instead if you want RDS to do it in the instance’s next maintenance window.',
      verify: { shell: 'bash', code: 'aws rds describe-db-instances --region {{region}} --db-instance-identifier {{instance}} --query "DBInstances[0].[DBInstanceStatus,EngineVersion,PendingModifiedValues]" --output json', expected: 'available, {{toVersion}}, and no engine version still pending.' },
      rollback: 'You can’t go back to {{fromVersion}} in place. Restore {{instance}}-before-{{family}} as a new instance, as in step 4 (with your old parameter group), then point the applications at its endpoint. Anything written since the snapshot is lost.',
      sources: [S.modify, S.overview, S.api, S.bgType, S.blueGreen, S.switching],
    },
    {
      key: 'after',
      title: 'Rebuild statistics and update extensions',
      diagramFocus: ['upgraded', 'apps'],
      why: 'An upgrade to 17 or lower doesn’t carry over the planner’s statistics, so queries can pick bad plans until ANALYZE has run. An upgrade to 18 keeps most of them, but AWS still recommends ANALYZE. Extensions aren’t upgraded for you either.',
      cli: { tool: 'other', code: "# repeat for every database on the instance\npsql \"host={{endpoint}} user={{dbUser}} dbname={{database}} sslmode=require\" <<'SQL'\nANALYZE VERBOSE;\n\nSELECT name, installed_version, default_version\n  FROM pg_available_extensions\n  WHERE installed_version IS NOT NULL AND installed_version <> default_version;\nSQL\n\n# then, for each extension listed:\n# ALTER EXTENSION extension_name UPDATE;" },
      watchOut: 'Run ANALYZE before you let the applications back in. PostGIS has its own upgrade steps, so follow AWS’s PostGIS page for that one.',
      verify: { expected: 'ANALYZE finishes in every database, the second query returns no rows you didn’t choose to leave, and the application works at its normal speed.' },
      rollback: 'ANALYZE needs no undo. If the application doesn’t work on the new version, use the rollback in step 5.',
      sources: [S.process],
    },
  ],
  finalChecks: '{{instance}} is available on {{toVersion}} with its old endpoint, ANALYZE has run in every database, extensions are up to date, read replicas are replicating, and the applications work.',
  teardown: 'Delete {{instance}}-test and the {{instance}}-rehearsal snapshot straight away, because both cost money and hold real data. Keep {{instance}}-before-{{family}} until you’re sure you won’t go back.',
  related: {
    tools: ['database-storage-selector', 'sql-formatter', 'backup-retention-calculator'],
    walkthroughs: ['change-advisory-board'],
    articles: ['it-end-of-support-dates'],
    cheatSheets: [],
    guides: ['postgresql-major-upgrade-ubuntu', 'aws-backup-plan-vault-lock', 'eks-cluster-version-upgrade'],
  },
  nextSteps: [
    { label: 'AWS Backup: a plan with Vault Lock', href: '/guides/aws-backup-plan-vault-lock' },
    { label: 'IT end-of-support dates 2027', href: '/articles/it-end-of-support-dates' },
  ],
  faqs: [
    { question: 'When does Amazon RDS stop supporting PostgreSQL 14?', answer: 'Standard support ends on 28 February 2027. Instances enrolled in RDS Extended Support can stay on version 14 until 28 February 2030, for an extra charge that starts on 1 March 2027 and changes again on 1 March 2029.' },
    { question: 'Will RDS upgrade my database for me?', answer: 'Not while the version is in standard support. After that, it depends on the Extended Support setting. If it’s on, RDS keeps the version running and charges you. If it’s off, RDS upgrades the instance to a supported major version on or shortly after the end date. The setting is on by default for instances created with the AWS CLI or API, but not in the console, so check yours.' },
    { question: 'Can I upgrade with less downtime?', answer: 'Yes, with a blue/green deployment. RDS builds an upgraded copy, keeps it in step, then switches over, typically in under a minute depending on your workload. For major versions it uses logical replication, so your source must be 14.9 or later, every table needs a primary key. Don’t change the schema or permissions while it runs, or you have to delete the copy and start again.' },
    { question: 'Should I go to PostgreSQL 17 or 18?', answer: 'Both are supported on RDS: 17 until 28 February 2030 and 18 until 28 February 2031. Version 18 gives you longest before the next upgrade. Choose 17 if an extension or application you depend on doesn’t support 18 yet.' },
  ],
  status: 'published',
  reviewIntervalDays: 60,
  reviewNotes: 'Written 22 Dec 2026 by build chat 2 (C2 proposal round 3, batch G) under the label-to-source check. Not run on AWS (no account here); the CLI commands are checked by CI’s help check, and the SQL in steps 2 and 6 was run on PostgreSQL 16. Default target 17.12 is on AWS’s release calendar (RDS release 26 Nov 2026); AWS’s target table, as fetched, stopped at 17.11, so step 1 makes the reader check. Ours, not AWS’s: the order of steps, the named snapshots, stopping the applications first, the test copy’s name, security group and data warnings, --no-publicly-accessible, copying parameters one at a time, the pg_available_extensions query, and choosing between 17 and 18. Re-audit round 11 (22 Dec 2026): version 18 keeps most statistics; the aclitem check (a shorter form of AWS’s query, run on PostgreSQL 16), rdkit, zero-ETL and blue/green schema changes added.',
}
