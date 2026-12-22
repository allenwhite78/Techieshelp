/**
 * Upgrade guide (C2 proposal round 3, batch G): Zabbix 6.0 LTS to 7.0 LTS from Zabbix's packages on Ubuntu.
 * Brings the /end-of-support/zabbix page. Written under the label-to-source check (npm run guides:labels).
 * Sources checked 22 Dec 2026 (zabbix.com):
 * - Release lifecycle: 6.0 LTS limited support ends 28 Feb 2027; 7.0 LTS full support 30 Jun 2027, limited 30 Jun 2029;
 *   8.0 LTS released 5 Nov 2026, full to 30 Nov 2029, limited to 30 Nov 2031.
 * - Upgrade procedure (7.0): direct from 6.0; server first, then proxies one at a time; proxies on the previous LTS keep
 *   collecting but get no new configuration; SQLite proxies rebuild their database; the database upgrade can be long;
 *   changes from 6.0 (PHP 7.4, services reworked, deterministic triggers), 6.2 (MySQL 8.0.30), 6.4 (PHP 8.0, proxies table,
 *   Oracle deprecated, old float type dropped).
 * - Debian/Ubuntu packages (7.0): every command in steps 3 to 5 except those flagged in reviewNotes.
 * - Upgrade notes for 7.0.0: log_bin_trust_function_creators, history function backslashes, item and API changes,
 *   AllowSoftwareUpdateCheck.
 * - Requirements 7.0 (MySQL 8.0.30, MariaDB 10.5, PostgreSQL 13, PHP 8.0) and 8.0 (8.4, 10.11, 15, 8.2).
 * - Frontend maintenance mode: maintenance.inc.php, ZBX_DENY_GUI_ACCESS, /usr/share/zabbix/conf/ on Debian-based systems.
 * - Log messages: src/libs/zbxdbupgrade/dbupgrade.c, release/7.0, github.com/zabbix/zabbix.
 * Not run: repo.zabbix.com can't be reached from here. The maintenance switch was run on Zabbix's own file.
 */
import type { GuideSeed } from '.'

const Z = 'https://www.zabbix.com/documentation/7.0/en/manual'
const S = {
  lifecycle: { title: 'Release lifecycle (Zabbix)', url: 'https://www.zabbix.com/life_cycle_and_release_policy' },
  upgrade: { title: 'Upgrade procedure (Zabbix 7.0 manual)', url: `${Z}/installation/upgrade` },
  packages: { title: 'Upgrade from packages: Debian/Ubuntu (Zabbix 7.0 manual)', url: `${Z}/installation/upgrade/packages/debian_ubuntu` },
  notes: { title: 'Upgrade notes for 7.0.0 (Zabbix 7.0 manual)', url: `${Z}/installation/upgrade_notes` },
  req: { title: 'Requirements (Zabbix 7.0 manual)', url: `${Z}/installation/requirements` },
  req8: { title: 'Requirements (Zabbix 8.0 manual)', url: 'https://www.zabbix.com/documentation/8.0/en/manual/installation/requirements' },
  maintenance: { title: 'Frontend maintenance mode (Zabbix 7.0 manual)', url: `${Z}/web_interface/maintenance_mode` },
  dump: { title: 'mysqldump (MySQL 8.4 Reference Manual)', url: 'https://dev.mysql.com/doc/refman/8.4/en/mysqldump.html' },
}

export const zabbix60To70Upgrade: GuideSeed = {
  slug: 'zabbix-60-to-70-upgrade',
  title: 'Upgrade Zabbix 6.0 LTS to Zabbix 7.0 LTS on Ubuntu',
  summary: 'Move a Zabbix 6.0 server on Ubuntu to 7.0 LTS before support ends on 28 February 2027: check the database and PHP versions, back up, switch the package repository, upgrade the server and frontend, let Zabbix upgrade its database, then bring proxies and agents up to date.',
  outcome: 'By the end the Zabbix server, frontend and proxies run 7.0 LTS with their history kept, and you have a backup from before the upgrade.',
  inShort: 'Zabbix 6.0 LTS support ends on 28 February 2027. You can upgrade straight to 7.0. Check first that you have MySQL 8.0.30, MariaDB 10.5 or PostgreSQL 13 or later, and PHP 8.0 or later. Stop Zabbix, back up the database and configuration files, install the 7.0 repository package, and upgrade the packages. The server upgrades its database when it first starts, which can take a long time. Upgrade the proxies next, one at a time. The way back is your backup, so test it.',
  keyPoints: [
    { point: 'You can go straight from 6.0 to 7.0, without installing 6.2 or 6.4 on the way.' },
    { point: 'Zabbix 8.0 LTS is out and lasts longer, but it needs newer versions of PHP and the database.' },
    { point: 'The server changes its database the first time it starts. After that, only a restore takes you back.' },
    { point: 'A 6.0 proxy keeps collecting data for a 7.0 server, but gets no configuration changes until you upgrade it.' },
    { point: 'Monitoring stops while the server is down. Proxies keep collecting and catch up afterwards.' },
  ],
  guideType: 'migrate',
  category: 'monitoring',
  vendors: ['zabbix', 'canonical'],
  product: 'Zabbix',
  difficulty: 'intermediate',
  timeMinutes: 120,
  costNote: 'Free (open source)',
  costGbp: 0,
  freeToTry: true,
  worksWith: 'Zabbix 6.0 LTS to 7.0 LTS from Zabbix’s own packages, on Ubuntu 22.04 or 24.04 with MySQL (December 2026)',
  roles: [{ role: 'sudo on the Zabbix server, and on each proxy' }, { role: 'Administrative access to the Zabbix database' }, { role: 'A Zabbix Super admin account, to check the result' }],
  prerequisites: [
    { item: 'Zabbix 6.0 installed from repo.zabbix.com packages, here on {{host}}, with a MySQL database called zabbix on the same server.' },
    { item: 'Free disk space for a database dump, and room for the database to grow while it’s upgraded.' },
    { item: 'Another way to spot a serious outage while Zabbix is stopped.' },
  ],
  blastRadius: 'All monitoring and alerting that goes through this server. Nothing you monitor is changed.',
  productionWarning: 'Restore last night’s backup to a test server and upgrade that first. It tells you how long your database takes. High-availability clusters and TimescaleDB have extra steps this guide doesn’t cover: follow Zabbix’s pages for those.',
  sceneSlug: 'guide-zabbix-70',
  variables: [
    { key: 'host', label: 'Zabbix server name', default: 'zabbix01.contoso.example', pattern: '^[A-Za-z0-9.-]+$' },
    { key: 'ubuntu', label: 'Ubuntu version', default: '22.04', pattern: '^(22|24)\\.04$', help: 'From step 1. 22.04 or 24.04.' },
  ],
  steps: [
    {
      key: 'check',
      title: 'Check versions, and choose 7.0 or 8.0',
      diagramFocus: ['server', 'db'],
      why: 'Zabbix 7.0 won’t run properly on an old database or PHP version. The same check tells you whether 8.0 is possible, because its minimums are higher.',
      portal: {
        settings: [
          { setting: 'Zabbix 7.0 needs', value: 'MySQL 8.0.30, MariaDB 10.5 or PostgreSQL 13, and PHP 8.0, or later' },
          { setting: 'Zabbix 8.0 needs', value: 'MySQL 8.4, MariaDB 10.11 or PostgreSQL 15, and PHP 8.2, or later' },
          { setting: 'Zabbix 7.0 support', value: 'Full until 30 June 2027, then critical fixes until 30 June 2029' },
          { setting: 'Zabbix 8.0 support', value: 'Full until 30 November 2029, then critical fixes until 30 November 2031' },
        ],
      },
      cli: { tool: 'other', code: 'lsb_release -rs\nzabbix_server -V | head -1\nphp -v | head -1\nmysql --version\ndpkg -l | grep zabbix' },
      watchOut: 'If your versions are too old for 7.0, upgrade the operating system or database first, as a separate change. An Oracle database still works with 7.0, but Zabbix has deprecated it, so plan to move.',
      verify: { expected: 'Zabbix is 6.0.x, and your database and PHP meet the 7.0 minimums. You have a list of the Zabbix packages installed.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.lifecycle, S.upgrade, S.req, S.req8],
    },
    {
      key: 'notes',
      title: 'Check what 7.0 changes for you',
      diagramFocus: ['server'],
      why: 'Most set-ups upgrade cleanly. These are the changes most likely to catch out scripts, triggers and reports.',
      portal: {
        settings: [
          { setting: 'API scripts', value: 'Proxies have their own table and API object now, so update anything that manages them' },
          { setting: 'Triggers with backslashes', value: 'History function parameters get longer in the upgrade. Move ones near 255 characters into user macros first' },
          { setting: 'DNS items', value: 'net.dns items need the name parameter; there’s no default any more' },
          { setting: 'Services', value: 'Service monitoring was reworked after 6.0, so check your services and SLA reports afterwards' },
          { setting: 'Update check', value: 'On by default. Set AllowSoftwareUpdateCheck=0 in the server configuration if you don’t want it' },
        ],
      },
      watchOut: 'Read all three sets of upgrade notes, for 6.2, 6.4 and 7.0, because you’re crossing all of them. Zabbix’s upgrade procedure page links to each one.',
      verify: { expected: 'You have a short list of scripts, triggers and items to fix or check afterwards.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.notes, S.upgrade],
    },
    {
      key: 'backup',
      title: 'Stop Zabbix and back it up',
      diagramFocus: ['server', 'backup'],
      why: 'The database holds everything: hosts, templates, users and history. Stopping Zabbix first means nothing changes while you copy it.',
      cli: { tool: 'other', code: "# show a maintenance page instead of the frontend\nsudo sed -i \"s#^//define('ZBX_DENY_GUI_ACCESS', 1);#define('ZBX_DENY_GUI_ACCESS', 1);#\" /usr/share/zabbix/conf/maintenance.inc.php\n\nsudo systemctl stop zabbix-server zabbix-agent\n\nsudo mkdir -p -m 700 /opt/zabbix-backup\nsudo sh -c 'mysqldump --single-transaction --routines --triggers zabbix > /opt/zabbix-backup/zabbix.sql'\nsudo cp -R /etc/zabbix /opt/zabbix-backup/etc-zabbix\nsudo cp -R /usr/share/zabbix /opt/zabbix-backup/usr-share-zabbix\nsudo cp -R /usr/share/zabbix-* /opt/zabbix-backup/\n# if you use Apache:\nsudo cp /etc/apache2/conf-enabled/zabbix.conf /opt/zabbix-backup/" },
      watchOut: 'If this server is a virtual machine, take a snapshot now too: it’s the quickest way back. Use zabbix-agent2 in these commands if that’s the agent you run, and upgrade its zabbix-agent2-plugin packages in the next step. The backup holds passwords and keys, so keep it private when you copy it off the server.',
      verify: { shell: 'bash', code: 'sudo tail -1 /opt/zabbix-backup/zabbix.sql\nsudo du -sh /opt/zabbix-backup', expected: 'The last line says “Dump completed”, and the size looks right for your database.' },
      rollback: 'Start Zabbix again with sudo systemctl start zabbix-server zabbix-agent, and put the // back in front of define in maintenance.inc.php.',
      sources: [S.packages, S.maintenance, S.dump],
    },
    {
      key: 'packages',
      title: 'Switch to the 7.0 repository and upgrade',
      diagramFocus: ['repo', 'server'],
      why: 'The zabbix-release package tells apt which Zabbix version to install. With the 7.0 one in place, apt upgrades the server, frontend and agent together.',
      cli: { tool: 'other', code: 'sudo rm -Rf /etc/apt/sources.list.d/zabbix.list\ncd /tmp\nwget https://repo.zabbix.com/zabbix/7.0/ubuntu/pool/main/z/zabbix-release/zabbix-release_latest+ubuntu{{ubuntu}}_all.deb\nsudo dpkg -i zabbix-release_latest+ubuntu{{ubuntu}}_all.deb\nsudo apt update\nsudo apt install --only-upgrade zabbix-server-mysql zabbix-frontend-php zabbix-sql-scripts zabbix-agent\n\n# then the line for your web server:\nsudo apt install zabbix-apache-conf && sudo systemctl restart apache2\n# sudo apt install zabbix-nginx-conf && sudo systemctl restart nginx' },
      watchOut: 'When dpkg asks about zabbix.list, answer Y. When it asks about zabbix_server.conf, press D to see the differences; keeping yours (N) is the default and keeps your database password. Don’t start the server yet.',
      verify: { shell: 'bash', code: 'zabbix_server -V | head -1\ndpkg -l | grep zabbix', expected: 'Every Zabbix package is version 7.0.x.' },
      rollback: 'Restore the snapshot. Without one, you need to put back the 6.0 repository and packages, then the files and database from /opt/zabbix-backup.',
      sources: [S.packages],
    },
    {
      key: 'database',
      title: 'Start the server and let it upgrade the database',
      diagramFocus: ['server', 'db'],
      why: 'The 7.0 server brings its database up to date the first time it starts. On MySQL with binary logging, which is on by default in MySQL 8, it also needs permission to create triggers.',
      cli: { tool: 'other', code: 'sudo mysql -e "SET GLOBAL log_bin_trust_function_creators = 1;"\nsudo systemctl start zabbix-server\nsudo tail -f /var/log/zabbix/zabbix_server.log' },
      watchOut: 'Don’t stop the server or restart the machine while the log shows the upgrade’s percentage going up. A large history can take a long time. This is the point of no return: the 6.0 server can’t use the database after this.',
      verify: { expected: 'The log says “starting automatic database upgrade”, counts up, then says “database upgrade fully completed”. Press Ctrl+C to stop watching.' },
      rollback: 'Restore the snapshot, or the 6.0 packages and the database dump. You lose whatever was collected since the backup.',
      sources: [S.notes, S.upgrade],
    },
    {
      key: 'finish',
      title: 'Open the frontend and check',
      diagramFocus: ['server', 'users'],
      why: 'Look at real data before you tell people it’s done. A server that starts isn’t proof that alerts still go out.',
      cli: { tool: 'other', code: "sudo mysql -e \"SET GLOBAL log_bin_trust_function_creators = 0;\"\nsudo systemctl start zabbix-agent\nsudo sed -i \"s#^define('ZBX_DENY_GUI_ACCESS', 1);#//define('ZBX_DENY_GUI_ACCESS', 1);#\" /usr/share/zabbix/conf/maintenance.inc.php\nsudo grep -iE 'error|cannot' /var/log/zabbix/zabbix_server.log | tail -20" },
      watchOut: 'If pages look broken, clear the browser’s cookies and cache for the Zabbix site. If you set log_bin_trust_function_creators in MySQL’s configuration file before today, leave it as it was.',
      verify: { expected: 'The page footer shows 7.0, Latest data has values from the last few minutes, your services look right, and a test alert arrives.' },
      rollback: 'Restore the snapshot, or the 6.0 packages and the database dump, if something you depend on doesn’t work.',
      sources: [S.packages, S.notes, S.maintenance],
    },
    {
      key: 'proxies',
      title: 'Upgrade the proxies, then the agents',
      diagramFocus: ['proxy', 'agents'],
      why: 'A 6.0 proxy still collects data for a 7.0 server, but it won’t receive configuration changes. So upgrade proxies soon, one at a time. Zabbix recommends upgrading agents too, but it isn’t required.',
      cli: { tool: 'other', code: '# on each proxy, one at a time\nsudo systemctl stop zabbix-proxy\nsudo cp /etc/zabbix/zabbix_proxy.conf /root/zabbix_proxy.conf.6.0\nsudo rm -Rf /etc/apt/sources.list.d/zabbix.list\ncd /tmp\nwget https://repo.zabbix.com/zabbix/7.0/ubuntu/pool/main/z/zabbix-release/zabbix-release_latest+ubuntu{{ubuntu}}_all.deb\nsudo dpkg -i zabbix-release_latest+ubuntu{{ubuntu}}_all.deb\nsudo apt update\nsudo apt install --only-upgrade zabbix-proxy-mysql zabbix-sql-scripts\nsudo systemctl start zabbix-proxy' },
      watchOut: 'Use zabbix-proxy-sqlite3 or zabbix-proxy-pgsql if that’s what you have. A SQLite proxy deletes its old database and starts a new one, so let it send its data to the server before you stop it. For a MySQL proxy with binary logging, use the log_bin_trust_function_creators setting from step 5 as well.',
      verify: { expected: 'In the frontend, the list of proxies shows each one as 7.0 and seen in the last minute.' },
      rollback: 'Leave the proxy that failed until you’ve fixed it: the server still accepts data from 6.0 proxies you haven’t upgraded.',
      sources: [S.upgrade, S.packages],
    },
  ],
  finalChecks: 'On {{host}} the server, frontend and agent are 7.0.x, the log shows “database upgrade fully completed” and no new errors, data is arriving through every proxy, alerts are going out, and the backup is stored somewhere else.',
  teardown: 'When you’re sure you won’t go back, delete the snapshot and /opt/zabbix-backup. The dump holds password hashes and any secrets saved in Zabbix.',
  related: {
    tools: ['alert-rule-builder', 'cron-task-generator', 'backup-retention-calculator'],
    walkthroughs: ['change-advisory-board'],
    articles: ['it-end-of-support-dates'],
    cheatSheets: [],
    guides: ['mysql-80-to-84-upgrade', 'ubuntu-2204-to-2404-upgrade', 'uptime-kuma-docker'],
  },
  nextSteps: [
    { label: 'Upgrade MySQL 8.0 to 8.4 LTS', href: '/guides/mysql-80-to-84-upgrade' },
    { label: 'Uptime Kuma, for a second pair of eyes', href: '/guides/uptime-kuma-docker' },
  ],
  faqs: [
    { question: 'When does Zabbix 6.0 LTS support end?', answer: 'On 28 February 2027. Full support ended on 28 February 2025, and since then 6.0 has only had critical fixes.' },
    { question: 'Should I upgrade to Zabbix 7.0 or 8.0?', answer: 'Zabbix supports direct upgrades to both. 8.0 LTS is supported until November 2031, but needs PHP 8.2 and MySQL 8.4, MariaDB 10.11 or PostgreSQL 15. A standard Ubuntu 22.04 server doesn’t have those, so 7.0 is the smaller step there. If your server already meets them, 8.0 saves you an upgrade later, but it only came out in November 2026.' },
    { question: 'Do I have to upgrade every Zabbix agent?', answer: 'No. Zabbix recommends it, but older agents keep working with a 7.0 server. Upgrade them when it suits you.' },
    { question: 'Will I lose my monitoring history?', answer: 'No, the server keeps its history through the upgrade. The exception is a proxy that uses SQLite: it deletes its local database, including anything it hasn’t sent yet.' },
    { question: 'Can I go back to Zabbix 6.0?', answer: 'Only by restoring the database from before the upgrade, along with the 6.0 packages. That’s why the backup, and ideally a snapshot, comes first.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 22 Dec 2026 by build chat 2 (C2 proposal round 3, batch G) under the label-to-source check. Not run: repo.zabbix.com can’t be reached from here. The two maintenance-mode commands were run on Zabbix’s own 7.0 file, and the log messages come from its source code. Zabbix’s package page is written for 6.4 to 7.0; its upgrade procedure says 6.0 upgrades directly, and adds the 6.2 and 6.4 changes, which steps 1, 2 and 5 cover. Ours, not Zabbix’s: the version check commands, the mysqldump command and its options (Zabbix only says to back up), copying the whole of /etc/zabbix, the VM snapshot, keeping your own zabbix_server.conf, the proxy configuration copy, the final checks and the 7.0 or 8.0 advice. Re-audit round 11 (22 Dec 2026): 0 errors; the zabbix-* folders and agent 2 plugins added.',
}
