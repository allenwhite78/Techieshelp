/**
 * G2: WSUS for Windows updates (deploy). Sources checked 11 Dec 2026 against Microsoft Learn: Install the WSUS server
 * role (Server Manager wizard; one database type must be selected; content location; restart), Configure WSUS
 * (ports 8530/8531; outbound 80/443 to the Microsoft Update domains, not IP ranges; Configuration Wizard pages:
 * upstream, proxy, languages, products, classifications, sync schedule; TLS on the listed IIS virtual roots with
 * `wsusutil configuressl`; computer groups and server- or client-side targeting), Approve and deploy updates (manual
 * approval to a test group, automatic approval rules, the Upgrades classification warning, Update Status Summary
 * report after 24 hours), Configure Group Policy settings for Automatic Updates (Specify intranet Microsoft update
 * service location; Configure Automatic Updates; Enable client-side targeting), and Features removed or no longer
 * developed in Windows Server (WSUS is no longer actively developed; existing capabilities remain available).
 */
import type { GuideSeed } from '.'

const WSUS = 'https://learn.microsoft.com/en-us/windows-server/administration/windows-server-update-services/deploy'
const S = {
  install: { title: 'Install the WSUS server role', url: `${WSUS}/1-install-the-wsus-server-role` },
  configure: { title: 'Configure WSUS', url: `${WSUS}/2-configure-wsus` },
  approve: { title: 'Approve and deploy updates in WSUS', url: `${WSUS}/3-approve-and-deploy-updates-in-wsus` },
  gpo: { title: 'Configure Group Policy settings for Automatic Updates', url: `${WSUS}/4-configure-group-policy-settings-for-automatic-updates` },
  deprecated: { title: 'Features removed or no longer developed in Windows Server', url: 'https://learn.microsoft.com/en-us/windows-server/get-started/removed-deprecated-features-windows-server' },
  gpresult: { title: 'gpresult', url: 'https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/gpresult' },
}

export const wsusWindowsUpdates: GuideSeed = {
  slug: 'wsus-windows-updates',
  title: 'WSUS for Windows updates',
  summary: 'Install Windows Server Update Services, sync only the products, classifications and languages you need, protect client connections with TLS, point a pilot group of computers at it with Group Policy, and approve updates to that group first. Includes the honest caveat: WSUS still works, but Microsoft no longer develops it.',
  outcome: 'By the end a WSUS server syncs from Microsoft Update over a small, chosen catalogue, pilot computers get updates from it over HTTPS, and you approve updates to the pilot before everyone else.',
  inShort: 'To set up WSUS, add the Windows Server Update Services role in Server Manager, choose a database and a content folder, then run the WSUS Configuration Wizard: sync from Microsoft Update, pick only the languages, products and classifications you need, and set a sync schedule. Bind a TLS certificate with wsusutil configuressl, create a pilot computer group, point pilot computers at https://your-server:8531 with the “Specify intranet Microsoft update service location” policy, and approve updates to the pilot group first. Microsoft no longer develops WSUS and plans to leave it out of Windows Server 2028, so consider Windows Autopatch or Intune for new estates.',
  keyPoints: [
    { point: 'WSUS gets no new features, and Microsoft plans to leave the role out of Windows Server 2028. On Windows Server 2025 and earlier it stays supported.' },
    { point: 'Sync only the languages, products and classifications you actually use, to keep the database and disk small.' },
    { point: 'Clients use port 8530 (HTTP) and 8531 (HTTPS); protect them with TLS.' },
    { point: 'Point computers at WSUS with “Specify intranet Microsoft update service location” in Group Policy.' },
    { point: 'Approve to a pilot group first; be careful auto-approving the Upgrades classification.' },
  ],
  guideType: 'deploy',
  category: 'windows',
  vendors: ['microsoft'],
  product: 'Windows Server Update Services',
  difficulty: 'intermediate',
  timeMinutes: 120,
  costNote: 'WSUS is a Windows Server role with no extra charge; you need a Windows Server licence and disk space for update content',
  costGbp: null,
  freeToTry: false,
  worksWith: 'Windows Server 2019, 2022 and 2025 with Windows 10 and Windows 11 clients (December 2026)',
  licences: 'A Windows Server licence for the WSUS server; no separate WSUS licence.',
  roles: [{ role: 'Local Administrator on the WSUS server' }, { role: 'Rights to create and link a GPO to {{pilotOu}}' }],
  prerequisites: [
    { item: 'A domain-joined Windows Server ({{wsusServer}}) with a separate data drive for update content ({{contentDir}}).' },
    { item: 'Outbound 80 and 443 from the server to the Microsoft Update domains (listed in Microsoft’s Configure WSUS page), and 8530/8531 open from clients to the server.' },
    { item: 'A TLS certificate for {{wsusFqdn}} from your internal CA.' },
    { item: 'A pilot OU ({{pilotOu}}) holding a few test computers.' },
  ],
  blastRadius: 'Only computers whose Group Policy points them at WSUS, starting with {{pilotOu}}. Those computers then get only the updates you approve.',
  productionWarning: 'Once computers point at WSUS they stop taking updates straight from Windows Update. If nobody approves updates, they don’t get patched. Agree who approves and when before widening beyond the pilot.',
  sceneSlug: 'guide-wsus',
  variables: [
    { key: 'wsusServer', label: 'WSUS server name', default: 'WSUS01', pattern: '^[A-Za-z0-9-]{1,15}$' },
    { key: 'wsusFqdn', label: 'WSUS server DNS name', default: 'wsus01.contoso.example', pattern: '^[a-z0-9-]+(\\.[a-z0-9-]+)+$' },
    { key: 'contentDir', label: 'Update content folder', default: 'D:\\WSUS', pattern: '^[A-Za-z]:\\\\[^"]{1,100}$' },
    { key: 'pilotGroup', label: 'WSUS pilot computer group', default: 'Pilot', pattern: '^[A-Za-z0-9 ._-]{2,64}$' },
    { key: 'pilotOu', label: 'Pilot OU', default: 'OU=Update Pilot,OU=Workstations,DC=contoso,DC=example', pattern: '^(OU|CN)=.+,DC=.+$' },
  ],
  steps: [
    {
      key: 'install',
      title: 'Add the WSUS role',
      diagramFocus: ['wsus'],
      why: 'The role installs WSUS, its IIS web services and its database.',
      portal: {
        breadcrumb: [{ item: 'Server Manager' }, { item: 'Manage' }, { item: 'Add Roles and Features' }, { item: 'Windows Server Update Services' }],
        settings: [
          { setting: 'Role services', value: 'WID Connectivity (or SQL Server Connectivity) and WSUS Services: pick exactly one database type' },
          { setting: 'Content location', value: '{{contentDir}}' },
          { setting: 'Web Server role', value: 'Accept the defaults' },
          { setting: 'After install', value: 'Launch Post-Installation tasks, then restart the server' },
        ],
      },
      watchOut: 'If no database type is selected, the post-installation tasks fail.',
      verify: { expected: 'Server Manager shows WSUS with post-installation tasks complete, and the Update Services console opens.' },
      rollback: 'Remove the Windows Server Update Services role in Server Manager.',
      sources: [S.install],
    },
    {
      key: 'wizard',
      title: 'Sync only what you need',
      diagramFocus: ['wsus', 'microsoft'],
      why: 'Every extra product, classification and language costs database space and disk. A small catalogue keeps WSUS fast.',
      portal: {
        breadcrumb: [{ item: 'Update Services' }, { item: 'WSUS Configuration Wizard' }],
        settings: [
          { setting: 'Choose Upstream Server', value: 'Synchronize from Microsoft Update' },
          { setting: 'Choose Languages', value: 'Download updates only in these languages: the ones you use' },
          { setting: 'Choose Products', value: 'Only the Windows versions and products you run' },
          { setting: 'Choose Classifications', value: 'Start with security and critical updates; leave Upgrades off' },
          { setting: 'Set Sync Schedule', value: 'Synchronize automatically, once a day' },
        ],
      },
      verify: { expected: 'Options → Synchronization Schedule shows your schedule, and the first synchronisation finishes with Succeeded.' },
      rollback: 'Rerun the wizard (Options → WSUS Server Configuration Wizard) and change the choices.',
      sources: [S.configure],
    },
    {
      key: 'tls',
      title: 'Protect client connections with TLS',
      diagramFocus: ['wsus', 'clients'],
      why: 'TLS stops update metadata being tampered with on the way to clients.',
      portal: {
        breadcrumb: [{ item: 'IIS Manager' }, { item: 'WSUS Administration site' }],
        settings: [
          { setting: 'Site binding', value: 'HTTPS on 8531 with the certificate for {{wsusFqdn}}' },
          { setting: 'Require SSL on', value: 'SimpleAuthWebService, DSSAuthWebService, ServerSyncWebService, APIremoting30, ClientWebService' },
          { setting: 'Don’t require SSL on', value: 'Content, Inventory, ReportingWebService, SelfUpdate' },
        ],
      },
      powershell: 'cd "C:\\Program Files\\Update Services\\Tools"\n.\\wsusutil.exe configuressl {{wsusFqdn}}',
      watchOut: 'If you change ports, the HTTP port must be exactly one less than the HTTPS port.',
      verify: { expected: 'The command completes without errors, and the WSUS Administration site has an HTTPS binding on 8531 with the {{wsusFqdn}} certificate. Clients reporting in over HTTPS (step 5) is the end-to-end check.' },
      rollback: 'Remove Require SSL from the virtual roots in IIS Manager.',
      sources: [S.configure],
    },
    {
      key: 'groups',
      title: 'Create the pilot computer group',
      diagramFocus: ['wsus'],
      why: 'Groups let you approve updates to a few computers before everyone.',
      portal: {
        breadcrumb: [{ item: 'Update Services' }, { item: 'Computers' }, { item: 'All Computers' }, { item: 'Add Computer Group' }],
        settings: [
          { setting: 'Name', value: '{{pilotGroup}}' },
          { setting: 'Options → Computers', value: 'Use Group Policy or registry settings on computers (client-side targeting)' },
        ],
      },
      verify: { expected: '{{pilotGroup}} is listed under All Computers.' },
      rollback: 'Delete the group (computers return to Unassigned Computers).',
      sources: [S.configure],
    },
    {
      key: 'gpo',
      title: 'Point pilot computers at WSUS',
      diagramFocus: ['clients', 'wsus'],
      why: 'Group Policy tells Windows Update where to look, and which WSUS group the computer belongs to.',
      portal: {
        breadcrumb: [{ item: 'New GPO linked to {{pilotOu}}' }, { item: 'Computer Configuration' }, { item: 'Policies' }, { item: 'Administrative Templates' }, { item: 'Windows Components' }, { item: 'Windows Update' }],
        settings: [
          { setting: 'Specify intranet Microsoft update service location', value: 'Enabled: https://{{wsusFqdn}}:8531 for both detecting updates and the statistics server' },
          { setting: 'Enable client-side targeting', value: 'Enabled: {{pilotGroup}}' },
          { setting: 'Configure Automatic Updates (Manage end user experience)', value: '4 - Auto download and schedule the install, at a time that suits the pilot' },
        ],
      },
      verify: { shell: 'powershell', code: 'gpupdate /force\ngpresult /scope computer /r', expected: 'The new GPO is listed under Applied Group Policy Objects, and within a day the computers appear in {{pilotGroup}} in the WSUS console.' },
      rollback: 'Disable the GPO’s link: computers go back to Windows Update at the next policy refresh.',
      sources: [S.gpo, S.gpresult],
    },
    {
      key: 'approve',
      title: 'Approve updates to the pilot',
      diagramFocus: ['wsus', 'clients'],
      why: 'Computers only install what you approve, so the pilot proves each month’s updates before the rest.',
      portal: {
        breadcrumb: [{ item: 'Update Services' }, { item: 'Updates' }, { item: 'All Updates' }, { item: 'Updates needed by computers' }],
        settings: [
          { setting: 'Approve', value: '{{pilotGroup}} → Approved for Install' },
          { setting: 'Optional automatic rule (Options → Automatic Approvals)', value: 'Security and Critical Updates to {{pilotGroup}} only' },
        ],
      },
      watchOut: 'Auto-approving the Upgrades classification can upgrade devices to a new Windows feature release (for example Windows 10 to 11) and needs extra disk space.',
      verify: { expected: 'After 24 hours, Reports → Update Status Summary shows pilot computers installed or installing the approved updates.' },
      rollback: 'Right-click the update → Approve → Not approved (this doesn’t uninstall it from computers that already installed it).',
      sources: [S.approve],
    },
  ],
  teardown: 'To retire WSUS, disable the GPO link so computers return to Windows Update (or move them to Intune or Windows Autopatch), then remove the WSUS role and delete the content folder.',
  related: {
    tools: ['gpo-intune-mapper', 'windows11-readiness', 'port-lookup'],
    walkthroughs: ['ad-attack-paths-defender-view'],
    articles: ['group-policy-to-intune-migration'],
    guides: ['intune-windows-update-rings-autopatch', 'group-policy-security-baseline'],
  },
  nextSteps: [
    { label: 'Windows update rings and Autopatch with Intune', href: '/guides/intune-windows-update-rings-autopatch' },
  ],
  faqs: [
    { question: 'Is WSUS deprecated?', answer: 'Yes. It gets no new features, but it’s supported for as long as the Windows Server version it runs on.' },
    { question: 'Is WSUS in Windows Server 2028?', answer: 'Microsoft plans to remove the role from Windows Server 2028, which is still in preview, so that could change. You can still run WSUS on Windows Server 2025 or earlier, and use it to update servers running 2028.' },
    { question: 'Which ports does WSUS use?', answer: '8530 for HTTP and 8531 for HTTPS by default. The WSUS server also needs outbound 80 and 443 to the Microsoft Update domains.' },
    { question: 'How do I point computers at WSUS?', answer: 'Enable “Specify intranet Microsoft update service location” under Computer Configuration → Policies → Administrative Templates → Windows Components → Windows Update, with the server’s URL and port.' },
    { question: 'Should I auto-approve updates in WSUS?', answer: 'An automatic approval rule for security and critical updates to a pilot group is a common start. Avoid auto-approving the Upgrades classification, which can move devices to a new Windows release.' },
  ],
  status: 'published',
  reviewIntervalDays: 180,
  reviewNotes: 'Updated 23 Dec 2026 with the planned removal from Windows Server 2028, from Microsoft’s removed features page (17 Nov 2026). Written 11 Dec 2026 from Microsoft Learn: WSUS deploy pages 1–4 and the removed/deprecated features list. No WSUS PowerShell install is shown because Learn’s install page only gives the wizard; wsusutil configuressl is from the Configure WSUS page. The starting classifications are our suggestion.',
}
