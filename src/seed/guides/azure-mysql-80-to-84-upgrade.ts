/**
 * Upgrade guide (C2 proposal round 4, batch J): Azure Database for MySQL flexible server 8.0 to 8.4, in place.
 * Brings the /end-of-support/azure-database-for-mysql page. Label-to-source checked (npm run guides:labels).
 * Sources checked 23 Dec 2026:
 * - Version policy: 8.0 standard support ends 31 Jan 2027; Extended Support 1 Feb 2027 to 31 May 2029, automatic, per vCore.
 * - Major version upgrade (Learn): replicas first, on-demand backup, XA, sql_mode, Burstable, replica method, irreversible.
 * - Azure Update 582067 (30 Nov 2026): Validate now covers 8.0 to 8.4. Learn's page still said not yet when read.
 * - Backup and restore: new server, no HA, on-demand backups follow the retention period.
 * - Azure CLI 2.94.1 help and source, run here: upgrade refuses Burstable servers.
 * Nothing run on Azure.
 */
import type { GuideSeed } from '.'

const M = 'https://learn.microsoft.com/en-us/azure/mysql'
const S = {
  policy: { title: 'Azure Database for MySQL version support policy (Microsoft Learn)', url: `${M}/concepts-version-policy` },
  upgrade: { title: 'Major version upgrade in Azure Database for MySQL (Microsoft Learn)', url: `${M}/flexible-server/how-to-upgrade` },
  backup: { title: 'Backup and restore in Azure Database for MySQL (Microsoft Learn)', url: `${M}/flexible-server/concepts-backup-restore` },
  validation: { title: 'Upgrade validation for 8.0 to 8.4 (Azure Updates)', url: 'https://azure.microsoft.com/en-us/updates?id=582067' },
  checker: { title: 'MySQL Shell upgrade checker utility (MySQL)', url: 'https://dev.mysql.com/doc/mysql-shell/8.4/en/mysql-shell-utilities-upgrade.html' },
  dms: { title: 'Known issues with migrations to Azure Database for MySQL (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/azure/dms/known-issues-azure-mysql-fs-online' },
  cli: { title: 'az mysql flexible-server (Azure CLI)', url: 'https://learn.microsoft.com/en-us/cli/azure/mysql/flexible-server' },
}

export const azureMysql80To84Upgrade: GuideSeed = {
  slug: 'azure-mysql-80-to-84-upgrade',
  title: 'Upgrade Azure Database for MySQL 8.0 to 8.4',
  summary: 'Move an Azure Database for MySQL flexible server from 8.0 to 8.4 LTS before paid Extended Support begins: check sign-in methods and settings, validate, rehearse on a restored copy, back up, upgrade replicas first, then the main server.',
  outcome: 'By the end your server runs MySQL 8.4 under the same name, every application account can sign in, and a named backup from before the upgrade is ready if you need it.',
  inShort: 'Standard support for MySQL 8.0 on Azure ends on 31 January 2027. From 1 February, servers still on it move into Extended Support, which is charged per vCore. Move accounts off mysql_native_password, clean up sql_mode and finish any XA transactions. Run Validate in the portal and MySQL Shell’s upgrade checker. Rehearse on a restored copy, take an on-demand backup, then upgrade: read replicas first, the main server last. You can’t undo it in place.',
  keyPoints: [
    { point: 'Extended Support is automatic, and replicas and high availability add to the bill.' },
    { point: 'The usual surprise is sign-in: accounts that use mysql_native_password need moving first.' },
    { point: 'The Azure CLI refuses to upgrade a Burstable server. Use the portal, or scale up first.' },
    { point: 'Upgrade read replicas before the main server.' },
    { point: 'There’s no undo. A backup restores as a new 8.0 server, without anything written since.' },
  ],
  guideType: 'migrate',
  category: 'azure',
  vendors: ['azure'],
  product: 'Azure Database for MySQL',
  difficulty: 'intermediate',
  timeMinutes: 120,
  costNote: 'The upgrade is free. You pay for the test copy, and for a larger size if yours is Burstable',
  freeToTry: false,
  worksWith: 'Azure Database for MySQL flexible server 8.0 to 8.4, Azure CLI 2.94 (December 2026)',
  roles: [
    { role: 'Contributor on the server’s resource group, or a custom role that can read, back up, restore, update and delete flexible servers' },
    { role: 'The server’s MySQL admin user' },
  ],
  prerequisites: [
    { item: 'The Azure CLI, signed in to the right subscription.' },
    { item: 'The mysql client and MySQL Shell 8.4 on a machine that can reach the server.' },
    { item: 'A maintenance window. Microsoft says the outage depends on the database size and number of tables.' },
  ],
  blastRadius: 'One database server, its read replicas and every application that uses them. The server is offline during the upgrade.',
  productionWarning: 'Don’t do production first. Upgrade a restored copy and test your application against it, with the same client libraries.',
  sceneSlug: 'guide-azure-mysql-84',
  variables: [
    { key: 'resourceGroup', label: 'Resource group', default: 'rg-data', pattern: '^[A-Za-z0-9._()-]+$' },
    { key: 'server', label: 'Server name', default: 'contoso-mysql', pattern: '^[a-z0-9-]{3,58}$' },
    { key: 'admin', label: 'MySQL admin user', default: 'dbadmin', pattern: '^[A-Za-z_][A-Za-z0-9_]*$' },
  ],
  steps: [
    {
      key: 'inventory',
      title: 'Find your servers and their replicas',
      diagramFocus: ['prod', 'replica'],
      why: 'The compute tier decides whether the command line can do the upgrade, and replicas have to go first.',
      cli: { tool: 'az', code: 'az mysql flexible-server list --query "[].{name:name, group:resourceGroup, version:version, tier:sku.tier, size:sku.name, ha:highAvailability.mode, state:state}" --output table\n\naz mysql flexible-server replica list --resource-group {{resourceGroup}} --name {{server}} --query "[].name" --output tsv' },
      verify: { expected: 'A list of servers with their versions and tiers, and the names of any read replicas.' },
      watchOut: 'If a server is on 5.7, it has to go to 8.0 before 8.4.',
      rollback: 'Nothing has changed yet.',
      sources: [S.policy, S.upgrade, S.cli],
    },
    {
      key: 'accounts',
      title: 'Check accounts, settings and open transactions',
      diagramFocus: ['prod', 'apps'],
      why: 'Accounts that sign in with mysql_native_password can’t do so on 8.4. Old sql_mode values and unfinished XA transactions can make the upgrade fail.',
      cli: { tool: 'other', code: "mysql -h {{server}}.mysql.database.azure.com -u {{admin}} -p --ssl-mode=REQUIRED <<'SQL'\nSELECT user, host, plugin FROM mysql.user WHERE plugin = 'mysql_native_password';\nSELECT @@GLOBAL.sql_mode;\nXA RECOVER;\nSQL" },
      watchOut: 'Before you move an account with ALTER USER … IDENTIFIED WITH caching_sha2_password, check that its application’s MySQL library supports that method. You set a password again when you move an account: enter it at a prompt and keep it in Key Vault or your password manager, not in a script. Leave Azure’s own built-in accounts alone.',
      verify: { expected: 'No application accounts left on mysql_native_password, no rows from XA RECOVER, and none of NO_AUTO_CREATE_USER, NO_FIELD_OPTIONS, NO_KEY_OPTIONS or NO_TABLE_OPTIONS in sql_mode.' },
      rollback: 'While the server is still on 8.0, you can move an account back to mysql_native_password.',
      sources: [S.upgrade, S.validation, S.dms],
    },
    {
      key: 'validate',
      title: 'Validate the upgrade',
      diagramFocus: ['prod'],
      why: 'Azure’s Validate button checks settings, sign-in methods and encryption settings that 8.4 no longer accepts. MySQL Shell’s checker looks more closely at your tables and code. Microsoft recommends using it as well.',
      portal: {
        breadcrumb: [{ item: 'Azure portal' }, { item: '{{server}}' }, { item: 'Overview' }, { item: 'Upgrade' }],
        settings: [
          { setting: 'MySQL version to upgrade', value: '8.4' },
          { setting: 'Validate', value: 'Select it, and fix what it finds' },
        ],
      },
      cli: { tool: 'other', code: 'mysqlsh -- util checkForServerUpgrade {{admin}}@{{server}}.mysql.database.azure.com:3306 --target-version=8.4.0' },
      watchOut: 'Azure’s validation locks tables, so run it at a quiet time. It can time out on a large schema. You can ignore the checker’s warnings about mysql.az_replication_change_master and mysql.az_add_action_history, which are Azure’s own.',
      verify: { expected: 'No errors from either check that you haven’t dealt with.' },
      rollback: 'Both checks only read. Select Validate, not Upgrade.',
      sources: [S.upgrade, S.validation, S.checker],
    },
    {
      key: 'rehearse',
      title: 'Rehearse on a restored copy',
      diagramFocus: ['copy'],
      why: 'It shows how long the upgrade takes with your data, and whether your application works on 8.4.',
      cli: { tool: 'az', code: 'az mysql flexible-server restore --resource-group {{resourceGroup}} --name {{server}}-test --source-server {{server}}\n\n# only if the copy is Burstable: scale it up first\naz mysql flexible-server update --resource-group {{resourceGroup}} --name {{server}}-test --tier GeneralPurpose --sku-name Standard_D2ds_v4\n\naz mysql flexible-server upgrade --resource-group {{resourceGroup}} --name {{server}}-test --version 8.4' },
      watchOut: 'The copy holds real data, so keep it as private as production, and make sure nothing using it can email customers. It has no high availability, and its time_zone setting goes back to the default. Not every region has every size, so change the size if that one isn’t offered.',
      verify: { shell: 'bash', code: 'az mysql flexible-server show --resource-group {{resourceGroup}} --name {{server}}-test --query "{version:version, state:state}" --output table', expected: 'Version 8.4 and Ready. Then test your application against it.' },
      rollback: 'az mysql flexible-server delete --resource-group {{resourceGroup}} --name {{server}}-test. Check that the name ends in -test before you confirm.',
      sources: [S.upgrade, S.backup, S.cli],
    },
    {
      key: 'upgrade',
      title: 'Back up, then upgrade production',
      diagramFocus: ['prod', 'replica', 'upgraded'],
      why: 'A named backup is quick to find and quick to restore. Replicas go first, because an 8.0 replica can’t follow an 8.4 server.',
      cli: { tool: 'az', code: '# stop the applications, then:\naz mysql flexible-server backup create --resource-group {{resourceGroup}} --name {{server}} --backup-name before-84\ndate -u +%Y-%m-%dT%H:%M:%SZ\n\n# each read replica first (put its name in)\naz mysql flexible-server upgrade --resource-group {{resourceGroup}} --name YOUR-REPLICA --version 8.4\n\n# then the main server\naz mysql flexible-server upgrade --resource-group {{resourceGroup}} --name {{server}} --version 8.4' },
      watchOut: 'On a Burstable server the command stops with an error. Use Upgrade in the portal, which moves the server to General Purpose and lets you choose what to keep afterwards. If that upgrade fails, the server stays on General Purpose, so check the size. Don’t change other settings at the same time.',
      verify: { shell: 'bash', code: 'az mysql flexible-server show --resource-group {{resourceGroup}} --name {{server}} --query "{version:version, state:state, tier:sku.tier, ha:highAvailability.mode}" --output table', expected: 'Version 8.4, Ready, and the tier and high availability setting you expect.' },
      rollback: 'az mysql flexible-server restore --resource-group {{resourceGroup}} --name {{server}}-old --source-server {{server}} --restore-time with the time you wrote down, or choose before-84 on the portal’s Backup and Restore page. That’s a new 8.0 server, so point the applications at its name. Anything written since is lost.',
      sources: [S.upgrade, S.backup, S.cli],
    },
    {
      key: 'after',
      title: 'Check sign-ins, replicas and speed',
      diagramFocus: ['upgraded', 'apps'],
      why: 'Sign-in problems show straight away. Slower queries may take a day to appear, so watch for them.',
      cli: { tool: 'other', code: "mysql -h {{server}}.mysql.database.azure.com -u {{admin}} -p --ssl-mode=REQUIRED -e \"SELECT VERSION();\"" },
      watchOut: 'Microsoft warns that some workloads aren’t faster after the upgrade. Compare your slowest queries with how they ran before.',
      verify: { expected: 'An 8.4 version, every application signed in and working, and replicas that have caught up.' },
      rollback: 'If the applications don’t work on 8.4, use the rollback in step 5. Do it early, because you lose everything written since the upgrade.',
      sources: [S.upgrade],
    },
  ],
  finalChecks: '{{server}} and its replicas run 8.4, every application signs in, the size and high availability settings are what you want, and before-84 is in the backup list.',
  teardown: 'Delete {{server}}-test as soon as you’ve finished with it: it costs money and holds real data. The before-84 backup is deleted at the end of your backup retention period, 7 days unless you’ve changed it.',
  related: {
    tools: ['database-storage-selector', 'sql-formatter', 'backup-retention-calculator'],
    walkthroughs: ['change-advisory-board'],
    articles: ['it-end-of-support-dates'],
    cheatSheets: [],
    guides: ['mysql-80-to-84-upgrade', 'azure-postgresql-major-upgrade', 'rds-postgresql-major-upgrade'],
  },
  nextSteps: [
    { label: 'Upgrade Azure Database for PostgreSQL', href: '/guides/azure-postgresql-major-upgrade' },
    { label: 'IT end-of-support dates 2027', href: '/articles/it-end-of-support-dates' },
  ],
  faqs: [
    { question: 'When does Azure stop supporting MySQL 8.0?', answer: 'Standard support ends on 31 January 2027. Extended Support starts on 1 February 2027 and ends on 31 May 2029. Servers are enrolled automatically and charged per vCore, including replicas and high availability.' },
    { question: 'Can I upgrade with less downtime?', answer: 'Yes, with a read replica. Create one, upgrade it to 8.4, stop the applications, wait until it has caught up, then stop replication and turn read_only off. Point the applications at it. It’s a separate server with its own name, so the connection string changes.' },
    { question: 'Will Azure upgrade my server for me?', answer: 'Not to a new major version. Azure applies minor updates, but you start a major upgrade yourself.' },
    { question: 'I don’t use Azure. Is it the same?', answer: 'The checks are much the same, but the upgrade isn’t. Use our guide to upgrading MySQL 8.0 to 8.4 on your own server.' },
  ],
  status: 'published',
  reviewIntervalDays: 60,
  reviewNotes: 'Written 23 Dec 2026 by build chat 2 (C2 proposal round 4, batch J) under the label-to-source check. Not run on Azure (no subscription here). Every az command was checked against the help of Azure CLI 2.94.1, and its source shows that upgrade refuses Burstable servers. Two of Microsoft’s pages lag behind: the upgrade page said Validate didn’t cover 8.0 to 8.4 yet, but the Azure update of 30 Nov 2026 says it does; and an older version policy page said mysql_native_password stays enabled on Azure, while that update and the migration service page say 8.4 removes it. The guide follows the newer ones. The Azure update was read through copies of its text, because the page itself needs a browser. Ours, not Microsoft’s: the order of steps, the account query, stopping the applications, noting the time, the example size, the test copy’s name and data warnings.',
}
