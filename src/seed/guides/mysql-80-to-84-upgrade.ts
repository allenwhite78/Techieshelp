/**
 * Upgrade guide (roadmap C2 item 2.8): MySQL 8.0 to MySQL 8.4 LTS in place on Debian or Ubuntu with Oracle's MySQL APT
 * repository. Unlocks the /end-of-support/mysql page.
 * Written under the label-to-source check (npm run guides:labels).
 * Sources checked 15 Dec 2026 (dev.mysql.com):
 * - Upgrade paths: 8.0 (LTS or bugfix series) to the next LTS series, 8.4, by in-place upgrade, dump and load, or
 *   replication; 5.7 must go to 8.0 first.
 * - Preparing your installation for upgrade: consider the MySQL Shell upgrade checker; mysqlcheck -u root -p
 *   --all-databases --check-upgrade; obsolete sql_mode values stop 8.4 starting; only upgrade a cleanly shut down server.
 * - MySQL Shell upgrade checker utility: mysqlsh -- util checkForServerUpgrade user@host:port --target-version=...
 *   --config-path=...; needs PROCESS and SELECT; errors must be fixed, warnings don't block.
 * - In-place upgrade: XA RECOVER; innodb_fast_shutdown 1 or 0 instead of 2; the 8.4 server upgrades the data dictionary,
 *   system schemas and user objects at startup, and reverts on failure; time zone tables aren't upgraded.
 * - MySQL APT repository quick guide: back up first; sudo dpkg-reconfigure mysql-apt-config to choose the series;
 *   sudo apt-get update; sudo apt-get install mysql-server; replaces Debian/Ubuntu's own MySQL but not forks; the server
 *   restarts after the update and does mysql_upgrade's work itself since 8.0.16.
 * - Native pluggable authentication: mysql_native_password deprecated in 8.0.34, disabled by default in 8.4, removed in
 *   9.0; mysql_native_password=ON under [mysqld] enables it.
 * - Changes in MySQL 8.4: drop spatial indexes before (or straight after) upgrading to 8.4.4+ and re-create them; new
 *   InnoDB defaults (for example innodb_io_capacity 10000, innodb_change_buffering none).
 * - Downgrading: 8.4 to 8.0 only by dump and load or replication, and only for rollback when no new functionality has
 *   been used.
 * - mysqldump: mysqldump --all-databases > dump.sql.
 * Not run here (no MySQL 8.0 server).
 */
import type { GuideSeed } from '.'

const R = 'https://dev.mysql.com/doc/refman/8.4/en'
const S = {
  paths: { title: 'Upgrade paths (MySQL 8.4 Reference Manual)', url: `${R}/upgrade-paths.html` },
  prereq: { title: 'Preparing your installation for upgrade (MySQL 8.4 Reference Manual)', url: `${R}/upgrade-prerequisites.html` },
  checker: { title: 'Upgrade checker utility (MySQL Shell)', url: 'https://dev.mysql.com/doc/mysql-shell/8.4/en/mysql-shell-utilities-upgrade.html' },
  inplace: { title: 'Upgrading MySQL binary or package-based installations on Unix/Linux (MySQL 8.4 Reference Manual)', url: `${R}/upgrade-binary-package.html` },
  apt: { title: 'A quick guide to using the MySQL APT repository (MySQL)', url: 'https://dev.mysql.com/doc/mysql-apt-repo-quick-guide/en/' },
  native: { title: 'Native pluggable authentication (MySQL 8.4 Reference Manual)', url: `${R}/native-pluggable-authentication.html` },
  changes: { title: 'Changes in MySQL 8.4 (MySQL 8.4 Reference Manual)', url: `${R}/upgrading-from-previous-series.html` },
  downgrade: { title: 'Downgrading MySQL (MySQL 8.4 Reference Manual)', url: `${R}/downgrading.html` },
  dump: { title: 'Dumping data in SQL format with mysqldump (MySQL 8.4 Reference Manual)', url: `${R}/mysqldump-sql-format.html` },
}

export const mysql80To84Upgrade: GuideSeed = {
  slug: 'mysql-80-to-84-upgrade',
  title: 'Upgrade MySQL 8.0 to MySQL 8.4 LTS in place',
  summary: 'Move a MySQL 8.0 server on Debian or Ubuntu to the MySQL 8.4 LTS series with Oracle’s MySQL APT repository: back it up, run the MySQL Shell upgrade checker, deal with mysql_native_password accounts, shut down cleanly, switch the repository to 8.4 and upgrade, then check the result.',
  outcome: 'By the end the server runs MySQL 8.4 LTS with its data dictionary upgraded, applications still sign in, and you have a full dump from before the upgrade.',
  inShort: 'MySQL 8.0 reached end of life on 30 April 2026. Take a full dump and a snapshot first. Run the MySQL Shell upgrade checker against 8.4 and fix every error. Find accounts that still use mysql_native_password, which 8.4 disables by default, and move them or turn the plugin on. Set innodb_fast_shutdown to 0, switch the MySQL APT repository to the 8.4 LTS series and install mysql-server; the server upgrades itself on restart.',
  keyPoints: [
    { point: 'MySQL supports upgrading 8.0 straight to the 8.4 LTS series; 5.7 must go to 8.0 first.' },
    { point: 'There’s no in-place downgrade: 8.4 back to 8.0 is by dump and load, and only for rollback before you use anything new.' },
    { point: 'mysql_native_password is disabled by default in 8.4 and removed in 9.0, so accounts using it can’t sign in until you act.' },
    { point: 'Since 8.0.16 the server does mysql_upgrade’s work itself when it starts.' },
    { point: 'Several InnoDB defaults change in 8.4; check any you relied on.' },
  ],
  guideType: 'migrate',
  category: 'linux',
  vendors: ['oracle'],
  product: 'MySQL',
  difficulty: 'intermediate',
  timeMinutes: 90,
  costNote: 'Free (MySQL Community Server)',
  freeToTry: true,
  worksWith: 'MySQL 8.0 to MySQL 8.4 LTS on Debian or Ubuntu (December 2026)',
  licences: 'None for MySQL Community Server.',
  roles: [{ role: 'sudo on the server' }, { role: 'A MySQL account with administrative privileges (at least PROCESS and SELECT for the checker)' }],
  prerequisites: [
    { item: 'MySQL 8.0 installed from Oracle’s MySQL APT repository or from Debian’s or Ubuntu’s own packages (not MariaDB or Percona), here on {{host}}.' },
    { item: 'MySQL Shell installed on the server or a machine that can reach it.' },
    { item: 'A maintenance window: MySQL is stopped while the packages upgrade.' },
  ],
  blastRadius: 'One MySQL server and every application that uses it. It restarts during the upgrade.',
  productionWarning: 'Upgrade a copy or a replica first. Replicated set-ups follow MySQL’s replication topology order instead.',
  sceneSlug: 'guide-mysql-upgrade',
  variables: [
    { key: 'host', label: 'Server name', default: 'db01.contoso.example', pattern: '^[A-Za-z0-9.-]+$' },
    { key: 'target', label: 'Target MySQL 8.4 release', default: '8.4.13', pattern: '^8\\.4\\.[0-9]+$' },
  ],
  steps: [
    {
      key: 'backup',
      title: 'Check the path and back up',
      diagramFocus: ['mysql80', 'backup'],
      why: 'MySQL supports upgrading 8.0 to the next LTS series, 8.4, in place. Going back isn’t in place: 8.4 to 8.0 is by dump and load, and only for rollback before anything new is used, so the backup is your way back.',
      cli: { tool: 'other', code: 'mysql -u root -p -e "SELECT VERSION();"\nmysqldump -u root -p --all-databases > dump.sql' },
      watchOut: 'Take a VM or disk snapshot of the data directory as well as the dump, and copy both off the server.',
      verify: { expected: 'An 8.0.x version, and a dump.sql (plus a snapshot) from today.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.paths, S.downgrade, S.dump, S.apt],
    },
    {
      key: 'checker',
      title: 'Run the upgrade checker',
      diagramFocus: ['mysql80', 'shell'],
      why: 'MySQL Shell’s upgrade checker looks for everything that would stop 8.4 starting or behave differently: removed features, obsolete sql_mode values, reserved words, names that clash with the data dictionary and more.',
      cli: { tool: 'other', code: 'mysqlsh -- util checkForServerUpgrade root@localhost:3306 --target-version={{target}} --config-path=/etc/mysql/my.cnf\nmysqlcheck -u root -p --all-databases --check-upgrade' },
      watchOut: 'Fix every Error before you go on; Warnings don’t block the upgrade but are worth fixing. Use a MySQL Shell version at least as new as the target, and an account with PROCESS and SELECT.',
      verify: { expected: 'The checker reports Errors: 0, and mysqlcheck reports no tables needing repair.' },
      rollback: 'The checker and mysqlcheck --check-upgrade only read; undo any fix you made the usual way.',
      sources: [S.checker, S.prereq],
    },
    {
      key: 'auth',
      title: 'Deal with mysql_native_password accounts',
      diagramFocus: ['mysql80', 'apps'],
      why: 'MySQL 8.4 disables the mysql_native_password plugin by default, so applications whose accounts use it can’t sign in after the upgrade. The best fix is to move those accounts to caching_sha2_password; the stopgap is to turn the plugin back on.',
      cli: { tool: 'other', code: "mysql -u root -p -e \"SELECT user, host FROM mysql.user WHERE plugin = 'mysql_native_password';\"\n\n# stopgap only, in the [mysqld] section of the MySQL configuration file:\nmysql_native_password=ON" },
      watchOut: 'The plugin is removed in MySQL 9.0, so the stopgap only buys time. Move each account before the next upgrade.',
      verify: { expected: 'Every listed account is either moved or covered by mysql_native_password=ON.' },
      rollback: 'Remove the line from the configuration file.',
      sources: [S.native],
    },
    {
      key: 'shutdown',
      title: 'Prepare a clean shutdown',
      diagramFocus: ['mysql80'],
      why: 'MySQL must only be upgraded after a clean shutdown. A fast or slow shutdown (innodb_fast_shutdown 1 or 0, not 2) leaves InnoDB’s files in a state 8.4 can handle, and uncommitted XA transactions must be committed or rolled back first.',
      cli: { tool: 'other', code: "mysql -u root -p -e \"XA RECOVER; SET GLOBAL innodb_fast_shutdown = 0;\"" },
      watchOut: 'If XA RECOVER returns rows, commit or roll them back with XA COMMIT or XA ROLLBACK before you continue. If you use spatial indexes, drop them now and re-create them after the upgrade.',
      verify: { expected: 'XA RECOVER returns no rows and innodb_fast_shutdown is 0.' },
      rollback: 'Set innodb_fast_shutdown back to the value it had before.',
      sources: [S.inplace, S.prereq, S.changes],
    },
    {
      key: 'upgrade',
      title: 'Switch the repository to 8.4 and upgrade',
      diagramFocus: ['mysql80', 'repo', 'mysql84'],
      why: 'The MySQL APT repository installs from the release series you choose. Choosing 8.4 LTS and installing mysql-server upgrades the packages; the server restarts and upgrades its data dictionary, system schemas and your objects itself.',
      cli: { tool: 'other', code: 'sudo dpkg-reconfigure mysql-apt-config\nsudo apt-get update\nsudo apt-get install mysql-server' },
      watchOut: 'In the dialogue, choose the 8.4 LTS series. If the server came from Debian’s or Ubuntu’s own packages, add the MySQL APT repository first; it replaces them. If the 8.4 server fails to start, it reverts the data directory: read the error log, fix the cause and try again.',
      verify: { shell: 'bash', code: 'mysql -u root -p -e "SELECT VERSION();"', expected: '{{target}} or a later 8.4 release.' },
      rollback: 'Restore from the dump onto a fresh MySQL 8.0, or from the snapshot. There’s no in-place downgrade.',
      sources: [S.apt, S.inplace],
    },
    {
      key: 'after',
      title: 'Check the applications and the new defaults',
      diagramFocus: ['mysql84', 'apps'],
      why: 'MySQL 8.4 changes several InnoDB defaults, and the upgrade doesn’t touch the time zone tables. Re-create any spatial indexes you dropped, then let the applications back in.',
      portal: {
        settings: [
          { setting: 'Changed defaults', value: 'For example innodb_io_capacity 200 → 10000, innodb_change_buffering all → none, innodb_adaptive_hash_index ON → OFF' },
          { setting: 'Time zone tables', value: 'Not upgraded: update them as MySQL’s time zone support section describes' },
          { setting: 'Spatial indexes', value: 'Re-created before the tables are used' },
        ],
      },
      verify: { expected: 'Applications sign in and work, the error log is clean, and any setting you relied on is set explicitly in the configuration file.' },
      rollback: 'Set an old default back explicitly in the configuration file and restart MySQL.',
      sources: [S.changes, S.inplace],
    },
  ],
  finalChecks: '{{host}} runs MySQL 8.4 ({{target}} or later), the checker’s errors are gone, every application account signs in, spatial indexes are back, and the dump and snapshot from before the upgrade are kept until you’re sure.',
  teardown: 'Once you’re sure you won’t roll back, delete the pre-upgrade snapshot and move dump.sql to your normal backup retention.',
  related: {
    tools: ['sql-formatter', 'backup-retention-calculator', 'database-storage-selector'],
    walkthroughs: ['change-advisory-board'],
    articles: ['it-end-of-support-dates'],
    cheatSheets: [],
    guides: ['postgresql-ubuntu-automated-backups', 'debian-12-to-13-upgrade'],
  },
  nextSteps: [
    { label: 'IT end-of-support dates 2027', href: '/articles/it-end-of-support-dates' },
    { label: 'Upgrade Debian 12 to Debian 13 in place', href: '/guides/debian-12-to-13-upgrade' },
  ],
  faqs: [
    { question: 'Can I upgrade MySQL 8.0 straight to 8.4?', answer: 'Yes. MySQL supports upgrading from 8.0 to the next LTS series, 8.4, in place, by dump and load, or by replication. MySQL 5.7 has to go to 8.0 first.' },
    { question: 'Do I still need to run mysql_upgrade?', answer: 'No. Since MySQL 8.0.16 the server does that work itself when it starts after the upgrade.' },
    { question: 'Why can’t my application sign in after upgrading to 8.4?', answer: 'Its account probably uses mysql_native_password, which MySQL 8.4 disables by default. Move the account to caching_sha2_password, or set mysql_native_password=ON under [mysqld] until you can.' },
    { question: 'Can I downgrade from 8.4 to 8.0?', answer: 'Only by dump and load or replication, and only as a rollback before any new 8.4 functionality has been used. There’s no in-place downgrade, so keep your pre-upgrade backup.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 15 Dec 2026 by build chat 2 (roadmap item 2.8) under the label-to-source check, from the MySQL 8.4 Reference Manual, the MySQL Shell upgrade checker page and the MySQL APT repository quick guide. Not run here (no MySQL 8.0 server). Ours, not MySQL’s: the -u root -p options on mysqldump and the SELECT VERSION() checks, the mysql.user query for mysql_native_password accounts, setting innodb_fast_shutdown = 0 before the APT upgrade (MySQL’s in-place procedure sets it before its own shutdown; the package stops the server for you), the snapshot alongside the dump, and the teardown. Default target 8.4.13 is the latest 8.4 release in Oracle’s October 2026 announcement; recheck at each review.',
}
