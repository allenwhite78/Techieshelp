/**
 * Upgrade guide (roadmap C2 item 2.8): Debian 12 bookworm to Debian 13 trixie in place. Unlocks the /end-of-support/debian page.
 * Written under the label-to-source check (npm run guides:labels).
 * Sources checked 15 Dec 2026 (Debian 13 release notes on debian.org):
 * - Chapter 4 "Upgrades from Debian 12 (bookworm)": full backup strongly recommended, /home untouched; only upgrades from
 *   bookworm are supported (cat /etc/debian_version); dpkg --get-selections '*'; non-Debian packages with
 *   apt list '?narrow(?installed, ?not(?origin(Debian)))'; leftover config files find; dpkg --audit; apt-mark showhold;
 *   sources in deb822 /etc/apt/sources.list.d/debian.sources (trixie trixie-updates, main non-free-firmware, Signed-By,
 *   trixie-security) and old source files removed; apt update; space check apt -o APT::Get::Trivial-Only=true full-upgrade;
 *   stop monitoring such as monit; apt upgrade --without-new-pkgs; apt full-upgrade; run in screen or tmux; a kernel
 *   upgrade means a reboot; apt autoremove; apt list/purge '?obsolete' and '?config-files'; apt modernize-sources.
 * - Chapter 7 "Managing your bookworm system before the upgrade": apt update then apt full-upgrade to the latest bookworm
 *   point release.
 * - Chapter 5 "Issues to be aware of for trixie": remote SSH upgrades need OpenSSH 1:9.2p1-2+deb12u7 or later first;
 *   skip-upgrades unsupported; systemd-cryptsetup before rebooting with encrypted filesystems; udevadm test-builtin
 *   net_setup_link to check interface names; /tmp becomes a tmpfs after the reboot.
 * - Life cycle (debian.org/releases/trixie): full support to 9 Aug 2028, LTS to 30 Jun 2030.
 * Commands run here only where noted in reviewNotes.
 */
import type { GuideSeed } from '.'

const RN = 'https://www.debian.org/releases/trixie/release-notes'
const S = {
  upgrading: { title: 'Release notes: upgrades from Debian 12 (Debian)', url: `${RN}/upgrading.html` },
  oldstuff: { title: 'Release notes: managing your bookworm system before the upgrade (Debian)', url: `${RN}/old-stuff.en.html` },
  issues: { title: 'Release notes: issues to be aware of for trixie (Debian)', url: `${RN}/issues.html` },
  release: { title: 'Debian “trixie” release information (Debian)', url: 'https://www.debian.org/releases/trixie/' },
}

export const debian12To13Upgrade: GuideSeed = {
  slug: 'debian-12-to-13-upgrade',
  title: 'Upgrade Debian 12 (bookworm) to Debian 13 (trixie) in place',
  summary: 'Move a Debian 12 bookworm server to Debian 13 trixie with APT, following Debian’s release notes: back it up, bring bookworm up to date and tidy it, switch the APT sources to trixie, run the minimal then the full upgrade, check the things to do before rebooting, then clean up.',
  outcome: 'By the end the server runs Debian 13 on the trixie kernel, its APT sources are a single deb822 file for trixie, obsolete packages and leftover configuration are gone, and you have a backup from before the upgrade.',
  inShort: 'Debian 12 lost regular security support on 11 July 2026. Back up first. Update bookworm to its latest point release, remove third-party packages and holds, and check the package database. Replace the APT sources with a trixie debian.sources file, then run apt upgrade --without-new-pkgs followed by apt full-upgrade inside screen or tmux. Check encrypted disks and interface names before you reboot. After the reboot, remove obsolete packages and leftover configuration.',
  keyPoints: [
    { point: 'Debian only supports upgrading to 13 from Debian 12 with all its point releases installed; skipping releases isn’t supported.' },
    { point: 'Make a full backup first: the release notes describe no way back to bookworm.' },
    { point: 'Over SSH, update OpenSSH on bookworm first and run the upgrade inside screen or tmux.' },
    { point: 'Debian 13’s full support runs to 9 August 2028, then LTS to 30 June 2030.' },
    { point: 'After the reboot /tmp lives in memory (a tmpfs), capped at half the RAM.' },
  ],
  guideType: 'migrate',
  category: 'linux',
  vendors: ['debian'],
  product: 'Debian',
  difficulty: 'intermediate',
  timeMinutes: 90,
  costNote: 'Free',
  freeToTry: true,
  worksWith: 'Debian 12 bookworm to Debian 13 trixie (December 2026)',
  licences: 'None.',
  roles: [{ role: 'root on the server' }, { role: 'Access to the server’s console (in case it doesn’t come back on the network)' }],
  prerequisites: [
    { item: 'A Debian 12 server, here {{host}}, with Debian’s own APT sources.' },
    { item: 'A full backup or a VM snapshot you know how to restore.' },
    { item: 'A maintenance window: the new kernel needs a reboot.' },
  ],
  blastRadius: 'One server and every service on it. It reboots once at the end.',
  productionWarning: 'Upgrade a copy or a test server first, and stop monitoring tools such as monit that could restart services mid-upgrade.',
  sceneSlug: 'guide-debian-upgrade',
  variables: [
    { key: 'host', label: 'Server name', default: 'web01.contoso.example', pattern: '^[A-Za-z0-9.-]+$' },
    { key: 'iface', label: 'Network interface', default: 'enp1s0', pattern: '^[A-Za-z0-9_.-]+$' },
  ],
  steps: [
    {
      key: 'backup',
      title: 'Check the version and back up',
      diagramFocus: ['bookworm', 'backup'],
      why: 'Debian supports the upgrade to 13 only from Debian 12. The upgrade doesn’t touch /home, but Debian strongly recommends a full backup, and it’s your only way back.',
      cli: { tool: 'other', code: 'cat /etc/debian_version\ndpkg --get-selections \'*\' > ~/curr-pkgs.txt' },
      watchOut: 'If you manage packages with aptitude, back up /var/lib/aptitude/pkgstates too.',
      verify: { expected: 'A 12.x version, a backup or VM snapshot from today, and ~/curr-pkgs.txt saved with it.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.upgrading],
    },
    {
      key: 'prepare',
      title: 'Bring bookworm up to date and tidy it',
      diagramFocus: ['bookworm'],
      why: 'The upgrade assumes the latest bookworm point release and a “pure” Debian system. Third-party packages, holds and half-installed packages are the usual causes of a failed upgrade.',
      cli: { tool: 'other', code: "apt update\napt full-upgrade\napt list '?narrow(?installed, ?not(?origin(Debian)))'\napt-mark showhold\ndpkg --audit\nfind /etc -name '*.dpkg-*' -o -name '*.ucf-*' -o -name '*.merge-error'" },
      watchOut: 'If you’ll upgrade over SSH, this step must leave OpenSSH at 1:9.2p1-2+deb12u7 or later: an older bookworm OpenSSH can leave the server unreachable if the upgrade is interrupted.',
      verify: { shell: 'bash', code: 'dpkg -l openssh-server', expected: 'Version 1:9.2p1-2+deb12u7 or later; dpkg --audit and apt-mark showhold print nothing.' },
      rollback: 'These are ordinary bookworm updates; restore the backup if one breaks the server.',
      sources: [S.oldstuff, S.upgrading, S.issues],
    },
    {
      key: 'sources',
      title: 'Point APT at trixie',
      diagramFocus: ['bookworm', 'mirror'],
      why: 'APT installs from whatever its sources name. Debian’s release notes use one deb822 file for trixie, its updates and its security archive, and remove the old bookworm files.',
      cli: { tool: 'other', code: '# /etc/apt/sources.list.d/debian.sources\nTypes: deb\nURIs: https://deb.debian.org/debian\nSuites: trixie trixie-updates\nComponents: main non-free-firmware\nSigned-By: /usr/share/keyrings/debian-archive-keyring.gpg\n\nTypes: deb\nURIs: https://security.debian.org/debian-security\nSuites: trixie-security\nComponents: main non-free-firmware\nSigned-By: /usr/share/keyrings/debian-archive-keyring.gpg' },
      watchOut: 'Remove /etc/apt/sources.list and any old *.list files, so only the trixie sources are left.',
      verify: { shell: 'bash', code: 'apt update', expected: 'The trixie, trixie-updates and trixie-security indexes download with no errors.' },
      rollback: 'Put the bookworm sources back and run apt update. Nothing is installed from trixie until the next step.',
      sources: [S.upgrading],
    },
    {
      key: 'upgrade',
      title: 'Run the minimal, then the full upgrade',
      diagramFocus: ['bookworm', 'trixie'],
      why: 'Debian does the upgrade in two stages: upgrade what can be upgraded without new packages, then the full upgrade. Run it inside screen or tmux so a dropped connection doesn’t interrupt it.',
      cli: { tool: 'other', code: 'apt -o APT::Get::Trivial-Only=true full-upgrade\napt upgrade --without-new-pkgs\napt full-upgrade' },
      watchOut: 'The first command only checks there’s enough disk space; free space with apt clean if it says there isn’t. Stop monitoring tools such as monit first, so they don’t restart services mid-upgrade.',
      verify: { expected: 'apt full-upgrade finishes with no errors and no packages left unconfigured.' },
      rollback: 'Restore the backup or snapshot from step 1.',
      sources: [S.upgrading],
    },
    {
      key: 'reboot',
      title: 'Check before rebooting, then reboot',
      diagramFocus: ['trixie'],
      why: 'Trixie brings a new kernel, so the server needs a reboot. Encrypted filesystems need systemd-cryptsetup installed first, and interface names can change.',
      cli: { tool: 'other', code: 'apt install systemd-cryptsetup   # only if you use encrypted filesystems\nudevadm test-builtin net_setup_link /sys/class/net/{{iface}}\nreboot' },
      watchOut: 'If udevadm shows {{iface}} will get a different name, pin the old name with a systemd.link file before rebooting, or the network may not come up.',
      verify: { shell: 'bash', code: 'cat /etc/debian_version\nuname -r', expected: 'A 13.x version and the new trixie kernel.' },
      rollback: 'Use the console, or the trixie installer’s rescue mode, to recover; restore the backup if it won’t boot.',
      sources: [S.issues, S.upgrading],
    },
    {
      key: 'cleanup',
      title: 'Clean up after the upgrade',
      diagramFocus: ['trixie'],
      why: 'Packages that trixie no longer ships, and configuration left behind by removed packages, stay on the server until you remove them.',
      cli: { tool: 'other', code: "apt autoremove\napt list '?obsolete'\napt purge '?obsolete'\napt list '?config-files'\napt purge '?config-files'" },
      watchOut: 'Read each list before purging. If you kept any old-format sources, apt modernize-sources converts them to deb822. /tmp is now a tmpfs: files left there before the reboot are hidden, not deleted.',
      verify: { shell: 'bash', code: "apt list '?obsolete'", expected: 'Nothing listed apart from packages you chose to keep.' },
      rollback: 'Reinstall a package with apt if you removed one you still need.',
      sources: [S.upgrading, S.issues],
    },
  ],
  finalChecks: '{{host}} reports Debian 13 on the trixie kernel, APT lists only the trixie sources in debian.sources, the network and services are back, no obsolete packages remain, and monitoring is running again.',
  teardown: 'Once the server has run well on Debian 13 for a while, delete the pre-upgrade VM snapshot (snapshots grow and slow the disk).',
  related: {
    tools: ['systemd-unit-generator', 'cron-task-generator', 'chmod-calculator'],
    walkthroughs: ['change-advisory-board', 'vulnerability-management-lifecycle'],
    articles: ['it-end-of-support-dates'],
    cheatSheets: [],
    guides: ['ansible-first-playbook-ubuntu', 'rhel-8-to-9-leapp-upgrade'],
  },
  nextSteps: [
    { label: 'IT end-of-support dates 2027', href: '/articles/it-end-of-support-dates' },
    { label: 'Upgrade RHEL 8 to RHEL 9 in place', href: '/guides/rhel-8-to-9-leapp-upgrade' },
  ],
  faqs: [
    { question: 'When does Debian 12 support end?', answer: 'Regular Debian security support for Debian 12 ended on 11 July 2026. LTS, run by the Debian LTS team for fewer architectures, continues to 30 June 2028.' },
    { question: 'Can I upgrade straight from Debian 11 to Debian 13?', answer: 'No. Debian supports upgrades only from the previous release, so upgrade Debian 11 to 12 first, with all its point releases, then 12 to 13.' },
    { question: 'Is it safe to upgrade Debian over SSH?', answer: 'Yes, if you first update OpenSSH on bookworm to 1:9.2p1-2+deb12u7 or later and run the upgrade inside screen or tmux. Have console access ready in case.' },
    { question: 'How long is Debian 13 supported?', answer: 'Full Debian support until 9 August 2028, then Long Term Support until 30 June 2030.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 15 Dec 2026 by build chat 2 (roadmap item 2.8) under the label-to-source check, from the Debian 13 release notes (chapters 4, 5 and 7) and the trixie release page. Commands are Debian’s, shown without its # root prompt; run them as root. Not run here end to end (this workspace is Ubuntu 24.04, not a Debian 12 server). Run here with apt 2.8.4: the apt list pattern queries, apt-mark showhold, dpkg --audit and the find; the deb822 file parsed with apt-get --print-uris update (it lists the trixie, trixie-updates and trixie-security indexes for main and non-free-firmware). udevadm isn’t available here. The dpkg -l openssh-server check, the “only if you use encrypted filesystems” comment and the snapshot teardown are ours. Debian’s chapter gives the deb822 file but no editing command, so the guide shows the file.',
}
