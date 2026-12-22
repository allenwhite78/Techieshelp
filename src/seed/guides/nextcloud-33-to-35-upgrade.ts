/**
 * Upgrade guide (C2 proposal round 3, batch I): Nextcloud 33 to 35, one major version at a time, archive installation.
 * Brings the /end-of-support/nextcloud page. Label-to-source checked (npm run guides:labels).
 * Sources checked 22 Dec 2026 (Nextcloud 35 administration manual):
 * - How to upgrade: no skipping, latest point release first, cron.php between majors, third-party apps off, no downgrade.
 * - Upgrade via built-in updater: updater.phar, --no-interaction, what it backs up (not the data or database), updater.log.
 * - Upgrade manually; Backup; Restoring backup (data-fingerprint); System requirements for 35; Upgrade to 33 and to 35 notes.
 * - Maintenance and release schedule: about one year of support for each major version.
 * Run here on PostgreSQL 16 with PHP 8.3.6: 33.0.12 to 34.0.6 to 35.0.4 by hand, 34 to 35 with updater.phar, 33 straight to
 * 35 (refused), the restore back to 33, and the leftover download that stops a second updater run.
 */
import type { GuideSeed } from '.'

const M = 'https://docs.nextcloud.com/server/stable/admin_manual'
const S = {
  upgrade: { title: 'How to upgrade (Nextcloud administration manual)', url: `${M}/maintenance/upgrade.html` },
  updater: { title: 'Upgrade via built-in updater (Nextcloud administration manual)', url: `${M}/maintenance/update.html` },
  manual: { title: 'Upgrade manually (Nextcloud administration manual)', url: `${M}/maintenance/manual_upgrade.html` },
  backup: { title: 'Backup (Nextcloud administration manual)', url: `${M}/maintenance/backup.html` },
  restore: { title: 'Restoring backup (Nextcloud administration manual)', url: 'https://docs.nextcloud.com/server/latest/admin_manual/maintenance/restore.html' },
  req: { title: 'System requirements (Nextcloud administration manual)', url: `${M}/installation/system_requirements.html` },
  to35: { title: 'Upgrade to Nextcloud 35 (Nextcloud administration manual)', url: `${M}/release_notes/upgrade_to_35.html` },
  schedule: { title: 'Maintenance and release schedule (Nextcloud administration manual)', url: `${M}/release_schedule.html` },
}

export const nextcloud33To35Upgrade: GuideSeed = {
  slug: 'nextcloud-33-to-35-upgrade',
  title: 'Upgrade Nextcloud 33 to 35, one version at a time',
  summary: 'Move a self-hosted Nextcloud off version 33 before its fixes stop in February 2027: check PHP and the database, turn off third-party apps, back up, then use Nextcloud’s own updater to go to 34 and then 35, with a tested way back.',
  outcome: 'By the end your server runs the newest Nextcloud 35 with everyone’s files in place and your apps back on, and you have a backup you know how to restore.',
  inShort: 'Nextcloud 33 stops getting fixes in February 2027. You can’t skip a version, so go to the newest 33, then 34, then 35. Before you start, check that you have PHP 8.3 or later and a supported database, because 35 drops MySQL 8.0 and MariaDB 10.6. Turn off third-party apps, turn on maintenance mode, and back up the program folder, the data folder and the database. Run updater.phar once for each version, and run the background jobs in between. There’s no downgrade: going back means restoring the backup.',
  keyPoints: [
    { point: 'You can’t skip a major version. Nextcloud stops the upgrade if you try.' },
    { point: 'Each major version is supported for about a year, so plan to do this every year.' },
    { point: 'Version 35 needs PHP 8.3, and MariaDB 10.11, MySQL 8.4 or PostgreSQL 14, or later.' },
    { point: 'Nextcloud’s updater backs up its own program files only. Your files and database are up to you.' },
    { point: 'Downgrading isn’t supported. Your backup is the only way back.' },
  ],
  guideType: 'migrate',
  category: 'linux',
  vendors: ['nextcloud'],
  product: 'Nextcloud Server',
  difficulty: 'intermediate',
  timeMinutes: 90,
  costNote: 'Free (open source)',
  costGbp: 0,
  freeToTry: true,
  worksWith: 'Nextcloud 33 installed from the archive on Debian or Ubuntu, with PostgreSQL or MariaDB (December 2026). Not Docker, All-in-One or Snap, which update in their own way',
  roles: [{ role: 'sudo on the Nextcloud server' }, { role: 'A Nextcloud administrator account' }, { role: 'The database password, which is in config.php' }],
  prerequisites: [
    { item: 'Nextcloud 33 in {{dir}}, run by the www-data account.' },
    { item: 'Free disk space for a full copy of your files, on another disk or server if you can.' },
    { item: 'About 2 GB free in the data folder for the updater’s own copies and downloads.' },
  ],
  blastRadius: 'Everyone who uses this Nextcloud. They’re locked out during the backup and each upgrade. Files on their own devices stay there.',
  productionWarning: 'A small server takes minutes, but a large one can take hours, mostly for the backup. Restore your backup to a test machine and upgrade that first if people depend on this server.',
  sceneSlug: 'guide-nextcloud-35',
  variables: [
    { key: 'dir', label: 'Nextcloud folder', default: '/var/www/nextcloud', pattern: '^/[A-Za-z0-9/_.-]+$' },
    { key: 'dataDir', label: 'Data folder', default: '/var/nextcloud-data', pattern: '^/[A-Za-z0-9/_.-]+$', help: 'datadirectory in config.php' },
    { key: 'backupDir', label: 'Backup folder', default: '/backup/nextcloud-33', pattern: '^/[A-Za-z0-9/_.-]+$' },
    { key: 'db', label: 'Database name', default: 'nextcloud', pattern: '^[A-Za-z_][A-Za-z0-9_]*$', help: 'dbname in config.php' },
    { key: 'dbUser', label: 'Database user', default: 'nextcloud', pattern: '^[A-Za-z_][A-Za-z0-9_]*$', help: 'dbuser in config.php' },
  ],
  steps: [
    {
      key: 'check',
      title: 'Check your versions against Nextcloud 35',
      diagramFocus: ['v33'],
      why: 'Version 35 drops some older systems. If yours is one of them, upgrade PHP or the database first, while you’re still on 33.',
      portal: {
        settings: [
          { setting: 'PHP', value: '8.3, 8.4 or 8.5' },
          { setting: 'PostgreSQL', value: '14 to 18' },
          { setting: 'MariaDB', value: '10.11, 11.4, 11.8 or 12.3' },
          { setting: 'MySQL', value: '8.4 or 9.7. Version 9 has an extra step in Nextcloud’s notes for 35' },
          { setting: 'Operating system', value: 'Ubuntu 24.04 or 26.04, or Debian 13' },
        ],
      },
      cli: { tool: 'other', code: "cd {{dir}}\nsudo -E -u www-data php occ status\nphp -v | head -1\nsudo grep -E \"'(datadirectory|dbtype|dbname|dbuser|dbhost)'\" config/config.php\n\n# PostgreSQL:\npsql --version\n# MariaDB or MySQL:\n# mysql --version" },
      watchOut: 'The PHP your website uses can be a different version from the one in the terminal. In Nextcloud, Administration settings > System shows the website’s one.',
      verify: { expected: 'versionstring starts with 33, needsDbUpgrade is false, and everything meets the list above.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.req, S.to35],
    },
    {
      key: 'apps',
      title: 'Turn off third-party apps',
      diagramFocus: ['v33', 'apps'],
      why: 'An app that doesn’t support the new version can break the upgrade. Nextcloud says to turn off every app it didn’t make, then turn them back on afterwards.',
      cli: { tool: 'other', code: 'cd {{dir}}\nsudo -E -u www-data php occ app:list --shipped=false --enabled\n\n# for each app from someone other than Nextcloud:\nsudo -E -u www-data php occ app:disable APP-NAME' },
      watchOut: 'The list also shows apps that Nextcloud makes but doesn’t include, such as Calendar and Contacts. Those can stay on. Look up each app you depend on at apps.nextcloud.com, and wait if it doesn’t support 35 yet. Keep the list: you need it later.',
      verify: { expected: 'You have a list of the apps you turned off, and each one you need supports version 35.' },
      rollback: 'sudo -E -u www-data php occ app:enable APP-NAME',
      sources: [S.upgrade],
    },
    {
      key: 'backup',
      title: 'Back up the folders and the database',
      diagramFocus: ['v33', 'backup'],
      why: 'The files and the database have to match, so maintenance mode stops people changing anything while you copy them.',
      cli: { tool: 'other', code: "cd {{dir}}\nsudo -E -u www-data php occ maintenance:mode --on\n\nsudo install -d -m 700 {{backupDir}}\nsudo rsync -Aax {{dir}}/ {{backupDir}}/nextcloud/\n# leave this line out if the data folder is inside the Nextcloud folder:\nsudo rsync -Aax {{dataDir}}/ {{backupDir}}/data/\n\n# PostgreSQL:\nsudo pg_dump -h localhost -U {{dbUser}} -W {{db}} -f {{backupDir}}/db.sql\n# MariaDB:\n# sudo sh -c 'mariadb-dump --single-transaction --default-character-set=utf8mb4 -h localhost -u {{dbUser}} -p {{db}} > {{backupDir}}/db.sql'\n\nsudo -E -u www-data php occ maintenance:mode --off" },
      watchOut: 'The backup holds everyone’s files and the database password, so keep it private. Copy it to another machine too. If people keep working after this, take it again just before you upgrade.',
      verify: { shell: 'bash', code: 'sudo grep -i "dump complete" {{backupDir}}/db.sql\nsudo du -sh {{backupDir}}\nsudo ls {{backupDir}}/nextcloud/config/config.php', expected: 'grep finds a “dump complete” line, the size looks right, and config.php is there.' },
      rollback: 'sudo -E -u www-data php occ maintenance:mode --off lets people back in.',
      sources: [S.backup],
    },
    {
      key: 'to34',
      title: 'Update to the newest 33, then to 34',
      diagramFocus: ['v33', 'v34'],
      why: 'Nextcloud’s updater downloads the next version, swaps the program files, then upgrades the database. Each run goes one step: first the newest 33, then 34.',
      cli: { tool: 'other', code: '# run it until occ status shows 34\ncd {{dir}}\nsudo -E -u www-data php updater/updater.phar\nsudo -E -u www-data php occ status\n\n# on 34: background jobs, then any missing database parts\nfor i in 1 2 3; do sudo -E -u www-data php -f cron.php; done\nsudo -E -u www-data php occ db:add-missing-columns\nsudo -E -u www-data php occ db:add-missing-indices\nsudo -E -u www-data php occ db:add-missing-primary-keys' },
      watchOut: 'Answer Y to run occ upgrade, and N to keeping maintenance mode on. If a step fails, fix the cause and run the updater again: it carries on from there. If it says there are “more files than the downloaded archive”, delete the old nextcloud files from the downloads folder in updater-… inside your data folder. New versions are offered to some servers later than others, so 34 may take a while to appear.',
      verify: { shell: 'bash', code: 'cd {{dir}} && sudo -E -u www-data php occ status', expected: 'versionstring is 34.0 with the newest patch, maintenance is false, and needsDbUpgrade is false.' },
      rollback: 'Follow step 7. You can’t downgrade in place.',
      sources: [S.updater, S.upgrade, S.schedule],
    },
    {
      key: 'to35',
      title: 'Update to 35 the same way',
      diagramFocus: ['v34', 'v35'],
      why: 'Some changes from 34 finish in background jobs, which is why you ran cron.php first. Now repeat the same step for 35.',
      cli: { tool: 'other', code: 'cd {{dir}}\nsudo -E -u www-data php updater/updater.phar\nsudo -E -u www-data php occ status\n\nfor i in 1 2 3; do sudo -E -u www-data php -f cron.php; done\nsudo -E -u www-data php occ db:add-missing-columns\nsudo -E -u www-data php occ db:add-missing-indices\nsudo -E -u www-data php occ db:add-missing-primary-keys' },
      watchOut: 'If the updater doesn’t offer 35, check PHP and the database again: Nextcloud holds back a version that your server can’t run. updater.log in your data folder has the details of anything that failed.',
      verify: { shell: 'bash', code: 'cd {{dir}} && sudo -E -u www-data php occ status && sudo -E -u www-data php occ setupchecks', expected: 'versionstring is 35.0 with the newest patch, maintenance is false, and setupchecks shows no errors.' },
      rollback: 'Follow step 7.',
      sources: [S.updater, S.upgrade],
    },
    {
      key: 'finish',
      title: 'Turn apps back on and check',
      diagramFocus: ['v35', 'apps'],
      why: 'Turn on one app at a time, so you know which one is to blame if something breaks.',
      cli: { tool: 'other', code: 'cd {{dir}}\nsudo -E -u www-data php occ app:update --all\nsudo -E -u www-data php occ app:enable APP-NAME\n\n# the updater keeps a full copy of the old program files each time\nsudo du -sh {{dataDir}}/updater-*/backups/*' },
      watchOut: 'Test with a normal account, not only the administrator’s. The updater’s copies took about 800 MB each in our test. Delete them once you’re happy.',
      verify: { expected: 'You can open, upload and share a file, a phone or desktop app syncs, and Administration settings > Overview has no red warnings.' },
      rollback: 'occ app:disable turns off an app that causes trouble. For anything worse, follow step 7.',
      sources: [S.upgrade, S.updater],
    },
    {
      key: 'back',
      title: 'Know how to go back to 33',
      diagramFocus: ['backup', 'v33'],
      why: 'The program files, data and database all have to come from the same backup. Anything people changed since then is lost from the server, but may still be on their devices.',
      cli: { tool: 'other', code: "# only if you need to go back\ncd {{dir}}\nsudo -E -u www-data php occ maintenance:mode --on\ncd /\nsudo mv {{dir}} {{dir}}-failed\nsudo rsync -Aax {{backupDir}}/nextcloud/ {{dir}}/\n# leave this line out if the data folder is inside the Nextcloud folder:\nsudo rsync -Aax --delete {{backupDir}}/data/ {{dataDir}}/\n\n# PostgreSQL: replace the database with the backup\nsudo -u postgres dropdb {{db}}\nsudo -u postgres createdb -O {{dbUser}} {{db}}\nsudo psql -h localhost -U {{dbUser}} -W -d {{db}} -v ON_ERROR_STOP=1 -f {{backupDir}}/db.sql\n\ncd {{dir}}\nsudo -E -u www-data php occ maintenance:mode --off\nsudo -E -u www-data php occ maintenance:data-fingerprint" },
      watchOut: 'dropdb and rsync --delete remove what’s there now, so check the names twice. For MariaDB, drop and create the database, then load db.sql with mariadb, as Nextcloud’s restore page shows. data-fingerprint tells people’s apps that the server went back in time, so they offer their newer files instead of deleting them. Expect some conflict messages.',
      verify: { shell: 'bash', code: 'cd {{dir}} && sudo -E -u www-data php occ status', expected: 'If you went back: versionstring is 33.0 again, and files from before the backup open.' },
      rollback: 'Start again from step 3 when you’re ready. The failed version is still in {{dir}}-failed.',
      sources: [S.restore, S.upgrade],
    },
  ],
  finalChecks: 'occ status shows 35.0 with maintenance and needsDbUpgrade both false, setupchecks has no errors, your apps are back on, people can sign in, share and sync, and background jobs still run.',
  teardown: 'After two weeks or so without problems, delete the updater’s backups folder and any -failed folder. Keep your own backup as long as you normally would.',
  related: {
    tools: ['cron-task-generator', 'backup-retention-calculator', 'reverse-proxy-generator'],
    walkthroughs: ['change-advisory-board'],
    articles: ['it-end-of-support-dates'],
    cheatSheets: [],
    guides: ['php-82-to-84-debian', 'postgresql-ubuntu-automated-backups', 'caddy-reverse-proxy-automatic-https'],
  },
  nextSteps: [
    { label: 'Move PHP 8.2 to 8.4 on Debian', href: '/guides/php-82-to-84-debian' },
    { label: 'Automated PostgreSQL backups on Ubuntu', href: '/guides/postgresql-ubuntu-automated-backups' },
  ],
  faqs: [
    { question: 'When does Nextcloud 33 support end?', answer: 'In February 2027. Nextcloud supports each major version for about a year from its release, and 33 came out on 18 February 2026. Version 34 is supported until June 2027 and 35 until September 2027.' },
    { question: 'Can I go straight from Nextcloud 33 to 35?', answer: 'No. We tried it, and Nextcloud stopped with “Updates between multiple major versions and downgrades are unsupported”. Go through 34 first.' },
    { question: 'Can I stop at Nextcloud 34?', answer: 'Yes. It’s supported until June 2027, and is useful if an app you need doesn’t support 35 yet. You’ll have to do the next step within a few months.' },
    { question: 'Can I use the button in the web page instead?', answer: 'Yes, Administration settings has an Open updater button that does the same job. The command line is safer for a big server, because a web page can time out halfway.' },
    { question: 'Do these steps work for Docker or Nextcloud All-in-One?', answer: 'No. Those update by changing the container image, so follow their own instructions. The rules are the same: one major version at a time, with a backup first.' },
  ],
  status: 'published',
  reviewIntervalDays: 60,
  reviewNotes: 'Written 22 Dec 2026 by build chat 2 (C2 proposal round 3, batch I) under the label-to-source check. Run here on PostgreSQL 16 and PHP 8.3.6: 33.0.12 to 34.0.6 to 35.0.4 with occ upgrade, 34 to 35 with updater.phar (the zip given by --url, because Nextcloud’s update server can’t be reached here), 33 straight to 35 (refused), cron.php, the db:add-missing commands, and going back to 33 with the database dump and data-fingerprint. Not run: rsync (not installed here; the test used cp), MariaDB, third-party apps, the updater’s questions, and the web page. Nextcloud’s schedule gives months, not days, for the end of support; its detailed schedule on GitHub couldn’t be opened. There’s no “Upgrade to 34” page in the administration manual. Ours, not Nextcloud’s: the 2 GB estimate, turning apps on one at a time, deleting leftover downloads, the dropdb and createdb commands, --delete on the restore, and the teardown timing.',
}
