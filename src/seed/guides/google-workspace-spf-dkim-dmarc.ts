/**
 * G3 core (content plan section 2, wave 3): SPF, DKIM and DMARC for a Google Workspace domain. Not lock-out risk for
 * sign-in, but DMARC enforcement can stop legitimate mail, so every enforcement step is staged.
 * Sources checked 12 Dec 2026 on Google Workspace Help (now served from knowledge.workspace.google.com):
 * - Set up SPF: v=spf1 include:_spf.google.com ~all at the domain root, one SPF record per domain, subdomains need their
 *   own, at most 10 include: lookups, ~all recommended, up to 48 hours to take effect.
 * - Set up DKIM: Admin console Menu > Apps > Google Workspace > Gmail > Authenticate email; Generate New Record; 2048-bit
 *   (1024 only where the DNS host can't take 2048); prefix selector google; host google._domainkey; wait 24–72 hours after
 *   turning Gmail on; up to 48 hours for DNS, then Start authentication; status "Authenticating email with DKIM"; check
 *   Authentication-Results for dkim=pass. Generating the key needs a super administrator; the Gmail pages need the Gmail Settings privilege.
 * - Turn off DKIM: Stop authentication, Gmail Settings privilege, wait at least 4 days before removing a new DKIM record.
 * - Set up DMARC: SPF and DKIM first (wait 48 hours), TXT at _dmarc.<domain>, start at p=none, roll out with pct, always
 *   include rua, relaxed alignment is the default, sp sets the subdomain policy (otherwise inherited).
 */
import type { GuideSeed } from '.'

const HELP = 'https://knowledge.workspace.google.com/admin/security'
const S = {
  spf: { title: 'Set up SPF (Google Workspace Admin Help)', url: `${HELP}/set-up-spf` },
  dkim: { title: 'Set up DKIM (Google Workspace Admin Help)', url: `${HELP}/set-up-dkim` },
  dmarc: { title: 'Set up DMARC (Google Workspace Admin Help)', url: `${HELP}/set-up-dmarc` },
  dkimOff: { title: 'Turn off DKIM (Google Workspace Admin Help)', url: `${HELP}/turn-off-dkim` },
}

export const googleWorkspaceSpfDkimDmarc: GuideSeed = {
  slug: 'google-workspace-spf-dkim-dmarc',
  title: 'Google Workspace SPF, DKIM and DMARC',
  summary: 'Set up SPF, DKIM and DMARC for a Google Workspace domain, then move DMARC from monitoring to quarantine to reject without blocking your own legitimate mail.',
  outcome: 'By the end you’ll have SPF and DKIM passing for mail Gmail sends as your domain, DMARC at p=reject, and aggregate reports showing nobody else can send as you.',
  inShort: 'Publish one SPF TXT record (v=spf1 include:_spf.google.com ~all plus your other senders), generate a 2048-bit DKIM key in the Admin console and publish it at google._domainkey, click Start authentication, then publish DMARC at p=none with a rua address, read the reports and raise it to quarantine and reject in stages.',
  keyPoints: [
    { point: 'SPF lists who may send: one TXT record per domain, at most 10 include: tags.' },
    { point: 'DKIM: you generate the key in the Admin console and publish it as a TXT record at google._domainkey.' },
    { point: 'Wait 24–72 hours after turning Gmail on before generating the DKIM key.' },
    { point: 'DMARC goes p=none → quarantine → reject, ramping pct, only after reports show your senders pass.' },
    { point: 'Subdomains inherit the domain’s DMARC policy unless you set sp.' },
  ],
  guideType: 'baseline',
  category: 'email',
  vendors: ['google'],
  product: 'Google Workspace',
  difficulty: 'intermediate',
  timeMinutes: 60,
  costNote: 'Free (DNS records and built-in Gmail features); weeks of monitoring between DMARC stages',
  costGbp: 0,
  freeToTry: false,
  worksWith: 'Google Workspace Admin console (December 2026)',
  licences: 'Any Google Workspace edition with Gmail.',
  roles: [{ role: 'Super administrator (Google requires one to generate the DKIM key), with the Gmail Settings privilege' }, { role: 'Access to edit DNS at your registrar or DNS host' }],
  prerequisites: [
    { item: 'The domain is verified in Google Workspace and Gmail has been on for it for at least 24–72 hours.' },
    { item: 'A list of every service that sends mail as your domain: marketing platforms, CRM, ticketing, invoicing, scanners.' },
    { item: 'A group or dedicated mailbox for DMARC aggregate reports.' },
  ],
  blastRadius: 'DNS changes affect how every receiving mail server treats mail claiming to be from {{domain}}. DMARC quarantine or reject can send legitimate mail from an unlisted service to spam or reject it. DKIM only adds a signature.',
  productionWarning: 'Don’t move DMARC beyond p=none until aggregate reports show every legitimate sender passing. Use a short TTL on the records during the rollout so you can reverse them quickly.',
  sceneSlug: 'guide-google-workspace-email-auth',
  variables: [
    { key: 'domain', label: 'Your mail domain', default: 'contoso.example', pattern: '^([a-z0-9-]+\\.)+[a-z]{2,}$' },
    { key: 'reportAddress', label: 'DMARC report address', default: 'dmarc-reports@contoso.example', pattern: '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$', help: 'A Google group or dedicated mailbox, or your reporting service’s address.' },
  ],
  steps: [
    {
      key: 'inventory-senders',
      title: 'List every service that sends mail as your domain',
      diagramFocus: ['gmail'],
      why: 'SPF and DMARC only help if they include everything legitimate. A forgotten invoicing system or newsletter tool is what ends up in spam when you enforce DMARC.',
      watchOut: 'Google allows at most 10 include: tags in the record. If you have many third-party senders, consider moving bulk mail to a subdomain, which needs its own SPF record.',
      verify: { expected: 'A table of senders for {{domain}}: service, owner, its SPF include or IP range, and whether it can DKIM-sign as your domain.' },
      rollback: 'Nothing to undo.',
      sources: [S.spf, S.dmarc],
    },
    {
      key: 'publish-spf',
      title: 'Publish one SPF record for {{domain}}',
      diagramFocus: ['dns'],
      why: 'SPF tells receivers which servers may send mail for your domain. Google’s include covers Gmail’s sending servers.',
      portal: {
        breadcrumb: [{ item: 'Your DNS host' }, { item: '{{domain}}' }, { item: 'DNS records' }, { item: 'Add or edit TXT record' }],
        settings: [
          { setting: 'Type', value: 'TXT' },
          { setting: 'Host / name', value: '@ ({{domain}})' },
          { setting: 'Value', value: 'v=spf1 include:_spf.google.com ~all', note: 'Add include: entries for other senders before ~all' },
        ],
      },
      watchOut: 'Only one SPF record per domain: if one already exists, edit it rather than adding a second. Google recommends ~all (soft fail). Subdomains need their own SPF record. Changes can take up to 48 hours to take effect.',
      verify: { shell: 'bash', code: 'dig +short TXT {{domain}} | grep -i spf1', expected: 'Exactly one line starting "v=spf1" containing include:_spf.google.com.' },
      rollback: 'Restore the previous TXT value at your DNS host. Keep a copy of it before you edit.',
      sources: [S.spf],
    },
    {
      key: 'generate-dkim',
      title: 'Generate a 2048-bit DKIM key',
      diagramFocus: ['admin'],
      why: 'Gmail signs outgoing mail with a private key that Google holds. You publish the public half in DNS so receivers can check the signature and DMARC can align it with your From domain.',
      portal: {
        breadcrumb: [{ item: 'Google Admin console' }, { item: 'Menu' }, { item: 'Apps' }, { item: 'Google Workspace' }, { item: 'Gmail' }, { item: 'Authenticate email' }],
        settings: [
          { setting: 'Selected domain', value: '{{domain}}' },
          { setting: 'Generate New Record → DKIM key bit length', value: '2048', note: 'Choose 1024 only if your DNS host can’t take a 2048-bit key' },
          { setting: 'Prefix selector', value: 'google', note: 'The default; change it only if google._domainkey is already in use' },
        ],
      },
      watchOut: 'If Gmail was turned on recently, wait 24–72 hours before generating the key. Copy the TXT record value exactly as the console shows it.',
      verify: { expected: 'The console shows a DNS host name of google._domainkey and a TXT record value starting v=DKIM1; k=rsa; p=.' },
      rollback: 'Nothing to undo: nothing is signed until you start authentication.',
      sources: [S.dkim],
    },
    {
      key: 'publish-dkim',
      title: 'Publish the DKIM TXT record',
      diagramFocus: ['dns'],
      why: 'Receivers look up google._domainkey.{{domain}} to find the public key named in each message’s signature.',
      portal: {
        breadcrumb: [{ item: 'Your DNS host' }, { item: '{{domain}}' }, { item: 'DNS records' }, { item: 'Add TXT record' }],
        settings: [
          { setting: 'Host / name', value: 'google._domainkey' },
          { setting: 'Value', value: 'The v=DKIM1; k=rsa; p=… value from the Admin console' },
        ],
      },
      watchOut: 'Some DNS providers limit TXT record length. If yours rejects the 2048-bit key, follow Google’s troubleshooting for long DKIM keys, or generate a 1024-bit key instead.',
      verify: { shell: 'bash', code: 'dig +short TXT google._domainkey.{{domain}}', expected: 'The v=DKIM1; k=rsa; p=… value from the Admin console (it may be returned as several quoted strings).' },
      rollback: 'Delete the TXT record. DKIM signing isn’t on yet, so nothing else changes.',
      sources: [S.dkim],
    },
    {
      key: 'start-dkim',
      title: 'Start DKIM authentication',
      diagramFocus: ['gmail', 'receiver'],
      why: 'Once the record is visible in DNS, starting authentication makes Gmail sign outgoing mail for {{domain}} with your key.',
      portal: {
        breadcrumb: [{ item: 'Google Admin console' }, { item: 'Apps' }, { item: 'Google Workspace' }, { item: 'Gmail' }, { item: 'Authenticate email' }],
        settings: [{ setting: 'Selected domain: {{domain}}', value: 'Start authentication', note: 'Status changes to Authenticating email with DKIM' }],
      },
      watchOut: 'DNS changes can take up to 48 hours. If the console says it can’t find the record yet, wait and try again.',
      verify: { expected: 'Status shows Authenticating email with DKIM. A test message to another Gmail user shows dkim=pass with header.d={{domain}} in its Authentication-Results header (Show original).' },
      rollback: 'Click Stop authentication on the same page (needs the Gmail Settings privilege). Google doesn’t recommend turning DKIM off, and asks you to wait at least 4 days before removing a newly added DKIM TXT record.',
      sources: [S.dkim, S.dkimOff],
    },
    {
      key: 'dmarc-none',
      title: 'Publish DMARC at p=none and collect reports',
      diagramFocus: ['dns', 'reports'],
      why: 'At p=none nothing is blocked, but receivers start sending daily aggregate reports of who sends mail as your domain and whether it passes. This is how you find senders you missed.',
      portal: {
        breadcrumb: [{ item: 'Your DNS host' }, { item: '{{domain}}' }, { item: 'DNS records' }, { item: 'Add TXT record' }],
        settings: [
          { setting: 'Host / name', value: '_dmarc' },
          { setting: 'Value', value: 'v=DMARC1; p=none; rua=mailto:{{reportAddress}}' },
        ],
      },
      watchOut: 'Set up SPF and DKIM first and give them 48 hours. Google recommends always including rua, sent to a group or dedicated mailbox rather than a person: report volumes can be high.',
      verify: { shell: 'bash', code: 'dig +short TXT _dmarc.{{domain}}', expected: '"v=DMARC1; p=none; rua=mailto:{{reportAddress}}"' },
      rollback: 'Delete the _dmarc TXT record.',
      sources: [S.dmarc],
    },
    {
      key: 'fix-alignment',
      title: 'Read the reports and fix failing senders',
      diagramFocus: ['reports'],
      why: 'The reports show each source sending as {{domain}} and whether SPF or DKIM passed and aligned. Fix legitimate senders that fail before you enforce anything.',
      watchOut: 'Relaxed alignment (the default) accepts a subdomain, for example a service signing as mail.{{domain}}. Leave adkim and aspf at relaxed unless you have a reason: strict alignment can fail mail from your own subdomains.',
      verify: { expected: 'After a few weeks of reports, every legitimate source in your inventory passes SPF or DKIM with alignment for {{domain}}.' },
      rollback: 'Nothing to undo.',
      sources: [S.dmarc],
    },
    {
      key: 'dmarc-quarantine',
      title: 'Move to p=quarantine, ramping pct',
      diagramFocus: ['spoofer', 'receiver'],
      why: 'Quarantine tells receivers to send unaligned mail claiming to be you to spam. Starting with a small percentage lets you catch a missed sender before it affects all of its mail.',
      portal: {
        breadcrumb: [{ item: 'Your DNS host' }, { item: '{{domain}}' }, { item: '_dmarc TXT record' }, { item: 'Edit' }],
        settings: [{ setting: 'Value, stage by stage', value: 'v=DMARC1; p=quarantine; pct=10; rua=mailto:{{reportAddress}}', note: 'Then raise pct towards 100, checking reports between each stage' }],
      },
      verify: { shell: 'bash', code: 'dig +short TXT _dmarc.{{domain}}', expected: 'The current stage’s record, for example "v=DMARC1; p=quarantine; pct=10; …", and reports show no legitimate mail failing.' },
      rollback: 'Edit the record back to the previous stage (lower pct, or p=none).',
      sources: [S.dmarc],
    },
    {
      key: 'dmarc-reject',
      title: 'Move to p=reject',
      diagramFocus: ['spoofer', 'receiver'],
      why: 'Reject tells receivers to refuse spoofed mail outright, which is the protection DMARC exists for.',
      portal: {
        breadcrumb: [{ item: 'Your DNS host' }, { item: '{{domain}}' }, { item: '_dmarc TXT record' }, { item: 'Edit' }],
        settings: [{ setting: 'Value', value: 'v=DMARC1; p=reject; pct=100; rua=mailto:{{reportAddress}}', note: 'Ramp pct again if you prefer' }],
      },
      watchOut: 'Subdomains inherit this policy unless the record sets sp. If a subdomain still has senders you haven’t fixed, add sp=none or sp=quarantine until it’s ready.',
      verify: { shell: 'bash', code: 'dig +short TXT _dmarc.{{domain}}', expected: '"v=DMARC1; p=reject; pct=100; rua=mailto:{{reportAddress}}", and the next weeks’ reports show only your own sources passing.' },
      rollback: 'Edit the record back to p=quarantine.',
      sources: [S.dmarc],
    },
  ],
  finalChecks: 'Send a message from Gmail to an external mailbox and open its headers: Authentication-Results shows spf=pass, dkim=pass with header.d={{domain}} and dmarc=pass. dig +short TXT _dmarc.{{domain}} returns p=reject. Your DMARC reports for the last week show no legitimate source failing.',
  goodLooksLike: [
    { item: 'One SPF record per sending domain, within 10 include: tags' },
    { item: 'DKIM with a 2048-bit key and status Authenticating email with DKIM' },
    { item: 'DMARC p=reject at pct=100 with aggregate reports going to a group or reporting service' },
    { item: 'Third-party and bulk senders signing with DKIM as your domain or a subdomain' },
  ],
  related: {
    tools: ['email-auth-record-generator', 'email-header-analyzer', 'dns-record-generator', 'dns-lookup'],
    walkthroughs: ['mail-flow-spf-dkim-dmarc', 'dns-resolution'],
    articles: ['spf-dkim-dmarc-setup-guide', 'how-to-read-email-headers-phishing', 'email-not-delivered-ndr-spf-dmarc-troubleshooting'],
    cheatSheets: ['spf-dkim-dmarc', 'dns-record-types'],
    guides: ['exchange-online-spf-dkim-dmarc', 'cloudflare-move-dns'],
  },
  nextSteps: [
    { label: 'Email authentication record generator', href: '/apps/email-auth-record-generator' },
    { label: 'Email header analyser', href: '/apps/email-header-analyzer' },
    { label: 'How SPF, DKIM and DMARC work (walkthrough)', href: '/walkthroughs/mail-flow-spf-dkim-dmarc' },
  ],
  faqs: [
    { question: 'What SPF record does Google Workspace need?', answer: 'v=spf1 include:_spf.google.com ~all, with include: entries for any other services that send as your domain added before ~all. Publish one SPF record per domain.' },
    { question: 'Should I use ~all or -all with Google Workspace?', answer: 'Google recommends ~all (soft fail).' },
    { question: 'Why can’t I generate a DKIM key yet?', answer: 'Google asks you to wait 24–72 hours after turning Gmail on for a domain before generating the DKIM key.' },
    { question: 'What is the DKIM host name for Google Workspace?', answer: 'google._domainkey with the default prefix selector google. If you chose a different selector, the host is <selector>._domainkey.' },
    { question: 'How long should DMARC stay at p=none?', answer: 'Google doesn’t set a duration. Stay until aggregate reports show every legitimate sender passing with alignment, then raise to quarantine and reject a percentage at a time.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 12 Dec 2026 by build chat 2 (content plan section 2, G3 core) from Google Workspace Admin Help: Set up SPF, Set up DKIM and Set up DMARC (fetched from knowledge.workspace.google.com; support.google.com was not reachable from this workspace). Google gives no CLI for these steps; verification uses dig. Turn off DKIM page used for the rollback. Compare with exchange-online-spf-dkim-dmarc, which follows Microsoft’s -all recommendation.',
}
