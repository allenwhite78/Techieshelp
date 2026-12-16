/**
 * Upgrade guide (roadmap C2 item 2.8): RHEL 8.10 to RHEL 9 in place with Leapp. Brings the /end-of-support/rhel page.
 * Written under the label-to-source check (npm run guides:labels).
 * Sources checked 15 Dec 2026 (docs.redhat.com, "Upgrading from RHEL 8 to RHEL 9"):
 * - Supported upgrade paths: source RHEL 8.10; targets 9.6 (EUS), 9.8 (EUS) and 9.9 for standard RHEL; no direct
 *   RHEL 7 to 9 (7 to 8 first). Planning: in-place is the recommended and supported way; BIOS can't switch to UEFI.
 * - Preparing: back up first (Relax-and-Recover, a VM snapshot; LVM snapshots alone may not be enough);
 *   subscription-manager status; repos --enable rhel-8-for-x86_64-baseos-rpms --enable
 *   rhel-8-for-x86_64-appstream-rpms; release --set 8.10; dnf versionlock clear; dnf install leapp-upgrade; dnf update;
 *   reboot; disable Puppet, Salt or Chef agents; disable antivirus and health checks such as IPMI watchdogs; move
 *   legacy network-scripts to NetworkManager dispatcher scripts.
 * - Reviewing the pre-upgrade report: leapp preupgrade --target <version>; /var/log/leapp/leapp-report.txt;
 *   /var/log/leapp/answerfile; leapp answer --section <section>.<field>=<answer> (example check_vdo.confirm=True);
 *   preupgrade makes no changes and can be run again.
 * - Performing the upgrade: leapp upgrade --target <version>, then reboot; the system boots a RHEL 9 initramfs,
 *   Leapp upgrades the packages and reboots again.
 * - Verifying: the leapp_resume check, cat /etc/redhat-release, uname -r (.el9, not earlier than 5.14.0),
 *   subscription-manager list --installed, subscription-manager release.
 * - Post-upgrade tasks: dnf config-manager --save --setopt exclude=''; the rpm -qa | grep -e '\.el[78]' search and
 *   dnf remove; dnf remove leapp-deps-el9 leapp-repository-deps-el9; rm -rf /var/log/leapp /root/tmp_leapp_py3
 *   /var/lib/leapp; SELinux back to enforcing.
 * Not run here (no RHEL subscription).
 */
import type { GuideSeed } from '.'

const D = 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/upgrading_from_rhel_8_to_rhel_9'
const S = {
  paths: { title: 'Supported upgrade paths (Red Hat)', url: `${D}/con_supported-upgrade-paths_upgrading-from-rhel-8-to-rhel-9` },
  plan: { title: 'Planning an upgrade to RHEL 9 (Red Hat)', url: `${D}/planning-an-upgrade-to-rhel-9_upgrading-from-rhel-8-to-rhel-9` },
  prepare: { title: 'Preparing for the upgrade (Red Hat)', url: `${D}/assembly_preparing-for-the-upgrade_upgrading-from-rhel-8-to-rhel-9` },
  report: { title: 'Reviewing the pre-upgrade report (Red Hat)', url: `${D}/reviewing-the-pre-upgrade-report_upgrading-from-rhel-8-to-rhel-9` },
  upgrade: { title: 'Performing the upgrade (Red Hat)', url: `${D}/performing-the-upgrade_upgrading-from-rhel-8-to-rhel-9` },
  verify: { title: 'Verifying the post-upgrade state (Red Hat)', url: `${D}/verifying-the-post-upgrade-state_upgrading-from-rhel-8-to-rhel-9` },
  post: { title: 'Performing post-upgrade tasks on the RHEL 9 system (Red Hat)', url: `${D}/performing-post-upgrade-tasks-on-the-rhel-9-system_upgrading-from-rhel-8-to-rhel-9` },
}

export const rhel8To9LeappUpgrade: GuideSeed = {
  slug: 'rhel-8-to-9-leapp-upgrade',
  title: 'Upgrade RHEL 8 to RHEL 9 in place with Leapp',
  summary: 'Move a Red Hat Enterprise Linux 8.10 server to RHEL 9 in place with Red Hat’s Leapp tool: back it up, prepare the RHEL 8 system, run the pre-upgrade report and clear its inhibitors, upgrade, check the result, then remove what RHEL 8 left behind.',
  outcome: 'By the end the server runs a supported RHEL 9 release on an .el9 kernel, with no leftover RHEL 8 packages or Leapp data, and you have a backup from before the upgrade in case you need to go back.',
  inShort: 'Back up the server first, because Leapp has no undo. Update to RHEL 8.10 with the BaseOS and AppStream repositories, lock the release to 8.10, install leapp-upgrade, update and reboot. Run leapp preupgrade, fix every inhibitor in /var/log/leapp/leapp-report.txt, then run leapp upgrade with the same target and reboot. Check /etc/redhat-release and uname -r, then remove leftover .el8 packages and Leapp data and turn SELinux back to enforcing.',
  keyPoints: [
    { point: 'Red Hat recommends and supports the in-place upgrade with Leapp; it starts from RHEL 8.10.' },
    { point: 'There’s no undo: back up with Relax-and-Recover or a VM snapshot before you start.' },
    { point: 'leapp preupgrade doesn’t change the system’s configuration, so run it as often as you need until no inhibitors remain.' },
    { point: 'A BIOS system stays on BIOS; for UEFI on RHEL 9, install fresh instead.' },
    { point: 'RHEL 9 drops the legacy network-scripts; move any custom ones to NetworkManager first.' },
  ],
  guideType: 'migrate',
  category: 'linux',
  vendors: ['redhat'],
  product: 'Red Hat Enterprise Linux',
  difficulty: 'advanced',
  timeMinutes: 120,
  costNote: 'Needs an active RHEL subscription',
  freeToTry: false,
  worksWith: 'RHEL 8.10 to RHEL 9 (December 2026)',
  licences: 'A Red Hat Enterprise Linux subscription for the server.',
  roles: [{ role: 'root on the server' }, { role: 'Access to the server’s console (in case it doesn’t come back on the network)' }],
  prerequisites: [
    { item: 'A RHEL 8 server registered with Red Hat Subscription Manager, here {{host}}.' },
    { item: 'A backup you’ve tested: Relax-and-Recover or a VM snapshot.' },
    { item: 'A maintenance window: the upgrade reboots the server at least twice.' },
  ],
  blastRadius: 'One server, which is offline during the upgrade reboots. Everything on it is affected.',
  productionWarning: 'Upgrade a copy or a test server first, and disable Puppet, Salt or Chef agents, antivirus and any watchdog that might reboot the server mid-upgrade.',
  sceneSlug: 'guide-rhel-leapp',
  variables: [
    { key: 'host', label: 'Server name', default: 'app01.contoso.example', pattern: '^[A-Za-z0-9.-]+$' },
    { key: 'target', label: 'RHEL 9 target release', default: '9.8', pattern: '^9\\.[0-9]+$' },
  ],
  steps: [
    {
      key: 'plan',
      title: 'Check the path and back up',
      diagramFocus: ['rhel8', 'backup'],
      why: 'Leapp replaces RHEL 8 with RHEL 9 on the same server, so there’s no undo. A backup or snapshot is your way back. Red Hat lists which RHEL 9 releases each upgrade can target; pick one from that table.',
      portal: {
        settings: [
          { setting: 'Source', value: 'RHEL 8.10' },
          { setting: 'Target', value: '{{target}}: 9.6 (EUS), 9.8 (EUS) or 9.9, from Red Hat’s supported upgrade paths table' },
          { setting: 'Backup', value: 'Relax-and-Recover or a VM snapshot (LVM snapshots alone may not be enough)' },
        ],
      },
      watchOut: 'If the server boots with BIOS and you want UEFI on RHEL 9, install RHEL 9 fresh instead. An in-place upgrade can’t switch.',
      verify: { expected: 'A backup or snapshot from today that you know how to restore.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.paths, S.plan, S.prepare],
    },
    {
      key: 'prepare',
      title: 'Prepare the RHEL 8 system',
      diagramFocus: ['rhel8'],
      why: 'Leapp needs the system on RHEL 8.10 with the BaseOS and AppStream repositories, no version locks, and the latest updates.',
      cli: { tool: 'other', code: 'sudo subscription-manager status\nsudo subscription-manager repos --enable rhel-8-for-x86_64-baseos-rpms --enable rhel-8-for-x86_64-appstream-rpms\nsudo subscription-manager release --set 8.10\nsudo dnf versionlock clear\nsudo dnf install leapp-upgrade\nsudo dnf update\nsudo reboot' },
      watchOut: 'Before the next step, disable Puppet, Salt or Chef agents, antivirus and health checks such as IPMI watchdogs until the upgrade is done, and move any custom network-scripts to a NetworkManager dispatcher script; RHEL 9 doesn’t support them.',
      verify: { shell: 'bash', code: 'cat /etc/redhat-release', expected: 'Red Hat Enterprise Linux release 8.10.' },
      rollback: 'These are ordinary RHEL 8 updates; restore the backup if one breaks the server.',
      sources: [S.prepare],
    },
    {
      key: 'preupgrade',
      title: 'Run the pre-upgrade report',
      diagramFocus: ['rhel8', 'report'],
      why: 'leapp preupgrade checks the system and writes a report without changing its configuration (it uses up to about 4 GB in /var/lib/leapp). Inhibitors in the report stop the upgrade until you fix them, and some need an answer in the answer file.',
      cli: { tool: 'other', code: 'sudo leapp preupgrade --target {{target}}\nsudo less /var/log/leapp/leapp-report.txt\n# answer a question it asks, for example:\nsudo leapp answer --section check_vdo.confirm=True' },
      watchOut: 'Run leapp preupgrade again after each fix, until the report has no inhibitors left.',
      verify: { expected: 'The report in /var/log/leapp/leapp-report.txt lists no inhibitors.' },
      rollback: 'Nothing to undo: the pre-upgrade doesn’t change the configuration.',
      sources: [S.report, S.paths],
    },
    {
      key: 'upgrade',
      title: 'Upgrade and reboot',
      diagramFocus: ['rhel8', 'rhel9'],
      why: 'leapp upgrade downloads the RHEL 9 packages and prepares the upgrade. On reboot the server starts from a RHEL 9 initramfs, Leapp upgrades every package, then it reboots into RHEL 9.',
      cli: { tool: 'other', code: 'sudo leapp upgrade --target {{target}}\nsudo reboot' },
      watchOut: 'Watch from the console. Don’t use the server until Leapp has finished.',
      verify: { shell: 'bash', code: 'sudo bash -c \'[ -e "/etc/systemd/system/leapp_resume.service" ] || ps -e | grep -q leapp && echo "Leapp has not finished the execution yet!"\'', expected: 'No output once Leapp has finished.' },
      rollback: 'Restore the backup or snapshot from step 1. There’s no way to go back to RHEL 8 in place.',
      sources: [S.upgrade, S.verify],
    },
    {
      key: 'verify',
      title: 'Check it’s on RHEL 9',
      diagramFocus: ['rhel9'],
      why: 'Confirm the release, the kernel and the subscription before you hand the server back.',
      cli: { tool: 'other', code: 'cat /etc/redhat-release\nuname -r\nsudo subscription-manager list --installed\nsudo subscription-manager release' },
      verify: { expected: 'Red Hat Enterprise Linux release {{target}}, a kernel with .el9 at 5.14.0 or later, and Release: {{target}}.' },
      rollback: 'Restore the backup if the checks fail and you can’t fix them.',
      sources: [S.verify],
    },
    {
      key: 'cleanup',
      title: 'Remove what RHEL 8 left behind',
      diagramFocus: ['rhel9'],
      why: 'Leapp leaves its packages in the dnf exclude list, some .el8 packages, and its own data. Clear them so updates work normally, then put SELinux back to enforcing.',
      cli: { tool: 'other', code: "sudo dnf config-manager --save --setopt exclude=''\nrpm -qa | grep -e '\\.el[78]' | grep -vE '^(gpg-pubkey|libmodulemd|katello-ca-consumer)' | sort\nsudo dnf remove $(rpm -qa | grep \\.el[78] | grep -vE 'gpg-pubkey|libmodulemd|katello-ca-consumer')\nsudo dnf remove leapp-deps-el9 leapp-repository-deps-el9\nsudo rm -rf /var/log/leapp /root/tmp_leapp_py3 /var/lib/leapp" },
      watchOut: 'Read the list of .el8 packages before removing them, and back up /var/log/leapp first if you want to keep the upgrade logs. Then change SELinux back to enforcing, following Red Hat’s security policy chapter.',
      verify: { shell: 'bash', code: "rpm -qa | grep -e '\\.el[78]' | grep -vE '^(gpg-pubkey|libmodulemd|katello-ca-consumer)'", expected: 'No output.' },
      rollback: 'Reinstall a package with dnf if you removed one you still need.',
      sources: [S.post],
    },
  ],
  finalChecks: '{{host}} reports Red Hat Enterprise Linux release {{target}} on an .el9 kernel, subscription-manager shows Release: {{target}}, no .el8 packages remain, the Leapp data is gone, SELinux is enforcing, and configuration management is back on.',
  teardown: 'Once the server has run well on RHEL 9 for a while, delete the pre-upgrade VM snapshot (snapshots grow and slow the disk).',
  related: {
    tools: ['systemd-unit-generator', 'cron-task-generator', 'chmod-calculator'],
    walkthroughs: ['change-advisory-board', 'vulnerability-management-lifecycle'],
    articles: ['it-end-of-support-dates'],
    cheatSheets: [],
    guides: ['ansible-first-playbook-ubuntu'],
  },
  nextSteps: [
    { label: 'IT end-of-support dates 2027', href: '/articles/it-end-of-support-dates' },
    { label: 'Patch servers with a first Ansible playbook', href: '/guides/ansible-first-playbook-ubuntu' },
  ],
  faqs: [
    { question: 'Can I upgrade RHEL 8 to RHEL 9 without reinstalling?', answer: 'Yes. Red Hat recommends and supports an in-place upgrade with its Leapp tool, starting from RHEL 8.10.' },
    { question: 'Can I roll back a Leapp upgrade?', answer: 'No. Back up with Relax-and-Recover or take a VM snapshot first, and restore it if you need RHEL 8 back.' },
    { question: 'Where is the Leapp pre-upgrade report?', answer: 'In /var/log/leapp/leapp-report.txt. Questions that need an answer are in /var/log/leapp/answerfile, which you can fill in with leapp answer.' },
    { question: 'Can I go straight from RHEL 7 to RHEL 9?', answer: 'No. Red Hat supports RHEL 7 to RHEL 8 in place, then a second upgrade from RHEL 8 to RHEL 9.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 15 Dec 2026 by build chat 2 (roadmap item 2.8) under the label-to-source check, from Red Hat’s “Upgrading from RHEL 8 to RHEL 9” chapters. Not run here (no RHEL subscription). Red Hat’s preupgrade and upgrade pages both show --target <version>. The default target 9.8 is one of the three targets in the supported paths table today (9.6 EUS, 9.8 EUS, 9.9); recheck it at each review. The step 4 verify command wraps Red Hat’s check in sudo bash -c so it runs as root. The snapshot teardown, the advice to test on a copy first, “watch from the console”, and the statement that there’s no in-place way back to RHEL 8 (Red Hat’s pages give only the backup) are ours (re-audit round 8, 16 Dec 2026). Rescue-kernel rebuild and old-kernel removal are left to Red Hat’s page (linked) to keep the guide short.',
}
