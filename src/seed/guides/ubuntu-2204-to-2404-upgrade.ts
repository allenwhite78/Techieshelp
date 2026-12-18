/**
 * Upgrade guide (C2 proposal batch A, 18 Dec 2026): Ubuntu 22.04 LTS to 24.04 LTS in place. Fills /end-of-support/ubuntu.
 * Written under the label-to-source check (npm run guides:labels).
 * Sources checked 18 Dec 2026:
 * - Ubuntu Server docs, "How to upgrade your Ubuntu release": LTS to the next LTS only, no skipping; read the target's
 *   release notes; sudo apt update and sudo apt dist-upgrade -o APT::Get::Always-Include-Phased-Updates=true until
 *   nothing is left; reboot if /run/reboot-required exists; several GB of free space; third-party repositories and PPAs
 *   are disabled during the upgrade; back up; sudo do-release-upgrade (recommended on Server and cloud images);
 *   LTS-to-LTS upgrades are offered only after the first point release, -d forces it (not for production); summary
 *   "Continue [yN] Details [d]"; config file prompts (Y/I, N/O, D, Z; default keeps yours); remove obsolete packages;
 *   the system isn't upgraded until the reboot.
 * - Ubuntu 24.04 LTS release notes (Discourse): 22.04 users are offered the upgrade from 24.04.1; grub-pc and chrony
 *   prompts; APT sources move to deb822 /etc/apt/sources.list.d/ubuntu.sources; 1024-bit RSA repository keys warned;
 *   needrestart restarts services after library upgrades; OpenSSH socket activation reads sshd_config through a
 *   generator; tzdata-legacy for US/* zones; freeradius removed by the upgrader (LP #2114224); unprivileged user
 *   namespaces restricted by AppArmor.
 * - do-release-upgrade(8), noble: options -c (check only, result in the exit code), --allow-third-party, -d.
 * - ubuntu.com/about/release-cycle: 22.04 standard security maintenance to May 2027, ESM (Ubuntu Pro) to May 2032;
 *   24.04 standard to May 2029, ESM to May 2034.
 */
import type { GuideSeed } from '.'

const S = {
  howto: { title: 'How to upgrade your Ubuntu release (Ubuntu Server documentation)', url: 'https://ubuntu.com/server/docs/how-to/software/upgrade-your-release/' },
  notes: { title: 'Ubuntu 24.04 LTS (Noble Numbat) release notes (Ubuntu)', url: 'https://discourse.ubuntu.com/t/ubuntu-24-04-lts-noble-numbat-release-notes/39890' },
  man: { title: 'do-release-upgrade(8) manual page, noble (Ubuntu)', url: 'https://manpages.ubuntu.com/manpages/noble/man8/do-release-upgrade.8.html' },
  cycle: { title: 'The Ubuntu lifecycle and release cadence (Canonical)', url: 'https://ubuntu.com/about/release-cycle' },
}

export const ubuntu2204To2404Upgrade: GuideSeed = {
  slug: 'ubuntu-2204-to-2404-upgrade',
  title: 'Upgrade Ubuntu Server 22.04 LTS to 24.04 LTS in place',
  summary: 'Move an Ubuntu Server 22.04 LTS machine to 24.04 LTS with do-release-upgrade, following Ubuntu’s own steps: read the release notes, bring 22.04 fully up to date, check disk space and third-party sources, back up, run the upgrade, answer its prompts, reboot, then check what changed.',
  outcome: 'By the end the server runs Ubuntu 24.04 LTS, its APT sources are in the new ubuntu.sources format, the third-party sources you need are back, and you have a backup from before the upgrade.',
  inShort: 'Ubuntu 22.04’s standard security maintenance ends in May 2027 (Ubuntu Pro extends it to 2032). Upgrade one LTS at a time: read the 24.04 release notes, run apt update and apt dist-upgrade until nothing is left, reboot if asked, free several gigabytes, back up, then run sudo do-release-upgrade. Third-party repositories are switched off during the upgrade. Keep your own config files unless you know you need the new one, let it remove obsolete packages, and reboot. Afterwards re-enable the third-party sources you still need.',
  keyPoints: [
    { point: 'Ubuntu upgrades one LTS to the next only: 22.04 goes to 24.04, never straight to anything later.' },
    { point: 'The upgrade is only offered once 24.04’s first point release (24.04.1) is out, which it now is.' },
    { point: 'Third-party repositories and PPAs are commented out during the upgrade; plan to re-enable or replace them.' },
    { point: 'The server isn’t on 24.04 until it has rebooted at the end.' },
    { point: '22.04’s standard security maintenance runs to May 2027; 24.04’s runs to May 2029.' },
  ],
  guideType: 'migrate',
  category: 'linux',
  vendors: ['canonical'],
  product: 'Ubuntu Server',
  difficulty: 'intermediate',
  timeMinutes: 90,
  costNote: 'Free',
  freeToTry: true,
  worksWith: 'Ubuntu Server 22.04 LTS to 24.04 LTS (December 2026)',
  licences: 'None. Ubuntu Pro is optional and only extends security maintenance.',
  roles: [{ role: 'A user with sudo on the server' }, { role: 'Access to the server’s console (in case it doesn’t come back on the network)' }],
  prerequisites: [
    { item: 'An Ubuntu Server 22.04 LTS machine, here {{host}}.' },
    { item: 'A full backup or a VM snapshot you know how to restore.' },
    { item: 'A maintenance window: the upgrade asks questions and ends with a reboot.' },
  ],
  blastRadius: 'One server and every service on it. It reboots once at the end.',
  productionWarning: 'Upgrade a copy or a test server first. Services restart during the upgrade, and anything installed from a PPA or another third-party source may not work until you re-enable or replace it.',
  sceneSlug: 'guide-ubuntu-upgrade',
  variables: [
    { key: 'host', label: 'Server name', default: 'app01.contoso.example', pattern: '^[A-Za-z0-9.-]+$' },
  ],
  steps: [
    {
      key: 'notes',
      title: 'Read the 24.04 release notes and check the version',
      diagramFocus: ['jammy'],
      why: 'Ubuntu’s first step is to read the target release’s notes. Several changes in 24.04 can affect a server: APT sources move to a new file format, needrestart now restarts services after library updates, OpenSSH uses socket activation, and some packages need attention (freeradius is removed by the upgrader, and old US/* time zones move to tzdata-legacy).',
      cli: { tool: 'other', code: 'lsb_release -ds\ngrep -v "^#" /etc/update-manager/release-upgrades' },
      watchOut: 'If Prompt is set to never, the upgrader won’t offer a new release; set it to lts. Check your apps against the release notes’ known issues before going further.',
      verify: { expected: 'Ubuntu 22.04.x LTS, and Prompt=lts.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.howto, S.notes],
    },
    {
      key: 'update',
      title: 'Bring 22.04 fully up to date',
      diagramFocus: ['jammy', 'archive'],
      why: 'Ubuntu’s checklist starts from a fully updated system, including phased updates, so the upgrader isn’t also catching up on 22.04 fixes.',
      cli: { tool: 'other', code: 'sudo apt update\nsudo apt dist-upgrade -o APT::Get::Always-Include-Phased-Updates=true\nls /run/reboot-required && sudo reboot' },
      watchOut: 'Run the two apt commands again until there’s nothing left to update. Reboot only if /run/reboot-required exists.',
      verify: { shell: 'bash', code: 'sudo apt update && apt list --upgradable', expected: 'No packages listed as upgradable, and no /run/reboot-required.' },
      rollback: 'These are ordinary 22.04 updates; restore the backup if one breaks the server.',
      sources: [S.howto],
    },
    {
      key: 'prepare',
      title: 'Check disk space and third-party sources, then back up',
      diagramFocus: ['jammy', 'backup'],
      why: 'The upgrade can need several gigabytes. Third-party repositories and PPAs are commented out while it runs, so note which ones you’ll need afterwards. Ubuntu’s last check is a full backup.',
      cli: { tool: 'other', code: 'df -h / /boot\nls /etc/apt/sources.list.d/\nsudo do-release-upgrade -c' },
      watchOut: 'do-release-upgrade -c only checks whether a new release is available (the answer is in its exit code); it changes nothing. APT 2.8 in 24.04 warns about repositories signed with 1024-bit RSA keys, so check each third-party repository has a newer key or a 24.04 build.',
      verify: { expected: 'Several GB free on /, a list of the third-party sources you’ll re-enable, a backup or snapshot from today, and do-release-upgrade -c reporting that 24.04 LTS is available.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.howto, S.man, S.notes],
    },
    {
      key: 'upgrade',
      title: 'Run do-release-upgrade',
      diagramFocus: ['jammy', 'noble'],
      why: 'Ubuntu recommends do-release-upgrade on Server and cloud images because it handles the configuration changes between releases. It checks first and shows a summary before changing anything.',
      cli: { tool: 'other', code: 'sudo do-release-upgrade' },
      watchOut: 'At each modified config file it asks what to do: N or O keeps yours (the default), Y or I installs the new one, D shows the differences. On 24.04 expect prompts about the GRUB boot device and, if chrony is installed, its configuration. Don’t use -d on production: it upgrades to a development release.',
      verify: { expected: 'The summary is accepted with y, the package upgrade finishes, and you’re asked to remove obsolete packages and then to restart.' },
      rollback: 'Restore the backup or snapshot from step 3; Ubuntu doesn’t describe a way back to 22.04.',
      sources: [S.howto, S.notes, S.man],
    },
    {
      key: 'reboot',
      title: 'Remove obsolete packages and reboot',
      diagramFocus: ['noble'],
      why: 'Ubuntu offers to remove packages 24.04 no longer needs, then asks to restart. The system isn’t upgraded until that reboot.',
      cli: { tool: 'other', code: '# answer y to "Remove obsolete packages?" and to the restart prompt\nlsb_release -ds\nuname -r' },
      watchOut: 'Read the list of obsolete packages before agreeing. Have console access ready in case the server doesn’t come back on the network.',
      verify: { expected: 'Ubuntu 24.04.x LTS and a 24.04 kernel after the reboot.' },
      rollback: 'Use the console to recover, or restore the backup if it won’t boot.',
      sources: [S.howto],
    },
    {
      key: 'after',
      title: 'Check sources, services and what changed',
      diagramFocus: ['noble'],
      why: '24.04 keeps its APT sources in /etc/apt/sources.list.d/ubuntu.sources, needrestart now restarts affected services by itself, and some packages behave differently. Check the server does what it did before.',
      cli: { tool: 'other', code: 'cat /etc/apt/sources.list.d/ubuntu.sources\nls /etc/apt/sources.list.d/\nsystemctl --failed\nsudo apt update' },
      watchOut: 'Re-enable each third-party source you need, using its 24.04 (noble) build. If you rely on freeradius, reinstall it; if anything uses US/* time zones, install tzdata-legacy. Exclude services needrestart mustn’t restart in /etc/needrestart/needrestart.conf.',
      verify: { shell: 'bash', code: 'systemctl --failed', expected: 'No failed units, apt update shows no errors, and your applications respond.' },
      rollback: 'Reinstall a package with apt if one is missing; restore the backup if the server can’t be fixed.',
      sources: [S.notes],
    },
  ],
  finalChecks: '{{host}} reports Ubuntu 24.04 LTS on a 24.04 kernel, apt update runs cleanly with ubuntu.sources and the third-party sources you re-enabled, systemctl --failed is empty, and your monitoring sees the server and its services.',
  teardown: 'Once the server has run well on 24.04 for a while, delete the pre-upgrade VM snapshot (snapshots grow and slow the disk).',
  related: {
    tools: ['systemd-unit-generator', 'cron-task-generator', 'chmod-calculator'],
    walkthroughs: ['change-advisory-board', 'vulnerability-management-lifecycle'],
    articles: ['it-end-of-support-dates'],
    cheatSheets: [],
    guides: ['debian-12-to-13-upgrade', 'ansible-first-playbook-ubuntu', 'postgresql-ubuntu-automated-backups'],
  },
  nextSteps: [
    { label: 'IT end-of-support dates 2027', href: '/articles/it-end-of-support-dates' },
    { label: 'Patch Ubuntu servers with your first Ansible playbook', href: '/guides/ansible-first-playbook-ubuntu' },
  ],
  faqs: [
    { question: 'When does Ubuntu 22.04 support end?', answer: 'Standard security maintenance for Ubuntu 22.04 LTS ends in May 2027. Ubuntu Pro’s Expanded Security Maintenance extends it to May 2032.' },
    { question: 'Can I upgrade Ubuntu 20.04 straight to 24.04?', answer: 'No. Ubuntu upgrades one LTS to the next only, so go 20.04 to 22.04 first, then 22.04 to 24.04.' },
    { question: 'Why doesn’t do-release-upgrade offer 24.04?', answer: 'Check that /etc/update-manager/release-upgrades has Prompt=lts and that 22.04 is fully updated. LTS-to-LTS upgrades are only offered after the new release’s first point release; for 24.04 that’s 24.04.1, which is out.' },
    { question: 'What happens to my PPAs during the upgrade?', answer: 'do-release-upgrade comments out third-party repositories and PPAs. Re-enable each one afterwards with its 24.04 (noble) build, or replace it if there isn’t one.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 18 Dec 2026 by build chat 2 (C2 proposal batch A) under the label-to-source check, from the Ubuntu Server how-to, the 24.04 release notes, the do-release-upgrade man page and the release cycle page. Not run end to end (this workspace is already Ubuntu 24.04.5). Run here: do-release-upgrade --help (ubuntu-release-upgrader-core 1:24.04.29; the options match the man page); apt-get -s with -o APT::Get::Always-Include-Phased-Updates=true; /etc/update-manager/release-upgrades (Prompt=lts, and its comment explains never, normal and lts); /etc/apt/sources.list.d/ubuntu.sources is the 24.04 sources file. Ours, not Ubuntu’s: the lsb_release, grep, df, ls, systemctl --failed and apt list --upgradable checks, the “ls /run/reboot-required && sudo reboot” one-liner, and the snapshot teardown. Ubuntu’s pages don’t mention the extra SSH port the upgrader opens on remote sessions, so the guide only says to have console access.',
}
