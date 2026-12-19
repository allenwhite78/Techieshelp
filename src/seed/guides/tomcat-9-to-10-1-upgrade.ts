/**
 * Upgrade guide (C2 proposal batch B, 19 Dec 2026): move a web app from Apache Tomcat 9.0 to Tomcat 10.1 (javax → jakarta).
 * Adds /end-of-support/tomcat. Written under the label-to-source check (npm run guides:labels).
 * Sources checked 19 Dec 2026:
 * - tomcat.apache.org, Tomcat 9.0.x end of support (announced 11 Feb 2026): support ends 31 March 2027; after that,
 *   releases are highly unlikely, 9.0-only bugs aren't fixed and security reports aren't checked against 9.0.x; download
 *   and documentation links are removed after 30 June 2027. A 9.1.x branch starts shortly before 31 March 2027 and runs to
 *   31 December 2030, without the APR/native connectors (Tomcat Native 1.3.x unsupported); users are strongly encouraged
 *   to consider a more recent Tomcat with the migration tool.
 * - tomcat.apache.org "Which version do I want?": 11.0 Java 17+, 10.1 Java 11+ (Servlet 6.0), 9.0 Java 8+ (Servlet 4.0);
 *   Tomcat 9 is the last version supporting Java EE.
 * - Migration guide 9.0 → 10.0: specification APIs moved from javax.* to jakarta.*; recompile or convert; Tomcat can
 *   convert Java EE apps placed in the Host legacyAppBase (default webapps-javaee) into appBase at deployment; the
 *   migration tool converts ahead of time; session persistence on restart off by default; UTF-8 in conf/web.xml;
 *   access log %D now microseconds; many system properties replaced by component attributes.
 * - Migration guide 10.0 → 10.1: Java 11 or later; APR connector removed; maxParameterCount default 10,000 → 1,000
 *   (10.1.8); Expires header no longer added with Cache-Control: private.
 * - Apache Tomcat migration tool for Jakarta EE (GitHub README): java -jar … <source> <destination>; packaged for
 *   Debian/Ubuntu as javax2jakarta; removes JAR signatures (warning logged); third-party content may be modified, so
 *   check its licence.
 */
import type { GuideSeed } from '.'

const S = {
  eos: { title: 'End of support for Apache Tomcat 9.0.x (Apache Tomcat)', url: 'https://tomcat.apache.org/tomcat-9.0.x-eos.html' },
  which: { title: 'Which version do I want? (Apache Tomcat)', url: 'https://tomcat.apache.org/whichversion.html' },
  mig10: { title: 'Migration guide: Tomcat 9.0.x to 10.0.x (Apache Tomcat)', url: 'https://tomcat.apache.org/migration-10.html' },
  mig101: { title: 'Migration guide: Tomcat 10.0.x to 10.1.x (Apache Tomcat)', url: 'https://tomcat.apache.org/migration-10.1.html' },
  tool: { title: 'Apache Tomcat migration tool for Jakarta EE (Apache, GitHub)', url: 'https://github.com/apache/tomcat-jakartaee-migration' },
}

export const tomcat9To101Upgrade: GuideSeed = {
  slug: 'tomcat-9-to-10-1-upgrade',
  title: 'Move a web app from Tomcat 9 to Tomcat 10.1 (javax to jakarta)',
  summary: 'Move a Java web app off Apache Tomcat 9.0 before its 31 March 2027 end of support: choose Tomcat 10.1 or the 9.1 stopgap, find the javax.* code, install Tomcat 10.1 on a new Ubuntu 24.04 server, convert the app with Apache’s migration tool (or rebuild it on jakarta.*), carry over the settings that changed, then test and switch over with Tomcat 9 kept for rollback.',
  outcome: 'By the end your web app runs on Tomcat 10.1 with Jakarta EE packages, its connector and session settings checked against what changed, and the Tomcat 9 server still there to switch back to.',
  inShort: 'Tomcat 9.0 support ends on 31 March 2027. Tomcat 10.1 and later use jakarta.* instead of javax.*, so a Tomcat 9 app fails on 10.1 until it is converted or rebuilt. Find the javax.* code, install Tomcat 10.1 (Java 11 or later) on a new server, convert the WAR with Apache’s migration tool (javax2jakarta on Ubuntu), deploy and test it, and check the settings that changed: no APR connector, a lower maxParameterCount, no session persistence by default. If you can’t move yet, Apache’s Tomcat 9.1 branch runs to the end of 2030.',
  keyPoints: [
    { point: 'Tomcat 9.0 support ends on 31 March 2027; security reports won’t be checked against it after that.' },
    { point: 'Tomcat 10.1 uses jakarta.* packages, so an unconverted Tomcat 9 app fails with ClassNotFoundException for javax.servlet classes.' },
    { point: 'Apache’s migration tool converts a WAR ahead of time; Tomcat can also convert apps dropped in webapps-javaee.' },
    { point: 'Tomcat 10.1 needs Java 11 or later and has no APR connector.' },
    { point: 'Tomcat 9.1, supported to 31 December 2030, is a stopgap with no namespace change.' },
  ],
  guideType: 'migrate',
  category: 'linux-devops',
  vendors: ['apache', 'canonical'],
  product: 'Apache Tomcat',
  difficulty: 'intermediate',
  timeMinutes: 90,
  costNote: 'Free',
  freeToTry: true,
  worksWith: 'Apache Tomcat 9.0 to 10.1 (10.1.63), Ubuntu Server 24.04 LTS packages tomcat10 and tomcat-jakartaee-migration (December 2026)',
  licences: 'None',
  roles: [{ role: 'A user with sudo on a new Ubuntu 24.04 server' }, { role: 'The app’s WAR file, and its developers for any code changes' }],
  prerequisites: [
    { item: 'A web app running on Tomcat 9.0, and its WAR file, here {{app}}.war.' },
    { item: 'A new Ubuntu Server 24.04 LTS machine for Tomcat 10.1, here {{newHost}}. Ubuntu 24.04 doesn’t package Tomcat 9, so the old server stays as it is.' },
    { item: 'A test plan for the app: the pages and features that must work.' },
  ],
  blastRadius: 'One web app. The Tomcat 9 server is untouched until you switch traffic.',
  productionWarning: 'Test the converted app fully before switching traffic. The migration tool rewrites class files and libraries, so frameworks and libraries that have their own Jakarta EE versions are better upgraded than converted.',
  sceneSlug: 'guide-tomcat-upgrade',
  variables: [
    { key: 'app', label: 'App name (WAR file name)', default: 'myapp', pattern: '^[A-Za-z0-9_-]+$' },
    { key: 'newHost', label: 'New Tomcat 10.1 server', default: 'app02.contoso.example', pattern: '^[A-Za-z0-9.-]+$' },
  ],
  steps: [
    {
      key: 'choose',
      title: 'Choose Tomcat 10.1, or 9.1 as a stopgap',
      diagramFocus: ['tc9'],
      why: 'Tomcat 9 is the last version that supports Java EE (javax.*). Tomcat 10.1 implements Jakarta EE (jakarta.*, Servlet 6.0) and needs Java 11 or later; Tomcat 11 needs Java 17. If the app can’t be changed before 31 March 2027, Apache’s 9.1.x branch carries Tomcat 9 to 31 December 2030 with minimal changes, but Apache strongly encourages moving to a newer Tomcat instead.',
      cli: { tool: 'other', code: '# on the Tomcat 9 server\n$CATALINA_HOME/bin/version.sh\njava -version' },
      watchOut: 'Tomcat 9.1 has no APR/native connectors and doesn’t support Tomcat Native 1.3.x. If you use those, move to the NIO connectors first, whichever way you go.',
      verify: { expected: 'Tomcat 9.0.x, the Java version the app runs on, and a decision: 10.1 (this guide) or 9.1 for now.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.eos, S.which],
    },
    {
      key: 'inventory',
      title: 'Find the javax code in the app',
      diagramFocus: ['tc9'],
      why: 'Tomcat 10 moved the specification APIs from javax.* to jakarta.* (javax.servlet to jakarta.servlet, javax.el to jakarta.el, javax.websocket to jakarta.websocket and so on). Any class that uses them has to be recompiled or converted.',
      cli: { tool: 'other', code: 'mkdir /tmp/{{app}}-check && cd /tmp/{{app}}-check\nunzip -q ~/{{app}}.war\ngrep -rlE "javax/(servlet|el|websocket)|javax\\.(servlet|el|websocket)" .\nls WEB-INF/lib' },
      watchOut: 'The grep finds the app’s own classes, JSPs and config files. Libraries in WEB-INF/lib are JAR files: check each framework and library for a Jakarta EE version, and plan to upgrade those rather than convert them.',
      verify: { expected: 'A list of files that use javax.servlet, javax.el or javax.websocket, and the libraries to check.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.mig10],
    },
    {
      key: 'install',
      title: 'Install Tomcat 10.1 on the new server',
      diagramFocus: ['tc10'],
      why: 'Ubuntu 24.04 packages Tomcat 10.1 as tomcat10, with Java from the default JRE. Tomcat 10.1 needs Java 11 or later.',
      cli: { tool: 'other', code: 'sudo apt update\nsudo apt install tomcat10\n/usr/share/tomcat10/bin/version.sh\nsystemctl status tomcat10' },
      watchOut: 'Ubuntu’s package runs Tomcat as the tomcat user with the base in /var/lib/tomcat10 (apps in /var/lib/tomcat10/webapps, config in /etc/tomcat10). Its service only allows writes to webapps, logs and conf/Catalina.',
      verify: { expected: 'Server version Apache Tomcat/10.1.x and a JVM version of 11 or later; tomcat10 active.' },
      rollback: 'sudo apt purge tomcat10 on the new server.',
      sources: [S.which, S.mig101],
    },
    {
      key: 'convert',
      title: 'Convert the app to jakarta',
      diagramFocus: ['tc10'],
      why: 'Apache’s migration tool for Jakarta EE rewrites javax.* references to jakarta.* in classes, string constants, configuration files, JSPs and TLDs, and writes a new WAR. Ubuntu packages it as javax2jakarta. Rebuilding the app against the Jakarta APIs is the long-term fix; the tool gets you there now.',
      cli: { tool: 'other', code: 'sudo apt install tomcat-jakartaee-migration\njavax2jakarta ~/{{app}}.war ~/{{app}}-jakarta.war\nmkdir /tmp/{{app}}-after && cd /tmp/{{app}}-after\nunzip -q ~/{{app}}-jakarta.war\ngrep -rlE "javax/(servlet|el|websocket)|javax\\.(servlet|el|websocket)" . || echo "no javax left"' },
      watchOut: 'The tool removes signatures from signed JARs (it logs a warning for each), and it changes third-party code, so check those libraries’ licences allow that before you distribute the result.',
      verify: { expected: 'Migration completed successfully, and the grep on the new WAR finds nothing.' },
      rollback: 'Delete the new WAR; the original is untouched.',
      sources: [S.tool, S.mig10],
    },
    {
      key: 'settings',
      title: 'Carry over settings, checking what changed',
      diagramFocus: ['tc10'],
      why: 'Some defaults and options changed between 9.0 and 10.1. Make your Tomcat 9 changes again in the new server.xml and context.xml, rather than copying the old files over.',
      portal: {
        breadcrumb: [{ item: '/etc/tomcat10' }, { item: 'server.xml and context.xml' }],
        settings: [
          { setting: 'Connectors', value: 'NIO only: the APR connector was removed in 10.1' },
          { setting: 'maxParameterCount', value: 'Now 1,000 by default (was 10,000); raise it on the Connector if forms send more' },
          { setting: 'Session persistence on restart', value: 'Off by default; turn it back on in context.xml if you relied on it' },
          { setting: 'Access log %D', value: 'Now microseconds; use %{ms}T for milliseconds' },
          { setting: 'Tomcat system properties', value: 'Many replaced by attributes on Connector, Context or Manager' },
        ],
      },
      watchOut: 'conf/web.xml now sets request and response encoding to UTF-8, and Tomcat no longer adds an Expires header when it adds Cache-Control: private for a CONFIDENTIAL transport guarantee. Test anything that depends on either.',
      verify: { expected: 'Every custom setting from the Tomcat 9 server.xml and context.xml is made again in the 10.1 files, or deliberately left out.' },
      rollback: 'Put back the packaged files from /usr/share/tomcat10/etc.',
      sources: [S.mig10, S.mig101],
    },
    {
      key: 'deploy',
      title: 'Deploy and test the converted app',
      diagramFocus: ['tc10', 'users'],
      why: 'Copying the WAR into webapps deploys it. An app that wasn’t converted fails as soon as a servlet loads, with ClassNotFoundException for javax.servlet classes; the converted one should answer normally.',
      cli: { tool: 'other', code: 'sudo install -o tomcat -g tomcat -m 640 ~/{{app}}-jakarta.war /var/lib/tomcat10/webapps/{{app}}.war\nsudo journalctl -u tomcat10 -n 50\ncurl -i http://localhost:8080/{{app}}/' },
      watchOut: 'Tomcat can also convert apps placed in webapps-javaee (its legacyAppBase) at deployment, but Ubuntu’s service can’t write there without a systemd override. Converting first, as above, is quicker and lets you check the result.',
      verify: { shell: 'bash', code: 'curl -s -o /dev/null -w "%{http_code}\\n" http://localhost:8080/{{app}}/', expected: 'The app’s normal response (200 or its usual redirect), no javax ClassNotFoundException in the log, and your test plan passing.' },
      rollback: 'Remove the WAR from webapps; Tomcat 9 is still serving users.',
      sources: [S.mig10],
    },
    {
      key: 'switch',
      title: 'Switch traffic and keep Tomcat 9 for rollback',
      diagramFocus: ['tc9', 'tc10', 'users'],
      why: 'Point users at {{newHost}} through your load balancer or DNS once the test plan passes. Keep the Tomcat 9 server until the app has run well on 10.1.',
      cli: { tool: 'other', code: '# after switching your load balancer or DNS to {{newHost}}\nsudo tail -f /var/log/tomcat10/localhost_access_log.*.txt' },
      watchOut: 'If users’ sessions were persisted on Tomcat 9, they won’t carry over to the new server; switch at a quiet time.',
      verify: { expected: 'Requests arrive in the Tomcat 10.1 access log and the app behaves as on Tomcat 9.' },
      rollback: 'Point the load balancer or DNS back at the Tomcat 9 server.',
      sources: [S.eos],
    },
  ],
  finalChecks: '{{newHost}} runs Tomcat 10.1 on Java 11 or later, {{app}} answers from it with no javax classes left, your custom settings are made again in the 10.1 config, users reach the new server, and the Tomcat 9 server is still available until you retire it.',
  teardown: 'After the app has run well on 10.1, retire the Tomcat 9 server, and plan to rebuild the app against the Jakarta APIs so future builds don’t need converting.',
  related: {
    tools: ['dockerfile-generator', 'systemd-unit-generator', 'cicd-pipeline-generator'],
    walkthroughs: ['change-advisory-board'],
    articles: ['it-end-of-support-dates'],
    cheatSheets: [],
    guides: ['java-17-to-25-lts', 'ubuntu-2204-to-2404-upgrade'],
  },
  nextSteps: [
    { label: 'Move a Java app from JDK 17 to JDK 25 LTS', href: '/guides/java-17-to-25-lts' },
    { label: 'IT end-of-support dates 2027', href: '/articles/it-end-of-support-dates' },
  ],
  faqs: [
    { question: 'When does Tomcat 9 support end?', answer: 'Apache ends support for Tomcat 9.0.x on 31 March 2027. Download and documentation links are removed after 30 June 2027, though releases stay in the archive.' },
    { question: 'Why does my Tomcat 9 app fail on Tomcat 10 with ClassNotFoundException javax.servlet?', answer: 'Tomcat 10 and later use the Jakarta EE packages (jakarta.servlet and so on) instead of javax.servlet. Convert the app with Apache’s migration tool or rebuild it against the Jakarta APIs.' },
    { question: 'What is Tomcat 9.1?', answer: 'A branch Apache starts shortly before 9.0.x ends, supported until 31 December 2030. It keeps the javax packages but drops the APR/native connectors. Apache recommends moving to a newer Tomcat rather than staying on it.' },
    { question: 'Should I move to Tomcat 10.1 or Tomcat 11?', answer: 'Both use jakarta packages. Tomcat 10.1 needs Java 11 or later and Tomcat 11 needs Java 17 or later, so pick 11 if the app already runs on Java 17.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 19 Dec 2026 by build chat 2 (C2 proposal batch B) under the label-to-source check, from tomcat.apache.org (9.0.x end-of-support announcement, Which version, the 10.0 and 10.1 migration guides) and the migration tool’s README. Run here on Ubuntu 24.04.5 with tomcat10 10.1.63 and tomcat-jakartaee-migration 1.0.7: a javax servlet WAR built against servlet-api 4.0.1 failed on 10.1 with ClassNotFoundException javax.servlet.http.HttpServlet (HTTP 500); javax2jakarta converted it (javap shows jakarta/servlet references) and it answered 200; the same WAR dropped in a webapps-javaee folder was converted at deployment and answered 200. The inventory grep finds the class before conversion and nothing after (GNU grep 3.11). version.sh and the tomcat10 unit file (ProtectSystem=strict, ReadWritePaths for webapps, logs and conf/Catalina) read from the installed package. Not run: the systemd service itself (no systemd here), the install command for the WAR and the access log path. Ours, not Apache’s: a new server rather than in place, the install -o tomcat copy, re-making settings rather than copying files, the cut-over and rollback, and the advice to upgrade libraries rather than convert them. Re-audit round 9 (19 Dec 2026): 21 items re-checked against freshly read sources and the installed tomcat10 package; 0 errors; the Expires watch-out now carries Apache’s CONFIDENTIAL transport-guarantee condition.',
}
