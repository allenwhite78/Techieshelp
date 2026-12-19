/**
 * Upgrade guide (C2 proposal batch B, 19 Dec 2026): FortiOS 7.2 to 7.6 on a standalone FortiGate, along Fortinet's
 * upgrade path. Lock-out risk (remote access through SSL VPN is removed in 7.6.3; a failed step can leave the firewall
 * unreachable), so a draft for Chalks. Listed on /end-of-support/fortios.
 * Sources checked 19 Dec 2026 (docs.fortinet.com and Fortinet's community knowledge base):
 * - FortiOS 7.6.3 administration guide, Upgrading individual devices: System > Firmware & Registration, select the
 *   device, Upgrade; "Automatically upgrade FortiGate to each firmware in the upgrade path before upgrading to the
 *   selected version. Recommended."; bypassing the path warns that it "may result in the loss of configuration";
 *   downgrading is not recommended.
 * - FortiOS 7.4.9 administration guide, About firmware installations: back up the configuration before firmware changes
 *   (you're prompted during the upgrade); download a copy of the installed firmware in case you need to revert.
 * - FortiOS release notes, Upgrade information: supported upgrade paths are in the Upgrade Path Tool and on the
 *   support site (Download > Firmware Images > Upgrade Path).
 * - FortiOS 7.6.3 release notes, SSL VPN tunnel mode no longer supported: replaced with IPsec VPN (which can use TCP 443);
 *   settings aren't upgraded; all models; migrate before upgrading to 7.6.3 or later.
 * - FortiOS 7.6.0 release notes, special notices: SSL VPN removed from 2 GB RAM models (tunnel and web mode); 2 GB RAM
 *   models no longer support proxy-related features. 7.6.6 administration guide: check RAM with
 *   diagnose hardware sysinfo conserve (below 2000 MB means 2 GB or less).
 * - FortiOS 7.6.7 release notes, Downgrading to previous firmware versions: configuration is lost on all models except
 *   operation mode, interface and management IPs, static routes, DNS, admin accounts, session helpers and access profiles.
 * - FortiOS 7.2 administration guide, Configuration backups: GUI user menu > Configuration > Backup, FortiOS or YAML
 *   format, optional encryption password; execute restore config for the CLI.
 * - FortiOS 7.6.3 release notes, special notices: Agentless VPN (formerly SSL VPN web mode) not supported on the 40F, 60F
 *   and 90G series. FortiOS 7.2.5 administration guide, upgrading firmware (CLI): execute update-now afterwards.
 * - CLI reference, execute set-next-reboot {primary | secondary}; Fortinet community technical tip: diagnose sys flash
 *   list shows the image in each partition, then set-next-reboot and execute reboot to boot the other one.
 * - Fortinet community, firmware upgrade best practices: upgrade FortiManager before the FortiGates it manages.
 * Not run here (no FortiGate).
 */
import type { GuideSeed } from '.'

const FD = 'https://docs.fortinet.com/document/fortigate'
const S = {
  upgrade: { title: 'Upgrading individual devices (FortiOS 7.6.3 Administration Guide)', url: `${FD}/7.6.3/administration-guide/596131` },
  about: { title: 'About firmware installations (FortiOS 7.4.9 Administration Guide)', url: `${FD}/7.4.9/administration-guide/991485` },
  path: { title: 'Upgrade information (FortiOS 7.6.3 Release Notes)', url: `${FD}/7.6.3/fortios-release-notes/832438` },
  pathTool: { title: 'Upgrade Path Tool (Fortinet Document Library)', url: 'https://docs.fortinet.com/upgrade-tool/fortigate' },
  sslvpn: { title: 'SSL VPN tunnel mode no longer supported (FortiOS 7.6.3 Release Notes)', url: `${FD}/7.6.3/fortios-release-notes/173430` },
  notices763: { title: 'Special notices (FortiOS 7.6.3 Release Notes)', url: `${FD}/7.6.3/fortios-release-notes/708555` },
  cliUpgrade: { title: 'Upgrading individual device firmware, CLI steps (FortiOS 7.2.5 Administration Guide)', url: `${FD}/7.2.5/administration-guide/596131` },
  notices760: { title: 'Special notices (FortiOS 7.6.0 Release Notes)', url: `${FD}/7.6.0/fortios-release-notes/708555` },
  ram: { title: 'Proxy-related features not supported on FortiGate 2 GB RAM models (FortiOS 7.6.6 Administration Guide)', url: `${FD}/7.6.6/administration-guide/519079` },
  downgrade: { title: 'Downgrading to previous firmware versions (FortiOS 7.6.7 Release Notes)', url: `${FD}/7.6.7/fortios-release-notes/687629` },
  backup: { title: 'Configuration backups (FortiOS 7.2.3 Administration Guide)', url: `${FD}/7.2.3/administration-guide/702257` },
  nextReboot: { title: 'execute set-next-reboot (FortiOS 7.6.7 CLI Reference)', url: `${FD}/7.6.7/cli-reference/252970500` },
  flash: { title: 'Selecting an alternate firmware for the next FortiGate reboot (Fortinet community)', url: 'https://community.fortinet.com/fortigate-3/selecting-an-alternate-firmware-for-the-next-fortigate-reboot-93923' },
  bestPractice: { title: 'Firmware upgrade best practices (Fortinet community)', url: 'https://community.fortinet.com/fortigate-3/firmware-upgrade-best-practices-92480' },
}

export const fortios72To76Upgrade: GuideSeed = {
  slug: 'fortios-7-2-to-7-6-upgrade',
  title: 'Upgrade a FortiGate from FortiOS 7.2 to 7.6 along the upgrade path',
  summary: 'Move a standalone FortiGate off FortiOS 7.2, which reached end of support on 30 September 2026, to 7.6: check the model and memory, plan the path in Fortinet’s Upgrade Path Tool, move SSL VPN tunnel-mode users to IPsec first, back up the configuration and firmware, let the FortiGate step through the path, then check it and know how to go back.',
  outcome: 'By the end the FortiGate runs FortiOS 7.6, reached through every step of Fortinet’s upgrade path, with remote access moved off SSL VPN tunnel mode beforehand, and an encrypted 7.2 configuration backup and image kept for rollback.',
  inShort: 'FortiOS 7.2 is out of support. Check the model, firmware and RAM (diagnose hardware sysinfo conserve), and upgrade FortiManager first if it manages the FortiGate. Plan the path in the Upgrade Path Tool and read the release notes for each step. Before 7.6.3, move SSL VPN tunnel-mode users to IPsec VPN: tunnel mode is gone and its settings aren’t carried over. 2 GB RAM models also lose SSL VPN and most proxy features in 7.6. Back up the configuration (encrypted) and download the current image, then upgrade from System > Firmware & Registration with “Automatically upgrade … in the upgrade path” ticked. Do it from the console or on site, not over SSL VPN.',
  keyPoints: [
    { point: 'FortiOS 7.2 ended support on 30 September 2026; 7.6 is supported to January 2030.' },
    { point: 'Always follow the upgrade path; skipping it can lose configuration.' },
    { point: 'SSL VPN tunnel mode is removed from 7.6.3 on every model, and its settings aren’t upgraded: move users to IPsec VPN first.' },
    { point: '2 GB RAM models (40F, 60F and variants) lose SSL VPN and most proxy features in 7.6.' },
    { point: 'Downgrading loses almost all configuration, so keep the pre-upgrade backup and image.' },
  ],
  guideType: 'migrate',
  category: 'firewalls-vpn',
  vendors: ['fortinet'],
  product: 'FortiGate',
  difficulty: 'advanced',
  timeMinutes: 120,
  costNote: 'Included with a FortiGate support contract (firmware downloads need one)',
  freeToTry: false,
  worksWith: 'A standalone FortiGate on FortiOS 7.2.x upgrading to 7.6.x (December 2026). HA clusters and Security Fabric upgrades have their own procedures.',
  licences: 'An active FortiCare support contract for firmware downloads',
  roles: [{ role: 'A super_admin on the FortiGate' }, { role: 'Console or on-site access during the upgrade' }],
  prerequisites: [
    { item: 'A standalone FortiGate on FortiOS 7.2.x, here {{hostname}}.' },
    { item: 'A Fortinet support account to see the upgrade path and download images.' },
    { item: 'A maintenance window: each step reboots the FortiGate.' },
    { item: 'Console access (serial or hypervisor), or someone on site.' },
  ],
  blastRadius: 'Every network, VPN and user behind {{hostname}}. It reboots once for each step of the path.',
  productionWarning: 'Don’t upgrade over SSL VPN: tunnel mode is removed in 7.6.3, so the session you upgrade from may not come back. Read the release notes for every version in the path before you start, and test the upgrade on a lab or spare unit of the same model if you have one.',
  lockout: {
    beforeYouStart: 'Have console or on-site access, move SSL VPN tunnel-mode users (including your own remote access) to IPsec VPN, and store an encrypted configuration backup and the current firmware image off the FortiGate.',
    undo: 'From the console: diagnose sys flash list shows which image is in each partition; execute set-next-reboot to the partition with the previous image, then execute reboot. If that partition doesn’t hold 7.2, load the 7.2 image (System > Firmware & Registration > File Upload, or execute restore image) and then restore the pre-upgrade configuration backup, because a downgrade keeps only basic settings.',
  },
  sceneSlug: 'guide-fortios-upgrade',
  variables: [
    { key: 'hostname', label: 'FortiGate hostname', default: 'fgt01', pattern: '^[A-Za-z0-9-]{1,35}$' },
  ],
  steps: [
    {
      key: 'check',
      title: 'Check the model, firmware and memory',
      diagramFocus: ['fgt72'],
      why: 'The upgrade path depends on the model and the exact 7.2 build. Models with 2 GB of RAM or less lose features in 7.6, and FortiManager must be upgraded before the FortiGates it manages so it understands the new syntax.',
      cli: { tool: 'other', code: 'get system status\ndiagnose hardware sysinfo conserve' },
      watchOut: 'If total RAM is under 2000 MB, the model has 2 GB or less (FortiGate 40F, 60F and variants): SSL VPN (tunnel and web mode) is removed from 7.6.0 and most proxy-related features are gone. Check what you use before going further. This guide covers standalone FortiGates; HA clusters have their own procedure.',
      verify: { expected: 'The model, the 7.2.x build, the total RAM, and whether FortiManager or FortiAnalyzer need upgrading first.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.ram, S.notices760, S.bestPractice],
    },
    {
      key: 'path',
      title: 'Plan the upgrade path and read the release notes',
      diagramFocus: ['fgt72', 'path'],
      why: 'Fortinet publishes the supported path from each build to each target in the Upgrade Path Tool and on the support site. Following each step keeps the configuration migrating as Fortinet tested it.',
      portal: {
        breadcrumb: [{ item: 'docs.fortinet.com/upgrade-tool' }, { item: 'FortiGate' }],
        settings: [
          { setting: 'Model', value: 'Your FortiGate model' },
          { setting: 'Current version', value: 'The 7.2.x build from get system status' },
          { setting: 'Target version', value: 'The 7.6.x release you’ve chosen' },
        ],
      },
      watchOut: 'Read the special notices and upgrade information in the release notes of every version in the path, not just the last one.',
      verify: { expected: 'A written list of each version in the path, with the release notes for each one read.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.path, S.pathTool],
    },
    {
      key: 'sslvpn',
      title: 'Move SSL VPN tunnel mode to IPsec first',
      diagramFocus: ['fgt72', 'users'],
      why: 'From FortiOS 7.6.3, SSL VPN tunnel mode is replaced with IPsec VPN on every model. Tunnel-mode settings aren’t upgraded, so remote users lose access unless you move them before the upgrade. SSL VPN web mode continues as Agentless VPN on models that support it.',
      cli: { tool: 'other', code: 'show vpn ssl settings\nshow firewall policy | grep -i ssl.root' },
      watchOut: 'If you manage the FortiGate over SSL VPN, set up another way in (IPsec or the console) before you start. Agentless VPN isn’t supported on the 40F, 60F and 90G series.',
      verify: { expected: 'No users depend on SSL VPN tunnel mode, and IPsec remote access has been tested with FortiClient.' },
      rollback: 'Keep SSL VPN tunnel mode running on 7.2 until IPsec has been tested.',
      sources: [S.sslvpn, S.notices763, S.notices760],
    },
    {
      key: 'backup',
      title: 'Back up the configuration and the current image',
      diagramFocus: ['fgt72', 'backup'],
      why: 'Fortinet recommends a configuration backup before any firmware change, and a copy of the installed firmware in case you need to revert. Encrypt the backup with a password; you need it again to restore.',
      portal: {
        breadcrumb: [{ item: 'User menu (top right)' }, { item: 'Configuration' }, { item: 'Backup' }],
        settings: [
          { setting: 'Backup to', value: 'Local PC' },
          { setting: 'File format', value: 'FortiOS' },
          { setting: 'Encryption', value: 'On (enter the password at the prompt; keep it in your password manager)' },
          { setting: 'Firmware', value: 'Download the current 7.2 image from the support site and keep it with the backup' },
        ],
      },
      watchOut: 'For a FortiGate VM, take a VM snapshot as well. Keep the backup off the FortiGate.',
      verify: { expected: 'An encrypted .conf from today and the 7.2 image, stored off the FortiGate.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.about, S.backup],
    },
    {
      key: 'upgrade',
      title: 'Upgrade along the path',
      diagramFocus: ['fgt72', 'path', 'fgt76'],
      why: 'The firmware page can step through each version of the upgrade path for you before it installs the target. Bypassing the path upgrades directly, and Fortinet warns that may lose configuration.',
      portal: {
        breadcrumb: [{ item: 'System' }, { item: 'Firmware & Registration' }, { item: '{{hostname}}' }, { item: 'Upgrade' }],
        settings: [
          { setting: 'Target', value: 'The 7.6.x release from your plan' },
          { setting: 'Upgrade option', value: 'Automatically upgrade FortiGate to each firmware in the upgrade path (Recommended)' },
          { setting: 'Bypass the upgrade path', value: 'Never' },
          { setting: 'Confirm', value: 'Confirm and Backup Config' },
        ],
      },
      watchOut: 'The FortiGate reboots at each step; watch it from the console. If you upgrade manually with File Upload instead, install each version in the path in turn.',
      verify: { expected: 'The FortiGate comes back after each reboot and ends on the 7.6.x target.' },
      rollback: 'See the undo steps: boot the other partition, or load 7.2 and restore the backup.',
      sources: [S.upgrade, S.about],
    },
    {
      key: 'verify',
      title: 'Check the FortiGate and update its definitions',
      diagramFocus: ['fgt76', 'users'],
      why: 'Confirm the version and which image is in each partition, update the security definitions, then test the traffic and VPNs your users depend on.',
      cli: { tool: 'other', code: 'get system status\ndiagnose sys flash list\nexecute update-now' },
      watchOut: 'Test site-to-site VPNs, IPsec remote access, routing, and the policies with security profiles. Compare the 7.2 and 7.6 backups if something is missing.',
      verify: { shell: 'text', code: 'get system status', expected: 'Version 7.6.x, the active partition holding the new image, and your test plan passing.' },
      rollback: 'From the console, boot the other partition (execute set-next-reboot, execute reboot), or load the 7.2 image and restore the pre-upgrade backup.',
      sources: [S.flash, S.cliUpgrade, S.nextReboot, S.downgrade],
    },
  ],
  finalChecks: '{{hostname}} reports FortiOS 7.6.x, it was reached through every step of the upgrade path, remote access works over IPsec, traffic and VPNs pass your tests, definitions are current, and the encrypted 7.2 backup and image are stored off the FortiGate.',
  teardown: 'After a few days of normal running, take a new encrypted configuration backup on 7.6 and keep the 7.2 backup until you’re sure you won’t roll back. Remove the old SSL VPN settings and policies if any remain.',
  related: {
    tools: ['vpn-tunnel-builder', 'firewall-rule-translator', 'cidr-subnet-planner'],
    walkthroughs: ['change-advisory-board', 'vpn-vs-ztna'],
    articles: ['it-end-of-support-dates'],
    cheatSheets: [],
    guides: ['fortigate-azure-site-to-site-vpn', 'fortigate-aws-site-to-site-vpn'],
  },
  nextSteps: [
    { label: 'FortiGate to AWS site-to-site VPN with BGP', href: '/guides/fortigate-aws-site-to-site-vpn' },
    { label: 'IT end-of-support dates 2027', href: '/articles/it-end-of-support-dates' },
  ],
  faqs: [
    { question: 'When did FortiOS 7.2 support end?', answer: 'Fortinet’s end of support for FortiOS 7.2 was 30 September 2026. FortiOS 7.4’s mainstream support ends in May 2027, and 7.6 is supported into 2030.' },
    { question: 'Can I upgrade straight from FortiOS 7.2 to 7.6?', answer: 'Follow the path the Upgrade Path Tool gives for your model and build, which can include intermediate versions. The firmware page can step through the path for you; bypassing it may lose configuration.' },
    { question: 'What happens to SSL VPN when I upgrade to FortiOS 7.6?', answer: 'From 7.6.3, SSL VPN tunnel mode is no longer supported on any model and its settings aren’t upgraded, so move users to IPsec VPN first. Web mode continues as Agentless VPN on models that support it.' },
    { question: 'Can I downgrade back to 7.2?', answer: 'Fortinet doesn’t recommend it: a downgrade keeps only basic settings such as interface IPs, static routes, DNS and admin accounts. Boot the previous partition, or load the 7.2 image and restore your pre-upgrade backup.' },
  ],
  status: 'draft',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 19 Dec 2026 by build chat 2 (C2 proposal batch B). Lock-out risk (SSL VPN tunnel mode removed in 7.6.3; each step reboots the firewall), so a draft for Chalks. From Fortinet’s 7.6.3 and 7.4.9 administration guides (upgrading individual devices, about firmware installations), the 7.6.0, 7.6.3, 7.6.6 and 7.6.7 release notes and admin pages (SSL VPN tunnel mode, 2 GB RAM models, downgrade), the 7.2 configuration backup page, the CLI reference for execute set-next-reboot, and two Fortinet community articles (flash list and partitions; FortiManager first). Not run here (no FortiGate). Ours, not Fortinet’s: the two show commands in the SSL VPN step (to find what uses it), testing on a lab unit, the VM snapshot (Fortinet’s community upgrade-path article also suggests it), and the teardown. Dates (7.2 end 30 Sep 2026, 7.4 May 2027, 7.6 Jan 2030) are from our IT Calendar import of endoflife.date; Fortinet’s own lifecycle page is behind sign-in, so the FAQ gives months only for 7.4 and 7.6.',
}
