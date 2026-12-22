/**
 * Upgrade guide (C2 proposal round 3, batch H): Cisco Catalyst 9300 from IOS XE 17.12 to 17.18 in install mode.
 * Lock-out risk (the switch reloads, and 17.18 drops RADIUS packets without the message authenticator), so a draft for Chalks.
 * Brings the /end-of-support/cisco-ios-xe page. Label-to-source checked (npm run guides:labels).
 * Sources checked 22 Dec 2026:
 * - Cisco, 17.12.x end-of-life announcement: maintenance ended 30 March 2026, security support ends 30 September 2027.
 * - Cisco, 17.18.x end-of-life announcement (30 Oct 2026): maintenance to 29 April 2028, security to 30 September 2029.
 * - Cisco, Recommended releases for Catalyst 9000 (4 Sept 2026): 17.18.4 and 17.15.6.
 * - Cisco, Catalyst 9300 release notes 17.18.x: 17.18.5 image (14 Oct 2026), install steps, 1 GB free, RADIUS message
 *   authenticator, insecure protocol warnings, downgrade steps and limits, golden ROMMON.
 * - Cisco, Upgrade Guide for Catalyst 9000 Switches: add, activate, commit, auto-abort timer (120 minutes, 30 to 1200).
 * - Cisco, Upgrading Catalyst 9300 switches: console access, 2 to 3 hour window, verify /md5, boot variable.
 * - Cisco bulletin list: bundle boot mode ends after release 27.01 (updated 31 March 2026; it used to say 17.18).
 * Not run (no Catalyst switch here).
 */
import type { GuideSeed } from '.'

const S = {
  eol1712: { title: 'End-of-Life Announcement for Cisco IOS XE 17.12.x (Cisco)', url: 'https://www.cisco.com/c/en/us/products/collateral/ios-nx-os-software/ios-xe-17/ios-xe-17-12-x-eol.html' },
  eol1718: { title: 'End-of-Life Announcement for Cisco IOS XE 17.18.x (Cisco)', url: 'https://www.cisco.com/c/en/us/products/collateral/ios-nx-os-software/ios-xe-17/ios-xe-17-18-x-eol.html' },
  recommended: { title: 'Recommended releases for Catalyst 9000 switches (Cisco)', url: 'https://www.cisco.com/c/en/us/support/docs/switches/catalyst-9300-series-switches/214814-recommended-releases-for-catalyst-9200-9.html' },
  notes: { title: 'Release notes for Catalyst 9300, IOS XE 17.18.x (Cisco)', url: 'https://www.cisco.com/c/en/us/td/docs/switches/lan/catalyst9300/software/release/17-18/release_notes/ol-17-18-9300.html' },
  guide: { title: 'Upgrade Guide for Catalyst 9000 Switches (Cisco)', url: 'https://www.cisco.com/c/en/us/support/docs/switches/catalyst-9300-series-switches/216231-upgrade-guide-for-cisco-catalyst-9000-sw.html' },
  c9300: { title: 'Upgrading Catalyst 9300 switches (Cisco)', url: 'https://www.cisco.com/c/en/us/support/docs/switches/catalyst-9300-series-switches/222280-upgrading-catalyst-9300-switches.html' },
  bulletins: { title: 'IOS XE 17 product bulletins (Cisco)', url: 'https://www.cisco.com/c/en/us/products/ios-nx-os-software/ios-xe-17/bulletin-listing.html' },
}

export const ciscoIosXe1712To1718Upgrade: GuideSeed = {
  slug: 'cisco-ios-xe-17-12-to-17-18-upgrade',
  title: 'Upgrade a Cisco Catalyst 9300 from IOS XE 17.12 to 17.18',
  summary: 'Move a Catalyst 9300 switch or stack to IOS XE 17.18 in install mode: check how you sign in, copy and verify the image, activate it with a timer that undoes the upgrade by itself, test, then commit.',
  outcome: 'By the end the switch or stack runs IOS XE 17.18, you’ve tested sign-in and traffic before making it permanent, and you know how to go back to 17.12.',
  inShort: 'Cisco stopped routine fixes for IOS XE 17.12 on 30 March 2026, and security fixes end on 30 September 2027. IOS XE 17.18 gets them until 30 September 2029. First check your RADIUS servers: 17.18 drops RADIUS packets that lack the message authenticator, which could lock you out. Copy and verify the image, add it, then activate it with the auto-abort timer. The switch reloads, and goes back to 17.12 by itself unless you commit within the time you set.',
  keyPoints: [
    { point: 'Activate first, commit later. Until you commit, the switch undoes the upgrade when the timer runs out.' },
    { point: '17.18 drops RADIUS packets without the message authenticator. Check your RADIUS servers send it before you upgrade.' },
    { point: 'Have a local admin account and console access. Don’t rely on SSH and RADIUS alone.' },
    { point: 'A stack reloads together, so everything connected to it goes offline.' },
    { point: 'Keep the old image. You need it to go back after you’ve committed.' },
  ],
  guideType: 'migrate',
  category: 'firewalls-vpn',
  vendors: ['cisco'],
  product: 'Cisco Catalyst 9300',
  difficulty: 'advanced',
  timeMinutes: 150,
  costNote: 'Software downloads need a Cisco account, and usually a support contract',
  freeToTry: false,
  worksWith: 'Catalyst 9300 switches and stacks on IOS XE 17.12, in install mode (December 2026)',
  licences: 'A Cisco account that can download software for the switch',
  roles: [{ role: 'Privilege level 15 (enable) on the switch' }, { role: 'Console access, or someone on site who has it' }],
  prerequisites: [
    { item: 'A Catalyst 9300 on IOS XE 17.12, here {{hostname}}.' },
    { item: 'A maintenance window. Cisco suggests two to three hours.' },
    { item: 'The 17.18 image and your current 17.12 image, from Cisco’s software download page.' },
    { item: 'At least 1 GB free in flash. 1.5 GB is safer.' },
  ],
  blastRadius: 'Everything connected to {{hostname}}: PCs, phones, access points and uplinks. It’s all offline while the switch or stack reloads.',
  productionWarning: 'Upgrade a less important switch first. Never pull the power during the reload, because the switch may be updating its boot loader.',
  lockout: {
    beforeYouStart: 'Connect to the console and sign in with a local account, not a RADIUS or TACACS+ one. Save a copy of the configuration somewhere other than the switch.',
    undo: 'Before you commit: run install abort from the console, or wait for the timer to run out. The switch reloads into 17.12. After you commit: install the 17.12 image again, as step 7 shows.',
  },
  sceneSlug: 'guide-cisco-ios-xe-1718',
  variables: [
    { key: 'hostname', label: 'Switch hostname', default: 'sw-access-01', pattern: '^[A-Za-z0-9-]{1,63}$' },
    { key: 'image', label: 'New image file', default: 'cat9k_iosxe.17.18.05.SPA.bin', pattern: '^cat9k_iosxe[A-Za-z0-9_.-]*\\.17\\.18\\.[0-9a-z]+\\.SPA\\.bin$', help: 'Cisco recommended 17.18.4 in September 2026. Use that or a later 17.18' },
    { key: 'oldImage', label: 'Your current 17.12 image file', default: 'cat9k_iosxe.17.12.05.SPA.bin', pattern: '^cat9k_iosxe[A-Za-z0-9_.-]*\\.17\\.12\\.[0-9a-z]+\\.SPA\\.bin$', help: 'Match the version from step 1' },
    { key: 'server', label: 'SFTP server with the images', default: '192.0.2.20', pattern: '^[A-Za-z0-9.-]+$' },
    { key: 'sftpUser', label: 'SFTP user name', default: 'netadmin', pattern: '^[A-Za-z0-9._-]+$' },
    { key: 'timer', label: 'Minutes before it undoes itself', default: '120', pattern: '^(3[0-9]|[4-9][0-9]|[1-9][0-9]{2}|1[01][0-9]{2}|1200)$', help: '30 to 1200. Cisco’s default is 120' },
  ],
  steps: [
    {
      key: 'check',
      title: 'Check the version, boot mode and space',
      diagramFocus: ['old'],
      why: 'These steps need install mode, where the switch starts from packages.conf. The older bundle mode starts straight from a .bin file and can’t undo an upgrade by itself.',
      cli: { tool: 'other', code: 'show version\nshow boot\nshow switch\nshow install summary\ndir flash:' },
      watchOut: 'show version has a Mode column. If it says BUNDLE, change to install mode first, as a separate job. Cisco will drop bundle mode after release 27.01.',
      verify: { expected: 'Mode is INSTALL on every switch, the version is 17.12, every stack member is Ready, and flash has at least 1 GB free.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.c9300, S.guide, S.bulletins],
    },
    {
      key: 'access',
      title: 'Make sure you can still sign in afterwards',
      diagramFocus: ['old', 'radius'],
      why: 'From 17.18.1, the switch drops RADIUS packets that don’t have the message authenticator. If your RADIUS server doesn’t send it, admins and 802.1X users can’t sign in after the upgrade.',
      cli: { tool: 'other', code: 'show running-config | section aaa\nshow aaa servers\nshow running-config | include transport input\ncopy running-config startup-config\ncopy running-config flash:before-17-18.cfg\ncopy flash:before-17-18.cfg sftp://{{sftpUser}}@{{server}}/{{hostname}}-before-17-18.cfg' },
      watchOut: 'Ask whoever runs the RADIUS servers to confirm they send Message-Authenticator in every reply. It’s a setting on some servers. 17.18 also warns about Telnet, SNMPv1 and v2, FTP, TFTP and older TACACS+. They still work, but plan to replace them. The copy command asks for the password: don’t put it in the address.',
      verify: { expected: 'You’ve signed in on the console with a local account, the RADIUS team has confirmed the setting, and the configuration copy is on {{server}}.' },
      rollback: 'Nothing to undo. Delete flash:before-17-18.cfg when you no longer need it.',
      sources: [S.notes],
    },
    {
      key: 'copy',
      title: 'Clear space, then copy and verify the image',
      diagramFocus: ['server', 'old'],
      why: 'A damaged image is much easier to deal with now than halfway through an upgrade.',
      cli: { tool: 'other', code: 'install remove inactive\ncopy sftp://{{sftpUser}}@{{server}}/{{image}} flash:\nverify /md5 flash:{{image}}\n\nconfigure terminal\n no boot system\n boot system flash:packages.conf\n no boot manual\n end\nwrite memory\nshow boot' },
      watchOut: 'install remove inactive lists the files it will delete and asks first. Read the list: it removes old versions you might want for going back. On a stack, copy the image to the active switch only. The switch passes it to the others in the next step.',
      verify: { expected: 'The MD5 value matches the one on Cisco’s download page, and show boot says flash:packages.conf with manual boot off.' },
      rollback: 'delete flash:{{image}}',
      sources: [S.c9300, S.notes, S.guide],
    },
    {
      key: 'add',
      title: 'Add the new version',
      diagramFocus: ['old', 'new'],
      why: 'install add unpacks the image on every switch in the stack. The switch keeps running 17.12.',
      cli: { tool: 'other', code: 'install add file flash:{{image}}\nshow install summary' },
      watchOut: 'If it fails on one stack member, fix that before you go on. It’s usually a lack of space in that member’s flash.',
      verify: { expected: 'The 17.18 version is listed with I (inactive), and 17.12 with C (committed), for every switch.' },
      rollback: 'install remove inactive',
      sources: [S.guide],
    },
    {
      key: 'activate',
      title: 'Activate it with the undo timer',
      diagramFocus: ['old', 'new', 'users'],
      why: 'Activating reloads the switch into 17.18 and starts the auto-abort timer. If you can’t get back in, do nothing: when the timer runs out, the switch reloads into 17.12.',
      cli: { tool: 'other', code: 'install activate auto-abort-timer {{timer}}' },
      watchOut: 'This takes the switch or stack offline. Answer y to the reload question, then watch the console. Don’t switch the power off, even if it looks stuck.',
      verify: { shell: 'text', code: 'show version\nshow install summary\nshow switch', expected: 'Version 17.18, marked U (activated, not committed), with time left on the auto-abort timer. Every stack member is Ready.' },
      rollback: 'install abort',
      sources: [S.guide, S.notes],
    },
    {
      key: 'commit',
      title: 'Test, then commit',
      diagramFocus: ['new', 'radius', 'users'],
      why: 'Test while the timer is still running, because this is the easy time to go back. Committing makes 17.18 permanent and stops the timer.',
      cli: { tool: 'other', code: 'show interfaces status\nshow power inline\nshow spanning-tree summary\nshow logging | include %\n\n# only when everything works\ninstall commit\nshow install summary' },
      watchOut: 'Open a new SSH session with a RADIUS or TACACS+ account, and connect a real 802.1X device, before you commit. If you forget to commit, the switch reloads into 17.12 in the middle of the day.',
      verify: { expected: 'Sign-in, uplinks, phones and access points all work, and 17.18 is marked C (committed) with the timer inactive.' },
      rollback: 'Before you commit: install abort. After: follow step 7.',
      sources: [S.guide],
    },
    {
      key: 'back',
      title: 'Finish off, and know how to go back',
      diagramFocus: ['new', 'old', 'server'],
      why: 'Once you’ve committed, going back is a new installation of the 17.12 image. Leave the old files in place until you’re sure you don’t need them.',
      cli: { tool: 'other', code: '# only if you need to go back after committing\ncopy sftp://{{sftpUser}}@{{server}}/{{oldImage}} flash:\ninstall add file flash:{{oldImage}} activate commit' },
      watchOut: 'Going back reloads the switch again. A model that first shipped with a later release can’t run an earlier one. The boot loader stays on its newer version, which is fine: it supports older releases.',
      verify: { shell: 'text', code: 'show version', expected: 'If you went back: version 17.12 on every switch.' },
      rollback: 'Start again from step 3 when you’re ready to return to 17.18.',
      sources: [S.notes],
    },
  ],
  finalChecks: '{{hostname}} runs IOS XE 17.18 on every stack member, show install summary marks it C with the timer inactive, admins can sign in through RADIUS or TACACS+ and with a local account, and uplinks, phones, access points and 802.1X devices all work.',
  teardown: 'After a week or two without problems, run install remove inactive to free the space, and delete flash:before-17-18.cfg.',
  related: {
    tools: ['cidr-subnet-planner', 'firewall-rule-translator', 'sla-downtime-calculator'],
    walkthroughs: ['change-advisory-board'],
    articles: ['it-end-of-support-dates'],
    cheatSheets: [],
    guides: ['fortios-7-2-to-7-6-upgrade', 'panos-11-to-12-1-upgrade', 'unifi-vlans-zone-firewall'],
  },
  nextSteps: [
    { label: 'IT end-of-support dates 2027', href: '/articles/it-end-of-support-dates' },
  ],
  faqs: [
    { question: 'When does Cisco IOS XE 17.12 support end?', answer: 'Routine fixes ended on 30 March 2026. Security fixes end on 30 September 2027, and all support on 31 March 2028.' },
    { question: 'Should I choose 17.15 or 17.18?', answer: 'Cisco recommended both in September 2026: 17.15.6 and 17.18.4. 17.18 gets security fixes until 30 September 2029, a year longer than 17.15, so it puts off the next upgrade.' },
    { question: 'Can I upgrade a Catalyst 9300 without downtime?', answer: 'No. Cisco’s in-service upgrade (ISSU) doesn’t work on the 9300, so plan for everything on the switch or stack to be offline while it reloads.' },
    { question: 'Why not use the one-line install command?', answer: 'install add file … activate commit is Cisco’s usual method, and it works. But it commits straight away, so the switch won’t undo the upgrade if you lose access.' },
    { question: 'Do these steps work on other Catalyst 9000 switches?', answer: 'The install commands are the same across the family, but images, space and stack or supervisor behaviour differ. Read the 17.18 release notes for your model first.' },
  ],
  status: 'draft',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 22 Dec 2026 by build chat 2 (C2 proposal round 3, batch H) under the label-to-source check. Lock-out risk (the switch reloads, and 17.18 drops RADIUS packets without the message authenticator), so a draft for Chalks. Not run: no Catalyst switch here. The proposal said 17.15; 17.18 is also recommended by Cisco and gets security fixes a year longer. Cisco’s release notes use the one-line install command; we use its separate add, activate and commit steps for the auto-abort timer. Ours, not Cisco’s: the local account and console sign-in check, asking the RADIUS team, the test list before committing, the likely cause if install add fails, the order of switches, and the teardown timing.',
}
