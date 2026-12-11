/**
 * G2: DNS and DHCP on Windows Server (deploy). Sources checked 11 Dec 2026 against Microsoft Learn: Quickstart: install
 * and configure DNS Server (Install-WindowsFeature -Name DNS; Set-DnsServerForwarder -IPAddress; Get-DnsServerRootHint),
 * Manage DNS zones (Add-DnsServerPrimaryZone -NetworkID … -ReplicationScope "Forest" for a reverse zone), Quickstart:
 * install and configure DHCP Server (Install-WindowsFeature DHCP -IncludeManagementTools, no reboot;
 * Add-DhcpServerInDC; Get-DhcpServerInDC; Add-DhcpServerv4Scope; Set-DhcpServerv4OptionValue -OptionId 6;
 * Add-DhcpServerv4Reservation; Add-DhcpServerv4ExclusionRange) and Deploy DHCP using Windows PowerShell (netsh dhcp
 * add securitygroups; Restart-Service dhcpserver; the Server Manager ConfigurationState value; -State Active;
 * -OptionID 3 for the router; -DnsDomain and -DnsServer).
 */
import type { GuideSeed } from '.'

const NET = 'https://learn.microsoft.com/en-us/windows-server/networking'
const S = {
  dns: { title: 'Quickstart: Install and configure DNS Server on Windows Server', url: `${NET}/dns/quickstart-install-configure-dns-server` },
  zones: { title: 'Manage DNS zones using DNS server on Windows Server', url: `${NET}/dns/manage-dns-zones` },
  dhcp: { title: 'Quickstart: Install and configure DHCP Server on Windows Server', url: `${NET}/technologies/dhcp/quickstart-install-configure-dhcp-server` },
  dhcpPs: { title: 'Deploy DHCP using Windows PowerShell', url: `${NET}/technologies/dhcp/dhcp-deploy-wps` },
}

export const windowsServerDnsDhcp: GuideSeed = {
  slug: 'windows-server-dns-dhcp',
  title: 'DNS and DHCP on Windows Server',
  summary: 'Give an Active Directory network working name resolution and automatic addressing: add a reverse lookup zone and forwarders to your AD-integrated DNS, install and authorise a DHCP server, then create a scope with exclusions and the router, DNS server and domain options, and check a client gets a lease.',
  outcome: 'By the end clients on your subnet get an address, gateway and DNS settings automatically, names resolve both ways, and internet names resolve through your forwarders.',
  inShort: 'For DNS on Windows Server, add a reverse zone with Add-DnsServerPrimaryZone -NetworkID and set forwarders with Set-DnsServerForwarder. For DHCP, run Install-WindowsFeature DHCP -IncludeManagementTools, authorise the server with Add-DhcpServerInDC, add the DHCP security groups and restart the service, then create a scope with Add-DhcpServerv4Scope, exclude static addresses, and set option 3 (router) and the DNS server and domain options. Check with Get-DhcpServerInDC and a client lease.',
  keyPoints: [
    { point: 'A DHCP server in a domain must be authorised in Active Directory before it hands out addresses.' },
    { point: 'Exclude the addresses your servers and network kit use statically.' },
    { point: 'Set the router (option 3), DNS servers and DNS domain on the scope or server.' },
    { point: 'Add a reverse lookup zone so addresses resolve back to names.' },
    { point: 'Forwarders send internet lookups to resolvers you choose.' },
  ],
  guideType: 'deploy',
  category: 'windows-server',
  vendors: ['microsoft'],
  product: 'Windows Server DNS and DHCP',
  difficulty: 'beginner',
  timeMinutes: 40,
  costNote: 'Included in Windows Server',
  costGbp: 0,
  freeToTry: true,
  worksWith: 'Windows Server 2016 to 2025 (December 2026)',
  licences: 'Windows Server.',
  roles: [{ role: 'Domain Admins or Enterprise Admins (DHCP authorisation in Active Directory)' }, { role: 'Local Administrator on the DNS and DHCP servers' }],
  prerequisites: [
    { item: 'An Active Directory domain ({{domainName}}) whose domain controller runs DNS.' },
    { item: 'A server for DHCP ({{dhcpServer}}, {{dhcpIp}}) with a static address, joined to the domain.' },
    { item: 'The network plan: {{subnet}}, gateway {{gateway}}, and the range to hand out.' },
  ],
  blastRadius: 'Every client on the subnet. A wrong scope option or a second unmanaged DHCP server can stop clients reaching the network.',
  productionWarning: 'Make sure no other DHCP server (a router or firewall, say) is serving the same subnet before activating the scope.',
  sceneSlug: 'guide-dns-dhcp',
  variables: [
    { key: 'domainName', label: 'AD domain', default: 'corp.contoso.example', pattern: '^[A-Za-z0-9.-]{3,253}$' },
    { key: 'dnsServer', label: 'DNS server (domain controller) IP', default: '192.0.2.10', pattern: '^(\\d{1,3}\\.){3}\\d{1,3}$' },
    { key: 'dhcpServer', label: 'DHCP server FQDN', default: 'DHCP01.corp.contoso.example', pattern: '^[A-Za-z0-9.-]{3,253}$' },
    { key: 'dhcpIp', label: 'DHCP server IP', default: '192.0.2.11', pattern: '^(\\d{1,3}\\.){3}\\d{1,3}$' },
    { key: 'subnet', label: 'Subnet (network ID / prefix)', default: '192.0.2.0/24', pattern: '^(\\d{1,3}\\.){3}\\d{1,3}/\\d{1,2}$' },
    { key: 'scopeId', label: 'Scope ID (network address)', default: '192.0.2.0', pattern: '^(\\d{1,3}\\.){3}\\d{1,3}$' },
    { key: 'rangeStart', label: 'First address to hand out', default: '192.0.2.100', pattern: '^(\\d{1,3}\\.){3}\\d{1,3}$' },
    { key: 'rangeEnd', label: 'Last address to hand out', default: '192.0.2.200', pattern: '^(\\d{1,3}\\.){3}\\d{1,3}$' },
    { key: 'gateway', label: 'Default gateway', default: '192.0.2.1', pattern: '^(\\d{1,3}\\.){3}\\d{1,3}$' },
    { key: 'forwarders', label: 'DNS forwarders (comma separated, quoted)', default: '"198.51.100.53","203.0.113.53"', pattern: '^[0-9.",\\s]{7,80}$' },
  ],
  steps: [
    {
      key: 'reverse',
      title: 'Add a reverse lookup zone',
      diagramFocus: ['dns'],
      why: 'Reverse lookups turn addresses back into names, which tools and logs rely on. Replicating it to the forest keeps every DC’s DNS in step.',
      powershell: 'Add-DnsServerPrimaryZone -NetworkID "{{subnet}}" -ReplicationScope "Forest"',
      verify: { shell: 'powershell', code: 'Get-DnsServerZone | Where-Object IsReverseLookupZone | Format-Table ZoneName, IsDsIntegrated', expected: 'The reverse zone for {{subnet}} is listed and AD-integrated.' },
      rollback: 'Remove-DnsServerZone with the reverse zone’s name.',
      sources: [S.zones],
    },
    {
      key: 'forwarders',
      title: 'Set DNS forwarders',
      diagramFocus: ['dns', 'internet'],
      why: 'Forwarders send lookups for names outside your domain to resolvers you choose, rather than to the root servers.',
      powershell: '$Forwarders = {{forwarders}}\nSet-DnsServerForwarder -IPAddress $Forwarders',
      verify: { shell: 'powershell', code: 'Get-DnsServerForwarder\nResolve-DnsName learn.microsoft.com -Server {{dnsServer}}', expected: 'Your forwarders are listed, and the public name resolves.' },
      rollback: 'Set the previous forwarders again, or remove them with Remove-DnsServerForwarder.',
      sources: [S.dns],
    },
    {
      key: 'install-dhcp',
      title: 'Install DHCP and authorise it in Active Directory',
      diagramFocus: ['dhcp', 'ad'],
      why: 'In a domain, a DHCP server only hands out addresses once it’s authorised in AD, which stops rogue Windows DHCP servers.',
      powershell: 'Install-WindowsFeature DHCP -IncludeManagementTools\nnetsh dhcp add securitygroups\nRestart-Service dhcpserver\nAdd-DhcpServerInDC -DnsName {{dhcpServer}} -IPAddress {{dhcpIp}}\nSet-ItemProperty -Path registry::HKEY_LOCAL_MACHINE\\SOFTWARE\\Microsoft\\ServerManager\\Roles\\12 -Name ConfigurationState -Value 2',
      watchOut: 'The last line only tells Server Manager that post-install configuration is done.',
      verify: { shell: 'powershell', code: 'Get-DhcpServerInDC', expected: '{{dhcpIp}}  {{dhcpServer}}' },
      rollback: 'Remove-DhcpServerInDC -DnsName {{dhcpServer}} -IPAddress {{dhcpIp}}, then Uninstall-WindowsFeature DHCP.',
      sources: [S.dhcp, S.dhcpPs],
    },
    {
      key: 'scope',
      title: 'Create the scope and exclude static addresses',
      diagramFocus: ['dhcp'],
      why: 'The scope is the pool of addresses. Exclusions stop DHCP handing out an address a server or printer already uses.',
      powershell: 'Add-DhcpServerv4Scope -Name "{{subnet}}" -StartRange {{rangeStart}} -EndRange {{rangeEnd}} -SubnetMask 255.255.255.0 -State InActive',
      watchOut: 'The scope is created inactive so nothing is handed out until the options are set. Adjust -SubnetMask if your subnet isn’t a /24. If your range overlaps static addresses, exclude them with Add-DhcpServerv4ExclusionRange.',
      verify: { shell: 'powershell', code: 'Get-DhcpServerv4Scope | Format-Table ScopeId, StartRange, EndRange, State', expected: '{{scopeId}}  {{rangeStart}}  {{rangeEnd}}  InActive' },
      rollback: 'Remove-DhcpServerv4Scope -ScopeId {{scopeId}}',
      sources: [S.dhcp, S.dhcpPs],
    },
    {
      key: 'options',
      title: 'Set the router, DNS and domain options, then activate',
      diagramFocus: ['dhcp', 'clients'],
      why: 'Clients need a default gateway, DNS servers and a DNS suffix as well as an address, or they can’t reach anything by name.',
      powershell: 'Set-DhcpServerv4OptionValue -ScopeId {{scopeId}} -OptionID 3 -Value {{gateway}}\nSet-DhcpServerv4OptionValue -DnsDomain {{domainName}} -DnsServer {{dnsServer}}\nSet-DhcpServerv4Scope -ScopeId {{scopeId}} -State Active',
      verify: { shell: 'powershell', code: 'Get-DhcpServerv4OptionValue -ScopeId {{scopeId}} -All | Format-Table OptionId, Value', expected: 'Option 3 is {{gateway}}, option 6 is {{dnsServer}}, option 15 is {{domainName}}.' },
      rollback: 'Set-DhcpServerv4Scope -ScopeId {{scopeId}} -State InActive',
      sources: [S.dhcpPs, S.dhcp],
    },
    {
      key: 'client',
      title: 'Check a client gets a lease and resolves names',
      diagramFocus: ['clients', 'dhcp', 'dns'],
      why: 'A real lease proves the scope, options and DNS work together.',
      powershell: 'ipconfig /release\nipconfig /renew\nipconfig /all\nResolve-DnsName {{domainName}}',
      verify: { expected: 'The client gets an address between {{rangeStart}} and {{rangeEnd}}, gateway {{gateway}}, DNS {{dnsServer}}, suffix {{domainName}}, and the domain resolves.' },
      rollback: 'Nothing to undo.',
      sources: [S.dhcp],
    },
  ],
  goodLooksLike: [
    { item: 'One authorised DHCP server per subnet (or a deliberate failover pair), and no rogue DHCP on routers.' },
    { item: 'Static addresses excluded, and important devices on reservations.' },
    { item: 'Forward and reverse zones AD-integrated, with forwarders you chose.' },
    { item: 'Clients get gateway, DNS servers and DNS suffix from DHCP.' },
  ],
  teardown: 'For a lab: deactivate and remove the scope, unauthorise the server (Remove-DhcpServerInDC), uninstall the DHCP role, and remove the reverse zone and forwarders if you added them only for testing.',
  related: {
    tools: ['cidr-subnet-planner', 'dns-record-generator', 'reverse-dns-checker'],
    walkthroughs: ['dhcp-dora', 'dns-resolution'],
    articles: ['dns-records-explained', 'subnet-planning-azure-aws-guide'],
    cheatSheets: ['dns-record-types', 'subnetting-cidr'],
    guides: ['active-directory-new-forest', 'dfs-namespaces'],
  },
  nextSteps: [
    { label: 'How DHCP works (walkthrough)', href: '/walkthroughs/dhcp-dora' },
    { label: 'DFS namespaces', href: '/guides/dfs-namespaces' },
  ],
  faqs: [
    { question: 'How do I authorise a DHCP server in Active Directory?', answer: 'Run Add-DhcpServerInDC -DnsName with the server’s FQDN and -IPAddress with its address, as a domain or enterprise admin. Check with Get-DhcpServerInDC.' },
    { question: 'How do I create a DHCP scope with PowerShell?', answer: 'Use Add-DhcpServerv4Scope with -Name, -StartRange, -EndRange and -SubnetMask, then set options with Set-DhcpServerv4OptionValue and activate it.' },
    { question: 'Which DHCP options do clients need?', answer: 'At least the router (option 3), DNS servers (option 6) and the DNS domain name (option 15).' },
    { question: 'How do I add a reverse lookup zone?', answer: 'Run Add-DnsServerPrimaryZone -NetworkID with your subnet, for example "10.1.0.0/24", and -ReplicationScope "Forest" for an AD-integrated zone.' },
    { question: 'How do I set DNS forwarders on Windows Server?', answer: 'Run Set-DnsServerForwarder -IPAddress with the resolvers you want to use, then check with Get-DnsServerForwarder.' },
    { question: 'How do I back up the DHCP database or move DHCP to a new server?', answer: 'Back it up with Backup-DhcpServer -Path and a folder you choose. To move DHCP, run Export-DhcpServer -File with -Leases on the old server, then Import-DhcpServer on the new one with the same -File, -Leases and a -BackupPath (where the new server backs up its own database before importing). Authorise the new server with Add-DhcpServerInDC before you retire the old one.' },
  ],
  status: 'published',
  reviewNotes: 'Written 11 Dec 2026 from Microsoft Learn: DNS quickstart (role, forwarders), DNS zone management (reverse zone), DHCP quickstart (install, authorise, scope, option 6, reservations, exclusions) and Deploy DHCP using PowerShell (security groups, restart, ConfigurationState, -State Active, option 3, -DnsDomain/-DnsServer). Creating the scope inactive and activating after the options (Set-DhcpServerv4Scope -State) is a safety choice of ours. Option 15 = DNS domain name is standard DHCP; Get-DhcpServerv4OptionValue output names should be glanced at.',
}
