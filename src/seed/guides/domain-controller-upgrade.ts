/**
 * G2 (lock-out risk, draft for Chalks): upgrade domain controllers by adding new ones and retiring the old (migrate).
 * Sources checked 11 Dec 2026 against Microsoft Learn: Upgrade domain controllers to a newer version of Windows Server
 * (Microsoft recommends adding new DCs rather than upgrading in place; adprep runs automatically; functional level
 * minimums), Install-ADDSDomainController (-DomainName, -InstallDns, -Credential; prompts for the DSRM password and
 * restarts), Move-ADDirectoryServerOperationMasterRole (-Identity, -OperationMasterRole; -Force seizes, which is only
 * for a failed holder), dcdiag (/e, /q, /test:replications), Uninstall-ADDSDomainController (prompts for the new local
 * Administrator password) and Set-ADForestMode / Set-ADDomainMode.
 */
import type { GuideSeed } from '.'

const AD = 'https://learn.microsoft.com/en-us/powershell/module/activedirectory'
const DEP = 'https://learn.microsoft.com/en-us/powershell/module/addsdeployment'
const S = {
  upgrade: { title: 'Upgrade domain controllers to a newer version of Windows Server', url: 'https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/deploy/upgrade-domain-controllers' },
  install: { title: 'Install-ADDSDomainController', url: `${DEP}/install-addsdomaincontroller` },
  uninstall: { title: 'Uninstall-ADDSDomainController', url: `${DEP}/uninstall-addsdomaincontroller` },
  move: { title: 'Move-ADDirectoryServerOperationMasterRole', url: `${AD}/move-addirectoryserveroperationmasterrole` },
  forestMode: { title: 'Set-ADForestMode', url: `${AD}/set-adforestmode` },
  domainMode: { title: 'Set-ADDomainMode', url: `${AD}/set-addomainmode` },
  getDc: { title: 'Get-ADDomainController', url: `${AD}/get-addomaincontroller` },
  dcdiag: { title: 'dcdiag', url: 'https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/dcdiag' },
}

export const domainControllerUpgrade: GuideSeed = {
  slug: 'domain-controller-upgrade',
  title: 'Upgrade domain controllers to a newer Windows Server',
  summary: 'Upgrade Active Directory the way Microsoft recommends: promote new domain controllers on the newer Windows Server beside the old ones, check replication with dcdiag, move the FSMO roles across, repoint DNS clients, demote the old domain controllers one at a time, and only then consider raising the functional levels.',
  outcome: 'By the end your domain runs on new domain controllers holding all five FSMO roles, replication is healthy, and the old servers have been demoted cleanly.',
  inShort: 'To upgrade domain controllers, add new ones rather than upgrading in place. Join a new Windows Server to the domain, install AD DS and run Install-ADDSDomainController with -InstallDns. Check replication with dcdiag, move the FSMO roles with Move-ADDirectoryServerOperationMasterRole, repoint DNS and DHCP to the new servers, then demote each old DC with Uninstall-ADDSDomainController. Raise the domain and forest functional levels last, once every DC runs the new version.',
  keyPoints: [
    { point: 'Microsoft recommends adding new domain controllers instead of upgrading in place.' },
    { point: 'adprep runs automatically when you promote the first newer DC.' },
    { point: 'Check replication with dcdiag before and after every change.' },
    { point: 'Move FSMO roles with a transfer; only seize (-Force) if the old holder is gone for good.' },
    { point: 'Raise functional levels last, after every old DC is demoted.' },
  ],
  guideType: 'migrate',
  category: 'windows-server',
  vendors: ['microsoft'],
  product: 'Active Directory Domain Services',
  difficulty: 'advanced',
  timeMinutes: 180,
  costNote: 'Needs Windows Server licences for the new servers',
  costGbp: null,
  freeToTry: false,
  worksWith: 'Windows Server 2016 and later domain controllers, upgrading to Windows Server 2022 or 2025 (December 2026)',
  licences: 'Windows Server licences (and CALs) for the new domain controllers.',
  roles: [{ role: 'Domain Admins (Enterprise Admins and Schema Admins for the first newer DC in the forest)' }],
  prerequisites: [
    { item: 'A recent, tested system state backup of at least two existing domain controllers.' },
    { item: 'Healthy replication today (dcdiag shows no errors).' },
    { item: 'A new server ({{newDc}}) on the newer Windows Server, with a static IP of {{newDcIp}}, joined to {{domainName}}.' },
    { item: 'The forest and domain at the minimum functional level the new version needs (check the Learn page for your version).' },
  ],
  blastRadius: 'The whole domain: every sign-in, Group Policy and DNS lookup depends on domain controllers.',
  productionWarning: 'Do this in a change window with backups in hand. Keep at least two working domain controllers at every point, and don’t demote an old DC until clients no longer point at it for DNS.',
  lockout: {
    beforeYouStart: 'Take and test system state backups of two existing DCs. Record the Directory Services Restore Mode (DSRM) password for each DC in your password manager. Run dcdiag /e /q and fix any errors first. Keep at least two healthy DCs online throughout; never demote the last old DC until the new ones have run cleanly for a while.',
    undo: 'Before demotion, nothing is lost: move the FSMO roles back to the old DC with Move-ADDirectoryServerOperationMasterRole and repoint DNS clients. If a new DC misbehaves, demote it with Uninstall-ADDSDomainController. If replication breaks badly, restore from the system state backup following Microsoft’s AD forest recovery guidance. Leave functional level raises until last, so this route back stays open while you test.',
  },
  sceneSlug: 'guide-dc-upgrade',
  variables: [
    { key: 'domainName', label: 'Domain', default: 'contoso.example', pattern: '^[a-z0-9-]+(\\.[a-z0-9-]+)+$' },
    { key: 'newDc', label: 'New domain controller', default: 'DC03', pattern: '^[A-Za-z0-9-]{1,15}$' },
    { key: 'newDcIp', label: 'New DC IP address', default: '192.0.2.13', pattern: '^\\d{1,3}(\\.\\d{1,3}){3}$' },
    { key: 'oldDc', label: 'Old domain controller', default: 'DC01', pattern: '^[A-Za-z0-9-]{1,15}$' },
  ],
  steps: [
    {
      key: 'health',
      title: 'Check the directory is healthy first',
      diagramFocus: ['old'],
      why: 'Promoting a new DC copies the directory; if replication is already broken, the problem spreads.',
      powershell: 'dcdiag /e /q\ndcdiag /test:replications',
      verify: { shell: 'powershell', code: 'dcdiag /e /q', expected: 'No output: /q only prints errors.' },
      rollback: 'Nothing to undo: this only reads.',
      sources: [S.dcdiag],
    },
    {
      key: 'promote',
      title: 'Promote the new server to a domain controller',
      diagramFocus: ['new', 'old'],
      why: 'Adding a new DC beside the old ones is Microsoft’s recommended upgrade route, and adprep runs automatically.',
      powershell: 'Install-WindowsFeature AD-Domain-Services -IncludeManagementTools\nInstall-ADDSDomainController -DomainName "{{domainName}}" -InstallDns -Credential (Get-Credential)',
      watchOut: 'You’re prompted for the DSRM password: store it in your password manager. The server restarts when promotion finishes.',
      verify: { shell: 'powershell', code: 'Get-ADDomainController -Identity {{newDc}} | Format-List HostName, OperatingSystem, IsGlobalCatalog', expected: '{{newDc}} is listed as a global catalog on the newer Windows Server.' },
      rollback: 'Uninstall-ADDSDomainController on {{newDc}} (prompts for a new local Administrator password).',
      sources: [S.upgrade, S.install, S.getDc],
    },
    {
      key: 'replication',
      title: 'Check replication with the new DC',
      diagramFocus: ['new', 'old'],
      why: 'Every later step depends on the new DC having a full, current copy of the directory.',
      powershell: 'dcdiag /test:replications\ndcdiag /e /q',
      verify: { shell: 'powershell', code: 'dcdiag /s:{{newDc}} /q', expected: 'No errors for {{newDc}}.' },
      rollback: 'Nothing to undo.',
      sources: [S.dcdiag],
    },
    {
      key: 'fsmo',
      title: 'Transfer the FSMO roles',
      diagramFocus: ['new'],
      why: 'The old DCs are going away, so their single-holder roles need to move first.',
      powershell: '$Server = Get-ADDomainController -Identity {{newDc}}\nMove-ADDirectoryServerOperationMasterRole -Identity $Server -OperationMasterRole SchemaMaster,DomainNamingMaster,PDCEmulator,RIDMaster,InfrastructureMaster',
      watchOut: 'Don’t add -Force: that seizes the roles, which is only for a holder that has failed and will never return.',
      verify: { shell: 'powershell', code: 'Get-ADDomain | Format-List InfrastructureMaster, RIDMaster, PDCEmulator\nGet-ADForest | Format-List DomainNamingMaster, SchemaMaster', expected: 'All five roles show {{newDc}}.' },
      rollback: 'Run the same command with the old DC as the target to move the roles back.',
      sources: [S.move],
    },
    {
      key: 'dns',
      title: 'Repoint DNS clients to the new DCs',
      diagramFocus: ['clients', 'new'],
      why: 'Clients and servers that use the old DC for DNS fail to find the domain once it’s demoted.',
      portal: {
        breadcrumb: [{ item: 'DHCP scope options and static server settings' }],
        settings: [
          { setting: 'DNS servers', value: '{{newDcIp}} and your second new DC' },
          { setting: 'Also check', value: 'Servers and appliances with static DNS, and other DCs’ own DNS settings' },
        ],
      },
      verify: { expected: 'Clients show the new DCs as DNS servers after renewing their lease.' },
      rollback: 'Put the old DC’s address back in the DNS server list.',
      sources: [S.upgrade],
    },
    {
      key: 'demote',
      title: 'Demote the old domain controllers one at a time',
      diagramFocus: ['old'],
      why: 'Demoting cleanly removes the old DC from the directory and DNS, without leftover metadata.',
      powershell: 'Uninstall-ADDSDomainController',
      watchOut: 'Run it on {{oldDc}}; you’re prompted for a new local Administrator password and the server restarts. Check dcdiag between each demotion.',
      verify: { shell: 'powershell', code: 'Get-ADDomainController -Filter * | Format-Table HostName, OperatingSystem', expected: '{{oldDc}} is no longer listed.' },
      rollback: 'Promote it again with Install-ADDSDomainController if needed.',
      sources: [S.uninstall, S.dcdiag],
    },
    {
      key: 'levels',
      title: 'Raise the functional levels (last)',
      diagramFocus: ['new'],
      why: 'Newer functional levels unlock newer AD features, but every DC must run a version that supports the level.',
      powershell: 'Set-ADDomainMode -Identity {{domainName}} -DomainMode Windows2016Domain\nSet-ADForestMode -Identity {{domainName}} -ForestMode Windows2016Forest',
      watchOut: 'Choose the level your oldest remaining DC supports. Don’t raise it until every old DC is demoted.',
      verify: { shell: 'powershell', code: '(Get-ADDomain).DomainMode\n(Get-ADForest).ForestMode', expected: 'The levels you set.' },
      rollback: 'Treat this as one-way. Microsoft says a forest or domain functional level can’t be lowered after it’s raised, apart from a few rollbacks to Windows Server 2012 R2 or 2008 R2 levels, so plan it as the final step, after the new DCs have run cleanly.',
      sources: [S.domainMode, S.forestMode, S.upgrade],
    },
  ],
  teardown: 'Once the old servers are demoted, remove them from the domain and decommission them, and delete their DNS and DHCP references.',
  related: {
    tools: ['cidr-subnet-planner', 'password-policy-checker'],
    walkthroughs: ['kerberos-authentication', 'ad-attack-paths-defender-view'],
    articles: ['least-privilege-entra-admin-roles'],
    guides: ['active-directory-new-forest', 'windows-server-dns-dhcp', 'group-policy-security-baseline'],
  },
  nextSteps: [
    { label: 'Apply a security baseline with Group Policy', href: '/guides/group-policy-security-baseline' },
  ],
  faqs: [
    { question: 'Should I upgrade domain controllers in place?', answer: 'Microsoft recommends adding new domain controllers on the newer Windows Server and demoting the old ones instead.' },
    { question: 'Do I need to run adprep?', answer: 'No. adprep runs automatically when you promote the first domain controller on the newer version.' },
    { question: 'How do I move FSMO roles to a new domain controller?', answer: 'Use Move-ADDirectoryServerOperationMasterRole with the new DC and the five role names. Only use -Force (seize) if the old holder has failed for good.' },
    { question: 'When should I raise the functional levels?', answer: 'After every old domain controller has been demoted, and only to a level every remaining DC supports.' },
    { question: 'Can I add new domain controllers if the old ones run Windows Server 2003 or 2008?', answer: 'Not straight away. Windows Server 2016, 2019 and 2022 domain controllers need at least the Windows Server 2012 R2 functional level, and Windows Server 2025 needs 2016. The domain must also replicate SYSVOL with DFSR rather than FRS. So migrate SYSVOL to DFSR and replace the oldest domain controllers in stages, checking Microsoft’s functional level matrix at each one, before you follow this guide.' },
  ],
  status: 'draft',
  needsChalksReview: true,
  reviewIntervalDays: 90,
  reviewNotes: 'Audit 11 Dec 2026 (build chat 2, focus plan C.2.4), admin only: checked all 20 steps against Learn (upgrade domain controllers, functional levels, dcdiag and the AD DS cmdlets). Commands, FSMO transfer without -Force, demotion and DNS steps match. Fixed: the functional-level undo now says it is one-way, per the upgrade page (this answers the open question on reversibility). Learn’s two pages disagree on whether a Windows Server 2025 level exists; the guide’s advice (choose the level your oldest DC supports) holds either way. Draft for Chalks’ review (lock-out risk), written 11 Dec 2026 from Microsoft Learn: upgrade domain controllers, Install/Uninstall-ADDSDomainController, Move-ADDirectoryServerOperationMasterRole, Set-ADForestMode/Set-ADDomainMode and dcdiag. repadmin deliberately not used (page wasn’t verified). Learn doesn’t say whether raises can be reversed, so the guide makes no claim either way.',
}
