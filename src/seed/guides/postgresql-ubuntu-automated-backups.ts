/**
 * Linux and self-hosting wave (content plan order 5, G7 pulled forward), batch 3, guide 2: PostgreSQL on Ubuntu Server with
 * nightly pg_dump backups on a systemd timer, a restore test and an off-server copy.
 * Sources checked 13 Dec 2026:
 * - postgresql.org Ubuntu download page: apt install postgresql (Ubuntu snapshots one major version, supported for the
 *   Ubuntu release's lifetime); PGDG via postgresql-common and /usr/share/postgresql-common/pgdg/apt.postgresql.org.sh;
 *   PGDG supports 26.10, 26.04, 24.04 and 22.04.
 * - listen_addresses: default localhost (loopback only), set at server start.
 * - createuser: -P/--pwprompt prompts for the password; not superuser, no createdb, no createrole by default.
 *   createdb: -O/--owner.
 * - pg_dump: -Fc custom format, compressed, for pg_restore; consistent while the database is in use; one database only.
 *   pg_dumpall -g/--globals-only: roles and tablespaces. Backup-dump chapter: roles must exist before restoring; dump
 *   globals with pg_dumpall --globals-only; run ANALYZE after restoring.
 * - pg_restore: -l lists the archive; -d restores into that database; --exit-on-error; createdb -T template0 newdb then
 *   pg_restore -d newdb db.dump.
 * - systemd.timer: OnCalendar, Persistent (catches up a missed run), RandomizedDelaySec, Unit defaults to the same-named
 *   service.
 * Run here (PostgreSQL 16.15 on Ubuntu 24.04): the backup script as the postgres user (globals plus one -Fc dump per
 *   database, files mode 600), pg_restore -l, the restore into a template0 copy with --exit-on-error, ANALYZE and a row
 *   count, createuser/createdb --owner and \l, SHOW listen_addresses (localhost), systemd-analyze verify on both units and
 *   systemd-analyze calendar on the schedule.
 */
import type { GuideSeed } from '.'

const PG = 'https://www.postgresql.org/docs/current'
const S = {
  download: { title: 'PostgreSQL: Linux downloads (Ubuntu)', url: 'https://www.postgresql.org/download/linux/ubuntu/' },
  listen: { title: 'Connections and authentication: listen_addresses', url: `${PG}/runtime-config-connection.html` },
  createuser: { title: 'createuser', url: `${PG}/app-createuser.html` },
  createdb: { title: 'createdb', url: `${PG}/app-createdb.html` },
  backupDump: { title: 'SQL dump (backup and restore)', url: `${PG}/backup-dump.html` },
  pgDump: { title: 'pg_dump', url: `${PG}/app-pgdump.html` },
  pgDumpall: { title: 'pg_dumpall', url: `${PG}/app-pg-dumpall.html` },
  pgRestore: { title: 'pg_restore', url: `${PG}/app-pgrestore.html` },
  timer: { title: 'systemd.timer', url: 'https://www.freedesktop.org/software/systemd/man/latest/systemd.timer.html' },
  service: { title: 'systemd.service', url: 'https://www.freedesktop.org/software/systemd/man/latest/systemd.service.html' },
  s3sync: { title: 'aws s3 sync', url: 'https://docs.aws.amazon.com/cli/latest/reference/s3/sync.html' },
}

const SCRIPT = `sudo install -d -o postgres -g postgres -m 700 /var/backups/postgresql
sudo tee /usr/local/sbin/pg-backup.sh > /dev/null <<'EOF'
#!/bin/bash
# Nightly logical backup of every database, plus roles. Runs as the postgres user.
set -euo pipefail
umask 077
DEST=/var/backups/postgresql
KEEP_DAYS={{keepDays}}
STAMP=$(date +%Y%m%d-%H%M%S)

pg_dumpall --globals-only > "$DEST/globals-$STAMP.sql"
for DB in $(psql -XAt -c "SELECT datname FROM pg_database WHERE NOT datistemplate AND datname <> 'postgres'"); do
  pg_dump -Fc --file="$DEST/$DB-$STAMP.dump" "$DB"
done
find "$DEST" -type f \\( -name '*.dump' -o -name 'globals-*.sql' \\) -mtime +"$KEEP_DAYS" -delete
EOF
sudo chmod 755 /usr/local/sbin/pg-backup.sh
sudo -u postgres /usr/local/sbin/pg-backup.sh`

const TIMER = `sudo tee /etc/systemd/system/pg-backup.service > /dev/null <<'EOF'
[Unit]
Description=PostgreSQL logical backup
Wants=postgresql.service
After=postgresql.service

[Service]
Type=oneshot
User=postgres
ExecStart=/usr/local/sbin/pg-backup.sh
EOF
sudo tee /etc/systemd/system/pg-backup.timer > /dev/null <<'EOF'
[Unit]
Description=Nightly PostgreSQL logical backup

[Timer]
OnCalendar=*-*-* {{backupTime}}:00
RandomizedDelaySec=15m
Persistent=true

[Install]
WantedBy=timers.target
EOF
sudo systemctl daemon-reload
sudo systemctl enable --now pg-backup.timer`

const RESTORE = `LATEST=$(sudo -u postgres sh -c 'ls -t /var/backups/postgresql/{{appDb}}-*.dump | head -1')
sudo -u postgres pg_restore -l "$LATEST" | head -15
sudo -u postgres createdb -T template0 {{appDb}}_restoretest
sudo -u postgres pg_restore -d {{appDb}}_restoretest --exit-on-error "$LATEST"
sudo -u postgres psql -X -d {{appDb}}_restoretest -c 'ANALYZE' -c '\\dt'
sudo -u postgres dropdb {{appDb}}_restoretest`

export const postgresqlUbuntuAutomatedBackups: GuideSeed = {
  slug: 'postgresql-ubuntu-automated-backups',
  title: 'PostgreSQL on Ubuntu Server with automated, tested backups',
  summary: 'Install PostgreSQL from Ubuntu’s packages, keep it listening on localhost, and create a database owned by a non-superuser role. Back up every database and the roles nightly with pg_dump on a systemd timer, prove a backup restores, and copy the backups off the server.',
  outcome: 'By the end PostgreSQL serves local applications only, a timer writes compressed dumps of every database and the roles each night and prunes old ones, and you have restored one into a scratch database to prove it works.',
  inShort: 'apt install postgresql, check listen_addresses is localhost, then createuser --pwprompt and createdb --owner. Install a script that runs pg_dumpall --globals-only and pg_dump -Fc for each database into /var/backups/postgresql (mode 700), and run it from a systemd service and timer with Persistent=true. Restore the newest dump into a template0 copy with pg_restore --exit-on-error, then copy the folder to storage off the server.',
  keyPoints: [
    { point: 'PostgreSQL listens on localhost by default. Leave it there unless something on another machine really needs it.' },
    { point: 'pg_dump backs up one database and leaves out roles, so the backup includes pg_dumpall --globals-only as well.' },
    { point: 'Custom-format dumps (-Fc) are compressed, consistent while the database is in use, and restored with pg_restore.' },
    { point: 'A backup you haven’t restored is a hope, not a backup. Restore into a scratch database and check the tables are there.' },
    { point: 'Backups on the same disk as the database don’t survive losing the server: copy them somewhere else too.' },
  ],
  guideType: 'deploy',
  category: 'linux',
  vendors: ['postgresql', 'canonical'],
  product: 'PostgreSQL',
  difficulty: 'intermediate',
  timeMinutes: 40,
  costNote: 'Free (PostgreSQL is open source under the PostgreSQL Licence); off-server storage is charged by its provider',
  costGbp: 0,
  freeToTry: true,
  worksWith: 'PostgreSQL 16 (Ubuntu 24.04’s package) to 19 (the PostgreSQL apt repository), Ubuntu Server 22.04, 24.04 and 26.04 LTS (December 2026)',
  licences: 'None.',
  roles: [{ role: 'sudo on the server' }],
  prerequisites: [
    { item: 'An Ubuntu Server LTS machine, ideally hardened first (see the Ubuntu Server hardening guide), with disk space for several days of dumps.' },
    { item: 'Somewhere off the server for backup copies, such as an S3 bucket with Object Lock (see that guide) and the AWS CLI on the server.' },
  ],
  blastRadius: 'Installs PostgreSQL and adds one script, one service and one timer on {{serverName}}. The backup only reads the databases; the cleanup deletes dumps older than {{keepDays}} days in /var/backups/postgresql only.',
  productionWarning: 'The globals file contains every role’s password hash. Keep /var/backups/postgresql at mode 700 and treat the off-server copy as sensitive.',
  sceneSlug: 'guide-postgresql-backups',
  variables: [
    { key: 'serverName', label: 'Server name', default: 'db01', pattern: '^[a-z0-9-]{1,63}$' },
    { key: 'appRole', label: 'Application role', default: 'app_owner', pattern: '^[a-z_][a-z0-9_]{0,62}$' },
    { key: 'appDb', label: 'Application database', default: 'appdb', pattern: '^[a-z_][a-z0-9_]{0,50}$' },
    { key: 'backupTime', label: 'Backup time (24-hour HH:MM)', default: '02:30', pattern: '^([01]\\d|2[0-3]):[0-5]\\d$' },
    { key: 'keepDays', label: 'Days of dumps to keep on the server', default: '14', pattern: '^\\d{1,3}$' },
    { key: 'offsiteBucket', label: 'Off-server S3 bucket', default: 'contoso-example-offsite-backups', pattern: '^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$' },
  ],
  steps: [
    {
      key: 'install',
      title: 'Install PostgreSQL and check it’s local only',
      diagramFocus: ['pg'],
      why: 'Ubuntu’s own package gives you the PostgreSQL major version that release was built with, supported for the life of that Ubuntu release, and security updates through normal apt upgrades. listen_addresses defaults to localhost, so nothing outside the server can connect.',
      cli: { tool: 'other', code: 'sudo apt update\nsudo apt install -y postgresql' },
      watchOut: 'For a newer major version than your Ubuntu release ships, use the PostgreSQL apt repository instead: sudo apt install -y postgresql-common, then sudo /usr/share/postgresql-common/pgdg/apt.postgresql.org.sh, then install the versioned package (for example postgresql-19). Don’t mix the two on one server without a plan for which cluster is which.',
      verify: { shell: 'bash', code: 'pg_lsclusters\nsudo -u postgres psql -XAtc "SHOW listen_addresses"', expected: 'One cluster “online” on port 5432, and localhost.' },
      rollback: 'sudo apt purge "postgresql*" (this deletes the cluster’s data too; only on a fresh install).',
      sources: [S.download, S.listen],
    },
    {
      key: 'role-db',
      title: 'Create the application role and database',
      diagramFocus: ['pg', 'app'],
      why: 'Applications should connect as their own role, not as the postgres superuser. createuser’s defaults already deny superuser, creating databases and creating roles; --pwprompt asks for the password so it never appears in your shell history.',
      cli: { tool: 'other', code: 'sudo -u postgres createuser --pwprompt {{appRole}}\nsudo -u postgres createdb --owner={{appRole}} {{appDb}}' },
      watchOut: 'Enter the password at the prompt and store it in your password manager or the application’s secret store; never put it in a script or in the command line.',
      verify: { shell: 'bash', code: 'sudo -u postgres psql -X -c "\\l {{appDb}}"', expected: '{{appDb}} listed with Owner {{appRole}}.' },
      rollback: 'sudo -u postgres dropdb {{appDb}} && sudo -u postgres dropuser {{appRole}} (only before it holds real data).',
      sources: [S.createuser, S.createdb],
    },
    {
      key: 'script',
      title: 'Install the backup script and run it once',
      diagramFocus: ['pg', 'backups'],
      why: 'pg_dump -Fc writes a compressed, consistent dump of each database without blocking users. pg_dump leaves out roles, so pg_dumpall --globals-only saves them alongside, because roles must exist before a dump can be restored. umask 077 makes every file readable by postgres only, and find removes dumps older than {{keepDays}} days.',
      cli: { tool: 'other', code: SCRIPT },
      watchOut: 'The script skips the postgres maintenance database and template databases on purpose. Make sure /var/backups is big enough: a custom-format dump is usually much smaller than the database, but check after the first run.',
      verify: { shell: 'bash', code: 'sudo ls -l /var/backups/postgresql', expected: 'A globals-….sql file and one ….dump per database, all -rw------- and owned by postgres.' },
      rollback: 'sudo rm /usr/local/sbin/pg-backup.sh (the dumps stay until you delete them).',
      sources: [S.pgDump, S.pgDumpall, S.backupDump],
    },
    {
      key: 'timer',
      title: 'Run it nightly with a systemd timer',
      diagramFocus: ['timer', 'backups'],
      why: 'The service runs the script once as postgres; the timer starts it at {{backupTime}} each night. Persistent=true runs a missed backup as soon as the server is back up, and RandomizedDelaySec spreads several servers out so they don’t all back up at once.',
      cli: { tool: 'other', code: TIMER },
      watchOut: 'The timer uses the server’s time zone: check it with timedatectl. A failed run shows as failed in systemctl status pg-backup.service; send that to your monitoring rather than finding out on restore day.',
      verify: { shell: 'bash', code: 'systemctl list-timers pg-backup.timer\nsudo systemctl start pg-backup.service\nsystemctl status pg-backup.service --no-pager | head -5', expected: 'The timer’s NEXT run tonight, and the service “inactive (dead)” with status=0/SUCCESS after the manual run.' },
      rollback: 'sudo systemctl disable --now pg-backup.timer, then delete both unit files and run sudo systemctl daemon-reload.',
      sources: [S.timer, S.service],
    },
    {
      key: 'restore-test',
      title: 'Restore the newest dump into a scratch database',
      diagramFocus: ['pg', 'backups'],
      why: 'This is the restore process from the pg_restore docs: an empty database copied from template0, then pg_restore into it. --exit-on-error stops at the first problem instead of finishing with errors you might miss, and ANALYZE gives the planner statistics, as PostgreSQL recommends after a restore.',
      cli: { tool: 'other', code: RESTORE },
      watchOut: 'Restore into a new name, never over {{appDb}}. On a real recovery to a new server, restore the globals file first with sudo -u postgres psql -X -f globals-….sql, so the owning roles exist.',
      verify: { expected: 'pg_restore finishes with no errors, \\dt lists your application’s tables, and the scratch database is dropped afterwards.' },
      rollback: 'sudo -u postgres dropdb --if-exists {{appDb}}_restoretest',
      sources: [S.pgRestore, S.backupDump],
    },
    {
      key: 'offsite',
      title: 'Copy the backups off the server',
      diagramFocus: ['offsite'],
      why: 'Dumps on the same server don’t survive losing its disk or a ransomware attack on it. A versioned bucket with Object Lock keeps copies that can’t be deleted for the lock period, even by an account that can write to it.',
      cli: { tool: 'aws', code: 'sudo aws s3 sync /var/backups/postgresql s3://{{offsiteBucket}}/postgresql/{{serverName}}/ --only-show-errors' },
      watchOut: 'Give the server an identity that can only write to that prefix (an instance role, or a profile set up as root), never access keys pasted into the script. Once it works, add it to the script after the cleanup so it runs every night; without --delete, sync never removes files from the bucket when they’re pruned locally, so give the bucket a lifecycle rule that expires this prefix after the retention you need.',
      verify: { shell: 'bash', code: 'sudo aws s3 ls s3://{{offsiteBucket}}/postgresql/{{serverName}}/', expected: 'The same globals and dump files as on the server.' },
      rollback: 'Remove the sync line from the script; objects already in the bucket stay until its lifecycle rule (or you) removes them.',
      sources: [S.s3sync],
    },
  ],
  finalChecks: 'From another machine, port 5432 doesn’t answer. systemctl list-timers shows tonight’s run. /var/backups/postgresql holds the latest globals and dumps at mode 600, the bucket holds the same files, and the restore test finished without errors.',
  teardown: 'sudo systemctl disable --now pg-backup.timer, delete the unit files and the script, then sudo apt purge "postgresql*" and delete /var/lib/postgresql and /var/backups/postgresql only when no data is needed.',
  related: {
    tools: ['backup-retention-calculator', 'systemd-unit-generator', 'cron-task-generator', 'database-storage-selector'],
    walkthroughs: ['backup-3-2-1-restore', 'database-replication-failover'],
    articles: ['backup-storage-retention-gfs-3-2-1', 'choosing-database-sql-nosql-time-series', 'sql-query-formatting-performance-pitfalls'],
    cheatSheets: ['systemd-journalctl', 'sql-joins'],
    guides: ['aws-s3-object-lock-immutable-backups', 'ubuntu-server-hardening', 'prometheus-grafana-docker'],
  },
  nextSteps: [
    { label: 'Immutable off-site copies with S3 Object Lock', href: '/guides/aws-s3-object-lock-immutable-backups' },
    { label: 'Backup retention and 3-2-1 explained', href: '/articles/backup-storage-retention-gfs-3-2-1' },
    { label: 'systemd unit generator', href: '/apps/systemd-unit-generator' },
  ],
  faqs: [
    { question: 'Is pg_dump safe to run while the application is using the database?', answer: 'Yes. PostgreSQL says pg_dump makes consistent exports even when the database is in use, and doesn’t block readers or writers.' },
    { question: 'Why back up the globals separately?', answer: 'pg_dump covers one database and leaves out roles and tablespaces, which are cluster-wide. Roles must exist before you restore, so pg_dumpall --globals-only saves them.' },
    { question: 'Is a nightly dump enough?', answer: 'It means you could lose up to a day of changes. If that’s too much, look at continuous archiving and point-in-time recovery in the PostgreSQL docs, and keep the nightly dumps as well.' },
    { question: 'Should I use Ubuntu’s package or the PostgreSQL apt repository?', answer: 'Ubuntu’s package is simplest and is supported for the life of the Ubuntu release. Use the PostgreSQL repository when you need a newer major version than your release ships.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 13 Dec 2026 by build chat 2 (Linux wave, batch 3) from postgresql.org (Ubuntu download page, listen_addresses, createuser, createdb, pg_dump, pg_dumpall, pg_restore, the SQL dump chapter) and the systemd.timer man page. Run here on PostgreSQL 16.15 (Ubuntu 24.04): the backup script as postgres, pg_restore -l, the template0 restore with --exit-on-error plus ANALYZE, createuser/createdb --owner and \\l, SHOW listen_addresses, systemd-analyze verify on the two units and systemd-analyze calendar on the schedule. Not run here: apt install itself, the timer firing under a running systemd, and aws s3 sync (the AWS CLI isn’t installable in this workspace; the Guides freshness check runs aws s3 sync help).',
}
