/**
 * Upgrade guide (roadmap C2 item 2.8): upgrade Citrix Virtual Apps and Desktops from 2203 LTSR to 2607 LTSR in place.
 * Unlocks the /end-of-support/citrix-virtual-apps-and-desktops page.
 * Written under the label-to-source check (npm run guides:labels).
 * Sources checked 16 Dec 2026:
 * - Citrix lifecycle (citrix.com/support/LTSR, product matrix; dates also in our IT Calendar import): a LTSR reaches End
 *   of Life 3 years after release (2203 LTSR was 5 years: EOL 23 Mar 2027, extended support to 23 Mar 2032); 2607 LTSR
 *   released 18 Aug 2026, EOL 17 Aug 2029. Current Releases: EOM 6 months, EOL 18 months after release.
 * - "Upgrade a deployment" (2507 LTSR and 2607 LTSR pages): in-place upgrade by running the new release's installer;
 *   AutoSelect on the ISO; upgrade sequence Prepare → License Server first → StoreFront → Director → Provisioning (own
 *   media) → half the Delivery Controllers → Studio → database and site → remaining Controllers → VDAs → catalogs and
 *   Delivery Groups → other components; a single-Controller site is inoperable during the upgrade; upgraded Controllers
 *   can't process requests until the whole site is upgraded; don't create, delete or update catalogs until all
 *   Controllers and the database are upgraded; LAS is the only way to license on-premises components after 15 Apr 2026,
 *   minimum LAS-compatible versions include 2203 LTSR CU7; "Versions you can upgrade" lists the 2203 CUs each target
 *   accepts; Preview/Early Release versions can't be upgraded.
 * - Preparation (2607 LTSR): Customer Success Services date at least 2021.11.15; LicServVerify.exe -h <fqdn> -p 27000 -v
 *   from the XenDesktop Setup folder of the media; back up the site, monitoring and configuration logging databases
 *   (CTX135207), restorable if problems appear after the upgrade; an unsupported SQL Server stops the upgrade and
 *   /ignore_db_check_failure doesn't bypass it; back up StoreFront App_Data files per store; remove PvD, AppDisks and
 *   unsupported host connections; close consoles and PowerShell sessions; preliminary site tests write
 *   PreliminarySiteTestResult.html.
 * - Upgrade the database and site (2607 LTSR): Site Manager on the upgraded Controllers, automatic (or Update-XDSite in
 *   PowerShell) or manual with DisableServices.ps1, UpgradeSiteDatabase.sql, UpgradeMonitorDatabase.sql,
 *   UpgradeLoggingDatabase.sql (only if changed), EnableServices.ps1, then Finish upgrade; afterwards it tests the site
 *   and writes an HTML report; if problems are found, restore the database backup and upgrade again after fixing them.
 * - VDAs: upgrade on the master image (MCS) then update the catalog; Citrix's catalog and Delivery Group actions include
 *   "Upgrade a catalog or revert an upgrade" and "Upgrade a Delivery Group or revert an upgrade"; a VDA upgrade restarts
 *   the machine; don't mix VDA versions in one catalog. 2607 LTSR what's new: after upgrading VDAs to this version you
 *   don't need to update the catalog's functional level.
 */
import type { GuideSeed } from '.'

const S = {
  ltsr: { title: 'Lifecycle milestones and servicing options for Citrix Virtual Apps and Desktops (Citrix)', url: 'https://www.citrix.com/support/LTSR' },
  matrix: { title: 'Product Matrix: Citrix Virtual Apps and Desktops (Citrix)', url: 'https://www.citrix.com/support/product-lifecycle/product-matrix' },
  upgrade: { title: 'Upgrade a deployment, 2607 LTSR (Citrix)', url: 'https://docs.citrix.com/en-us/citrix-virtual-apps-desktops/2607-ltsr/upgrade-migrate/upgrade.html' },
  upgrade2507: { title: 'Upgrade a deployment, 2507 LTSR: versions, sequence and limitations (Citrix)', url: 'https://docs.citrix.com/us/en/citrix-virtual-apps-desktops/2507-ltsr/upgrade-migrate/upgrade.html' },
  prep: { title: 'Preparation, 2607 LTSR (Citrix)', url: 'https://docs.citrix.com/us/en/citrix-virtual-apps-desktops/2607-ltsr/upgrade-migrate/upgrade/preparation.html' },
  db: { title: 'Upgrade the database and site, 2607 LTSR (Citrix)', url: 'https://docs.citrix.com/en-us/citrix-virtual-apps-desktops/2607-ltsr/upgrade-migrate/upgrade-database-and-site' },
  whatsNew: { title: 'Citrix Virtual Apps and Desktops 7 2607 LTSR, about the release (Citrix)', url: 'https://docs.citrix.com/en-us/citrix-virtual-apps-desktops/2607-ltsr/whats-new/whats-new-node' },
  versions: { title: 'Upgrade and migrate: versions you can upgrade (Citrix)', url: 'https://docs.citrix.com/us/en/citrix-virtual-apps-desktops/current-release/upgrade-migrate.html' },
  intersect: { title: 'Upgrade and migrate, 2203 LTSR: the “version intersect” warning (Citrix)', url: 'https://docs.citrix.com/us/en/citrix-virtual-apps-desktops/2203-ltsr/upgrade-migrate.html' },
}

export const citrix2203To2607Ltsr: GuideSeed = {
  slug: 'citrix-2203-to-2607-ltsr',
  title: 'Upgrade Citrix Virtual Apps and Desktops 2203 LTSR to 2607 LTSR',
  summary: 'Citrix Virtual Apps and Desktops 2203 LTSR reaches End of Life on 23 March 2027. Check your version and licensing, back up the databases, then upgrade in Citrix’s order: License Server, StoreFront and Director, half the Delivery Controllers, the database and site, the other Controllers, then the VDAs.',
  outcome: 'The site runs 2607 LTSR, supported to August 2029, with its databases upgraded, every Delivery Controller and VDA on the new release, and backups kept from before the database upgrade.',
  inShort: 'Citrix Virtual Apps and Desktops 2203 LTSR reaches End of Life on 23 March 2027; 2607 LTSR, released in August 2026, is supported to 17 August 2029. Licensing now has to use the License Activation Service, so upgrade the License Server first and check it with LicServVerify. Back up the site, monitoring and configuration logging databases, upgrade StoreFront and Director, upgrade half the Delivery Controllers with the 2607 installer, upgrade the database and site in Site Manager, then upgrade the remaining Controllers and the VDAs.',
  keyPoints: [
    { point: 'Citrix Virtual Apps and Desktops 2203 LTSR reaches End of Life on 23 March 2027; 2607 LTSR is supported to 17 August 2029.' },
    { point: 'The License Activation Service is the only way to license on-premises Citrix components after 15 April 2026; upgrade the License Server first.' },
    { point: 'Back up the site, monitoring and configuration logging databases first: they’re your way back.' },
    { point: 'Upgrade half the Delivery Controllers, then the database and site, then the rest, so users keep connecting.' },
    { point: 'Don’t create, delete or update machine catalogs until every Controller and the database are upgraded.' },
  ],
  guideType: 'migrate',
  category: 'virtualisation',
  vendors: ['citrix'],
  product: 'Citrix Virtual Apps and Desktops',
  difficulty: 'advanced',
  timeMinutes: 240,
  costNote: 'Included with a valid Citrix Customer Success Services subscription',
  freeToTry: false,
  worksWith: 'Citrix Virtual Apps and Desktops 2203 LTSR to 2607 LTSR, on-premises (December 2026)',
  licences: 'Citrix Virtual Apps and Desktops licences with Customer Success Services dated 2021.11.15 or later.',
  roles: [{ role: 'Local administrator on each Citrix server, and a full administrator in the site' }, { role: 'A database administrator, or db_owner on the Citrix databases' }],
  prerequisites: [
    { item: 'A 2203 LTSR site with at least two Delivery Controllers. With one, the site can’t broker connections during the upgrade.' },
    { item: 'The 2607 LTSR ISO from Citrix’s download site.' },
    { item: 'A maintenance window, and a test site or a copy of the databases if you have one.' },
  ],
  blastRadius: 'The whole Citrix site: every published app and desktop it brokers.',
  productionWarning: 'Plan a maintenance window: while the database is upgraded, the Controllers can’t broker new connections. Upgrade a test site first if you have one.',
  sceneSlug: 'guide-citrix-ltsr-upgrade',
  variables: [
    { key: 'licenseServer', label: 'License Server FQDN', default: 'ctxlic01.contoso.example', pattern: '^[A-Za-z0-9.-]{1,120}$' },
    { key: 'store', label: 'StoreFront store name', default: 'Store', pattern: '^[A-Za-z0-9 _-]{1,60}$' },
  ],
  steps: [
    {
      key: 'check',
      title: 'Check your version, CU and licensing',
      diagramFocus: ['old'],
      why: 'Citrix lists which 2203 cumulative updates each new release accepts, and the License Activation Service needs 2203 LTSR CU7 or later. Confirm the Controllers’ version first.',
      powershell: 'Add-PSSnapin Citrix*\nGet-BrokerController | Format-Table DNSName, ControllerVersion, State',
      watchOut: 'Citrix warns about the “version intersect”: if your current CU was released after the target LTSR or its latest CU, wait for the next CU of the new LTSR so you don’t overwrite newer fixes. Preview and Early Release versions can’t be upgraded.',
      verify: { expected: 'Every Controller reports the same 2203 version, and your CU is on the target’s “Versions you can upgrade” list.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.versions, S.intersect, S.upgrade2507, S.matrix],
    },
    {
      key: 'prepare',
      title: 'Back up the databases and StoreFront',
      diagramFocus: ['db', 'sf'],
      why: 'If problems appear after the upgrade, Citrix’s answer is to restore the site, monitoring and configuration logging database backups. An unsupported SQL Server version stops the upgrade.',
      portal: {
        settings: [
          { setting: 'Databases', value: 'Back up the site, monitoring and configuration logging databases (Citrix article CTX135207)' },
          { setting: 'SQL Server', value: 'Check the target release supports your SQL Server version; upgrade SQL Server first if not' },
          { setting: 'StoreFront', value: 'Copy C:\\inetpub\\wwwroot\\Citrix\\{{store}}\\App_Data (default.ica and other customised files) for each store' },
          { setting: 'PvD and AppDisks', value: 'Remove them, and delete connections to unsupported hosts' },
        ],
      },
      watchOut: 'Close Studio, other consoles and PowerShell sessions and stop third-party monitoring agents before you run any installer. Take VM snapshots of the Citrix servers too, if your hypervisor allows it.',
      verify: { expected: 'Restorable backups of all three databases and each store’s App_Data folder, and a supported SQL Server version.' },
      rollback: 'Nothing has changed in the site yet.',
      sources: [S.prep],
    },
    {
      key: 'license',
      title: 'Upgrade the License Server and check it',
      diagramFocus: ['lic'],
      why: 'Citrix says to upgrade the License Server before any other core component. After 15 April 2026 the License Activation Service is the only way to license on-premises components.',
      powershell: '# From the XenDesktop Setup folder on the 2607 media\n.\\LicServVerify.exe -h {{licenseServer}} -p 27000 -v',
      watchOut: 'Your Customer Success Services date must be 2021.11.15 or later and still valid. If you have a Hybrid Rights licence, update the License Server before you deploy the new licence file.',
      verify: { expected: 'LicServVerify reports the License Server is compatible with the new release.' },
      rollback: 'Restore the License Server’s VM snapshot or backup.',
      sources: [S.prep, S.upgrade2507],
    },
    {
      key: 'controllers',
      title: 'Upgrade StoreFront, Director and half the Controllers',
      diagramFocus: ['sf', 'ddc1'],
      why: 'Run the 2607 installer (AutoSelect on the ISO) on StoreFront and Director, then on about half the Delivery Controllers, so the rest keep brokering. On the first Controller, the installer runs preliminary site tests.',
      portal: {
        breadcrumb: [{ item: '2607 ISO' }, { item: 'AutoSelect' }],
        settings: [
          { setting: 'Order', value: 'StoreFront, then Director, then Citrix Provisioning (its own media), then half the Delivery Controllers' },
          { setting: 'Preliminary site tests', value: 'Run them and fix any failures; the report is PreliminarySiteTestResult.html' },
        ],
      },
      watchOut: 'An upgraded Controller can’t process requests until the whole site is upgraded. Don’t create, delete or update machine catalogs or Delivery Groups until every Controller and the database are done.',
      verify: { expected: 'The preliminary site tests pass, and the upgraded Controllers report the 2607 version.' },
      rollback: 'Before the database upgrade, restore the upgraded servers’ VM snapshots; the site still runs on the Controllers you haven’t upgraded.',
      sources: [S.upgrade2507, S.prep],
    },
    {
      key: 'site',
      title: 'Upgrade the database and site',
      diagramFocus: ['db'],
      why: 'Launch Site Manager on an upgraded Controller and choose the automatic upgrade (or run Update-XDSite). If you don’t have the database rights, choose the manual upgrade: it writes scripts for your database administrator.',
      powershell: 'Update-XDSite',
      portal: {
        settings: [
          { setting: 'Manual upgrade order', value: 'DisableServices.ps1, UpgradeSiteDatabase.sql, UpgradeMonitorDatabase.sql, UpgradeLoggingDatabase.sql (only if generated), EnableServices.ps1, then Finish upgrade' },
        ],
      },
      watchOut: 'While the database upgrades, product services are disabled and the Controllers can’t broker new connections. Changing the schema needs db_securityadmin or db_owner.',
      verify: { expected: 'Site Manager finishes, tests the site and writes an HTML report with no problems.' },
      rollback: 'Citrix’s way back is the backup: restore the three databases from the preparation step, fix the problem, then upgrade the database again.',
      sources: [S.db],
    },
    {
      key: 'finish',
      title: 'Upgrade the other Controllers and the VDAs',
      diagramFocus: ['ddc2', 'vda'],
      why: 'Run the installer on the remaining Controllers. Then upgrade VDAs: on the master image for MCS catalogs, followed by updating the catalog, or directly on persistent machines. A VDA upgrade restarts the machine.',
      portal: {
        settings: [
          { setting: 'Remaining Controllers', value: 'Run the 2607 installer (AutoSelect) on each' },
          { setting: 'MCS catalogs', value: 'Upgrade the VDA on the master image, then update the catalog' },
          { setting: 'Catalogs and Delivery Groups', value: 'Upgrade a catalog or a Delivery Group (each can be reverted)' },
        ],
      },
      watchOut: 'Don’t mix VDA versions in one catalog. Upgrade the other components (StoreFront servers you skipped, Profile Management and so on) last.',
      verify: { expected: 'Every Controller reports 2607, and the VDAs register on the new version.' },
      rollback: 'For a catalog or Delivery Group upgrade, use Citrix’s revert action; for an MCS catalog, roll the catalog back to the previous master image snapshot.',
      sources: [S.upgrade2507, S.whatsNew],
    },
  ],
  finalChecks: 'Get-BrokerController shows every Controller on 2607, Site Manager’s report shows no problems, users can launch apps and desktops through StoreFront, the VDAs are registered, and the database backups from before the upgrade are kept until you’re sure.',
  related: {
    tools: ['change-risk-assessment', 'raci-matrix-builder', 'postmortem-generator'],
    walkthroughs: ['change-advisory-board'],
    articles: ['it-end-of-support-dates'],
    cheatSheets: [],
    guides: ['windows-server-2016-upgrade-2025', 'sql-server-2017-upgrade'],
  },
  nextSteps: [
    { label: 'IT end-of-support dates 2027', href: '/articles/it-end-of-support-dates' },
    { label: 'Upgrade SQL Server 2017', href: '/guides/sql-server-2017-upgrade' },
  ],
  faqs: [
    { question: 'When does Citrix Virtual Apps and Desktops 2203 LTSR reach End of Life?', answer: 'On 23 March 2027. Extended support, for eligible customers who buy it, runs to 23 March 2032.' },
    { question: 'Why 2607 LTSR and not 2507 LTSR?', answer: '2607 is the newest LTSR, released in August 2026 and supported to 17 August 2029. 2507 LTSR reaches End of Life on 18 August 2028. Check that your 2203 CU is on the target’s list of versions you can upgrade.' },
    { question: 'Can I go straight from 2203 to 2607?', answer: 'Citrix says you can almost always upgrade straight to the latest version, unless that version’s What’s new article says otherwise. Check the list of 2203 CUs the target accepts.' },
    { question: 'Can I undo the upgrade?', answer: 'Citrix’s documented way back from a database problem is to restore the database backups you took first. Catalog and Delivery Group upgrades each have a revert action.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 16 Dec 2026 by build chat 2 (roadmap item 2.8) under the label-to-source check, from Citrix’s 2607 LTSR Preparation and Upgrade the database and site pages, the 2507 LTSR Upgrade a deployment page (sequence, Controller halves, limitations, VDA and catalog steps; the 2607 version of that page couldn’t be read past its navigation from here), the Upgrade and migrate overview, the LTSR lifecycle page and the product matrix (dates match our endoflife.date import: 2203 EOL 23 Mar 2027, 2607 EOL 17 Aug 2029). Citrix’s pages disagree on which 2203 CUs each target accepts (CU6 on one, CU7 on another, and the 2607 page shows the 2507 list), so the guide says to check the list rather than naming a CU. Site Manager is the 2607 name for the database upgrade (the 2507 pages say Studio). Not run here (no Citrix site). Ours, not Citrix’s: VM snapshots of the Citrix servers, the Get-BrokerController version check, restoring snapshots of upgraded servers as the rollback before the database upgrade, and rolling an MCS catalog back to the previous image. Get-BrokerController and its DNSName, ControllerVersion and State properties were checked against Citrix’s SDK reference pages (2402 to 2603 releases) on 16 Dec; Citrix moved its developer docs the same evening and every old SDK URL now redirects to the docs home, so the step cites the upgrade pages only until the new SDK page can be linked.',
}
