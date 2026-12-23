/**
 * Upgrade guide (C2 proposal round 4, batch L): Oracle Database 21c to Oracle AI Database 26ai with AutoUpgrade.
 * Brings the /end-of-support/oracle-database page. Label-to-source checked (npm run guides:labels).
 * Sources checked 23 Dec 2026 (Oracle):
 * - Database Upgrade Guide 26ai: direct upgrade from 21c, COMPATIBLE at least 19.0.0 and what raising it ends, analyze then
 *   deploy, guaranteed restore point, traditional auditing desupported, downgrades to 21c (21.6 or later).
 * - AutoUpgrade command line, common parameters, full deployment requirements (ARCHIVELOG, fast recovery area).
 * - Support dates: 21c to 31 Jul 2027 with no Extended Support; 26ai to 31 Dec 2031 (several sites quoting Oracle's policy).
 * Not run (no Oracle Database here).
 */
import type { GuideSeed } from '.'

const U = 'https://docs.oracle.com/en/database/oracle/oracle-database/26/upgrd'
const S = {
  policy: { title: 'Lifetime Support Policy: Oracle Technology Products, PDF (Oracle)', url: 'https://www.oracle.com/us/assets/lifetime-support-technology-069183.pdf' },
  using: { title: 'Using AutoUpgrade for Oracle Database upgrades, 26ai (Oracle)', url: `${U}/using-autoupgrade-oracle-database-upgrades.html` },
  cli: { title: 'AutoUpgrade command-line parameters, 26ai (Oracle)', url: `${U}/autoupgrade-command-line-parameters.html` },
  params: { title: 'AutoUpgrade configuration file parameters, 26ai (Oracle)', url: `${U}/common-parameters-autoupgrade-config-file.html` },
  full: { title: 'Enabling full deployments for AutoUpgrade (Oracle)', url: 'https://docs.oracle.com/en/database/oracle/oracle-database/19/upgrd/enabling-full-deployments-autoupgrade.html' },
  compat: { title: 'What is Oracle Database compatibility? (Oracle)', url: `${U}/what-is-oracle-database-compatibility.html` },
  down: { title: 'Supported releases for downgrading, 26ai (Oracle)', url: `${U}/supported-releases-for-downgrading-oracle.database.html` },
  install: { title: 'Database Installation Guide for Linux, 26ai, PDF (Oracle)', url: 'https://docs.oracle.com/cd/G47991_01/ladbi/oracle-ai-database-installation-guide-linux.pdf' },
}

export const oracleDatabase21cTo26aiUpgrade: GuideSeed = {
  slug: 'oracle-database-21c-to-26ai-upgrade',
  title: 'Upgrade Oracle Database 21c to 26ai with AutoUpgrade',
  summary: 'Move a 21c container database to Oracle AI Database 26ai on the same Linux server before support ends on 31 July 2027: check it’s ready, install the new software alongside, back up, run AutoUpgrade’s analysis, deploy, and keep a restore point until you’re sure.',
  outcome: 'By the end your database runs on 26ai with its data and pluggable databases intact, and you know when each of your ways back closes.',
  inShort: 'Oracle Database 21c gets no more fixes after 31 July 2027, and you can’t buy Extended Support for it. You can upgrade directly to 26ai, which Oracle supports until 31 December 2031. Install the 26ai software in its own folder, back up with RMAN, and run Oracle’s AutoUpgrade tool in analyze mode until it finds no errors. Then run it in deploy mode. It makes a restore point first, so you can go back quickly. Leave the COMPATIBLE setting alone until you’re sure: raising it ends every way back except a backup.',
  keyPoints: [
    { point: '21c has no Extended Support. After 31 July 2027 there are no fixes at any price.' },
    { point: 'Analyze mode only reads the database, so run it as early and as often as you like.' },
    { point: 'The quick way back needs Enterprise Edition, archive logging and a fast recovery area.' },
    { point: 'Raising COMPATIBLE is a one-way door. Do it weeks later, as its own change.' },
    { point: 'Going back loses whatever was written since the upgrade, unless you do a full downgrade.' },
  ],
  guideType: 'migrate',
  category: 'linux',
  vendors: ['oracle'],
  product: 'Oracle Database',
  difficulty: 'advanced',
  timeMinutes: 300,
  costNote: 'Included with an active Oracle Database licence and support contract',
  freeToTry: false,
  worksWith: 'Oracle Database 21c Enterprise Edition on 64-bit Linux, one server, to Oracle AI Database 26ai (December 2026)',
  roles: [
    { role: 'The oracle operating system user, with SYSDBA access to the database' },
    { role: 'root on the server, to install the software' },
    { role: 'A My Oracle Support account linked to your support contract' },
  ],
  prerequisites: [
    { item: 'A Linux version that 26ai supports. Oracle’s installation guide has the list.' },
    { item: 'The 26ai software and the latest autoupgrade.jar, both from My Oracle Support.' },
    { item: 'Confirmation that your applications, drivers and backup software support 26ai.' },
    { item: 'A test copy of the database that you’ve already upgraded.' },
  ],
  blastRadius: 'One container database and every pluggable database in it. All of them are offline during the upgrade.',
  productionWarning: 'Upgrade a restored copy first. It proves that your backup works, and tells you how long the real one will take.',
  sceneSlug: 'guide-oracle-26ai',
  variables: [
    { key: 'sid', label: 'Database SID', default: 'CDB1', pattern: '^[A-Za-z][A-Za-z0-9_]{0,11}$' },
    { key: 'oldHome', label: '21c Oracle home', default: '/u01/app/oracle/product/21.0.0/dbhome_1', pattern: '^/[A-Za-z0-9._/-]+$' },
    { key: 'newHome', label: '26ai Oracle home', default: '/u01/app/oracle/product/26.0.0/dbhome_1', pattern: '^/[A-Za-z0-9._/-]+$' },
    { key: 'work', label: 'Folder for AutoUpgrade', default: '/home/oracle/autoupgrade', pattern: '^/[A-Za-z0-9._/-]+$' },
  ],
  steps: [
    {
      key: 'check',
      title: 'Check the database is ready',
      diagramFocus: ['old'],
      why: 'These settings decide whether you can upgrade directly, and whether you’ll have the quick way back.',
      cli: { tool: 'other', code: "sqlplus / as sysdba <<'SQL'\nSELECT banner_full FROM v$version;\nSELECT name, cdb, log_mode, open_mode FROM v$database;\nSHOW PDBS\nSHOW PARAMETER compatible\nSHOW PARAMETER db_recovery_file_dest\nSELECT comp_name, version_full, status FROM dba_registry;\nSELECT COUNT(*) FROM dba_objects WHERE status = 'INVALID';\nSELECT policy_name FROM audit_unified_enabled_policies;\nSQL" },
      watchOut: 'If log_mode is NOARCHIVELOG or there’s no fast recovery area, set those up first: that needs a restart. Oracle no longer supports traditional auditing in 26ai, so move AUDIT settings to unified audit policies. If you use Transparent Data Encryption, AutoUpgrade needs the keystore password, which you load with its own -load_password option and never type into the configuration file.',
      verify: { expected: 'Version 21c, CDB is YES, ARCHIVELOG, COMPATIBLE at 19.0.0 or higher, a recovery area with free space, and every component VALID.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.full, S.compat, S.using],
    },
    {
      key: 'install',
      title: 'Install 26ai alongside',
      diagramFocus: ['fresh'],
      why: 'The new software goes in its own Oracle home. The database carries on running on 21c.',
      cli: { tool: 'other', code: 'mkdir -p {{newHome}} && cd {{newHome}}\nunzip -q /u01/stage/YOUR-26AI-GOLD-IMAGE.zip\n./runInstaller\n\n# then run the root.sh script it names, as root' },
      watchOut: 'Choose Set Up Software Only: don’t create a database. Install the newest release update, because it includes fixes for the upgrade itself. If the server runs Oracle Grid Infrastructure or RAC, upgrade that first. This guide doesn’t cover it.',
      verify: { shell: 'bash', code: '{{newHome}}/OPatch/opatch lspatches\n{{newHome}}/bin/sqlplus -V', expected: 'The release update you installed, and a 23.26 version number. That’s how 26ai identifies itself.' },
      rollback: 'Run {{newHome}}/deinstall/deinstall. Check the path twice: it must be the new home.',
      sources: [S.install, S.using],
    },
    {
      key: 'analyze',
      title: 'Run the analysis until it’s clean',
      diagramFocus: ['old', 'tool'],
      why: 'AutoUpgrade checks the live database and lists what needs fixing. It changes nothing in this mode.',
      cli: { tool: 'other', code: "mkdir -p {{work}} && cd {{work}}\ncat > upgrade.cfg <<'CFG'\nglobal.global_log_dir={{work}}/logs\nupg1.sid={{sid}}\nupg1.source_home={{oldHome}}\nupg1.target_home={{newHome}}\nupg1.restoration=yes\nupg1.drop_grp_after_upgrade=no\nCFG\n\n{{newHome}}/jdk/bin/java -jar autoupgrade.jar -version\n{{newHome}}/jdk/bin/java -jar autoupgrade.jar -config upgrade.cfg -mode analyze" },
      watchOut: 'Use the latest autoupgrade.jar from My Oracle Support, not the copy that came with the software. On Standard Edition, set restoration=no: there’s no quick way back, so your backup is the only one.',
      verify: { expected: 'The job finishes, and the report in the logs folder has no errors left. Read the warnings too.' },
      rollback: 'Nothing has changed in the database. Delete the work folder if you want to start again.',
      sources: [S.cli, S.params, S.using],
    },
    {
      key: 'backup',
      title: 'Back up',
      diagramFocus: ['old', 'backup'],
      why: 'The restore point protects you from a failed upgrade. It doesn’t protect you from a failed disk.',
      cli: { tool: 'other', code: "# in the maintenance window, with the applications stopped\nrman target / <<'RMAN'\nBACKUP DATABASE PLUS ARCHIVELOG TAG 'PRE26AI';\nBACKUP CURRENT CONTROLFILE TAG 'PRE26AI';\nLIST BACKUP SUMMARY TAG 'PRE26AI';\nRMAN\n\ncp -a {{oldHome}}/network/admin {{work}}/network-admin-21c" },
      watchOut: 'Copy the backup off the server. If you use encryption, back up the keystore too, separately from the data. Note any scheduled jobs you stop.',
      verify: { expected: 'RMAN finishes without errors, and lists the backup as available.' },
      rollback: 'A backup changes nothing. Start the applications again if you stop here.',
      sources: [S.using],
    },
    {
      key: 'deploy',
      title: 'Upgrade',
      diagramFocus: ['old', 'tool', 'fresh'],
      why: 'Deploy mode does all of it: checks, restore point, fixes, upgrade, recompiling and moving the settings to the new home.',
      cli: { tool: 'other', code: 'cd {{work}}\n{{newHome}}/jdk/bin/java -jar autoupgrade.jar -config upgrade.cfg -mode deploy\n\n# in its console:\n#   lsj            list the job\n#   status -job N  see its progress' },
      watchOut: 'Run it inside tmux or screen, so that a dropped connection doesn’t end your session. Don’t close the console while the job is running. If it stops with an error, fix the cause and run the same command again: it carries on from where it stopped.',
      verify: { shell: 'bash', code: "export ORACLE_HOME={{newHome}} ORACLE_SID={{sid}} PATH={{newHome}}/bin:$PATH\nsqlplus / as sysdba <<'SQL'\nSELECT version_full FROM v$instance;\nSHOW PDBS\nSELECT comp_name, version_full, status FROM dba_registry;\nSELECT name, guarantee_flashback_database FROM v$restore_point;\nSQL", expected: 'A 23.26 version, every pluggable database open READ WRITE, components VALID, and a guaranteed restore point.' },
      rollback: 'cd {{work}} && {{newHome}}/jdk/bin/java -jar autoupgrade.jar -config upgrade.cfg -restore -jobs followed by the job number. The database goes back to the restore point on 21c. Everything written since is lost.',
      sources: [S.cli, S.params, S.using],
    },
    {
      key: 'settle',
      title: 'Test, then close the way back',
      diagramFocus: ['fresh', 'apps'],
      why: 'The restore point uses more disk space every day, and the database stops if the recovery area fills up. So test quickly, and drop it once you’ve decided to stay.',
      cli: { tool: 'other', code: "sqlplus / as sysdba <<'SQL'\nSELECT name, space_limit/1024/1024/1024 AS limit_gb, space_used/1024/1024/1024 AS used_gb FROM v$recovery_file_dest;\nSELECT name FROM v$restore_point WHERE guarantee_flashback_database = 'YES';\nSQL\n\n# when you've decided to stay on 26ai, in sqlplus:\n# DROP RESTORE POINT the_name_shown_above;" },
      watchOut: 'Check /etc/oratab, the listener, scripts and your monitoring and backup jobs for the old home’s path. Leave COMPATIBLE where it is for a few weeks. Once you raise it you can’t downgrade, use the restore point or lower it again.',
      verify: { expected: 'The applications work, your slowest reports run as fast as before, a new RMAN backup succeeds from the 26ai home, and the recovery area has space.' },
      rollback: 'While the restore point exists, use the rollback in step 5. After you drop it, and as long as you haven’t raised COMPATIBLE, Oracle supports a downgrade to 21c that keeps new data. It needs 21.6 or later and a patch, so practise it first.',
      sources: [S.compat, S.down, S.params],
    },
  ],
  finalChecks: 'The database reports a 23.26 version, all pluggable databases are open, components are VALID, applications work, backups run from the new home, and the restore point is gone.',
  teardown: 'After a few weeks, raise COMPATIBLE as a separate change with its own backup, then remove the 21c home with its deinstall tool. Keep the PRE26AI backup for as long as your backup policy says.',
  related: {
    tools: ['database-storage-selector', 'sql-formatter', 'backup-retention-calculator'],
    walkthroughs: ['change-advisory-board'],
    articles: ['it-end-of-support-dates'],
    cheatSheets: [],
    guides: ['postgresql-major-upgrade-ubuntu', 'mysql-80-to-84-upgrade'],
  },
  nextSteps: [
    { label: 'IT end-of-support dates 2027', href: '/articles/it-end-of-support-dates' },
  ],
  faqs: [
    { question: 'When does Oracle Database 21c support end?', answer: 'On 31 July 2027. It’s an Innovation Release, so Oracle doesn’t offer Extended Support for it.' },
    { question: 'Can I go to 19c instead?', answer: 'Not as an upgrade, because 19c is older. You’d have to move the data with Data Pump into a new 19c database. 26ai is the usual choice.' },
    { question: 'Is 26ai the same as 23ai?', answer: 'Yes, it’s the newer name. That’s why the version number still starts with 23.' },
    { question: 'Do I have to use the AI features?', answer: 'No. An upgrade doesn’t turn them on for your applications.' },
    { question: 'What about Data Guard, RAC or Standard Edition?', answer: 'AutoUpgrade supports them, but the steps differ. This guide covers one Enterprise Edition database on one server, so use Oracle’s Upgrade Guide for the rest.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 23 Dec 2026 by build chat 2 (C2 proposal round 4, batch L) under the label-to-source check. Not run (no Oracle Database here), so somebody with a test database should try it. The upgrade guide was read in extracts, and the page on archive logging is from the 19c edition of the same guide. Oracle’s support policy PDF wasn’t opened: the dates agree across several sites that quote it, so open it at the next review. Ours, not Oracle’s: the readiness queries, the RMAN commands, copying network/admin, using the new home’s Java, tmux, the recovery area check, the few weeks’ wait before raising COMPATIBLE, and the 19c answer.',
}
