/**
 * Upgrade guide (C2 proposal batch A, 18 Dec 2026): a PostgreSQL major-version upgrade on Ubuntu with pg_upgradecluster.
 * Fills /end-of-support/postgresql alongside postgresql-ubuntu-automated-backups. Written under the label-to-source check.
 * Sources checked 18 Dec 2026:
 * - postgresql.org versioning policy: supported 15 to 19 (19.0 released 19 Nov 2026; 15 ends 11 Nov 2027, 16 on
 *   9 Nov 2028); a major upgrade needs a dump/reload or pg_upgrade; you can skip intervening major versions but should
 *   read the release notes of each one.
 * - postgresql.org pg_upgrade (19): copy is the default mode; --link is faster but the old cluster can't be used once
 *   the new one has started; --clone keeps the old cluster usable; extensions' shared object files must be installed
 *   for the new version; optimizer statistics mostly carry over, regenerate the rest with vacuumdb.
 * - pg_upgradecluster(1), Ubuntu noble (postgresql-common 257): pg_upgradecluster [-v newversion] oldversion name;
 *   default method dump (pg_dump and pg_restore, the Debian page calls it slow but safe), -m upgrade uses pg_upgrade,
 *   link and clone are shorthands; config files are copied and adjusted; the old cluster moves to an unused port and the
 *   new one takes the original port; the old cluster is set to manual start and is not removed; verify, then remove it
 *   with pg_dropcluster; hook scripts in /etc/postgresql-common/pg_upgradecluster.d/ (the analyze hook runs vacuumdb
 *   --analyze-in-stages at the finish phase).
 * - postgresql-common README.Debian: installing postgresql-NN creates a default NN/main cluster, so drop it with
 *   pg_dropcluster NN main --stop before pg_upgradecluster; install any extension packages the cluster needs.
 */
import type { GuideSeed } from '.'

const S = {
  versioning: { title: 'Versioning policy (PostgreSQL)', url: 'https://www.postgresql.org/support/versioning/' },
  pgupgrade: { title: 'pg_upgrade (PostgreSQL documentation)', url: 'https://www.postgresql.org/docs/current/pgupgrade.html' },
  cluster: { title: 'pg_upgradecluster(1) manual page, noble (Ubuntu)', url: 'https://manpages.ubuntu.com/manpages/noble/man1/pg_upgradecluster.1.html' },
  readme: { title: 'postgresql-common README.Debian (Debian)', url: 'https://metadata-backend.ftp-master.debian.org/changelogs/main/p/postgresql-common/stable_README.Debian' },
  releases: { title: 'PostgreSQL release notes (PostgreSQL)', url: 'https://www.postgresql.org/docs/release/' },
}

export const postgresqlMajorUpgradeUbuntu: GuideSeed = {
  slug: 'postgresql-major-upgrade-ubuntu',
  title: 'Upgrade PostgreSQL to a new major version on Ubuntu with pg_upgradecluster',
  summary: 'Move a PostgreSQL cluster on Ubuntu (for example 14 or 16) to a supported major version such as 19 with pg_upgradecluster: read the release notes, back up, install the new server and extension packages, drop the empty default cluster, upgrade, check the new cluster on the original port, then remove the old one.',
  outcome: 'By the end your databases run on the new PostgreSQL major version on the same port, with their settings carried over, a backup from before the upgrade, and the old cluster removed once you’re happy.',
  inShort: 'PostgreSQL supports each major version for five years; 14 is already out of support and 15 ends in November 2027. On Ubuntu, read the release notes for every version you skip, take a pg_dump backup, install postgresql-NN and its extension packages, drop the empty NN/main cluster the package created, then run pg_upgradecluster. It copies your config, moves the old cluster to a spare port and puts the new one on the original port. Check the new cluster, then drop the old one with pg_dropcluster.',
  keyPoints: [
    { point: 'You can jump several major versions at once, but read the release notes for each version in between.' },
    { point: 'pg_upgradecluster’s default method dumps and restores (slow but safe); -m upgrade uses pg_upgrade and is faster on big databases.' },
    { point: 'Installing postgresql-NN creates an empty NN/main cluster, which you drop before upgrading.' },
    { point: 'The old cluster is kept, on a different port and set to start manually, until you remove it.' },
    { point: 'PostgreSQL 14 is out of support; 15 ends on 11 November 2027 and 16 on 9 November 2028.' },
  ],
  guideType: 'migrate',
  category: 'linux',
  vendors: ['postgresql', 'canonical'],
  product: 'PostgreSQL',
  difficulty: 'intermediate',
  timeMinutes: 60,
  costNote: 'Free',
  freeToTry: true,
  worksWith: 'PostgreSQL 13 to 18 upgrading to 19 (or any newer supported version) on Ubuntu Server 22.04, 24.04 and 26.04 LTS with postgresql-common (December 2026)',
  licences: 'None',
  roles: [{ role: 'A user with sudo on the database server' }, { role: 'Someone who can stop the applications that use the database' }],
  prerequisites: [
    { item: 'A PostgreSQL cluster installed from Ubuntu’s packages or the PostgreSQL apt repository (pg_lsclusters lists it).' },
    { item: 'The PostgreSQL apt repository set up if your Ubuntu release doesn’t ship the version you want (see the PostgreSQL on Ubuntu guide).' },
    { item: 'Free disk space at least the size of the cluster’s data: both clusters exist side by side until you drop the old one.' },
    { item: 'A maintenance window with the applications stopped.' },
  ],
  blastRadius: 'Every database in the cluster. Applications can’t write during the upgrade.',
  productionWarning: 'Rehearse on a copy of the server, or restore a recent dump onto a test machine and upgrade that, before doing production. Check your applications and extensions against the release notes of every version you skip.',
  sceneSlug: 'guide-postgresql-upgrade',
  variables: [
    { key: 'oldVer', label: 'Current major version', default: '16', pattern: '^[0-9]{2}$' },
    { key: 'newVer', label: 'Target major version', default: '19', pattern: '^[0-9]{2}$' },
    { key: 'cluster', label: 'Cluster name', default: 'main', pattern: '^[a-z0-9_-]+$' },
  ],
  steps: [
    {
      key: 'notes',
      title: 'Read the release notes and list your clusters',
      diagramFocus: ['old'],
      why: 'Major versions change the data format and sometimes behaviour. PostgreSQL lets you skip versions in one go but recommends reading the release notes of every major version in between, especially their migration sections.',
      cli: { tool: 'other', code: 'pg_lsclusters\nsudo -u postgres psql -c "SELECT version();"\nsudo -u postgres psql -c "SELECT extname, extversion FROM pg_extension;"' },
      watchOut: 'Run the extension query in each database, not just postgres: every extension in use needs a package for the new version.',
      verify: { expected: '{{oldVer}} {{cluster}} listed as online on port 5432, and a list of the extensions you use.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.versioning, S.releases],
    },
    {
      key: 'backup',
      title: 'Back up the cluster',
      diagramFocus: ['old', 'backup'],
      why: 'The old cluster is kept, but a dump you’ve tested is the way back if anything goes wrong, including problems you only notice days later.',
      cli: { tool: 'other', code: 'sudo -u postgres pg_dumpall --globals-only > globals.sql\nsudo -u postgres pg_dump -Fc -f appdb.dump appdb   # repeat for each database' },
      watchOut: 'Keep the dumps somewhere other than the data disk. If you already run the nightly backups from the PostgreSQL on Ubuntu guide, run the job now and check it finished.',
      verify: { expected: 'A globals file and one dump per database, written in the last hour.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.pgupgrade],
    },
    {
      key: 'install',
      title: 'Install the new version and drop its empty cluster',
      diagramFocus: ['new'],
      why: 'Installing postgresql-{{newVer}} automatically creates an empty {{newVer}}/{{cluster}} cluster. pg_upgradecluster needs that name free, so Debian’s instructions are to drop the empty one first. Install every extension package your databases need for the new version as well.',
      cli: { tool: 'other', code: 'sudo apt update\nsudo apt install postgresql-{{newVer}}\npg_lsclusters\nsudo pg_dropcluster {{newVer}} {{cluster}} --stop' },
      watchOut: 'Only drop the new, empty cluster. Check the version number twice: pg_dropcluster deletes the cluster’s data and config.',
      verify: { shell: 'bash', code: 'pg_lsclusters', expected: 'Only {{oldVer}} {{cluster}} is listed, still online on 5432.' },
      rollback: 'sudo apt purge postgresql-{{newVer}} removes the new server packages.',
      sources: [S.readme],
    },
    {
      key: 'upgrade',
      title: 'Run pg_upgradecluster',
      diagramFocus: ['old', 'new'],
      why: 'pg_upgradecluster creates the new cluster, copies and adjusts your configuration files, moves the data, then gives the new cluster the original port and moves the old one to a spare port. Its analyze hook rebuilds planner statistics when it finishes.',
      cli: { tool: 'other', code: 'sudo pg_upgradecluster -v {{newVer}} {{oldVer}} {{cluster}}\n# on large databases, -m upgrade uses pg_upgrade instead of dump and restore:\n# sudo pg_upgradecluster -m upgrade -v {{newVer}} {{oldVer}} {{cluster}}' },
      watchOut: 'The default dump method is slow on big databases but leaves the old cluster untouched. -m upgrade is faster; -m link is faster still, but the old cluster can’t be used once the new one has started, so only use link with a backup you trust.',
      verify: { expected: 'The command finishes without errors and reports the new cluster started.' },
      rollback: 'If it fails, pg_upgradecluster removes the half-built new cluster and the old one is left in place. Start it again with sudo pg_ctlcluster {{oldVer}} {{cluster}} start if it isn’t running.',
      sources: [S.cluster, S.pgupgrade],
    },
    {
      key: 'check',
      title: 'Check the new cluster',
      diagramFocus: ['new'],
      why: 'The new cluster now answers on the original port, so applications connect to it without changes. Check it before you remove anything.',
      cli: { tool: 'other', code: 'pg_lsclusters\nsudo -u postgres psql -c "SELECT version();"\nsudo -u postgres psql -c "\\l"' },
      watchOut: 'pg_upgrade may suggest extension update scripts; run any it produced. Start your applications and test them before dropping the old cluster.',
      verify: { shell: 'bash', code: 'pg_lsclusters', expected: '{{newVer}} {{cluster}} online on 5432, and {{oldVer}} {{cluster}} down on another port.' },
      rollback: 'The old cluster is still there. Restore from your dumps if you can’t fix a problem on the new version.',
      sources: [S.cluster, S.pgupgrade],
    },
    {
      key: 'cleanup',
      title: 'Remove the old cluster and packages',
      diagramFocus: ['new', 'old'],
      why: 'The old cluster is set to start manually and isn’t removed for you. Once the new one has been working, drop the old cluster and remove its packages so it can’t be started by mistake.',
      cli: { tool: 'other', code: 'sudo pg_dropcluster {{oldVer}} {{cluster}}\nsudo apt purge postgresql-{{oldVer}}\npg_lsclusters' },
      watchOut: 'Wait until you’re confident in the new version: after this step, the dumps from step 2 are your only way back.',
      verify: { expected: 'pg_lsclusters lists only {{newVer}} {{cluster}}.' },
      rollback: 'Restore from the step 2 dumps.',
      sources: [S.cluster],
    },
  ],
  finalChecks: 'pg_lsclusters shows {{newVer}} {{cluster}} online on port 5432, SELECT version() reports PostgreSQL {{newVer}}, every database and extension is present, your applications work, and your nightly backups run against the new version.',
  teardown: 'Delete the step 2 dumps once newer backups from the upgraded cluster have been tested.',
  related: {
    tools: ['systemd-unit-generator', 'cron-task-generator'],
    walkthroughs: ['change-advisory-board'],
    articles: ['it-end-of-support-dates'],
    cheatSheets: [],
    guides: ['postgresql-ubuntu-automated-backups', 'ubuntu-2204-to-2404-upgrade', 'mysql-80-to-84-upgrade'],
  },
  nextSteps: [
    { label: 'PostgreSQL on Ubuntu Server with automated, tested backups', href: '/guides/postgresql-ubuntu-automated-backups' },
    { label: 'IT end-of-support dates 2027', href: '/articles/it-end-of-support-dates' },
  ],
  faqs: [
    { question: 'When does PostgreSQL 15 support end?', answer: 'PostgreSQL 15 reaches its final release on 11 November 2027. PostgreSQL 14 is already out of support, and 16 ends on 9 November 2028.' },
    { question: 'Can I upgrade from PostgreSQL 14 straight to 19?', answer: 'Yes. PostgreSQL lets you skip major versions, but read the release notes of every version in between first.' },
    { question: 'Why does pg_upgradecluster say the cluster already exists?', answer: 'Installing postgresql-NN created an empty NN/main cluster. Drop it with pg_dropcluster NN main --stop, after checking it’s the empty new one, then run pg_upgradecluster again.' },
    { question: 'Should I use the dump method or pg_upgrade?', answer: 'The default dump method is slow but safe and leaves the old cluster untouched. -m upgrade uses pg_upgrade and is much faster on large databases; -m link is fastest but the old cluster can’t be used after the new one starts.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 18 Dec 2026 by build chat 2 (C2 proposal batch A) under the label-to-source check, from postgresql.org (versioning policy, pg_upgrade, release notes), the pg_upgradecluster man page for noble and postgresql-common’s README.Debian. Checked here against postgresql-common 257build1.1 (Ubuntu 24.04): the pg_upgradecluster and pg_dropcluster documentation in the installed scripts (synopsis, -m dump|upgrade|link|clone, default dump, old cluster moved to a new port and set to manual), and the installed analyze hook in /etc/postgresql-common/pg_upgradecluster.d/ (vacuumdb --analyze-in-stages at the finish phase). Not run end to end: only PostgreSQL 16 is installable in this workspace. Ours, not the vendors’: the version and extension queries, the pg_dump commands in step 2 (from the backups guide), the apt purge of the old packages, and the teardown.',
}
