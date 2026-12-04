/** Incident response triage playbooks. Steps are a checklist, not a substitute for your own IR plan. */

export type Step = { id: string; text: string; detail?: string; cmd?: string }
export type Phase = { name: string; steps: Step[] }
export type Playbook = { id: string; name: string; summary: string; phases: Phase[] }

export const PLAYBOOKS: Playbook[] = [
  {
    id: 'm365', name: 'Compromised Microsoft 365 account', summary: 'Unusual sign-ins, an MFA prompt nobody asked for, mail rules forwarding mail out, or a user sending phishing.',
    phases: [
      { name: 'Contain', steps: [
        { id: 'm1', text: 'Block sign-in and revoke all sessions', detail: 'Stops existing tokens being refreshed.', cmd: "Update-MgUser -UserId user@contoso.com -AccountEnabled:$false\nRevoke-MgUserSignInSession -UserId user@contoso.com" },
        { id: 'm2', text: 'Reset the password (twice if on-premises synced)', detail: 'Make sure password writeback or AD reset has synced.' },
        { id: 'm3', text: 'Review and remove unknown MFA methods', cmd: 'Get-MgUserAuthenticationMethod -UserId user@contoso.com | Format-List' },
        { id: 'm4', text: 'Remove malicious inbox rules and forwarding', detail: 'Attackers hide replies and forward invoices with rules.', cmd: "Get-InboxRule -Mailbox user@contoso.com | Format-List Name,Enabled,ForwardTo,RedirectTo,DeleteMessage,MoveToFolder\nGet-Mailbox user@contoso.com | Format-List ForwardingSmtpAddress,DeliverToMailboxAndForward" },
        { id: 'm5', text: 'Remove unknown OAuth app consents and registered devices', cmd: 'Get-MgUserOauth2PermissionGrant -UserId user@contoso.com\nGet-MgUserRegisteredDevice -UserId user@contoso.com' },
      ] },
      { name: 'Investigate', steps: [
        { id: 'm6', text: 'Review sign-in logs: locations, IPs, apps and user agents', detail: 'Entra admin centre → Users → Sign-in logs; note the first malicious sign-in time.' },
        { id: 'm7', text: 'Export the unified audit log for the account', cmd: "Search-UnifiedAuditLog -StartDate (Get-Date).AddDays(-30) -EndDate (Get-Date) -UserIds user@contoso.com -ResultSize 5000 | Export-Csv .\\audit.csv -NoTypeInformation" },
        { id: 'm8', text: 'Check what mail was read, sent or deleted (MailItemsAccessed, Send)', detail: 'Needs audit (Premium) for MailItemsAccessed in some licences.' },
        { id: 'm9', text: 'Check mailbox delegations and SharePoint/OneDrive sharing changes', cmd: 'Get-MailboxPermission user@contoso.com | Where-Object { -not $_.IsInherited }\nGet-RecipientPermission user@contoso.com' },
        { id: 'm10', text: 'Find phishing sent from the account and purge it from recipients', detail: 'Use the phishing playbook for the purge.' },
      ] },
      { name: 'Recover', steps: [
        { id: 'm11', text: 'Re-enable the account once clean, with MFA re-registered in person or via a verified channel' },
        { id: 'm12', text: 'Tell the user and any contacts who may have been targeted from the account' },
        { id: 'm13', text: 'Decide on data breach notification (e.g. GDPR: ICO within 72 hours if personal data is at risk)' },
      ] },
      { name: 'Learn', steps: [
        { id: 'm14', text: 'Close the gap: phishing-resistant MFA, block legacy auth, restrict app consent, alert on new inbox rules' },
      ] },
    ],
  },
  {
    id: 'phish', name: 'Phishing email reported', summary: 'One or more users received a suspicious email; some may have clicked or entered credentials.',
    phases: [
      { name: 'Triage', steps: [
        { id: 'p1', text: 'Get the original message (as an attachment) and analyse the headers', detail: 'Use our Email Header Analyzer for SPF, DKIM, DMARC and the real sender.' },
        { id: 'p2', text: 'Check links and attachments in a sandbox, never on a normal workstation' },
        { id: 'p3', text: 'Find everyone who received it', cmd: "Get-MessageTraceV2 -SenderAddress attacker@example.com -StartDate (Get-Date).AddDays(-3) -EndDate (Get-Date) | Select-Object Received,RecipientAddress,Subject,Status" },
      ] },
      { name: 'Contain', steps: [
        { id: 'p4', text: 'Block the sender and URL', cmd: "New-TenantAllowBlockListItems -ListType Sender -Block -Entries 'attacker@example.com' -NoExpiration\nNew-TenantAllowBlockListItems -ListType Url -Block -Entries 'evil.example.com/*' -NoExpiration" },
        { id: 'p5', text: 'Purge the message from every mailbox', detail: 'Connect with Connect-IPPSSession first, or use Threat Explorer in Defender.', cmd: "New-ComplianceSearch -Name 'Phish-001' -ExchangeLocation All -ContentMatchQuery 'from:attacker@example.com AND subject:\"Invoice overdue\"'\nStart-ComplianceSearch -Identity 'Phish-001'\n# when complete:\nNew-ComplianceSearchAction -SearchName 'Phish-001' -Purge -PurgeType SoftDelete" },
        { id: 'p6', text: 'Find who clicked (Defender URL click reports / proxy logs)' },
        { id: 'p7', text: 'For anyone who entered credentials: run the compromised account playbook' },
      ] },
      { name: 'Learn', steps: [
        { id: 'p8', text: 'Thank the reporter and send a short warning to staff with a screenshot' },
        { id: 'p9', text: 'Tune filtering: impersonation protection, Safe Links, DMARC enforcement for your own domains' },
      ] },
    ],
  },
  {
    id: 'ransom', name: 'Ransomware', summary: 'Encrypted files, ransom notes, or EDR alerts for mass encryption or shadow-copy deletion.',
    phases: [
      { name: 'Contain (first hour)', steps: [
        { id: 'r1', text: 'Isolate affected machines from the network; don’t power them off', detail: 'Use EDR isolation or pull the network cable. Memory holds evidence and sometimes keys.' },
        { id: 'r2', text: 'Activate the incident response plan and start this timeline', detail: 'Name an incident lead and a scribe; move discussions off possibly compromised email and chat.' },
        { id: 'r3', text: 'Disable accounts seen in the attack and revoke sessions; reset privileged credentials' },
        { id: 'r4', text: 'Protect backups: disconnect backup infrastructure and confirm immutable / offline copies are intact' },
        { id: 'r5', text: 'Block known indicators (IPs, domains, hashes) at the firewall, proxy and EDR' },
      ] },
      { name: 'Call in help', steps: [
        { id: 'r6', text: 'Contact your cyber insurer and their incident response firm before paying anything or wiping systems' },
        { id: 'r7', text: 'Report it: UK NCSC (report.ncsc.gov.uk) and Action Fraud; US CISA or FBI IC3; your national CERT elsewhere' },
        { id: 'r8', text: 'Assess personal data exposure and regulator deadlines (GDPR 72 hours; NIS2 24-hour early warning)' },
        { id: 'r9', text: 'Get legal advice on any ransom demand (sanctions and reporting rules)' },
      ] },
      { name: 'Investigate', steps: [
        { id: 'r10', text: 'Identify the strain from the note or a sample, and check for a free decryptor (nomoreransom.org)' },
        { id: 'r11', text: 'Find the initial access: VPN, RDP, phishing or an unpatched edge device' },
        { id: 'r12', text: 'Check for data exfiltration (large outbound transfers, cloud storage uploads, rclone/MEGA use)' },
      ] },
      { name: 'Eradicate and recover', steps: [
        { id: 'r13', text: 'Rebuild from known-good images; restore data from clean, scanned backups' },
        { id: 'r14', text: 'Reset the krbtgt password twice (allowing replication between resets) if a domain controller was compromised' },
        { id: 'r15', text: 'Restore in priority order: identity, core infrastructure, then business systems' },
        { id: 'r16', text: 'Monitor closely for re-entry for at least 30 days' },
      ] },
      { name: 'Learn', steps: [
        { id: 'r17', text: 'Post-incident review: timeline, root cause, what worked, actions with owners and dates' },
      ] },
    ],
  },
]
