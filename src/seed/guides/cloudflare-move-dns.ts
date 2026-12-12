/**
 * G3 core (content plan section 2, wave 3): move a domain's DNS to Cloudflare (full setup) without an outage. Sources
 * checked 12 Dec 2026 against Cloudflare's developer docs:
 * - Full setup: Domains → Onboard a domain, apex domain, quick scan (not guaranteed to find every record, so review),
 *   proxy status for A/AAAA/CNAME, DNS-only for third-party verification CNAMEs and email records, NXDOMAIN warning,
 *   two assigned nameservers, turn DNSSEC off at the registrar before replacing nameservers, copy the names exactly, allow
 *   up to 24 hours, Active status and email, check with dig against 1.1.1.1 or 8.8.8.8, re-enable DNSSEC afterwards.
 * - DNSSEC: DNS → Settings → Enable DNSSEC, DS record dialog, add DS at the registrar (algorithm 13 / ECDSA P-256 with
 *   SHA-256), check with dig DS; changing nameservers before the old DS TTL has expired gives SERVFAIL.
 * No CLI beyond dig: every Cloudflare step is in the dashboard (an API exists but isn't needed for one domain).
 */
import type { GuideSeed } from '.'

const CF = 'https://developers.cloudflare.com/dns'
const S = {
  setup: { title: 'Full setup: change your nameservers (Cloudflare docs)', url: `${CF}/zone-setups/full-setup/setup/` },
  dnssec: { title: 'DNSSEC (Cloudflare docs)', url: `${CF}/dnssec/` },
}

export const cloudflareMoveDns: GuideSeed = {
  slug: 'cloudflare-move-dns',
  title: 'Move your domain’s DNS to Cloudflare without an outage',
  summary: 'Move a domain’s authoritative DNS to Cloudflare safely: check DNSSEC first, onboard the domain, review every imported record (especially email), test the new nameservers before switching, change nameservers at the registrar, then turn DNSSEC back on with Cloudflare.',
  outcome: 'By the end the domain is Active on Cloudflare with every record answering as before, email still flowing, and DNSSEC protecting it again.',
  inShort: 'Before you change anything, check whether the domain has DNSSEC (dig DS) and turn it off at the registrar if it does, waiting for the old DS record to expire. Onboard the domain in Cloudflare, review every record the quick scan found and add any it missed, keeping email and verification records DNS only. Test the answers from Cloudflare’s assigned nameservers, then replace the nameservers at your registrar, wait for Active, and re-enable DNSSEC through Cloudflare.',
  keyPoints: [
    { point: 'DNSSEC must be off at the registrar before you change nameservers, or validating resolvers return SERVFAIL and the domain disappears.' },
    { point: 'The quick scan doesn’t find every record: compare against an export from your current provider.' },
    { point: 'Email (MX, SPF, DKIM, DMARC) and third-party verification records stay DNS only (grey cloud).' },
    { point: 'Query Cloudflare’s assigned nameservers directly before switching: if they answer correctly, the switch is safe.' },
    { point: 'Turn DNSSEC back on with Cloudflare once the domain is Active.' },
  ],
  guideType: 'migrate',
  category: 'cloudflare',
  vendors: ['cloudflare'],
  product: 'Cloudflare DNS',
  difficulty: 'beginner',
  timeMinutes: 60,
  costNote: 'Cloudflare’s Free plan includes authoritative DNS and DNSSEC. Your registrar may charge nothing for a nameserver change.',
  costGbp: 0,
  freeToTry: true,
  worksWith: 'Cloudflare dashboard, dig (December 2026)',
  licences: 'Any Cloudflare plan, including Free.',
  roles: [{ role: 'Cloudflare account with permission to add domains' }, { role: 'Your domain registrar account (to change nameservers and DS records)' }],
  prerequisites: [
    { item: 'A full export or list of the domain’s current DNS records from your current DNS provider.' },
    { item: 'Access to the registrar account where the domain is registered (ICANN Lookup shows which one if you’re not sure).' },
    { item: 'dig on your computer (or nslookup on Windows).' },
  ],
  blastRadius: 'Everything that uses the domain: website, email, VPN and any service verified by DNS records. A missing record breaks that service from the moment Cloudflare starts answering.',
  productionWarning: 'Do the switch at a quiet time, with the old DNS provider’s zone left in place: if anything is wrong, putting the old nameservers back is the rollback.',
  sceneSlug: 'guide-cloudflare-dns',
  variables: [
    { key: 'domain', label: 'Domain', default: 'contoso.example', pattern: '^([a-z0-9-]+\\.)+[a-z]{2,}$' },
    { key: 'cfNs1', label: 'First Cloudflare nameserver', default: 'name1.ns.cloudflare.com', pattern: '^([a-z0-9-]+\\.)+[a-z]{2,}$', help: 'Replace with the first name Cloudflare assigns you.' },
    { key: 'cfNs2', label: 'Second Cloudflare nameserver', default: 'name2.ns.cloudflare.com', pattern: '^([a-z0-9-]+\\.)+[a-z]{2,}$', help: 'Replace with the second name Cloudflare assigns you.' },
  ],
  steps: [
    {
      key: 'check-dnssec',
      title: 'Check DNSSEC and list your current records',
      diagramFocus: ['registrar', 'oldDns'],
      why: 'With DNSSEC on, the registrar publishes a DS record that only your old provider’s keys match. Switch nameservers while it’s there and validating resolvers reject every answer from Cloudflare.',
      cli: { tool: 'other', code: 'dig DS {{domain}} +short\ndig NS {{domain}} +short\ndig MX {{domain}} +short\ndig TXT {{domain}} +short' },
      watchOut: 'If dig DS returns anything, DNSSEC is on: turn it off at your registrar now and wait for the old DS record’s TTL to expire before step 5 (the wait depends on the top-level domain).',
      verify: { shell: 'bash', code: 'dig DS {{domain}} +short', expected: 'Nothing (DNSSEC off or already removed), and your list of current records is complete.' },
      rollback: 'Turn DNSSEC back on at the registrar if you stop here.',
      sources: [S.dnssec, S.setup],
    },
    {
      key: 'onboard',
      title: 'Onboard the domain in Cloudflare',
      diagramFocus: ['cloudflare'],
      why: 'Cloudflare builds the zone and assigns two nameservers. Nothing changes for visitors until the registrar points at those nameservers.',
      portal: {
        breadcrumb: [{ item: 'Cloudflare dashboard' }, { item: 'Domains' }, { item: 'Onboard a domain' }],
        settings: [
          { setting: 'Domain', value: '{{domain}}', note: 'The apex, not www' },
          { setting: 'DNS records', value: 'Quick scan for DNS records' },
          { setting: 'Plan', value: 'Free is enough for DNS' },
        ],
      },
      verify: { expected: 'The domain shows as pending, with the two assigned nameservers on its Overview page.' },
      rollback: 'Remove the domain from Cloudflare; nothing has changed outside Cloudflare.',
      sources: [S.setup],
    },
    {
      key: 'review-records',
      title: 'Review every record, especially email',
      diagramFocus: ['cloudflare'],
      why: 'The quick scan finds common names but isn’t guaranteed to find everything: DKIM selectors, SRV records and verification TXT records are easy to miss. Missing records are the usual cause of a broken move.',
      portal: {
        breadcrumb: [{ item: '{{domain}}' }, { item: 'DNS' }, { item: 'Records' }],
        settings: [
          { setting: 'Compare', value: 'Every record against your export', note: 'Add what’s missing' },
          { setting: 'MX, SPF, DKIM, DMARC', value: 'Present and identical; DNS only' },
          { setting: 'Verification CNAMEs (Microsoft 365, ACM, SaaS)', value: 'DNS only' },
          { setting: 'Website A/AAAA/CNAME', value: 'Proxied or DNS only, your choice', note: 'Proxied sends traffic through Cloudflare' },
        ],
      },
      watchOut: 'Leave records DNS only if you’re not ready to change how traffic flows: proxying changes the IP addresses visitors connect to and puts Cloudflare’s certificate in front of your site.',
      verify: { expected: 'Every record from your export exists in Cloudflare with the same value.' },
      rollback: 'Edit or delete records in Cloudflare; visitors aren’t using them yet.',
      sources: [S.setup],
    },
    {
      key: 'test-before-switch',
      title: 'Ask Cloudflare’s nameservers directly before you switch',
      diagramFocus: ['cloudflare'],
      why: 'Cloudflare’s assigned nameservers already answer for your zone. Querying them directly shows exactly what the world will see after the switch, while nothing has changed yet.',
      cli: { tool: 'other', code: 'dig @{{cfNs1}} {{domain}} MX +short\ndig @{{cfNs1}} {{domain}} TXT +short\ndig @{{cfNs1}} www.{{domain}} +short' },
      verify: { shell: 'bash', code: 'dig @{{cfNs1}} {{domain}} MX +short', expected: 'The same answers as from your current nameservers (step 1). Fix any difference in Cloudflare first.' },
      rollback: 'Nothing to undo.',
      sources: [S.setup],
    },
    {
      key: 'change-nameservers',
      title: 'Replace the nameservers at your registrar',
      diagramFocus: ['registrar'],
      why: 'This is the switch: resolvers start asking Cloudflare instead of your old provider as cached NS records expire.',
      portal: {
        breadcrumb: [{ item: 'Your registrar' }, { item: '{{domain}}' }, { item: 'Nameservers' }],
        settings: [
          { setting: 'Remove', value: 'All existing nameservers' },
          { setting: 'Add', value: '{{cfNs1}} and {{cfNs2}}', note: 'Copied exactly' },
        ],
      },
      watchOut: 'Names that aren’t copied exactly won’t resolve. If dig DS still returned anything in step 1, stop: changing nameservers while DNSSEC is active can make the domain unreachable.',
      verify: { shell: 'bash', code: 'dig NS {{domain}} @1.1.1.1 +short\ndig NS {{domain}} @8.8.8.8 +short', expected: '{{cfNs1}} and {{cfNs2}} (some resolvers show the old ones for a while from cache).' },
      rollback: 'Put the old nameservers back at the registrar. Keep the old provider’s zone until Cloudflare has been Active and correct for a few days.',
      sources: [S.setup, S.dnssec],
    },
    {
      key: 'confirm-active',
      title: 'Wait for Active and check the site and email',
      diagramFocus: ['cloudflare'],
      why: 'Registrars can take up to 24 hours to publish the change. Cloudflare confirms by email and marks the domain Active.',
      portal: {
        breadcrumb: [{ item: 'Cloudflare dashboard' }, { item: 'Domains' }],
        settings: [{ setting: 'Status', value: 'Active' }],
      },
      watchOut: 'If it stays at Pending Nameserver Update, check the delegation at the parent zone: some registrars and resellers need the change made elsewhere.',
      verify: { expected: 'Status Active; the website loads; a test email in each direction arrives; the Domain Health Check shows the same SPF, DKIM and DMARC results as before.' },
      rollback: 'Put the old nameservers back at the registrar.',
      sources: [S.setup],
    },
    {
      key: 'dnssec-on',
      title: 'Turn DNSSEC back on with Cloudflare',
      diagramFocus: ['cloudflare', 'registrar'],
      why: 'DNSSEC lets resolvers check that answers really came from your zone. It was off for the move; now Cloudflare signs the zone and the registrar publishes Cloudflare’s DS record.',
      portal: {
        breadcrumb: [{ item: '{{domain}}' }, { item: 'DNS' }, { item: 'Settings' }, { item: 'DNSSEC' }, { item: 'Enable DNSSEC' }],
        settings: [
          { setting: 'DS record', value: 'Copy the values from the dialog (reopen it from DS record on the DNSSEC card)' },
          { setting: 'At the registrar', value: 'Add the DS record', note: 'Algorithm 13 may be listed as ECDSA Curve P-256 with SHA-256' },
        ],
      },
      verify: { shell: 'bash', code: 'dig DS {{domain}} +short', expected: 'One DS record matching Cloudflare’s dialog; the DNSSEC card shows success after the registrar publishes it.' },
      rollback: 'Remove the DS record at the registrar first, wait for its TTL to expire, then turn DNSSEC off in Cloudflare. Never the other way round.',
      sources: [S.dnssec, S.setup],
    },
  ],
  finalChecks: 'dig NS {{domain}} returns only Cloudflare’s two nameservers; the domain is Active; website, email and any DNS-verified services work; dig DS {{domain}} returns Cloudflare’s DS record and the DNSSEC card shows success. The old provider’s zone can go after a few quiet days.',
  teardown: 'To move away again: remove the DS record at the registrar and wait for its TTL, turn DNSSEC off in Cloudflare, recreate the records at the new provider, then change the nameservers at the registrar.',
  goodLooksLike: [
    { item: 'Only Cloudflare’s two nameservers in the delegation' },
    { item: 'Every record from the old provider present, email records DNS only' },
    { item: 'DNSSEC on, with Cloudflare’s DS record at the registrar' },
    { item: 'Old provider’s zone kept until the move is proven' },
  ],
  related: {
    tools: ['domain-health-check', 'dns-lookup', 'dns-propagation-checker', 'dns-record-generator'],
    walkthroughs: ['dns-resolution'],
    articles: ['why-dns-changes-take-time-to-reach-everyone', 'dns-records-explained'],
    guides: ['cloudflare-tunnel-publish-app', 'exchange-online-spf-dkim-dmarc'],
  },
  nextSteps: [
    { label: 'Check the domain with the Domain Health Check', href: '/apps/domain-health-check' },
    { label: 'Publish an internal app with Cloudflare Tunnel', href: '/guides/cloudflare-tunnel-publish-app' },
    { label: 'Why DNS changes take time to reach everyone', href: '/articles/why-dns-changes-take-time-to-reach-everyone' },
  ],
  faqs: [
    { question: 'Do I need to turn off DNSSEC before moving DNS to Cloudflare?', answer: 'Yes. Cloudflare says to turn it off at your registrar before replacing the nameservers, because changing nameservers while DNSSEC is active can make the domain unreachable. Turn it back on with Cloudflare once the domain is Active.' },
    { question: 'How long does a nameserver change take?', answer: 'Cloudflare says to allow up to 24 hours for the registrar to update. Some resolvers keep showing the old nameservers for longer from cache.' },
    { question: 'Should email records be proxied?', answer: 'No. Proxy status only applies to A, AAAA and CNAME records, and mail and verification records should be DNS only (grey cloud).' },
    { question: 'Will the quick scan copy all my records?', answer: 'Not necessarily. It finds common records but isn’t guaranteed to find every one, so compare it with an export from your current provider.' },
    { question: 'How do I roll back?', answer: 'Put the old nameservers back at the registrar. Keep the old provider’s zone in place until you’re sure the move worked.' },
  ],
  status: 'published',
  reviewIntervalDays: 60,
  reviewNotes: 'Written 12 Dec 2026 by build chat 2 (content plan section 2, G3 core) from Cloudflare’s full-setup page and DNSSEC page. The “query the assigned nameservers directly before switching” step is standard DNS practice using dig, not a step from Cloudflare’s page; it changes nothing. Advice to keep the old provider’s zone until the move is proven is our own rollback reasoning. dig syntax is standard BIND dig. Not run here against a real domain.',
}
