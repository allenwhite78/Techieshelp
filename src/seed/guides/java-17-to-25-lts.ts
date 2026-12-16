/**
 * Upgrade guide (roadmap C2 item 2.8): move a Java app from JDK 17 to JDK 25 LTS. Unlocks the /end-of-support/oracle-jdk
 * page.
 * Written under the label-to-source check (npm run guides:labels).
 * Sources checked 15 Dec 2026:
 * - Oracle Java SE Support Roadmap (updated 20 Oct 2026): 8, 11, 17, 21 and 25 are LTS; 17 Premier Support to September
 *   2026, Extended to September 2029; 21 to September 2028 / 2031; 25 to September 2030 / 2033 ("or later"); next LTS
 *   is 29 in September 2027. Oracle JDK 25 is under a free use licence for all users; its updates after September 2028
 *   are planned under the OTN licence. Oracle JDK 17 updates from 15 Oct 2024 and 21 updates from 20 Oct 2026 are under
 *   the OTN licence; users wanting permissive licensing should move to Oracle JDK 25 or later. Open source builds at
 *   jdk.java.net.
 * - Oracle JDK Migration Guide 25, Preparing for Migration: run the app on the new JDK before recompiling and watch for
 *   warnings; update third-party libraries and Maven or Gradle; compile with --release instead of -source/-target;
 *   jdeps -jdkinternals finds JDK internal API use; jdeps is static, so reflection isn't seen.
 * - Significant changes: JDK 18 UTF-8 by default (JEP 400), finalization deprecated for removal; JDK 21 warnings on
 *   dynamically loaded agents (JEP 451); JDK 24 Security Manager permanently disabled (JEP 486), warnings on
 *   sun.misc.Unsafe memory-access methods (JEP 498) and on JNI (JEP 472); JDK 25 the experimental Graal JIT removed.
 * - jdeprscan and jdeps tool references: --release, --for-removal, --class-path; -jdkinternals / --jdk-internals.
 * - systemctl manual: edit --full reloads the configuration afterwards; cat shows the unit files.
 * Run here with OpenJDK 21.0.13 and 25.0.5 (Ubuntu 24.04 packages): a jar built with --release 17 that overrides
 *   finalize(), calls new URL(String) and sun.misc.Unsafe.allocateMemory: jdeprscan --release 25 --for-removal reported
 *   finalize() (forRemoval=true); jdeps --jdk-internals reported sun.misc.Unsafe; running on 25 printed the "terminally
 *   deprecated method in sun.misc.Unsafe" warning; it ran without warnings on 21. Installing openjdk-25-jdk-headless
 *   switched /usr/bin/java to 25 through update-alternatives.
 */
import type { GuideSeed } from '.'

const S = {
  roadmap: { title: 'Oracle Java SE Support Roadmap (Oracle)', url: 'https://www.oracle.com/java/technologies/java-se-support-roadmap.html' },
  prepare: { title: 'Preparing for Migration, JDK 25 Migration Guide (Oracle)', url: 'https://docs.oracle.com/en/java/javase/25/migrate/preparing-migration.html' },
  ch18: { title: 'Significant Changes in JDK 18 (Oracle)', url: 'https://docs.oracle.com/en/java/javase/24/migrate/significant-changes-jdk-18.html' },
  ch21: { title: 'Significant Changes in JDK 21 (Oracle)', url: 'https://docs.oracle.com/en/java/javase/24/migrate/significant-changes-jdk-21.html' },
  ch24: { title: 'Significant Changes in JDK 24 (Oracle)', url: 'https://docs.oracle.com/en/java/javase/24/migrate/significant-changes-jdk-24.html' },
  ch25: { title: 'Significant Changes in JDK 25 (Oracle)', url: 'https://docs.oracle.com/en/java/javase/25/migrate/significant-changes-jdk-25.html' },
  jdeprscan: { title: 'The jdeprscan Command (Oracle)', url: 'https://docs.oracle.com/en/java/javase/25/docs/specs/man/jdeprscan.html' },
  jdeps: { title: 'The jdeps Command (Oracle)', url: 'https://docs.oracle.com/en/java/javase/25/docs/specs/man/jdeps.html' },
  systemctl: { title: 'systemctl (systemd manual)', url: 'https://www.freedesktop.org/software/systemd/man/latest/systemctl.html' },
}

export const java17To25Lts: GuideSeed = {
  slug: 'java-17-to-25-lts',
  title: 'Move a Java app from JDK 17 to JDK 25 LTS',
  summary: 'Oracle JDK 17’s Premier Support ended in September 2026, and its updates now come under Oracle’s OTN licence. Check what you run, read what changed between 17 and 25, scan the app with jdeprscan and jdeps, install JDK 25 beside 17, run and test on it, then switch the service over.',
  outcome: 'The app runs on JDK 25, the newest LTS release, with deprecated-for-removal and JDK-internal API use found and fixed, and JDK 17 kept for a quick rollback.',
  inShort: 'Oracle JDK 17’s Premier Support ended in September 2026, and Oracle JDK 17 updates released since October 2024 come under the OTN licence, which is free only for personal and development use. JDK 25 is the newest LTS: Oracle Premier Support runs to at least September 2030, and Oracle JDK 25 is free for all users. Read the significant changes from JDK 18 to 25, scan the app with jdeprscan --release 25 --for-removal and jdeps --jdk-internals, run it on JDK 25 and watch for new warnings, test, then point the service at JDK 25.',
  keyPoints: [
    { point: 'Oracle JDK 17’s Premier Support ended in September 2026; JDK 25 is supported to at least September 2030.' },
    { point: 'Oracle JDK 17 and 21 updates now come under the OTN licence; Oracle JDK 25 is free for all users.' },
    { point: 'JDK 24 permanently disabled the Security Manager and warns when sun.misc.Unsafe memory-access methods are used.' },
    { point: 'jdeprscan --release 25 --for-removal and jdeps --jdk-internals find code that will break.' },
    { point: 'Run the app on JDK 25 before recompiling, and update Maven or Gradle and your libraries.' },
  ],
  guideType: 'migrate',
  category: 'linux-devops',
  vendors: ['oracle'],
  product: 'Java SE',
  difficulty: 'intermediate',
  timeMinutes: 120,
  costNote: 'Free (Oracle JDK 25 and OpenJDK builds)',
  freeToTry: true,
  worksWith: 'JDK 17 to JDK 25 LTS on Linux with systemd (December 2026)',
  licences: 'Check the licence of the JDK build you use: Oracle JDK 17 updates are under the Oracle Technology Network licence.',
  roles: [{ role: 'Access to the app’s code, build and tests' }, { role: 'sudo on the server that runs it' }],
  prerequisites: [
    { item: 'An app running on JDK 17 as {{app}}.jar, started by a systemd service, here {{app}}.service, with a test suite.' },
    { item: 'A test server you can install JDK 25 on.' },
  ],
  blastRadius: 'One app and the server it runs on.',
  productionWarning: 'Install JDK 25 and test on a test server first: libraries, agents and build plugins may need newer versions.',
  sceneSlug: 'guide-java-upgrade',
  variables: [
    { key: 'app', label: 'App name', default: 'orders-api', pattern: '^[a-z0-9-]{1,40}$' },
    { key: 'jdk', label: 'JDK 25 home', default: '/usr/lib/jvm/java-25-openjdk-amd64', pattern: '^/[A-Za-z0-9._/-]{1,120}$' },
  ],
  steps: [
    {
      key: 'check',
      title: 'Check what you run',
      diagramFocus: ['old'],
      why: 'JDK 8, 11, 17, 21 and 25 are the LTS releases. Oracle’s Premier Support for 17 ended in September 2026, and Oracle JDK 17 updates since October 2024 are under the OTN licence, free only for personal and development use.',
      cli: { tool: 'other', code: 'java -version' },
      watchOut: 'Check every place the app runs, including container base images and build servers, and note whose JDK build each one uses.',
      verify: { expected: 'A 17.x version, and a list of where the app runs and which JDK build it uses.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.roadmap],
    },
    {
      key: 'notes',
      title: 'Read what changed from JDK 18 to 25',
      diagramFocus: ['old', 'app'],
      why: 'Moving from 17 to 25 crosses eight releases. Oracle’s migration guide lists the significant changes in each.',
      portal: {
        settings: [
          { setting: 'JDK 18', value: 'UTF-8 is the default charset (JEP 400); finalization deprecated for removal' },
          { setting: 'JDK 21', value: 'Warnings when agents are loaded dynamically into a running JVM (JEP 451)' },
          { setting: 'JDK 24', value: 'Security Manager permanently disabled (JEP 486); warnings on sun.misc.Unsafe memory-access methods (JEP 498) and on JNI (JEP 472)' },
          { setting: 'JDK 25', value: 'The optional experimental Graal JIT compiler removed' },
        ],
      },
      watchOut: 'An app that reads or writes files without naming a charset may behave differently on a server whose default wasn’t UTF-8.',
      verify: { expected: 'A list of the changes that affect the app, with a fix for each.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.ch18, S.ch21, S.ch24, S.ch25],
    },
    {
      key: 'scan',
      title: 'Scan the app with jdeprscan and jdeps',
      diagramFocus: ['app'],
      why: 'jdeprscan lists Java SE APIs the app uses that a release deprecates, and --for-removal keeps only those marked for removal. jdeps --jdk-internals lists JDK internal APIs the app depends on.',
      cli: { tool: 'other', code: '{{jdk}}/bin/jdeprscan --release 25 --for-removal {{app}}.jar\n{{jdk}}/bin/jdeps --jdk-internals {{app}}.jar' },
      watchOut: 'Run them on your dependencies’ jars too. jdeps is static analysis, so internal APIs reached through reflection don’t show; if jdeprscan reports missing classes, add the dependencies with --class-path.',
      verify: { expected: 'No deprecated-for-removal or JDK internal API use left, or a fix planned for each.' },
      rollback: 'Nothing has changed; the scans only read the jar.',
      sources: [S.jdeprscan, S.jdeps, S.prepare],
    },
    {
      key: 'run',
      title: 'Run and test the app on JDK 25',
      diagramFocus: ['new', 'app'],
      why: 'Oracle’s advice is to run the app on the new JDK before recompiling, watch for new warnings, then build with --release rather than -source and -target.',
      cli: { tool: 'other', code: '{{jdk}}/bin/java -version\n{{jdk}}/bin/java -jar {{app}}.jar' },
      watchOut: 'Installing a JDK package can change which java the whole server uses by default; check java -version afterwards. Update Maven or Gradle, plugins, agents and libraries to versions that support JDK 25, then run the full test suite with JAVA_HOME={{jdk}}.',
      verify: { expected: '{{jdk}}/bin/java -version reports 25, the app starts with no new warnings, and the tests pass on JDK 25.' },
      rollback: 'Stop the test run; the service still uses JDK 17.',
      sources: [S.prepare, S.ch24],
    },
    {
      key: 'switch',
      title: 'Point the service at JDK 25',
      diagramFocus: ['new'],
      why: 'Change the service’s ExecStart to JDK 25’s java. systemctl edit --full reloads systemd’s configuration when the editor closes; then restart the service.',
      cli: { tool: 'other', code: 'sudo systemctl edit --full {{app}}.service\nsudo systemctl restart {{app}}.service\nsystemctl cat {{app}}.service | grep ExecStart' },
      watchOut: 'In the editor, change only the java path to {{jdk}}/bin/java. Keep JDK 17 installed until the app has run cleanly for a while.',
      verify: { expected: 'ExecStart uses {{jdk}}/bin/java and systemctl status {{app}}.service shows it active (running).' },
      rollback: 'Edit ExecStart back to the JDK 17 java and restart the service.',
      sources: [S.systemctl],
    },
  ],
  finalChecks: '{{app}} runs on JDK 25 from {{jdk}}, jdeprscan and jdeps report nothing left to fix, the tests pass on JDK 25, and JDK 17 is still installed for rollback until you retire it.',
  related: {
    tools: ['systemd-unit-generator', 'dockerfile-generator', 'cicd-pipeline-generator'],
    walkthroughs: ['change-advisory-board'],
    articles: ['it-end-of-support-dates'],
    cheatSheets: [],
    guides: ['nodejs-to-26-lts', 'python-310-to-313-upgrade'],
  },
  nextSteps: [
    { label: 'IT end-of-support dates 2027', href: '/articles/it-end-of-support-dates' },
    { label: 'Move a Python app from Python 3.10 to Python 3.13', href: '/guides/python-310-to-313-upgrade' },
  ],
  faqs: [
    { question: 'When did Oracle JDK 17 support end?', answer: 'Oracle’s Premier Support for Java SE 17 ended in September 2026. Extended Support, for Oracle customers, runs to at least September 2029.' },
    { question: 'Is Oracle JDK 25 free to use?', answer: 'Oracle says Oracle JDK 25 is under a free use licence for all users, and that updates released after September 2028 are planned under the OTN licence. Open source OpenJDK builds are at jdk.java.net.' },
    { question: 'Why JDK 25 and not JDK 21?', answer: 'JDK 25 is the newest LTS with support to at least September 2030, and Oracle JDK 21 updates from October 2026 are under the OTN licence. Oracle suggests moving to JDK 25 or later to keep a permissive licence.' },
    { question: 'What breaks most often going from 17 to 25?', answer: 'Libraries, agents and build plugins that haven’t been updated, code that relies on the Security Manager or JDK internal APIs, and code that assumed a default charset other than UTF-8.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 15 Dec 2026 by build chat 2 (roadmap item 2.8) under the label-to-source check, from Oracle’s Java SE Support Roadmap, the JDK 25 Migration Guide, the significant-changes pages for JDK 18, 21, 24 and 25, the jdeprscan and jdeps references and the systemctl manual. Run here with OpenJDK 21.0.13 and 25.0.5: jdeprscan --release 25 --for-removal, jdeps --jdk-internals and java -jar on JDK 25 behaved as described (finalize() flagged, sun.misc.Unsafe flagged and warned at run time). Oracle’s jdeprscan page shows --release with 6|7|8|9 in its synopsis; --release 25 is accepted by JDK 25’s jdeprscan (run here). Not run: systemctl edit on a real service, or a Maven or Gradle build. Ours, not Oracle’s: the systemd layout and <app>.jar, checking every place the app runs, the default-charset watch-out wording, scanning dependencies’ jars, the warning that a JDK package can change the default java (seen here with Ubuntu’s openjdk-25-jdk-headless and update-alternatives), changing only the ExecStart path, and keeping JDK 17 for rollback. Licence wording follows Oracle’s roadmap page; it isn’t legal advice.',
}
