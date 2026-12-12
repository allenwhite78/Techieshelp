/**
 * 2027 guide YG2 (content plan section 7): find SQL Server 2017 instances and upgrade them before extended support ends.
 * Sources checked 12 Dec 2026:
 * - Microsoft Lifecycle, SQL Server 2017: extended support ends 13 Oct 2027, 06:59:59 Pacific Time (12 Oct in Microsoft's
 *   "Ending Support in 2027" list); no service packs from 2017 onward.
 * - Extended Security Updates are offered for SQL Server 2014 and 2016 only; nothing has been announced for 2017.
 * - Supported version and edition upgrades (SQL Server 2025), last updated 6 Nov 2026:
 *   - SQL Server 2017 upgrades in place to 2025 with no minimum CU; Web edition goes to Standard or Enterprise (no Web in 2025);
 *   - no features can be added during the upgrade, and a pending restart blocks it;
 *   - SQL Server Agent must use Windows Authentication, and its service account must be sysadmin.
 * - Hardware and software requirements, SQL Server 2025: Windows Server 2019, 2022 or 2025 (2016 not listed); .NET Framework 4.7.2.
 * - Choose a Database Engine upgrade method: in-place (overwrites the old instance; slower to fall back) vs a new installation
 *   (old instance stays; server-level objects in master and msdb must be moved).
 * - SSMS, Upgrade SQL Server (migrate/upgrade-sql-server, updated 17 Aug 2026):
 *   - SSMS 21 or later with the Hybrid and Migration workload;
 *   - right-click the instance → Migrate SQL Server → Upgrade Assessment / Upgrade SQL Server; sysadmin needed;
 *   - TDE databases are not supported; run DBCC CHECKDB first.
 *   (The Data Migration Assistant was retired on 16 Jul 2025; this SSMS component replaces it for version upgrades.)
 * - Install from the command prompt, Upgrade parameters: /ACTION=Upgrade, /INSTANCENAME, /INSTANCEID, /IACCEPTSQLSERVERLICENSETERMS with /Q.
 * - ALTER DATABASE compatibility level: 140 = 2017, 170 = 2025.
 * - Query Store usage scenarios, "Keep performance stability during the upgrade": upgrade without changing the level, enable
 *   Query Store, baseline for a business cycle, raise the level, force known-good plans, and revert the level if needed.
 */
import type { GuideSeed } from '.'

const SQL = 'https://learn.microsoft.com/en-us/sql'
const S = {
  lifecycle: { title: 'SQL Server 2017 lifecycle', url: 'https://learn.microsoft.com/en-us/lifecycle/products/sql-server-2017' },
  eos2027: { title: 'Ending Support in 2027', url: 'https://learn.microsoft.com/en-us/lifecycle/end-of-support/end-of-support-2027' },
  paths: { title: 'Supported version and edition upgrades (SQL Server 2025)', url: `${SQL}/database-engine/install-windows/supported-version-and-edition-upgrades-2025` },
  requirements: { title: 'SQL Server 2025: hardware and software requirements', url: `${SQL}/sql-server/install/hardware-and-software-requirements-for-installing-sql-server-2025` },
  method: { title: 'Choose a Database Engine upgrade method', url: `${SQL}/database-engine/install-windows/choose-a-database-engine-upgrade-method` },
  ssms: { title: 'Upgrade SQL Server with SQL Server Management Studio', url: 'https://learn.microsoft.com/en-us/ssms/migrate/upgrade-sql-server' },
  cmdline: { title: 'Install SQL Server from the command prompt', url: `${SQL}/database-engine/install-windows/install-sql-server-from-the-command-prompt` },
  compat: { title: 'ALTER DATABASE compatibility level', url: `${SQL}/t-sql/statements/alter-database-transact-sql-compatibility-level` },
  qs: { title: 'Query Store usage scenarios', url: `${SQL}/relational-databases/performance/query-store-usage-scenarios` },
  qsMonitor: { title: 'Monitor performance by using the Query Store', url: `${SQL}/relational-databases/performance/monitoring-performance-by-using-the-query-store` },
  serverprop: { title: 'SERVERPROPERTY (Transact-SQL)', url: `${SQL}/t-sql/functions/serverproperty-transact-sql` },
  backup: { title: 'BACKUP (Transact-SQL)', url: `${SQL}/t-sql/statements/backup-transact-sql` },
  checkdb: { title: 'DBCC CHECKDB (Transact-SQL)', url: `${SQL}/t-sql/database-console-commands/dbcc-checkdb-transact-sql` },
}

const INVENTORY = `SELECT @@SERVERNAME AS server_name,
       SERVERPROPERTY('ProductMajorVersion') AS major_version,  -- 14 = SQL Server 2017
       SERVERPROPERTY('ProductVersion')      AS product_version,
       SERVERPROPERTY('ProductUpdateLevel')  AS cumulative_update,
       SERVERPROPERTY('Edition')             AS edition;`

const BACKUP = `DBCC CHECKDB (N'{{database}}') WITH NO_INFOMSGS;

BACKUP DATABASE [{{database}}]
  TO DISK = N'{{backupShare}}\\{{database}}-pre-upgrade.bak'
  WITH CHECKSUM, COPY_ONLY;`

const QUERY_STORE = `-- Keep the 2017 level for now, and start capturing a baseline
ALTER DATABASE [{{database}}] SET COMPATIBILITY_LEVEL = 140;
ALTER DATABASE [{{database}}] SET QUERY_STORE = ON (OPERATION_MODE = READ_WRITE);`

const RAISE = `-- After a full business cycle on the 2017 level
ALTER DATABASE [{{database}}] SET COMPATIBILITY_LEVEL = 170;`

export const sqlServer2017Upgrade: GuideSeed = {
  slug: 'sql-server-2017-upgrade',
  title: 'SQL Server 2017 end of support 2027: upgrade to SQL Server 2025',
  summary: 'SQL Server 2017 leaves extended support in October 2027, and Microsoft hasn’t offered Extended Security Updates for it. Find every 2017 instance, check the target server, assess each database with SSMS, move it to SQL Server 2025 side by side (or in place for systems that can take downtime), then raise the compatibility level safely with Query Store.',
  outcome: 'By the end each SQL Server 2017 database runs on SQL Server 2025 with a performance baseline in Query Store, the old instance is kept until you’re sure, and you know how to fall back at each stage.',
  inShort: 'SQL Server 2017 extended support ends on 12 October 2027 and no Extended Security Updates have been announced. Find 2017 instances with SERVERPROPERTY (major version 14). Build SQL Server 2025 on Windows Server 2019 or later, since 2016 isn’t supported. Assess and move each database with the Upgrade SQL Server feature in SSMS 21 (it replaced the retired Data Migration Assistant), keep compatibility level 140 with Query Store on for a business cycle, then raise it to 170.',
  keyPoints: [
    { point: 'Extended support for SQL Server 2017 ends on 12 October 2027; no ESUs have been announced for it.' },
    { point: 'SQL Server 2025 needs Windows Server 2019 or later, so 2017 on Windows Server 2016 means a new server anyway.' },
    { point: 'The Data Migration Assistant is retired: use Upgrade Assessment and Upgrade SQL Server in SSMS 21 or later.' },
    { point: 'Side by side keeps the old instance as your fallback; an in-place upgrade overwrites it.' },
    { point: 'Stay on compatibility level 140 with Query Store on, then move to 170 once you have a baseline.' },
  ],
  guideType: 'migrate',
  category: 'windows-server',
  vendors: ['microsoft'],
  product: 'SQL Server',
  difficulty: 'intermediate',
  timeMinutes: 240,
  costNote: 'SQL Server 2025 licences (per core or Server + CAL), unless covered by Software Assurance; a new Windows Server 2019 or later server if you go side by side',
  costGbp: null,
  freeToTry: true,
  worksWith: 'SQL Server 2017 (any CU) to SQL Server 2025 on Windows Server 2019, 2022 or 2025; SQL Server Management Studio 21 or later (December 2026)',
  licences: 'SQL Server 2025 in a matching or higher edition (Web edition moves to Standard or Enterprise). Developer and Evaluation editions are free to try the upgrade in a lab.',
  roles: [{ role: 'sysadmin on the source and target SQL Server instances' }, { role: 'Local administrator on the target server (to run Setup)' }],
  prerequisites: [
    { item: 'A list of the applications that use each instance, and an owner who can test them.' },
    { item: 'A network share both servers can reach, for backup files.' },
    { item: 'SQL Server Management Studio 21 or later on an admin workstation (not on the SQL Server host).' },
    { item: 'A maintenance window for the final cut-over of each database.' },
  ],
  blastRadius: 'The databases you move and the applications that use them. Side by side, the 2017 instance stays untouched until you retire it; in place, the 2017 instance is replaced.',
  productionWarning: 'Rehearse each database on a copy first (Developer edition is fine), and keep the pre-upgrade backup until the application owner has signed off: a database upgraded to 2025 can’t be restored onto SQL Server 2017.',
  sceneSlug: 'guide-sql2017-upgrade',
  variables: [
    { key: 'sourceInstance', label: 'SQL Server 2017 instance', default: 'SQL17-01.contoso.example', pattern: '^[A-Za-z0-9.\\\\-]{1,128}$' },
    { key: 'targetInstance', label: 'New SQL Server 2025 instance', default: 'SQL25-01.contoso.example', pattern: '^[A-Za-z0-9.\\\\-]{1,128}$' },
    { key: 'database', label: 'Database to move first', default: 'SalesDB', pattern: '^[A-Za-z0-9_]{1,128}$' },
    { key: 'backupShare', label: 'Backup share both servers can reach', default: '\\\\fs01.contoso.example\\sqlmigration', pattern: '^\\\\\\\\[^\\\\]+\\\\.+$' },
  ],
  steps: [
    {
      key: 'inventory',
      title: 'Find every SQL Server 2017 instance',
      diagramFocus: ['old'],
      why: 'Support ends for every edition on Windows and Linux at once. Forgotten instances behind line-of-business apps are the ones still running in 2028.',
      cli: { tool: 'other', code: INVENTORY },
      watchOut: 'Check Express and Developer instances too: they often sit under vendor applications, and the vendor may need to certify SQL Server 2025 first.',
      verify: { expected: 'A list of every instance with major version 14, its edition, its CU, the applications on it and an owner.' },
      rollback: 'Nothing to undo: this only reads.',
      sources: [S.serverprop, S.lifecycle, S.eos2027],
    },
    {
      key: 'target',
      title: 'Choose the target and the method',
      diagramFocus: ['old', 'new'],
      why: 'The operating system often decides for you: SQL Server 2025 runs on Windows Server 2019, 2022 or 2025, not 2016.',
      portal: {
        settings: [
          { setting: 'Side by side (recommended for production)', value: 'New SQL Server 2025 instance on a supported Windows Server; move databases; old instance stays as the fallback' },
          { setting: 'In place', value: 'Only for systems that can take downtime, already on Windows Server 2019 or later; Setup replaces the 2017 instance' },
          { setting: 'Edition', value: 'Same or higher (Web becomes Standard or Enterprise; there’s no Web edition in 2025)' },
          { setting: 'Availability groups and clusters', value: 'Follow Microsoft’s rolling upgrade guidance for that topology instead' },
        ],
      },
      verify: { expected: 'Each instance has a chosen method, a target server on Windows Server 2019 or later, and a target edition.' },
      rollback: 'Nothing to undo: this is a plan.',
      sources: [S.method, S.requirements, S.paths],
    },
    {
      key: 'assess',
      title: 'Assess each database in SSMS',
      diagramFocus: ['ssms', 'old'],
      why: 'The assessment lists breaking changes, behaviour changes and deprecated features before they surprise you on the new version.',
      portal: {
        breadcrumb: [{ item: 'SSMS Installer' }, { item: 'Modify' }, { item: 'Individual Components' }, { item: 'Hybrid and Migration workload' }],
        settings: [
          { setting: 'Then in SSMS', value: 'Connect to {{sourceInstance}} → right-click the instance → Migrate SQL Server' },
          { setting: 'Migrate to higher version of SQL Server', value: 'Upgrade Assessment' },
          { setting: 'Assessment Type', value: 'Compatibility Type' },
          { setting: 'Databases', value: '{{database}} (optionally add Extended Events or trace files to check ad hoc queries)' },
        ],
      },
      watchOut: 'The SSMS upgrade feature doesn’t support databases with transparent data encryption (TDE). Move those with backup and restore, after copying the TDE certificate to the target.',
      verify: { expected: 'The report for {{database}} opens, and every issue has an owner and a fix.' },
      rollback: 'Nothing to undo: the assessment only reads.',
      sources: [S.ssms],
    },
    {
      key: 'backup',
      title: 'Check and back up before anything moves',
      diagramFocus: ['old', 'share'],
      why: 'A clean consistency check and a checksummed backup are your way back, whichever method you use.',
      cli: { tool: 'other', code: BACKUP },
      watchOut: 'COPY_ONLY keeps this backup out of your normal backup chain. Keep it until the application owner signs off, because a 2025 database can’t be restored onto 2017.',
      verify: { expected: 'DBCC CHECKDB returns no errors, and the backup completes with no checksum errors.' },
      rollback: 'Nothing to undo.',
      sources: [S.checkdb, S.backup, S.ssms],
    },
    {
      key: 'move',
      title: 'Move the database to SQL Server 2025 with SSMS',
      diagramFocus: ['ssms', 'old', 'share', 'new'],
      why: 'The wizard backs up, copies and restores each database and moves its logins, so the steps are the same every time.',
      portal: {
        breadcrumb: [{ item: '{{sourceInstance}}' }, { item: 'Migrate SQL Server' }, { item: 'Upgrade SQL Server' }],
        settings: [
          { setting: 'Target', value: '{{targetInstance}}, Windows authentication' },
          { setting: 'Databases', value: '{{database}}; backup folder {{backupShare}}' },
          { setting: 'Logins', value: 'The logins {{database}} uses' },
          { setting: 'Then', value: 'Re-create SQL Server Agent jobs, linked servers and server-level settings that live in master and msdb' },
        ],
      },
      watchOut: 'For an in-place upgrade instead, run SQL Server 2025 Setup on the 2017 server: setup.exe /Q /ACTION=Upgrade /INSTANCENAME=MSSQLSERVER /INSTANCEID=MSSQLSERVER /IACCEPTSQLSERVERLICENSETERMS. Before you do, give SQL Server Agent Windows Authentication with a sysadmin service account and clear any pending restart. You can’t add features during the upgrade.',
      verify: { expected: 'On {{targetInstance}}, {{database}} is online, its logins sign in, and the application works when pointed at the new server.' },
      rollback: 'Side by side: point the application back at {{sourceInstance}}, which hasn’t changed. In place: reinstall SQL Server 2017 and restore the pre-upgrade backups, which takes much longer.',
      sources: [S.ssms, S.method, S.cmdline, S.paths],
    },
    {
      key: 'baseline',
      title: 'Keep the 2017 level and switch on Query Store',
      diagramFocus: ['new'],
      why: 'Plans only change when you raise the compatibility level. Running at 140 first gives Query Store a baseline to compare against.',
      cli: { tool: 'other', code: QUERY_STORE },
      verify: { expected: 'sys.databases shows compatibility_level 140 for {{database}}, and Query Store is collecting (READ_WRITE).' },
      rollback: 'ALTER DATABASE [{{database}}] SET QUERY_STORE = OFF;',
      sources: [S.qsMonitor, S.qs, S.compat],
    },
    {
      key: 'raise',
      title: 'Raise the compatibility level to 170',
      diagramFocus: ['new'],
      why: 'Level 170 turns on the SQL Server 2025 query optimiser. Query Store lets you spot and fix any query that gets slower.',
      cli: { tool: 'other', code: RAISE },
      watchOut: 'Wait a full business cycle (month end included) at 140 first. If a query regresses, force its previous good plan in Query Store.',
      verify: { expected: 'Query Store’s Regressed Queries report shows nothing worse than the baseline after a few days at 170.' },
      rollback: 'ALTER DATABASE [{{database}}] SET COMPATIBILITY_LEVEL = 140;',
      sources: [S.qs, S.qsMonitor, S.compat],
    },
    {
      key: 'retire',
      title: 'Retire the SQL Server 2017 instance',
      diagramFocus: ['old'],
      why: 'Until the old instance is gone, it’s still an unsupported server on your network.',
      portal: {
        settings: [
          { setting: 'Before', value: 'Application owner sign-off; no connections in the last few weeks; final backups kept by your retention policy' },
          { setting: 'Then', value: 'Take the databases offline for a short grace period, then uninstall SQL Server 2017' },
        ],
      },
      verify: { expected: 'No SQL Server 2017 instances are left in your inventory.' },
      rollback: 'Bring the databases back online during the grace period.',
      sources: [S.method, S.lifecycle],
    },
  ],
  finalChecks: 'Re-run the inventory query across the estate: every instance should report major version 17 or another supported version, with a named owner.',
  teardown: 'Nothing to tear down: the upgrade is the end state. Keep the pre-upgrade backups as your retention policy requires.',
  related: {
    tools: ['sql-formatter', 'backup-retention-calculator'],
    walkthroughs: ['database-replication-failover'],
    articles: ['it-end-of-support-dates'],
    guides: ['windows-server-2016-upgrade-2025'],
  },
  nextSteps: [
    { label: 'Windows Server 2016 end of support: upgrade to 2025', href: '/guides/windows-server-2016-upgrade-2025' },
    { label: 'IT end-of-support dates in 2027', href: '/articles/it-end-of-support-dates' },
  ],
  faqs: [
    { question: 'When does SQL Server 2017 support end?', answer: 'Extended support ends on 12 October 2027 (Microsoft’s lifecycle page gives 13 October 2027, 06:59:59 Pacific Time). After that, there are no more security updates.' },
    { question: 'Are there Extended Security Updates for SQL Server 2017?', answer: 'Not so far. Microsoft offers ESUs for SQL Server 2014 and 2016; nothing has been announced for 2017, so plan to upgrade.' },
    { question: 'Can I upgrade SQL Server 2017 straight to SQL Server 2025?', answer: 'Yes. Microsoft supports an in-place upgrade from any SQL Server 2017 update level to 2025, as long as the server runs Windows Server 2019 or later.' },
    { question: 'What replaced the Data Migration Assistant?', answer: 'It was retired on 16 July 2025. For version upgrades, use Upgrade Assessment and Upgrade SQL Server in SQL Server Management Studio 21 or later (the Hybrid and Migration workload).' },
    { question: 'Should I change the compatibility level straight away?', answer: 'No. Keep 140 with Query Store on for a business cycle, then raise it to 170 and fix any regressed queries by forcing their earlier plan.' },
  ],
  status: 'published',
  reviewIntervalDays: 60,
  reviewNotes: 'Written 12 Dec 2026 by build chat 2 (content plan YG2). Every step is from Microsoft Learn: the 2025 upgrade paths page (6 Nov 2026), the 2025 requirements, the SSMS Upgrade SQL Server page (17 Aug 2026), command-line Upgrade parameters, the compatibility level reference and the Query Store upgrade scenario. ESU status for 2017 checked against Microsoft’s ESU coverage (2014 and 2016 only) on 12 Dec 2026; recheck if Microsoft announces 2017 ESUs. T-SQL is standard syntax from the BACKUP, DBCC CHECKDB, SERVERPROPERTY and ALTER DATABASE references; not run here (no SQL Server in this environment). Rollbacks follow the upgrade method page: side by side keeps the old instance; in place needs a reinstall and restore.',
}
