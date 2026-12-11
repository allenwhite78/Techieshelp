/**
 * G2: Exchange hybrid with Exchange Online (integrate). Sources checked 11 Dec 2026 against Microsoft Learn: Exchange
 * Server 2019 and 2016 end of support (support ended 14 October 2025; move to Microsoft 365 or Exchange Server SE),
 * Hybrid deployment prerequisites (latest CU/update; Entra Connect or Cloud Sync; domains registered in Microsoft 365;
 * Autodiscover for each SMTP domain pointing on-premises; a public CA certificate, not self-signed, with the EWS
 * external URL and Autodiscover names in the SAN, the same CA and subject for mail flow certificates; TCP 25 and 443
 * between Exchange Online and on-premises; outbound 80 to ctldl.windowsupdate.com), Create a hybrid deployment with
 * the Hybrid Configuration wizard (download from aka.ms/hybridwizard in a ClickOnce browser; run the Remote
 * Connectivity Analyzer first; Global Administrator sign-in; Full Hybrid Configuration; Use Exchange Classic Hybrid
 * Topology; Transport Certificate; Organization FQDN; Update), Hybrid Configuration wizard (what it configures; inbound
 * mail flow is controlled by MX, not the wizard; reruns enable all features; Set-HybridConfiguration; dedicated Exchange
 * hybrid application), and Move mailboxes in hybrid (Remote move migration; MRSProxy and a migration endpoint; licence
 * within 30 days of the move; remove completed batches).
 */
import type { GuideSeed } from '.'

const HY = 'https://learn.microsoft.com/en-us/exchange/hybrid-deployment'
const S = {
  eos: { title: 'Exchange Server 2019 and 2016 end of support', url: 'https://learn.microsoft.com/en-us/troubleshoot/exchange/administration/exchange-2019-2016-end-of-support' },
  prereqs: { title: 'Hybrid deployment prerequisites', url: 'https://learn.microsoft.com/en-us/exchange/hybrid-deployment-prerequisites' },
  deploy: { title: 'Create a hybrid deployment with the Hybrid Configuration wizard', url: `${HY}/deploy-hybrid` },
  hcw: { title: 'Hybrid Configuration wizard', url: 'https://learn.microsoft.com/en-us/exchange/hybrid-configuration-wizard' },
  app: { title: 'Deploy dedicated Exchange hybrid app', url: `${HY}/deploy-dedicated-hybrid-app` },
  move: { title: 'Move mailboxes between on-premises and Exchange Online organizations in hybrid deployments', url: `${HY}/move-mailboxes` },
  getHybrid: { title: 'Get-HybridConfiguration', url: 'https://learn.microsoft.com/en-us/powershell/module/exchangepowershell/get-hybridconfiguration' },
}

export const exchangeHybrid: GuideSeed = {
  slug: 'exchange-hybrid',
  title: 'Exchange hybrid with Exchange Online',
  summary: 'Connect a supported on-premises Exchange organisation to Exchange Online with the Hybrid Configuration wizard: check the prerequisites (a supported, patched Exchange version, directory sync, a public certificate, Autodiscover and ports 25 and 443), test with the Remote Connectivity Analyzer, run a Full Hybrid Configuration with the Classic topology, check the result on both sides, and prove it by moving one test mailbox. MX stays where it is until you choose to move it.',
  outcome: 'By the end on-premises Exchange and Exchange Online share free/busy, mail flows securely between them, and a test mailbox has moved to Exchange Online with a remote move.',
  inShort: 'To set up Exchange hybrid, start from a supported, fully patched Exchange Server (Exchange 2016 and 2019 left support on 14 October 2025, so that means Exchange Server SE) with Entra Connect or Cloud Sync running. Install a public CA certificate covering Autodiscover and the EWS URL, point Autodiscover at on-premises, and allow TCP 25 and 443 from Exchange Online. Run the Remote Connectivity Analyzer, then download the Hybrid Configuration wizard from aka.ms/hybridwizard, choose Full Hybrid Configuration and the Classic Hybrid Topology, select the transport certificate and your external FQDN, and select Update. Prove it with a remote move of one test mailbox.',
  keyPoints: [
    { point: 'Exchange 2016 and 2019 left support on 14 October 2025: use a supported, fully patched Exchange Server SE.' },
    { point: 'The hybrid certificate must come from a public CA and cover Autodiscover and the EWS external URL.' },
    { point: 'Run the Remote Connectivity Analyzer before the wizard, as Microsoft strongly recommends.' },
    { point: 'The wizard doesn’t move MX: inbound mail keeps arriving wherever your MX record points.' },
    { point: 'Rerunning the wizard re-enables every hybrid feature; change individual features with Set-HybridConfiguration.' },
  ],
  guideType: 'integrate',
  category: 'email',
  vendors: ['microsoft'],
  product: 'Exchange Server and Exchange Online',
  difficulty: 'advanced',
  timeMinutes: 180,
  costNote: 'Needs Exchange Online licences for moved mailboxes, Exchange Server SE licences for on-premises, and a public TLS certificate',
  costGbp: null,
  freeToTry: false,
  worksWith: 'Exchange Server SE with Exchange Online in Microsoft 365 (December 2026)',
  licences: 'A Microsoft 365 plan that supports hybrid (Business Basic or Standard, Enterprise and others, not Microsoft 365 Apps for business), Exchange Online licences for moved mailboxes, and Exchange Server SE licences.',
  roles: [{ role: 'Global Administrator in Microsoft 365 for the first wizard run' }, { role: 'An on-premises account with Exchange Organization Management rights' }],
  prerequisites: [
    { item: 'Exchange Server SE on the latest cumulative and security updates, with at least one Mailbox server ({{exchangeServer}}).' },
    { item: 'Entra Connect or Entra Cloud Sync synchronising your users, with {{domain}} added to Microsoft 365.' },
    { item: 'A certificate from a public CA, with {{externalFqdn}} and autodiscover.{{domain}} in the SAN, installed on {{exchangeServer}}.' },
    { item: 'Public DNS: Autodiscover for {{domain}} pointing at on-premises Exchange; TCP 25 and 443 from Exchange Online to {{externalFqdn}}.' },
    { item: 'A test mailbox ({{testMailbox}}) you can move.' },
  ],
  blastRadius: 'The whole Exchange organisation: the wizard changes connectors, accepted domains, OAuth and organisation relationships on both sides. Mail routing for existing mailboxes doesn’t change until you move MX or mailboxes.',
  productionWarning: 'Run the wizard in a change window, after the Remote Connectivity Analyzer passes. Don’t change MX as part of this guide; plan that separately once most mailboxes have moved.',
  sceneSlug: 'guide-exchange-hybrid',
  variables: [
    { key: 'domain', label: 'Email domain', default: 'contoso.example', pattern: '^[a-z0-9-]+(\\.[a-z0-9-]+)+$' },
    { key: 'externalFqdn', label: 'External Exchange name', default: 'mail.contoso.example', pattern: '^[a-z0-9-]+(\\.[a-z0-9-]+)+$' },
    { key: 'exchangeServer', label: 'Hybrid Mailbox server', default: 'EXCH01', pattern: '^[A-Za-z0-9-]{1,15}$' },
    { key: 'testMailbox', label: 'Test mailbox', default: 'hybrid.test@contoso.example', pattern: '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$' },
  ],
  steps: [
    {
      key: 'prereqs',
      title: 'On-premises: confirm the prerequisites',
      diagramFocus: ['exchange', 'sync'],
      why: 'Most hybrid failures come from an unsupported build, the wrong certificate or Autodiscover pointing the wrong way, not from the wizard itself.',
      portal: {
        breadcrumb: [{ item: 'Exchange admin center (on-premises)' }, { item: 'Servers' }],
        settings: [
          { setting: 'Exchange version', value: 'Exchange Server SE, latest cumulative and security updates' },
          { setting: 'Certificate', value: 'Public CA, not self-signed; SAN includes {{externalFqdn}} and autodiscover.{{domain}}; assigned to IIS and SMTP' },
          { setting: 'Public DNS', value: 'autodiscover.{{domain}} → on-premises Exchange' },
          { setting: 'Firewall', value: 'TCP 25 and 443 from Exchange Online to {{externalFqdn}}; outbound 80 to ctldl.windowsupdate.com' },
          { setting: 'Directory sync', value: 'Entra Connect or Cloud Sync healthy, users visible in Microsoft 365' },
        ],
      },
      verify: { shell: 'powershell', code: 'Get-ExchangeServer | Format-Table Name, AdminDisplayVersion\nGet-ExchangeCertificate | Format-List Subject, CertificateDomains, Services, NotAfter', expected: 'Every server shows the current build, and the certificate lists {{externalFqdn}} and autodiscover.{{domain}}, with IIS and SMTP services and a future expiry.' },
      rollback: 'Nothing to undo.',
      sources: [S.eos, S.prereqs],
    },
    {
      key: 'rca',
      title: 'Test from outside with the Remote Connectivity Analyzer',
      diagramFocus: ['exo', 'exchange'],
      why: 'It tests Autodiscover and EWS from the internet the way Exchange Online will; Microsoft strongly recommends it before the wizard.',
      portal: {
        breadcrumb: [{ item: 'testconnectivity.microsoft.com' }, { item: 'Exchange Server' }],
        settings: [{ setting: 'Tests', value: 'The Exchange Server tests that cover Autodiscover and Exchange Web Services, using {{testMailbox}}' }],
      },
      verify: { expected: 'The tests pass, or warnings are understood and fixed.' },
      rollback: 'Nothing to undo.',
      sources: [S.deploy],
    },
    {
      key: 'hcw',
      title: 'Both sides: run the Hybrid Configuration wizard',
      diagramFocus: ['exchange', 'exo'],
      why: 'The wizard creates the connectors, OAuth and organisation relationships on both sides, plus the HybridConfiguration object that records them.',
      portal: {
        breadcrumb: [{ item: 'aka.ms/hybridwizard (in Microsoft Edge)' }, { item: 'Install' }, { item: 'Run' }],
        settings: [
          { setting: 'On-premises Exchange Server organization', value: 'Detect the optimal Exchange server (or specify {{exchangeServer}}); Office 365 Worldwide' },
          { setting: 'Credentials', value: 'On-premises admin account; Sign in to Microsoft 365 as a Global Administrator' },
          { setting: 'Hybrid Features', value: 'Full Hybrid Configuration' },
          { setting: 'Hybrid Topology', value: 'Use Exchange Classic Hybrid Topology' },
          { setting: 'Transport Certificate', value: 'The public certificate on {{exchangeServer}}' },
          { setting: 'Organization FQDN', value: '{{externalFqdn}}' },
          { setting: 'Update', value: 'Select Update' },
        ],
      },
      watchOut: 'Rerunning the wizard re-enables every hybrid feature. Change individual features with Set-HybridConfiguration in the Exchange Management Shell.',
      verify: { shell: 'powershell', code: 'Get-HybridConfiguration | Format-List Domains, Features, OnPremisesSmartHost', expected: '{{domain}} is listed, with the hybrid features enabled and {{externalFqdn}} as the on-premises smart host.' },
      rollback: 'Rerun the wizard to change settings, or use Set-HybridConfiguration to turn individual features off.',
      sources: [S.deploy, S.hcw, S.getHybrid],
    },
    {
      key: 'app',
      title: 'Exchange Online: check the dedicated hybrid application',
      diagramFocus: ['exo'],
      why: 'Free/busy, MailTips and photos now use a dedicated Exchange hybrid app in Entra ID rather than a shared one; Exchange Server SE supports it.',
      portal: {
        breadcrumb: [{ item: 'Microsoft Entra admin center' }, { item: 'Enterprise apps' }],
        settings: [{ setting: 'Check', value: 'The dedicated Exchange hybrid application the wizard created; follow Microsoft’s article to finish enabling it on your build' }],
      },
      verify: { expected: 'A free/busy lookup from an Exchange Online mailbox to an on-premises mailbox shows real availability.' },
      rollback: 'Follow Microsoft’s dedicated hybrid app article to switch back.',
      sources: [S.app],
    },
    {
      key: 'move',
      title: 'Prove it: move one test mailbox',
      diagramFocus: ['exchange', 'exo'],
      why: 'A successful remote move shows the migration endpoint, mail flow and Autodiscover all work end to end.',
      portal: {
        breadcrumb: [{ item: 'Exchange admin center (Exchange Online)' }, { item: 'Migration' }, { item: 'Add migration batch' }],
        settings: [
          { setting: 'Migration path', value: 'Migration to Exchange Online' },
          { setting: 'Migration type', value: 'Remote move migration' },
          { setting: 'Users', value: '{{testMailbox}} only' },
        ],
      },
      watchOut: 'Assign the Exchange Online licence after the move completes (you have 30 days). Remove completed batches afterwards so later moves don’t trip over them.',
      verify: { expected: 'The batch completes, {{testMailbox}} opens in Outlook and Outlook on the web, and mail to it from inside and outside arrives.' },
      rollback: 'Move the mailbox back with a remote move from Exchange Online to on-premises.',
      sources: [S.move],
    },
  ],
  related: {
    tools: ['email-header-analyzer', 'mail-flow-troubleshooter', 'dns-record-generator'],
    walkthroughs: ['kerberos-authentication'],
    articles: ['spf-dkim-dmarc-setup-guide', 'email-not-delivered-ndr-spf-dmarc-troubleshooting'],
    guides: ['entra-connect-cloud-sync', 'exchange-online-spf-dkim-dmarc'],
  },
  nextSteps: [
    { label: 'Microsoft Entra Cloud Sync', href: '/guides/entra-connect-cloud-sync' },
  ],
  faqs: [
    { question: 'Which Exchange versions can I use for hybrid now?', answer: 'Exchange 2016 and 2019 left support on 14 October 2025, so a supported hybrid uses Exchange Server SE on the latest updates.' },
    { question: 'Does the Hybrid Configuration wizard change my MX record?', answer: 'No. Inbound mail flow is controlled by your MX record, not the wizard.' },
    { question: 'Can I use a self-signed certificate for Exchange hybrid?', answer: 'No. Microsoft requires a certificate from a trusted public CA, with the EWS external URL and Autodiscover names in the SAN.' },
    { question: 'Where do I download the Hybrid Configuration wizard?', answer: 'From aka.ms/hybridwizard, in a browser that supports ClickOnce such as Microsoft Edge.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 11 Dec 2026 from Microsoft Learn: end of support for Exchange 2016/2019, hybrid prerequisites, deploy-hybrid (wizard pages), the HCW overview, the dedicated hybrid app and move-mailboxes. Learn’s prerequisites table predates Exchange SE and the deploy page still names 2016 CU8 as a run location; this guide follows the end-of-support article instead. The dedicated-app step stays high level because enabling it varies by build. Modern hybrid (Hybrid Agent) isn’t covered.',
}
