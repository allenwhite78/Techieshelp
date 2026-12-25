/**
 * Upgrade guide (C2 proposal round 5, batch N): Omnissa Horizon 8 2312 to 2603.
 * Brings the /end-of-support/omnissa-horizon page. Label-to-source checked (npm run guides:labels).
 * Sources checked 25 Dec 2026 (Omnissa): lifecycle matrix, upgrade overview, compatibility matrix, preparing and upgrading
 * Connection Servers, reverting to a snapshot, Horizon Agent, 2603 release notes. Not run: Horizon can't run here.
 */
import type { GuideSeed } from '.'

const D = 'https://docs.omnissa.com/Horizon8InstallUpgrade'
const S = {
  life: { title: 'Product lifecycle matrix (Omnissa)', url: 'https://docs.omnissa.com/Product-Lifecycle-Matrix/lifecyclematrix/' },
  notes: { title: 'Horizon 8 2603 release notes (Omnissa)', url: 'https://docs.omnissa.com/horizon8-rn-V2603/Horizon8-ReleaseNotes/' },
  over: { title: 'Horizon 8 upgrade overview (Omnissa)', url: `${D}/Horizon8UpgradeOverview/` },
  compat: { title: 'Compatibility of Horizon 8 components (Omnissa)', url: `${D}/CompatibilityMatrixforVariousVersionsofHorizon8Components/` },
  req: { title: 'Upgrade requirements for Connection Server (Omnissa)', url: `${D}/UpgradeRequirementsforHorizonConnectionServer/` },
  later: { title: 'Upgrading to Horizon 8 2412 and later (Omnissa)', url: `${D}/UpgradingtoHorizon2412andLater/` },
  itq: { title: 'Omnissa Horizon 2412 rebranding (ITQ)', url: 'https://itq.eu/knowledge/omnissa-horizon-2412-rebranding/' },
  prep: { title: 'Preparing Connection Server for an upgrade (Omnissa)', url: `${D}/PreparingConnectionServerforanUpgrade/` },
  cs: { title: 'Upgrading Connection Server (Omnissa)', url: `${D}/UpgradingHorizonConnectionServer/` },
  group: { title: 'Upgrade Connection Servers in a replicated group (Omnissa)', url: `${D}/UpgradeConnectionServersinaReplicatedGroup/` },
  revert: { title: 'Recreate a group after going back to a snapshot (Omnissa)', url: `${D}/CreateaReplicatedGroupAfterRevertingConnectionServertoaSnapshot/` },
  agent: { title: 'Upgrade Horizon Agent (Omnissa)', url: `${D}/UpgradeHorizonAgent/` },
  dates: { title: 'Horizon versions and release dates (endoflife.date)', url: 'https://endoflife.date/horizon' },
  export: { title: 'Export LDAP configuration data (Omnissa)', url: 'https://docs.omnissa.com/Horizon-Administration-V2312/ExportLDAPConfigurationData' },
}

export const horizon2312To2603Upgrade: GuideSeed = {
  slug: 'horizon-2312-to-2603-upgrade',
  title: 'Upgrade Omnissa Horizon 8 2312 to 2603',
  summary: 'Move Omnissa Horizon 8 from 2312 to 2603 before general support ends on 23 April 2027: prepare for the change from VMware to Omnissa names, upgrade the Connection Servers one at a time, then update the golden images and push them out.',
  outcome: 'By the end every Connection Server and desktop runs Horizon 2603, your policies still apply, and people sign in as before.',
  inShort: 'General support for Horizon 8 2312 ends on 23 April 2027. Version 2603 is supported until 14 April 2029. You can upgrade directly, but this isn’t a small update: since 2412, folders, registry keys, services and policy templates have Omnissa names instead of VMware ones. Policies, scripts and monitoring that use the old names stop working unless you prepare for that. Connection Servers come first, one at a time, and desktops afterwards. You can’t downgrade a Connection Server, so shut them all down together and take snapshots before you start.',
  keyPoints: [
    { point: 'From 2312.4, choose 2603.1. The first 2603 is older than 2312.4, and you can only upgrade to a later release.' },
    { point: 'Prepare new group policies before you upgrade. The old templates write to registry keys that the new version doesn’t read.' },
    { point: 'Upgrade every Connection Server first, then the agents in your desktops.' },
    { point: 'There’s no downgrade. Take snapshots of all Connection Servers while they’re all switched off.' },
    { point: 'Behind a load balancer, people can keep signing in while you upgrade. Only the snapshots need a short stop.' },
  ],
  guideType: 'migrate',
  category: 'virtualisation',
  vendors: ['omnissa'],
  product: 'Omnissa Horizon 8',
  difficulty: 'advanced',
  timeMinutes: 360,
  costNote: 'Included with a current Horizon subscription. Perpetual and term licences need a key for the new version',
  freeToTry: false,
  worksWith: 'Omnissa Horizon 8 2312 to 2603.1 on VMware vSphere (December 2026)',
  roles: [
    { role: 'A domain account that’s an administrator on every Connection Server' },
    { role: 'Horizon administrator with full rights' },
    { role: 'vCenter Server administrator' },
    { role: 'Someone who can edit group policy in Active Directory' },
  ],
  prerequisites: [
    { item: 'The 2603.1 installers for Connection Server, Agent and the group policy templates.' },
    { item: 'Your Horizon licence key for the new version, if you don’t have a subscription.' },
    { item: 'A test desktop pool and a test user.' },
    { item: 'A list of everything around Horizon: Unified Access Gateway, App Volumes, Dynamic Environment Manager, monitoring and scripts.' },
  ],
  blastRadius: 'Everyone who uses a Horizon desktop or published app.',
  productionWarning: 'Nobody can start a session while the servers are off for the snapshots. Then allow 15 to 30 minutes for each Connection Server. With only one, nobody can start a new session while it’s being upgraded.',
  sceneSlug: 'guide-horizon-2603',
  variables: [
    { key: 'cs', label: 'First Connection Server', default: 'hzn-cs01.contoso.example', pattern: '^[A-Za-z0-9.-]+$' },
    { key: 'backup', label: 'Backup folder', default: 'D:\\HorizonBackup', pattern: '^[A-Za-z]:\\\\[A-Za-z0-9._\\\\ -]+$' },
  ],
  steps: [
    {
      key: 'check',
      title: 'Choose the release and check what’s around it',
      diagramFocus: ['cs', 'vc'],
      why: 'Horizon only lets you move to a version that was released after the one you run. The products around it have limits of their own.',
      portal: {
        settings: [
          { setting: 'Release', value: '2603.1 is from 3 December 2026, so it’s later than 2312.4, which came out in November' },
          { setting: 'vSphere', value: 'Check your vCenter Server and ESXi versions in Omnissa’s Interoperability Matrix. Some reports say 2603 has dropped vSphere 7' },
          { setting: 'Windows Server', value: 'Check your version in Omnissa’s article 78652. Server Core isn’t supported' },
          { setting: 'Certificates', value: 'vCenter Server needs a trusted certificate, or you’ll have to accept its thumbprint again' },
          { setting: 'Nutanix desktop pools', value: 'If you come from 2512, servers and agents must both be on 2603 before new desktops can be created' },
        ],
      },
      watchOut: 'If vSphere has to be upgraded too, do vCenter Server and ESXi after the Connection Servers and before the agents, and check that both Horizon versions support what you run in between.',
      verify: { expected: 'You know the exact target release, and every connected product supports it.' },
      rollback: 'Nothing has changed.',
      sources: [S.life, S.notes, S.dates, S.compat, S.over, S.req],
    },
    {
      key: 'names',
      title: 'Prepare for the new names',
      diagramFocus: ['gpo', 'clients'],
      why: 'Since 2412, Horizon uses Omnissa names for folders, registry keys and services. A policy that writes to the old keys has no effect on the new version.',
      portal: {
        settings: [
          { setting: 'Group policy', value: 'Import the 2603 templates, and build a second set of policies with the same settings. Keep the old ones for now' },
          { setting: 'Custom files such as locked.properties', value: 'They aren’t copied if Horizon is in its default folder. Save them, and note any full paths inside' },
          { setting: 'Antivirus exclusions', value: 'Add the new Omnissa folders' },
          { setting: 'Monitoring', value: 'Look for alerts that watch service names starting with VMware, or the old log folder' },
          { setting: 'Scripts', value: 'Tool names such as vdmadmin are the same, but their folder isn’t' },
          { setting: 'Horizon Client', value: 'Update it on people’s devices. Newer clients work with older servers' },
        ],
      },
      watchOut: 'Read Omnissa’s knowledge base article 6000681 before you go further. It’s the full list of what changed.',
      verify: { expected: 'The new policies exist beside the old ones, and you have a copy of every file that you’ve customised.' },
      rollback: 'Unlink the new policies. The old ones still apply to 2312.',
      sources: [S.later, S.itq, S.over, S.compat],
    },
    {
      key: 'backup',
      title: 'Back up, and take snapshots together',
      diagramFocus: ['cs', 'cs2'],
      why: 'Connection Servers keep copies of one shared database. Snapshots taken at different times don’t match each other.',
      cli: { tool: 'other', code: `REM on one Connection Server, in a Command Prompt run as administrator.
REM if your tools folder is somewhere else, change the path:
cd /d "%ProgramFiles%\\VMware\\VMware View\\Server\\tools\\bin"
vdmexport -f "{{backup}}\\horizon-2312.LDF"

REM only if you use Cloud Pod Architecture:
vdmexport -f "{{backup}}\\horizon-global-2312.LDF" -g` },
      watchOut: 'In vSphere, shut down all the Connection Servers, take a snapshot of each while all are off, then start them again. Nobody can start a new session during that time. Also take a screenshot of every tab in each server’s settings.',
      verify: { expected: 'The export isn’t empty, every Connection Server has a snapshot taken while they were all off, and the console shows them all healthy again.' },
      rollback: 'Nothing has changed. Delete the snapshots if you stop here.',
      sources: [S.prep, S.export, S.revert],
    },
    {
      key: 'first',
      title: 'Upgrade the first Connection Server',
      diagramFocus: ['cs', 'lb'],
      why: 'The installer upgrades the server and the shared database in place. The other servers keep working meanwhile.',
      portal: {
        breadcrumb: [{ item: 'Horizon Console' }, { item: 'Settings' }, { item: 'Servers' }, { item: 'Horizon Connection Servers' }],
        settings: [
          { setting: 'Before', value: 'Select {{cs}}, choose Disable, and take it out of the load balancer' },
          { setting: 'On the server', value: 'Run the 2603.1 Connection Server installer. It stops and starts the services itself' },
          { setting: 'Custom files', value: 'Copy locked.properties and the others to the new folder, correct any paths inside, and restart the Connection Server service' },
          { setting: 'After', value: 'Choose Enable, check the Version column, and put it back in the load balancer' },
          { setting: 'Licence', value: 'If you don’t have a subscription, enter the new key under Settings, Product Licensing and Usage. Until then this server can’t start desktops' },
        ],
      },
      watchOut: 'Every Connection Server in the group must be switched on when you run the installer, because it checks that they can reach each other. Afterwards, reload the console page fully, or you may see the old one.',
      verify: { shell: 'powershell', code: 'Get-Service -DisplayName "*Horizon*" | Select-Object Status, DisplayName', expected: 'The Horizon services are running, the console shows the new version for this server, and a test user can open a desktop through it.' },
      rollback: 'Shut down every Connection Server and go back to all the snapshots from step 3 together. If replication doesn’t start again, keep one server, uninstall Horizon and its database from the others, and add them again as replicas, as Omnissa describes.',
      sources: [S.group, S.cs, S.itq, S.revert],
    },
    {
      key: 'others',
      title: 'Upgrade the other Connection Servers',
      diagramFocus: ['cs2', 'lb'],
      why: 'Mixed versions are only meant to last as long as the upgrade. Finish the whole group in the same window.',
      cli: { tool: 'other', code: `REM when all are upgraded, on one Connection Server:
repadmin /showrepl localhost:389

REM take a new export with the new version, from its own tools\\bin folder:
vdmexport -f "{{backup}}\\horizon-2603.LDF"` },
      watchOut: 'Upgrade Enrollment Servers in the same window, then the Horizon Edge appliance if you use one. Until every server matches, the dashboard can show errors that aren’t real.',
      verify: { expected: 'Replication shows no errors, and in the console every server and the vCenter Server are green.' },
      rollback: 'The same as step 4. After this step there’s more to lose: any change that you’ve made in the console since the snapshots goes too.',
      sources: [S.group, S.over, S.compat],
    },
    {
      key: 'agents',
      title: 'Update one golden image and test it',
      diagramFocus: ['image', 'gpo'],
      why: 'This is where policies, printing, profiles and apps can go wrong. Find that out on a small pool.',
      portal: {
        settings: [
          { setting: 'Golden image', value: 'Take a snapshot, then run the 2603.1 Horizon Agent installer' },
          { setting: 'Policies', value: 'Link the new set to the test desktops’ organisational unit' },
          { setting: 'Test pool', value: 'Create a small one from the new image' },
          { setting: 'Test user', value: 'Sign in, print, copy and paste, join a call, sign out and sign in again' },
        ],
      },
      watchOut: 'If people see Incorrect username or password after the desktop opens, Omnissa lists that as a known issue from 2603. Ask them to enter the name as DOMAIN\\account.',
      verify: { expected: 'The test user’s desktop works, and it gets its settings from the new policies.' },
      rollback: 'Delete the test pool, and go back to the golden image’s earlier snapshot.',
      sources: [S.agent, S.notes, S.itq],
    },
    {
      key: 'push',
      title: 'Push the image to everyone',
      diagramFocus: ['image', 'clients'],
      why: 'Older agents only work with newer servers for a while, so don’t leave desktops behind.',
      portal: {
        settings: [
          { setting: 'Instant-clone pools', value: 'Push the new image. Desktops in use are replaced when people sign out' },
          { setting: 'Full-clone and manual pools', value: 'Upgrade the agent in each desktop, and in the template' },
          { setting: 'RDS hosts', value: 'Run the agent installer on each host, a few at a time' },
          { setting: 'Old policies', value: 'Remove them when no agent, client or server older than 2412 is left' },
        ],
      },
      watchOut: 'Start with one department. If something is wrong, you only have to push the old image back to one pool.',
      verify: { expected: 'The console shows the new agent version on every machine, and nobody needed the old image.' },
      rollback: 'Push the golden image’s earlier snapshot back to the pool. The older agent works with the upgraded servers for now.',
      sources: [S.agent, S.compat, S.itq],
    },
  ],
  finalChecks: 'Every Connection Server shows the same 2603 version, replication is clean, every desktop has the new agent, the new policies apply, and monitoring watches the new service names.',
  teardown: 'Delete the Connection Server snapshots within a few days: they grow, and going back to them later would lose changes. Keep the exports somewhere safe.',
  related: {
    tools: ['change-risk-assessment', 'sla-downtime-calculator'],
    walkthroughs: ['change-advisory-board'],
    articles: ['it-end-of-support-dates'],
    cheatSheets: [],
    guides: ['vsphere-8-to-9-upgrade', 'citrix-2203-to-2607-ltsr'],
  },
  nextSteps: [
    { label: 'Upgrade vSphere 8 to 9', href: '/guides/vsphere-8-to-9-upgrade' },
    { label: 'IT end-of-support dates 2027', href: '/articles/it-end-of-support-dates' },
  ],
  faqs: [
    { question: 'When does Horizon 8 2312 support end?', answer: 'General support ends on 23 April 2027. Omnissa extended it by three months. Technical guidance, which is a lower level of help, continues until 23 April 2028.' },
    { question: 'Should I choose 2603 or 2609?', answer: '2603 is the Extended Service Branch: it gets maintenance updates without new features, and support until 14 April 2029. 2609 has newer features and is supported until 22 October 2029. The steps are the same. Choose 2603 if you want fewer changes.' },
    { question: 'Can I skip the versions in between?', answer: 'Yes. You can go from any Horizon 8 version to any later one, as long as it was released after the version you run.' },
    { question: 'Can I downgrade a Connection Server?', answer: 'No. You go back to snapshots or backups. If you go back on one server only, it stops replicating with the others, and you have to build the group again.' },
    { question: 'Will people be disconnected?', answer: 'Sign-ins stop briefly while every Connection Server is off for the snapshots. The upgrade itself doesn’t have to stop them, if you have several servers behind a load balancer and take them out one at a time.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 25 Dec 2026 by build chat 2 (C2 proposal round 5, batch N) under the label-to-source check. NOT run: Horizon can’t run here. Omnissa’s knowledge base pages 6000681, 86477, 78652 and 2143853 don’t open from here; the rename details come from ITQ’s article, and 2312.4’s release month and 2603’s place as the ESB from search results that quote 86477, the build list and Omnissa’s own 2603 notes. Omnissa’s pages disagree on the name of the directory service (OmnissaVDMDS or OmnissaHzeDS), so the guide doesn’t name it. vSphere 7: a third party says 2603 dropped it, while Omnissa’s release notes only rule out 6.5 and 6.7, so readers are sent to the matrix. Omnissa’s own way back is to keep one server and rebuild the replicas; going back to snapshots taken while all were off is common practice, not Omnissa’s wording. Ours: the second set of policies before the upgrade, one department first, and the test list. Recheck the current 2603 build at each review.',
}
