/**
 * G2: Global Secure Access, Private Access basics (deploy). Sources checked 11 Dec 2026 against Microsoft Learn:
 * Configure private network connectors (Windows Server 2016 or later; .NET 4.7.2+; connector 1.5.3417.0 minimum;
 * TLS 1.2 enabled first; outbound 443 and 80 to the listed URLs; no inline TLS inspection; Application Administrator;
 * Global Secure Access → Connect → Connectors → Download connector service; New connector group; more than one server
 * for high availability; active green label and the two connector services), Configure Quick Access (Global Secure
 * Access Administrator and Application Administrator; Applications → Quick access; connector group; application
 * segments by IP, FQDN with wildcards or range, with ports; optional private DNS suffix; direct user or group
 * assignment, no nested groups; a transition step towards per-app access; up to 500 segments), Manage the Private
 * Access traffic forwarding profile (Connect → Traffic forwarding; Assignments; licensing Microsoft Entra Private
 * Access or Microsoft Entra Suite), and Install the Global Secure Access client for Windows (64-bit Windows 10 LTSC
 * 2021+, Windows 11; Entra joined, hybrid joined or registered; Connect → Client download; /quiet or Intune; tray
 * shows Connected; DNS over HTTPS must be off in browsers for FQDN acquisition).
 */
import type { GuideSeed } from '.'

const GSA = 'https://learn.microsoft.com/en-us/entra/global-secure-access'
const S = {
  connectors: { title: 'Configure private network connectors for Private Access', url: `${GSA}/how-to-configure-connectors` },
  quick: { title: 'Configure Quick Access for Global Secure Access', url: `${GSA}/how-to-configure-quick-access` },
  profile: { title: 'Manage the Private Access traffic forwarding profile', url: `${GSA}/how-to-manage-private-access-profile` },
  client: { title: 'Install the Global Secure Access client for Windows', url: `${GSA}/how-to-install-windows-client` },
}

export const entraGlobalSecureAccessPrivateAccess: GuideSeed = {
  slug: 'entra-global-secure-access-private-access',
  title: 'Global Secure Access: Private Access basics',
  summary: 'Give a pilot group VPN-free access to internal apps with Microsoft Entra Private Access: install private network connectors on two servers, publish internal ranges and names through Quick Access, assign the pilot group, turn on the Private Access traffic forwarding profile for them, and deploy the Global Secure Access client to their Windows devices.',
  outcome: 'By the end pilot users reach internal apps from anywhere through the Global Secure Access client, without a VPN, and only the apps you published are reachable.',
  inShort: 'To set up Microsoft Entra Private Access, install the private network connector on two Windows servers that can reach your internal apps (TLS 1.2 on, outbound 443 allowed), and put them in a connector group. In Global Secure Access → Applications → Quick access, add the internal FQDNs or IP ranges and ports, assign your pilot group directly, then enable the Private Access traffic forwarding profile for them. Install the Global Secure Access client on their Windows devices; the tray icon shows Connected when it works.',
  keyPoints: [
    { point: 'Connectors only make outbound connections, so no inbound firewall ports open.' },
    { point: 'Use at least two connector servers for high availability.' },
    { point: 'Quick Access is a stepping stone: Microsoft recommends moving to per-app access once the VPN is gone.' },
    { point: 'Assign users or groups directly; nested groups aren’t supported.' },
    { point: 'Turn off DNS over HTTPS in browsers, or FQDN-based apps aren’t captured.' },
  ],
  guideType: 'deploy',
  category: 'identity',
  vendors: ['microsoft'],
  product: 'Microsoft Entra Private Access',
  difficulty: 'intermediate',
  timeMinutes: 120,
  costNote: 'Needs Microsoft Entra Private Access or Microsoft Entra Suite licences, plus Windows Server for the connectors',
  costGbp: null,
  freeToTry: false,
  worksWith: 'Microsoft Entra admin center, private network connector 1.5.3417.0 or later, Windows 10 LTSC 2021+ and Windows 11 clients (December 2026)',
  licences: 'Microsoft Entra Private Access or Microsoft Entra Suite for users; Microsoft Entra ID P1 or P2 to manage connector groups.',
  roles: [{ role: 'Global Secure Access Administrator (profiles, client download)' }, { role: 'Application Administrator (connectors and Quick Access)' }],
  prerequisites: [
    { item: 'Two Windows Server 2016 or later machines ({{connector1}}, {{connector2}}) that can reach the internal apps, with .NET 4.7.2 or later.' },
    { item: 'Outbound 443 (and 80 for certificate revocation checks) from the connectors to the Microsoft URLs in the connector article, with no TLS inspection on that traffic.' },
    { item: 'A pilot group ({{pilotGroup}}) with Entra joined, hybrid joined or registered Windows devices.' },
    { item: 'A list of the internal names, ranges and ports to publish (for example {{appFqdn}} on {{appPorts}}).' },
  ],
  blastRadius: 'Only {{pilotGroup}} and their devices with the client installed. Other users keep using your existing VPN.',
  productionWarning: 'Quick Access can publish whole ranges. Publish only what the pilot needs, and keep the VPN running until the pilot is signed off.',
  sceneSlug: 'guide-gsa-private-access',
  variables: [
    { key: 'connector1', label: 'First connector server', default: 'GSACON01', pattern: '^[A-Za-z0-9-]{1,15}$' },
    { key: 'connector2', label: 'Second connector server', default: 'GSACON02', pattern: '^[A-Za-z0-9-]{1,15}$' },
    { key: 'connectorGroup', label: 'Connector group', default: 'Head office', pattern: '^[A-Za-z0-9 ._-]{2,64}$' },
    { key: 'appFqdn', label: 'Internal names to publish', default: '*.contoso.example', pattern: '^[*a-z0-9.-]+$' },
    { key: 'appPorts', label: 'Ports', default: '443, 3389', pattern: '^[0-9, -]{1,100}$' },
    { key: 'pilotGroup', label: 'Pilot group', default: 'Private Access pilot', pattern: '^[A-Za-z0-9 ._()-]{3,64}$' },
  ],
  steps: [
    {
      key: 'prepare',
      title: 'Prepare the connector servers',
      diagramFocus: ['connector'],
      why: 'The connector only installs on a server with TLS 1.2 enabled and the right outbound access.',
      portal: {
        breadcrumb: [{ item: '{{connector1}} and {{connector2}}' }],
        settings: [
          { setting: 'TLS 1.2', value: 'Enabled for client and server, with SchUseStrongCrypto set, as in Microsoft’s connector article; then restart' },
          { setting: 'Outbound', value: '443 to *.msappproxy.net and *.servicebus.windows.net, plus the registration URLs; 80 for certificate revocation' },
          { setting: 'TLS inspection', value: 'Exclude the connector traffic' },
        ],
      },
      verify: { expected: 'Both servers can reach the listed URLs on 443 without a certificate warning.' },
      rollback: 'Nothing to undo.',
      sources: [S.connectors],
    },
    {
      key: 'connectors',
      title: 'Install the connectors and create a connector group',
      diagramFocus: ['connector', 'gsa'],
      why: 'Connectors carry traffic from Microsoft’s edge to your apps; two of them in one group keep access up if one fails.',
      portal: {
        breadcrumb: [{ item: 'Microsoft Entra admin center' }, { item: 'Global Secure Access' }, { item: 'Connect' }, { item: 'Connectors' }],
        settings: [
          { setting: 'Download connector service', value: 'Accept terms & Download, then run the installer on each server and sign in as an Application Administrator' },
          { setting: 'New connector group', value: '{{connectorGroup}} with {{connector1}} and {{connector2}}' },
        ],
      },
      verify: { expected: 'Both connectors show an active green label in Connectors, and the Microsoft Entra private network connector and updater services are Running on each server.' },
      rollback: 'Uninstall the connector from the server; delete the connector group once it’s empty.',
      sources: [S.connectors],
    },
    {
      key: 'quick',
      title: 'Publish internal resources with Quick Access',
      diagramFocus: ['gsa', 'app'],
      why: 'Quick Access lists the internal names, ranges and ports that clients send through Private Access.',
      portal: {
        breadcrumb: [{ item: 'Global Secure Access' }, { item: 'Applications' }, { item: 'Quick access' }],
        settings: [
          { setting: 'Name', value: 'Quick Access' },
          { setting: 'Connector group', value: '{{connectorGroup}}' },
          { setting: 'Application segment', value: 'Fully qualified domain name {{appFqdn}}, ports {{appPorts}}, TCP' },
          { setting: 'Private DNS (optional)', value: 'Add your internal DNS suffix' },
          { setting: 'Users and groups', value: '{{pilotGroup}}, assigned directly' },
        ],
      },
      watchOut: 'Nested groups aren’t supported: members of a group inside {{pilotGroup}} won’t get access.',
      verify: { expected: 'Quick Access shows your segments and {{pilotGroup}} under Users and groups.' },
      rollback: 'Remove the segment or the group assignment.',
      sources: [S.quick],
    },
    {
      key: 'profile',
      title: 'Turn on the Private Access profile for the pilot',
      diagramFocus: ['gsa', 'users'],
      why: 'The traffic forwarding profile tells the client to send Private Access traffic to Microsoft’s edge.',
      portal: {
        breadcrumb: [{ item: 'Global Secure Access' }, { item: 'Connect' }, { item: 'Traffic forwarding' }, { item: 'Private Access profile' }],
        settings: [
          { setting: 'Status', value: 'Enabled' },
          { setting: 'Assignments', value: 'Selected users, groups, and devices: {{pilotGroup}}' },
        ],
      },
      verify: { expected: 'The Private Access profile is enabled and assigned to {{pilotGroup}}.' },
      rollback: 'Set Assignments to Assign no users or devices, or disable the profile.',
      sources: [S.profile],
    },
    {
      key: 'client',
      title: 'Deploy the client to pilot devices',
      diagramFocus: ['users', 'gsa', 'app'],
      why: 'The client captures traffic for the published names and ranges and sends it through Private Access.',
      portal: {
        breadcrumb: [{ item: 'Global Secure Access' }, { item: 'Connect' }, { item: 'Client download' }, { item: 'Download Client' }],
        settings: [
          { setting: 'Deploy', value: 'Install GlobalSecureAccessClient.exe with /quiet, or as an Intune Win32 app (install behaviour System)' },
          { setting: 'Browsers', value: 'Set “Control the mode of DNS-over-HTTPS” to Disabled for Edge and Chrome (Intune Settings catalog)' },
        ],
      },
      watchOut: 'Use the separate Arm64 installer on Windows on Arm devices.',
      verify: { expected: 'The tray icon shows Global Secure Access - Connected, and a pilot user off the corporate network can open {{appFqdn}} with the VPN disconnected.' },
      rollback: 'Uninstall the client (“GlobalSecureAccessClient.exe” /uninstall /quiet /norestart).',
      sources: [S.client],
    },
  ],
  teardown: 'Unassign or disable the Private Access profile, remove the Quick Access segments, uninstall the client and connectors, and remove the licences.',
  related: {
    tools: ['conditional-access-planner', 'port-lookup', 'entra-role-finder'],
    walkthroughs: ['vpn-vs-ztna'],
    articles: ['identity-architecture-oidc-saml-zero-trust'],
    guides: ['conditional-access-baseline', 'entra-mfa-passkey-rollout'],
  },
  nextSteps: [
    { label: 'VPN vs zero trust network access (walkthrough)', href: '/walkthroughs/vpn-vs-ztna' },
    { label: 'Conditional Access baseline', href: '/guides/conditional-access-baseline' },
  ],
  faqs: [
    { question: 'Do private network connectors need inbound firewall ports?', answer: 'No. They make outbound connections on 443 (and 80 for certificate revocation checks) to Microsoft’s services.' },
    { question: 'What is Quick Access in Microsoft Entra Private Access?', answer: 'A single app that lists the internal names, IP ranges and ports to route through Private Access. Microsoft describes it as a transition step towards per-app access.' },
    { question: 'Which devices does the Global Secure Access client support on Windows?', answer: '64-bit Windows 10 (LTSC 2021 or newer) and Windows 11, including Arm64 with its own installer, on Entra joined, hybrid joined or registered devices.' },
    { question: 'Why can’t users reach apps by name?', answer: 'Browser DNS over HTTPS stops the client capturing FQDN-based traffic. Disable it in Edge and Chrome, and check users are assigned directly rather than through nested groups.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 11 Dec 2026 from Microsoft Learn: connectors, Quick Access, the Private Access traffic forwarding profile and the Windows client. Learn doesn’t name the profile’s on/off control exactly, so the guide says “Status: Enabled” (the Basics tab lists status). Global Secure Access changes quickly: 90-day review.',
}
