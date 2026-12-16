/**
 * Upgrade guide (roadmap C2 item 2.8): upgrade a standalone Palo Alto Networks firewall from PAN-OS 11.1 or 11.2 to
 * PAN-OS 12.1. Unlocks the /end-of-support/pan-os page.
 * Written under the label-to-source check (npm run guides:labels).
 * Sources checked 16 Dec 2026:
 * - End-of-Life Summary (PAN-OS & Panorama): 11.1 end of life 3 May 2027, extended support to 31 Aug 2027; 11.2 2 May
 *   2027 / 31 Aug 2027; 12.1 released 28 Aug 2025, 28 Aug 2028 / 28 Aug 2029; 12.2 released 30 Jul 2026, 30 Jul 2029.
 *   End-of-Life Policy: from 12.1, major releases are supported for 48 months; hardware's last supported OS is supported
 *   to the hardware's end of life (Hardware End-of-Life Dates page). Our IT Calendar import's dates match.
 * - Determine the Upgrade Path: on the firewall, Device > Software, "Currently Installed"; from 11.1 or 11.2 you can use
 *   Skip Software Version to upgrade directly to 12.1; for manual upgrades upgrade from the latest maintenance release
 *   of each release on the path; don't install a feature release's base image unless it's the target; 11.1.3+ clear
 *   Base Releases to see preferred releases.
 * - PAN-OS Upgrade Checklist: review the path, the release notes' known issues and Upgrade/Downgrade Considerations for
 *   every release on the path; from 12.1, supported plugin versions are downloaded with the PAN-OS image.
 * - Upgrade a Standalone Firewall: plan for the outage window and a reliable power source (power loss can make the
 *   firewall unusable); upgrade a WildFire appliance that receives samples first; Device > Setup > Operations, Export
 *   named configuration snapshot, store it off the firewall; User-ID mappings are cleared (show user ... commands
 *   before and after); Device > Dynamic Updates, latest content (Check Now, Download, Install); Device > Software,
 *   Check Now, Download, Install, reboot (Yes, or Device > Setup > Operations, Reboot Device); regenerate or re-import
 *   certificates for OpenSSL Security Level 2 (RSA 2048+, ECDSA 256+, SHA256+); Monitor > Session Browser shows new
 *   sessions; Device History.
 * - Install Content Updates: always update content before PAN-OS; every PAN-OS version has a minimum content release.
 * - Use CLI Commands for Upgrade Tasks: show system info; request content upgrade check / download latest / install;
 *   request system software check / info / download version <v> / install version <v>; request restart system.
 * - Downgrade PAN-OS: to an earlier feature release, restore the configuration for that release first; always
 *   downgrade into a configuration that matches the software version; a failed downgrade may need maintenance mode, a
 *   factory reset and the configuration exported before the upgrade.
 */
import type { GuideSeed } from '.'

const S = {
  eol: { title: 'End-of-Life Summary: PAN-OS and Panorama (Palo Alto Networks)', url: 'https://www.paloaltonetworks.com/services/support/end-of-life-announcements/end-of-life-summary' },
  path: { title: 'Determine the Upgrade Path to PAN-OS 11.1 and later releases (Palo Alto Networks)', url: 'https://docs.paloaltonetworks.com/pan-os/11-1/pan-os-upgrade/upgrade-pan-os/upgrade-the-firewall-pan-os/determine-the-upgrade-path' },
  checklist: { title: 'PAN-OS Upgrade Checklist (Palo Alto Networks)', url: 'https://docs.paloaltonetworks.com/pan-os/11-1/pan-os-upgrade/upgrade-pan-os/pan-os-upgrade-checklist' },
  considerations: { title: 'Upgrade/Downgrade Considerations (Palo Alto Networks)', url: 'https://docs.paloaltonetworks.com/pan-os/11-1/pan-os-upgrade/upgrade-pan-os/upgradedowngrade-considerations' },
  standalone: { title: 'Upgrade a Standalone Firewall (Palo Alto Networks)', url: 'https://docs.paloaltonetworks.com/pan-os/11-1/pan-os-upgrade/upgrade-pan-os/upgrade-the-firewall-pan-os/upgrade-a-standalone-firewall' },
  content: { title: 'Install Content Updates (Palo Alto Networks)', url: 'https://docs.paloaltonetworks.com/pan-os/11-1/pan-os-upgrade/software-and-content-updates/install-content-and-software-updates' },
  cli: { title: 'Use CLI Commands for Upgrade Tasks (Palo Alto Networks)', url: 'https://docs.paloaltonetworks.com/pan-os/11-1/pan-os-upgrade/cli-commands-for-upgrade/use-cli-commands-for-upgrade-tasks' },
  downgrade: { title: 'Downgrade PAN-OS (Palo Alto Networks)', url: 'https://docs.paloaltonetworks.com/pan-os/11-1/pan-os-upgrade/upgrade-pan-os/downgrade-pan-os' },
}

export const panos11To121Upgrade: GuideSeed = {
  slug: 'panos-11-to-12-1-upgrade',
  title: 'Upgrade a Palo Alto Networks firewall from PAN-OS 11.1 or 11.2 to 12.1',
  summary: 'PAN-OS 11.1 and 11.2 reach end of life in May 2027. Back up the configuration off the firewall, install the latest content, upgrade a standalone firewall to PAN-OS 12.1 (supported to August 2028) and check traffic, User-ID and certificates afterwards.',
  outcome: 'The firewall runs a PAN-OS 12.1 preferred release with current content, passes traffic, and has a configuration backup from before the upgrade stored off the firewall.',
  inShort: 'PAN-OS 11.1 reaches end of life on 3 May 2027 and 11.2 on 2 May 2027, with extended support only to 31 August 2027. PAN-OS 12.1 is supported to 28 August 2028. Read the release notes and the upgrade and downgrade considerations, export a named configuration snapshot off the firewall, install the latest Applications and Threats content, then download and install 12.1 from Device > Software and reboot. Check sessions, User-ID mappings and certificates afterwards.',
  keyPoints: [
    { point: 'PAN-OS 11.1 and 11.2 reach end of life in May 2027; PAN-OS 12.1 is supported to 28 August 2028.' },
    { point: 'From 11.1 or 11.2 you can upgrade straight to 12.1.' },
    { point: 'Export a named configuration snapshot and keep it off the firewall: it’s your way back.' },
    { point: 'Install content updates before PAN-OS: every release needs a minimum content version.' },
    { point: 'A power cut during the upgrade can leave the firewall unusable; use a reliable power source.' },
  ],
  guideType: 'migrate',
  category: 'firewalls-vpn',
  vendors: ['palo-alto-networks'],
  product: 'PAN-OS',
  difficulty: 'intermediate',
  timeMinutes: 90,
  costNote: 'Included with a valid Palo Alto Networks support licence',
  freeToTry: false,
  worksWith: 'Standalone Palo Alto Networks next-generation firewalls, PAN-OS 11.1 or 11.2 to 12.1 (December 2026)',
  licences: 'An active support licence on the firewall, to download PAN-OS software and content updates.',
  roles: [{ role: 'Superuser on the firewall’s web interface and CLI' }],
  prerequisites: [
    { item: 'A standalone firewall on PAN-OS 11.1 or 11.2. For an HA pair, follow Palo Alto Networks’ HA upgrade procedure, one peer at a time.' },
    { item: 'An outage window, and console access in case the firewall doesn’t come back.' },
  ],
  blastRadius: 'Everything that passes through the firewall: traffic stops while it reboots.',
  productionWarning: 'Upgrade in an outage window, with console access and a reliable power source. If a WildFire appliance receives samples from the firewall, upgrade it first.',
  sceneSlug: 'guide-panos-upgrade',
  variables: [
    { key: 'version', label: 'Target PAN-OS 12.1 release', default: '12.1.7', pattern: '^12\\.1\\.[0-9]{1,2}(-h[0-9]{1,2})?$', help: 'Pick a preferred 12.1 release: clear Base Releases in Device > Software to see them.' },
    { key: 'fw', label: 'Firewall name', default: 'fw01', pattern: '^[A-Za-z0-9-]{1,40}$' },
  ],
  steps: [
    {
      key: 'check',
      title: 'Check the version and the path',
      diagramFocus: ['fw'],
      why: 'PAN-OS 11.1 and 11.2 reach end of life in May 2027. From either, you can upgrade directly to 12.1. Find the installed release and pick a 12.1 preferred release.',
      cli: { tool: 'other', code: 'show system info | match sw-version\nrequest system software info preferred' },
      portal: {
        breadcrumb: [{ item: 'Device' }, { item: 'Software' }],
        settings: [
          { setting: 'Currently Installed', value: 'The release with a check mark is the one running' },
          { setting: 'Base Releases', value: 'Clear it to see only preferred releases' },
        ],
      },
      watchOut: 'Upgrade from the latest maintenance release of the release you’re on, and don’t install a feature release’s base image unless it’s the target.',
      verify: { expected: 'sw-version shows 11.1 or 11.2, and you’ve chosen a 12.1 preferred release ({{version}}).' },
      rollback: 'Nothing has changed yet.',
      sources: [S.path, S.cli, S.eol],
    },
    {
      key: 'review',
      title: 'Read the upgrade and downgrade considerations',
      diagramFocus: ['notes'],
      why: 'Palo Alto Networks’ checklist is to review the known issues, changes to default behaviour and the Upgrade/Downgrade Considerations for every release you pass through.',
      portal: {
        settings: [
          { setting: 'Release notes', value: 'Known issues and changes to default behaviour in 12.1 and its maintenance releases' },
          { setting: 'Upgrade/Downgrade Considerations', value: 'Every feature you use that’s listed for 12.1' },
          { setting: 'Plugins', value: 'From 12.1, supported plugin versions download with the PAN-OS image' },
        ],
      },
      watchOut: 'If the firewall forwards samples to a WildFire appliance, upgrade the appliance first.',
      verify: { expected: 'A list of the considerations that apply to your firewall, with what you’ll do about each.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.checklist, S.considerations, S.standalone],
    },
    {
      key: 'backup',
      title: 'Export the configuration off the firewall',
      diagramFocus: ['backup'],
      why: 'The firewall saves a configuration backup itself, but Palo Alto Networks’ advice is to export one and keep it off the firewall. It’s what you restore if the upgrade or a downgrade goes wrong.',
      portal: {
        breadcrumb: [{ item: 'Device' }, { item: 'Setup' }, { item: 'Operations' }],
        settings: [{ setting: 'Export named configuration snapshot', value: 'running-config.xml, saved somewhere other than the firewall' }],
      },
      watchOut: 'If User-ID is on, the upgrade clears the IP address-to-username and group mappings. To estimate how long remapping will take, run show user user-id-agent state all, show user server-monitor state all and show user group-mapping statistics.',
      verify: { expected: 'running-config.xml from {{fw}} is saved off the firewall.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.standalone],
    },
    {
      key: 'content',
      title: 'Install the latest content',
      diagramFocus: ['fw'],
      why: 'Always update content before PAN-OS: every PAN-OS release needs a minimum Applications and Threats content version.',
      cli: { tool: 'other', code: 'request content upgrade check\nrequest content upgrade info' },
      portal: {
        breadcrumb: [{ item: 'Device' }, { item: 'Dynamic Updates' }],
        settings: [{ setting: 'Applications and Threats', value: 'Check Now, then Download and Install the latest version (or use request content upgrade download and install with that version from the CLI)' }],
      },
      verify: { expected: 'The installed Applications and Threats version meets the minimum in the 12.1 release notes.' },
      rollback: 'Revert to the previous content version from Device > Dynamic Updates.',
      sources: [S.content, S.standalone, S.cli],
    },
    {
      key: 'upgrade',
      title: 'Download and install PAN-OS 12.1',
      diagramFocus: ['fw', 'new'],
      why: 'Download and install the target release, then reboot. Traffic stops while the firewall restarts.',
      cli: { tool: 'other', code: 'request system software download version {{version}}\nrequest system software install version {{version}}\nrequest restart system' },
      portal: {
        breadcrumb: [{ item: 'Device' }, { item: 'Software' }],
        settings: [
          { setting: 'Check Now', value: 'Lists the releases available to the firewall' },
          { setting: 'Download, then Install', value: '{{version}}' },
          { setting: 'Reboot', value: 'Click Yes when prompted, or Device > Setup > Operations > Reboot Device' },
        ],
      },
      watchOut: 'Keep the console connected and the power steady: a power cut during the upgrade can make the firewall unusable. Wait for the download job to finish before you install (the CLI prints its job id).',
      verify: { expected: 'After the reboot, show system info reports sw-version {{version}}.' },
      rollback: 'To go back to 11.x, follow Palo Alto Networks’ feature-release downgrade: restore the configuration for that release first, and always downgrade into a configuration that matches the software version. If a downgrade fails, Palo Alto Networks’ last resort is maintenance mode, a factory reset and the configuration you exported before the upgrade.',
      sources: [S.standalone, S.cli, S.downgrade],
    },
    {
      key: 'verify',
      title: 'Check traffic, User-ID and certificates',
      diagramFocus: ['new'],
      why: 'Confirm the firewall passes traffic and User-ID has repopulated before you hand it back. Certificates must meet OpenSSL Security Level 2.',
      cli: { tool: 'other', code: 'show system info | match sw-version\nshow user ip-user-mapping all\nshow user group list' },
      portal: {
        settings: [
          { setting: 'Monitor > Session Browser', value: 'New sessions are appearing' },
          { setting: 'Certificates', value: 'Regenerate or re-import any below RSA 2048-bit, ECDSA 256-bit or a SHA256 digest' },
          { setting: 'Device > Summary > Software', value: 'Device History shows the upgrade' },
        ],
      },
      verify: { expected: 'New sessions in the Session Browser, User-ID mappings back to their usual numbers, and no weak certificates left.' },
      rollback: 'As in the previous step: downgrade into the matching configuration.',
      sources: [S.standalone, S.cli],
    },
  ],
  finalChecks: '{{fw}} runs PAN-OS {{version}} with current content, the Session Browser shows new sessions, User-ID mappings have repopulated, certificates meet OpenSSL Security Level 2, and the pre-upgrade configuration export is kept off the firewall.',
  related: {
    tools: ['firewall-rule-translator', 'port-lookup', 'change-risk-assessment'],
    walkthroughs: ['change-advisory-board'],
    articles: ['it-end-of-support-dates', 'firewall-rule-syntax-iptables-asa-nsg-aws'],
    cheatSheets: ['common-ports'],
    guides: ['fortigate-azure-site-to-site-vpn', 'citrix-2203-to-2607-ltsr'],
  },
  nextSteps: [
    { label: 'IT end-of-support dates 2027', href: '/articles/it-end-of-support-dates' },
    { label: 'Firewall rule syntax compared', href: '/articles/firewall-rule-syntax-iptables-asa-nsg-aws' },
  ],
  faqs: [
    { question: 'When do PAN-OS 11.1 and 11.2 reach end of life?', answer: 'PAN-OS 11.1 on 3 May 2027 and 11.2 on 2 May 2027. Extended support for both runs to 31 August 2027.' },
    { question: 'Why 12.1 and not 12.2?', answer: '12.1 has been out since August 2025 and is supported to 28 August 2028; 12.2, released in July 2026, is supported to 30 July 2029. Pick the release that has a preferred release for your model and features.' },
    { question: 'Can I go straight from 11.1 to 12.1?', answer: 'Yes. Palo Alto Networks’ upgrade path page says you can upgrade directly from 11.1 or 11.2 to 12.1, ideally from the latest maintenance release of the release you’re on.' },
    { question: 'What about hardware that can’t run 12.1?', answer: 'Palo Alto Networks lists each model’s last supported PAN-OS on its Hardware End-of-Life Dates page, and supports that release on that hardware until the hardware’s own end of life.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 16 Dec 2026 by build chat 2 (roadmap item 2.8) under the label-to-source check, from Palo Alto Networks’ End-of-Life Summary and End-of-Life Policy, and the PAN-OS Upgrade Guide pages (Determine the Upgrade Path, Upgrade Checklist, Upgrade/Downgrade Considerations, Upgrade a Standalone Firewall, Install Content Updates, Use CLI Commands for Upgrade Tasks, Downgrade PAN-OS). The upgrade guide pages read are the 11-1 book, which covers 11.1 and later and names 12.1; a 12-1 copy of the standalone page wasn’t found. Not run here (no PAN-OS device or CLI): the CLI lines are exactly as on Palo Alto Networks’ CLI page (content download and install are left to the web interface, since the CLI form needs the content version); "| match sw-version" is the CLI’s output filter. Ours, not Palo Alto Networks’: the content rollback wording (the upgrade guide’s contents list a Revert Content Updates page, not read here), console access, counting User-ID mappings before the upgrade, the default target 12.1.7 (pick your own preferred release), and the 12.1 vs 12.2 advice. The Hardware End-of-Life Dates page is the source for the hardware FAQ.',
}
