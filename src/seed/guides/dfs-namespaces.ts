/**
 * G2: DFS namespaces (deploy). Sources checked 11 Dec 2026 against Microsoft Learn: DFS Namespaces overview (install
 * FS-DFS-Namespace and RSAT-DFS-Mgmt-Con with Install-WindowsFeature; a namespace server can be a member server or a
 * domain controller), Choose a namespace type (stand-alone vs domain-based; Windows Server 2008 mode adds
 * access-based enumeration and scale; recommended when the forest is at Windows Server 2003 level or higher and the
 * domain at 2008 or higher), Create a DFS namespace (DFS Management → Namespaces → New Namespace; or New-DfsnRoot),
 * New-DfsnRoot (-Type Standalone/DomainV1/DomainV2), New-DfsnFolder (-Path, -TargetPath, -EnableTargetFailback),
 * and Add namespace servers to a domain-based namespace (Add Namespace Server; New-DfsnRootTarget).
 */
import type { GuideSeed } from '.'

const DFS = 'https://learn.microsoft.com/en-us/windows-server/storage/dfs-namespaces'
const S = {
  overview: { title: 'DFS Namespaces overview', url: `${DFS}/dfs-overview` },
  type: { title: 'Choose a namespace type', url: `${DFS}/choose-a-namespace-type` },
  create: { title: 'Create a DFS namespace', url: `${DFS}/create-a-dfs-namespace` },
  servers: { title: 'Add namespace servers to a domain-based DFS namespace', url: `${DFS}/add-namespace-servers-to-a-domain-based-dfs-namespace` },
  root: { title: 'New-DfsnRoot', url: 'https://learn.microsoft.com/en-us/powershell/module/dfsn/new-dfsnroot' },
  folder: { title: 'New-DfsnFolder', url: 'https://learn.microsoft.com/en-us/powershell/module/dfsn/new-dfsnfolder' },
}

export const dfsNamespaces: GuideSeed = {
  slug: 'dfs-namespaces',
  title: 'DFS namespaces',
  summary: 'Give people one path for every file share, such as \\\\corp.contoso.example\\files\\finance, that keeps working when shares move between servers: install DFS Namespaces, create a domain-based namespace in Windows Server 2008 mode, add folders that point at existing shares, then add a second namespace server so the path survives a server outage.',
  outcome: 'By the end people and drive mappings use paths under your domain name, the real servers behind them can change without anyone remapping, and the namespace has two servers.',
  inShort: 'To set up DFS Namespaces, install the role with Install-WindowsFeature FS-DFS-Namespace, RSAT-DFS-Mgmt-Con on two servers. Create a domain-based namespace in Windows Server 2008 mode (New-DfsnRoot -Type DomainV2, or DFS Management → Namespaces → New Namespace), add a folder for each share with New-DfsnFolder pointing at its current UNC path, and add the second server as a namespace server for availability.',
  keyPoints: [
    { point: 'Domain-based namespaces hide server names behind \\\\domain\\namespace paths.' },
    { point: 'Use Windows Server 2008 mode for new domain-based namespaces: it adds access-based enumeration and scales further.' },
    { point: 'Each DFS folder points at a real share; move the share later by changing the target, not the path.' },
    { point: 'Add a second namespace server so the namespace survives a server outage.' },
    { point: 'DFS Namespaces doesn’t copy data; use DFS Replication or another tool if folders have several targets.' },
  ],
  guideType: 'deploy',
  category: 'windows-server',
  vendors: ['microsoft'],
  product: 'DFS Namespaces',
  difficulty: 'intermediate',
  timeMinutes: 40,
  costNote: 'Included in Windows Server',
  costGbp: 0,
  freeToTry: true,
  worksWith: 'Windows Server 2016 to 2025 (December 2026)',
  licences: 'Windows Server.',
  roles: [{ role: 'Domain Admins, or delegated permission to create domain-based namespaces' }, { role: 'Administrators on the namespace servers' }],
  prerequisites: [
    { item: 'An Active Directory domain ({{domainName}}) with forest functional level Windows Server 2003 or higher and domain functional level 2008 or higher.' },
    { item: 'Two domain-joined servers for the namespace ({{ns1}}, {{ns2}}).' },
    { item: 'The existing shares you want to bring under one path, such as {{shareTarget}}.' },
  ],
  blastRadius: 'Nothing changes for people until you point drive mappings or shortcuts at the new paths.',
  sceneSlug: 'guide-dfs-namespaces',
  variables: [
    { key: 'domainName', label: 'AD domain', default: 'corp.contoso.example', pattern: '^[A-Za-z0-9.-]{3,253}$' },
    { key: 'namespace', label: 'Namespace name', default: 'files', pattern: '^[A-Za-z0-9_-]{1,64}$' },
    { key: 'ns1', label: 'First namespace server', default: 'FS01', pattern: '^[A-Za-z0-9-]{1,15}$' },
    { key: 'ns2', label: 'Second namespace server', default: 'FS02', pattern: '^[A-Za-z0-9-]{1,15}$' },
    { key: 'folderName', label: 'First folder', default: 'finance', pattern: '^[A-Za-z0-9 _-]{1,64}$' },
    { key: 'shareTarget', label: 'Existing share for it', default: '\\\\FS01\\Finance', pattern: '^\\\\\\\\[A-Za-z0-9.-]+\\\\[A-Za-z0-9 $_.-]+$' },
  ],
  steps: [
    {
      key: 'type',
      title: 'Choose the namespace type',
      diagramFocus: ['namespace'],
      why: 'A domain-based namespace in Windows Server 2008 mode gives a server-independent path, multiple namespace servers, access-based enumeration and room to grow.',
      portal: {
        breadcrumb: [{ item: 'Your design' }],
        settings: [
          { setting: 'Type', value: 'Domain-based, Windows Server 2008 mode (DomainV2)' },
          { setting: 'Path', value: '\\\\{{domainName}}\\{{namespace}}' },
        ],
      },
      watchOut: 'Don’t create a Windows Server 2008 mode namespace unless the forest functional level is Windows Server 2003 or higher.',
      verify: { shell: 'powershell', code: 'Get-ADForest | Format-List ForestMode\nGet-ADDomain | Format-List DomainMode', expected: 'Forest mode is Windows2003Forest or later, and domain mode Windows2008Domain or later.' },
      rollback: 'Nothing to undo: this step is planning.',
      sources: [S.type, S.create],
    },
    {
      key: 'install',
      title: 'Install DFS Namespaces on both servers',
      diagramFocus: ['ns1', 'ns2'],
      why: 'Each namespace server needs the role; the management tools give you DFS Management and the PowerShell module.',
      powershell: 'Install-WindowsFeature FS-DFS-Namespace, RSAT-DFS-Mgmt-Con -ComputerName {{ns1}}\nInstall-WindowsFeature FS-DFS-Namespace, RSAT-DFS-Mgmt-Con -ComputerName {{ns2}}',
      verify: { shell: 'powershell', code: 'Get-WindowsFeature FS-DFS-Namespace -ComputerName {{ns1}} | Format-Table Name, InstallState', expected: 'FS-DFS-Namespace  Installed (and the same on {{ns2}})' },
      rollback: 'Uninstall-WindowsFeature FS-DFS-Namespace -ComputerName <server>',
      sources: [S.overview],
    },
    {
      key: 'root',
      title: 'Create the namespace',
      diagramFocus: ['namespace', 'ns1'],
      why: 'The namespace root is the starting point people browse to. It needs a share on the first namespace server to live in.',
      powershell: 'New-Item -ItemType Directory -Path "C:\\DFSRoots\\{{namespace}}" -Force\nNew-SmbShare -Name "{{namespace}}" -Path "C:\\DFSRoots\\{{namespace}}" -ReadAccess "Everyone" -CimSession {{ns1}}\nNew-DfsnRoot -TargetPath "\\\\{{ns1}}\\{{namespace}}" -Type DomainV2 -Path "\\\\{{domainName}}\\{{namespace}}"',
      portal: {
        breadcrumb: [{ item: 'DFS Management' }, { item: 'Namespaces' }, { item: 'New Namespace' }],
        settings: [
          { setting: 'Namespace Server', value: '{{ns1}}' },
          { setting: 'Name', value: '{{namespace}}' },
          { setting: 'Namespace Type', value: 'Domain-based namespace (Windows Server 2008 mode)' },
        ],
      },
      watchOut: 'Run the folder and share commands on {{ns1}} (or adapt them with Invoke-Command). The root share only holds DFS links, so read access is enough; permissions on the real shares still control access to files.',
      verify: { shell: 'powershell', code: 'Get-DfsnRoot -Path "\\\\{{domainName}}\\{{namespace}}" | Format-List Path, Type, State', expected: 'Type is Domain V2 and State is Online.' },
      rollback: 'Remove-DfsnRoot -Path "\\\\{{domainName}}\\{{namespace}}"',
      sources: [S.create, S.root],
    },
    {
      key: 'folder',
      title: 'Add a folder for each share',
      diagramFocus: ['namespace', 'share'],
      why: 'Each DFS folder points at a real share. If the share moves to another server later, you change the target and nobody remaps.',
      powershell: 'New-DfsnFolder -Path "\\\\{{domainName}}\\{{namespace}}\\{{folderName}}" -TargetPath "{{shareTarget}}" -EnableTargetFailback $true',
      verify: { shell: 'powershell', code: 'Get-DfsnFolderTarget -Path "\\\\{{domainName}}\\{{namespace}}\\{{folderName}}"', expected: 'The target is {{shareTarget}} and its state is Online; browsing to the DFS path shows the share’s files.' },
      rollback: 'Remove-DfsnFolder -Path "\\\\{{domainName}}\\{{namespace}}\\{{folderName}}"',
      sources: [S.folder],
    },
    {
      key: 'second',
      title: 'Add the second namespace server',
      diagramFocus: ['ns2', 'namespace'],
      why: 'With only one namespace server, the whole namespace stops if it does. A second server keeps the path available.',
      portal: {
        breadcrumb: [{ item: 'DFS Management' }, { item: 'Namespaces' }, { item: '\\\\{{domainName}}\\{{namespace}}' }, { item: 'Add Namespace Server' }],
        settings: [{ setting: 'Server', value: '{{ns2}}' }],
      },
      watchOut: 'In PowerShell this is New-DfsnRootTarget. Create the matching root share on {{ns2}} first, as for {{ns1}}.',
      verify: { shell: 'powershell', code: 'Get-DfsnRootTarget -Path "\\\\{{domainName}}\\{{namespace}}"', expected: 'Both \\\\{{ns1}}\\{{namespace}} and \\\\{{ns2}}\\{{namespace}} are listed and Online.' },
      rollback: 'Remove the namespace server in DFS Management (or Remove-DfsnRootTarget).',
      sources: [S.servers],
    },
  ],
  goodLooksLike: [
    { item: 'One domain-based namespace (Windows Server 2008 mode) with at least two namespace servers.' },
    { item: 'Drive mappings and shortcuts use \\\\{{domainName}}\\{{namespace}} paths, not server names.' },
    { item: 'Folders with more than one target have their data kept in sync by DFS Replication or another tool.' },
    { item: 'Share and NTFS permissions on the real shares are unchanged and correct.' },
  ],
  teardown: 'For a lab: remove the folders (Remove-DfsnFolder), then the namespace (Remove-DfsnRoot), delete the root shares and folders on both servers, and uninstall FS-DFS-Namespace.',
  related: {
    tools: ['sharepoint-permission-planner', 'cloud-naming-generator'],
    walkthroughs: ['kerberos-authentication'],
    articles: ['sharepoint-permissions-best-practice'],
    cheatSheets: ['robocopy', 'powershell-essentials'],
    guides: ['active-directory-new-forest', 'windows-server-dns-dhcp'],
  },
  nextSteps: [
    { label: 'A new Active Directory forest', href: '/guides/active-directory-new-forest' },
    { label: 'Robocopy cheat sheet (moving shares)', href: '/cheat-sheets/robocopy' },
  ],
  faqs: [
    { question: 'What is a DFS namespace?', answer: 'A single path, such as \\\\contoso.com\\files, that shows folders from several file shares. The real servers behind it can change without people changing their paths.' },
    { question: 'Should I use a domain-based or stand-alone namespace?', answer: 'Domain-based, in Windows Server 2008 mode, if your domain supports it: it allows several namespace servers, hides server names and supports access-based enumeration.' },
    { question: 'How do I create a DFS namespace with PowerShell?', answer: 'Install FS-DFS-Namespace, share a folder on the namespace server, then run New-DfsnRoot -TargetPath with that share, -Type DomainV2 and -Path with the namespace path.' },
    { question: 'Does DFS Namespaces copy files between servers?', answer: 'No. It only redirects paths. Use DFS Replication or another tool if a folder has more than one target.' },
  ],
  status: 'published',
  reviewNotes: 'Written 11 Dec 2026 from Microsoft Learn: DFS Namespaces overview (feature names), choose a namespace type (2008 mode benefits and functional levels), create a namespace (wizard, New-DfsnRoot), New-DfsnRoot and New-DfsnFolder references, and add namespace servers. Creating the root folder and share with New-Item/New-SmbShare (Everyone read) is our addition, because New-DfsnRoot needs an existing share; Chalks may prefer different share permissions. Get-DfsnRootTarget/Get-DfsnFolderTarget and Remove-DfsnRootTarget are from the DFSN module, not shown on the pages used.',
}
