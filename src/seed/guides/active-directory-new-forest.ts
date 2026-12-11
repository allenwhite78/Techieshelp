/**
 * G2: A new Active Directory forest (deploy). Sources checked 11 Dec 2026 against Microsoft Learn: Selecting the
 * forest root domain (registered DNS names; no single-label names; avoid unregistered suffixes such as .local; generic
 * prefixes such as corp; 15 characters or fewer), Install Active Directory Domain Services (level 100)
 * (Install-WindowsFeature -Name AD-Domain-Services -IncludeManagementTools; Test-ADDSForestInstallation; Install-ADDSForest
 * prompts for a masked, confirmed DSRM password when -SafeModeAdministratorPassword is omitted; logged on as local
 * Administrator; restarts automatically) and the Install-ADDSForest reference (-DomainName mandatory; -DomainNetbiosName
 * 15 characters or fewer, computed if omitted; DNS installed by default; the server reboots after the command).
 */
import type { GuideSeed } from '.'

const AD = 'https://learn.microsoft.com/en-us/windows-server/identity/ad-ds'
const S = {
  name: { title: 'Selecting the forest root domain', url: `${AD}/plan/selecting-the-forest-root-domain` },
  install: { title: 'Install Active Directory Domain Services (Level 100)', url: `${AD}/deploy/install-active-directory-domain-services--level-100-` },
  cmdlet: { title: 'Install-ADDSForest', url: 'https://learn.microsoft.com/en-us/powershell/module/addsdeployment/install-addsforest' },
  uninstall: { title: 'Uninstall-ADDSDomainController', url: 'https://learn.microsoft.com/en-us/powershell/module/addsdeployment/uninstall-addsdomaincontroller' },
}

export const activeDirectoryNewForest: GuideSeed = {
  slug: 'active-directory-new-forest',
  title: 'A new Active Directory forest',
  summary: 'Build a new Active Directory forest on Windows Server the way Microsoft recommends: a forest root name under a DNS domain you own (not .local), the AD DS role installed with PowerShell, a pre-flight test, the forest created with the DSRM password typed at a prompt, then checks that the domain, DNS and SYSVOL are healthy.',
  outcome: 'By the end you have a working forest and domain, with its first domain controller running DNS, a DSRM password stored safely, and a clear next step to add a second domain controller.',
  inShort: 'To create a new AD forest, pick a root name under a DNS domain you own, such as corp.contoso.com (never a single-label name or .local). On the new server, run Install-WindowsFeature -Name AD-Domain-Services -IncludeManagementTools, then Test-ADDSForestInstallation, then Install-ADDSForest -DomainName with your name. Leave out the DSRM password so you’re prompted for it, store it in your password manager, and let the server restart.',
  keyPoints: [
    { point: 'Name the forest under a DNS domain you’ve registered, for example corp.yourcompany.com; avoid single-label names and .local.' },
    { point: 'Keep the NetBIOS name to 15 characters or fewer.' },
    { point: 'Run Test-ADDSForestInstallation before installing.' },
    { point: 'Let Install-ADDSForest prompt for the DSRM password, and store it in your password manager.' },
    { point: 'DNS is installed with the first domain controller by default.' },
  ],
  guideType: 'deploy',
  category: 'windows-server',
  vendors: ['microsoft'],
  product: 'Active Directory Domain Services',
  difficulty: 'intermediate',
  timeMinutes: 45,
  costNote: 'Windows Server licences for each domain controller',
  costGbp: null,
  freeToTry: true,
  worksWith: 'Windows Server 2016 to 2025 (December 2026)',
  licences: 'Windows Server, plus client access licences under your Microsoft licensing.',
  roles: [{ role: 'Local Administrator on the new server' }],
  prerequisites: [
    { item: 'A new Windows Server ({{dcName}}) with a static IP address ({{dcIp}}) and its name set.' },
    { item: 'A DNS domain your organisation owns, to put the forest root under.' },
    { item: 'A password manager entry ready for the DSRM password.' },
  ],
  blastRadius: 'The new server only. Creating a forest changes nothing else, unless its name clashes with an existing domain on your network.',
  productionWarning: 'A forest name is very hard to change later. Agree it before you start.',
  sceneSlug: 'guide-ad-forest',
  variables: [
    { key: 'domainName', label: 'Forest root domain', default: 'corp.contoso.example', pattern: '^(?=.{3,253}$)([A-Za-z0-9-]{1,63}\\.)+[A-Za-z]{2,63}$' },
    { key: 'netbiosName', label: 'NetBIOS name', default: 'CORP', pattern: '^[A-Za-z0-9-]{1,15}$' },
    { key: 'dcName', label: 'First domain controller', default: 'DC01', pattern: '^[A-Za-z0-9-]{1,15}$' },
    { key: 'dcIp', label: 'Its static IP address', default: '192.0.2.10', pattern: '^(\\d{1,3}\\.){3}\\d{1,3}$' },
  ],
  steps: [
    {
      key: 'name',
      title: 'Choose the forest root name',
      diagramFocus: ['forest'],
      why: 'Only registered DNS names are guaranteed to be globally unique. Single-label names and suffixes such as .local cause problems later.',
      portal: {
        breadcrumb: [{ item: 'Your naming decision' }],
        settings: [
          { setting: 'Forest root domain', value: '{{domainName}} (a prefix such as corp under a domain you own)' },
          { setting: 'NetBIOS name', value: '{{netbiosName}} (15 characters or fewer)' },
        ],
      },
      verify: { expected: 'The name is agreed, under a domain you own, and doesn’t clash with anything on your network.' },
      rollback: 'Nothing to undo: this step is planning.',
      sources: [S.name],
    },
    {
      key: 'role',
      title: 'Install the AD DS role',
      diagramFocus: ['dc'],
      why: 'The role and its tools must be installed before the server can be promoted. No restart is needed yet.',
      powershell: 'Install-WindowsFeature -Name AD-Domain-Services -IncludeManagementTools',
      portal: {
        breadcrumb: [{ item: 'Server Manager' }, { item: 'Manage' }, { item: 'Add Roles and Features' }],
        settings: [{ setting: 'Server roles', value: 'Active Directory Domain Services' }],
      },
      verify: { shell: 'powershell', code: 'Get-WindowsFeature AD-Domain-Services | Format-Table Name, InstallState', expected: 'AD-Domain-Services  Installed' },
      rollback: 'Uninstall-WindowsFeature -Name AD-Domain-Services -IncludeManagementTools',
      sources: [S.install],
    },
    {
      key: 'test',
      title: 'Run the pre-flight test',
      diagramFocus: ['dc'],
      why: 'The test runs the same checks as the real install, without changing anything, so you find problems first.',
      powershell: 'Test-ADDSForestInstallation -DomainName "{{domainName}}" -DomainNetbiosName "{{netbiosName}}"',
      watchOut: 'It prompts for a DSRM password too; type the one you’ll use.',
      verify: { expected: 'The test reports Success; any warnings are understood.' },
      rollback: 'Nothing to undo: the test changes nothing.',
      sources: [S.install],
    },
    {
      key: 'forest',
      title: 'Create the forest',
      diagramFocus: ['dc', 'forest', 'dns'],
      why: 'This promotes the server to the first domain controller of the new forest and installs DNS. Leaving out the DSRM password means you’re prompted for it, masked, twice.',
      powershell: 'Install-ADDSForest -DomainName "{{domainName}}" -DomainNetbiosName "{{netbiosName}}" -InstallDns',
      watchOut: 'Store the DSRM password in your password manager straight away: it’s how you recover the domain controller in Directory Services Restore Mode. The server restarts on its own when the command finishes.',
      verify: { expected: 'The server restarts and you can sign in as {{netbiosName}}\\Administrator.' },
      rollback: 'Demote the domain controller with Uninstall-ADDSDomainController -LastDomainControllerInDomain -RemoveApplicationPartitions (this deletes the forest; it prompts for a new local Administrator password).',
      sources: [S.install, S.cmdlet, S.uninstall],
    },
    {
      key: 'verify',
      title: 'Check the domain, DNS and SYSVOL',
      diagramFocus: ['dc', 'dns'],
      why: 'A quick check now catches DNS or replication problems before you add users or more servers.',
      powershell: 'Get-ADDomain | Format-List DNSRoot, NetBIOSName, PDCEmulator\nGet-ADForest | Format-List Name, ForestMode\nResolve-DnsName {{domainName}}\nGet-SmbShare SYSVOL, NETLOGON',
      verify: { expected: 'The domain is {{domainName}}, the name resolves to {{dcIp}}, and the SYSVOL and NETLOGON shares exist.' },
      rollback: 'Nothing to undo.',
      sources: [S.install],
    },
  ],
  goodLooksLike: [
    { item: 'Forest named under a registered DNS domain, not .local or a single label.' },
    { item: 'DSRM password stored in the password manager, not on paper or in a ticket.' },
    { item: 'DNS running on the domain controller, and the domain resolving.' },
    { item: 'A second domain controller planned before anything depends on the domain.' },
  ],
  teardown: 'For a lab: demote the only domain controller with Uninstall-ADDSDomainController -LastDomainControllerInDomain -RemoveApplicationPartitions, which deletes the forest, then remove the role with Uninstall-WindowsFeature -Name AD-Domain-Services.',
  related: {
    tools: ['ldap-filter-builder', 'password-policy-checker', 'dns-record-generator'],
    walkthroughs: ['kerberos-authentication', 'dns-resolution'],
    articles: ['how-kerberos-avoids-sending-your-password', 'ldap-filters-active-directory-audit'],
    cheatSheets: ['kerberos-ntlm', 'powershell-essentials'],
    guides: ['windows-server-dns-dhcp', 'entra-connect-cloud-sync'],
  },
  nextSteps: [
    { label: 'DNS and DHCP on Windows Server', href: '/guides/windows-server-dns-dhcp' },
    { label: 'Microsoft Entra Cloud Sync', href: '/guides/entra-connect-cloud-sync' },
  ],
  faqs: [
    { question: 'What should I name a new Active Directory forest?', answer: 'Use a prefix such as corp under a DNS domain your organisation has registered, for example corp.contoso.com. Microsoft advises against single-label names and unregistered suffixes such as .local.' },
    { question: 'How do I create a new AD forest with PowerShell?', answer: 'Run Install-WindowsFeature -Name AD-Domain-Services -IncludeManagementTools, then Install-ADDSForest -DomainName with your forest root name. It prompts for the DSRM password and restarts the server.' },
    { question: 'Is DNS installed with the first domain controller?', answer: 'Yes. Install-ADDSForest installs the DNS Server role by default.' },
    { question: 'What is the DSRM password for?', answer: 'It’s the password for Directory Services Restore Mode, used to recover a domain controller. Store it in your password manager.' },
  ],
  status: 'published',
  reviewNotes: 'Written 11 Dec 2026 from Microsoft Learn: forest root naming guidance, AD DS level 100 install (feature install, test, prompts, automatic restart) and the Install-ADDSForest reference (parameters, NetBIOS limit, DNS default). Demotion is from the Uninstall-ADDSDomainController reference. The verification cmdlets (Get-ADDomain, Get-ADForest, Resolve-DnsName, Get-SmbShare) are standard Windows Server cmdlets not shown on those pages; CI’s cmdlet check skips these modules.',
}
