/**
 * Upgrade guide (C2 proposal round 3, batch H): Jira Data Center 10.3 LTS to 11.3 LTS on Linux, one server, PostgreSQL.
 * Brings the /end-of-support/jira-software page. Label-to-source checked (npm run guides:labels).
 * Sources checked 22 Dec 2026:
 * - Atlassian, Upgrading Jira (manual), Preparing for the upgrade, Rolling back a Jira application upgrade.
 * - Atlassian, Supported platforms for 10.3 and 11.3: Java 21 only on 11.3; PostgreSQL 16 (deprecated) or 17; MySQL 8.4;
 *   10.3.7 and later also run on Java 21, PostgreSQL 16 and MySQL 8.4.
 * - Atlassian, Installing Jira applications on Linux: dedicated user, ownership, JIRA_HOME or jira-application.properties.
 * - Atlassian, 8.x to 11.x upgrade path: 10.3 to 11.3 direct, full re-index needed.
 * - Atlassian Community, support dates: 10.3 LTS to 31 March 2027, 11.3 LTS to 31 March 2028.
 * - Atlassian, Data Center end of life: 28 March 2029, then read-only.
 * pg_dump and pg_restore run on PostgreSQL 16. Jira itself not run (atlassian.com can’t be reached from here).
 */
import type { GuideSeed } from '.'

const S = {
  manual: { title: 'Upgrading Jira (manual) (Atlassian)', url: 'https://confluence.atlassian.com/adminjiraserver112/upgrading-jira-manual-1688896561.html' },
  prepare: { title: 'Preparing for the upgrade (Atlassian)', url: 'https://confluence.atlassian.com/adminjiraserver112/preparing-for-the-upgrade-1688896552.html' },
  rollback: { title: 'Rolling back a Jira application upgrade (Atlassian)', url: 'https://confluence.atlassian.com/adminjiraserver112/rolling-back-a-jira-application-upgrade-1688896593.html' },
  platforms: { title: 'Supported platforms, Jira 11.3 (Atlassian)', url: 'https://confluence.atlassian.com/adminjiraserver/supported-platforms-938846830.html' },
  platforms103: { title: 'Supported platforms, Jira 10.3 (Atlassian)', url: 'https://confluence.atlassian.com/adminjiraserver103/supported-platforms-1489806894.html' },
  install: { title: 'Installing Jira applications on Linux (Atlassian)', url: 'https://confluence.atlassian.com/adminjiraserver110/installing-jira-applications-on-linux-1627459690.html' },
  path: { title: 'Jira Data Center 8.x to 11.x upgrade path recommendation (Atlassian Support)', url: 'https://support.atlassian.com/jira/kb/jira-data-center-8-x-to-11-x-upgrade-path-recommendation/' },
  notes: { title: 'Jira Software 11.3.x release notes (Atlassian)', url: 'https://confluence.atlassian.com/jirasoftware/jira-software-11-3-x-release-notes-1689288832.html' },
  dates: { title: 'Data Center long-term support dates (Atlassian Community)', url: 'https://community.atlassian.com/forums/discussion/3318663' },
  bulletin: { title: 'Security Bulletin, 9 December 2026 (Atlassian)', url: 'https://confluence.atlassian.com/security/security-bulletin-december-9-2026-1904017739.html' },
  dcEol: { title: 'Data Center end of life (Atlassian)', url: 'https://www.atlassian.com/licensing/data-center-end-of-life' },
  dump: { title: 'pg_dump (PostgreSQL documentation)', url: 'https://www.postgresql.org/docs/current/app-pgdump.html' },
  restore: { title: 'pg_restore (PostgreSQL documentation)', url: 'https://www.postgresql.org/docs/current/app-pgrestore.html' },
}

export const jira103To113Upgrade: GuideSeed = {
  slug: 'jira-10-3-to-11-3-upgrade',
  title: 'Upgrade Jira Data Center 10.3 LTS to 11.3 LTS on Linux',
  summary: 'Move a single-server Jira Data Center from 10.3 LTS to 11.3 LTS: check your apps, get the database and Java ready first, back up, install the new version beside the old one, then re-index. The old installation stays untouched, so there’s a clear way back.',
  outcome: 'By the end Jira runs 11.3 LTS on Java 21 and a supported database, with your apps updated and search rebuilt, and you have a tested way back to 10.3 if you need it.',
  inShort: 'Jira Data Center 10.3 LTS is supported until 31 March 2027, and 11.3 LTS until 31 March 2028. You can upgrade straight from one to the other, but Jira has to be offline. Jira 11.3 needs Java 21 and PostgreSQL 16 or 17, so upgrade the database while you’re still on 10.3. Check your apps, stop Jira, and back up the database and both Jira folders. Unpack 11.3 into a new folder, point it at the same home folder, start it, update your apps and run a full re-index.',
  keyPoints: [
    { point: 'You can go directly from 10.3 to 11.3. There’s no zero-downtime route between major versions.' },
    { point: 'Since Jira 10, Atlassian supports only the manual upgrade: unpack the new version yourself.' },
    { point: 'Move to PostgreSQL 16 first, while on 10.3.7 or later. It’s the one version both releases support.' },
    { point: 'Atlassian ends Jira Data Center on 28 March 2029, when it becomes read-only. This upgrade buys time to plan.' },
    { point: 'Going back means restoring the database and home folder. Anything entered since the upgrade is lost.' },
  ],
  guideType: 'migrate',
  category: 'enterprise-apps',
  vendors: ['atlassian'],
  product: 'Jira Data Center',
  difficulty: 'advanced',
  timeMinutes: 180,
  costNote: 'Included in your Jira Data Center subscription',
  costGbp: 0,
  freeToTry: false,
  worksWith: 'Jira Software Data Center 10.3.7 or later to 11.3, one server, Linux, PostgreSQL (December 2026)',
  roles: [{ role: 'Jira system administrator' }, { role: 'sudo or root on the Jira server' }, { role: 'Superuser on the PostgreSQL server, to restore the database if you need to' }],
  prerequisites: [
    { item: 'Jira 10.3.7 or later, on one server. A cluster has extra steps, which Atlassian documents separately.' },
    { item: 'A test copy of Jira, to try the upgrade and time the re-index.' },
    { item: 'A current licence.' },
    { item: 'Free disk space for a second installation and a full backup.' },
  ],
  blastRadius: 'Everyone who uses Jira. It’s offline from the backup until the re-index finishes.',
  productionWarning: 'Run the whole upgrade on a test copy first. Apps that don’t support Jira 11 are the most likely thing to stop you.',
  sceneSlug: 'guide-jira-113',
  variables: [
    { key: 'oldDir', label: 'Current installation folder', default: '/opt/atlassian/jira', pattern: '^/[A-Za-z0-9/_.-]+$' },
    { key: 'newDir', label: 'Folder for the new installation', default: '/opt/atlassian/jira-11.3', pattern: '^/[A-Za-z0-9/_.-]+$', help: 'It must be a new, empty folder' },
    { key: 'homeDir', label: 'Jira home folder', default: '/var/atlassian/application-data/jira', pattern: '^/[A-Za-z0-9/_.-]+$', help: 'System info > File Paths shows it' },
    { key: 'version', label: 'Jira 11.3 version', default: '11.3.15', pattern: '^11\\.3\\.[0-9]+$', help: 'Use the newest 11.3 release, 11.3.15 or later' },
    { key: 'user', label: 'Linux account that runs Jira', default: 'jira', pattern: '^[a-z_][a-z0-9_-]*$' },
    { key: 'db', label: 'Jira database name', default: 'jiradb', pattern: '^[a-z_][a-z0-9_]*$' },
    { key: 'backupDir', label: 'Backup folder', default: '/backup/jira-before-11', pattern: '^/[A-Za-z0-9/_.-]+$' },
  ],
  steps: [
    {
      key: 'check',
      title: 'Check Jira and its apps',
      diagramFocus: ['old', 'apps'],
      why: 'Jira tells you which apps have a version for the release you’re moving to. An app without one has to be turned off, so find out before you book the downtime.',
      portal: {
        breadcrumb: [{ item: 'Administration' }, { item: 'Manage apps' }, { item: 'Jira update check' }],
        settings: [
          { setting: 'Troubleshooting and support tools', value: 'Under Administration > System. Fix anything the health check flags' },
          { setting: 'Jira update check', value: 'Choose the 11.3 version and note the result for each app' },
          { setting: 'File Paths', value: 'In System info. Note the home folder' },
        ],
      },
      watchOut: 'Choose 11.3.15 or later: Atlassian’s December 2026 security bulletin lists it as the fixed version. If you’re staying on 10.3 for a while, move to 10.3.29 or later now.',
      verify: { expected: 'A clean health check, and a list of your apps showing which to update, replace or turn off.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.prepare, S.bulletin],
    },
    {
      key: 'platform',
      title: 'Get PostgreSQL and Java ready',
      diagramFocus: ['old', 'db'],
      why: 'Jira 11.3 won’t support a database older than PostgreSQL 16, and runs only on Java 21. Jira 10.3.7 and later support both, so make these changes first and let Jira settle.',
      cli: { tool: 'other', code: '# on the Jira server\nsudo -iu {{user}} sh -c \'"$JAVA_HOME/bin/java" -version\'\n\n# on the database server\nsudo -u postgres psql -c "SHOW server_version"' },
      watchOut: 'If Jira came from the installer, it used its own Java, so install Java 21 and set JAVA_HOME for the {{user}} account. If PostgreSQL is older than 16, upgrade it to 16 as its own change, on another day. Jira 10.3 doesn’t support 17, and 11.3 already calls 16 deprecated, so plan the move to 17 for after this upgrade. On MySQL, the version both releases support is 8.4.',
      verify: { expected: 'PostgreSQL 16, Java 21 installed on the Jira server, and Jira 10.3 running normally.' },
      rollback: 'Go back to the previous Java or database version. Jira 10.3 supports those too.',
      sources: [S.platforms, S.platforms103],
    },
    {
      key: 'backup',
      title: 'Stop Jira and back up',
      diagramFocus: ['old', 'home', 'db', 'backup'],
      why: 'Jira 11.3 changes the database and home folder when it first starts. With Jira stopped, the backups all match the same moment.',
      cli: { tool: 'other', code: 'sudo -iu {{user}} {{oldDir}}/bin/stop-jira.sh\nsudo install -d -m 700 {{backupDir}}\nsudo tar -czf {{backupDir}}/home.tgz -C {{homeDir}} .\nsudo tar -czf {{backupDir}}/install.tgz -C {{oldDir}} .\n\n# on the database server, as root\nsudo install -d -m 700 {{backupDir}}\nsudo sh -c \'runuser -u postgres -- pg_dump -Fc {{db}} > {{backupDir}}/{{db}}.dump\'' },
      watchOut: 'If Jira runs as a system service, stop the service instead. Attachments can make the home folder very large, so check the space first. The backup holds the database password and all your issues: keep it private.',
      verify: { shell: 'bash', code: 'sudo tar -tzf {{backupDir}}/home.tgz | head\nsudo pg_restore --list {{backupDir}}/{{db}}.dump | head', expected: 'Both commands list contents, and dbconfig.xml is in the home backup.' },
      rollback: 'sudo -iu {{user}} {{oldDir}}/bin/start-jira.sh',
      sources: [S.prepare, S.dump],
    },
    {
      key: 'install',
      title: 'Unpack 11.3 beside the old version',
      diagramFocus: ['new', 'home'],
      why: 'A new folder keeps the 10.3 installation intact for going back. The new version uses the same home folder, which tells it where the database is.',
      cli: { tool: 'other', code: '# download the tar.gz from Atlassian’s Jira download page to /tmp first\nsudo install -d {{newDir}}\nsudo tar -xzf /tmp/atlassian-jira-software-{{version}}.tar.gz -C {{newDir}} --strip-components=1\nsudo sed -i \'s#^jira.home.*#jira.home = {{homeDir}}#\' {{newDir}}/atlassian-jira/WEB-INF/classes/jira-application.properties\n\n# see what you changed in the old version\nsudo diff {{oldDir}}/conf/server.xml {{newDir}}/conf/server.xml\nsudo diff {{oldDir}}/bin/setenv.sh {{newDir}}/bin/setenv.sh\n\nsudo chown -R {{user}} {{newDir}}\nsudo chmod -R u=rwx,go-rwx {{newDir}}' },
      watchOut: 'Copy your own changes across by hand, such as the port, proxy and memory settings. Don’t copy whole files over the new ones. Keep the settings in setenv.sh on one line. If you added certificates to Java’s trust store, import them into Java 21 as well. If JIRA_HOME is set somewhere, it wins over this file, so make sure it’s the same folder.',
      verify: { shell: 'bash', code: 'sudo grep "^jira.home" {{newDir}}/atlassian-jira/WEB-INF/classes/jira-application.properties', expected: 'jira.home = {{homeDir}}. If there’s no output, add that line to the file.' },
      rollback: 'Delete {{newDir}}. The old installation hasn’t been touched.',
      sources: [S.manual, S.install],
    },
    {
      key: 'start',
      title: 'Start 11.3 and update your apps',
      diagramFocus: ['new', 'db', 'apps'],
      why: 'On its first start, Jira upgrades its own database. Then you update the apps that needed Jira 11 first.',
      portal: {
        breadcrumb: [{ item: 'Administration' }, { item: 'Manage apps' }, { item: 'Manage apps' }],
        settings: [
          { setting: 'Compatible once both are updated', value: 'Update these apps now, then turn them on' },
          { setting: 'Jira Service Management', value: 'If you have it: Administration > Applications > Versions and licenses, and update it to the matching version' },
        ],
      },
      cli: { tool: 'other', code: 'sudo -iu {{user}} {{newDir}}/bin/start-jira.sh\nsudo tail -f {{homeDir}}/log/atlassian-jira.log' },
      watchOut: 'Don’t stop Jira while it’s upgrading the database. Change the service, if you use one, to start from {{newDir}}, and make sure the old version can’t start by itself: two versions must never use the same database.',
      verify: { expected: 'You can sign in, System info shows {{version}} and Java 21, and the log has no errors that repeat.' },
      rollback: 'Go to step 7. Don’t start 10.3 on the upgraded database.',
      sources: [S.manual],
    },
    {
      key: 'reindex',
      title: 'Rebuild the search index',
      diagramFocus: ['new'],
      why: 'Going from Jira 10 to 11 needs a full re-index. Until it’s done, searches, boards and filters can be wrong.',
      portal: {
        breadcrumb: [{ item: 'Administration' }, { item: 'System' }, { item: 'Indexing' }],
        settings: [{ setting: 'Full re-index', value: 'Start it, and wait for it to finish before you let people back in' }],
      },
      watchOut: 'It can take minutes or hours, depending on how many issues you have. Your test copy tells you which.',
      verify: { expected: 'The re-index finishes without errors. A board, a saved filter, a new issue, an attachment and an email notification all work.' },
      rollback: 'You can run it again safely. To leave 11.3, go to step 7.',
      sources: [S.path, S.manual],
    },
    {
      key: 'back',
      title: 'Know how to go back',
      diagramFocus: ['backup', 'old', 'db', 'home'],
      why: 'If something important doesn’t work, put back the database and home folder together, then start the old installation. Decide before you let people in, because their changes since the upgrade would be lost.',
      cli: { tool: 'other', code: '# only if you need to go back to 10.3\nsudo -iu {{user}} {{newDir}}/bin/stop-jira.sh\n\n# on the database server: replaces {{db}} with the backup\nsudo sh -c \'runuser -u postgres -- pg_restore --clean --create -d postgres < {{backupDir}}/{{db}}.dump\'\n\n# on the Jira server\nsudo mv {{homeDir}} {{homeDir}}-11-failed\nsudo install -d -o {{user}} -m 700 {{homeDir}}\nsudo tar -xzpf {{backupDir}}/home.tgz -C {{homeDir}}\nsudo -iu {{user}} {{oldDir}}/bin/start-jira.sh' },
      watchOut: 'The restore deletes the current {{db}} database and creates it again from the backup. Check you’re on the right server and that Jira is stopped.',
      verify: { expected: 'If you went back: System info shows 10.3 again, and the newest issue is from just before the backup.' },
      rollback: 'If you went back, the upgraded home folder is still in {{homeDir}}-11-failed. Start again from step 3 when you’re ready.',
      sources: [S.rollback, S.restore],
    },
  ],
  finalChecks: 'System info shows Jira {{version}} on Java 21, the health check is clean, every app you need is updated and on, the full re-index has finished, and boards, email and backups work.',
  teardown: 'After two weeks or so without problems, delete {{oldDir}} and move the backup to your normal backup storage. Then plan PostgreSQL 17.',
  related: {
    tools: ['sla-downtime-calculator', 'systemd-unit-generator', 'backup-retention-calculator'],
    walkthroughs: ['change-advisory-board'],
    articles: ['it-end-of-support-dates'],
    cheatSheets: [],
    guides: ['confluence-9-2-to-10-2-upgrade', 'postgresql-major-upgrade-ubuntu', 'jira-service-management-it-service-space'],
  },
  nextSteps: [
    { label: 'Upgrade Confluence 9.2 LTS to 10.2 LTS', href: '/guides/confluence-9-2-to-10-2-upgrade' },
    { label: 'Upgrade PostgreSQL to a new major version', href: '/guides/postgresql-major-upgrade-ubuntu' },
  ],
  faqs: [
    { question: 'When does Jira 10.3 LTS support end?', answer: 'On 31 March 2027. Atlassian moved it from 5 December 2026, and some of its pages still show the old date. Jira 11.3 LTS is supported until 31 March 2028.' },
    { question: 'Should I go to Jira 12 instead?', answer: 'Not yet, for most teams. Jira 12.0 came out on 9 December 2026 and is another major version, so your apps need to support it. 11.3 is a long-term support release that Atlassian keeps fixing until 31 March 2028.' },
    { question: 'Is it worth upgrading if Data Center is ending?', answer: 'Yes, if you’ll still be on it after 31 March 2027, because 10.3 gets no security fixes after that. Atlassian ends Jira Data Center on 28 March 2029, when it becomes read-only, so use the time to plan your move to Jira Cloud or another product.' },
    { question: 'I used the Jira installer. Can I use it again?', answer: 'Not for this. Since Jira 10, Atlassian supports only the manual method: back up your changed files, unpack the new version and add your changes to it.' },
    { question: 'Can I upgrade from Jira 9.12?', answer: 'Atlassian allows a direct upgrade from 9.12 to 11.3, though its recommended path goes through 10.3 LTS. Check the database and Java versions for each stop.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 22 Dec 2026 by build chat 2 (C2 proposal round 3, batch H) under the label-to-source check. pg_dump and pg_restore were run on PostgreSQL 16; Jira itself wasn’t, because atlassian.com can’t be reached from here. Atlassian’s 11.3 release notes still show 3 December 2027 and 5 December 2026 for support; its later community post gives 31 March 2028 and 31 March 2027, which we use. The upgrade pages are the 11.2 edition, the newest we could open. Ours, not Atlassian’s: the folder names, running the scripts with sudo -iu, the tar, pg_dump and pg_restore commands (Atlassian says to use native database tools), the diff lines, not letting two versions share a database, doing the PostgreSQL upgrade on another day, the acceptance checks and the teardown timing.',
}
