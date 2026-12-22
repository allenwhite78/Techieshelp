/**
 * Upgrade guide (C2 proposal round 3, batch H): AlmaLinux 9 to AlmaLinux 10 in place with ELevate (Leapp).
 * Brings the /end-of-support/almalinux page. Rocky Linux supports only a fresh install, so
 * the guide says so and points to Rocky's own procedure. Label-to-source checked (npm run guides:labels).
 * Sources checked 22 Dec 2026:
 * - AlmaLinux wiki, ELevate Quickstart: update and reboot, elevate-release package, leapp-upgrade and leapp-data-almalinux,
 *   leapp preupgrade, report and answer file, leapp upgrade, reboot into ELevate-Upgrade-Initramfs, checks, leftover el9
 *   packages, trial run in a sandbox, EPEL support, no Raspberry Pi.
 * - AlmaLinux wiki, ELevate Frequent Issues: resolv.conf symlink, GRUB_DEFAULT=saved, LEAPP_OVL_SIZE.
 * - AlmaLinux blog, 27 May 2025 (x86-64-v3 by default, extra x86-64-v2 build) and 26 May 2026 (10.2, i686 packages).
 * - almalinux.org/elevate: Rocky Linux no longer supported by ELevate since 3 Nov 2025.
 * - Rocky Linux docs: no in-place major upgrades; reinstall and restore; 9 active support to 31 May 2027, security 2032.
 * Not run: repo.almalinux.org can't be reached from here.
 */
import type { GuideSeed } from '.'

const S = {
  quick: { title: 'ELevate quickstart guide (AlmaLinux Wiki)', url: 'https://wiki.almalinux.org/elevate/ELevate-quickstart-guide' },
  issues: { title: 'ELevate frequent issues (AlmaLinux Wiki)', url: 'https://wiki.almalinux.org/elevate/ELevate-frequent-issues.html' },
  project: { title: 'ELevate your distribution (AlmaLinux)', url: 'https://almalinux.org/elevate' },
  v10: { title: 'Welcoming AlmaLinux OS 10 (AlmaLinux blog, 27 May 2025)', url: 'https://almalinux.org/blog/2025-05-27-welcoming-almalinux-10/' },
  v102: { title: 'AlmaLinux OS 9.8 and 10.2 (AlmaLinux blog, 26 May 2026)', url: 'https://almalinux.org/blog/2026-05-26-almalinux_98_and_102_stable/' },
  rocky: { title: 'Rocky supported version upgrades (Rocky Linux documentation)', url: 'https://docs.rockylinux.org/guides/update_versions/' },
  rockyReleases: { title: 'Rocky releases (Rocky Linux documentation)', url: 'https://docs.rockylinux.org/releases/' },
}

export const almalinux9To10Elevate: GuideSeed = {
  slug: 'almalinux-9-to-10-elevate',
  title: 'Upgrade AlmaLinux 9 to AlmaLinux 10 in place with ELevate',
  summary: 'Move an AlmaLinux 9 server to AlmaLinux 10 without reinstalling: check the processor, back up, run ELevate’s pre-upgrade report, clear what it finds, upgrade, then remove what version 9 left behind. Rocky Linux doesn’t support this, so the guide explains its route too.',
  outcome: 'By the end the server runs AlmaLinux 10 with its applications and settings in place and no forgotten version 9 packages, and you have a backup from before the upgrade.',
  inShort: 'AlmaLinux 9 leaves active support on 31 May 2027, then gets security fixes until 31 May 2032, so there’s time to plan. AlmaLinux’s ELevate tool upgrades 9 to 10 in place. Check that the processor supports x86-64-v3, take a full backup, and update version 9. Install ELevate, run leapp preupgrade, fix everything that blocks the upgrade, then run leapp upgrade and reboot with the console open. Rocky Linux supports only a fresh install of version 10, and ELevate no longer covers it.',
  keyPoints: [
    { point: 'ELevate supports AlmaLinux 9 to 10. Rocky Linux doesn’t support in-place upgrades between major versions.' },
    { point: 'Standard AlmaLinux 10 needs an x86-64-v3 processor. There’s a separate build for older x86-64-v2 ones.' },
    { point: 'The first pre-upgrade check usually fails. That’s normal: it’s your list of things to fix.' },
    { point: 'There’s no undo. Going back means restoring your backup or snapshot.' },
    { point: 'You need the server’s console, because SSH isn’t available while the packages change.' },
  ],
  guideType: 'migrate',
  category: 'linux',
  vendors: ['almalinux'],
  product: 'AlmaLinux OS',
  difficulty: 'advanced',
  timeMinutes: 120,
  costNote: 'Free (open source)',
  costGbp: 0,
  freeToTry: true,
  worksWith: 'AlmaLinux 9 to AlmaLinux 10 on 64-bit Intel and AMD servers (December 2026). Not Raspberry Pi',
  roles: [{ role: 'sudo or root on the server' }, { role: 'Access to its console, through your hypervisor, cloud provider or remote management card' }],
  prerequisites: [
    { item: 'An AlmaLinux 9 server, here {{host}}.' },
    { item: 'A test copy of it. AlmaLinux advises a trial run in a sandbox before you touch production.' },
    { item: 'Several gigabytes free on / and /var.' },
    { item: 'A maintenance window. The trial run tells you how long.' },
  ],
  blastRadius: 'One server and everything on it. It’s offline while the packages are upgraded.',
  productionWarning: 'Do the trial run first. Third-party software is what usually breaks, so check that each product you run supports Enterprise Linux 10.',
  sceneSlug: 'guide-almalinux-10',
  variables: [{ key: 'host', label: 'Server name', default: 'app01.contoso.example', pattern: '^[A-Za-z0-9.-]+$' }],
  steps: [
    {
      key: 'check',
      title: 'Check the server can run AlmaLinux 10',
      diagramFocus: ['alma9'],
      why: 'AlmaLinux 10 is built for newer processors. The other checks list what you’ve added to the server, which is where most problems come from.',
      cli: { tool: 'other', code: 'cat /etc/redhat-release\n/lib64/ld-linux-x86-64.so.2 --help | grep x86-64-v3\ndf -h / /var\ndnf repolist\nls -l /etc/resolv.conf\ngrep GRUB_DEFAULT /etc/default/grub' },
      watchOut: 'If x86-64-v3 isn’t listed as supported, a virtual machine may just be set to an older CPU type: change that first. On an older physical server, use AlmaLinux’s x86-64-v2 build, which has its own instructions on the AlmaLinux wiki.',
      verify: { expected: 'AlmaLinux release 9.x, a line ending “x86-64-v3 (supported, searched)”, free space, and a list of repositories you recognise.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.quick, S.v10],
    },
    {
      key: 'backup',
      title: 'Take a full backup',
      diagramFocus: ['alma9', 'backup'],
      why: 'The upgrade replaces the operating system on the same disk. If it goes wrong, a backup or snapshot is the only way back.',
      watchOut: 'For a virtual machine, shut it down and take a snapshot. If it runs a database, take a database dump as well and copy it off the server.',
      verify: { expected: 'A backup or snapshot from today, and you know how to restore it.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.quick],
    },
    {
      key: 'prepare',
      title: 'Update version 9 and install ELevate',
      diagramFocus: ['alma9', 'elevate'],
      why: 'ELevate needs a fully updated system. Its release package adds the repository and signing key, and the data package tells Leapp how AlmaLinux 10 differs from 9.',
      cli: { tool: 'other', code: 'sudo dnf update -y\nsudo reboot\n\n# after the reboot\nsudo dnf install -y https://repo.almalinux.org/elevate/elevate-release-latest-el$(rpm --eval %rhel).noarch.rpm\nsudo dnf install -y leapp-upgrade leapp-data-almalinux' },
      watchOut: 'Turn off configuration tools such as Puppet, Ansible schedules or Salt until you’ve finished, so they don’t change things halfway through.',
      verify: { shell: 'bash', code: 'rpm -q --whatprovides leapp-upgrade\nrpm -q leapp-data-almalinux\ncat /etc/redhat-release', expected: 'Both packages are installed, and the server is on the latest AlmaLinux 9 release.' },
      rollback: 'sudo dnf remove $(rpm -q --whatprovides leapp-upgrade) leapp-data-almalinux elevate-release',
      sources: [S.quick],
    },
    {
      key: 'preupgrade',
      title: 'Run the pre-upgrade check and fix what it finds',
      diagramFocus: ['elevate', 'report'],
      why: 'The check changes nothing. It writes a report of what would block the upgrade (inhibitors), and may ask you true or false questions.',
      cli: { tool: 'other', code: 'sudo leapp preupgrade\nsudo less /var/log/leapp/leapp-report.txt\n\n# if there are questions to answer, they are in this file\nsudo cat /var/log/leapp/answerfile' },
      watchOut: 'If the check can’t find mirrors.almalinux.org, /etc/resolv.conf is probably a symbolic link. Replace it with a normal file that has the same contents, then run the check again.',
      verify: { expected: 'You’ve run it again after each fix, and the report has no inhibitors left. You’ve read the high-risk items too.' },
      rollback: 'Undo any fix the usual way. The check itself installs nothing on your system.',
      sources: [S.quick, S.issues],
    },
    {
      key: 'upgrade',
      title: 'Upgrade and reboot',
      diagramFocus: ['elevate', 'alma10'],
      why: 'leapp upgrade downloads the new packages and adds a one-off boot entry. The reboot starts that entry, which upgrades everything and then restarts into AlmaLinux 10.',
      cli: { tool: 'other', code: '# make sure the one-off boot entry is used\nsudo sed -i \'s/^GRUB_DEFAULT=.*/GRUB_DEFAULT=saved/\' /etc/default/grub\n\n# UEFI servers:\nsudo grub2-mkconfig -o "$(readlink -e /etc/grub2-efi.cfg)"\n# BIOS servers:\n# sudo grub2-mkconfig -o "$(readlink -e /etc/grub2.cfg)"\n\nsudo leapp upgrade\nsudo reboot' },
      watchOut: 'Skip the GRUB lines if step 1 already showed GRUB_DEFAULT=saved. If leapp upgrade says it needs more space on /, make more room, or on XFS run export LEAPP_OVL_SIZE=4096 in a root shell and run it again from there. Open the console before you reboot, and don’t switch the server off, however long it takes. You should see a boot entry called ELevate-Upgrade-Initramfs.',
      verify: { shell: 'bash', code: 'cat /etc/redhat-release\nuname -r', expected: 'AlmaLinux release 10.x, and a kernel with el10 in its name.' },
      rollback: 'Restore the backup or snapshot from step 2. There’s no way back to version 9 in place.',
      sources: [S.quick, S.issues],
    },
    {
      key: 'cleanup',
      title: 'Check the server and tidy up',
      diagramFocus: ['alma10'],
      why: 'Packages with no version 10 equivalent are left behind, and get no more updates. Leapp also puts SELinux into permissive mode for the upgrade, so check that it’s enforcing again.',
      cli: { tool: 'other', code: 'rpm -qa | grep el9 | sort\nsudo less /var/log/leapp/leapp-upgrade.log\nsystemctl --failed\ngetenforce\nsudo dnf repolist\nsudo dnf upgrade' },
      watchOut: 'Look up each leftover package before you remove it, because your applications may need it. Add third-party repositories back in their Enterprise Linux 10 versions. If getenforce says Permissive, look for denials with ausearch -m AVC -ts boot, then set SELINUX=enforcing in /etc/selinux/config and reboot.',
      verify: { expected: 'No failed services, no version 9 packages you can’t explain, getenforce says Enforcing, and your applications work.' },
      rollback: 'Restore the backup or snapshot if an application can’t run on version 10. Anything written since is lost.',
      sources: [S.quick],
    },
  ],
  finalChecks: '{{host}} runs AlmaLinux 10 on an el10 kernel, has no failed services or unexplained el9 packages, gets updates from version 10 repositories, and has SELinux enforcing. Your applications, backups and monitoring all work.',
  teardown: 'After a week or two without problems, delete the snapshot: snapshots grow and slow the disk. Keep the backup for as long as you normally would.',
  related: {
    tools: ['systemd-unit-generator', 'cron-task-generator', 'chmod-calculator'],
    walkthroughs: ['change-advisory-board', 'vulnerability-management-lifecycle'],
    articles: ['it-end-of-support-dates'],
    cheatSheets: [],
    guides: ['rhel-9-to-10-leapp-upgrade', 'debian-12-to-13-upgrade', 'ansible-first-playbook-ubuntu'],
  },
  nextSteps: [
    { label: 'Upgrade RHEL 9 to RHEL 10 in place', href: '/guides/rhel-9-to-10-leapp-upgrade' },
    { label: 'IT end-of-support dates 2027', href: '/articles/it-end-of-support-dates' },
  ],
  faqs: [
    { question: 'Can I upgrade Rocky Linux 9 to 10 in place?', answer: 'Not in a way Rocky Linux supports. Its documentation says to install version 10 fresh: save lists of your users, repositories and packages, back up your data and settings, install, then put them back. ELevate used to cover Rocky Linux, but dropped it on 3 November 2025.' },
    { question: 'When does AlmaLinux 9 support end?', answer: 'Active support ends on 31 May 2027. Security fixes carry on until 31 May 2032, so you don’t have to rush. Rocky Linux 9 has the same dates.' },
    { question: 'What if my processor is too old for AlmaLinux 10?', answer: 'AlmaLinux publishes a second build of version 10 for x86-64-v2 processors, and ELevate can upgrade to it. The steps differ, so follow the AlmaLinux wiki. RHEL 10 and Rocky Linux 10 don’t offer this.' },
    { question: 'Does AlmaLinux 10 run 32-bit software?', answer: 'Yes, up to a point. RHEL 10 removed 32-bit packages, but AlmaLinux has provided them again since 10.2. There’s no 32-bit kernel or installer.' },
    { question: 'Is an in-place upgrade better than a new server?', answer: 'It’s quicker when a server has a lot of local settings. If you build servers from code, or this one has years of leftovers, a new AlmaLinux 10 server is cleaner and gives you an easy way back.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 22 Dec 2026 by build chat 2 (C2 proposal round 3, batch H) under the label-to-source check. Not run: repo.almalinux.org can’t be reached from here. Commands follow AlmaLinux’s quickstart, with dnf for yum and https for its http package address. The proposal had one guide for AlmaLinux and Rocky Linux; Rocky supports only a fresh install, so it’s covered in the summary and FAQs. Ours, not AlmaLinux’s: the pre-checks in step 1, the disk space line, pausing configuration tools, the removal command, the services, SELinux and repository checks in step 6 (Red Hat documents that Leapp leaves SELinux permissive), the database dump, the teardown timing and the last FAQ.',
}
