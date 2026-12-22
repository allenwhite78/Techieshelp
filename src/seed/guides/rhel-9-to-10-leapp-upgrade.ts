/**
 * Upgrade guide (C2 proposal round 2, batch E): RHEL 9 to RHEL 10 in place with Leapp. Brings the /end-of-support/rhel page.
 * Written under the label-to-source check (npm run guides:labels).
 * Sources checked 21 Dec 2026 (docs.redhat.com):
 * - What's new in RHEL 10.3, upgrade and conversion: paths 9.6 to 10.0, 9.8 to 10.2, 9.9 to 10.3; architectures
 *   x86-64-v3, ARMv8.0-A, POWER10 and later, IBM z15 / LinuxONE III and later.
 * - Prepare a RHEL 9 system: repos --enable, release --set, dnf versionlock clear, dnf install leapp-upgrade, dnf update,
 *   reboot; Puppet, Salt and Chef agents off; finish the 8 to 9 post-upgrade tasks first.
 * - "Upgrading from RHEL 9 to RHEL 10" PDF (updated 21 Aug 2026, covers 9.8 to 10.2): planning limits, leapp preupgrade,
 *   report and answer file, 4 GB in /var/lib/leapp, leapp upgrade, reboot, SELinux chapter. Red Hat's current contents
 *   list gives 9.8 to 10.2 and 9.9 to 10.3 one shared procedure.
 * - Verify the post-upgrade state and Perform post-upgrade tasks (current pages): the commands in the last three steps.
 * Not run here (no RHEL subscription).
 */
import type { GuideSeed } from '.'

const D = 'https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/10'
const S = {
  paths: { title: 'What’s new in RHEL 10.3: upgrade and conversion (Red Hat)', url: `${D}/whats_new-rhel_10_3_upgrade_and_conversion` },
  prepare: { title: 'Prepare a RHEL 9 system for the upgrade (Red Hat)', url: `${D}/upgrade-preparing_a_rhel_9_system_for_the_upgrade` },
  book: { title: 'Upgrading from RHEL 9 to RHEL 10, PDF (Red Hat)', url: `${D}/pdf/upgrading_from_rhel_9_to_rhel_10/Red_Hat_Enterprise_Linux-10-Upgrading_from_RHEL_9_to_RHEL_10-en-US.pdf` },
  verify: { title: 'Verify the post-upgrade state (Red Hat)', url: `${D}/upgrade-verifying_the_post_upgrade_state` },
  post: { title: 'Perform post-upgrade tasks on the RHEL 10 system (Red Hat)', url: `${D}/upgrade-performing_post_upgrade_tasks_on_the_rhel_10_system` },
}

export const rhel9To10LeappUpgrade: GuideSeed = {
  slug: 'rhel-9-to-10-leapp-upgrade',
  title: 'Upgrade RHEL 9 to RHEL 10 in place with Leapp',
  summary: 'Move a Red Hat Enterprise Linux 9 server to RHEL 10 in place with Red Hat’s Leapp tool: check the processor and upgrade path, back up, prepare RHEL 9, clear the pre-upgrade report, upgrade, then clean up and put SELinux back to enforcing.',
  outcome: 'By the end the server runs a supported RHEL 10 release on an .el10 kernel with SELinux enforcing and no leftover RHEL 9 packages, and you have a backup from before the upgrade in case you need to go back.',
  inShort: 'Check the processor supports x86-64-v3 and pick a supported pair: 9.6 to 10.0, 9.8 to 10.2 or 9.9 to 10.3. Take a full backup, because Leapp has no undo. Lock RHEL 9 to the source release, install leapp-upgrade, update and reboot. Run leapp preupgrade, fix every inhibitor in /var/log/leapp/leapp-report.txt, then run leapp upgrade with the same target and reboot. Check the release and kernel, remove leftover .el9 packages and Leapp data, and set SELinux back to enforcing.',
  keyPoints: [
    { point: 'RHEL 10 needs an x86-64-v3 processor on Intel and AMD, so some servers that run RHEL 9 can’t run it.' },
    { point: 'The supported pairs are 9.6 to 10.0, 9.8 to 10.2 and 9.9 to 10.3.' },
    { point: 'Any package signed with RSA/SHA-1 stops the upgrade, which often means an old third-party package.' },
    { point: 'There’s no undo: take a full backup, and don’t rely on LVM snapshots alone.' },
    { point: 'Leapp leaves SELinux in permissive mode, so setting it back to enforcing is part of the job.' },
  ],
  guideType: 'migrate',
  category: 'linux',
  vendors: ['redhat'],
  product: 'Red Hat Enterprise Linux',
  difficulty: 'advanced',
  timeMinutes: 120,
  costNote: 'Needs an active RHEL subscription',
  freeToTry: false,
  worksWith: 'RHEL 9.6, 9.8 or 9.9 to RHEL 10 (December 2026)',
  licences: 'A Red Hat Enterprise Linux subscription for the server.',
  roles: [{ role: 'root on the server' }, { role: 'Access to the server’s console (in case it doesn’t come back on the network)' }],
  prerequisites: [
    { item: 'A RHEL 9 server registered with Red Hat Subscription Manager, here {{host}}.' },
    { item: 'A full backup you’ve tested, made with Relax-and-Recover or as a VM snapshot.' },
    { item: 'About 4 GB free in /var/lib/leapp.' },
    { item: 'If the server came from RHEL 8, the clean-up steps from that upgrade finished.' },
    { item: 'A maintenance window: the upgrade can take from several minutes to several hours.' },
  ],
  blastRadius: 'One server, which is offline during the upgrade reboots. Everything on it is affected.',
  productionWarning: 'Upgrade a copy or a test server first. Turn off antivirus and health checks such as IPMI watchdogs: Red Hat warns that interrupting the upgrade at a critical point can cost you the system.',
  sceneSlug: 'guide-rhel-10-leapp',
  variables: [
    { key: 'host', label: 'Server name', default: 'app01.contoso.example', pattern: '^[A-Za-z0-9.-]+$' },
    { key: 'source', label: 'RHEL 9 release to start from', default: '9.9', pattern: '^9\\.(6|8|9)$', help: '9.6, 9.8 or 9.9' },
    { key: 'target', label: 'RHEL 10 target release', default: '10.3', pattern: '^10\\.[0-9]+$', help: '9.6 goes to 10.0, 9.8 to 10.2, 9.9 to 10.3' },
  ],
  steps: [
    {
      key: 'plan',
      title: 'Check the server can run RHEL 10',
      diagramFocus: ['rhel9'],
      why: 'RHEL 10 raises the minimum processor level, and Leapp supports only certain setups. Finding a blocker now saves a wasted maintenance window.',
      portal: {
        settings: [
          { setting: 'Upgrade path', value: '9.6 to 10.0, 9.8 to 10.2 or 9.9 to 10.3' },
          { setting: 'Processor', value: 'x86-64-v3, ARMv8.0-A, POWER10 or later, or IBM z15 or later' },
          { setting: 'Encrypted disks', value: 'Only LUKS2 with a Clevis TPM 2.0 token' },
          { setting: 'Not supported', value: 'Network-based multipath and network storage over Ethernet or InfiniBand, Stratis file systems, and servers running Ansible Automation Platform' },
        ],
      },
      cli: { tool: 'other', code: 'cat /etc/redhat-release\n/lib64/ld-linux-x86-64.so.2 --help | grep x86-64-v3' },
      watchOut: 'If the server boots with BIOS and you want UEFI, install RHEL 10 fresh instead: an in-place upgrade can’t switch. On a virtual machine, a missing x86-64-v3 can also mean the hypervisor is presenting an older CPU type.',
      verify: { expected: 'The second command prints x86-64-v3 (supported, searched). No output, or a line without “supported”, means this server can’t run RHEL 10.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.paths, S.book],
    },
    {
      key: 'backup',
      title: 'Take a full backup',
      diagramFocus: ['rhel9', 'backup'],
      why: 'Leapp replaces RHEL 9 with RHEL 10 on the same disks, so a backup is your way back. Red Hat recommends Relax-and-Recover. LVM snapshots aren’t a full backup and may not recover the server from every failure.',
      watchOut: 'For a VM snapshot, shut the server down first if it runs a database, so the copy is consistent.',
      verify: { expected: 'A backup or snapshot from today that you know how to restore.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.book],
    },
    {
      key: 'prepare',
      title: 'Prepare the RHEL 9 system',
      diagramFocus: ['rhel9'],
      why: 'Leapp needs the BaseOS and AppStream repositories, the release locked to {{source}}, no version locks and the latest updates.',
      cli: { tool: 'other', code: 'sudo subscription-manager repos --enable rhel-9-for-x86_64-baseos-rpms --enable rhel-9-for-x86_64-appstream-rpms\nsudo subscription-manager release --set {{source}}\nsudo dnf versionlock clear\nsudo dnf install leapp-upgrade\nsudo dnf update\nsudo reboot' },
      watchOut: 'dnf versionlock exists only if its plugin is installed; if the command isn’t found, there are no locks to clear. After the reboot, merge any .rpmnew and .rpmsave files, and turn off Puppet, Salt or Chef agents until the upgrade is done. Pay-as-you-go cloud servers that get updates from the cloud provider (RHUI) set the release with rhui-set-release and need extra Leapp packages: follow Red Hat’s page for those.',
      verify: { shell: 'bash', code: 'cat /etc/redhat-release', expected: 'Red Hat Enterprise Linux release {{source}}.' },
      rollback: 'These are ordinary RHEL 9 updates; restore the backup if one breaks the server.',
      sources: [S.prepare],
    },
    {
      key: 'preupgrade',
      title: 'Run the pre-upgrade report',
      diagramFocus: ['rhel9', 'report'],
      why: 'leapp preupgrade checks the system and writes a report without changing its configuration. Inhibitors in the report stop the upgrade until you fix them, and some questions need an answer in /var/log/leapp/answerfile.',
      cli: { tool: 'other', code: 'sudo leapp preupgrade --target {{target}}\nsudo less /var/log/leapp/leapp-report.txt' },
      watchOut: 'Packages with RSA/SHA-1 signatures are an inhibitor: update or remove them. To answer a question, set its confirm line in the answer file to True or False. Run the report again after each fix. If your account is confined by SELinux, use sudo -r unconfined_r -t unconfined_t for each leapp command.',
      verify: { expected: 'The report in /var/log/leapp/leapp-report.txt lists no inhibitors, and you’ve read the rest of it.' },
      rollback: 'Nothing to undo: the pre-upgrade doesn’t change the configuration.',
      sources: [S.book],
    },
    {
      key: 'upgrade',
      title: 'Upgrade and reboot',
      diagramFocus: ['rhel9', 'rhel10'],
      why: 'leapp upgrade downloads the RHEL 10 packages and prepares the upgrade. On reboot the server starts from a RHEL 10 initramfs, Leapp upgrades every package, then it restarts into RHEL 10.',
      cli: { tool: 'other', code: 'sudo leapp upgrade --target {{target}}\nsudo reboot' },
      watchOut: 'Check antivirus and health checks are off before you start. Watch from the console, and don’t use the server until Leapp has finished.',
      verify: { shell: 'bash', code: 'sudo bash -c \'[ -e "/etc/systemd/system/leapp_resume.service" ] || ps -e | grep -q leapp && echo "Leapp has not finished the execution yet!"\'', expected: 'No output once Leapp has finished.' },
      rollback: 'Restore the backup or snapshot from step 2. There’s no way to go back to RHEL 9 in place.',
      sources: [S.book, S.verify],
    },
    {
      key: 'verify',
      title: 'Check it’s on RHEL 10',
      diagramFocus: ['rhel10'],
      why: 'Confirm the release, the kernel and the subscription before you clean anything up.',
      cli: { tool: 'other', code: 'cat /etc/redhat-release\nuname -r\nsudo subscription-manager list --installed\nsudo subscription-manager release' },
      watchOut: 'Check your applications and network services too, for example by opening a second SSH session. Databases may need their own migration.',
      verify: { expected: 'Red Hat Enterprise Linux release {{target}} (Coughlan), a kernel with .el10 at 6.12.0 or later, and Release: {{target}}.' },
      rollback: 'Restore the backup if the checks fail and you can’t fix them.',
      sources: [S.verify],
    },
    {
      key: 'cleanup',
      title: 'Remove what RHEL 9 left behind',
      diagramFocus: ['rhel10'],
      why: 'Leapp leaves its packages in the dnf exclude list, some older packages, and its own data. Clear them so updates work normally.',
      cli: { tool: 'other', code: "sudo dnf config-manager --save --setopt exclude=''\nrpm -qa | grep -e '\\.el[789]' | grep -vE '^(gpg-pubkey|libmodulemd|katello-ca-consumer)' | sort\nsudo dnf remove $(rpm -qa | grep \\.el[789] | grep -vE 'gpg-pubkey|libmodulemd|katello-ca-consumer')\nsudo dnf remove leapp-deps-el10 leapp-repository-deps-el10\nsudo rm -rf /var/log/leapp /root/tmp_leapp_py3 /var/lib/leapp" },
      watchOut: 'Read the package list before removing anything: it can include third-party software you still need. Copy /var/log/leapp somewhere safe first, because Red Hat Support may ask for it. If the server has a rescue kernel, rebuild it with the commands on Red Hat’s page. Turn off any third-party repositories that don’t support RHEL 10, deal with .rpmnew, .rpmsave and .leappsave files, and remove old module files from /etc/dnf/modules.d.',
      verify: { shell: 'bash', code: "rpm -qa | grep -e '\\.el[789]' | grep -vE '^(gpg-pubkey|libmodulemd|katello-ca-consumer)'", expected: 'No output.' },
      rollback: 'Reinstall a package with dnf if you removed one you still need. The Leapp logs can’t be recovered once deleted.',
      sources: [S.post],
    },
    {
      key: 'selinux',
      title: 'Set SELinux back to enforcing',
      diagramFocus: ['rhel10'],
      why: 'Leapp sets SELinux to permissive for the upgrade and doesn’t change it back. Look for denials first, because enforcing mode will block whatever they show.',
      cli: { tool: 'other', code: "sudo ausearch -m AVC,USER_AVC -ts boot\nsudo sed -i 's/^SELINUX=.*/SELINUX=enforcing/' /etc/selinux/config\nsudo reboot" },
      watchOut: 'Fix the denials that matter before the reboot, and keep the console open for it.',
      verify: { shell: 'bash', code: 'getenforce', expected: 'Enforcing.' },
      rollback: 'Set SELINUX=permissive in /etc/selinux/config and reboot while you fix the denials.',
      sources: [S.book],
    },
  ],
  finalChecks: '{{host}} reports Red Hat Enterprise Linux release {{target}} on an .el10 kernel, subscription-manager shows Release: {{target}}, no .el9 packages remain, getenforce says Enforcing, and antivirus, health checks and configuration management are back on.',
  teardown: 'Once the server has run well on RHEL 10 for a while, delete the pre-upgrade VM snapshot (snapshots grow and slow the disk).',
  related: {
    tools: ['systemd-unit-generator', 'cron-task-generator', 'chmod-calculator'],
    walkthroughs: ['change-advisory-board', 'vulnerability-management-lifecycle'],
    articles: ['it-end-of-support-dates'],
    cheatSheets: [],
    guides: ['rhel-8-to-9-leapp-upgrade', 'ansible-first-playbook-ubuntu'],
  },
  nextSteps: [
    { label: 'Upgrade RHEL 8 to RHEL 9 in place', href: '/guides/rhel-8-to-9-leapp-upgrade' },
    { label: 'IT end-of-support dates 2027', href: '/articles/it-end-of-support-dates' },
  ],
  faqs: [
    { question: 'Can I upgrade RHEL 8 straight to RHEL 10?', answer: 'No. Upgrade RHEL 8 to RHEL 9 first, finish its clean-up, then upgrade RHEL 9 to RHEL 10.' },
    { question: 'Which RHEL 9 release do I need for RHEL 10?', answer: 'RHEL 9.6 upgrades to 10.0, 9.8 to 10.2 and 9.9 to 10.3. Update to one of those releases before you run Leapp.' },
    { question: 'Why won’t my server run RHEL 10?', answer: 'On Intel and AMD, RHEL 10 needs a processor that supports x86-64-v3. Older processors that run RHEL 9 may not have it, and a virtual machine may be set to an older CPU type.' },
    { question: 'Can I roll back a Leapp upgrade to RHEL 10?', answer: 'Not in place. Take a full backup with Relax-and-Recover or a VM snapshot first, and restore it if you need RHEL 9 back.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 21 Dec 2026 by build chat 2 (C2 proposal round 2, batch E) under the label-to-source check, roles sourced (root: Red Hat’s procedures). Not run here (no RHEL subscription). Paths and processors come from the 10.3 What’s new page. Red Hat’s current planning and upgrade-procedure pages couldn’t be read (navigation only), so the limits, pre-upgrade, upgrade and SELinux steps come from the PDF of 21 Aug 2026, which covers 9.8 to 10.2; the current contents list names one shared procedure for 9.8 to 10.2 and 9.9 to 10.3. The PDF still lists POWER9 and z14; we use the newer page’s POWER10 and z15. Recheck at each review. Ours, not Red Hat’s: the ld-linux x86-64-v3 check (glibc’s own output, run here on another distribution), the hypervisor CPU type note, the sed line for SELINUX=enforcing, shutting a VM down before a snapshot, testing on a copy, watching from the console, the versionlock plugin note, no in-place way back, and the snapshot teardown. The step 5 check wraps Red Hat’s command in sudo bash -c. Rechecked 22 Dec 2026 (re-audit round 10, whole batch): no errors; the RHUI route, incompatible repositories, .leappsave files and old module files were added.',
}
