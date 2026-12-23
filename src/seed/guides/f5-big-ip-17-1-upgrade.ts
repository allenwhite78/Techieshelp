/**
 * Upgrade guide (C2 proposal round 4, batch K): F5 BIG-IP 17.1 to 17.5 or 21.1 on a high availability pair.
 * Lock-out risk (the device reboots and may not load its configuration), so a draft for Chalks.
 * Brings the /end-of-support/f5-big-ip page. Label-to-source checked (npm run guides:labels).
 * Sources checked 23 Dec 2026 (F5):
 * - K60339442 and K15134306 (extracts): the pair procedure and commands. Detail from F5's 2022 PDF guide, since withdrawn.
 * - Release notes 21.1.0 and 21.1.0.3: 17.1 goes straight to 21.1; not on iSeries, VIPRION or vCMP; in-place upgrade experimental.
 * - Release notes 17.5.1.11: from 15.x or later; Advanced WAF notes.
 * - K5903 dates (17.1 to 31 Mar 2027, 17.5 to 1 Jan 2029, 21.1 to 5 May 2029), K7727 licence check dates, K9476: F5's
 *   knowledge site doesn't load here, so these were read in search extracts.
 * Not run (no BIG-IP here).
 */
import type { GuideSeed } from '.'

const S = {
  policy: { title: 'K5903: BIG-IP software support policy (F5)', url: 'https://my.f5.com/manage/s/article/K5903' },
  guide: { title: 'K60339442: Update or upgrade BIG-IP HA systems using the TMOS Shell (F5)', url: 'https://my.f5.com/manage/s/article/K60339442' },
  contents: { title: 'K84205182: BIG-IP update and upgrade guide, contents (F5)', url: 'https://my.f5.com/manage/s/article/K84205182' },
  ucs: { title: 'K13132: Backing up and restoring BIG-IP configuration files with a UCS archive (F5)', url: 'https://my.f5.com/manage/s/article/K13132' },
  notes21: { title: 'Upgrading to BIG-IP 21.1.0.3 (F5)', url: 'https://techdocs.f5.com/en-us/bigip-21-1-0-3/big-ip-release-notes/big-ip-upgrade.html' },
  new21: { title: 'New features in BIG-IP 21.1.0 (F5)', url: 'https://techdocs.f5.com/en-us/bigip-21-1-0/big-ip-release-notes/big-ip-new-features.html' },
  notes175: { title: 'Upgrading to BIG-IP 17.5.1.11 (F5)', url: 'https://techdocs.f5.com/en-us/bigip-17-5-1-11/big-ip-release-notes/big-ip-upgrade.html' },
  licence: { title: 'K7727: License activation may be required before an upgrade (F5)', url: 'https://my.f5.com/manage/s/article/K7727' },
  matrix: { title: 'K9476: Hardware and software compatibility matrix (F5)', url: 'https://my.f5.com/manage/s/article/K9476' },
  noLoad: { title: 'K02091043: The configuration has not yet loaded (F5)', url: 'https://my.f5.com/manage/s/article/K02091043' },
}

export const f5BigIp171Upgrade: GuideSeed = {
  slug: 'f5-big-ip-17-1-upgrade',
  title: 'Upgrade an F5 BIG-IP pair from 17.1',
  summary: 'Move a BIG-IP high availability pair off version 17.1 before support ends on 31 March 2027: choose 17.5 or 21.1 for your hardware, renew the licence check, back up, upgrade the standby unit on a new boot volume, fail over, test, then do the other one.',
  outcome: 'By the end both units run a supported BIG-IP version and are back in sync, and the old version is still on each of them if you need it.',
  inShort: 'Support for BIG-IP 17.1 ends on 31 March 2027. On rSeries, VELOS and virtual editions you can go straight to 21.1, supported until 5 May 2029. On iSeries and VIPRION hardware the newest you can run is 17.5, supported until 1 January 2029. Reactivate the licence first, because an old service check date stops the configuration loading. Install the new version on a separate volume on the standby unit, restart into it, fail over and test. Then do the other unit. To go back, restart from the old volume.',
  keyPoints: [
    { point: 'BIG-IP 21.x doesn’t run on iSeries, on VIPRION or as a vCMP guest. Those stay on 17.5.' },
    { point: 'Reactivate the licence before you install. It’s a common reason for a unit coming back without its configuration.' },
    { point: 'The new version goes on its own boot volume, so the old one stays ready.' },
    { point: 'Don’t sync the configuration while the two units run different versions.' },
    { point: 'Have console access and the local admin and root passwords before you restart anything.' },
  ],
  guideType: 'migrate',
  category: 'firewalls-vpn',
  vendors: ['f5'],
  product: 'BIG-IP',
  difficulty: 'advanced',
  timeMinutes: 240,
  costNote: 'Included with an active F5 support contract, which you also need to reactivate the licence',
  freeToTry: false,
  worksWith: 'BIG-IP 17.1 to 17.5.1 or 21.1, active and standby pair (December 2026)',
  roles: [
    { role: 'The Administrator role on both units' },
    { role: 'The root password, to copy the image and use the command line' },
  ],
  prerequisites: [
    { item: 'An active F5 support contract, and an account that can download BIG-IP software.' },
    { item: 'Console access to both units, not through the traffic they carry.' },
    { item: 'The local admin and root passwords, checked today.' },
    { item: 'A maintenance window. F5 says the first start on a new version can take 30 minutes or more.' },
  ],
  blastRadius: 'Every application behind this pair, and remote access if you use Access Policy Manager. A failover can drop connections.',
  productionWarning: 'Upgrade a test unit or virtual edition first if you have one. Never upgrade both units at the same time.',
  lockout: {
    beforeYouStart: 'Connect to the console of both units and sign in with the local admin and root accounts, not a RADIUS, LDAP or TACACS+ one. Download an archive from each unit. If you reach the management network through this BIG-IP, arrange another way in.',
    undo: 'On the console, sign in as root and run tmsh reboot volume followed by the old volume’s name. The unit comes back on 17.1 with its old configuration. While the other unit is still on 17.1, it keeps serving traffic.',
  },
  sceneSlug: 'guide-f5-big-ip-upgrade',
  variables: [
    { key: 'image', label: 'Image file name', default: 'BIGIP-21.1.0.3-0.0.20.iso', pattern: '^BIGIP-[A-Za-z0-9._-]+\\.iso$', help: 'The exact name of the file you downloaded' },
    { key: 'newVolume', label: 'New volume', default: 'HD1.2', pattern: '^[A-Z]{2}[0-9]\\.[A-Za-z0-9_-]+$' },
    { key: 'oldVolume', label: 'Volume you run from now', default: 'HD1.1', pattern: '^[A-Z]{2}[0-9]\\.[A-Za-z0-9_-]+$' },
    { key: 'standby', label: 'Standby unit’s management address', default: '192.0.2.12', pattern: '^[0-9a-fA-F.:]+$' },
  ],
  steps: [
    {
      key: 'choose',
      title: 'Choose your version and check the pair',
      diagramFocus: ['unitA', 'unitB'],
      why: 'Your hardware decides how far you can go. Both units should be healthy and in sync before you change anything.',
      portal: {
        settings: [
          { setting: 'rSeries, VELOS and Virtual Edition', value: '21.1, or 17.5 if you want a smaller step' },
          { setting: 'iSeries and VIPRION, including vCMP guests', value: '17.5. Check your model’s own end of support date too' },
        ],
      },
      cli: { tool: 'other', code: 'tmsh show sys version\ntmsh show sys hardware\ntmsh show sys software status\ntmsh show cm failover-status\ntmsh show cm sync-status' },
      watchOut: 'For 21.1, iRules LX workspaces that use Node.js 0.12 must move to version 6 or later first. New SSL profiles based on the default ones also use TLS 1.3. On rSeries and VELOS, check which F5OS version your BIG-IP version needs.',
      verify: { expected: 'One unit is active and the other is standby, both are In Sync, and you know which volume each one runs from.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.policy, S.matrix, S.notes21, S.new21, S.notes175],
    },
    {
      key: 'licence',
      title: 'Check and reactivate the licence',
      diagramFocus: ['unitA', 'unitB', 'f5'],
      why: 'Each version has a licence check date. If your service check date is earlier, the unit restarts but doesn’t load its configuration.',
      portal: {
        breadcrumb: [{ item: 'System' }, { item: 'License' }, { item: 'Re-activate' }],
        settings: [
          { setting: 'Date needed for 17.5', value: '12 February 2025 or later' },
          { setting: 'Date needed for 21.1', value: '15 April 2026 or later' },
        ],
      },
      cli: { tool: 'other', code: 'tmsh show sys license | grep "Service Check Date"' },
      watchOut: 'F5 warns that reactivating can interrupt traffic. Do the standby unit first, then fail over before you do the other one. Do it before you install the new version, because the new volume takes a copy of the licence.',
      verify: { shell: 'bash', code: 'tmsh show sys license | grep "Service Check Date"', expected: 'A date on or after the one you need, on both units.' },
      rollback: 'You don’t need to undo this. If the date doesn’t change, contact F5 before you go on.',
      sources: [S.licence, S.guide],
    },
    {
      key: 'backup',
      title: 'Back up and turn off automatic sync',
      diagramFocus: ['unitA', 'unitB', 'backup'],
      why: 'The archive holds the unit’s configuration, licence and certificates. Automatic sync could send settings between two different versions halfway through.',
      portal: {
        settings: [
          { setting: 'System > Archives > Create', value: 'On both units. Encrypt it with a passphrase and download it' },
          { setting: 'Device Management > Overview', value: 'Sync the group one last time, from the unit with the newest configuration' },
          { setting: 'Device Management > Device Groups > Sync Type', value: 'Manual with Incremental Sync' },
        ],
      },
      cli: { tool: 'other', code: '# on both units\ntmsh load sys config verify\ntmsh save sys config\ntmsh run util qkview' },
      watchOut: 'You can’t restore an encrypted archive without its passphrase, so store it in your password manager. The archive contains private keys. Upload the QKView file to F5 iHealth, which reports known upgrade problems. The archive leaves out the root crontab: if you use it, copy /var/spool/cron/root as well.',
      verify: { expected: 'The configuration check finds no errors, an archive from each unit is stored somewhere else, and iHealth shows nothing you need to fix first.' },
      rollback: 'Set Sync Type back to what it was.',
      sources: [S.contents, S.ucs, S.guide],
    },
    {
      key: 'standby',
      title: 'Install on the standby unit and restart it',
      diagramFocus: ['unitB'],
      why: 'The active unit carries on serving traffic. Installing to a new volume leaves the running version alone.',
      cli: { tool: 'other', code: '# from your computer\nscp {{image}} {{image}}.md5 root@{{standby}}:/shared/images/\n\n# on the standby unit\ncd /shared/images && md5sum {{image}} && cat {{image}}.md5\ntmsh install sys software image {{image}} volume {{newVolume}} create-volume\ntmsh show sys software status\n\n# when it says complete\ntmsh reboot volume {{newVolume}}' },
      watchOut: 'Check that you’re on the standby unit before you restart it. The two checksums must match. If the volume already exists and isn’t in use, leave out create-volume: installing erases what’s on it. If you changed the configuration after installing, run cpcfg --source={{oldVolume}} {{newVolume}} before you restart. Don’t use the in-place upgrade in 21.1: F5 calls it experimental.',
      verify: { shell: 'bash', code: 'tmsh show sys version\ntmsh show sys software status\ntmsh show cm failover-status', expected: 'The new version, running from {{newVolume}}, with the unit as standby. Its virtual servers and VLANs are all there.' },
      rollback: 'tmsh reboot volume {{oldVolume}} on this unit. If the configuration hasn’t loaded, F5’s article K02091043 helps you find out why. The usual cause is the licence date in step 2.',
      sources: [S.guide, S.new21, S.noLoad],
    },
    {
      key: 'failover',
      title: 'Fail over and test',
      diagramFocus: ['unitA', 'unitB', 'apps'],
      why: 'This is the real test of the new version, and the old one is a single command away.',
      cli: { tool: 'other', code: '# on the active unit, which is still on 17.1\ntmsh run sys failover standby\ntmsh show cm failover-status' },
      watchOut: 'If you use Advanced WAF, read the cookie notes in the release notes first. F5 warns that visitors can be blocked after the upgrade, and suggests turning off the modified domain cookie violation for 24 hours. Don’t sync the configuration yet.',
      verify: { expected: 'The upgraded unit is active. Your main applications, sign-in pages and health monitors work from outside.' },
      rollback: 'Run tmsh run sys failover standby on the upgraded unit. Traffic goes back to the unit on 17.1.',
      sources: [S.guide, S.notes21, S.notes175],
    },
    {
      key: 'second',
      title: 'Upgrade the other unit and turn sync back on',
      diagramFocus: ['unitA', 'unitB', 'backup'],
      why: 'Until you do this, a failover would put you back on the old version.',
      portal: {
        settings: [
          { setting: 'On the unit that’s now standby', value: 'Repeat step 4' },
          { setting: 'Device Management > Overview', value: 'Sync from the active unit to the group' },
          { setting: 'Device Management > Device Groups > Sync Type', value: 'Back to what it was' },
          { setting: 'System > Archives > Create', value: 'A new archive on each unit' },
        ],
      },
      cli: { tool: 'other', code: 'tmsh show cm sync-status\ntmsh show cm failover-status' },
      watchOut: 'Leave this for a day or two if you want to watch the new version first, but don’t change the configuration in the meantime. Check the sync direction before you confirm it, because it overwrites the other unit.',
      verify: { expected: 'Both units run the new version and show In Sync, and a failover in each direction works.' },
      rollback: 'Restart the standby unit from {{oldVolume}}, fail over to it, then restart the other one from {{oldVolume}}. Configuration changes made since the upgrade aren’t on the old volumes.',
      sources: [S.guide],
    },
  ],
  finalChecks: 'Both units run the same supported version, they’re In Sync, failover works both ways, applications and monitors are healthy, and there’s a new archive from each unit.',
  teardown: 'Keep the old volume for a few weeks, then delete it and the image files if you need the space. Keep the 17.1 archives until then.',
  related: {
    tools: ['load-balancer-health-check-planner', 'sla-downtime-calculator'],
    walkthroughs: ['change-advisory-board'],
    articles: ['it-end-of-support-dates'],
    cheatSheets: [],
    guides: ['cisco-ios-xe-17-12-to-17-18-upgrade'],
  },
  nextSteps: [
    { label: 'IT end-of-support dates 2027', href: '/articles/it-end-of-support-dates' },
  ],
  faqs: [
    { question: 'When does F5 stop supporting BIG-IP 17.1?', answer: 'On 31 March 2027. After that it gets no more fixes, including security fixes.' },
    { question: 'Should I choose 17.5 or 21.1?', answer: 'Choose 21.1 if your platform supports it, because it’s supported until 5 May 2029. 17.5 is supported until 1 January 2029, and is the only choice on iSeries and VIPRION.' },
    { question: 'Can I go straight from 17.1 to 21.1?', answer: 'Yes. F5 lists it as a supported path. From 15.1 or 16.1, go to 17.5 first.' },
    { question: 'I have one BIG-IP, not a pair. What changes?', answer: 'Skip the failover and sync steps. Your applications are offline while it restarts, so allow at least an hour.' },
    { question: 'Why did my BIG-IP come back without its configuration?', answer: 'The usual cause is an old service check date on the licence. Reactivate the licence, or restart from the old volume and reactivate it there.' },
  ],
  status: 'draft',
  reviewIntervalDays: 60,
  reviewNotes: 'Written 23 Dec 2026 by build chat 2 (C2 proposal round 4, batch K) under the label-to-source check. A draft, because a failed upgrade can take a load balancer and remote access offline: publish after Chalks’ review. Not run (no BIG-IP here), so somebody with one should try it. F5’s knowledge site doesn’t load from here. The support dates, licence check dates and hardware limits (K5903, K7727, K9476) were read in search extracts, and agree with F5’s release notes and other sites. The detail of the procedure was read in F5’s PDF guide of 2022 (16.x examples), which F5 has since taken down. Extracts of its online replacement, K60339442 and K15134306, give the same commands and order, but the full articles couldn’t be read: open them at the next review. The default image name is an example. Ours, not F5’s: reactivating on the standby unit first, waiting a day or two, checking the passwords, how long to keep the old volume, and an hour for a single unit.',
}
