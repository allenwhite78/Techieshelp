/**
 * Upgrade guide (C2 proposal round 3, batch H): Confluence Data Center 9.2 LTS to 10.2 LTS on Linux, one server, PostgreSQL.
 * Brings the /end-of-support/confluence page. Label-to-source checked (npm run guides:labels).
 * Sources checked 22 Dec 2026:
 * - Atlassian, Upgrading Confluence manually (10.2 edition): checks, backups, new folder, confluence-init.properties, JDBC
 *   driver, customisations, Synchrony, and what to do if it fails.
 * - Atlassian, Supported platforms for 9.2 (Java 17 and 21; PostgreSQL 15 and 16; MySQL 8.4) and 10.2 (Java 21; PostgreSQL
 *   16, deprecated, and 17; MySQL 8.4).
 * - Atlassian, 10.2 LTS change log and Confluence 10.0 upgrade notes: breaking changes, downtime, Spring and Jakarta.
 * - Atlassian, Installing Confluence on Linux from archive file: dedicated user, ownership, start script.
 * - Atlassian Community, support dates: 9.2 LTS to 31 March 2027, 10.2 LTS to 31 March 2028.
 * - Atlassian, Data Center end of life: 28 March 2029, then read-only.
 * pg_dump and pg_restore run on PostgreSQL 16. Confluence itself not run (atlassian.com can’t be reached from here).
 */
import type { GuideSeed } from '.'

const S = {
  manual: { title: 'Upgrading Confluence manually, 10.2 (Atlassian)', url: 'https://confluence.atlassian.com/conf102/upgrading-confluence-manually-1875249692.html' },
  platforms: { title: 'Supported platforms, Confluence 10.2 (Atlassian)', url: 'https://confluence.atlassian.com/conf102/supported-platforms-1875249703.html' },
  platforms92: { title: 'Supported platforms, Confluence 9.2 (Atlassian)', url: 'https://confluence.atlassian.com/conf92/supported-platforms-1477577494.html' },
  changes: { title: 'Confluence 10.2 Long Term Support release change log (Atlassian)', url: 'https://confluence.atlassian.com/doc/confluence-10-2-long-term-support-release-change-log-1688928406.html' },
  notes10: { title: 'Confluence 10.0 upgrade notes (Atlassian)', url: 'https://confluence.atlassian.com/doc/confluence-10-0-upgrade-notes-1612579096.html' },
  install: { title: 'Installing Confluence on Linux from archive file (Atlassian)', url: 'https://confluence.atlassian.com/spaces/CONF100/pages/1627458339/Installing+Confluence+on+Linux+from+Archive+File' },
  bulletin: { title: 'Security Bulletin, 9 December 2026 (Atlassian)', url: 'https://confluence.atlassian.com/security/security-bulletin-december-9-2026-1904017739.html' },
  dates: { title: 'Data Center long-term support dates (Atlassian Community)', url: 'https://community.atlassian.com/forums/discussion/3318663' },
  dcEol: { title: 'Data Center end of life (Atlassian)', url: 'https://www.atlassian.com/licensing/data-center-end-of-life' },
  dump: { title: 'pg_dump (PostgreSQL documentation)', url: 'https://www.postgresql.org/docs/current/app-pgdump.html' },
  restore: { title: 'pg_restore (PostgreSQL documentation)', url: 'https://www.postgresql.org/docs/current/app-pgrestore.html' },
}

export const confluence92To102Upgrade: GuideSeed = {
  slug: 'confluence-9-2-to-10-2-upgrade',
  title: 'Upgrade Confluence Data Center 9.2 LTS to 10.2 LTS on Linux',
  summary: 'Move a single-server Confluence Data Center from 9.2 LTS to 10.2 LTS: check your apps and theme, get the database and Java ready, back up, install the new version beside the old one, then check that people can edit pages together.',
  outcome: 'By the end Confluence runs 10.2 LTS on Java 21 and a supported database, with your apps and shared editing working, and you have a tested way back to 9.2 if you need it.',
  inShort: 'Confluence Data Center 9.2 LTS is supported until 31 March 2027, and 10.2 LTS until 31 March 2028. You can upgrade straight from one to the other, with Confluence offline. Version 10 needs Java 21, PostgreSQL 16 or 17, and new versions of most apps, so check those first. Then stop Confluence and back up its database and folders. Unpack 10.2 into a new folder, point it at the same home folder and start it. Never start the old version on an upgraded database.',
  keyPoints: [
    { point: 'You can go directly from 9.2 to 10.2, but Confluence has to be offline.' },
    { point: 'Apps are the biggest risk. Version 10 changes the libraries underneath them, so check every app has a version for it.' },
    { point: 'Be on PostgreSQL 16 first. It’s the one version that both 9.2 and 10.2 support.' },
    { point: 'If the upgrade fails, restore the backups before you try again. Don’t just run it a second time.' },
    { point: 'Atlassian ends Confluence Data Center on 28 March 2029, when it becomes read-only.' },
  ],
  guideType: 'migrate',
  category: 'enterprise-apps',
  vendors: ['atlassian'],
  product: 'Confluence Data Center',
  difficulty: 'advanced',
  timeMinutes: 150,
  costNote: 'Included in your Confluence Data Center subscription',
  costGbp: 0,
  freeToTry: false,
  worksWith: 'Confluence Data Center 9.2 to 10.2, one server, Linux, PostgreSQL (December 2026)',
  roles: [{ role: 'Confluence system administrator' }, { role: 'sudo or root on the Confluence server' }, { role: 'Superuser on the PostgreSQL server, to restore the database if you need to' }],
  prerequisites: [
    { item: 'Confluence 9.2 on one server. A cluster has extra steps, which Atlassian documents separately.' },
    { item: 'A licence whose software maintenance hasn’t expired.' },
    { item: 'A staging copy of Confluence to try the upgrade on.' },
    { item: 'Free disk space for a second installation and a full backup.' },
  ],
  blastRadius: 'Everyone who reads or edits Confluence. It’s offline from the backup until your checks are done.',
  productionWarning: 'Run the whole upgrade on the staging copy first, with your real apps, theme and proxy.',
  sceneSlug: 'guide-confluence-102',
  variables: [
    { key: 'oldDir', label: 'Current installation folder', default: '/opt/atlassian/confluence', pattern: '^/[A-Za-z0-9/_.-]+$' },
    { key: 'newDir', label: 'Folder for the new installation', default: '/opt/atlassian/confluence-10.2', pattern: '^/[A-Za-z0-9/_.-]+$', help: 'It must be a new, empty folder' },
    { key: 'homeDir', label: 'Confluence home folder', default: '/var/atlassian/application-data/confluence', pattern: '^/[A-Za-z0-9/_.-]+$', help: 'Step 3 shows how to find it' },
    { key: 'version', label: 'Confluence 10.2 version', default: '10.2.23', pattern: '^10\\.2\\.[0-9]+$', help: 'Use the newest 10.2 release, 10.2.23 or later' },
    { key: 'user', label: 'Linux account that runs Confluence', default: 'confluence', pattern: '^[a-z_][a-z0-9_-]*$' },
    { key: 'db', label: 'Confluence database name', default: 'confluence', pattern: '^[a-z_][a-z0-9_]*$' },
    { key: 'backupDir', label: 'Backup folder', default: '/backup/confluence-before-10', pattern: '^/[A-Za-z0-9/_.-]+$' },
  ],
  steps: [
    {
      key: 'check',
      title: 'Check Confluence and its apps',
      diagramFocus: ['old', 'apps'],
      why: 'Version 10 moves to newer Spring and Jakarta libraries, so apps written for version 9 may not load. It also removes some old features. Confluence can check most of this for you.',
      portal: {
        breadcrumb: [{ item: 'Administration' }, { item: 'General Configuration' }, { item: 'Plan your upgrade' }],
        settings: [
          { setting: 'Plan your upgrade', value: 'Choose the 10.2 version and run the pre-upgrade checks' },
          { setting: 'Troubleshooting and support tools', value: 'Fix anything the health check flags' },
          { setting: 'License Details', value: 'Check that software maintenance is current' },
          { setting: 'Manage apps > Confluence Update Check', value: 'Choose the 10.2 version and note the result for each app' },
        ],
      },
      watchOut: 'Look for three things version 10 removes: the Original theme, Trusted apps (move those links to OAuth), and LESS files in your own themes. Choose 10.2.23 or later, which Atlassian’s December 2026 security bulletin lists as fixed.',
      verify: { expected: 'The checks pass, and you know which apps to update, replace or turn off.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.manual, S.notes10, S.bulletin],
    },
    {
      key: 'platform',
      title: 'Get PostgreSQL and Java ready',
      diagramFocus: ['old', 'db'],
      why: 'Confluence 10.2 needs PostgreSQL 16 or 17 and runs only on Java 21. Version 9.2 supports PostgreSQL 16 and Java 21 too, so make these changes first and let Confluence settle.',
      cli: { tool: 'other', code: '# on the Confluence server\nsudo -iu {{user}} sh -c \'"$JAVA_HOME/bin/java" -version\'\n\n# on the database server\nsudo -u postgres psql -c "SHOW server_version"\nsudo -u postgres psql -d {{db}} -c "SHOW server_encoding"' },
      watchOut: 'If Confluence came from the installer, it used its own Java, so install Java 21 and set JAVA_HOME for the {{user}} account. If PostgreSQL is older than 16, upgrade it to 16 as its own change, on another day. Version 9.2 doesn’t support 17, so leave that until after this upgrade. On MySQL, be on 8.4.',
      verify: { expected: 'Java 21, PostgreSQL 16, the encoding UTF8, and Confluence 9.2 running normally.' },
      rollback: 'Go back to the previous Java or database version, if Confluence 9.2 supports it.',
      sources: [S.platforms, S.platforms92, S.manual],
    },
    {
      key: 'backup',
      title: 'Stop Confluence and back up',
      diagramFocus: ['old', 'home', 'db', 'backup'],
      why: 'Confluence 10.2 changes the database and home folder when it first starts. With Confluence stopped, the backups all match the same moment.',
      cli: { tool: 'other', code: '# shows the home folder\nsudo grep "^confluence.home" {{oldDir}}/confluence/WEB-INF/classes/confluence-init.properties\n\nsudo -iu {{user}} {{oldDir}}/bin/stop-confluence.sh\nsudo install -d -m 700 {{backupDir}}\nsudo tar -czf {{backupDir}}/home.tgz -C {{homeDir}} .\nsudo tar -czf {{backupDir}}/install.tgz -C {{oldDir}} .\n\n# on the database server\nsudo install -d -m 700 {{backupDir}}\nsudo sh -c \'runuser -u postgres -- pg_dump -Fc {{db}} > {{backupDir}}/{{db}}.dump\'' },
      watchOut: 'If Confluence runs as a system service, stop the service instead. If attachments are kept outside the home folder, back those up as well. The backup holds the database password and all your pages: keep it private.',
      verify: { shell: 'bash', code: 'sudo tar -tzf {{backupDir}}/home.tgz | head\nsudo pg_restore --list {{backupDir}}/{{db}}.dump | head', expected: 'Both commands list contents, and confluence.cfg.xml is in the home backup.' },
      rollback: 'sudo -iu {{user}} {{oldDir}}/bin/start-confluence.sh',
      sources: [S.manual, S.dump],
    },
    {
      key: 'install',
      title: 'Unpack 10.2 beside the old version',
      diagramFocus: ['new', 'home'],
      why: 'A new folder keeps the 9.2 installation intact for going back. The new version uses the same home folder, which tells it where the database is.',
      cli: { tool: 'other', code: '# download the tar.gz from Atlassian’s Confluence download page to /tmp first\nsudo install -d {{newDir}}\nsudo tar -xzf /tmp/atlassian-confluence-{{version}}.tar.gz -C {{newDir}} --strip-components=1\necho \'confluence.home={{homeDir}}\' | sudo tee -a {{newDir}}/confluence/WEB-INF/classes/confluence-init.properties\n\n# see what you changed in the old version\nsudo diff {{oldDir}}/conf/server.xml {{newDir}}/conf/server.xml\nsudo diff {{oldDir}}/bin/setenv.sh {{newDir}}/bin/setenv.sh\n\nsudo chown -R {{user}} {{newDir}}\nsudo chmod -R u=rwx,go-rwx {{newDir}}' },
      watchOut: 'Add your own port, proxy and memory settings to the new files by hand. Don’t copy the old server.xml over: version 10 uses Tomcat 10.1, and settings that mention javax.servlet no longer work. For MySQL or Oracle, copy the database driver into confluence/WEB-INF/lib.',
      verify: { shell: 'bash', code: 'sudo grep "^confluence.home" {{newDir}}/confluence/WEB-INF/classes/confluence-init.properties', expected: 'One line, with your existing home folder.' },
      rollback: 'Delete {{newDir}}. The old installation hasn’t been touched.',
      sources: [S.manual, S.install, S.notes10],
    },
    {
      key: 'start',
      title: 'Start 10.2 and update your apps',
      diagramFocus: ['new', 'db', 'apps'],
      why: 'On its first start, Confluence upgrades its own database. Then you update the apps that needed version 10 first.',
      cli: { tool: 'other', code: 'sudo -iu {{user}} {{newDir}}/bin/start-confluence.sh\nsudo tail -f {{homeDir}}/logs/atlassian-confluence.log' },
      watchOut: 'If you see the setup wizard, stop: Confluence hasn’t found your home folder, so check the setting in step 4. Don’t stop Confluence while it’s upgrading the database. If the upgrade fails, go to step 7 and restore the backups before you try again. If you use a service, change it to start from {{newDir}}.',
      verify: { expected: 'You can sign in, System Information shows {{version}} and Java 21, and the apps you need are updated and on.' },
      rollback: 'Go to step 7. Don’t start 9.2 on the upgraded database.',
      sources: [S.manual],
    },
    {
      key: 'verify',
      title: 'Check pages, search and shared editing',
      diagramFocus: ['new', 'users'],
      why: 'Synchrony, the part that lets people edit a page together, runs as its own process on port 8091. It’s the piece most likely to break behind a proxy, so test through your normal web address.',
      portal: {
        breadcrumb: [{ item: 'Administration' }, { item: 'General Configuration' }, { item: 'Collaborative editing' }],
        settings: [{ setting: 'Synchrony status', value: 'Running' }],
      },
      watchOut: 'If Synchrony isn’t running, check that nothing else uses port 8091 and that the proxy settings in server.xml are right.',
      verify: { expected: 'Two people can edit the same page at once. Search, attachments, a PDF export, email and your most-used macros all work.' },
      rollback: 'Go to step 7 if something you can’t do without is broken.',
      sources: [S.manual],
    },
    {
      key: 'back',
      title: 'Know how to go back',
      diagramFocus: ['backup', 'old', 'db', 'home'],
      why: 'Put back the database and home folder together, then start the old installation. Decide before you let people in, because their changes since the upgrade would be lost.',
      cli: { tool: 'other', code: '# only if you need to go back to 9.2\nsudo -iu {{user}} {{newDir}}/bin/stop-confluence.sh\n\n# on the database server: replaces {{db}} with the backup\nsudo sh -c \'runuser -u postgres -- pg_restore --clean --create -d postgres < {{backupDir}}/{{db}}.dump\'\n\n# on the Confluence server\nsudo mv {{homeDir}} {{homeDir}}-10-failed\nsudo install -d -o {{user}} -m 700 {{homeDir}}\nsudo tar -xzpf {{backupDir}}/home.tgz -C {{homeDir}}\nsudo -iu {{user}} {{oldDir}}/bin/start-confluence.sh' },
      watchOut: 'The restore deletes the current {{db}} database and creates it again from the backup. Check you’re on the right server and that Confluence is stopped.',
      verify: { expected: 'If you went back: System Information shows 9.2 again, and the newest page change is from just before the backup.' },
      rollback: 'If you went back, the upgraded home folder is still in {{homeDir}}-10-failed. Start again from step 3 when you’re ready.',
      sources: [S.manual, S.restore],
    },
  ],
  finalChecks: 'System Information shows Confluence {{version}} on Java 21, Synchrony is running, every app you need is updated and on, and people can sign in, search and edit pages through the normal web address.',
  teardown: 'After two weeks or so without problems, delete {{oldDir}} and move the backup to your normal backup storage. Then plan PostgreSQL 17.',
  related: {
    tools: ['sla-downtime-calculator', 'systemd-unit-generator', 'backup-retention-calculator'],
    walkthroughs: ['change-advisory-board'],
    articles: ['it-end-of-support-dates'],
    cheatSheets: [],
    guides: ['jira-10-3-to-11-3-upgrade', 'postgresql-major-upgrade-ubuntu', 'atlassian-cloud-sso-entra-id'],
  },
  nextSteps: [
    { label: 'Upgrade Jira 10.3 LTS to 11.3 LTS', href: '/guides/jira-10-3-to-11-3-upgrade' },
    { label: 'Upgrade PostgreSQL to a new major version', href: '/guides/postgresql-major-upgrade-ubuntu' },
  ],
  faqs: [
    { question: 'When does Confluence 9.2 LTS support end?', answer: 'On 31 March 2027. Atlassian moved it from 10 December 2026, so some pages still show the old date. Confluence 10.2 LTS is supported until 31 March 2028.' },
    { question: 'Should I go to Confluence 11 instead?', answer: 'Get to 10.2 first. It’s a long-term support release, and from 10.2.13 you can go straight to 11 later. Check your apps again before that, because it’s another major version.' },
    { question: 'Is it worth upgrading if Data Center is ending?', answer: 'Yes, if you’ll still be on it after 31 March 2027, because 9.2 gets no security fixes after that. Atlassian ends Confluence Data Center on 28 March 2029, when it becomes read-only, so use the time to plan your move to Confluence Cloud or another product.' },
    { question: 'Which should I upgrade first, Jira or Confluence?', answer: 'You can do them on different days, and one at a time is safer. Afterwards, check the application link between them and a page that shows Jira issues.' },
    { question: 'Can I keep Confluence readable during the upgrade?', answer: 'Yes, but it takes a second copy. Atlassian describes using read-only mode on one while you upgrade the other.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 22 Dec 2026 by build chat 2 (C2 proposal round 3, batch H) under the label-to-source check. pg_dump and pg_restore were run on PostgreSQL 16; Confluence itself wasn’t, because atlassian.com can’t be reached from here. The proposal had one guide for Jira and Confluence; they’re separate because the steps differ. Ours, not Atlassian’s: the folder names, running the scripts with sudo -iu, the tar, pg_dump and pg_restore commands, the diff lines, the log path, doing the PostgreSQL upgrade on another day, the Jira and Confluence order answer, the acceptance checks beyond Synchrony, and the teardown timing.',
}
