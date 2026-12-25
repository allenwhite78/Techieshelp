/**
 * Upgrade guide (C2 proposal round 5, batch M): HAProxy 2.6 to 3.2 LTS on Debian or Ubuntu.
 * Brings the /end-of-support/haproxy page. Label-to-source checked (npm run guides:labels).
 * Sources checked 25 Dec 2026: HAProxy 2.6 and 3.2 configuration manuals, the project's Breaking changes wiki page, the
 * 3.3 announcement, and the source of the haproxy.debian.net instructions page.
 * Run here: 2.6.0, 3.2.0 and 3.4.0 built from source, the same configurations checked on each, and 2.6 to 3.2 and back
 * under constant requests.
 */
import type { GuideSeed } from '.'

const S = {
  doc26: { title: 'Configuration manual 2.6 (HAProxy)', url: 'https://docs.haproxy.org/2.6/configuration.html' },
  doc32: { title: 'Configuration manual 3.2 (HAProxy)', url: 'https://docs.haproxy.org/3.2/configuration.html' },
  breaking: { title: 'Breaking changes (HAProxy wiki)', url: 'https://github.com/haproxy/wiki/wiki/Breaking-changes' },
  home: { title: 'HAProxy releases and support dates (HAProxy)', url: 'https://www.haproxy.org/' },
  v33: { title: 'Announcing HAProxy 3.3 (HAProxy Technologies)', url: 'https://www.haproxy.com/blog/announcing-haproxy-3-3' },
  repo: { title: 'Debian and Ubuntu HAProxy packages, page source (GitHub)', url: 'https://github.com/vincentbernat/haproxy-debian-repository-wizard/blob/master/index.html' },
}

export const haproxy26To32Upgrade: GuideSeed = {
  slug: 'haproxy-26-to-32-upgrade',
  title: 'Upgrade HAProxy 2.6 to 3.2 LTS',
  summary: 'Move HAProxy from 2.6 to the 3.2 long-term release before 2.6 stops getting fixes in the second quarter of 2027: check your configuration against the new version without installing it, fix the lines it refuses, upgrade the standby first, and keep a quick way back.',
  outcome: 'By the end HAProxy runs 3.2 with the same sites behind it, and a configuration that also loads on 2.6, so going back is quick.',
  inShort: 'HAProxy 2.6 stops getting fixes in the second quarter of 2027, and only gets critical ones until then. Version 3.2 is a long-term release with fixes until the second quarter of 2030. Most configurations load unchanged, but a few old lines stop the new version from starting. The commonest is a health check with headers added to the end of option httpchk. You can find them all beforehand: unpack the new package into a temporary folder and use it to check your configuration. The corrected lines work on 2.6 too, so you can fix them first and upgrade later.',
  keyPoints: [
    { point: 'Check your configuration with the new version before you install it. Nothing needs to stop for that.' },
    { point: 'Fix the configuration while you’re still on 2.6. The replacements work on both versions.' },
    { point: 'Give every frontend and backend its own name. 3.2 only warns about shared names, but 3.3 and later refuse to start.' },
    { point: 'Restarting HAProxy drops a few requests. With two servers, upgrade the standby first.' },
  ],
  guideType: 'migrate',
  category: 'linux',
  vendors: ['haproxy'],
  product: 'HAProxy',
  difficulty: 'intermediate',
  timeMinutes: 60,
  costNote: 'Free',
  costGbp: 0,
  freeToTry: true,
  worksWith: 'HAProxy 2.6 to 3.2 on Debian or Ubuntu, with the packages from haproxy.debian.net or its Ubuntu archive (December 2026)',
  roles: [{ role: 'An account that can use sudo on the HAProxy server' }],
  prerequisites: [
    { item: 'HAProxy 2.6 installed from a package. If you built it yourself, build 3.2 the same way and skip step 3.' },
    { item: 'A list of the sites behind it, and a quick test for each one.' },
    { item: 'If you have a pair, know how traffic moves from one to the other.' },
  ],
  blastRadius: 'Every site and service behind this HAProxy server.',
  productionWarning: 'If this is your only HAProxy server, everything behind it is briefly unreachable while the package restarts it. Do it at a quiet time.',
  sceneSlug: 'guide-haproxy-32',
  variables: [
    { key: 'release', label: 'Debian release name', default: 'bookworm', pattern: '^[a-z]+$', help: 'Debian 12 is bookworm. Step 3 has the Ubuntu command' },
    { key: 'site', label: 'A site behind HAProxy', default: 'www.contoso.example', pattern: '^[A-Za-z0-9.-]+$' },
  ],
  steps: [
    {
      key: 'check',
      title: 'Record what you run, and back it up',
      diagramFocus: ['hap'],
      why: 'You need the exact package version to go back, and a list of today’s warnings. Each warning is a line that a later version may refuse.',
      cli: { tool: 'other', code: "haproxy -v\napt-cache policy haproxy\nsudo haproxy -c -V -f /etc/haproxy/haproxy.cfg\nsudo cp -a /etc/haproxy /etc/haproxy.before-3.2\nls /etc/haproxy /etc/haproxy.before-3.2" },
      watchOut: 'If your configuration is spread over several files or a folder, use the same -f options that your service uses. You can see them with systemctl cat haproxy.',
      verify: { expected: 'The version starts with 2.6, the check says the configuration is valid, and the two folders match.' },
      rollback: 'Nothing has changed. The copy is only a backup.',
      sources: [S.doc26, S.home],
    },
    {
      key: 'fix',
      title: 'Fix the lines newer versions refuse',
      diagramFocus: ['cfg'],
      why: 'These are safe to change now, because 2.6 already understands the replacements. That keeps the configuration change and the upgrade separate.',
      portal: {
        settings: [
          { setting: 'option httpchk with headers added after the version', value: 'Refused by 3.2. Use option httpchk on its own, then http-check send, as below' },
          { setting: 'A frontend and a backend with the same name', value: 'Warning in 3.2, refused from 3.3. Rename one, and update default_backend and use_backend' },
          { setting: 'Two servers with the same name in one backend', value: 'Deprecated in 3.1, refused from 3.3. Rename one' },
          { setting: 'A program section', value: 'Deprecated in 3.1, gone in 3.3. Start the program with systemd instead' },
          { setting: 'A mailers section', value: 'Deprecated in 3.1. From 3.3 it needs the Lua script that comes with HAProxy' },
        ],
      },
      cli: { tool: 'other', code: "# old:\n#   option httpchk HEAD / HTTP/1.1\\r\\nHost:\\ {{site}}\n# new, in the same backend:\n#   option httpchk\n#   http-check send meth HEAD uri / ver HTTP/1.1 hdr Host {{site}}\n\nsudo nano /etc/haproxy/haproxy.cfg\nsudo haproxy -c -V -f /etc/haproxy/haproxy.cfg\nsudo systemctl reload haproxy" },
      watchOut: 'Renaming a frontend or backend also changes its name in logs, statistics and dashboards. Update any alerts that use the old name.',
      verify: { expected: 'The check finds no errors, the health check warning has gone, and every server is still up on the statistics page.' },
      rollback: 'Copy haproxy.cfg back from /etc/haproxy.before-3.2 and reload.',
      sources: [S.doc26, S.breaking, S.v33],
    },
    {
      key: 'repo',
      title: 'Add the 3.2 packages',
      diagramFocus: ['repo'],
      why: 'Debian 12’s own package stays on 2.6. This repository is run by one of Debian’s HAProxy maintainers, and it has a separate section for each version.',
      cli: { tool: 'other', code: "# Debian:\nsudo install -d -m 755 /etc/apt/keyrings\nsudo curl -fsSL https://haproxy.debian.net/haproxy-archive-keyring.gpg -o /etc/apt/keyrings/haproxy-archive-keyring.gpg\necho \"deb [signed-by=/etc/apt/keyrings/haproxy-archive-keyring.gpg] https://haproxy.debian.net {{release}}-backports-3.2 main\" | sudo tee /etc/apt/sources.list.d/haproxy.list\n\n# Ubuntu, instead of the three commands above:\n# sudo add-apt-repository ppa:vbernat/haproxy-3.2\n\nsudo apt-get update" },
      watchOut: 'Don’t run a general apt upgrade between this step and step 5, in case it installs 3.2 before you’ve checked your configuration.',
      verify: { shell: 'bash', code: 'apt-cache policy haproxy', expected: 'The installed version is still 2.6, and a 3.2 version is listed.' },
      rollback: 'Delete /etc/apt/sources.list.d/haproxy.list and run sudo apt-get update.',
      sources: [S.repo],
    },
    {
      key: 'test',
      title: 'Check your configuration with 3.2, without installing it',
      diagramFocus: ['cfg', 'repo'],
      why: 'This unpacks the new program into a temporary folder and only asks it to read your configuration. The running HAProxy isn’t touched.',
      cli: { tool: 'other', code: "cd \"$(mktemp -d)\"\napt-get download 'haproxy=3.2.*'\ndpkg-deb -x haproxy_3.2*.deb new\nnew/usr/sbin/haproxy -v\nsudo new/usr/sbin/haproxy -c -V -f /etc/haproxy/haproxy.cfg" },
      watchOut: 'If the new program can’t start because a library is missing, do this check on a test server with 3.2 installed. Read the warnings as well as the errors: the next version may turn them into errors.',
      verify: { expected: 'The version starts with 3.2, and the check says the configuration is valid.' },
      rollback: 'Delete the temporary folder.',
      sources: [S.doc32, S.breaking],
    },
    {
      key: 'upgrade',
      title: 'Install 3.2, standby server first',
      diagramFocus: ['hap', 'repo'],
      why: 'Installing the package restarts HAProxy, and connections drop for a moment. On a pair, nobody notices if you upgrade the server that isn’t carrying traffic.',
      cli: { tool: 'other', code: "sudo apt-get install 'haproxy=3.2.*'\nhaproxy -v\nsudo systemctl status haproxy --no-pager" },
      watchOut: 'If apt asks about haproxy.cfg, keep your current version. If the two servers share stick tables through a peers section, don’t leave them on different versions for long.',
      verify: { shell: 'bash', code: 'curl -sI https://{{site}} | head -n 1\nsudo journalctl -u haproxy -n 30 --no-pager', expected: 'The version is 3.2, the service is running, the site answers as before, and the log has no errors.' },
      rollback: "Delete /etc/apt/sources.list.d/haproxy.list, run sudo apt-get update, then sudo apt-get install --allow-downgrades 'haproxy=2.6.*'. The corrected configuration works on 2.6, so you don’t need to change it back.",
      sources: [S.repo, S.doc32],
    },
    {
      key: 'finish',
      title: 'Test every site, then do the other server',
      diagramFocus: ['clients', 'hap', 'web'],
      why: 'A configuration can be valid and still behave differently. Check real traffic before you upgrade the server you’d fall back to.',
      portal: {
        settings: [
          { setting: 'Each site', value: 'Opens, signs in, and uploads a file if it can' },
          { setting: 'Statistics page', value: 'Every server is up and its health checks pass' },
          { setting: 'Certificates', value: 'The right one for each name' },
          { setting: 'Logs and monitoring', value: 'Still arriving, with the names you expect' },
        ],
      },
      watchOut: 'On a pair, move traffic to the upgraded server and watch it for a day before you upgrade the other.',
      verify: { expected: 'Every site passes its test, and error rates look the same as before.' },
      rollback: 'Move traffic back to the server that still runs 2.6, then use the rollback in step 5.',
      sources: [S.doc32],
    },
  ],
  finalChecks: 'Every HAProxy server runs 3.2, the configuration check shows no warnings you haven’t explained, and every site behind it works.',
  teardown: 'Delete /etc/haproxy.before-3.2 when you no longer need it. It may hold certificates and passwords. Version 3.2 gets fixes until the second quarter of 2030.',
  related: {
    tools: ['load-balancer-health-check-planner', 'sla-downtime-calculator'],
    walkthroughs: ['change-advisory-board'],
    articles: ['it-end-of-support-dates', 'load-balancer-health-checks'],
    cheatSheets: [],
    guides: ['debian-12-to-13-upgrade', 'automate-certificate-renewal'],
  },
  nextSteps: [
    { label: 'Automate certificate renewal', href: '/guides/automate-certificate-renewal' },
    { label: 'IT end-of-support dates 2027', href: '/articles/it-end-of-support-dates' },
  ],
  faqs: [
    { question: 'When does HAProxy 2.6 support end?', answer: 'In the second quarter of 2027. Until then it only gets critical fixes. Your Linux distribution may support its own 2.6 package for a different length of time.' },
    { question: 'Should I go to 3.2 or 3.4?', answer: 'Both are long-term releases. 3.2 gets fixes until the second quarter of 2030 and 3.4 until the second quarter of 2031. 3.4 is stricter: it refuses to start if a frontend and a backend share a name. Fix every warning from 3.2 first, and the later move is easy.' },
    { question: 'Can I jump straight from 2.6 to 3.2?', answer: 'Yes. You don’t need to install the versions in between. In our test one corrected configuration loaded on 2.6, 3.2 and 3.4.' },
    { question: 'Will the upgrade drop connections?', answer: 'Briefly, yes, on a single server. In our test, stopping 2.6 and starting 3.2 and then going back again lost 13 of about 4,700 requests. Upgrade a standby first if you have one.' },
    { question: 'What about Debian 13?', answer: 'Debian 13 comes with HAProxy 3.0, which gets fixes from the HAProxy project until the second quarter of 2029. If you plan to upgrade Debian soon, that may be all you need. Check your configuration first in the same way.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 25 Dec 2026 by build chat 2 (C2 proposal round 5, batch M) under the label-to-source check. Run here with 2.6.0, 3.2.0 and 3.4.0 built from the project’s source: the old httpchk line is a warning on 2.6 and a fatal error on 3.2; a frontend and backend with the same name is a warning on 3.2 and fatal on 3.4; the corrected configuration is valid on all three. Switched 2.6 to 3.2 and back under constant requests: 4,705 answered, 13 failed. The unpack-and-check commands were run with Ubuntu’s own 2.8 package. Not run: the haproxy.debian.net repository (it can’t be reached from here; its instructions were read from the page’s source on GitHub), the PPA, and the downgrade with apt. Ours, not HAProxy’s: checking with an unpacked package, the backup folder, standby first, and the wait of a day.',
}
