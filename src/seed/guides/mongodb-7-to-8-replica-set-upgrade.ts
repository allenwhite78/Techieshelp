/**
 * Upgrade guide (C2 proposal round 2, batch F): MongoDB 7.0 to 8.0 on a replica set. Brings the /end-of-support/mongodb page.
 * Written under the label-to-source check (npm run guides:labels).
 * Sources checked 21 Dec 2026 (mongodb.com/docs): Upgrade a Replica Set to 8.0; Downgrade 8.0 to 7.0 (no binary downgrade
 * for Community Edition); Compatibility Changes in MongoDB 8.0; Install MongoDB Community Edition on Ubuntu (v8.0);
 * Back up and restore with MongoDB tools.
 * Run here on 21 Dec 2026 with MongoDB 7.0.50 and 8.0.40 (conda-forge builds) and mongosh, three members on one machine
 * without access control: rolling upgrade under constant majority writes (2,119 acknowledged, 0 failed, all stored),
 * FCV raised with confirm: true, and 7.0.50 refusing to start on FCV 8.0 data. The apt steps and mongodump weren't run.
 */
import type { GuideSeed } from '.'

const M = 'https://www.mongodb.com/docs'
const S = {
  upgrade: { title: 'Upgrade a Replica Set to 8.0 (MongoDB)', url: `${M}/manual/release-notes/8.0-upgrade-replica-set/` },
  downgrade: { title: 'Downgrade 8.0 to 7.0 (MongoDB)', url: `${M}/manual/release-notes/8.0-downgrade/` },
  compat: { title: 'Compatibility Changes in MongoDB 8.0 (MongoDB)', url: `${M}/manual/release-notes/8.0-compatibility/` },
  ubuntu: { title: 'Install MongoDB Community Edition on Ubuntu (MongoDB)', url: `${M}/v8.0/tutorial/install-mongodb-on-ubuntu/` },
  lifecycle: { title: 'MongoDB Software Lifecycle Schedules (MongoDB)', url: 'https://www.mongodb.com/legal/support-policy/lifecycles' },
  dump: { title: 'Back up and restore with MongoDB tools (MongoDB)', url: `${M}/manual/tutorial/backup-and-restore-tools/` },
}

const sh = (host: string, js: string) => `mongosh --host ${host} -u {{adminUser}} --authenticationDatabase admin --quiet --eval '${js}'`
const FCV = 'db.adminCommand({ getParameter: 1, featureCompatibilityVersion: 1 }).featureCompatibilityVersion'
const STATES = 'rs.status().members.map(m => m.name + " " + m.stateStr)'
const PACKAGES = `curl -fsSL https://pgp.mongodb.com/server-8.0.asc | sudo gpg -o /usr/share/keyrings/mongodb-server-8.0.gpg --dearmor
echo "deb [ arch=amd64,arm64 signed-by=/usr/share/keyrings/mongodb-server-8.0.gpg ] https://repo.mongodb.org/apt/ubuntu {{codename}}/mongodb-org/8.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-8.0.list
sudo rm -f /etc/apt/sources.list.d/mongodb-org-7.0.list
sudo apt-get update
sudo systemctl stop mongod
sudo apt-get install -y mongodb-org
sudo systemctl start mongod`

export const mongodb7To8ReplicaSetUpgrade: GuideSeed = {
  slug: 'mongodb-7-to-8-replica-set-upgrade',
  title: 'Upgrade a MongoDB replica set from 7.0 to 8.0',
  summary: 'Move a self-managed MongoDB replica set from 7.0 to 8.0 on Ubuntu, one member at a time, so the database stays up. Check the versions, take a backup you can restore, upgrade the secondaries, step down the primary, then raise the feature compatibility version.',
  outcome: 'By the end every member runs MongoDB 8.0 with the feature compatibility version at 8.0, your application has kept working throughout, and you have a backup from before the change.',
  inShort: 'Check every member is on 7.0 with featureCompatibilityVersion 7.0 and that your driver supports 8.0. Take a backup and test restoring it, because Community Edition can’t be downgraded. Upgrade the secondaries one at a time, waiting for each to return to SECONDARY. Run rs.stepDown() on the primary and upgrade it last. Leave the replica set running for a while, then run setFeatureCompatibilityVersion "8.0" with confirm: true.',
  keyPoints: [
    { point: 'MongoDB doesn’t support downgrading Community Edition from 8.0, so your backup is the way back.' },
    { point: 'Upgrade one member at a time: secondaries first, the primary last.' },
    { point: 'New binaries and new features are separate steps. The 8.0 features stay off until you raise the feature compatibility version.' },
    { point: 'You can only go from 7.0. A 6.0 replica set must move to 7.0 first.' },
    { point: 'In 8.0, a query for null no longer matches fields stored as undefined.' },
  ],
  guideType: 'migrate',
  category: 'linux',
  vendors: ['mongodb'],
  product: 'MongoDB',
  difficulty: 'intermediate',
  timeMinutes: 90,
  costNote: 'Free (MongoDB Community Edition)',
  costGbp: 0,
  freeToTry: true,
  worksWith: 'MongoDB Community Edition 7.0 to 8.0 on Ubuntu 22.04 and 24.04 (December 2026)',
  roles: [{ role: 'sudo on each member' }, { role: 'A MongoDB user that can run admin commands and back up every database (the built-in root role covers both)' }],
  prerequisites: [
    { item: 'A replica set of three or more members, all on MongoDB 7.0, installed from MongoDB’s apt repository.' },
    { item: 'A driver version that supports MongoDB 8.0 in every application that connects.' },
    { item: 'Somewhere off the replica set to keep a backup, and a test server to restore it on.' },
  ],
  blastRadius: 'Every application that uses this replica set. Reads and writes carry on through a rolling upgrade, apart from a short pause when a new primary is elected.',
  productionWarning: 'Test your application against 8.0 in staging first. With only three members, a second failure while one is being upgraded stops writes.',
  sceneSlug: 'guide-mongodb-8',
  variables: [
    { key: 'primary', label: 'Current primary', default: 'mongo1.contoso.example', pattern: '^[A-Za-z0-9.-]+$' },
    { key: 'secondary', label: 'Secondary you’re upgrading', default: 'mongo2.contoso.example', pattern: '^[A-Za-z0-9.-]+$' },
    { key: 'adminUser', label: 'MongoDB admin user', default: 'dbadmin', pattern: '^[A-Za-z0-9._-]+$', help: 'The commands ask for its password.' },
    { key: 'codename', label: 'Ubuntu codename', default: 'noble', pattern: '^(noble|jammy)$', help: 'noble for 24.04, jammy for 22.04' },
  ],
  steps: [
    {
      key: 'check',
      title: 'Check versions, health and compatibility',
      diagramFocus: ['primary', 'secondaries'],
      why: 'Every member must be on 7.0 with the feature compatibility version (FCV) at 7.0, and none may be in ROLLBACK or RECOVERING. The FCV controls which on-disk features MongoDB may use.',
      cli: { tool: 'other', code: `# run the first line against each member in turn\n${sh('{{secondary}}', `print(db.version(), EJSON.stringify(${FCV}))`)}\n${sh('{{primary}}', `print(${STATES}.join("\\n"))`)}` },
      watchOut: 'Look for queries that use null to find missing values. In 8.0 they no longer match fields stored as undefined. LDAP sign-in still works in 8.0 but is deprecated.',
      verify: { expected: 'Each member prints 7.0.x and {"version":"7.0"}. The list shows one PRIMARY and the rest SECONDARY.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.upgrade, S.compat, S.lifecycle],
    },
    {
      key: 'backup',
      title: 'Take a backup and test restoring it',
      diagramFocus: ['primary', 'backup'],
      why: 'MongoDB doesn’t support downgrading the Community Edition binaries, so going back means restoring this backup to a 7.0 server. The --oplog option adds the writes made while the backup runs, so it’s consistent.',
      cli: { tool: 'other', code: 'mongodump --host {{primary}} -u {{adminUser}} --authenticationDatabase admin --oplog --out ./mongodb-before-8' },
      watchOut: 'Restore with mongorestore --oplogReplay, or the writes made during the backup are left out. That option needs a role with anyAction on anyResource. mongodump suits small deployments; for a large one, use file system or disk snapshots. The backup folder holds all your data, so protect it like the database.',
      verify: { expected: 'The folder has a directory for each database and an oplog.bson file, and a test restore to a separate 7.0 server works.' },
      rollback: 'Delete the backup folder if you don’t need it.',
      sources: [S.dump, S.downgrade],
    },
    {
      key: 'secondaries',
      title: 'Upgrade the secondaries, one at a time',
      diagramFocus: ['secondaries'],
      why: 'With one secondary down, the primary and the other secondary still form a majority, so writes continue. MongoDB’s 8.0 packages come from their own repository, so each server needs that added.',
      cli: { tool: 'other', code: `# on {{secondary}}\n${PACKAGES}` },
      watchOut: 'Don’t start on the next member until this one is back to SECONDARY. If apt asks about /etc/mongod.conf, keep your version. If the packages are on hold, release them first.',
      verify: { shell: 'bash', code: sh('{{primary}}', `print(${STATES}.join("\\n"))`), expected: 'The upgraded member shows SECONDARY, and mongod --version on it says v8.0.x. Then repeat on the next secondary.' },
      rollback: 'There’s no supported downgrade for Community Edition. Fix the member forward: check /var/log/mongodb/mongod.log, or remove its data and let it copy everything again from the others.',
      sources: [S.upgrade, S.ubuntu, S.downgrade],
    },
    {
      key: 'primary',
      title: 'Step down the primary and upgrade it',
      diagramFocus: ['primary', 'secondaries'],
      why: 'rs.stepDown() hands over to an upgraded secondary in an orderly way. The old primary then becomes a secondary you can upgrade like the others.',
      cli: { tool: 'other', code: `${sh('{{primary}}', 'rs.stepDown()')}\n${sh('{{primary}}', `print(${STATES}.join("\\n"))`)}\n\n# when another member is PRIMARY, on {{primary}}:\n${PACKAGES}` },
      watchOut: 'Applications pause while the new primary is elected. Drivers with retryable writes ride through it; older code may log an error or two.',
      verify: { expected: 'One member is PRIMARY, the rest are SECONDARY, and every member runs 8.0.x. The FCV still says 7.0, which is right at this point.' },
      rollback: 'As in step 3, there’s no supported downgrade. If the whole upgrade has to be undone, build a 7.0 replica set and restore the backup from step 2.',
      sources: [S.upgrade, S.downgrade],
    },
    {
      key: 'fcv',
      title: 'Raise the feature compatibility version',
      diagramFocus: ['primary'],
      why: 'This turns on the 8.0 features that 7.0 can’t read. MongoDB recommends running on 8.0 for a while first, so do this days later, not in the same window.',
      cli: { tool: 'other', code: `# on whichever member is PRIMARY now\n${sh('{{secondary}}', 'db.adminCommand({ setFeatureCompatibilityVersion: "8.0", confirm: true })')}` },
      watchOut: 'Check that no member is still doing its first copy of the data (initial sync), because this command restarts it. After this, a 7.0 server refuses to start on this data. If the command fails part way, run it again: that’s safe.',
      verify: { shell: 'bash', code: sh('{{primary}}', `print(EJSON.stringify(${FCV}))`), expected: '{"version":"8.0"} on every member.' },
      rollback: 'You can’t lower it again without MongoDB Support. Going back means restoring the backup from step 2 to a 7.0 replica set.',
      sources: [S.upgrade, S.downgrade],
    },
  ],
  finalChecks: 'Every member runs 8.0.x with the FCV at 8.0, rs.status() shows one PRIMARY and healthy secondaries, applications show no new errors, and your normal backups run against 8.0.',
  teardown: 'Keep mongodb-before-8 until you’re sure you won’t need 7.0 data, then delete it securely.',
  related: {
    tools: ['json-yaml-formatter', 'cron-task-generator', 'systemd-unit-generator'],
    walkthroughs: ['change-advisory-board'],
    articles: ['it-end-of-support-dates'],
    cheatSheets: [],
    guides: ['postgresql-major-upgrade-ubuntu', 'mysql-80-to-84-upgrade'],
  },
  nextSteps: [
    { label: 'IT end-of-support dates 2027', href: '/articles/it-end-of-support-dates' },
    { label: 'Upgrade PostgreSQL to a new major version', href: '/guides/postgresql-major-upgrade-ubuntu' },
  ],
  faqs: [
    { question: 'Can I downgrade MongoDB 8.0 to 7.0?', answer: 'Not with Community Edition: MongoDB doesn’t support it. Enterprise customers need help from MongoDB Support. Otherwise, restore a backup taken before the upgrade.' },
    { question: 'Does upgrading a MongoDB replica set cause downtime?', answer: 'Very little. Members are upgraded one at a time, and there’s a short pause when a new primary is elected.' },
    { question: 'Can I upgrade MongoDB 6.0 straight to 8.0?', answer: 'No. Upgrade to 7.0 first, set its feature compatibility version to 7.0, then upgrade to 8.0.' },
    { question: 'When does MongoDB 7.0 reach end of support?', answer: 'On 31 August 2027. MongoDB 8.0 is supported until 31 October 2029.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 21 Dec 2026 by build chat 2 (C2 proposal round 2, batch F) under the label-to-source check. Run here with real MongoDB 7.0.50 and 8.0.40 (conda-forge builds) and mongosh 2.14.4: three members on one machine, no access control, a client writing with majority write concern throughout: 2,119 writes acknowledged, 0 failed, all stored, longest wait about 1 second. Setting the FCV without confirm: true is refused, and 7.0.50 won’t start once the FCV is 8.0 (it does start while the FCV is 7.0, but MongoDB doesn’t support that, so the guide doesn’t offer it). Not run: the apt packages, sign-in with a user, and mongodump. Ours, not MongoDB’s: systemctl stop in place of the shutdown command, removing the 7.0 list file, keeping your mongod.conf, the package hold note, resyncing a broken member, the root role suggestion, the three-member failure warning and the jammy codename (MongoDB’s page shows it on another tab). Corrected on 21 Dec 2026 in re-audit round 10: restoring needs --oplogReplay and its extra role.',
}
