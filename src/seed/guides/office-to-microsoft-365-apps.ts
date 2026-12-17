/**
 * Upgrade guide (roadmap C2 item 2.8): move volume-licensed Office 2016, 2019 and LTSC 2021 to Microsoft 365 Apps for
 * enterprise with the Office Deployment Tool. Unlocks the /end-of-support/microsoft-office page.
 * Written under the label-to-source check (npm run guides:labels).
 * Sources checked 15 Dec 2026 (Microsoft Learn and Microsoft Support):
 * - End of support resources for Office: Office 2016 and 2019 ended 14 Oct 2025, Office LTSC 2021 13 Oct 2026. Microsoft's
 *   Office 2016/2019 end-of-support blog and the Office 2021 support page: no more security fixes, bug fixes or support.
 * - Plan an upgrade from older versions of Office to Microsoft 365 Apps: assess VBA macros, add-ins and complex files;
 *   Configuration Manager's Office 365 Client Management dashboard; accounts and licences first; ODT package deployed
 *   with your software distribution; the Office 2019 in-place Group Policy route; Copilot needs Monthly Enterprise or
 *   Current Channel; the sample configuration with RemoveMSI and Display Level None.
 * - Remove existing MSI versions of Office when upgrading: ODT 16.0.12827.20268 or later; RemoveMSI removes MSI 2007-2016
 *   Office, Visio and Project but not Click-to-Run versions (Control Panel or the Remove element); IgnoreProduct (VisPro
 *   etc.); MatchPreviousMSI; settings and documents kept; removal fails if an Office app is open; FORCEAPPSHUTDOWN.
 * - Overview of the Office Deployment Tool: setup.exe /download and /configure; local administrator; full network paths;
 *   SourcePath; the Office Customization Tool (config.office.com) recommended.
 * - Configuration options for the ODT: Channel values; Display Level and AcceptEULA; FORCEAPPSHUTDOWN.
 * - About Office: what version of Office am I using (File > Account > Product Information).
 * Not run here (no Windows device or Microsoft 365 tenant).
 */
import type { GuideSeed } from '.'

const L = 'https://learn.microsoft.com/microsoft-365-apps/deploy'
const S = {
  eos: { title: 'End of support resources for Office (Microsoft Learn)', url: 'https://learn.microsoft.com/microsoft-365-apps/end-of-support/resources' },
  eos1619: { title: 'Office 2016/2019 support ends today (Microsoft 365 blog)', url: 'https://techcommunity.microsoft.com/blog/officeeos/office-20162019-support-ends-today-%E2%80%94-prepare-for-office-ltsc-2021-end-of-support/4461272' },
  eos21: { title: 'End of support for Office 2021 (Microsoft Support)', url: 'https://support.microsoft.com/en-us/office/system-requirements/end-of-support-for-office-2021' },
  plan: { title: 'Plan an upgrade from older versions of Office to Microsoft 365 Apps (Microsoft Learn)', url: 'https://learn.microsoft.com/microsoft-365-apps/end-of-support/plan-upgrade-older-versions-office' },
  removemsi: { title: 'Remove existing MSI versions of Office when upgrading to Microsoft 365 Apps (Microsoft Learn)', url: `${L}/upgrade-from-msi-version` },
  odt: { title: 'Overview of the Office Deployment Tool (Microsoft Learn)', url: `${L}/overview-office-deployment-tool` },
  options: { title: 'Configuration options for the Office Deployment Tool (Microsoft Learn)', url: `${L}/office-deployment-tool-configuration-options` },
  version: { title: 'About Office: what version of Office am I using? (Microsoft Support)', url: 'https://support.microsoft.com/en-us/office/lifecycle/lc-account/about-office-what-version-of-office-am-i-using' },
}

export const officeToMicrosoft365Apps: GuideSeed = {
  slug: 'office-to-microsoft-365-apps',
  title: 'Move Office 2016, 2019 and 2021 to Microsoft 365 Apps with the Office Deployment Tool',
  summary: 'Replace volume-licensed Office 2016, 2019 or LTSC 2021, now out of support, with Microsoft 365 Apps for enterprise: check licences and compatibility, build an Office Deployment Tool configuration that removes the old MSI Office, download the files to a share, pilot, check, then roll out.',
  outcome: 'Pilot devices run Microsoft 365 Apps for enterprise on the update channel you chose, the old MSI Office is gone with users’ settings and documents kept, and you have a tested package to roll out with your software distribution tool.',
  inShort: 'Office 2016 and 2019 left support on 14 October 2025 and Office LTSC 2021 on 13 October 2026. Make sure every user has a Microsoft 365 Apps licence and test your macros and add-ins. Download the latest Office Deployment Tool and build a configuration.xml with O365ProPlusRetail, your update channel, MatchPreviousMSI and RemoveMSI. Download the files with setup.exe /download, install on pilot devices with setup.exe /configure, check File > Account, then deploy in rings.',
  keyPoints: [
    { point: 'Office 2016 and 2019 have had no security fixes since 14 October 2025; Office LTSC 2021 since 13 October 2026.' },
    { point: 'RemoveMSI removes MSI Office 2007–2016 during the install; it doesn’t remove Click-to-Run Office such as volume-licensed 2019 or 2021.' },
    { point: 'Users’ settings, preferences and documents are kept.' },
    { point: 'Every user needs an account and a Microsoft 365 Apps licence before you deploy.' },
    { point: 'Copilot needs the Monthly Enterprise or Current Channel.' },
  ],
  guideType: 'migrate',
  category: 'microsoft-365',
  vendors: ['microsoft'],
  product: 'Microsoft 365 Apps for enterprise',
  difficulty: 'intermediate',
  timeMinutes: 90,
  costNote: 'Needs Microsoft 365 Apps licences for every user',
  freeToTry: false,
  worksWith: 'Office 2016, 2019 and LTSC 2021 to Microsoft 365 Apps for enterprise (December 2026)',
  licences: 'A Microsoft 365 or Office 365 plan that includes Microsoft 365 Apps for enterprise, for every user.',
  roles: [{ role: 'Local administrator on the devices' }, { role: 'Write access to the file share for the installation files' }],
  prerequisites: [
    { item: 'A file share for the installation files, here {{share}}.' },
    { item: 'Two or three pilot devices that run the old Office, with users who will test their macros and add-ins.' },
    { item: 'A software distribution tool for the rollout, such as Configuration Manager.' },
  ],
  blastRadius: 'Office on each device you install to: the old Office is removed during the install, so users can’t work in Office until it finishes.',
  productionWarning: 'Pilot first. Schedule installs when users aren’t working: an open Office app makes the removal fail, and forcing apps closed can lose unsaved work.',
  sceneSlug: 'guide-office-m365-apps',
  variables: [
    { key: 'share', label: 'Share for the installation files', default: '\\\\fs01.contoso.example\\office', pattern: '^\\\\\\\\[A-Za-z0-9.-]+\\\\[A-Za-z0-9$._ -]+$' },
    { key: 'channel', label: 'Update channel', default: 'MonthlyEnterprise', pattern: '^(MonthlyEnterprise|Current|SemiAnnual)$', help: 'MonthlyEnterprise, Current or SemiAnnual. Copilot needs MonthlyEnterprise or Current.' },
  ],
  steps: [
    {
      key: 'plan',
      title: 'Check licences and compatibility',
      diagramFocus: ['old', 'licences'],
      why: 'Microsoft 365 Apps is licensed per user, and Microsoft says to make sure every user has an account and a licence before you deploy. It also changes the Office build underneath business macros and add-ins, so test those before the rollout.',
      portal: {
        settings: [
          { setting: 'Users', value: 'Every user has an account and a Microsoft 365 Apps licence' },
          { setting: 'Compatibility', value: 'Business-critical VBA macros, non-Microsoft add-ins and complex documents and spreadsheets tested' },
          { setting: 'Inventory', value: 'Devices with older Office found, for example with Configuration Manager’s Office 365 Client Management dashboard' },
        ],
      },
      watchOut: 'Note which devices have Visio or Project. RemoveMSI removes MSI Visio and Project too unless you keep them with IgnoreProduct.',
      verify: { expected: 'A list of devices to upgrade, licences assigned, and macros and add-ins signed off by their owners.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.eos, S.eos1619, S.eos21, S.plan, S.removemsi],
    },
    {
      key: 'config',
      title: 'Build the configuration file',
      diagramFocus: ['odt'],
      why: 'The Office Deployment Tool (ODT) installs from a configuration.xml. RemoveMSI removes the old MSI Office in the same run, and MatchPreviousMSI installs the languages it had.',
      cli: { tool: 'other', code: '<Configuration>\n  <Add SourcePath="{{share}}" OfficeClientEdition="64" Channel="{{channel}}">\n    <Product ID="O365ProPlusRetail">\n      <Language ID="en-us" />\n      <Language ID="MatchPreviousMSI" />\n    </Product>\n  </Add>\n  <RemoveMSI>\n    <IgnoreProduct ID="VisPro" />\n  </RemoveMSI>\n  <Display Level="None" AcceptEULA="TRUE" />\n  <Property Name="FORCEAPPSHUTDOWN" Value="FALSE" />\n</Configuration>' },
      watchOut: 'Use the latest ODT from the Microsoft Download Center (RemoveMSI needs 16.0.12827.20268 or later). Keep IgnoreProduct only if you want to keep that Visio or Project. Microsoft recommends building the file with the Office Customization Tool at config.office.com rather than by hand.',
      verify: { expected: 'configuration.xml saved next to setup.exe, naming your share, channel and languages.' },
      rollback: 'Nothing is installed yet; edit the file.',
      sources: [S.removemsi, S.odt, S.options],
    },
    {
      key: 'download',
      title: 'Download the installation files to the share',
      diagramFocus: ['odt', 'share'],
      why: 'Downloading once to a share means devices install from your network instead of each downloading from Microsoft.',
      cli: { tool: 'other', code: 'setup.exe /download configuration.xml' },
      verify: { expected: 'An Office folder of installation files in {{share}}.' },
      rollback: 'Delete the downloaded files.',
      sources: [S.odt],
    },
    {
      key: 'pilot',
      title: 'Install on the pilot devices',
      diagramFocus: ['share', 'old', 'new'],
      why: 'Running the ODT with /configure removes the MSI Office and installs Microsoft 365 Apps. Pilot devices show problems with removal, languages and add-ins before everyone has them.',
      cli: { tool: 'other', code: '{{share}}\\setup.exe /configure {{share}}\\configuration.xml' },
      watchOut: 'Run it as a local administrator, with the full network path for both setup.exe and the configuration file. Close Office apps first: with Display Level None nobody is asked to, so the removal fails if one is open. RemoveMSI doesn’t remove Click-to-Run Office such as volume-licensed 2019 or LTSC 2021: uninstall those first through Control Panel or the ODT’s Remove element.',
      verify: { expected: 'The install finishes and the pilot users can open Word, Excel and Outlook.' },
      rollback: 'Microsoft documents no automatic way back. Settings and documents are kept, so uninstall Microsoft 365 Apps and reinstall the previous Office from your own media if a pilot device must go back.',
      sources: [S.odt, S.removemsi],
    },
    {
      key: 'verify',
      title: 'Check what’s installed',
      diagramFocus: ['new'],
      why: 'Confirm the product, the version and the installation type before you widen the rollout.',
      portal: {
        breadcrumb: [{ item: 'Word' }, { item: 'File' }, { item: 'Account' }],
        settings: [{ setting: 'Product Information', value: 'Microsoft 365 Apps for enterprise, Click-to-Run' }],
      },
      verify: { expected: 'File > Account shows Microsoft 365 Apps for enterprise with a Click-to-Run version, the pilot user is signed in, and the old Office no longer appears in installed programs.' },
      rollback: 'As step 4.',
      sources: [S.version],
    },
    {
      key: 'rollout',
      title: 'Roll out in rings',
      diagramFocus: ['share', 'new'],
      why: 'Microsoft’s planning guidance packages the ODT and configuration file and deploys them with your software distribution tool. Rings limit how many people one problem reaches.',
      portal: {
        settings: [
          { setting: 'Package', value: 'setup.exe and configuration.xml from {{share}}' },
          { setting: 'Deploy with', value: 'Configuration Manager or your software distribution tool, ring by ring' },
          { setting: 'Office 2019 alternative', value: 'Group Policy “Upgrade Office 2019 to Microsoft 365 Apps for enterprise” updates the existing install in place' },
        ],
      },
      verify: { expected: 'Each ring finishes with no failed installs before the next starts, and the inventory shows no older Office left.' },
      rollback: 'Pause the deployment; fix and re-run the failed devices.',
      sources: [S.plan],
    },
  ],
  finalChecks: 'Every device in scope reports Microsoft 365 Apps for enterprise on {{channel}}, users are signed in and activated, macros and add-ins work, and no Office 2016, 2019 or 2021 install is left in your inventory.',
  related: {
    tools: ['m365-license-matrix', 'it-deadline-calendar', 'gpo-intune-mapper'],
    walkthroughs: ['change-advisory-board'],
    articles: ['it-end-of-support-dates'],
    cheatSheets: [],
    guides: ['windows-11-24h2-feature-update-intune', 'intune-windows-update-rings-autopatch'],
  },
  nextSteps: [
    { label: 'IT end-of-support dates 2027', href: '/articles/it-end-of-support-dates' },
    { label: 'Windows update rings and Autopatch', href: '/guides/intune-windows-update-rings-autopatch' },
  ],
  faqs: [
    { question: 'When did Office 2016 and Office 2019 support end?', answer: 'Both on 14 October 2025. Office LTSC 2021 followed on 13 October 2026. Microsoft no longer provides security fixes, bug fixes or technical support for them.' },
    { question: 'Do users lose their settings when Office is replaced?', answer: 'No. Microsoft says users’ settings, preferences and documents are kept, even when every Office product is uninstalled.' },
    { question: 'Does RemoveMSI remove Office 2019 or LTSC 2021?', answer: 'No. RemoveMSI removes Windows Installer (MSI) versions of Office 2007 to 2016. Click-to-Run versions, such as volume-licensed Office 2019 and LTSC 2021, need removing through Control Panel or the ODT’s Remove element.' },
    { question: 'Which update channel should I choose?', answer: 'Microsoft’s upgrade guidance doesn’t name one, but Copilot needs the Monthly Enterprise Channel or Current Channel.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 15 Dec 2026 by build chat 2 (roadmap item 2.8) under the label-to-source check, from Microsoft Learn’s Microsoft 365 Apps deployment pages and Microsoft Support. The configuration file combines Microsoft’s RemoveMSI, IgnoreProduct, MatchPreviousMSI, Display and FORCEAPPSHUTDOWN examples; SourcePath, channel and languages are variables. Not run here (no Windows device or tenant). Ours, not Microsoft’s: rolling out in rings, the pilot devices, the rollback (Microsoft documents none; reinstalling the old Office from your own media) and checking the old Office is gone from installed programs.',
}
