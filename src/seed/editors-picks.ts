/**
 * Suggested starting Editor's picks (engagement handoff §8), for Chalks to change in the admin.
 * `npm run seed:picks` applies them only if no item anywhere is an Editor's pick yet, so it never undoes curation.
 */
export const INITIAL_PICKS: { collection: 'apps' | 'articles' | 'walkthroughs' | 'templates' | 'cheat-sheets'; slug: string; note: string }[] = [
  { collection: 'apps', slug: 'cidr-subnet-planner', note: 'Plans Azure and AWS subnets with the reserved addresses counted, so nothing needs re-addressing later.' },
  { collection: 'apps', slug: 'conditional-access-planner', note: 'Microsoft’s recommended policies, checked for lockouts, with a report-only deploy script.' },
  { collection: 'apps', slug: 'architecture-diagram-generator', note: 'Describe a landscape once and get real ArchiMate notation you can open in Archi or draw.io.' },
  { collection: 'apps', slug: 'log-sanitizer', note: 'Strips IPs, hostnames and secrets before a log goes to vendor support, without leaving your browser.' },
  { collection: 'apps', slug: 'mail-flow-troubleshooter', note: 'Decodes bounce codes and checks SPF, DKIM and DMARC in one pass.' },
  { collection: 'apps', slug: 'm365-license-matrix', note: 'Finds the cheapest Microsoft 365 plan that has the features you actually need.' },
  { collection: 'walkthroughs', slug: 'kerberos-authentication', note: 'The ticket exchange most admins half-remember, one step at a time.' },
  { collection: 'walkthroughs', slug: 'tls-13-handshake', note: 'What really happens before the first byte of an HTTPS page.' },
  { collection: 'cheat-sheets', slug: 'kql', note: 'The KQL operators you need for Sentinel and Log Analytics, on two printable pages.' },
  { collection: 'templates', slug: 'high-level-design', note: 'An HLD with every section a design authority expects, ready to re-brand.' },
  { collection: 'articles', slug: 'spf-dkim-dmarc-setup-guide', note: 'Get a domain to DMARC p=reject without breaking legitimate mail.' },
]
