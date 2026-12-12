/**
 * Deadline guide D3 (content plan 12 Dec 2026): Exchange Online, move printers and apps off SMTP AUTH Basic authentication (migrate).
 * Sources checked 12 Dec 2026:
 * - Exchange Team blog, Updated Exchange Online SMTP AUTH Basic Authentication Deprecation Timeline (27 Jan 2026), and Message Center
 *   MC786329 (updated 27 Jan 2026):
 *   - no change until December 2026;
 *   - at the end of December 2026, disabled by default for existing tenants, and admins can still enable it;
 *   - unavailable by default for tenants created after December 2026;
 *   - the final removal date will be announced in the second half of 2027.
 *   Microsoft hasn't published which switch re-enables it after the change, so the guide doesn't name one.
 * - Original announcement (15 Apr 2024): once Basic auth is refused, clients get "550 5.7.30 Basic authentication is not supported for
 *   Client Submission".
 * - SMTP AUTH Clients report (Reports → Mail flow, new EAC; up to 90 days; Authentication Protocol column, Basic Auth = TlsAuthLogin;
 *   Export to CSV).
 * - Enable or disable SMTP AUTH (16 Sep 2026): Get/Set-TransportConfig -SmtpClientAuthenticationDisabled, and Get/Set-CASMailbox
 *   -SmtpClientAuthenticationDisabled ($false, $true or $null, where $null follows the organisation). A mailbox setting overrides the
 *   tenant. Security defaults turn SMTP AUTH off.
 * - Set up a multifunction device or application to send email (16 Sep 2026):
 *   - SMTP AUTH: smtp.office365.com, port 587, 10,000 recipients a day.
 *   - SMTP relay: the MX endpoint on port 25, through an inbound connector identified by certificate (recommended) or a static public IP,
 *     not from third-party hosted services such as Azure. Connector steps are in the EAC.
 *   - Direct Send: Microsoft 365 recipients only.
 *   - Alternatives: HVE for internal recipients, Azure Communication Services for external ones.
 * - Manage High Volume Email (5 Dec 2026): smtp.hve.mx.microsoft:587, internal recipients only, a billing policy is required, and HVE
 *   accounts can authenticate even when SMTP AUTH is off in TransportConfig. New-MailUser -HVEAccount, with the password read at a prompt.
 * - Authenticate an IMAP, POP or SMTP connection using OAuth: SMTP.SendAsApp (Office 365 Exchange Online) with admin consent;
 *   New-ServicePrincipal -AppId -ObjectId, using the Enterprise Application's object ID; Add-MailboxPermission -AccessRights FullAccess.
 * - Cmdlet references: New-ServicePrincipal (-ServiceId is deprecated; use -ObjectId) and Get-InboundConnector.
 */
import type { GuideSeed } from '.'

const LEARN = 'https://learn.microsoft.com/en-us'
const PS = (c: string) => `${LEARN}/powershell/module/exchangepowershell/${c}?view=exchange-ps`
const S = {
  timeline: { title: 'Updated Exchange Online SMTP AUTH Basic Authentication Deprecation Timeline', url: 'https://techcommunity.microsoft.com/blog/exchange/updated-exchange-online-smtp-auth-basic-authentication-deprecation-timeline/4489835' },
  announce: { title: 'Exchange Online to retire Basic auth for Client Submission (SMTP AUTH)', url: 'https://techcommunity.microsoft.com/blog/exchange/exchange-online-to-retire-basic-auth-for-client-submission-smtp/4114750' },
  report: { title: 'SMTP AUTH Clients report in the new Exchange admin center', url: `${LEARN}/exchange/monitoring/mail-flow-reports/mfr-smtp-auth-clients-report` },
  smtpAuth: { title: 'Enable or disable SMTP AUTH in Exchange Online', url: `${LEARN}/exchange/clients-and-mobile-in-exchange-online/authenticated-client-smtp-submission` },
  devices: { title: 'How to set up a multifunction device or application to send email using Microsoft 365', url: `${LEARN}/exchange/mail-flow-best-practices/how-to-set-up-a-multifunction-device-or-application-to-send-email-using-microsoft-365-or-office-365` },
  hve: { title: 'Manage High Volume Email for Microsoft 365', url: `${LEARN}/exchange/mail-flow-best-practices/high-volume-mails-m365` },
  oauth: { title: 'Authenticate an IMAP, POP or SMTP connection using OAuth', url: `${LEARN}/exchange/client-developer/legacy-protocols/how-to-authenticate-an-imap-pop-smtp-application-by-using-oauth` },
  newSp: { title: 'New-ServicePrincipal', url: PS('new-serviceprincipal') },
  getConnector: { title: 'Get-InboundConnector', url: PS('get-inboundconnector') },
  casMailbox: { title: 'Set-CASMailbox', url: PS('set-casmailbox') },
}

export const exchangeOnlineSmtpAuthBasic: GuideSeed = {
  slug: 'exchange-online-smtp-auth-basic',
  title: 'Exchange Online: move printers and apps off SMTP AUTH Basic authentication',
  summary: 'Exchange Online turns SMTP AUTH Basic authentication off by default at the end of December 2026. Find every scanner, printer and app still sending with a stored password, move each to an SMTP relay connector, High Volume Email or OAuth, then switch SMTP AUTH off wherever it’s no longer needed.',
  outcome: 'By the end nothing in your tenant sends with SMTP AUTH Basic authentication: devices relay through a connector, internal-only senders use High Volume Email, apps sign in with OAuth, and the SMTP AUTH Clients report shows Modern Auth only.',
  inShort: 'At the end of December 2026, Exchange Online disables SMTP AUTH Basic authentication by default for existing tenants. Admins can still turn it back on for now, and Microsoft will set a final removal date in 2027. Find the senders in the EAC under Reports → Mail flow → SMTP AUTH Clients, where Basic Auth shows as TlsAuthLogin. Move scanners and printers to an SMTP relay inbound connector on your MX endpoint, port 25, identified by certificate or static public IP. Use High Volume Email for internal-only senders, and OAuth (SMTP.SendAsApp) for apps that support it. Then set SmtpClientAuthenticationDisabled to $true on mailboxes that no longer need it.',
  keyPoints: [
    { point: 'End of December 2026: Basic auth for SMTP AUTH is off by default in existing tenants.' },
    { point: 'The SMTP AUTH Clients report shows exactly who still sends with Basic auth.' },
    { point: 'Scanners and printers: an SMTP relay connector needs no mailbox or password.' },
    { point: 'Apps: OAuth with SMTP.SendAsApp keeps SMTP AUTH but drops the password.' },
    { point: 'OAuth senders still use SMTP AUTH, so leave it on for their mailboxes.' },
  ],
  guideType: 'migrate',
  category: 'email',
  vendors: ['microsoft'],
  product: 'Exchange Online',
  difficulty: 'intermediate',
  timeMinutes: 90,
  costNote: 'Free for relay connectors and OAuth; High Volume Email is billed per recipient through Azure pay-as-you-go',
  costGbp: 0,
  freeToTry: false,
  worksWith: 'Exchange Online (Microsoft 365 worldwide), the new Exchange admin center and the ExchangeOnlineManagement PowerShell module (December 2026)',
  licences: 'Any Exchange Online plan. A relay connector needs no mailbox licence; HVE accounts must not have a Microsoft 365 licence and need a billing policy.',
  roles: [{ role: 'Exchange Administrator' }, { role: 'Cloud Application Administrator or Application Administrator (OAuth app registration and consent)' }, { role: 'Access to the scanners, printers and apps that send mail, and to DNS for SPF' }],
  prerequisites: [
    { item: 'The ExchangeOnlineManagement PowerShell module, connected with Connect-ExchangeOnline.' },
    { item: 'For relay: a static public IP address ({{deviceIp}}) that only your organisation uses, or a TLS certificate whose name is in an accepted domain.' },
    { item: 'A list of who owns each scanner, printer and app, so you can change its settings.' },
  ],
  blastRadius: 'Mail sent by scanners, printers, line-of-business apps and alerts. A wrong connector or SMTP AUTH setting stops those messages, not users’ normal mail in Outlook.',
  productionWarning: 'Change one sender at a time and send a test message before moving on. Don’t turn SMTP AUTH off for the whole tenant until the report shows no Basic Auth traffic for a full week, and remember OAuth apps still use SMTP AUTH.',
  sceneSlug: 'guide-smtp-auth-basic',
  variables: [
    { key: 'domain', label: 'Accepted domain', default: 'contoso.example', pattern: '^([a-z0-9-]+\\.)+[a-z]{2,}$' },
    { key: 'mxHost', label: 'Your MX endpoint', default: 'contoso-example.mail.protection.outlook.com', pattern: '^[a-z0-9.-]+\\.mail\\.protection\\.outlook\\.com$', help: 'Your domain’s MX record, ending mail.protection.outlook.com.' },
    { key: 'deviceIp', label: 'Static public IP of the sending site', default: '203.0.113.25', pattern: '^\\d{1,3}(\\.\\d{1,3}){3}$' },
    { key: 'mailbox', label: 'Mailbox a device or app sends as', default: 'scanner@contoso.example', pattern: '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$' },
    { key: 'appId', label: 'App (client) ID of the OAuth app', default: '00000000-0000-0000-0000-000000000000', pattern: '^[0-9a-fA-F-]{36}$' },
    { key: 'spObjectId', label: 'Object ID of its Enterprise Application', default: '00000000-0000-0000-0000-000000000000', pattern: '^[0-9a-fA-F-]{36}$', help: 'From Enterprise applications → Overview, not from App registrations.' },
  ],
  steps: [
    {
      key: 'find',
      title: 'Find everything still sending with Basic auth',
      diagramFocus: ['devices', 'apps', 'exo'],
      why: 'You can only move what you know about, and the report names every address that sent with a password.',
      portal: {
        breadcrumb: [{ item: 'Exchange admin center' }, { item: 'Reports' }, { item: 'Mail flow' }, { item: 'SMTP AUTH Clients' }],
        settings: [
          { setting: 'Date range', value: 'The last 90 days' },
          { setting: 'Authentication Protocol', value: 'Basic Auth (TlsAuthLogin) is what has to move; Modern Auth (XOAUTH2) is already OAuth' },
          { setting: 'Export', value: 'Download as CSV and add an owner and device for each sender' },
        ],
      },
      powershell: 'Get-TransportConfig | Format-List SmtpClientAuthenticationDisabled\nGet-CASMailbox -ResultSize unlimited | Where-Object { $_.SmtpClientAuthenticationDisabled -eq $false } | Format-Table PrimarySmtpAddress',
      verify: { expected: 'A list of every sender address using Basic Auth, with who owns it and what it is (scanner, printer, app, alert).' },
      rollback: 'Nothing to undo: this only reads.',
      sources: [S.report, S.smtpAuth],
    },
    {
      key: 'choose',
      title: 'Choose a new route for each sender',
      diagramFocus: ['relay', 'hve', 'apps'],
      why: 'There’s no single replacement: the right route depends on who the mail goes to and whether the sender can do OAuth.',
      portal: {
        settings: [
          { setting: 'Scanner or printer, any recipients, fixed public IP or certificate', value: 'SMTP relay through an inbound connector (next steps)' },
          { setting: 'Device or app sending to internal recipients only', value: 'High Volume Email (HVE)' },
          { setting: 'App that supports OAuth', value: 'Keep SMTP AUTH, switch it to OAuth (SMTP.SendAsApp)' },
          { setting: 'App sending to external recipients in volume', value: 'Azure Communication Services Email' },
          { setting: 'Internal-only, no authentication possible', value: 'Direct Send to {{mxHost}} (Microsoft 365 recipients only)' },
        ],
      },
      watchOut: 'Relay can’t be used from third-party hosted services such as apps in Azure. Direct Send rejects external recipients, and Microsoft says most organisations don’t need it.',
      verify: { expected: 'Every sender on your list has a route next to it.' },
      rollback: 'Nothing to undo.',
      sources: [S.devices, S.hve],
    },
    {
      key: 'connector',
      title: 'Create an SMTP relay connector for devices',
      diagramFocus: ['relay', 'exo'],
      why: 'A relay connector lets scanners and printers send without a mailbox or a stored password, identified by your IP address or certificate.',
      portal: {
        breadcrumb: [{ item: 'Exchange admin center' }, { item: 'Mail flow' }, { item: 'Connectors' }, { item: 'Add a connector' }],
        settings: [
          { setting: 'Connection from', value: 'Your organization’s email server (Connection to: Office 365)' },
          { setting: 'Connector name', value: 'Relay from scanners and apps; keep Turn it on selected and Retain internal Exchange email headers cleared' },
          { setting: 'Authenticating sent email', value: 'Certificate subject matching {{domain}} (recommended), or the sending server’s IP address {{deviceIp}}' },
          { setting: 'Review', value: 'Create connector' },
        ],
      },
      watchOut: 'The IP address must be static and used only by your organisation. Dynamic IPs aren’t supported.',
      verify: { shell: 'powershell', code: 'Get-InboundConnector | Format-List Name, ConnectorType, Enabled, SenderIPAddresses, TlsSenderCertificateName', expected: 'Your new connector, Enabled, with ConnectorType OnPremises and your IP address or certificate name.' },
      rollback: 'Turn the connector off or delete it in Mail flow → Connectors.',
      sources: [S.devices, S.getConnector],
    },
    {
      key: 'device',
      title: 'Point each device at the relay and fix SPF',
      diagramFocus: ['devices', 'relay'],
      why: 'The device now sends to your MX endpoint on port 25, with no sign-in. SPF must list the sending IP so receivers don’t treat it as spam.',
      portal: {
        breadcrumb: [{ item: 'The device’s email or scan-to-email settings' }],
        settings: [
          { setting: 'SMTP server', value: '{{mxHost}}' },
          { setting: 'Port', value: '25' },
          { setting: 'TLS', value: 'On (TLS 1.2 or 1.3)' },
          { setting: 'Authentication', value: 'None: remove the stored username and password' },
          { setting: 'From address', value: 'Any address in {{domain}}' },
          { setting: 'SPF record for {{domain}}', value: 'Add ip4:{{deviceIp}} to the existing record' },
        ],
      },
      watchOut: 'Don’t create a second SPF record: add the IP to the one you have. Relayed messages aren’t saved to a Sent Items folder.',
      verify: { expected: 'A test scan or email from the device reaches an internal and an external mailbox, and message trace shows it arrived through your connector.' },
      rollback: 'Put the device’s old smtp.office365.com settings back while you investigate (Basic auth still works until the end of December 2026, or while it’s re-enabled).',
      sources: [S.devices],
    },
    {
      key: 'hve',
      title: 'Create a High Volume Email account for internal-only senders',
      diagramFocus: ['hve'],
      why: 'HVE is built for internal alerts and notifications in volume, with no recipient rate limits, and keeps working when SMTP AUTH is off for the tenant.',
      powershell: '$securePassword = Read-Host "Enter password" -AsSecureString\nNew-MailUser -HVEAccount -Name "Internal alerts" -Password $securePassword -PrimarySmtpAddress "alerts@{{domain}}"',
      watchOut: 'Enter the password at the prompt and store it in your password manager. Assign a billing policy before the account can send, and don’t give it a Microsoft 365 licence. HVE delivers to internal recipients only; senders connect to smtp.hve.mx.microsoft on port 587 with TLS. Prefer OAuth for the sign-in where the sender supports it.',
      verify: { expected: 'The account appears in the Exchange admin center under Mail flow → High Volume Email with a billing policy, and a test message reaches an internal mailbox.' },
      rollback: 'Delete the HVE account in Mail flow → High Volume Email and point the sender back at its old settings.',
      sources: [S.hve],
    },
    {
      key: 'oauth',
      title: 'Switch apps to OAuth',
      diagramFocus: ['apps', 'exo'],
      why: 'An app that supports OAuth keeps sending through SMTP AUTH, but with a token instead of a stored mailbox password.',
      portal: {
        breadcrumb: [{ item: 'Microsoft Entra admin center' }, { item: 'App registrations' }, { item: 'Your app' }, { item: 'API permissions' }, { item: 'Add a permission' }],
        settings: [
          { setting: 'API', value: 'APIs my organization uses → Office 365 Exchange Online' },
          { setting: 'Permission', value: 'Application permissions → SMTP.SendAsApp' },
          { setting: 'Consent', value: 'Grant admin consent' },
        ],
      },
      powershell: '$sp = New-ServicePrincipal -AppId {{appId}} -ObjectId {{spObjectId}}\nAdd-MailboxPermission -Identity {{mailbox}} -User $sp.Identity -AccessRights FullAccess',
      watchOut: 'Use the Object ID from Enterprise applications → Overview, not the one under App registrations: the wrong one makes authentication fail. Keep the app’s secret or certificate in Key Vault or your password manager, never in the app’s config file. The app asks for tokens with the scope https://outlook.office365.com/.default.',
      verify: { expected: 'The app sends a test message, and the SMTP AUTH Clients report shows it as Modern Auth (XOAUTH2).' },
      rollback: 'Remove the mailbox permission and service principal (Remove-MailboxPermission, Remove-ServicePrincipal), and put the app’s old settings back while you investigate.',
      sources: [S.oauth, S.newSp],
    },
    {
      key: 'switch-off',
      title: 'Turn SMTP AUTH off where it’s no longer used',
      diagramFocus: ['exo'],
      why: 'A mailbox that can’t use SMTP AUTH can’t be abused to send with a stolen password.',
      powershell: 'Set-CASMailbox -Identity {{mailbox}} -SmtpClientAuthenticationDisabled $true',
      watchOut: 'Only do this for mailboxes that moved to relay or HVE. Mailboxes used by OAuth apps still send through SMTP AUTH, so leave them enabled ($false). Once the report shows no Basic Auth for a week, consider Set-TransportConfig -SmtpClientAuthenticationDisabled $true for the whole tenant, keeping per-mailbox $false for the OAuth senders.',
      verify: { shell: 'powershell', code: 'Get-CASMailbox -Identity {{mailbox}} | Format-List SmtpClientAuthenticationDisabled', expected: 'True for mailboxes that no longer send through SMTP AUTH.' },
      rollback: 'Set-CASMailbox -Identity {{mailbox}} -SmtpClientAuthenticationDisabled $null (follow the organisation setting) or $false (enable it for this mailbox).',
      sources: [S.smtpAuth, S.casMailbox, S.timeline],
    },
  ],
  finalChecks: 'Re-run the SMTP AUTH Clients report for the last 7 days: every remaining sender should show Modern Auth. Watch Message Center post MC786329 for the final removal date Microsoft will announce in 2027.',
  related: {
    tools: ['mail-flow-troubleshooter', 'email-auth-record-generator', 'email-header-analyzer'],
    walkthroughs: ['mail-flow-spf-dkim-dmarc', 'exchange-hybrid-mail-routing'],
    articles: ['email-not-delivered-ndr-spf-dmarc-troubleshooting', 'spf-dkim-dmarc-setup-guide'],
    guides: ['exchange-online-spf-dkim-dmarc', 'exchange-shared-room-mailboxes', 'exchange-hybrid'],
  },
  nextSteps: [
    { label: 'Make sure SPF, DKIM and DMARC are right', href: '/guides/exchange-online-spf-dkim-dmarc' },
    { label: 'Check a sender’s SPF record', href: '/apps/email-auth-record-generator' },
  ],
  faqs: [
    { question: 'When does SMTP AUTH Basic authentication stop working in Exchange Online?', answer: 'Microsoft disables it by default for existing tenants at the end of December 2026. Admins can still turn it back on for now; tenants created after December 2026 can’t use it by default, and Microsoft will announce a final removal date in the second half of 2027.' },
    { question: 'What error will a scanner get?', answer: 'Microsoft says clients using Basic auth for client submission once it’s refused receive “550 5.7.30 Basic authentication is not supported for Client Submission”.' },
    { question: 'How do I re-enable SMTP AUTH Basic authentication after December 2026?', answer: 'Microsoft has said admins will be able to, but hadn’t published the exact setting by 12 December 2026. Watch Message Center post MC786329; re-enabling is only a stopgap until the final removal date.' },
    { question: 'What’s the best replacement for scan-to-email?', answer: 'An SMTP relay inbound connector: the device sends to your MX endpoint on port 25, identified by a static public IP or a certificate, with no mailbox or password.' },
    { question: 'Does Direct Send work for external recipients?', answer: 'No. Direct Send only delivers to recipients in Microsoft 365; mail to external recipients is rejected.' },
    { question: 'If I use OAuth, can I turn SMTP AUTH off?', answer: 'Not for that mailbox. OAuth apps still submit mail through SMTP AUTH, so keep it enabled for their mailboxes even if you turn it off for the rest of the tenant.' },
  ],
  status: 'published',
  reviewIntervalDays: 30,
  reviewNotes: 'Written 12 Dec 2026 by build chat 2 (content plan D3) from the Exchange Team blog timeline (27 Jan 2026), MC786329, and Microsoft Learn: SMTP AUTH Clients report, Enable or disable SMTP AUTH, multifunction devices and applications, High Volume Email, OAuth for IMAP/POP/SMTP, and the New-ServicePrincipal and Get-InboundConnector references. The connector is created in the EAC, not with New-InboundConnector: Learn has no OnPremises example and says its IP and TLS restriction parameters apply only to Partner connectors. The setting that re-enables Basic auth after December 2026 wasn’t published by 12 Dec 2026; the guide says so and gives no switch. Remove-MailboxPermission and Remove-ServicePrincipal in the OAuth rollback are the counterparts named on the cmdlet pages. Review every 30 days: Microsoft will publish the re-enable switch and the final date.',
}
