/**
 * G2: Defender for Office 365 preset security policies (baseline). Sources checked 10 Dec 2026 against Microsoft
 * Learn: Preset security policies in EOP and Microsoft Defender for Office 365 (contents, licensing, permissions,
 * wizard, precedence, PowerShell rules, verification), and Connect to Exchange Online PowerShell.
 */
import type { GuideSeed } from '.'

const LEARN = 'https://learn.microsoft.com/en-us'
const S = {
  presets: { title: 'Preset security policies in EOP and Microsoft Defender for Office 365', url: `${LEARN}/defender-office-365/preset-security-policies` },
  connect: { title: 'Connect to Exchange Online PowerShell', url: `${LEARN}/powershell/exchange/connect-to-exchange-online-powershell` },
}

export const defenderOffice365PresetPolicies: GuideSeed = {
  slug: 'defender-office-365-preset-policies',
  title: 'Defender for Office 365 preset security policies',
  summary: 'Switch on Microsoft’s recommended email protection in one place: the Standard preset for everyone and the stricter preset for high-value people, covering spam, malware, phishing, impersonation, Safe Links and Safe Attachments, without hand-tuning dozens of settings.',
  outcome: 'By the end everyone gets the Standard preset, your priority people get Strict with impersonation protection, and you know how to check which protection applies to whom.',
  inShort: 'To apply Microsoft’s recommended email protection, open the Microsoft Defender portal → Email & collaboration → Policies & rules → Threat policies → Preset security policies, turn on Standard protection for all recipients (both the Exchange Online Protection and Defender for Office 365 parts), turn on Strict protection for a group of priority users, add the people and domains to protect from impersonation, and leave Built-in protection on. Strict wins over Standard, and both win over custom policies.',
  keyPoints: [
    { point: 'Presets apply Microsoft’s recommended settings, and almost none of them can be changed, which keeps them up to date.' },
    { point: 'Spam, malware and spoofing protection (EOP) come with every cloud mailbox; Safe Links, Safe Attachments and impersonation need Defender for Office 365.' },
    { point: 'Strict beats Standard, and both beat your custom policies.' },
    { point: 'Strict quarantines what Standard sends to Junk: use it for people attackers target most.' },
    { point: 'Turn presets on or off with the rules, never by editing the policies behind them.' },
  ],
  guideType: 'baseline',
  category: 'email',
  vendors: ['microsoft'],
  product: 'Microsoft Defender for Office 365',
  difficulty: 'beginner',
  timeMinutes: 30,
  costNote: 'EOP protections are included with Exchange Online; Safe Links, Safe Attachments and impersonation need Defender for Office 365 Plan 1 or 2, or Microsoft 365 E5',
  costGbp: 0,
  freeToTry: false,
  worksWith: 'Microsoft Defender portal, Exchange Online PowerShell module (December 2026)',
  licences: 'Exchange Online for the EOP parts. Microsoft Defender for Office 365 Plan 1 or Plan 2 (or Microsoft 365 E5) for the Defender parts.',
  roles: [{ role: 'Security Administrator (or Exchange Organization Management)' }, { role: 'Global Reader to review settings read-only' }],
  prerequisites: [
    { item: 'A group of priority users for Strict protection, for example {{strictGroup}} (executives, finance, admins).' },
    { item: 'The names of people most likely to be impersonated (up to 350), and any partner domains to protect (up to 50).' },
    { item: 'If not everyone has a Defender for Office 365 licence, a group of the licensed users.' },
  ],
  blastRadius: 'Changes how inbound email is filtered for every recipient you include: what goes to Junk, what’s quarantined, and how links and attachments are checked.',
  productionWarning: 'Strict quarantines spam and bulk mail rather than sending it to Junk. Tell priority users how to check their quarantine before you turn it on.',
  sceneSlug: 'guide-defender-o365-presets',
  variables: [
    { key: 'strictGroup', label: 'Strict protection group', default: 'Priority accounts', pattern: '^[A-Za-z0-9 ._()-]{3,64}$' },
    { key: 'adminUpn', label: 'Your admin sign-in', default: 'admin@contoso.example', pattern: '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$' },
  ],
  steps: [
    {
      key: 'plan',
      title: 'Decide who gets Standard and who gets Strict',
      diagramFocus: ['standard', 'strict'],
      why: 'Strict is more aggressive and quarantines more, so it suits a small group attackers target. Everyone else gets Standard. Licences decide who can have the Defender parts.',
      portal: {
        settings: [
          { setting: 'Standard', value: 'All recipients' },
          { setting: 'Strict', value: '{{strictGroup}}', note: 'High-value targets: executives, finance, admins' },
          { setting: 'Defender for Office 365 parts', value: 'All recipients if all are licensed, otherwise a licensed group' },
        ],
      },
      verify: { expected: '{{strictGroup}} exists with the right people in it.' },
      rollback: 'Nothing to undo: this step is planning only.',
      local: true,
      sources: [S.presets],
    },
    {
      key: 'standard-eop',
      title: 'Turn on Standard protection for everyone',
      diagramFocus: ['standard', 'eop'],
      why: 'Standard applies Microsoft’s recommended anti-spam, anti-malware and anti-phishing settings, and, with a licence, Safe Links, Safe Attachments and impersonation protection.',
      portal: {
        breadcrumb: [{ item: 'Microsoft Defender portal' }, { item: 'Email & collaboration' }, { item: 'Policies & rules' }, { item: 'Threat policies' }, { item: 'Preset security policies' }],
        settings: [
          { setting: 'Standard protection', value: 'On → Manage protection settings' },
          { setting: 'Apply Exchange Online Protection', value: 'All recipients', note: 'Exclude {{strictGroup}}: they’ll get Strict' },
          { setting: 'Apply Defender for Office 365 protection', value: 'All recipients (or your licensed group)' },
        ],
      },
      powershell: "Connect-ExchangeOnline -UserPrincipalName {{adminUpn}}\nEnable-EOPProtectionPolicyRule -Identity 'Standard Preset Security Policy'\nEnable-ATPProtectionPolicyRule -Identity 'Standard Preset Security Policy'",
      watchOut: 'Change presets only through the wizard or the rule cmdlets. Don’t edit, create or delete the individual policies behind a preset.',
      verify: { shell: 'powershell', code: "Get-EOPProtectionPolicyRule -Identity 'Standard Preset Security Policy' | Format-List Name,State\nGet-ATPProtectionPolicyRule -Identity 'Standard Preset Security Policy' | Format-List Name,State", expected: 'Both rules show State : Enabled.' },
      rollback: "Turn Standard protection off in the portal, or run Disable-EOPProtectionPolicyRule and Disable-ATPProtectionPolicyRule with -Identity 'Standard Preset Security Policy'.",
      sources: [S.presets, S.connect],
    },
    {
      key: 'impersonation',
      title: 'Protect your most-impersonated people and domains',
      diagramFocus: ['impersonation'],
      why: 'Attackers pose as the chief executive or a known supplier to trick staff into paying invoices. Impersonation protection flags messages from look-alike senders and domains.',
      portal: {
        breadcrumb: [{ item: 'Standard protection' }, { item: 'Impersonation protection' }],
        settings: [
          { setting: 'Users to protect', value: 'Your executives and finance approvers', note: 'Up to 350' },
          { setting: 'Domains to flag when impersonated', value: 'Partner and supplier domains', note: 'Up to 50; your accepted domains are protected automatically' },
          { setting: 'Trusted senders and domains', value: 'Only genuine senders that are wrongly flagged', note: 'Subdomains aren’t included' },
        ],
      },
      verify: { expected: 'The impersonation lists show your people and domains.' },
      rollback: 'Remove entries from the lists in the same wizard.',
      sources: [S.presets],
    },
    {
      key: 'strict',
      title: 'Turn on Strict protection for priority users',
      diagramFocus: ['strict'],
      why: 'Strict quarantines spam, spoofed and bulk mail instead of sending it to Junk, and uses the most aggressive phishing threshold: worth it for the people attackers try hardest to fool.',
      portal: {
        breadcrumb: [{ item: 'Preset security policies' }, { item: 'Strict protection' }, { item: 'Manage protection settings' }],
        settings: [
          { setting: 'Apply Exchange Online Protection', value: 'Specific recipients: {{strictGroup}}' },
          { setting: 'Apply Defender for Office 365 protection', value: 'Previously selected recipients' },
          { setting: 'Impersonation protection', value: 'The same people and domains as Standard' },
        ],
      },
      verify: { shell: 'powershell', code: "Get-EOPProtectionPolicyRule -Identity 'Strict Preset Security Policy' | Format-List Name,State,SentToMemberOf", expected: "State : Enabled, applying to {{strictGroup}}." },
      rollback: 'Turn Strict protection off: those users fall back to Standard.',
      sources: [S.presets],
    },
    {
      key: 'built-in',
      title: 'Leave Built-in protection on for everyone else',
      diagramFocus: ['builtin'],
      why: 'Built-in protection gives basic Safe Links and Safe Attachments to anyone not covered by Standard, Strict or a custom policy, so nobody falls through the gaps.',
      portal: {
        breadcrumb: [{ item: 'Preset security policies' }, { item: 'Built-in protection' }],
        settings: [{ setting: 'Exclusions', value: 'None', note: 'Only exclude users without a Defender for Office 365 licence' }],
      },
      verify: { shell: 'powershell', code: 'Get-ATPBuiltInProtectionRule | Format-List Name,State,ExceptIfSentTo,ExceptIfSentToMemberOf', expected: 'No exclusions, unless you deliberately added unlicensed users.' },
      rollback: 'Nothing to undo if you left it as it was.',
      sources: [S.presets],
    },
    {
      key: 'precedence',
      title: 'Check older custom policies aren’t confusing things',
      diagramFocus: ['standard', 'strict', 'custom'],
      why: 'Presets win over custom policies, so a custom policy no longer applies to anyone covered by a preset. Old custom policies make it hard to tell which settings someone actually gets.',
      portal: {
        breadcrumb: [{ item: 'Threat policies' }, { item: 'Anti-spam, Anti-phishing, Anti-malware, Safe Links, Safe Attachments' }],
        settings: [
          { setting: 'Order applied', value: 'Strict → Standard → evaluation → custom → Built-in and defaults' },
          { setting: 'Custom policies', value: 'Remove or narrow any now fully covered by a preset' },
        ],
      },
      verify: { expected: 'Every custom policy left has a reason to exist (for example a group not covered by a preset).' },
      rollback: 'Turn a removed custom policy back on, or recreate it from your notes.',
      sources: [S.presets],
    },
    {
      key: 'verify',
      title: 'Confirm who gets which protection',
      diagramFocus: ['standard', 'strict'],
      why: 'A setting that differs between the two presets tells you which one applied to a message.',
      portal: {
        breadcrumb: [{ item: 'Microsoft Defender portal' }, { item: 'Email & collaboration' }, { item: 'Explorer or Quarantine' }],
        settings: [
          { setting: 'Spam to a Standard user', value: 'Delivered to Junk Email' },
          { setting: 'Spam to a Strict user', value: 'Quarantined' },
          { setting: 'Bulk mail', value: 'Junk at BCL 6+ for Standard; quarantined at BCL 5+ for Strict' },
        ],
      },
      verify: { expected: 'Spam to a Strict user is in quarantine, and to a Standard user is in Junk Email.' },
      rollback: 'Nothing to undo: this step only reads.',
      sources: [S.presets],
    },
  ],
  goodLooksLike: [
    { item: 'Standard protection on for all recipients, Strict on for priority users.' },
    { item: 'Impersonation protection lists your executives, finance approvers and key partner domains.' },
    { item: 'Built-in protection on with no exclusions (except unlicensed users).' },
    { item: 'No leftover custom policies that duplicate a preset.' },
  ],
  related: {
    tools: ['email-header-analyzer', 'email-auth-record-generator', 'mail-flow-troubleshooter', 'powershell-admin-builder'],
    walkthroughs: ['mail-flow-spf-dkim-dmarc', 'aitm-phishing-token-theft'],
    articles: ['how-to-read-email-headers-phishing', 'spf-dkim-dmarc-setup-guide', 'email-not-delivered-ndr-spf-dmarc-troubleshooting'],
    cheatSheets: ['exchange-online-powershell', 'spf-dkim-dmarc'],
    guides: ['exchange-online-spf-dkim-dmarc'],
  },
  nextSteps: [
    { label: 'Exchange Online SPF, DKIM and DMARC', href: '/guides/exchange-online-spf-dkim-dmarc' },
    { label: 'Email Header Analyzer', href: '/apps/email-header-analyzer' },
    { label: 'AiTM phishing and token theft (walkthrough)', href: '/walkthroughs/aitm-phishing-token-theft' },
  ],
  faqs: [
    { question: 'Should I use preset policies or my own custom ones?', answer: 'Presets for most organisations: they apply Microsoft’s recommended settings and are updated as recommendations change. Use custom policies only for needs the presets don’t cover, remembering presets take precedence.' },
    { question: 'What does Strict do differently from Standard?', answer: 'Strict quarantines spam, spoofed and high-bulk mail that Standard sends to Junk Email, uses a lower bulk threshold (5 rather than 6) and the most aggressive phishing threshold.' },
    { question: 'What do I get without Defender for Office 365?', answer: 'The Exchange Online Protection part of the presets: anti-spam, anti-malware and anti-phishing spoof protection. Safe Links, Safe Attachments and impersonation protection need Defender for Office 365.' },
    { question: 'Can I change a setting inside a preset?', answer: 'Almost none: that’s the point. You choose who it applies to and who to protect from impersonation. Don’t edit the policies behind a preset directly.' },
    { question: 'What is Built-in protection?', answer: 'A preset that gives basic Safe Links and Safe Attachments protection to anyone not covered by Standard, Strict or a custom Safe Links or Safe Attachments policy.' },
  ],
  status: 'published',
  reviewNotes: 'Written 10 Dec 2026 from Microsoft Learn: Preset security policies (contents and licensing per layer, Standard vs Strict differences, permissions incl. Security Administrator / Organization Management / Global Reader, portal wizard steps with limits 350 users and 50 domains, precedence order, Built-in protection exclusions, rule cmdlets and the Standard enable example, never edit underlying policies, verification by Junk vs quarantine). Connect-ExchangeOnline per the connect page. The Format-List property names (State, SentToMemberOf, ExceptIfSentTo…) are standard rule properties; the CLI check confirms the cmdlets exist.',
}
